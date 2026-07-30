import { expect, test } from "@playwright/test";

test("shows the Twinkle Heart home page", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /Một chút ấm áp/ }),
  ).toBeVisible();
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
    page.getByRole("heading", { name: "Cần một mẫu riêng?" }),
  ).toBeVisible();
});
