import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/browser",
  timeout: 30_000,
  fullyParallel: true,
  workers: 3,
  use: {
    baseURL: "http://127.0.0.1:4376",
    channel: "chromium",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 960 } } },
    { name: "mobile", use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: "node --import tsx scripts/serve.ts --port 4376",
    url: "http://127.0.0.1:4376",
    reuseExistingServer: false,
    timeout: 20_000,
  },
});
