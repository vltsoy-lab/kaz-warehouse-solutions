import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Breadcrumb, FactList } from "@/components/content";
import { demoAmount, demoDeals, demoStages } from "@/content/demo-sales";
import { noIndex } from "@/content/publication";
import { leadMode } from "@/leads/config";

export const metadata: Metadata = { title: "Пример сделки · Демо CRM", robots: noIndex };
export const dynamicParams = false;

export function generateStaticParams() {
  const mode = leadMode();
  return mode === "preview" || mode === "development" ? demoDeals.map(({ id }) => ({ deal: id })) : [];
}

export default async function DemoDealPage({ params }: { params: Promise<{ deal: string }> }) {
  const mode = leadMode();
  if (mode !== "preview" && mode !== "development") notFound();
  const { deal } = await params;
  const entry = demoDeals.find(({ id }) => id === deal);
  if (!entry) notFound();
  const stage = demoStages.find(({ id }) => id === entry.stage);

  return (
    <article>
      <header className="page-intro crm-intro">
        <div className="shell">
          <Breadcrumb current="Пример сделки" parent={{ href: "/demo/crm", label: "Воронка продаж" }} />
          <p className="crm-eyebrow">ДЕМО CRM · вымышленная сделка</p>
          <h1>{entry.title}</h1>
          <p className="crm-status">{stage?.title}</p>
        </div>
      </header>
      <div className="shell crm-layout">
        <section className="article-section">
          <h2>Условия сделки</h2>
          <FactList items={[
            ["Компания", entry.company],
            ["Площадь", `${entry.areaM2.toLocaleString("ru-RU")} м²`],
            ["Срок аренды", `${entry.months} мес.`],
            ["Оценка за весь срок", demoAmount(entry.amountKzt)],
          ]} />
        </section>
        <aside className="crm-sidebar">
          <section className="article-section">
            <h2>Работа менеджера</h2>
            <FactList items={[
              ["Ответственный", entry.owner],
              ["Статус", stage?.title ?? ""],
              ["Следующий шаг", entry.next],
            ]} />
          </section>
        </aside>
        <Link className="text-link" href="/demo/crm">Вернуться в воронку →</Link>
      </div>
    </article>
  );
}
