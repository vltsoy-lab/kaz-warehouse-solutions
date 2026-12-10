import { resolve } from "node:path";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { analyticsConfig } from "./src/analytics/config";

export default function nextConfig(phase: string): NextConfig {
  const development = phase === PHASE_DEVELOPMENT_SERVER;
  const analytics = analyticsConfig();
  const google = analytics?.ga || analytics?.gtm;
  const yandex = analytics?.metrica;
  const scriptSources = [
    "'self'", "'unsafe-inline'",
    ...(google ? ["https://www.googletagmanager.com"] : []),
    ...(yandex ? ["https://mc.yandex.ru"] : []),
  ];
  const measurement = [
    ...(google ? ["https://www.googletagmanager.com", "https://*.google-analytics.com", "https://analytics.google.com"] : []),
    ...(yandex ? ["https://mc.yandex.ru"] : []),
  ];
  const policy = [
    "default-src 'self'",
    `script-src ${scriptSources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    ["img-src 'self' data: blob:", ...measurement].join(" "),
    ["connect-src 'self'", ...measurement].join(" "),
    "object-src 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join("; ");

  return {
    poweredByHeader: false,
    turbopack: { root: resolve(__dirname, "../..") },
    outputFileTracingRoot: resolve(__dirname, "../.."),
    async headers() {
      return [{
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          ...(!development ? [
            { key: "Strict-Transport-Security", value: "max-age=31536000" },
            { key: "Content-Security-Policy", value: policy },
          ] : []),
        ],
      }, {
        source: "/demo/crm/:token",
        headers: [
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      }];
    },
  };
}
