import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { chromium } from "@playwright/test";
import desktop from "lighthouse/core/config/desktop-config.js";

const origin = "http://127.0.0.1:3131";
const output = "test-results/lighthouse";
const categories = ["performance", "accessibility", "seo"];
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "--hostname", "127.0.0.1", "--port", "3131"], {
  stdio: "inherit",
});

let chrome;
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt++) {
    if (server.exitCode !== null) throw new Error("Next.js stopped before Lighthouse started.");
    const response = await fetch(origin).catch(() => null);
    if (response?.ok) {
      const page = await response.text();
      if (!page.includes('content="index, follow"')) throw new Error("Use the local indexable audit build (npm run test:release).");
      ready = true;
      break;
    }
    await delay(250);
  }
  if (!ready) throw new Error("Lighthouse server did not start.");

  await mkdir(output, { recursive: true });
  chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ["--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--disable-extensions"],
  });

  for (const [label, config] of [["mobile", undefined], ["desktop", desktop]]) {
    const result = await lighthouse(origin, {
      port: chrome.port, output: ["json", "html"], onlyCategories: categories, logLevel: "error",
    }, config);
    if (!result || result.lhr.runtimeError) throw new Error(result?.lhr.runtimeError?.message ?? "Lighthouse did not produce a report.");

    await Promise.all([
      writeFile(`${output}/${label}.report.json`, result.report[0]),
      writeFile(`${output}/${label}.report.html`, result.report[1]),
    ]);
    const scores = Object.fromEntries(categories.map((name) => [name, Math.round((result.lhr.categories[name].score ?? 0) * 100)]));
    const metrics = Object.fromEntries(["largest-contentful-paint", "cumulative-layout-shift", "total-blocking-time"].map(
      (id) => [id, result.lhr.audits[id].numericValue],
    ));
    console.log(JSON.stringify({ label, version: result.lhr.lighthouseVersion, scores, metrics }));
    if (Object.values(scores).some((score) => score < 90)) process.exitCode = 1;
  }
} finally {
  try {
    await chrome?.kill();
  } finally {
    server.kill();
  }
}
