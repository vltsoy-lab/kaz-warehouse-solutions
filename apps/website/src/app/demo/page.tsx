import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, RelatedLinks } from "@/components/content";
import { noIndex } from "@/content/publication";
import { leadMode } from "@/leads/config";

export const metadata: Metadata = {
  title: "Демонстрация для команды",
  description: "Демонстрация лендинга, тестовой заявки и карточки в CRM.",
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
          <p className="detail-description">За пять минут пройдите путь клиента от лендинга до карточки заявки в демонстрационной CRM.</p>
        </div>
      </header>
      <div className="shell article-body">
        <section className="article-section">
          <h2>Сценарий на 5 минут</h2>
          <ol className="list-decimal space-y-3 pl-6">
            <li>Откройте главную. Покажите проблему клиента, наш подход к подбору и кнопку «Подготовить заявку».</li>
            <li>Сыграйте роль клиента: компании нужно 500 м² на 12 месяцев. В калькуляторе укажите эти параметры, будущую дату заезда и вариант «Нужен подбор».</li>
            <li>После расчёта введите вымышленные имя и компанию, email lead@example.com, отметьте согласие и сохраните тестовую заявку.</li>
            <li>Нажмите «Открыть карточку в CRM». Покажите совпадающий номер заявки, контакт, параметры аренды и историю передачи в mock EspoCRM.</li>
          </ol>
          <RelatedLinks links={[["/", "Главная страница"], ["/calculator", "Калькулятор аренды"], ["/service-request", "Запрос складских услуг"]]} />
        </section>
        <section className="article-section">
          <h2>Данные для показа</h2>
          <p>Используйте вымышленные имена и компании, email в домене example.com, example.org или example.net. На демонстрационном сайте используются утверждённые ставки, если они опубликованы, и режим «Цена по запросу» для остальных случаев.</p>
        </section>
      </div>
    </article>
  );
}
