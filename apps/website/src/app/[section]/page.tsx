import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb } from "@/components/content";
import { sectionContent } from "@/components/section-content";
import { StructuredData } from "@/components/structured-data";
import { catalog, publishedValue } from "@/content/catalog";
import { publicMetadata } from "@/content/publication";
import { isSection, sections } from "@/content/routes";

type Props = { params: Promise<{ section: string }> };

export const dynamicParams = false;

function resolveSection(slug: string) {
  if (!isSection(slug)) notFound();
  if (slug === "services" && !publishedValue(catalog.services)?.length) notFound();
  return sections[slug];
}

export function generateStaticParams() {
  const slugs = Object.keys(sections).filter((slug) => slug !== "services" || publishedValue(catalog.services)?.length);
  return slugs.map((section) => ({ section }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { section } = await params;
  const content = resolveSection(section);
  const path = `/${section}`;
  return publicMetadata(path, content.title, content.description);
}

export default async function SectionPage({ params }: Props) {
  const { section } = await params;
  const { title, description } = resolveSection(section);
  const Content = isSection(section) ? sectionContent[section] : null;

  return (
    <article>
      <StructuredData path={`/${section}`} breadcrumbs={[["/", "Главная"], [`/${section}`, title]]} />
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
