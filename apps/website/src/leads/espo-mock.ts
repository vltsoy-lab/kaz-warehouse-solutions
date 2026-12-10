import type { Lead } from "./contract";

export type LeadEstimate = { version: string; totalTiyn: string; currency: "KZT" };

export function mockEspoLead(requestId: string, lead: Lead, estimate: LeadEstimate | null) {
  return {
    externalId: requestId,
    lastName: lead.name,
    accountName: lead.company,
    emailAddress: lead.email,
    phoneNumber: lead.phone,
    description: JSON.stringify({ kind: lead.kind, parameters: lead.parameters, estimate, source: lead.source }),
  };
}

export function deliverMockLead(payload: ReturnType<typeof mockEspoLead>) {
  return { mode: "mocked" as const, externalId: `mock:${payload.externalId}` };
}
