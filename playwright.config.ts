import { defineConfig, devices } from "@playwright/test";

const production = process.env.E2E_PRODUCTION === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: production ? "npm run start" : "npm run db:seed && npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !process.env.CI,
    env: {
      ...process.env,
      ADMIN_SEED_EMAIL: "e2e-admin@example.test",
      ADMIN_SEED_PASSWORD: "e2e-admin-password",
    },
  },
});
