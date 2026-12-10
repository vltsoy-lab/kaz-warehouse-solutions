"use server";

import { cargoCategories, serviceOperations } from "@/content/quote-types";
import type { CargoCategory, ServiceOperation } from "@/content/quote-types";
import { calculateRent, calculateServices, formatKzt, isCalendarDate, readInteger } from "./calculate";
import { rentalSettings, serviceSettings } from "./settings";

export type QuoteState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "request"; brief: string }
  | { status: "quote"; total: string; monthly?: string; rate?: string; version: string; demo: boolean };

const todayInKazakhstan = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Almaty" });

export async function quoteRent(_previous: QuoteState, form: FormData): Promise<QuoteState> {
  const area = readInteger(form.get("area"), 1, 1_000_000);
  const months = readInteger(form.get("months"), 1, 120);
  const date = form.get("date");
  const slug = form.get("block");
  const racks = form.get("racks") === "on";
  if (area === null || months === null || typeof slug !== "string" ||
    typeof date !== "string" || !isCalendarDate(date) || date < todayInKazakhstan.format()) {
    return { status: "error", message: "Проверьте площадь, срок и дату заезда. Дата должна быть сегодня или позже." };
  }

  const { blocks, tariffs, demoSlug } = await rentalSettings();
  const block = blocks.find((entry) => entry.slug === slug);
  if (slug && (!block || date < block.availableFrom || area > block.areaM2)) {
    return { status: "error", message: "Блок недоступен на выбранную дату или не подходит по площади." };
  }

  const tariff = block && tariffs.find((entry) => entry.blockSlug === block.slug);
  if (tariff && (area < tariff.minArea || area > tariff.maxArea)) {
    return { status: "error", message: `Допустимая площадь для этого тарифа — от ${tariff.minArea} до ${tariff.maxArea} м².` };
  }

  const quote = tariff && calculateRent(tariff, area, months, racks);
  if (quote && tariff) {
    return {
      status: "quote",
      rate: formatKzt(BigInt(tariff.rate)),
      monthly: formatKzt(quote.monthly),
      total: formatKzt(quote.total),
      version: tariff.version,
      demo: slug === demoSlug,
    };
  }

  return {
    status: "request",
    brief: `Аренда склада\nПлощадь: ${area} м²\nСрок: ${months} мес.\nДата заезда: ${date}\nБлок: ${block?.title ?? "подбор"}\nСтеллажи: ${racks ? "нужны" : "не нужны"}`,
  };
}

export async function quoteServices(_previous: QuoteState, form: FormData): Promise<QuoteState> {
  const pallets = readInteger(form.get("pallets"), 1, 1_000_000);
  const days = readInteger(form.get("days"), 1, 3_650);
  const receiving = readInteger(form.get("receiving"), 0, 1_000_000);
  const shipping = readInteger(form.get("shipping"), 0, 1_000_000);
  const category = form.get("category") as CargoCategory | null;
  const operations = [...new Set(form.getAll("operations"))] as ServiceOperation[];
  if (pallets === null || days === null || receiving === null || shipping === null ||
    typeof category !== "string" || !Object.hasOwn(cargoCategories, category) ||
    operations.some((operation) => typeof operation !== "string" || !Object.hasOwn(serviceOperations, operation))) {
    return { status: "error", message: "Проверьте количество паллет, срок хранения и категорию груза." };
  }

  const { tariff, demo } = await serviceSettings();
  const total = tariff && calculateServices(tariff, { pallets, days, receiving, shipping, category, operations });
  if (total !== null && tariff) return { status: "quote", total: formatKzt(total), version: tariff.version, demo };

  return {
    status: "request",
    brief: `Запрос расчёта складских услуг\nКатегория: ${cargoCategories[category]}\nХранение: ${pallets} паллет, ${days} дн.\nПриёмка: ${receiving} паллет\nОтгрузка: ${shipping} паллет\nОперации: ${operations.map((operation) => serviceOperations[operation]).join(", ") || "без дополнительных операций"}`,
  };
}
