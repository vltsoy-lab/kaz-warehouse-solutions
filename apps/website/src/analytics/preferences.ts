const key = "kaz-cookie-preferences";
const version = "2026-12-10.analytics.1";
const preferenceChange = "kaz-analytics-preference";
export type Choice = "accepted" | "rejected";
let inMemory: Choice | null | undefined;

export function consentSnapshot(): Choice | null {
  if (inMemory !== undefined) return inMemory;
  try {
    const entry = JSON.parse(window.localStorage.getItem(key) ?? "null");
    if (entry?.version === version && (entry.choice === "accepted" || entry.choice === "rejected")) return entry.choice;
  } catch {
    // Browsers can block storage. Keep preferences in memory for this page.
  }
  return null;
}

export function writeConsent(choice: Choice) {
  inMemory = choice;
  try {
    window.localStorage.setItem(key, JSON.stringify({ version, choice }));
    inMemory = undefined;
  } catch {
    // The in-memory setting remains active until the page closes.
  }
  window.dispatchEvent(new Event(preferenceChange));
}

export function subscribeConsent(callback: () => void) {
  function sync(event: StorageEvent) {
    if (event.key === key || event.key === null) {
      inMemory = undefined;
      callback();
    }
  }
  window.addEventListener("storage", sync);
  window.addEventListener(preferenceChange, callback);
  return () => {
    window.removeEventListener("storage", sync);
    window.removeEventListener(preferenceChange, callback);
  };
}
