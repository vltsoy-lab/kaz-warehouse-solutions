import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const dev = process.env.WEBSITE_TEST_DEV === "1";

test("сценарий ДЕМО и закрытый endpoint доставки", async ({ page, request }) => {
  const demo = await page.goto("/demo");
  expect(demo?.status()).toBe(dev ? 200 : 404);
  const robots = await page.locator('meta[name="robots"]').evaluateAll((tags) => tags.map((tag) => tag.getAttribute("content")));
  expect(robots.length).toBeGreaterThan(0);
  for (const directive of robots) expect(directive).toContain("noindex");
  if (dev) {
    await expect(page.getByRole("heading", { name: "Демонстрация для команды" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Калькулятор аренды" })).toHaveAttribute("href", "/calculator");
  }
  const blocked = await request.get("/api/internal/lead-delivery");
  expect(blocked.status()).toBe(401);
  if (dev) {
    const allowed = await request.get("/api/internal/lead-delivery", {
      headers: { Authorization: "Bearer local-e2e-only-0123456789abcdefgh" },
    });
    expect(allowed.status()).toBe(200);
    expect(await allowed.json()).toMatchObject({ dead: 0, overdue: 0 });
  }
});

test("воронка показывает вымышленные сделки и открывает заполненный пример", async ({ page }, info) => {
  const overview = await page.goto("/demo/crm");
  expect(overview?.status()).toBe(dev ? 200 : 404);
  if (!dev) return;

  if (info.project.name === "mobile") await page.setViewportSize({ width: 320, height: 720 });
  await expect(page.getByRole("heading", { name: "Воронка продаж" })).toBeVisible();
  for (const stage of ["Входящие", "Квалификация", "Предложение", "Выиграно"]) {
    await expect(page.getByRole("heading", { name: new RegExp(stage) })).toBeVisible();
  }
  await expect(page.getByText(/75\s600\s000/)).toBeVisible();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);

  await page.getByRole("link", { name: /Переезд распределительного склада/ }).click();
  await expect(page.getByRole("heading", { name: "Переезд распределительного склада" })).toBeVisible();
  await expect(page.getByText("Следующий шаг")).toBeVisible();
  await expect(page.getByText(/36\s000\s000/)).toBeVisible();
});
