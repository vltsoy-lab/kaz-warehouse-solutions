import type { MetadataRoute } from "next";
import { publicationOrigin } from "@/content/publication";
import { indexablePaths } from "@/content/routes";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicationOrigin();
  return origin ? indexablePaths.map((path) => ({ url: new URL(path, origin).href })) : [];
}
