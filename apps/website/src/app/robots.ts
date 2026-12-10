import type { MetadataRoute } from "next";
import { publicationOrigin } from "@/content/publication";

export default function robots(): MetadataRoute.Robots {
  const origin = publicationOrigin();
  if (origin) return { rules: { userAgent: "*", allow: "/" }, sitemap: new URL("/sitemap.xml", origin).href };
  return { rules: { userAgent: "*", disallow: "/" } };
}
