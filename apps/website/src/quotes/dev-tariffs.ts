import type { RentTariff, ServiceTariff } from "@/content/quote-types";

export const fixtureBlock = { slug: "dev-test-block", title: "Тестовый блок (dev)", areaM2: 2_000, availableFrom: "2000-01-01" };

export const fixtureRent: RentTariff = {
  version: "dev-rent-v1",
  blockSlug: fixtureBlock.slug,
  minArea: 50,
  maxArea: fixtureBlock.areaM2,
  rate: 200_000,
  opex: { included: false, rate: 25_000 },
  racks: { included: false, rate: 15_000 },
  vat: { included: false, basisPoints: 1_000 },
};

export const fixtureService: ServiceTariff = {
  version: "dev-services-v1",
  categories: ["general"],
  storagePerDay: 6_000,
  receiving: 35_000,
  shipping: 35_000,
  operations: { labeling: 15_000, repacking: 25_000, inventory: 10_000 },
  vat: { included: true, basisPoints: 0 },
};
