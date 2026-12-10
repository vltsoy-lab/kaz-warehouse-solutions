import assert from "node:assert/strict";
import { test } from "node:test";
import { approvedAttribution, attributionAllowlist, confirmedLead } from "../src/analytics/model.ts";

test("аналитика принимает только разрешённые метки без дублей", () => {
  const allowed = attributionAllowlist('{"utm_source":["yandex"],"utm_campaign":["lease"],"utm_term":["name@example.com"],"gclid":["abc"]}');
  assert.deepEqual(approvedAttribution("?utm_source=yandex&utm_campaign=lease&utm_term=name%40example.com&gclid=abc", allowed), {
    utm_source: "yandex", utm_campaign: "lease",
  });
  assert.deepEqual(approvedAttribution("?utm_source=yandex&utm_source=unapproved&utm_medium=secret", allowed), {});
  assert.deepEqual(attributionAllowlist("["), {});
});

test("mock, повторный ответ и несохранённая заявка не дают конверсию", () => {
  assert.equal(confirmedLead({ status: "saved", crm: "mocked", duplicate: false }), false);
  assert.equal(confirmedLead({ status: "saved", crm: "queued", duplicate: true }), false);
  assert.equal(confirmedLead({ status: "pending", crm: "queued", duplicate: false }), false);
  assert.equal(confirmedLead({ status: "saved", crm: "queued", duplicate: false }), true);
});
