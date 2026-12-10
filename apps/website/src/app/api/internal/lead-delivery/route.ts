import { createHash, timingSafeEqual } from "node:crypto";
import { espoConfig } from "@integration/espocrm";
import { leadMode } from "@/leads/config";
import { drainDelivery } from "@/leads/worker";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 45;

function response(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

export async function GET(request: Request) {
  const token = process.env.CRON_SECRET;
  const digest = (value: string) => createHash("sha256").update(value).digest();
  if (!token || token.length < 32 ||
    !timingSafeEqual(digest(request.headers.get("authorization") ?? ""), digest(`Bearer ${token}`))) {
    return response({ error: "UNAUTHORIZED" }, 401);
  }
  const mode = leadMode();
  const driver = process.env.VERCEL_ENV === "production" && process.env.LEADS_DATABASE_URL && espoConfig()
    ? "espo"
    : mode === "preview" || mode === "development" ? "mock" : null;
  if (!driver) return response({ error: "DELIVERY_DISABLED" }, 503);

  try {
    const counts = await drainDelivery(driver);
    return response(counts, counts.dead || counts.overdue ? 503 : 200);
  } catch {
    console.error("lead_delivery_unavailable");
    return response({ error: "DELIVERY_UNAVAILABLE" }, 503);
  }
}
