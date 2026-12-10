export const cargoCategories = {
  general: "Генеральный груз",
  food: "Продовольственный груз",
  other: "Другая категория",
} as const;

export type CargoCategory = keyof typeof cargoCategories;

export const serviceOperations = {
  labeling: "Маркировка",
  repacking: "Переупаковка",
  inventory: "Инвентаризация",
} as const;

export type ServiceOperation = keyof typeof serviceOperations;

export type RentTariff = {
  version: string;
  blockSlug: string;
  minArea: number;
  maxArea: number;
  rate: number;
  opex: { included: boolean; rate: number };
  racks: { included: boolean; rate: number } | null;
  vat: { included: boolean; basisPoints: number };
};

export type ServiceTariff = {
  version: string;
  categories: readonly CargoCategory[];
  storagePerDay: number;
  receiving: number;
  shipping: number;
  operations: Readonly<Partial<Record<ServiceOperation, number>>>;
  vat: RentTariff["vat"];
};
