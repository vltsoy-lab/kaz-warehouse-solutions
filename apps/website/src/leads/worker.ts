import { randomUUID } from "node:crypto";
import { deliverEspoLead, espoConfig } from "@integration/espocrm";
import type { DeliveryResult } from "@integration/espocrm";
import { claimDelivery, deliveryBacklog, finishDelivery } from "./store";
import type { DeliveryMode } from "./store";

export async function drainDelivery(mode: DeliveryMode, onlyRequestId?: string) {
  const config = mode === "espo" ? espoConfig() : null;
  if (mode === "espo" && !config) throw new Error("EspoCRM driver is unavailable");
  const jobs = await claimDelivery(mode, randomUUID(), onlyRequestId);
  const outcomes = await Promise.all(jobs.map(async (job) => {
    const result: DeliveryResult = config
      ? await deliverEspoLead(config, { ...job.payload, requestId: job.request_id, receivedAt: job.received_at })
      : { ok: true, crmId: `mock:${job.request_id}` };
    return finishDelivery(job, result);
  }));
  const delivered = outcomes.filter((state) => state === "delivered").length;
  if (onlyRequestId) return { delivered, retried: 0, dead: 0, overdue: 0 };

  const backlog = await deliveryBacklog(mode);
  const retried = outcomes.filter((state) => state === "pending").length;
  if (backlog.dead || backlog.overdue) console.error("lead_delivery_backlog", { mode, ...backlog });
  return { delivered, retried, ...backlog };
}
