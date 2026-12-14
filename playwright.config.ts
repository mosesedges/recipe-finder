import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3100;
const MOCK_API_PORT = 4010;
const MOCK_API_URL = `http://localhost:${MOCK_API_PORT}/api/json/v1/1`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${APP_PORT}`,
    trace: "retain-on-failure",
  },
  // Every spec runs with and without JavaScript to prove progressive
  // enhancement; JS-only behaviour lives in enhancements.spec.ts.
  projects: [
    {
      name: "javascript",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "no-javascript",
      use: { ...devices["Desktop Chrome"], javaScriptEnabled: false },
      testIgnore: /enhancements\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: "node e2e/mock-api/server.mjs",
      url: `${MOCK_API_URL}/categories.php`,
      env: { MOCK_API_PORT: String(MOCK_API_PORT) },
      reuseExistingServer: !process.env.CI,
    },
    {
      // Always a fresh production build pointed at the mock, never a dev
      // server that might be talking to the real API.
      command: `npm run build && npm run start -- -p ${APP_PORT}`,
      url: `http://localhost:${APP_PORT}`,
      env: { MEALDB_API_URL: MOCK_API_URL },
      timeout: 180_000,
      reuseExistingServer: false,
    },
  ],
});
