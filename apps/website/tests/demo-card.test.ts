import assert from "node:assert/strict";
import { test } from "node:test";
import { demoCardId, demoCardPath } from "../src/leads/demo-card.ts";

test("CRM card token is bound to one request and expires after 24 hours", () => {
  const id = "13fb4f9a-b5ce-4902-aef8-f82c0c5646a2";
  const secret = "fixture-demo-key";
  const now = Date.parse("2026-12-10T08:00:00Z");
  const token = demoCardPath(id, secret, now).split("/").at(-1) ?? "";
  assert.equal(demoCardId(token, secret, now), id);
  assert.equal(demoCardId(token, "another", now), null);
  assert.equal(demoCardId(token.replace("13fb4f9a", "23fb4f9a"), secret, now), null);
  assert.equal(demoCardId(id, secret, now), null);
  assert.equal(demoCardId(token, secret, now + 86_400_000), null);
});
