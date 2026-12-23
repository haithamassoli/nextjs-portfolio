import type { Metadata } from "next";

import { isLocale } from "@/libs/i18n";
import { findWork } from "./data";

/** What a project is called in a tab, a search result and a shared link. */
export function projectMeta(lang: string, slug: string): Metadata {
  const p = findWork(slug);
  if (!isLocale(lang) || !p) return {};
  const title = p.title[lang];
  const description = p.tagline[lang];
  return {
    title,
    description,
    alternates: {
      canonical: `/${lang}/new/work/${slug}`,
      languages: {
        en: `/en/new/work/${slug}`,
        ar: `/ar/new/work/${slug}`,
        "x-default": `/en/new/work/${slug}`,
      },
    },
    openGraph: {
      type: "article",
      url: `/${lang}/new/work/${slug}`,
      title,
      description,
      locale: lang === "ar" ? "ar_JO" : "en_US",
      images: [p.cover || "/og.png"],
    },
  };
}
