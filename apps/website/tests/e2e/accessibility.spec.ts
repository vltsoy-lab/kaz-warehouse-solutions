import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

const tags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const dev = process.env.WEBSITE_TEST_DEV === "1";

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(tags).analyze();
  expect(violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) }))).toEqual([]);
}

for (const path of ["/", "/warehouse", "/rent", "/calculator", "/service-request", "/location", "/about", "/contacts", "/faq", "/privacy", "/cookies", "/unknown"]) {
  test(`a11y и отсутствие горизонтальной прокрутки на ${path}`, async ({ page }, info) => {
    test.skip(dev, "Статические страницы проверяются на production-сборке");
    if (info.project.name === "mobile") await page.setViewportSize({ width: 320, height: 720 });
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      await page.evaluate(() => window.innerWidth),
    );
    await expectAccessible(page);
  });
}

test("настройки согласия открываются и закрываются с клавиатуры", async ({ page }) => {
  test.skip(dev, "Диалог проверяется на production-сборке");
  await page.goto("/");
  const settings = page.getByRole("button", { name: "Настройки cookies", exact: true });
  await settings.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("checkbox")).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(settings).toBeFocused();
});

test("контактные поля тестовой заявки доступны после расчёта", async ({ page }) => {
  test.skip(!dev, "Тестовое сохранение выключено в локальной production-сборке");
  await page.goto("/service-request");
  await page.getByLabel("Паллеты на хранении").fill("5");
  await page.getByLabel("Срок хранения, дн.").fill("4");
  await page.getByLabel("Категория груза").selectOption("other");
  await page.getByRole("button", { name: "Подготовить расчёт" }).click();
  await expect(page.getByRole("heading", { name: "Тестовая заявка" })).toBeVisible();
  await expectAccessible(page);
});
