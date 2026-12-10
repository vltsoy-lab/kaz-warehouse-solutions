import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog, publishedBlocks, publishedValue } from "../src/content/catalog.ts";
import type { ContentRecord, WarehouseBlock } from "../src/content/catalog.ts";

test("публикуется только утверждённая запись с источником и датой", () => {
  const approved = catalog.brand;
  assert.equal(publishedValue(approved), "Kaz Warehouse Solutions");
  assert.equal(publishedValue({ ...approved, verified: false }), null);
  assert.equal(publishedValue({ ...approved, source: " " }), null);
  assert.equal(publishedValue({ ...approved, lastVerifiedAt: "invalid" }), null);
  assert.equal(publishedValue({ ...approved, publicationStatus: "draft" }), null);
});

test("данные объекта закрыты до подтверждения", () => {
  for (const [key, record] of Object.entries(catalog)) {
    if (key !== "brand") assert.equal(publishedValue<unknown>(record), null);
  }
});

test("каталог принимает только отдельно утверждённые блоки с допустимым slug", () => {
  const block: ContentRecord<WarehouseBlock> = {
    ...catalog.brand,
    value: { slug: "fixture-a", title: "Тестовый блок", areaM2: 100, status: "available", availableFrom: "2026-12-15", specifications: [], photos: [] },
  };
  const draft = { ...block, verified: false, value: { ...block.value, slug: "fixture-draft" } };
  const invalid = { ...block, value: { ...block.value, slug: "../invalid" } };
  const collection = { ...catalog.brand, value: [block, draft, invalid] };

  assert.deepEqual(publishedBlocks(collection).map(({ block: entry }) => entry.slug), ["fixture-a"]);
  assert.deepEqual(publishedBlocks({ ...collection, publicationStatus: "draft" }), []);
});
