import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  globalSetup: "./tests/login.ts",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  use: {
    baseURL: process.env.OCTF_URL ?? "http://localhost:4000",
    storageState: "tests/.auth.json",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", testIgnore: /gallery\.shots/, use: { browserName: "chromium" } },
    { name: "gallery", testMatch: /gallery\.shots\.ts/, workers: 1, use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" }, testMatch: /(flows|public)\.spec\.ts/ },
  ],
});
