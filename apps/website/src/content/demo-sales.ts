export const demoStages = [
  { id: "new", title: "Входящие лиды", tone: "blue" },
  { id: "qualified", title: "Квалификация", tone: "violet" },
  { id: "offer", title: "Предложение", tone: "amber" },
  { id: "won", title: "Выиграно", tone: "green" },
] as const;

type DemoDeal = {
  id: string;
  title: string;
  company: string;
  stage: (typeof demoStages)[number]["id"];
  amountKzt: number | null;
  areaM2: number;
  months: number;
  owner: string;
  next: string;
};

export const demoDeals: readonly DemoDeal[] = [
  { id: "st-101", title: "Склад для запаса товаров", company: "Пример Трейд", stage: "new", amountKzt: null, areaM2: 350, months: 6, owner: "Отдел аренды", next: "Уточнить дату заезда и условия приёмки." },
  { id: "st-102", title: "Площадь для нового региона", company: "Демо Дистрибуция", stage: "new", amountKzt: null, areaM2: 800, months: 12, owner: "Отдел аренды", next: "Связаться с контактным лицом и собрать требования к подъезду." },
  { id: "st-103", title: "Склад для интернет-заказов", company: "Демо Ритейл", stage: "qualified", amountKzt: 18_000_000, areaM2: 500, months: 12, owner: "Менеджер аренды", next: "Согласовать перечень операций на приёмке и отгрузке." },
  { id: "st-104", title: "Резервная площадь на сезон", company: "Пример Снабжение", stage: "qualified", amountKzt: 9_600_000, areaM2: 400, months: 6, owner: "Менеджер аренды", next: "Подтвердить пиковый объём хранения." },
  { id: "st-105", title: "Переезд распределительного склада", company: "Демо Логистика", stage: "offer", amountKzt: 36_000_000, areaM2: 1_000, months: 12, owner: "Менеджер аренды", next: "Сверить расчёт с клиентом и согласовать дату просмотра." },
  { id: "st-106", title: "Склад упаковочных материалов", company: "Пример Производство", stage: "offer", amountKzt: 12_000_000, areaM2: 300, months: 12, owner: "Менеджер аренды", next: "Получить обратную связь по предложению." },
  { id: "st-107", title: "Площадь под оптовую дистрибуцию", company: "Демо Опт", stage: "won", amountKzt: 24_000_000, areaM2: 650, months: 12, owner: "Менеджер аренды", next: "Передать подтверждённую дату заезда команде объекта." },
];

export function demoAmount(amount: number | null) {
  return amount === null ? "Оценка уточняется" : `${amount.toLocaleString("ru-RU")} ₸`;
}
