import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, RelatedLinks } from "@/components/content";
import { noIndex } from "@/content/publication";
import { leadMode } from "@/leads/config";

export const metadata: Metadata = {
  title: "Демонстрация для команды",
  description: "Сценарий проверки расчёта и заявки на складские площади.",
  robots: noIndex,
};

export default function DemoPage() {
  const mode = leadMode();
  if (mode !== "preview" && mode !== "development") notFound();

  return (
    <article>
      <header className="page-intro">
        <div className="shell">
          <Breadcrumb current="Демонстрация для команды" />
          <h1>Демонстрация для команды</h1>
          <p className="detail-description">Проверьте путь клиента от расчёта до сохранённой заявки. Данные остаются в тестовом контуре.</p>
        </div>
      </header>
      <div className="shell article-body">
        <section className="article-section">
          <h2>Сценарий на 5 минут</h2>
          <ol className="list-decimal space-y-3 pl-6">
            <li>Откройте калькулятор аренды. Укажите 500 м², 12 месяцев, будущую дату и вариант «Нужен подбор».</li>
            <li>В результате «Цена по запросу» заполните имя «Тестовый менеджер», компанию «Демо компания» и email lead@example.com. Отметьте согласие и сохраните тестовую заявку.</li>
            <li>Покажите номер сохранённой заявки и отметку mock EspoCRM.</li>
            <li>Откройте складские услуги. Подготовьте запрос на хранение 20 паллет на 30 дней с приёмкой и маркировкой.</li>
          </ol>
          <RelatedLinks links={[["/calculator", "Калькулятор аренды"], ["/service-request", "Запрос складских услуг"]]} />
        </section>
        <section className="article-section">
          <h2>Данные для показа</h2>
          <p>Используйте вымышленные имена и компании, email в домене example.com, example.org или example.net. На демонстрационном сайте используются утверждённые ставки, если они опубликованы, и режим «Цена по запросу» для остальных случаев.</p>
        </section>
      </div>
    </article>
  );
}
