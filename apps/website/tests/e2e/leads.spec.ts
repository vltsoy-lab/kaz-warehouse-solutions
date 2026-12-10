import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { consentVersion } from "../../src/leads/contract";

const dev = process.env.WEBSITE_TEST_DEV === "1";
const lead = {
  kind: "services", source: "/service-request", name: "Тестовый контакт",
  company: "Тестовая компания", email: "case@example.com",
  consent: { accepted: true, version: consentVersion },
  parameters: { pallets: 10, days: 7, receiving: 10, shipping: 2, category: "general", operations: ["labeling"] },
};

test("тестовая заявка сохраняется из формы после согласия", async ({ page }) => {
  test.skip(!dev, "Тестовый приём включён в dev");
  await page.goto("/service-request");
  await page.getByLabel("Паллеты на хранении").fill("5");
  await page.getByLabel("Срок хранения, дн.").fill("10");
  await page.getByLabel("Категория груза").selectOption("other");
  await page.getByRole("button", { name: "Подготовить расчёт" }).click();
  await page.getByLabel("Имя", { exact: true }).fill("Тестовый контакт");
  await page.getByLabel("Компания").fill("Тестовая компания");
  await page.getByLabel("Email").fill("browser@example.com");
  const submit = page.getByRole("button", { name: "Сохранить тестовую заявку" });
  await submit.click();
  await expect(page.getByText("Тестовая заявка сохранена.", { exact: false })).toHaveCount(0);
  await page.getByRole("checkbox", { name: /Я согласен/ }).check();
  const response = page.waitForResponse((res) => res.url().endsWith("/api/leads"));
  await submit.click();
  expect((await response).status()).toBe(201);
  await expect(page.getByText("Передача отмечена в mock EspoCRM.")).toBeVisible();
});

test("API валидирует согласие и дедуплицирует параллельную запись", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop", "Один прогон HTTP-контракта");
  const headers = { "Idempotency-Key": randomUUID() };
  if (!dev) {
    const response = await request.post("/api/leads", { headers, data: lead });
    expect(response.status()).toBe(503);
    expect(await response.json()).toEqual({ error: { code: "INTAKE_UNAVAILABLE" } });
    return;
  }
  const crossOrigin = await request.post("/api/leads", { headers: { ...headers, Origin: "https://example.org" }, data: lead });
  expect(crossOrigin.status()).toBe(403);
  const unsupported = await request.post("/api/leads", { headers, form: { email: lead.email } });
  expect(unsupported.status()).toBe(415);
  const badKey = await request.post("/api/leads", { data: lead });
  expect(badKey.status()).toBe(400);
  const badJson = await request.post("/api/leads", { headers: { ...headers, "Content-Type": "application/json" }, data: Buffer.from("{") });
  expect(badJson.status()).toBe(400);

  for (const [data, status] of [
    [{ ...lead, consent: { accepted: false, version: consentVersion } }, 422],
    [{ ...lead, website: "filled" }, 422],
    [{ ...lead, company: "x".repeat(8_192) }, 413],
  ] as const) {
    expect((await request.post("/api/leads", { headers, data })).status()).toBe(status);
  }

  const entries = await Promise.all([1, 2].map(() => request.post("/api/leads", { headers, data: lead })));
  expect(entries.map((result) => result.status()).sort()).toEqual([200, 201]);
  const receipts = await Promise.all(entries.map((result) => result.json()));
  expect(receipts[0].requestId).toBe(receipts[1].requestId);
  expect(receipts[0].receivedAt).toBe(receipts[1].receivedAt);
  const completed = await request.post("/api/leads", { headers, data: lead });
  expect(completed.status()).toBe(200);
  expect((await completed.json()).crm).toBe("mocked");
  for (const entry of entries) expect(entry.headers()["cache-control"]).toBe("no-store");
  for (const receipt of receipts) {
    expect(Object.keys(receipt).sort()).toEqual(["crm", "duplicate", "receivedAt", "requestId", "status"]);
  }
  const conflict = await request.post("/api/leads", { headers, data: { ...lead, company: "Другая компания" } });
  expect(conflict.status()).toBe(409);
});
