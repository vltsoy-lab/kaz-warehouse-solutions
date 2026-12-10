import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/content";
import { sectionContent } from "@/components/section-content";
import { catalog, publishedValue } from "@/content/catalog";
import { noIndex, publicMetadata } from "@/content/publication";
import { indexablePaths, isSection, previewSections, sections } from "@/content/routes";

type Props = { params: Promise<{ section: string }> };

export const dynamicParams = false;

function resolveSection(slug: string) {
  if (slug === "service-request" && process.env.NODE_ENV === "development") return previewSections[slug];
  if (!isSection(slug)) notFound();
  if (slug === "services" && !publishedValue(catalog.services)?.length) notFound();
  return sections[slug];
}

export function generateStaticParams() {
  const slugs = Object.keys(sections).filter((slug) => slug !== "services" || publishedValue(catalog.services)?.length);
  if (process.env.NODE_ENV === "development") slugs.push(...Object.keys(previewSections));
  return slugs.map((section) => ({ section }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  const content = resolveSection(section);
  const path = `/${section}`;
  return indexablePaths.includes(path)
    ? publicMetadata(path, content.title, content.description)
    : { ...content, robots: noIndex };
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  const { title, description } = resolveSection(section);
  const Content = isSection(section) ? sectionContent[section] : null;

  return (
    <article>
      <header className="page-intro">
        <div className="shell">
          <Breadcrumb current={title} />
          <h1>{title}</h1>
          <p className="detail-description">{description}</p>
        </div>
      </header>
      {Content && <div className="shell article-body"><Content /></div>}
    </article>
  );
}
