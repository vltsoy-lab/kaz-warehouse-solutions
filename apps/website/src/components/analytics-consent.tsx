"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { AnalyticsConfig } from "@/analytics/model";
import { startAnalytics, stopAnalytics, trackAnalytics } from "@/analytics/browser";
import { consentSnapshot, subscribeConsent, writeConsent } from "@/analytics/preferences";
import type { Choice } from "@/analytics/preferences";

const serverChoice = () => null;

export function AnalyticsConsent({ config }: { config: AnalyticsConfig | null }) {
  const choice = useSyncExternalStore(subscribeConsent, consentSnapshot, serverChoice);
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const checkbox = useRef<HTMLInputElement>(null);
  const settingsButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (choice !== "accepted") {
      lastPath.current = null;
      if (stopAnalytics()) window.location.reload();
      return;
    }
    if (!config) return;
    startAnalytics(config);
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;

    if (pathname === "/warehouse") trackAnalytics("view_warehouse");
    if (config.blockPaths.includes(pathname)) trackAnalytics("view_warehouse_block");
  }, [choice, config, pathname]);

  function save(value: Choice) {
    const wasOpen = dialog.current?.open;
    dialog.current?.close();
    writeConsent(value);
    if (!wasOpen) requestAnimationFrame(() => settingsButton.current?.focus());
  }

  function openSettings() {
    if (checkbox.current) checkbox.current.checked = choice === "accepted";
    dialog.current?.showModal();
  }

  return (
    <>
      {choice === null && (
        <section className="consent-banner" aria-labelledby="consent-title">
          <div className="shell consent-inner">
            <div>
              <h2 id="consent-title">Аналитика сайта</h2>
              <p>С вашего согласия мы измеряем посещения и работу форм. Вы можете изменить выбор в настройках.</p>
            </div>
            <div className="consent-actions">
              <button type="button" onClick={() => save("accepted")}>Принять</button>
              <button type="button" onClick={() => save("rejected")}>Отклонить</button>
              <button type="button" onClick={openSettings}>Настроить</button>
            </div>
          </div>
        </section>
      )}
      <div className="shell">
        <button ref={settingsButton} type="button" className="text-link settings-button" onClick={openSettings}>
          Настройки cookies
        </button>
      </div>
      <dialog ref={dialog} className="consent-dialog" aria-labelledby="consent-dialog-title" onClose={() => settingsButton.current?.focus()}>
        <h2 id="consent-dialog-title">Настройки cookies</h2>
        <p>Сайт запоминает ваш выбор. Аналитика включается отдельно от согласия на сохранение заявки.</p>
        <label className="quote-choice"><input type="checkbox" ref={checkbox} /> Разрешить аналитику посещений и действий</label>
        <div className="consent-actions">
          <button type="button" onClick={() => save(checkbox.current?.checked ? "accepted" : "rejected")}>Сохранить настройки</button>
          <button type="button" onClick={() => dialog.current?.close()}>Закрыть</button>
        </div>
      </dialog>
    </>
  );
}
