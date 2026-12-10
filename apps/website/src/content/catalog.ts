import type { RentTariff, ServiceTariff } from "./quote-types";

export type ContentRecord<T> = {
  value: T;
  source: string | null;
  verified: boolean;
  lastVerifiedAt: string | null;
  publicationStatus: "draft" | "published";
};

export function publishedValue<T>(record: ContentRecord<T>): T | null {
  return record.verified &&
    record.source?.trim() &&
    record.lastVerifiedAt &&
    Number.isFinite(Date.parse(record.lastVerifiedAt)) &&
    record.publicationStatus === "published"
    ? record.value
    : null;
}

export type Photo = { src: string; alt: string; width: number; height: number };
export type Fact = readonly [label: string, value: string];
export type WarehouseBlock = {
  slug: string;
  title: string;
  areaM2: number;
  status: "available" | "reserved" | "unavailable";
  availableFrom: string;
  specifications: readonly Fact[];
  photos: readonly Photo[];
  floorPlan?: Photo;
};

function pending<T>(): ContentRecord<T | null> {
  return { value: null, source: null, verified: false, lastVerifiedAt: null, publicationStatus: "draft" };
}

export const catalog = {
  brand: {
    value: "Kaz Warehouse Solutions",
    source: "docs/requirements/PROMPT_ENGINEER_WEBSITE.md",
    verified: true,
    lastVerifiedAt: "2026-12-10",
    publicationStatus: "published",
  } satisfies ContentRecord<string>,
  logo: pending<Photo>(),
  photos: pending<readonly Photo[]>(),
  company: pending<{ legalName: string; bin: string; description: string }>(),
  warehouse: pending<{ description: string; specifications: readonly Fact[] }>(),
  contacts: pending<{ phone?: string; email?: string; whatsapp?: string }>(),
  location: pending<{ address: string; latitude: number; longitude: number; directions: string }>(),
  blocks: pending<readonly ContentRecord<WarehouseBlock>[]>(),
  services: pending<readonly { title: string; description: string }[]>(),
  rentTariffs: pending<readonly RentTariff[]>(),
  serviceTariff: pending<ServiceTariff>(),
  privacy: pending<readonly string[]>(),
  leadConsent: pending<{ version: string; text: string }>(),
  cookies: pending<readonly string[]>(),
};

export function publishedBlocks(records: ContentRecord<readonly ContentRecord<WarehouseBlock>[] | null> = catalog.blocks) {
  return (publishedValue(records) ?? []).flatMap((record) => {
    const block = publishedValue(record);
    if (!block || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(block.slug)) return [];
    return [{ block, record }];
  });
}
