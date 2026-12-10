import { analyticsEvents, approvedAttribution } from "./model";
import type { AnalyticsConfig, AnalyticsEvent, Attribution, QuoteFlow } from "./model";
import { consentSnapshot } from "./preferences";

type Command = (...args: unknown[]) => void;
type Metrica = Command & { a?: IArguments[]; l?: number };
const scope = () => window as Window & {
  dataLayer?: unknown[];
  gtag?: Command;
  ym?: Metrica;
};

let active: AnalyticsConfig | null = null;
let google: Command | undefined;
let attribution: Attribution = {};
const tagScripts: HTMLScriptElement[] = [];

function loadTag(src: string) {
  const script = document.createElement("script");
  script.async = true;
  script.referrerPolicy = "no-referrer";
  script.src = src;
  tagScripts.push(script);
  document.head.append(script);
}

const denied = { analytics_storage: "denied", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" };
const staticPaths = [
  "/", "/warehouse", "/rent", "/calculator", "/service-request", "/location",
  "/about", "/contacts", "/faq", "/privacy", "/cookies", "/services",
];

function knownPath(path: string, config: AnalyticsConfig) {
  return staticPaths.includes(path) || config.blockPaths.includes(path);
}

function readLandingParameters(config: AnalyticsConfig) {
  const current = new URL(window.location.href);
  const campaign = approvedAttribution(current.search, config.attribution);
  if (Object.keys(campaign).length) attribution = campaign;
  // Current routes have no functional query parameters. Remove untrusted values before loading SDKs.
  if (current.search || (current.hash && current.hash !== "#main")) {
    window.history.replaceState(window.history.state, "", current.pathname + (current.hash === "#main" ? "#main" : ""));
  }
}

export function startAnalytics(config: AnalyticsConfig) {
  if (consentSnapshot() !== "accepted" || !knownPath(window.location.pathname, config)) return;
  readLandingParameters(config);
  if (active) return;
  active = config;
  const w = scope();
  if (config.gtm || config.ga) {
    const layer = w.dataLayer ??= [];
    // The Google tag consumes the arguments object in its command queue.
    // eslint-disable-next-line prefer-rest-params
    google = function () { layer.push(arguments); };
    w.gtag = google;
    google("consent", "default", denied);
    google("consent", "update", { ...denied, analytics_storage: "granted" });
    if (config.gtm) {
      layer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      loadTag(`https://www.googletagmanager.com/gtm.js?id=${config.gtm}`);
    } else if (config.ga) {
      google("js", new Date());
      google("config", config.ga, {
        send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false,
        ignore_referrer: true, page_referrer: "", page_location: config.origin, cookie_domain: "none",
      });
      loadTag(`https://www.googletagmanager.com/gtag/js?id=${config.ga}`);
    }
  }

  if (config.metrica) {
    // Preserve the queue shape of the official Metrica bootstrap.
    // eslint-disable-next-line prefer-rest-params
    const queue: Metrica = function () { (queue.a ??= []).push(arguments); };
    queue.l = Date.now();
    w.ym = queue;
    queue(config.metrica, "init", {
      defer: true, clickmap: false, trackLinks: false, trackHash: false, webvisor: false, ecommerce: false,
    });
    loadTag("https://mc.yandex.ru/metrika/tag.js");
  }
}

export function trackAnalytics(event: AnalyticsEvent, flow?: QuoteFlow) {
  if (!active || consentSnapshot() !== "accepted" || !analyticsEvents.includes(event)) return false;
  readLandingParameters(active);

  const path = window.location.pathname;
  if (!knownPath(path, active)) return false;
  const data = {
    ...attribution,
    event_id: crypto.randomUUID(),
    page_location: new URL(path, active.origin).href,
    ...(flow === "rent" || flow === "services" ? { flow } : {}),
  };
  const w = scope();
  if (active.gtm) w.dataLayer?.push({ event, ...data });
  if (active.ga) google?.("event", event, data);
  if (active.metrica) w.ym?.(active.metrica, "reachGoal", event, data);
  return true;
}

export function stopAnalytics() {
  if (!active) return false;
  if (active.ga) Reflect.set(window, `ga-disable-${active.ga}`, true);
  active = null;
  attribution = {};
  google = undefined;
  for (const script of tagScripts.splice(0)) script.remove();
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0].trim();
    if (!/^(_ga(?:_[A-Z0-9]+)?|_gid|_ym_.+)$/.test(name)) continue;
    document.cookie = `${name}=; Max-Age=0; Path=/`;
    document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${location.hostname.replace(/^www\./, "")}`;
  }
  return true;
}
