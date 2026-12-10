import type { Metadata } from "next";
import { siteLocale } from "./routes";

export const noIndex = { index: false, follow: false };

export function publicationOrigin(env = process.env): URL | null {
  if (env.WEBSITE_INDEXING !== "true" || !env.WEBSITE_PUBLIC_URL) return null;

  try {
    const url = new URL(env.WEBSITE_PUBLIC_URL);
    const hostname = url.hostname;
    return url.protocol === "https:" &&
      !url.username && !url.password && !url.search && !url.hash && !url.port &&
      url.pathname === "/" && hostname.includes(".") &&
      !/^[\d.]+$/.test(hostname) &&
      !/\.(localhost|local|test|invalid|example)$/.test(hostname)
      ? url
      : null;
  } catch {
    return null;
  }
}

export function publicMetadata(path: string, title: string, description: string): Metadata {
  const origin = publicationOrigin();
  if (!origin) return { title, description, robots: noIndex };

  const url = new URL(path, origin);
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: { title, description, url, locale: siteLocale.openGraph, type: "website" },
  };
}
