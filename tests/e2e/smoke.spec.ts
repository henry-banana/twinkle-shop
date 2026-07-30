import { expect, test } from "@playwright/test";

test("shows the Twinkle Heart home page", async ({ page }) => {
  await page.goto("/");

  await expect(
    page.getByRole("heading", { level: 1, name: /Một chút ấm áp/ }),
  ).toBeVisible();
});
