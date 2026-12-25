import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PLAYWRIGHT_PORT ?? "3000");
const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL,
    trace: "on-first-retry"
  },
  projects: [
    {
      name: "desktop-1280",
      use: {
        ...devices["Desktop Chrome"],
        viewport: { width: 1280, height: 800 }
      }
    },
    {
      name: "mobile-360",
      use: {
        ...devices["Pixel 5"],
        viewport: { width: 360, height: 800 },
        hasTouch: true
      }
    }
  ],
  webServer: {
    command: "pnpm --filter @ap-care/web start",
    url: baseURL,
    timeout: 60_000,
    reuseExistingServer: !process.env.CI,
    env: {
      APP_ENV: "staging",
      NEXT_PUBLIC_APP_ENV: "staging",
      NEXT_PUBLIC_API_BASE_URL: "http://127.0.0.1:3001"
    }
  }
});
