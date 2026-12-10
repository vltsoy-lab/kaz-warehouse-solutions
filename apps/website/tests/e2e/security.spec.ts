import { expect, test } from "@playwright/test";

const dev = process.env.WEBSITE_TEST_DEV === "1";

test("страницы и ответы API возвращают защитные заголовки", async ({ request }, info) => {
  test.skip(info.project.name !== "desktop", "HTTP заголовки не зависят от устройства");
  const paths = ["/", "/unknown", "/api/leads"];
  for (const path of paths) {
    const response = await request.get(path, { maxRedirects: 0 });
    const headers = response.headers();
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin");
    expect(headers["permissions-policy"]).toContain("geolocation=()");
    expect(headers["x-powered-by"]).toBeUndefined();
    if (!dev) {
      expect(headers["strict-transport-security"]).toContain("max-age=31536000");
      expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
      expect(headers["content-security-policy"]).toContain("form-action 'self'");
      expect(headers["content-security-policy"]).not.toContain("unsafe-eval");
    }
    if (path === "/unknown") expect(response.status()).toBe(404);
    if (path === "/api/leads") expect(response.status()).toBe(405);
  }
});

test("production CSP сохраняет работу интерфейса", async ({ page }) => {
  test.skip(dev, "CSP для сборки без HMR");
  const violations: string[] = [];
  page.on("console", (entry) => {
    if (/content security policy/i.test(entry.text()) && entry.type() === "error") violations.push(entry.text());
  });
  await page.goto("/calculator");
  await page.getByLabel("Площадь, м²").fill("100");
  await page.getByLabel("Срок аренды, мес.").fill("3");
  await page.getByLabel("Дата заезда").fill("2099-01-05");
  await page.getByRole("button", { name: "Рассчитать аренду" }).click();
  await expect(page.getByLabel("Текст запроса")).toBeVisible();
  expect(violations).toEqual([]);
});
