import { expect, test } from "@playwright/test";

const direct = process.env.WEBSITE_TEST_ANALYTICS === "ga";
const configured = direct || process.env.WEBSITE_TEST_ANALYTICS === "1";
const vendor = /^https:\/\/(www\.googletagmanager\.com|mc\.yandex\.ru)\//;

test("отказ и настройки доступны без загрузки аналитики до согласия", async ({ page }) => {
  const requests: string[] = [];
  await page.route(vendor, async (route) => {
    requests.push(route.request().url());
    await route.fulfill({ body: "", contentType: "application/javascript" });
  });

  await page.goto("/warehouse?utm_source=approved&email=private%40example.com");
  await expect(page.getByRole("heading", { name: "Аналитика сайта" })).toBeVisible();
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Отклонить", exact: true }).click();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Аналитика сайта" })).toHaveCount(0);
  expect(requests).toEqual([]);

  await page.getByRole("button", { name: "Настройки cookies", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  const checkbox = dialog.getByRole("checkbox");
  await expect(checkbox).not.toBeChecked();
  await checkbox.check();
  await dialog.getByRole("button", { name: "Сохранить настройки" }).click();
  await expect(dialog).not.toBeVisible();
  if (!configured) {
    await page.reload();
    await expect(page.getByRole("heading", { name: "Аналитика сайта" })).toHaveCount(0);
    expect(requests).toEqual([]);
    return;
  }

  await expect.poll(() => requests.length).toBe(2);
  expect(requests).toContain("https://mc.yandex.ru/metrika/tag.js");
  expect(requests.some((url) => url.includes(direct ? "/gtag/js?id=" : "/gtm.js?id="))).toBe(true);
  const layer = await page.evaluate(() => {
    const queue: Record<string, unknown>[] = Reflect.get(window, "dataLayer");
    return queue.map((entry) => entry[0] === "event" ? { event: entry[1], ...entry[2] as object } : entry);
  });
  const views = layer.filter((entry) => entry.event === "view_warehouse");
  expect(views).toHaveLength(1);
  expect(views[0]).toMatchObject({
    event_id: expect.stringMatching(/^[a-f0-9-]{36}$/), page_location: "https://www.example.com/warehouse", utm_source: "approved",
  });
  expect(JSON.stringify(layer)).not.toContain("private");
  expect(new URL(page.url()).search).toBe("");

  await page.getByRole("button", { name: "Настройки cookies", exact: true }).click();
  await checkbox.uncheck();
  const reload = page.waitForEvent("domcontentloaded");
  await dialog.getByRole("button", { name: "Сохранить настройки" }).click();
  await reload;
  expect(requests).toHaveLength(2);
});
