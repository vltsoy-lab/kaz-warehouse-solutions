import type { Metadata } from "next";
import { siteLocale } from "./routes";
import { catalog, publishedBlocks, publishedValue } from "./catalog";

export const noIndex = { index: false, follow: false };

export function publicationOrigin(env = process.env): URL | null {
  if (env.NODE_ENV === "development" || (env.VERCEL_ENV && env.VERCEL_ENV !== "production")) return null;
  return env.WEBSITE_INDEXING === "true" ? siteOrigin(env) : null;
}

export function siteOrigin(env = process.env): URL | null {
  if (!env.WEBSITE_PUBLIC_URL) return null;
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

export function indexablePaths(): string[] {
  const paths = ["/", "/faq"];
  if (publishedValue(catalog.warehouse)) paths.push("/warehouse");
  if (publishedValue(catalog.location)) paths.push("/location");
  if (publishedValue(catalog.company)) paths.push("/about");
  const contacts = publishedValue(catalog.contacts);
  if (contacts?.email || contacts?.phone || contacts?.whatsapp) paths.push("/contacts");
  if (publishedValue(catalog.services)?.length) paths.push("/services");
  const available = publishedBlocks().filter(({ block }) => block.status === "available");
  if (available.length) paths.push("/rent", ...available.map(({ block }) => `/rent/${block.slug}`));
  return paths;
}

export function canonicalUrl(path: string) {
  const origin = publicationOrigin();
  return origin && indexablePaths().includes(path) ? new URL(path, origin) : null;
}

export function publicMetadata(path: string, title: string, description: string): Metadata {
  const url = canonicalUrl(path);
  if (!url) return { title, description, robots: noIndex };

  const cover = publishedValue(catalog.photos)?.[0];
  return {
    title,
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      title, description, url, locale: siteLocale.openGraph, type: "website",
      siteName: publishedValue(catalog.brand) ?? undefined,
      ...(cover && ["/", "/warehouse"].includes(path) ? {
        images: [{ url: new URL(cover.src, url), width: cover.width, height: cover.height, alt: cover.alt }],
      } : {}),
    },
  };
}
