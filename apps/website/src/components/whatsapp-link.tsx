"use client";

import { trackAnalytics } from "@/analytics/browser";

export function WhatsAppLink({ number }: { number: string }) {
  return <a className="text-link" href={`https://wa.me/${number}`} onClick={() => trackAnalytics("whatsapp_click")}>WhatsApp</a>;
}
