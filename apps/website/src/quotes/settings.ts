import { catalog, publishedBlocks, publishedValue } from "@/content/catalog";

export async function rentalSettings() {
  const blocks = publishedBlocks()
    .map(({ block }) => block)
    .filter(({ status }) => status === "available");
  const tariffs = publishedValue(catalog.rentTariffs) ?? [];

  if (process.env.NODE_ENV === "development") {
    const { fixtureBlock, fixtureRent } = await import("./dev-tariffs");
    return { blocks: [...blocks, fixtureBlock], tariffs: [...tariffs, fixtureRent], demoSlug: fixtureBlock.slug };
  }

  return { blocks, tariffs, demoSlug: null };
}

export async function serviceSettings() {
  const approved = publishedValue(catalog.serviceTariff);
  if (approved && publishedValue(catalog.services)?.length) return { tariff: approved, demo: false };

  if (process.env.NODE_ENV === "development") {
    const { fixtureService } = await import("./dev-tariffs");
    return { tariff: fixtureService, demo: true };
  }

  return { tariff: null, demo: false };
}
