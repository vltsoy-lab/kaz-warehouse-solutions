import assert from "node:assert/strict";
import { test } from "node:test";
import type { RentTariff, ServiceTariff } from "../src/content/quote-types.ts";
import { calculateRent, calculateServices, isCalendarDate, readInteger } from "../src/quotes/calculate.ts";

const rent: RentTariff = {
  version: "unit-v1", blockSlug: "unit", minArea: 10, maxArea: 100,
  rate: 999, opex: { included: true, rate: 200 }, racks: { included: false, rate: 102 },
  vat: { included: false, basisPoints: 500 },
};

test("аренда округляет НДС за месяц и умножает итог на срок", () => {
  assert.deepEqual(calculateRent(rent, 10, 3, true), { monthly: 11_561n, total: 34_683n });
  assert.equal(calculateRent(rent, 9, 1, false), null);
  assert.equal(calculateRent(rent, 101, 1, false), null);
  assert.equal(calculateRent({ ...rent, racks: null }, 10, 1, true), null);
});

test("включённые НДС и стеллажи не прибавляются повторно", () => {
  const tariff = { ...rent, vat: { included: true, basisPoints: 500 }, racks: { included: true, rate: 102 } };
  assert.deepEqual(calculateRent(tariff, 10, 2, true), { monthly: 9_990n, total: 19_980n });
});

test("складские операции считаются по объёмам, а неизвестный тариф требует запроса", () => {
  const tariff: ServiceTariff = {
    version: "unit-v1", categories: ["general"], storagePerDay: 400,
    receiving: 620, shipping: 750, operations: { labeling: 900 }, vat: { included: true, basisPoints: 0 },
  };
  const input = { pallets: 10, days: 4, receiving: 8, shipping: 2, category: "general", operations: ["labeling", "labeling"] } as const;
  assert.equal(calculateServices(tariff, input), 31_460n);
  assert.equal(calculateServices(tariff, { ...input, category: "other" }), null);
  assert.equal(calculateServices(tariff, { ...input, operations: ["inventory"] }), null);
});

test("целые значения и календарные даты проверяются строго", () => {
  assert.equal(readInteger("1e2", 1, 1000), null);
  assert.equal(readInteger("0", 1, 1000), null);
  assert.equal(readInteger("100", 1, 1000), 100);
  assert.equal(isCalendarDate("2027-02-29"), false);
  assert.equal(isCalendarDate("2028-02-29"), true);
});
