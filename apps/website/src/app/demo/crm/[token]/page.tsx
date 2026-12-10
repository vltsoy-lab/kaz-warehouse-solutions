import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Breadcrumb, FactList } from "@/components/content";
import { noIndex } from "@/content/publication";
import { cargoCategories, serviceOperations } from "@/content/quote-types";
import { leadMode } from "@/leads/config";
import { demoCardId } from "@/leads/demo-card";
import { demoLead } from "@/leads/store";
import { formatKzt } from "@/quotes/calculate";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Карточка заявки · Демо CRM", robots: noIndex, referrer: "no-referrer" };

const timestamp = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" });
const deliveryStatus = { pending: "В очереди", processing: "Обрабатывается", delivered: "Передано в mock EspoCRM", dead: "Требует проверки" };

export default async function DemoCrmPage({ params }: { params: Promise<{ token: string }> }) {
  const mode = leadMode();
  if (mode !== "preview" && mode !== "development") notFound();
  const { token } = await params;
  const id = demoCardId(token, process.env.LEADS_RATE_SECRET || "local-development-only");
  if (!id) notFound();

  const row = await demoLead(id);
  if (!row) notFound();
  const lead = row.payload;
  const rent = lead.kind === "rent";
  const title = rent ? "Заявка на аренду склада" : "Запрос складских услуг";
  const date = timestamp.format(row.received_at);
  const delivered = row.state === "delivered";

  return (
    <article>
      <header className="page-intro crm-intro">
        <div className="shell">
          <Breadcrumb current="Карточка CRM" parent={{ href: "/demo", label: "Демонстрация" }} />
          <p className="crm-eyebrow">ДЕМО CRM · mock EspoCRM</p>
          <h1>{title}</h1>
          <p className="crm-status">{deliveryStatus[row.state]}</p>
        </div>
      </header>
      <div className="shell crm-layout">
        <section className="article-section" aria-labelledby="crm-details">
          <h2 id="crm-details">Параметры заявки</h2>
          {lead.kind === "rent" ? <FactList items={[
            ["Площадь", `${lead.parameters.area.toLocaleString("ru-RU")} м²`],
            ["Срок аренды", `${lead.parameters.months} мес.`],
            ["Дата заезда", lead.parameters.date],
            ["Складской блок", lead.parameters.block || "Нужен подбор"],
            ["Стеллажи", lead.parameters.racks ? "Нужны" : "Не нужны"],
          ]} /> : <FactList items={[
            ["Паллеты на хранении", String(lead.parameters.pallets)],
            ["Срок хранения", `${lead.parameters.days} дн.`],
            ["Приёмка", `${lead.parameters.receiving} паллет`],
            ["Отгрузка", `${lead.parameters.shipping} паллет`],
            ["Категория груза", cargoCategories[lead.parameters.category]],
            ["Дополнительные операции", lead.parameters.operations.map((operation) => serviceOperations[operation]).join(", ") || "Без дополнительных операций"],
          ]} />}
          <p><strong>Расчёт</strong> · {lead.estimate ? `${formatKzt(BigInt(lead.estimate.totalTiyn))}, тариф ${lead.estimate.version}` : "Цена по запросу"}</p>
        </section>
        <aside className="crm-sidebar" aria-label="Сведения о записи">
          <section className="article-section">
            <h2>Контакт</h2>
            <FactList items={[
              ["Имя", lead.name],
              ["Компания", lead.company],
              ...(lead.email ? [["Email", lead.email] as const] : []),
            ]} />
          </section>
          <section className="article-section">
            <h2>История</h2>
            <FactList items={[
              ["Сохранено", `${date} (UTC)`],
              ["Источник", rent ? "Калькулятор аренды" : "Форма складских услуг"],
              ["Номер заявки", row.request_id],
              ...(delivered && row.crm_id ? [["Запись mock CRM", row.crm_id] as const] : []),
              ...(delivered && row.delivered_at ? [["Передано", `${timestamp.format(row.delivered_at)} (UTC)`] as const] : []),
            ]} />
          </section>
        </aside>
        <nav className="related-links" aria-label="Продолжить демонстрацию">
          <Link className="quote-submit" href="/demo/crm">Главная страница CRM →</Link>
          <Link className="text-link" href="/demo">Вернуться к сценарию</Link>
        </nav>
      </div>
    </article>
  );
}
