import { defineConfig } from "@playwright/test";

const DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgres://localhost:5432/startup_seminar_test";

export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  fullyParallel: false,
  use: { baseURL: "http://localhost:3100", screenshot: "only-on-failure" },
  webServer: {
    command: "npm run db:reset && npm run dev -w @akkreditiv/web -- --port 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 120_000,
    env: { DATABASE_URL, DEMO_LOGIN: "1" },
  },
});
