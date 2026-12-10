import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { analyticsConfig } from "@/analytics/config";
import { AnalyticsConsent } from "@/components/analytics-consent";
import { catalog, publishedValue } from "@/content/catalog";
import { noIndex } from "@/content/publication";
import { siteLocale } from "@/content/routes";
import { leadMode } from "@/leads/config";
import "./globals.css";

const brand = publishedValue(catalog.brand);
const logo = publishedValue(catalog.logo);

export const metadata: Metadata = {
  title: { default: "Аренда складских площадей | Kaz Warehouse Solutions", template: "%s | Kaz Warehouse Solutions" },
  description: "Kaz Warehouse Solutions. Информация о складской аренде для бизнеса в Казахстане.",
  robots: noIndex,
  referrer: "strict-origin",
};

const navigation = [
  { href: "/warehouse", label: "Комплекс" },
  { href: "/rent", label: "Аренда" },
  { href: "/location", label: "Локация" },
  ...(publishedValue(catalog.services)?.length ? [{ href: "/services", label: "Услуги" }] : []),
  { href: "/contacts", label: "Контакты" },
];

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang={siteLocale.language}>
      <body>
        <a className="skip-link" href="#main">К основному содержанию</a>
        {leadMode() === "preview" && (
          <div className="demo-strip">
            <div className="shell"><Link className="text-link" href="/demo">ДЕМО · сценарий показа</Link></div>
          </div>
        )}
        <header className="site-header">
          <div className="shell header-inner">
            <Link className="wordmark" href="/">
              {logo ? <Image src={logo.src} alt={logo.alt} width={logo.width} height={logo.height} /> : brand}
            </Link>
            <nav aria-label="Основная навигация">
              <ul className="nav-list">
                {navigation.map(({ href, label }) => <li key={href}><Link href={href}>{label}</Link></li>)}
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="site-footer">
          <AnalyticsConsent config={analyticsConfig()} />
          <div className="shell footer-inner">
            <Link className="wordmark" href="/">{brand}</Link>
            <nav aria-label="Дополнительные разделы">
              <ul className="nav-list">
                <li><Link href="/about">О компании</Link></li>
                <li><Link href="/faq">Вопросы и ответы</Link></li>
                {publishedValue(catalog.privacy)?.length ? <li><Link href="/privacy">Конфиденциальность</Link></li> : null}
                {publishedValue(catalog.cookies)?.length ? <li><Link href="/cookies">Cookies</Link></li> : null}
              </ul>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
