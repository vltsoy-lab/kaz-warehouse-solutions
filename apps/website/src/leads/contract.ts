import { z } from "zod";
import { isCalendarDate } from "../quotes/calculate.ts";

export const consentVersion = "2026-12-10.stage4.mock.1";
export const consentText = "Я согласен(на) на сохранение тестовой заявки и её параметров для проверки работы формы.";
export const consentNotice = "Тестовый режим. Используйте вымышленные имя и компанию и адрес с доменом example.com. После сохранения откроется доступ к демонстрационной карточке по индивидуальной ссылке.";

export type IntakeForm = {
  mode: "development" | "preview" | "production";
  consent: { version: string; text: string };
};

const text = (min: number, max: number) => z.string().trim().min(min).max(max).regex(/^[^\p{Cc}\p{Cf}]+$/u);
const integer = (min: number, max: number) => z.number().int().min(min).max(max);

const common = {
  name: text(2, 100),
  company: text(2, 160),
  email: z.email().max(254).optional(),
  phone: z.string().regex(/^\+[1-9]\d{7,14}$/).optional(),
  consent: z.strictObject({ accepted: z.literal(true), version: z.string().regex(/^[a-zA-Z0-9_.-]{1,80}$/) }),
  website: z.literal("").optional(),
};

const rentParameters = z.strictObject({
  area: integer(1, 1_000_000),
  months: integer(1, 120),
  date: z.string().refine(isCalendarDate),
  block: z.string().max(100).regex(/^(?:[a-z0-9]+(?:-[a-z0-9]+)*)?$/),
  racks: z.boolean(),
});

const serviceParameters = z.strictObject({
  pallets: integer(1, 1_000_000),
  days: integer(1, 3_650),
  receiving: integer(0, 1_000_000),
  shipping: integer(0, 1_000_000),
  category: z.enum(["general", "food", "other"]),
  operations: z.array(z.enum(["labeling", "repacking", "inventory"])).max(3),
});

export const leadSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...common, kind: z.literal("rent"), source: z.literal("/calculator"), parameters: rentParameters }),
  z.strictObject({ ...common, kind: z.literal("services"), source: z.literal("/service-request"), parameters: serviceParameters }),
]).refine(({ email, phone }) => Boolean(email || phone));

export type Lead = z.infer<typeof leadSchema>;
export type LeadRequest = Pick<Extract<Lead, { kind: "rent" }>, "kind" | "source" | "parameters">
  | Pick<Extract<Lead, { kind: "services" }>, "kind" | "source" | "parameters">;

export type LeadReceipt = {
  requestId: string;
  receivedAt: string;
  status: "saved";
  crm: "mocked" | "mock_queued" | "queued" | "delivered" | "delivery_failed";
  demoCard?: string;
  duplicate: boolean;
};
