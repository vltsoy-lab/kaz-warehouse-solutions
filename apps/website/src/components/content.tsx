import Image from "next/image";
import Link from "next/link";
import type { ContentRecord, Fact, Photo } from "@/content/catalog";

export function Breadcrumb({ current, parent }: { current: string; parent?: { href: string; label: string } }) {
  return (
    <nav aria-label="Хлебные крошки">
      <ol className="breadcrumbs">
        <li><Link href="/">Главная</Link></li>
        {parent && <li><Link href={parent.href}>{parent.label}</Link></li>}
        <li aria-current="page">{current}</li>
      </ol>
    </nav>
  );
}

export function FactList({ items }: { items: readonly Fact[] }) {
  return (
    <dl className="guide-list">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    </dl>
  );
}

export function FactTable({ title, items }: { title: string; items: readonly Fact[] }) {
  return (
    <table className="fact-table">
      <caption>{title}</caption>
      <tbody>
        {items.map(([term, value]) => <tr key={term}><th scope="row">{term}</th><td>{value}</td></tr>)}
      </tbody>
    </table>
  );
}

export function SourceNote({ record }: { record: ContentRecord<unknown> }) {
  return (
    <p className="source-note">
      Источник — {record.source}. Проверено <time dateTime={record.lastVerifiedAt ?? undefined}>{record.lastVerifiedAt}</time>.
    </p>
  );
}

export function Gallery({ photos }: { photos: readonly Photo[] }) {
  return (
    <div className="photo-grid">
      {photos.map(({ src, alt, width, height }) => (
        <Image key={src} src={src} alt={alt} width={width} height={height} sizes="(min-width: 768px) 50vw, 100vw" />
      ))}
    </div>
  );
}

export function RelatedLinks({ links }: { links: ReadonlyArray<readonly [string, string]> }) {
  return (
    <nav aria-label="Связанные разделы" className="related-links">
      {links.map(([href, label]) => <Link key={href} className="text-link" href={href}>{label} <span aria-hidden="true">↗</span></Link>)}
    </nav>
  );
}
