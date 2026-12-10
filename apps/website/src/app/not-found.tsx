import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell detail">
      <h1>Страница не найдена</h1>
      <Link className="text-link" href="/">← На главную</Link>
    </section>
  );
}
