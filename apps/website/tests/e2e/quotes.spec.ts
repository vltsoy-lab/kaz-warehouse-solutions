import { expect, test } from "@playwright/test";

const dev = process.env.WEBSITE_TEST_DEV === "1";

test("расчёт аренды использует тестовый блок только в dev", async ({ page }) => {
  await page.goto("/calculator");
  const block = page.getByLabel("Складской блок");
  await expect(block.locator("option", { hasText: "Тестовый блок" })).toHaveCount(dev ? 1 : 0);
  await page.getByLabel("Площадь, м²").fill("100");
  await page.getByLabel("Срок аренды, мес.").fill("3");
  await page.getByLabel("Дата заезда").fill("2099-01-05");
  await page.getByLabel("Нужны стеллажи").check();
  if (dev) await block.selectOption("dev-test-block");
  await page.getByRole("button", { name: "Рассчитать аренду" }).click();

  if (dev) {
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("Тестовый расчёт (dev)");
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText(/792\s000/);
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("dev-rent-v1");
    await page.getByLabel("Площадь, м²").fill("10");
    await page.getByRole("button", { name: "Рассчитать аренду" }).click();
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("от 50 до 2000 м²");
    await expect(page.getByLabel("Площадь, м²")).toHaveValue("10");
  } else {
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("Цена по запросу");
    await expect(page.getByLabel("Текст запроса")).toHaveValue(/Площадь: 100 м²/);
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).not.toContainText("₸");
  }
});

test("форма услуг готовит текст запроса или показывает dev-оценку", async ({ page }) => {
  await page.goto("/service-request");
  await page.getByLabel("Паллеты на хранении").fill("10");
  await page.getByLabel("Срок хранения, дн.").fill("7");
  await page.getByLabel("Приёмка, паллет").fill("10");
  await page.getByLabel("Отгрузка, паллет").fill("2");
  await page.getByLabel("Категория груза").selectOption("general");
  await page.getByLabel("Маркировка").check();
  await page.getByRole("button", { name: "Подготовить расчёт" }).click();

  if (dev) {
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("Тестовый расчёт (dev)");
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText(/9\s900/);
  } else {
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).toContainText("Запрос не отправлен");
    await expect(page.getByLabel("Текст запроса")).toHaveValue(/Хранение: 10 паллет, 7 дн./);
    await expect(page.getByRole("form", { name: "Расчёт" }).getByRole("status")).not.toContainText("₸");
  }
});
