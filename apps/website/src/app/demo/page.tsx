import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Breadcrumb, RelatedLinks } from "@/components/content";
import { noIndex } from "@/content/publication";
import { leadMode } from "@/leads/config";

export const metadata: Metadata = {
  title: "Демонстрация для команды",
  description: "Пятиминутный показ лендинга, тестовой заявки, карточки и воронки в CRM.",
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
          <p className="detail-description">За пять минут покажите путь клиента от лендинга до карточки и работу менеджера в воронке продаж.</p>
        </div>
      </header>
      <div className="shell article-body">
        <section className="article-section">
          <h2>Сценарий на 5 минут</h2>
          <ol className="demo-timeline">
            <li>
              <h3>0:00–0:50 · Лендинг</h3>
              <p>Откройте главную. Покажите блоки «Проблема», «Наше решение» и кнопку «Подготовить заявку».</p>
              <blockquote><p>«Клиенту нужно подобрать склад под дату переезда и бюджет. Сайт помогает собрать требования в одной заявке».</p></blockquote>
            </li>
            <li>
              <h3>0:50–2:00 · Заявка</h3>
              <p>Укажите 500 м², 12 месяцев, будущую дату и вариант «Нужен подбор». После расчёта введите вымышленные имя и компанию, email lead@example.com. Отметьте согласие и сохраните заявку.</p>
              <blockquote><p>«Клиент получает номер, а менеджеру передаются контакты и параметры запроса. Если ставка не утверждена, сайт показывает “Цена по запросу”».</p></blockquote>
            </li>
            <li>
              <h3>2:00–3:00 · Карточка заявки</h3>
              <p>Нажмите «Открыть карточку в CRM». Сверьте номер с подтверждением, покажите параметры и историю передачи.</p>
              <blockquote><p>«По тому же номеру видим именно ту заявку, которую только что отправили. Статус подтверждает передачу в mock EspoCRM».</p></blockquote>
            </li>
            <li>
              <h3>3:00–5:00 · Воронка продаж</h3>
              <p>Нажмите «Главная страница CRM». Покажите входящие лиды, квалификацию, предложения и выигранные сделки. Откройте «Переезд распределительного склада» и покажите ответственного и следующий шаг.</p>
              <blockquote><p>«Руководитель видит загрузку каждого этапа и объём сделок. Суммы на доске условные. Менеджер открывает сделку и сразу видит, что делать дальше».</p></blockquote>
            </li>
          </ol>
          <RelatedLinks links={[["/", "Главная страница"], ["/calculator", "Калькулятор аренды"], ["/demo/crm", "Главная страница CRM"]]} />
        </section>
        <section className="article-section">
          <h2>Данные для показа</h2>
          <p>Используйте вымышленные имена и компании, email в домене example.com, example.org или example.net. На демонстрационном сайте используются утверждённые ставки, если они опубликованы, и режим «Цена по запросу» для остальных случаев.</p>
        </section>
      </div>
    </article>
  );
}
