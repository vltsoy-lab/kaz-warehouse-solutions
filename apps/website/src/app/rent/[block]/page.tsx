import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, FactList, Gallery, RelatedLinks, SourceNote } from "@/components/content";
import { StructuredData } from "@/components/structured-data";
import { publishedBlocks } from "@/content/catalog";
import { publicMetadata } from "@/content/publication";

type Props = { params: Promise<{ block: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return publishedBlocks().map(({ block }) => ({ block: block.slug }));
}

async function resolveBlock(params: Props["params"]) {
  const { block } = await params;
  const entry = publishedBlocks().find((entry) => entry.block.slug === block);
  if (!entry) notFound();
  return entry;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { block } = await resolveBlock(params);
  return publicMetadata(`/rent/${block.slug}`, block.title, `Складской блок площадью ${block.areaM2} м².`);
}

const statusLabels = { available: "Доступен", reserved: "Зарезервирован", unavailable: "Недоступен" };

export default async function BlockPage({ params }: Props) {
  const { block, record } = await resolveBlock(params);

  return (
    <article>
      <StructuredData path={`/rent/${block.slug}`} breadcrumbs={[["/", "Главная"], ["/rent", "Каталог аренды"], [`/rent/${block.slug}`, block.title]]} />
      <header className="page-intro">
        <div className="shell">
          <Breadcrumb current={block.title} parent={{ href: "/rent", label: "Каталог аренды" }} />
          <h1>{block.title}</h1>
        </div>
      </header>
      <div className="shell article-body">
        <section className="article-section">
          <h2>Характеристики блока</h2>
          <FactList items={[
            ["Площадь", `${block.areaM2.toLocaleString("ru-RU")} м²`],
            ["Статус", statusLabels[block.status]],
            ["Дата доступности", block.availableFrom],
            ...block.specifications,
          ]} />
          <SourceNote record={record} />
        </section>
        {block.photos.length > 0 && <section className="article-section"><h2>Фотографии</h2><Gallery photos={block.photos} /></section>}
        {block.floorPlan && <section className="article-section"><h2>План блока</h2><Gallery photos={[block.floorPlan]} /></section>}
        <RelatedLinks links={[["/rent", "Каталог аренды"], ["/contacts", "Контакты и просмотр"]]} />
      </div>
    </article>
  );
}
