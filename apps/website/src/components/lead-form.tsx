"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { consentNotice } from "@/leads/contract";
import type { IntakeForm, LeadReceipt, LeadRequest } from "@/leads/contract";
import { trackAnalytics } from "@/analytics/browser";
import { confirmedLead } from "@/analytics/model";

const errors: Record<string, string> = {
  INVALID_LEAD: "Проверьте имя, компанию, контакт и согласие.",
  CONSENT_VERSION_MISMATCH: "Текст согласия обновился. Перезагрузите страницу и повторите отправку.",
  INVALID_PARAMETERS: "Параметры расчёта изменились. Обновите расчёт и повторите отправку.",
  TEST_CONTACT_REQUIRED: "В Preview используйте тестовый email, например lead@example.com.",
  RATE_LIMITED: "Слишком много попыток. Повторите отправку позже.",
  INTAKE_UNAVAILABLE: "Сохранение пока недоступно. Повторите отправку позже.",
  IDEMPOTENCY_CONFLICT: "Запрос изменился. Обновите расчёт и повторите отправку.",
};

export function LeadForm({ request, intake }: { request: LeadRequest; intake: IntakeForm }) {
  const { mode, consent } = intake;
  const demo = mode !== "production";
  const [receipt, setReceipt] = useState<LeadReceipt | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const previous = useRef<{ body: string; key: string } | null>(null);
  const sending = useRef(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current || receipt) return;
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "").trim().toLowerCase();
    const phone = String(form.get("phone") ?? "").trim();
    if (!email && !phone) {
      setMessage("Укажите email или телефон.");
      return;
    }
    setMessage("");
    setPending(true);
    sending.current = true;
    try {
      const body = JSON.stringify({
        ...request,
        name: String(form.get("name") ?? "").trim(),
        company: String(form.get("company") ?? "").trim(),
        email: email || undefined,
        phone: phone || undefined,
        website: form.get("website"),
        consent: { accepted: form.get("consent") === "on", version: consent.version },
      });
      const key = previous.current?.body === body ? previous.current.key : crypto.randomUUID();
      previous.current = { body, key };
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": key },
        body,
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(errors[result.error?.code] ?? "Сохранение недоступно. Повторите попытку.");
      } else if (result.status === "saved" && ["mocked", "mock_queued", "queued", "delivered", "delivery_failed"].includes(result.crm) &&
        typeof result.requestId === "string") {
        if (confirmedLead(result)) trackAnalytics("lead_submitted", request.kind);
        setReceipt(result);
      } else {
        setMessage("Сохранение не подтверждено. Повторите попытку.");
      }
    } catch {
      setMessage("Сохранение не подтверждено. Повторная отправка проверит статус той же заявки.");
    } finally {
      sending.current = false;
      setPending(false);
    }
  }

  return (
    <section className="article-section" aria-labelledby="lead-title">
      <h2 id="lead-title">{demo ? "Тестовая заявка" : "Отправить заявку"}</h2>
      {demo ? <p>{consentNotice}</p> : <Link className="text-link" href="/privacy">Политика конфиденциальности</Link>}
      {!receipt && (
        <form className="quote-form" method="post" action="/api/leads" onSubmit={submit}>
          <fieldset disabled={pending} className="quote-fields">
            <legend className="sr-only">Контакты тестовой заявки</legend>
            <label className="quote-field">Имя<input name="name" minLength={2} maxLength={100} required autoComplete="off" /></label>
            <label className="quote-field">Компания<input name="company" minLength={2} maxLength={160} required autoComplete="off" /></label>
            <label className="quote-field">Email<input name="email" type="email" required={mode === "preview"} maxLength={254} autoComplete="off" placeholder={demo ? "lead@example.com" : undefined} /></label>
            {mode !== "preview" && (
              <label className="quote-field">Телефон в международном формате<input name="phone" type="tel" pattern="\\+[1-9][0-9]{7,14}" autoComplete="off" /></label>
            )}
            <div hidden><label>Сайт<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
            <label className="quote-choice sm:col-span-2">
              <input name="consent" type="checkbox" required /> {consent.text}
            </label>
          </fieldset>
          <button className="quote-submit" disabled={pending}>{pending ? "Сохраняем…" : demo ? "Сохранить тестовую заявку" : "Отправить заявку"}</button>
        </form>
      )}
      <div role="status">
        {message && <p className="quote-error">{message}</p>}
        {receipt && (
          <div className="notice">
            <p>{demo ? "Тестовая заявка сохранена." : "Заявка сохранена."} Номер — <strong>{receipt.requestId}</strong>.</p>
            {receipt.crm === "mocked" && <p>Передача отмечена в mock EspoCRM.</p>}
            {receipt.crm === "mock_queued" && <p>Тестовая заявка поставлена в очередь mock EspoCRM.</p>}
            {receipt.crm === "queued" && <p>Заявка поставлена в очередь на передачу менеджеру.</p>}
            {receipt.crm === "delivery_failed" && <p>Заявка сохранена. Автоматическая передача ожидает проверки.</p>}
          </div>
        )}
      </div>
      {demo && receipt?.demoCard && (
        <Link className="quote-submit" href={receipt.demoCard} prefetch={false}>Открыть карточку в CRM →</Link>
      )}
    </section>
  );
}
