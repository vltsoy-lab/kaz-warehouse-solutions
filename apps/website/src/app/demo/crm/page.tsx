import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Breadcrumb } from "@/components/content";
import { demoAmount, demoDeals, demoStages } from "@/content/demo-sales";
import { noIndex } from "@/content/publication";
import { leadMode } from "@/leads/config";

export const metadata: Metadata = {
  title: "Воронка продаж · Демо CRM",
  description: "Учебный обзор воронки и примеры сделок по складской аренде.",
  robots: noIndex,
};

export default function DemoCrmOverview() {
  const mode = leadMode();
  if (mode !== "preview" && mode !== "development") notFound();
  const active = demoDeals.filter(({ stage }) => stage !== "won");
  const activeAmount = active.reduce((total, { amountKzt }) => total + (amountKzt ?? 0), 0);
  const wonAmount = demoDeals.filter(({ stage }) => stage === "won").reduce((total, { amountKzt }) => total + (amountKzt ?? 0), 0);

  return (
    <article>
      <header className="page-intro crm-intro">
        <div className="shell">
          <Breadcrumb current="Воронка продаж" parent={{ href: "/demo", label: "Демонстрация" }} />
          <p className="crm-eyebrow">ДЕМО CRM</p>
          <h1>Воронка продаж</h1>
          <p className="detail-description">Вымышленные сделки и суммы за весь срок аренды. Заявку с сайта можно посмотреть по индивидуальной ссылке из подтверждения.</p>
          <dl className="crm-summary">
            <div><dt>Активные сделки</dt><dd>{active.length}</dd></div>
            <div><dt>Оценка активных сделок</dt><dd>{demoAmount(activeAmount)}</dd></div>
            <div><dt>Сумма выигранных сделок</dt><dd>{demoAmount(wonAmount)}</dd></div>
          </dl>
        </div>
      </header>
      <div className="shell crm-board" aria-label="Этапы воронки">
        {demoStages.map(({ id, title, tone }) => {
          const deals = demoDeals.filter((deal) => deal.stage === id);
          return (
            <section key={id} className="crm-column" data-tone={tone} aria-labelledby={`stage-${id}`}>
              <h2 id={`stage-${id}`}>{title} <span aria-label={`Сделок: ${deals.length}`}>{deals.length}</span></h2>
              <ul className="crm-deals">
                {deals.map((deal) => (
                  <li key={deal.id}>
                    <Link className="crm-deal" href={`/demo/crm/examples/${deal.id}`}>
                      <strong>{deal.title}</strong>
                      <span>{deal.company} · {deal.areaM2.toLocaleString("ru-RU")} м²</span>
                      <span className="crm-deal-amount">{demoAmount(deal.amountKzt)}</span>
                      <span className="crm-deal-next">{deal.next}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </article>
  );
}
