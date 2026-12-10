"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { cargoCategories, serviceOperations } from "@/content/quote-types";
import { quoteRent, quoteServices } from "@/quotes/actions";
import type { QuoteState } from "@/quotes/actions";
import type { leadMode } from "@/leads/config";
import { LeadForm } from "./lead-form";
import { trackAnalytics } from "@/analytics/browser";
import type { QuoteFlow } from "@/analytics/model";

type BlockOption = { slug: string; title: string; areaM2: number; availableFrom: string };
type Intake = ReturnType<typeof leadMode>;

function QuoteForm({ action, children, submit, intake, flow }: {
  action: (previous: QuoteState, form: FormData) => Promise<QuoteState>;
  children: ReactNode;
  submit: string;
  intake: Intake;
  flow: QuoteFlow;
}) {
  const [state, dispatch, pending] = useActionState(action, { status: "idle" });
  const [changed, setChanged] = useState(false);
  const showResult = !pending && !changed;
  const started = useRef(false);
  const lastMeasured = useRef<string | null>(null);

  useEffect(() => {
    if (!showResult || (state.status !== "request" && state.status !== "quote")) return;
    if (state.status === "quote" && state.demo) return;
    const key = JSON.stringify(state.request);
    if (lastMeasured.current === key) return;
    lastMeasured.current = key;
    if (state.status === "quote") trackAnalytics("calculator_completed", flow);
    if (state.status === "request" || flow === "services") trackAnalytics("generate_offer_request", flow);
  }, [flow, showResult, state]);

  function begin() {
    if (!started.current) started.current = trackAnalytics("calculator_started", flow);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    begin();
    const data = new FormData(event.currentTarget);
    setChanged(false);
    startTransition(() => dispatch(data));
  }

  return (
    <>
    <form aria-label="Расчёт" className="quote-form" action={dispatch} onSubmit={handleSubmit} onChange={() => { begin(); setChanged(true); }}>
      <fieldset disabled={pending} className="quote-fields">
        <legend className="sr-only">Параметры расчёта</legend>
        {children}
      </fieldset>
      <button type="submit" className="quote-submit" disabled={pending}>{pending ? "Проверяем параметры…" : submit}</button>
      <div role="status" aria-live="polite" aria-atomic="true">
        {showResult && state.status === "error" && <p className="quote-error">{state.message}</p>}
        {showResult && state.status === "quote" && (
          <div className="notice">
            <p><strong>{state.demo ? "Тестовый расчёт (dev)" : "Предварительный расчёт"}</strong></p>
            {state.rate && <p>Базовая ставка — {state.rate}/м² в месяц</p>}
            {state.monthly && <p>В месяц — {state.monthly}</p>}
            <p>За весь срок — <strong>{state.total}</strong></p>
            <p>Версия тарифа — {state.version}. Предварительный расчёт, не оферта.</p>
          </div>
        )}
        {showResult && state.status === "request" && (
          <div className="notice">
            <p><strong>Цена по запросу</strong></p>
            <p>Параметры собраны. Запрос не отправлен. {intake === "disabled" ? "Скопируйте текст для обращения через официальный канал связи." : "Для отправки тестовой заявки заполните контакты ниже."}</p>
            <label className="quote-field">Текст запроса
              <textarea readOnly value={state.brief} rows={7} />
            </label>
          </div>
        )}
      </div>
    </form>
    {showResult && intake !== "disabled" && (state.status === "request" || state.status === "quote") && (
      <LeadForm key={JSON.stringify(state.request)} request={state.request} mode={intake} />
    )}
    </>
  );
}

function NumberField({ name, label, min, max }: { name: string; label: string; min: number; max: number }) {
  return (
    <label className="quote-field">
      {label}
      <input type="number" name={name} min={min} max={max} step={1} required defaultValue={min === 0 ? 0 : undefined} />
    </label>
  );
}

export function RentForm({ blocks, intake }: { blocks: readonly BlockOption[]; intake: Intake }) {
  return (
    <QuoteForm action={quoteRent} submit="Рассчитать аренду" intake={intake} flow="rent">
      <NumberField name="area" label="Площадь, м²" min={1} max={1_000_000} />
      <NumberField name="months" label="Срок аренды, мес." min={1} max={120} />
      <label className="quote-field">Дата заезда<input name="date" type="date" required /></label>
      <label className="quote-field">Складской блок
        <select name="block">
          <option value="">Нужен подбор</option>
          {blocks.map(({ slug, title, areaM2, availableFrom }) => (
            <option key={slug} value={slug}>{title} · {areaM2} м² · с {availableFrom}</option>
          ))}
        </select>
      </label>
      <label className="quote-choice"><input type="checkbox" name="racks" /> Нужны стеллажи</label>
    </QuoteForm>
  );
}

export function ServiceForm({ intake }: { intake: Intake }) {
  return (
    <QuoteForm action={quoteServices} submit="Подготовить расчёт" intake={intake} flow="services">
      <NumberField name="pallets" label="Паллеты на хранении" min={1} max={1_000_000} />
      <NumberField name="days" label="Срок хранения, дн." min={1} max={3_650} />
      <NumberField name="receiving" label="Приёмка, паллет" min={0} max={1_000_000} />
      <NumberField name="shipping" label="Отгрузка, паллет" min={0} max={1_000_000} />
      <label className="quote-field">Категория груза
        <select name="category" required defaultValue="">
          <option value="" disabled>Выберите категорию</option>
          {Object.entries(cargoCategories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
      <fieldset className="quote-options">
        <legend>Дополнительные операции</legend>
        {Object.entries(serviceOperations).map(([value, label]) => (
          <label className="quote-choice" key={value}><input type="checkbox" name="operations" value={value} /> {label}</label>
        ))}
      </fieldset>
    </QuoteForm>
  );
}
