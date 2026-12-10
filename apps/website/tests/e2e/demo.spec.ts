import { expect, test } from "@playwright/test";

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
