import Image from "next/image";
import Link from "next/link";
import { StructuredData } from "@/components/structured-data";
import { catalog, publishedValue } from "@/content/catalog";
import { publicMetadata } from "@/content/publication";

export const metadata = publicMetadata(
  "/",
  "Аренда складских площадей",
  "Спланируйте складскую аренду в Казахстане. Укажите площадь, дату заезда и срок или подготовьте запрос на складские услуги.",
);

const guide = [
  ["Площадь и заезд", "Укажите нужную площадь, дату переезда и срок аренды."],
  ["Условия аренды", "При наличии утверждённых ставок сравните стоимость за месяц и весь срок. Если ставка ещё не опубликована, подготовьте запрос."],
  ["Складские операции", "Для отдельного запроса укажите число паллет, объёмы приёмки и отгрузки и нужные операции."],
];

export default function Home() {
  const photo = publishedValue(catalog.photos)?.[0];

  return (
    <>
      <StructuredData path="/" />
      <section className="hero landing-hero" aria-labelledby="hero-title">
        {photo ? <Image className="hero-photo" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} preload /> : (
          <div className="landing-art" aria-hidden="true">
            <div className="landing-art-platform">
              <span /><span /><span /><span /><span /><span />
            </div>
          </div>
        )}
        <div className="shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Складская аренда в Казахстане</p>
            <h1 id="hero-title">Складские площади для бизнеса</h1>
            <p className="hero-summary">Спланируйте переезд, оцените расходы и соберите требования к складу в одной заявке.</p>
            <div className="hero-actions">
              <Link className="button" href="/calculator">Подготовить заявку <span aria-hidden="true">↗</span></Link>
              <Link className="hero-secondary" href="/rent">Перейти к аренде</Link>
            </div>
          </div>
        </div>
      </section>
      <section className="landing-problem" aria-labelledby="problem-title">
        <div className="shell landing-split">
          <div>
            <p className="landing-kicker">Проблема</p>
            <h2 id="problem-title">Подходит ли склад к дате заезда и бюджету?</h2>
          </div>
          <p>При расширении или переезде нужно одновременно определить площадь, срок и условия погрузки. Сравнивать предложения сложно, когда в ставку входят разные расходы, а сроки и требования приходится уточнять по отдельности.</p>
        </div>
      </section>
      <section className="shell landing-split landing-solution" aria-labelledby="solution-title">
        <div>
          <p className="landing-kicker">Наше решение</p>
          <h2 id="solution-title">Соберите требования в одном месте</h2>
          <div className="related-links mt-4">
            <Link className="text-link" href="/warehouse">Сведения об объекте</Link>
            <Link className="text-link" href="/faq">Вопросы об аренде</Link>
          </div>
        </div>
        <dl className="guide-list">
          {guide.map(([term, detail]) => <div key={term}><dt>{term}</dt><dd>{detail}</dd></div>)}
        </dl>
      </section>
      <section className="landing-request" aria-labelledby="request-title">
        <div className="shell landing-split">
          <div>
            <p className="landing-kicker">Заявка</p>
            <h2 id="request-title">Начните с параметров вашего склада</h2>
          </div>
          <div>
            <p>Выберите аренду или складские услуги. Форма подскажет, какие сведения нужны для запроса.</p>
            <div className="related-links mt-4">
              <Link className="quote-submit" href="/calculator">Запросить аренду →</Link>
              <Link className="text-link" href="/service-request">Запросить складские услуги</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
