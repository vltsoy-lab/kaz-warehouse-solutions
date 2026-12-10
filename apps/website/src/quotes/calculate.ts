import type { CargoCategory, RentTariff, ServiceOperation, ServiceTariff } from "../content/quote-types.ts";

export function readInteger(value: FormDataEntryValue | null, min: number, max: number) {
  if (typeof value !== "string" || !/^\d{1,8}$/.test(value)) return null;
  const parsed = Number(value);
  return parsed >= min && parsed <= max ? parsed : null;
}

export function isCalendarDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function withVat(net: bigint, { included, basisPoints }: RentTariff["vat"]) {
  if (included) return net;
  // Round half up to the nearest tiyn. The rate is in basis points.
  return net + (net * BigInt(basisPoints) + 5_000n) / 10_000n;
}

export function calculateRent(tariff: RentTariff, area: number, months: number, racks: boolean) {
  if (area < tariff.minArea || area > tariff.maxArea || (racks && !tariff.racks)) return null;

  let rate = BigInt(tariff.rate);
  if (!tariff.opex.included) rate += BigInt(tariff.opex.rate);
  if (racks && tariff.racks && !tariff.racks.included) rate += BigInt(tariff.racks.rate);

  const monthly = withVat(rate * BigInt(area), tariff.vat);
  return { monthly, total: monthly * BigInt(months) };
}

export type ServiceInput = {
  pallets: number;
  days: number;
  category: CargoCategory;
  receiving: number;
  shipping: number;
  operations: readonly ServiceOperation[];
};

export function calculateServices(tariff: ServiceTariff, input: ServiceInput) {
  if (!tariff.categories.includes(input.category)) return null;

  let net = BigInt(tariff.storagePerDay) * BigInt(input.pallets) * BigInt(input.days);
  net += BigInt(tariff.receiving) * BigInt(input.receiving);
  net += BigInt(tariff.shipping) * BigInt(input.shipping);
  for (const operation of new Set(input.operations)) {
    const rate = tariff.operations[operation];
    if (rate === undefined) return null;
    net += BigInt(rate) * BigInt(input.pallets);
  }

  return withVat(net, tariff.vat);
}

export function formatKzt(tiyn: bigint) {
  const tenge = (tiyn / 100n).toLocaleString("ru-RU");
  const fraction = tiyn % 100n;
  return `${tenge}${fraction ? `,${String(fraction).padStart(2, "0")}` : ""} ₸`;
}
