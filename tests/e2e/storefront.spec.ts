import { expect, test } from "@playwright/test";

test("customer can browse, add a variant, register, and place a COD order", async ({
  page,
  context,
}) => {
  await page.goto("/products/no-dan-len");
  await page.getByLabel("Hồng Dâu Tây").check();
  await page.getByRole("button", { name: "Thêm vào giỏ" }).click();
  await page.getByRole("link", { name: "Giỏ hàng" }).click();
  await expect(
    page.getByRole("heading", { level: 2, name: "Nơ đan len" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Tiến hành thanh toán" }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.getByRole("link", { name: /Đăng ký/ }).click();
  const email = `customer-${Date.now()}@example.com`;
  await page.getByLabel("Tên hiển thị").fill("Khách E2E");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill("e2e-password-123");
  await page.getByLabel("Xác nhận mật khẩu").fill("e2e-password-123");
  const registration = page.waitForResponse((response) =>
    response.url().endsWith("/api/auth/register"),
  );
  await page.getByRole("button", { name: "Đăng ký" }).click();
  const registrationResponse = await registration;
  expect(registrationResponse.status()).toBe(201);
  const sessionCookie = (await context.cookies()).find(
    (cookie) => cookie.name === "twinkle_session",
  );
  expect(sessionCookie).toBeDefined();
  expect(sessionCookie?.secure).toBe(false);
  await page.waitForURL((url) => url.pathname === "/checkout");
  await page.getByLabel("Số điện thoại").fill("0901234567");
  await page.getByRole("button", { name: "Đặt hàng" }).click();
  await expect(
    page.getByRole("heading", { name: "Đặt hàng thành công!" }),
  ).toBeVisible();
});

test("chatbot returns approved shipping guidance", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Mở trợ lý" }).click();
  await page.getByLabel("Câu hỏi").fill("phí ship bao nhiêu");
  await page.getByRole("button", { name: "Gửi" }).click();
  await expect(page.getByText(/phí nội thành và ngoại thành/i)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Mở trợ lý" }).click();
  await expect(
    page.getByText("phí ship bao nhiêu", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/phí nội thành và ngoại thành/i)).toBeVisible();
});
