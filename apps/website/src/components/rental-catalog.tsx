"use client";

import { useState } from "react";
import Link from "next/link";
import type { WarehouseBlock } from "@/content/catalog";

type Listing = Pick<WarehouseBlock, "slug" | "title" | "areaM2" | "availableFrom">;

export function RentalCatalog({ blocks }: { blocks: readonly Listing[] }) {
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const min = minimum === "" ? 0 : Number(minimum);
  const max = maximum === "" ? Infinity : Number(maximum);
  const invalid = min < 0 || max < min;
  const visible = invalid ? [] : blocks.filter(({ areaM2 }) => areaM2 >= min && areaM2 <= max);

  return (
    <div className="catalog">
      <fieldset className="catalog-filters">
        <legend>Фильтр по площади, м²</legend>
        <label>От<input type="number" min="0" value={minimum} onChange={(event) => setMinimum(event.target.value)} /></label>
        <label>До<input type="number" min="0" value={maximum} onChange={(event) => setMaximum(event.target.value)} /></label>
        <button type="button" className="text-link" onClick={() => { setMinimum(""); setMaximum(""); }}>Сбросить</button>
      </fieldset>
      <p role="status">{invalid ? "Укажите корректный диапазон площади." : `Подходящих блоков — ${visible.length}.`}</p>
      <ul className="block-list">
        {visible.map((block) => (
          <li key={block.slug}>
            <Link className="text-link" href={`/rent/${block.slug}`}>{block.title}</Link>
            <span>{block.areaM2.toLocaleString("ru-RU")} м²</span>
            <time dateTime={block.availableFrom}>{block.availableFrom}</time>
          </li>
        ))}
      </ul>
    </div>
  );
}
