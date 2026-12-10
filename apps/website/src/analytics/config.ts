import { publicationOrigin } from "../content/publication";
import { publishedBlocks } from "../content/catalog";
import { attributionAllowlist } from "./model";
import type { AnalyticsConfig } from "./model";

export function analyticsConfig(env = process.env): AnalyticsConfig | null {
  const origin = publicationOrigin(env);
  if (!origin || env.WEBSITE_ANALYTICS_ENABLED !== "true") return null;

  const gtm = /^GTM-[A-Z0-9]{5,12}$/.test(env.WEBSITE_GTM_ID ?? "") ? env.WEBSITE_GTM_ID : undefined;
  const ga = !gtm && /^G-[A-Z0-9]{6,15}$/.test(env.WEBSITE_GA4_ID ?? "") ? env.WEBSITE_GA4_ID : undefined;
  const metrica = /^\d{5,12}$/.test(env.WEBSITE_METRICA_ID ?? "") ? Number(env.WEBSITE_METRICA_ID) : undefined;
  if (!gtm && !ga && !metrica) return null;

  return {
    origin: origin.origin, gtm, ga, metrica,
    attribution: attributionAllowlist(env.WEBSITE_ANALYTICS_UTM_ALLOWLIST),
    blockPaths: publishedBlocks().map(({ block }) => `/rent/${block.slug}`),
  };
}
