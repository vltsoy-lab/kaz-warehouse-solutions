import { createHmac, randomUUID } from "node:crypto";
import { leadMode, productionConsent } from "@/leads/config";
import { siteOrigin } from "@/content/publication";
import { consentVersion, leadSchema } from "@/leads/contract";
import type { Lead } from "@/leads/contract";
import { existingLead, leadReceipt, saveLead, takeRateLimit } from "@/leads/store";
import { drainDelivery } from "@/leads/worker";
import { demoCardPath } from "@/leads/demo-card";
import { quoteRent, quoteServices } from "@/quotes/actions";

export const runtime = "nodejs";
const maxBody = 8_192;
const uuidV4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function json(body: unknown, status: number, headers?: Record<string, string>) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function error(code: string, status: number, headers?: Record<string, string>) {
  return json({ error: { code } }, status, headers);
}

async function readBody(request: Request) {
  if (Number(request.headers.get("content-length")) > maxBody) return { tooLarge: true } as const;
  const reader = request.body?.getReader();
  if (!reader) return {};
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let bytes = 0;
  let body = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBody) {
        await reader.cancel();
        return { tooLarge: true } as const;
      }
      body += decoder.decode(value, { stream: true });
    }
    return { payload: JSON.parse(body + decoder.decode()) as unknown };
  } catch {
    return {};
  } finally {
    reader.releaseLock();
  }
}

async function recalculate(lead: Lead) {
  const form = new FormData();
  const { parameters } = lead;
  for (const [key, value] of Object.entries(parameters)) {
    if (typeof value === "boolean") {
      if (value) form.set(key, "on");
    } else if (Array.isArray(value)) {
      for (const item of value) form.append(key, item);
    } else {
      form.set(key, String(value));
    }
  }
  const result = await (lead.kind === "rent" ? quoteRent : quoteServices)({ status: "idle" }, form);
  if (result.status === "error") return { invalid: true } as const;
  const estimate = result.status === "quote" && !result.demo
    ? { version: result.version, totalTiyn: result.totalTiyn, currency: "KZT" as const }
    : null;
  return { estimate };
}

export async function POST(request: Request) {
  const mode = leadMode();
  if (mode === "disabled") return error("INTAKE_UNAVAILABLE", 503);
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const protocol = mode === "development" ? new URL(request.url).protocol : "https:";
  if (mode === "production" && siteOrigin()?.host !== host) return error("ORIGIN_REJECTED", 403);
  if (origin && (!host || origin !== `${protocol}//${host}`)) return error("ORIGIN_REJECTED", 403);
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return error("UNSUPPORTED_MEDIA_TYPE", 415);
  }
  const key = request.headers.get("idempotency-key")?.toLowerCase();
  if (!key || !uuidV4.test(key)) return error("INVALID_IDEMPOTENCY_KEY", 400);

  const { tooLarge, payload } = await readBody(request);
  if (tooLarge) return error("BODY_TOO_LARGE", 413);
  if (payload === undefined) return error("INVALID_JSON", 400);
  const parsed = leadSchema.safeParse(payload);
  if (!parsed.success) return error("INVALID_LEAD", 422);

  const { website, ...lead } = parsed.data;
  void website;
  if (mode === "preview" && (lead.phone || !/@example\.(com|org|net)$/i.test(lead.email ?? ""))) {
    return error("TEST_CONTACT_REQUIRED", 422);
  }
  if (lead.kind === "services") {
    lead.parameters.operations = [...new Set(lead.parameters.operations)].sort();
  }
  const secret = process.env.LEADS_RATE_SECRET || "local-development-only";
  const digest = (value: string) => createHmac("sha256", secret).update(value).digest("hex");
  const hash = digest(`payload:${JSON.stringify(lead)}`);
  function receipt(row: Parameters<typeof leadReceipt>[0], duplicate: boolean) {
    const result = leadReceipt(row, duplicate);
    return mode !== "production" && row.mode === "mock"
      ? { ...result, demoCard: demoCardPath(row.request_id, secret) }
      : result;
  }

  try {
    const existing = await existingLead(key);
    if (existing) return existing.payload_hash === hash
      ? json(receipt(existing, true), 200)
      : error("IDEMPOTENCY_CONFLICT", 409);

    const version = mode === "production" ? productionConsent()?.version : consentVersion;
    if (lead.consent.version !== version) return error("CONSENT_VERSION_MISMATCH", 422);

    const client = mode === "development" ? "local" : request.headers.get("x-vercel-forwarded-for")?.split(",")[0].trim();
    if (!(await takeRateLimit(digest(`caller:${client || "unknown"}`)))) {
      return error("RATE_LIMITED", 429, { "Retry-After": "600" });
    }

    const calculation = await recalculate(lead);
    if (calculation.invalid) return error("INVALID_PARAMETERS", 422);

    const requestId = randomUUID();
    const driver = mode === "production" ? "espo" : "mock";
    const saved = await saveLead(key, requestId, hash, { ...lead, estimate: calculation.estimate }, driver);
    if (saved.row.payload_hash !== hash) return error("IDEMPOTENCY_CONFLICT", 409);
    if (driver === "mock" && !saved.duplicate) {
      try {
        const result = await drainDelivery("mock", requestId);
        if (result.delivered) saved.row.state = "delivered";
      } catch {
        // The committed queue still owns this request.
        console.error("lead_mock_delivery_deferred");
      }
    }
    return json(receipt(saved.row, saved.duplicate), saved.duplicate ? 200 : 201);
  } catch {
    console.error("lead_intake_unavailable");
    return error("INTAKE_UNAVAILABLE", 503);
  }
}
