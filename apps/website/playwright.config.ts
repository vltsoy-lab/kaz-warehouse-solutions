import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://127.0.0.1:3130";
const mode = process.env.WEBSITE_TEST_DEV === "1" ? "dev" : "start";

export default defineConfig({
  testDir: "./tests/e2e",
  use: { baseURL },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next ${mode} --hostname 127.0.0.1 --port 3130`,
    url: baseURL,
    timeout: 30_000,
  },
});
