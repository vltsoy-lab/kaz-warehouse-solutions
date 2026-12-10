export const analyticsEvents = [
  "view_warehouse", "view_warehouse_block", "calculator_started", "calculator_completed",
  "generate_offer_request", "lead_submitted", "whatsapp_click", "tour_booking",
] as const;

export type AnalyticsEvent = typeof analyticsEvents[number];
export type QuoteFlow = "rent" | "services";

const attributionFields = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;
export type Attribution = Partial<Record<typeof attributionFields[number], string>>;
export type AttributionAllowlist = Partial<Record<typeof attributionFields[number], readonly string[]>>;

export function attributionAllowlist(value?: string): AttributionAllowlist {
  try {
    const parsed: unknown = JSON.parse(value ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    return Object.fromEntries(attributionFields.flatMap((field) => {
      const values: unknown = (parsed as Record<string, unknown>)[field];
      if (!Array.isArray(values)) return [];
      const approved = values.slice(0, 150).filter((entry): entry is string =>
        typeof entry === "string" && /^[a-z0-9][a-z0-9_-]{0,63}$/.test(entry));
      return [[field, approved]];
    }));
  } catch {
    return {};
  }
}

export function approvedAttribution(search: string, allowlist: AttributionAllowlist): Attribution {
  const query = new URLSearchParams(search);
  return Object.fromEntries(attributionFields.flatMap((field) => {
    const values = query.getAll(field);
    return values.length === 1 && allowlist[field]?.includes(values[0]) ? [[field, values[0]]] : [];
  }));
}

export type AnalyticsConfig = {
  origin: string;
  gtm?: string;
  ga?: string;
  metrica?: number;
  attribution: AttributionAllowlist;
  blockPaths: readonly string[];
};

export function confirmedLead(receipt: { status: string; crm: string; duplicate: boolean }) {
  return receipt.status === "saved" && !receipt.duplicate && ["queued", "delivered"].includes(receipt.crm);
}
