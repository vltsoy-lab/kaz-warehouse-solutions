import Image from "next/image";
import Link from "next/link";
import { StructuredData } from "@/components/structured-data";
import { catalog, publishedValue } from "@/content/catalog";
import { publicMetadata } from "@/content/publication";

export const metadata = publicMetadata(
  "/",
  "Аренда складских площадей",
  "Kaz Warehouse Solutions. Как выбрать складскую площадь и подготовить параметры аренды.",
);

const guide = [
  ["Площадь", "Оцените объём хранения и предусмотрите место для приёмки и отгрузки."],
  ["Срок аренды", "Определите дату заезда и период, на который нужна площадь."],
  ["Условия подъезда", "Уточните тип транспорта и требования к погрузке."],
];

export default function Home() {
  const photo = publishedValue(catalog.photos)?.[0];

  return (
    <>
      <StructuredData path="/" />
      <section className="hero" aria-labelledby="hero-title">
        {photo && <Image className="hero-photo" src={photo.src} alt={photo.alt} width={photo.width} height={photo.height} preload />}
        <div className="shell hero-inner">
          <div className="hero-copy">
            <p className="eyebrow">Складская аренда в Казахстане</p>
            <h1 id="hero-title">Складские площади для бизнеса</h1>
            <p className="hero-summary">Подготовьте параметры аренды для хранения товаров, дистрибуции или обработки заказов.</p>
            <Link className="button" href="/rent">Перейти к аренде <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>
      <section className="shell guide" aria-labelledby="guide-title">
        <h2 id="guide-title">Что учесть при выборе склада</h2>
        <dl className="guide-list">
          {guide.map(([term, detail]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>{detail}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="next-section">
        <div className="shell next-inner">
          <h2>Складской комплекс</h2>
          <div className="related-links">
            <Link className="text-link" href="/warehouse">Сведения об объекте <span aria-hidden="true">↗</span></Link>
            <Link className="text-link" href="/faq">Вопросы об аренде <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
