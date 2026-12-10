import { spawnSync } from "node:child_process";

// This build runs against localhost. Playwright intercepts and stubs all vendor SDK requests.
const env = {
  ...process.env,
  VERCEL_ENV: "",
  WEBSITE_TEST_DEV: "",
  WEBSITE_INDEXING: "true",
  WEBSITE_PUBLIC_URL: "https://www.example.com",
  WEBSITE_ANALYTICS_ENABLED: "true",
  WEBSITE_TEST_ANALYTICS: "1",
  WEBSITE_GTM_ID: "GTM-TEST123",
  WEBSITE_GA4_ID: "",
  WEBSITE_METRICA_ID: "12345678",
  WEBSITE_ANALYTICS_UTM_ALLOWLIST: '{"utm_source":["approved"]}',
};

for (const args of [
  ["node_modules/next/dist/bin/next", "build"],
  ["node_modules/@playwright/test/cli.js", "test"],
  ["scripts/lighthouse.mjs"],
]) {
  const result = spawnSync(process.execPath, args, { stdio: "inherit", env });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
