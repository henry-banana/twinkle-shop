import { expect, test } from "@playwright/test";

test("shows the Twinkle Heart home page", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });

  const hero = page.getByRole("heading", {
    level: 1,
    name: /Một chút ấm áp/,
  });
  await expect(hero).toBeVisible();
  await expect(hero).toHaveCSS("font-family", /Lora/i);
  const developmentBanner = page.getByText(
    /Chế độ phát triển.*PGlite.*local storage/i,
  );
  if (process.env.E2E_PRODUCTION === "1") {
    await expect(developmentBanner).toHaveCount(0);
  } else {
    await expect(developmentBanner).toBeVisible();
  }
  await expect(
    page.getByRole("heading", { name: "Câu hỏi thường gặp" }),
  ).toBeVisible();
  await expect(
    page.getByText("Shop hỗ trợ thanh toán thế nào?", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Shop giao hàng và nhận tại cửa hàng thế nào?", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Cần một mẫu riêng?" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Nhắn qua Instagram" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "FAQ", exact: true }).click();
  await expect(page).toHaveURL(/#faq$/);
  expect(
    await page
      .locator("#faq")
      .evaluate((element) => Math.round(element.getBoundingClientRect().top)),
  ).toBeGreaterThanOrEqual(64);

  await page.getByRole("link", { name: "Liên hệ", exact: true }).click();
  await expect(page).toHaveURL(/#contact$/);
  expect(
    await page
      .locator("#contact")
      .evaluate((element) => Math.round(element.getBoundingClientRect().top)),
  ).toBeGreaterThanOrEqual(64);
});

test("contact links from a product reveal the home contact section", async ({
  page,
}) => {
  for (const linkName of ["Liên hệ", "Liên hệ đặt làm theo yêu cầu"] as const) {
    await page.goto("/products/no-dan-len", { waitUntil: "networkidle" });
    await page.getByRole("link", { name: linkName, exact: true }).click();
    await expect(page).toHaveURL(/\/#contact$/);
    await expect(page.locator("#contact")).toBeInViewport();
  }
});
