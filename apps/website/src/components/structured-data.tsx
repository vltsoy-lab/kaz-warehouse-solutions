import { pageGraph } from "@/content/structured-data";

export function StructuredData({ path, breadcrumbs }: { path: string; breadcrumbs?: Parameters<typeof pageGraph>[1] }) {
  const data = pageGraph(path, breadcrumbs);
  if (!data) return null;
  // An approved content field may contain markup. Escape the opening angle bracket for HTML.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
