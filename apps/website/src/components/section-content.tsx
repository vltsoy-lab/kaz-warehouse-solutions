import Link from "next/link";
import { catalog, publishedBlocks, publishedValue } from "@/content/catalog";
import { accessChecklist, leaseTerms, rentalQuestions, warehouseChecklist } from "@/content/guides";
import type { Section } from "@/content/routes";
import { rentalSettings, serviceSettings } from "@/quotes/settings";
import { intakeForm } from "@/leads/config";
import { FactList, FactTable, Gallery, RelatedLinks, SourceNote } from "./content";
import { RentForm, ServiceForm } from "./quote-forms";
import { RentalCatalog } from "./rental-catalog";
import { WhatsAppLink } from "./whatsapp-link";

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
            {warehouse.specifications.length > 0 && <FactTable title="Подтверждённые характеристики" items={warehouse.specifications} />}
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
      <RelatedLinks links={[["/calculator", "Калькулятор аренды"], ["/service-request", "Запрос расчёта услуг"], ["/faq", "Как оценить площадь"]]} />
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
            <a className="text-link" href={`https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=16/${location.latitude}/${location.longitude}`}>Открыть точку на карте</a>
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
              {contacts.whatsapp && /^\d{8,15}$/.test(contacts.whatsapp) && <WhatsAppLink number={contacts.whatsapp} />}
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
      <section className="article-section">
        <h2>Термины договора аренды</h2>
        <FactTable title="Параметры, которые сравнивают перед подписанием" items={leaseTerms} />
      </section>
      <RelatedLinks links={[["/rent", "Каталог аренды"], ["/calculator", "Параметры расчёта"]]} />
    </>
  );
}

async function Calculator() {
  const { blocks, tariffs, demoSlug } = await rentalSettings();

  return (
    <>
      <section className="article-section">
        <h2>Данные для расчёта</h2>
        {demoSlug && <div className="notice"><p>Тестовый блок использует демонстрационный тариф (dev).</p></div>}
        {!blocks.some(({ slug }) => tariffs.some(({ blockSlug }) => blockSlug === slug)) && (
          <div className="notice"><p><strong>Цена по запросу.</strong> Утверждённые ставки пока не опубликованы.</p></div>
        )}
        <RentForm intake={intakeForm()} blocks={blocks.map(({ slug, title, areaM2, availableFrom }) => ({ slug, title, areaM2, availableFrom }))} />
      </section>
      <RelatedLinks links={[["/rent", "Каталог аренды"], ["/contacts", "Контакты"], ["/faq", "Как сравнить ставки"]]} />
    </>
  );
}

async function ServiceRequest() {
  const { tariff, demo } = await serviceSettings();

  return (
    <>
      <section className="article-section">
        <h2>Параметры запроса</h2>
        {demo && <div className="notice"><p>Для генерального груза используется демонстрационный тариф (dev).</p></div>}
        {!tariff && <div className="notice"><p><strong>Цена по запросу.</strong> Форма подготовит текст с вашими параметрами.</p></div>}
        <ServiceForm intake={intakeForm()} />
      </section>
      <RelatedLinks links={[["/contacts", "Контакты"], ["/calculator", "Калькулятор аренды"]]} />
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
      <RelatedLinks links={[["/service-request", "Запрос расчёта услуг"]]} />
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
  "service-request": ServiceRequest,
  location: Location,
  about: About,
  contacts: Contacts,
  faq: Faq,
  privacy: Privacy,
  cookies: Cookies,
  services: Services,
} satisfies Record<Section, React.ComponentType>;
