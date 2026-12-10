export const sections = {
  warehouse: { title: "Складской комплекс", description: "Характеристики объекта и требования, которые стоит уточнить при выборе склада." },
  rent: { title: "Каталог аренды", description: "Складские блоки, их площадь и даты доступности." },
  calculator: { title: "Калькулятор аренды", description: "Подготовьте параметры для расчёта ежемесячной стоимости аренды." },
  location: { title: "Локация", description: "Расположение комплекса и условия подъезда грузового транспорта." },
  about: { title: "О компании", description: "Kaz Warehouse Solutions и сведения о складской аренде." },
  contacts: { title: "Контакты и просмотр", description: "Как связаться с Kaz Warehouse Solutions и подготовиться к просмотру склада." },
  faq: { title: "Вопросы и ответы", description: "Как оценить площадь, сравнить ставки аренды, учесть OPEX и согласовать сроки." },
  privacy: { title: "Политика конфиденциальности", description: "Политика готовится к публикации." },
  cookies: { title: "Условия использования cookies", description: "Условия готовятся к публикации." },
  services: { title: "Складские услуги", description: "Утверждённый перечень складских услуг." },
} as const;

export const previewSections = {
  "service-request": { title: "Запрос расчёта складских услуг", description: "Прототип раздела. Приём запросов пока недоступен." },
} as const;

export type Section = keyof typeof sections;

export function isSection(slug: string): slug is Section {
  return Object.hasOwn(sections, slug);
}

export const siteLocale = { language: "ru", openGraph: "ru_KZ" } as const;
export const indexablePaths: readonly string[] = ["/", "/faq"];
