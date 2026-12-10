import Link from "next/link";
import { catalog, publishedBlocks, publishedValue } from "@/content/catalog";
import { accessChecklist, rentalQuestions, warehouseChecklist } from "@/content/guides";
import type { Section } from "@/content/routes";
import { FactList, Gallery, RelatedLinks, SourceNote } from "./content";
import { RentalCatalog } from "./rental-catalog";

function Warehouse() {
  const warehouse = publishedValue(catalog.warehouse);
  const photos = publishedValue(catalog.photos);

  return (
    <>
      <section className="article-section">
        <h2>Характеристики объекта</h2>
        {warehouse ? (
          <>
            <p>{warehouse.description}</p>
            <FactList items={warehouse.specifications} />
            <SourceNote record={catalog.warehouse} />
          </>
        ) : <p>Характеристики комплекса пока не опубликованы.</p>}
        {photos?.length ? <Gallery photos={photos} /> : null}
      </section>
      <section className="article-section">
        <h2>Что проверить при выборе</h2>
        <FactList items={warehouseChecklist} />
      </section>
      <RelatedLinks links={[["/rent", "Каталог аренды"], ["/location", "Подъезд к комплексу"]]} />
    </>
  );
}

function Rent() {
  const blocks = publishedBlocks().map(({ block }) => block).filter(({ status }) => status === "available");

  return (
    <>
      <section className="article-section">
        <h2>Доступные блоки</h2>
        {blocks.length ? (
          <RentalCatalog blocks={blocks.map(({ slug, title, areaM2, availableFrom }) => ({ slug, title, areaM2, availableFrom }))} />
        ) : (
          <div className="notice">
            <p>Подтверждённые предложения пока не опубликованы.</p>
            <p>Чтобы подготовиться к подбору, определите площадь, планируемую дату заезда и срок аренды.</p>
          </div>
        )}
      </section>
      <RelatedLinks links={[["/calculator", "Калькулятор аренды"], ["/faq", "Как оценить площадь"]]} />
    </>
  );
}

function Location() {
  const location = publishedValue(catalog.location);

  return (
    <>
      <section className="article-section">
        <h2>Адрес и подъезд</h2>
        {location ? (
          <>
            <address className="not-italic">{location.address}</address>
            <p>{location.directions}</p>
            <p>Координаты: {location.latitude}, {location.longitude}</p>
            <SourceNote record={catalog.location} />
          </>
        ) : <p>Адрес и схема подъезда пока не опубликованы.</p>}
      </section>
      <section className="article-section">
        <h2>Что уточнить перед рейсом</h2>
        <FactList items={accessChecklist} />
      </section>
      <RelatedLinks links={[["/warehouse", "Складской комплекс"], ["/contacts", "Контакты и просмотр"]]} />
    </>
  );
}

function Contacts() {
  const contacts = publishedValue(catalog.contacts);

  return (
    <>
      <section className="article-section">
        <h2>Как связаться</h2>
        {contacts && (contacts.phone || contacts.email || contacts.whatsapp) ? (
          <>
            <address className="contact-list">
              {contacts.phone && <a className="text-link" href={`tel:${contacts.phone}`}>{contacts.phone}</a>}
              {contacts.email && <a className="text-link" href={`mailto:${contacts.email}`}>{contacts.email}</a>}
              {contacts.whatsapp && <a className="text-link" href={`https://wa.me/${contacts.whatsapp}`}>WhatsApp</a>}
            </address>
            <SourceNote record={catalog.contacts} />
          </>
        ) : <p>Официальные контакты пока не опубликованы.</p>}
      </section>
      <section className="article-section">
        <h2>Подготовка к просмотру</h2>
        <p>Составьте список вопросов о площади, условиях доступа и возможностях разгрузки. Если используете стеллажи или погрузчики, подготовьте их размеры и требования к полу.</p>
      </section>
      <RelatedLinks links={[["/warehouse", "Критерии выбора склада"], ["/location", "Условия подъезда"]]} />
    </>
  );
}

function About() {
  const company = publishedValue(catalog.company);

  return (
    <section className="article-section">
      <h2>Kaz Warehouse Solutions</h2>
      {company ? (
        <>
          <p>{company.description}</p>
          <FactList items={[["Юридическое наименование", company.legalName], ["БИН", company.bin]]} />
          <SourceNote record={catalog.company} />
        </>
      ) : <p>На сайте собраны разделы о складской аренде и материалы, которые помогают подготовиться к выбору помещения. Реквизиты компании пока не опубликованы.</p>}
      <RelatedLinks links={[["/warehouse", "Складской комплекс"], ["/contacts", "Контакты"]]} />
    </section>
  );
}

function Faq() {
  return (
    <>
      <section className="article-section">
        <h2>Условия аренды и расходы</h2>
        <div className="faq-list">
          {rentalQuestions.map(({ question, answer }) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <RelatedLinks links={[["/rent", "Каталог аренды"], ["/calculator", "Параметры расчёта"]]} />
    </>
  );
}

function Calculator() {
  return (
    <>
      <section className="article-section">
        <h2>Данные для расчёта</h2>
        <FactList items={[
          ["Площадь", "Площадь арендуемого помещения в квадратных метрах."],
          ["Срок и дата заезда", "Планируемая дата начала аренды и продолжительность договора."],
          ["Расходы", "Ставка, НДС, эксплуатационные расходы и дополнительные опции по условиям договора."],
        ]} />
        <div className="notice"><p>Калькулятор станет доступен после утверждения тарифов.</p></div>
      </section>
      <RelatedLinks links={[["/rent", "Каталог аренды"], ["/faq", "Как сравнить ставки"]]} />
    </>
  );
}

function Services() {
  const services = publishedValue(catalog.services) ?? [];
  return (
    <section className="article-section">
      <h2>Перечень услуг</h2>
      <FactList items={services.map(({ title, description }) => [title, description])} />
      <SourceNote record={catalog.services} />
    </section>
  );
}

function Privacy() {
  return <Policy paragraphs={publishedValue(catalog.privacy)} />;
}

function Cookies() {
  return <Policy paragraphs={publishedValue(catalog.cookies)} />;
}

function Policy({ paragraphs }: { paragraphs: readonly string[] | null }) {
  return (
    <div className="article-section">
      {paragraphs?.length ? paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>) : <p>Документ готовится к публикации.</p>}
      <Link href="/" className="text-link">На главную</Link>
    </div>
  );
}

export const sectionContent = {
  warehouse: Warehouse,
  rent: Rent,
  calculator: Calculator,
  location: Location,
  about: About,
  contacts: Contacts,
  faq: Faq,
  privacy: Privacy,
  cookies: Cookies,
  services: Services,
} satisfies Record<Section, React.ComponentType>;
