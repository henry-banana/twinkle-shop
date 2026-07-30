import { expect, test, type Page } from "@playwright/test";

test.describe.configure({ mode: "serial", timeout: 60_000 });

const password = "e2e-password-123";

function uniqueEmail(label: string) {
  return `${label}-${Date.now()}-${Math.floor(Math.random() * 10_000)}@example.test`;
}

async function addProductAndOpenCheckout(page: Page) {
  await page.goto("/products/no-dan-len", { waitUntil: "domcontentloaded" });
  await page.getByRole("radio", { name: "Hồng Dâu Tây", exact: true }).check();
  await page.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await expect(page.getByRole("button", { name: "Đã thêm ✓" })).toBeVisible();
  await expect(page.getByRole("status")).toContainText(
    "Đã thêm Nơ đan len – Hồng Dâu Tây vào giỏ.",
  );
  await expect(
    page.getByRole("link", { name: "Giỏ hàng, 1 sản phẩm" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Giỏ hàng, 1 sản phẩm" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Nơ đan len" }),
  ).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page.getByRole("heading", { level: 2, name: "Nơ đan len" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Tiến hành thanh toán" }).click();
}

async function register(page: Page, email: string, expectedPath?: string) {
  await page.getByLabel("Tên hiển thị").fill("Khách E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByLabel("Xác nhận mật khẩu").fill(password);
  const registration = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/register"),
  );
  await page.getByRole("button", { name: "Đăng ký" }).click();
  expect((await registration).status()).toBe(201);
  if (expectedPath)
    await page.waitForURL((url) => url.pathname === expectedPath, {
      waitUntil: "domcontentloaded",
    });
}

async function registerFromCheckout(page: Page, email: string) {
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.getByRole("link", { name: /Đăng ký/ }).click();
  await register(page, email, "/checkout");
}

async function placeCodOrder(page: Page) {
  await page.getByLabel("Số điện thoại").fill("0901234567");
  await page.getByRole("button", { name: "Đặt hàng" }).click();
  await expect(
    page.getByRole("heading", { name: "Đặt hàng thành công!" }),
  ).toBeVisible();
  return new URL(page.url()).pathname.split("/").at(-2)!;
}

test("customer can browse, add a variant, register, and place a COD order", async ({
  page,
  context,
}) => {
  await addProductAndOpenCheckout(page);
  await registerFromCheckout(page, uniqueEmail("customer-cod"));
  const sessionCookie = (await context.cookies()).find(
    (cookie) => cookie.name === "twinkle_session",
  );
  expect(sessionCookie).toBeDefined();
  expect(sessionCookie?.secure).toBe(process.env.E2E_PRODUCTION === "1");
  await placeCodOrder(page);
});

test("customer can place a bank-transfer order with a private proof", async ({
  page,
}) => {
  await addProductAndOpenCheckout(page);
  await registerFromCheckout(page, uniqueEmail("customer-bank"));
  await page.getByLabel("Chuyển khoản").check();
  await page.locator('input[type="file"]').setInputFiles({
    name: "payment-proof.png",
    mimeType: "image/png",
    buffer: Buffer.from("e2e payment proof"),
  });
  await expect(page.getByText("Đã tải ảnh thành công.")).toBeVisible();
  await placeCodOrder(page);
});

test("checkout rejection preserves the cart and entered fields for retry", async ({
  page,
}) => {
  await addProductAndOpenCheckout(page);
  await registerFromCheckout(page, uniqueEmail("customer-retry"));
  await page.getByLabel("Số điện thoại").fill("0912345678");
  await page.route("**/api/orders", async (route) => {
    await route.fulfill({
      status: 500,
      contentType: "application/json",
      body: JSON.stringify({ error: { message: "Lỗi thử nghiệm" } }),
    });
  });
  await page.getByRole("button", { name: "Đặt hàng" }).click();
  await expect(page.getByText("Lỗi thử nghiệm", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Số điện thoại")).toHaveValue("0912345678");
  await expect(page.getByText("Nơ đan len × 1")).toBeVisible();
  await page.unroute("**/api/orders");
  await page.getByRole("button", { name: "Đặt hàng" }).click();
  await expect(
    page.getByRole("heading", { name: "Đặt hàng thành công!" }),
  ).toBeVisible();
});

test("customers cannot read another customer's order or admin APIs", async ({
  page,
  browser,
}) => {
  await addProductAndOpenCheckout(page);
  await registerFromCheckout(page, uniqueEmail("customer-owner"));
  const code = await placeCodOrder(page);

  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await otherPage.goto("/register");
  await register(otherPage, uniqueEmail("customer-other"), "/account");
  expect((await otherContext.request.get(`/api/orders/${code}`)).status()).toBe(
    404,
  );
  expect((await otherContext.request.get("/api/admin/products")).status()).toBe(
    403,
  );
  expect((await otherContext.request.get("/api/admin/orders")).status()).toBe(
    403,
  );
  await otherContext.close();
});

test("chatbot returns approved shipping guidance", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở trợ lý" }).click();
  await expect(page.getByLabel("Câu hỏi gợi ý")).toBeVisible();
  await page
    .getByRole("button", { name: "Phí giao hàng là bao nhiêu?" })
    .click();
  await expect(page.getByText(/phí nội thành và ngoại thành/i)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Mở trợ lý" }).click();
  await expect(
    page.getByText("Phí giao hàng là bao nhiêu?", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/phí nội thành và ngoại thành/i)).toBeVisible();

  await page.getByLabel("Câu hỏi").fill("hi");
  await page.getByRole("button", { name: "Gửi" }).click();
  await expect(page.getByText(/chào mừng.*Twinkle Heart/i)).toBeVisible();

  await page.getByLabel("Câu hỏi").fill("câu hỏi hoàn toàn chưa được cấu hình");
  await page.getByRole("button", { name: "Gửi" }).click();
  await expect(page.getByText(/chưa tìm thấy/i)).toBeVisible();

  await page.route("**/api/chatbot/query", async (route) => {
    await route.fulfill({
      status: 503,
      contentType: "application/json",
      body: JSON.stringify({ error: { message: "Tạm thời gián đoạn" } }),
    });
  });
  await page.getByLabel("Câu hỏi").fill("phí ship bao nhiêu");
  await page.getByRole("button", { name: "Gửi" }).click();
  await expect(page.getByText(/gặp lỗi kết nối/i)).toBeVisible();
  await page.unroute("**/api/chatbot/query");
  await page.getByRole("button", { name: "Thử gửi lại" }).click();
  await expect(
    page.getByText(/phí nội thành và ngoại thành/i).last(),
  ).toBeVisible();
});

test("admin can place an order, create a product, and confirm the order", async ({
  page,
}) => {
  await page.goto("/login?returnTo=/products/no-dan-len");
  await page.getByLabel("Email").fill("e2e-admin@example.test");
  await page.getByLabel("Mật khẩu").fill("e2e-admin-password");
  await page.getByRole("button", { name: "Đăng nhập" }).click();
  await page.waitForURL(/\/products\/no-dan-len/);
  await page.getByRole("radio", { name: "Hồng Dâu Tây", exact: true }).check();
  await page.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await page.goto("/checkout");
  const code = await placeCodOrder(page);

  const productName = `Sản phẩm E2E ${Date.now()}`;
  await page.goto("/admin/products/new");
  await page.getByLabel("Tên sản phẩm").fill(productName);
  await page.getByLabel("Slug").fill(`san-pham-e2e-${Date.now()}`);
  await page.getByLabel("Mô tả").fill("Sản phẩm được tạo trong kiểm thử E2E.");
  await page.getByLabel("Giá (VND)").fill("120000");
  await page.getByRole("button", { name: "Lưu sản phẩm" }).click();
  await page.waitForURL(/\/admin\/products$/);
  await expect(page.getByText(productName)).toBeVisible();

  await page.goto(`/admin/orders?q=${code}`);
  await expect(page.getByRole("link", { name: code })).toBeVisible();
  await page.getByLabel("Cập nhật trạng thái").selectOption("CONFIRMED");
  await expect(
    page.getByText("Đã cập nhật trạng thái.", { exact: true }),
  ).toBeVisible();
});
