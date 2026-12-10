import { defineConfig, devices } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { tmpdir } from "node:os";
import { join } from "node:path";

const baseURL = "http://127.0.0.1:3130";
const mode = process.env.WEBSITE_TEST_DEV === "1" ? "dev" : "start";

export default defineConfig({
  testDir: "./tests/e2e",
  workers: process.env.CI ? 2 : undefined,
  ...(mode === "dev" ? { timeout: 45_000, expect: { timeout: 15_000 } } : {}),
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"], defaultBrowserType: "chromium" } },
  ],
  webServer: {
    command: `node node_modules/next/dist/bin/next ${mode} --hostname 127.0.0.1 --port 3130`,
    env: mode === "dev" ? {
      LEADS_DEV_DB_PATH: join(tmpdir(), `kaz-leads-e2e-${randomUUID()}`),
      LEADS_DATABASE_URL: "",
      CRON_SECRET: "local-e2e-only-0123456789abcdefgh",
    } : {},
    url: baseURL,
    timeout: 30_000,
  },
});
