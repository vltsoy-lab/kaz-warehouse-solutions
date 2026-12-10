export type EspoConfig = { baseUrl: URL; apiKey: string; externalField: string };
export type DeliveryPayload = {
  requestId: string;
  receivedAt: Date;
  name: string;
  company: string;
  email?: string;
  phone?: string;
  kind: "rent" | "services";
  source: string;
  parameters: object;
  estimate: object | null;
  consent: { version: string };
};

export type DeliveryFailure = { ok: false; code: string; retry: boolean; retryAfterSeconds?: number };
export type DeliveryResult = { ok: true; crmId: string } | DeliveryFailure;

export function espoConfig(env: Record<string, string | undefined> = process.env): EspoConfig | null {
  const apiKey = env.ESPOCRM_API_KEY?.trim();
  const externalField = env.ESPOCRM_EXTERNAL_ID_FIELD?.trim();
  if (!apiKey || !externalField || !/^c[A-Z][a-zA-Z0-9]{1,60}$/.test(externalField)) return null;
  try {
    const baseUrl = new URL(env.ESPOCRM_BASE_URL ?? "");
    if (baseUrl.protocol !== "https:" || baseUrl.username || baseUrl.password || baseUrl.search || baseUrl.hash) return null;
    baseUrl.pathname = baseUrl.pathname.replace(/\/+$/, "") + "/";
    return { baseUrl, apiKey, externalField };
  } catch {
    return null;
  }
}

function record(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : null;
}

function crmId(value: unknown): string | null {
  const id = record(value)?.id;
  return typeof id === "string" && /^[a-zA-Z0-9_-]{1,80}$/.test(id) ? id : null;
}

function statusFailure(response: Response): DeliveryFailure {
  const { status } = response;
  const header = response.headers.get("retry-after");
  const wait = header && (/^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000);
  const retryAfterSeconds = wait && Number.isFinite(wait) && wait > 0 ? Math.ceil(wait) : undefined;
  return {
    ok: false, code: `espo_http_${status}`,
    retry: status === 408 || status === 409 || status === 425 || status === 429 || status >= 500,
    retryAfterSeconds,
  };
}

async function readResponse(response: Response): Promise<unknown> {
  const reader = response.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let size = 0;
  let json = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 65_536) {
      await reader.cancel();
      return null;
    }
    json += decoder.decode(value, { stream: true });
  }
  try { return JSON.parse(json + decoder.decode()) as unknown; } catch { return null; }
}

export async function deliverEspoLead(config: EspoConfig, lead: DeliveryPayload, send: typeof fetch = fetch): Promise<DeliveryResult> {
  const endpoint = new URL("api/v1/Lead", config.baseUrl);
  const lookup = new URL(endpoint.href);
  lookup.searchParams.set("searchParams", JSON.stringify({
    maxSize: 2,
    select: `id,${config.externalField}`,
    where: [{ type: "equals", attribute: config.externalField, value: lead.requestId }],
  }));

  const options: RequestInit = { redirect: "manual", cache: "no-store" };
  const headers = { "X-Api-Key": config.apiKey, Accept: "application/json" };
  try {
    const search = await send(lookup, { ...options, headers, signal: AbortSignal.timeout(5_000) });
    if (!search.ok) {
      await search.body?.cancel();
      return statusFailure(search);
    }
    const list = record(await readResponse(search))?.list;
    if (!Array.isArray(list) || list.some((item) => record(item)?.[config.externalField] !== lead.requestId)) {
      return { ok: false, retry: false, code: "espo_lookup_schema" };
    }
    if (list.length > 1) return { ok: false, retry: false, code: "espo_external_id_not_unique" };
    if (list.length === 1) {
      const existing = crmId(list[0]);
      return existing ? { ok: true, crmId: existing } : { ok: false, retry: false, code: "espo_lookup_schema" };
    }

    const response = await send(endpoint, {
      ...options, method: "POST", signal: AbortSignal.timeout(5_000),
      headers: { ...headers, "Content-Type": "application/json", "X-Skip-Duplicate-Check": "true" },
      body: JSON.stringify({
        [config.externalField]: lead.requestId,
        lastName: lead.name,
        accountName: lead.company,
        emailAddress: lead.email,
        phoneNumber: lead.phone,
        description: JSON.stringify({
          kind: lead.kind, parameters: lead.parameters, estimate: lead.estimate,
          source: lead.source, receivedAt: lead.receivedAt.toISOString(), consentVersion: lead.consent.version,
        }),
      }),
    });
    if (!response.ok) {
      await response.body?.cancel();
      return statusFailure(response);
    }
    const created = crmId(await readResponse(response));
    // A malformed response may follow a committed POST. The next attempt first looks up the same ID.
    return created ? { ok: true, crmId: created } : { ok: false, retry: true, code: "espo_create_schema" };
  } catch {
    return { ok: false, retry: true, code: "espo_transport" };
  }
}
