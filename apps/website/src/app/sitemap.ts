import type { MetadataRoute } from "next";
import { indexablePaths, publicationOrigin } from "@/content/publication";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = publicationOrigin();
  return origin ? indexablePaths().map((path) => ({ url: new URL(path, origin).href })) : [];
}
