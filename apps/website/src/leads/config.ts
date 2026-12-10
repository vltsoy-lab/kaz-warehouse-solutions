import { espoConfig } from "@integration/espocrm";
import { catalog, publishedValue } from "@/content/catalog";
import { siteOrigin } from "@/content/publication";
import { consentText, consentVersion } from "./contract";
import type { IntakeForm } from "./contract";

export function productionConsent() {
  const consent = publishedValue(catalog.leadConsent);
  return consent?.text.trim() && /^[a-zA-Z0-9_.-]{1,80}$/.test(consent.version) && publishedValue(catalog.privacy)?.length
    ? consent
    : null;
}

export function leadMode(env = process.env) {
  if (env.NODE_ENV === "development" && !env.VERCEL_ENV) return "development";
  if (!env.LEADS_DATABASE_URL || (env.LEADS_RATE_SECRET?.length ?? 0) < 32) return "disabled";
  if (env.VERCEL_ENV === "preview") return "preview";
  if (env.VERCEL_ENV === "production" && env.LEADS_PRODUCTION_ENABLED === "true" && env.ESPOCRM_CRON_ENABLED === "true" &&
    (env.CRON_SECRET?.length ?? 0) >= 32 && espoConfig(env) && siteOrigin(env) && productionConsent()) {
    return "production";
  }
  return "disabled";
}

export function intakeForm(): IntakeForm | null {
  const mode = leadMode();
  if (mode === "disabled") return null;
  const consent = mode === "production" ? productionConsent() : { version: consentVersion, text: consentText };
  return consent ? { mode, consent } : null;
}
