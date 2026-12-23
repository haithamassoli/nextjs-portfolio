"use client";

import Link from "next/link";
import { useState } from "react";

import { href, type Locale } from "@/libs/i18n";

type Item = { slug: string; title: string; tagline: string; category: string };

/** Every project by name. The scene lights the house of the one pointed at. */
export default function Archive({
  lang,
  items,
  cats,
  all,
  label,
  found,
}: {
  lang: Locale;
  items: Item[];
  cats: { id: string; name: string }[];
  all: string;
  label: string;
  /** "{count} projects" */
  found: string;
}) {
  const [cat, setCat] = useState<string | null>(null);
  const shown = cat ? items.filter((i) => i.category === cat) : items;
  const used = cats.filter((x) => items.some((i) => i.category === x.id));

  return (
    <div className="archive">
      <div className="filter" role="group" aria-label={label}>
        {[{ id: null, name: all }, ...used].map((x) => (
          <button
            key={x.id ?? "all"}
            type="button"
            aria-pressed={cat === x.id}
            onClick={() => setCat(x.id)}
          >
            {x.name}
          </button>
        ))}
      </div>
      <p className="sr" role="status">
        {found.replace("{count}", String(shown.length))}
      </p>
      <ul className="works">
        {shown.map((p) => (
          <li key={p.slug}>
            <Link
              href={href(lang, `new/work/${p.slug}`)}
              prefetch={false}
              scroll={false}
              data-focus={p.slug}
              data-open=""
            >
              <b>{p.title}</b>
              <span>{p.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
