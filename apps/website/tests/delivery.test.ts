import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { deliverEspoLead, espoConfig } from "../../../services/integration-api/src/espocrm.ts";
import type { DeliveryPayload } from "../../../services/integration-api/src/espocrm.ts";
import { retryDelay } from "../src/leads/delivery-policy.ts";
import { claimDelivery, deliveryBacklog, existingLead, finishDelivery, leadReceipt, saveLead } from "../src/leads/store.ts";

const requestId = "13fb4f9a-b5ce-4902-aef8-f82c0c5646a2";
const config = { baseUrl: new URL("https://crm.example.org/espocrm/"), apiKey: "fixture", externalField: "cExternalRequestId" };
const payload: DeliveryPayload = {
  requestId, receivedAt: new Date("2026-12-10T08:00:00Z"),
  name: "Fixture Name", company: "Fixture Company", email: "lead@example.com",
  kind: "rent", parameters: { area: 100 }, source: "/calculator", estimate: null, consent: { version: "fixture" },
};

test("EspoCRM validates configuration and looks up the stable external ID before POST", async () => {
  const validated = espoConfig({
    ESPOCRM_BASE_URL: "https://crm.example.org/espocrm",
    ESPOCRM_API_KEY: "fixture", ESPOCRM_EXTERNAL_ID_FIELD: "cExternalRequestId",
  });
  assert.equal(validated?.baseUrl.href, config.baseUrl.href);
  assert.equal(espoConfig({ ESPOCRM_BASE_URL: "http://crm.example.org", ESPOCRM_API_KEY: "fixture", ESPOCRM_EXTERNAL_ID_FIELD: "cExternalRequestId" }), null);

  const calls: string[] = [];
  const send: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.pathname, "/espocrm/api/v1/Lead");
    assert.equal(init?.redirect, "manual");
    assert.equal(new Headers(init?.headers).get("X-Api-Key"), config.apiKey);
    calls.push(init?.method ?? "GET");
    if (!init?.method) {
      const query = JSON.parse(url.searchParams.get("searchParams") ?? "");
      assert.equal(query.where[0].value, requestId);
      return Response.json({ list: [] });
    }
    assert.equal(JSON.parse(String(init.body)).cExternalRequestId, requestId);
    return Response.json({ id: "espo-a" }, { status: 201 });
  };
  assert.deepEqual(await deliverEspoLead(config, payload, send), { ok: true, crmId: "espo-a" });
  assert.deepEqual(calls, ["GET", "POST"]);
});

test("reconciles a committed Lead after a lost response and does not repeat creation", async () => {
  let created = false;
  let posts = 0;
  const send: typeof fetch = async (_input, init) => {
    if (!init?.method) return Response.json({ list: created ? [{ id: "espo-b", cExternalRequestId: requestId }] : [] });
    posts++;
    created = true;
    throw new Error("connection dropped after POST");
  };
  assert.deepEqual(await deliverEspoLead(config, payload, send), { ok: false, retry: true, code: "espo_transport" });
  assert.deepEqual(await deliverEspoLead(config, payload, send), { ok: true, crmId: "espo-b" });
  assert.equal(posts, 1);
});

test("EspoCRM 429 respects Retry-After, while authentication and schema failures stop", async () => {
  const limited = await deliverEspoLead(config, payload, async () => new Response(null, { status: 429, headers: { "Retry-After": "300" } }));
  assert.deepEqual(limited, { ok: false, retry: true, code: "espo_http_429", retryAfterSeconds: 300 });
  assert.equal(retryDelay(1, 300), 300);
  assert.equal(retryDelay(4), 480);
  assert.equal(retryDelay(8, 100_000), 86_400);
  const denied = await deliverEspoLead(config, payload, async () => new Response(null, { status: 403 }));
  assert.equal(!denied.ok && denied.retry, false);
  const ambiguous = await deliverEspoLead(config, payload, async () => Response.json({
    list: [{ id: "a", cExternalRequestId: requestId }, { id: "b", cExternalRequestId: requestId }],
  }));
  assert.deepEqual(ambiguous, { ok: false, retry: false, code: "espo_external_id_not_unique" });
});

test("outbox saves once, separates mock jobs and fences competing delivery workers", async () => {
  Reflect.set(process.env, "NODE_ENV", "development");
  process.env.LEADS_DEV_DB_PATH = "memory://";
  delete process.env.LEADS_DATABASE_URL;
  delete process.env.VERCEL_ENV;
  const key = randomUUID();
  const saved = await saveLead(key, requestId, "hash", payload, "espo");
  assert.equal(leadReceipt(saved.row, false).crm, "queued");
  assert.equal((await saveLead(key, randomUUID(), "hash", payload, "espo")).duplicate, true);
  assert.equal((await claimDelivery("mock", randomUUID())).length, 0);
  const batches = await Promise.all([claimDelivery("espo", randomUUID()), claimDelivery("espo", randomUUID())]);
  assert.equal(batches.flat().length, 1);
  const [job] = batches.flat();
  assert.equal(await finishDelivery({ ...job, lease_token: randomUUID() }, { ok: true, crmId: "wrong" }), undefined);
  assert.equal(await finishDelivery(job, { ok: false, retry: true, code: "espo_http_503" }), "pending");
  assert.equal((await claimDelivery("espo", randomUUID())).length, 0);
  assert.equal((await existingLead(key))?.state, "pending");

  const failingId = randomUUID();
  await saveLead(randomUUID(), failingId, "failed", payload, "espo");
  const [failed] = await claimDelivery("espo", randomUUID(), failingId);
  assert.equal(await finishDelivery(failed, { ok: false, retry: false, code: "espo_http_403" }), "dead");
  assert.deepEqual(await deliveryBacklog("espo"), { dead: 1, overdue: 0 });

  const goodId = randomUUID();
  const goodKey = randomUUID();
  await saveLead(goodKey, goodId, "ok", payload, "espo");
  const [good] = await claimDelivery("espo", randomUUID(), goodId);
  assert.equal(await finishDelivery(good, { ok: true, crmId: "espo-c" }), "delivered");
  const read = await existingLead(goodKey);
  assert.ok(read);
  assert.equal(leadReceipt(read, true).crm, "delivered");
});
