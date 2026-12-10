import { expect, test } from "@playwright/test";
import { publicationOrigin } from "../../src/content/publication";

test("главная и навигация с клавиатуры", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", "ru");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Складские площади для бизнеса");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "К основному содержанию" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
  await page.getByRole("link", { name: "Перейти к аренде" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Каталог аренды");
  await page.getByRole("link", { name: "Калькулятор аренды" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Калькулятор аренды");
});

test("черновые страницы закрыты от индексации, неизвестные блоки возвращают 404", async ({ page, request }) => {
  await page.goto("/contacts");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  expect((await request.get("/rent/unknown")).status()).toBe(404);
  expect((await request.get("/unknown")).status()).toBe(404);
  expect((await request.get("/services")).status()).toBe(404);
  expect((await request.get("/service-request")).status()).toBe(200);
  const robots = await (await request.get("/robots.txt")).text();
  const sitemap = await (await request.get("/sitemap.xml")).text();
  const origin = publicationOrigin();

  if (!origin) {
    expect(robots).toContain("Disallow: /");
    expect(sitemap).not.toContain("<loc>");
    await page.goto("/");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0);
    return;
  }

  expect(robots).toContain(`Sitemap: ${new URL("/sitemap.xml", origin)}`);
  expect([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual([
    new URL("/", origin).href,
    new URL("/faq", origin).href,
  ]);
  for (const path of ["/", "/faq"]) {
    await page.goto(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(new URL(canonical ?? "").href).toBe(new URL(path, origin).href);
    expect(await (await request.get(path)).text()).toContain('type="application/ld+json"');
    const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? "{}");
    if (path === "/") {
      expect(schema["@graph"]).toEqual([expect.objectContaining({ "@type": "Organization", name: "Kaz Warehouse Solutions" })]);
      expect(schema["@graph"][0]).not.toHaveProperty("address");
    } else {
      expect(schema["@graph"]).toContainEqual(expect.objectContaining({ "@type": "BreadcrumbList" }));
      const faq = schema["@graph"].find((node: { "@type": string }) => node["@type"] === "FAQPage");
      expect(faq.mainEntity.map((entry: { name: string }) => entry.name)).toEqual(await page.locator("summary").allTextContents());
    }
  }
});

test("информационные страницы доступны и FAQ раскрывается с клавиатуры", async ({ page }) => {
  await page.goto("/warehouse");
  await expect(page.getByRole("heading", { name: "Характеристики объекта" })).toBeVisible();
  await page.getByRole("link", { name: "Подъезд к комплексу" }).click();
  await expect(page.getByRole("heading", { name: "Что уточнить перед рейсом" })).toBeVisible();
  await page.goto("/faq");
  const question = page.locator("summary").filter({ hasText: "Что входит в OPEX?" });
  const answer = page.getByText("OPEX — эксплуатационные расходы.", { exact: false });
  await expect(answer).toBeHidden();
  await question.focus();
  await page.keyboard.press("Enter");
  await expect(answer).toBeVisible();
});
