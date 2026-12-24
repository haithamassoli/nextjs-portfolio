import type { Metadata } from "next";
import { Alexandria } from "next/font/google";
import { notFound } from "next/navigation";

import { href, isLocale } from "@/libs/i18n";
import Hub from "@/story/hub/Hub";
import type { StoryProps } from "@/story/page";

const face = Alexandria({ subsets: ["arabic", "latin"], variable: "--f-display" });

/** The title and the description are the layout's. */
export async function generateMetadata({ params }: StoryProps): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  return {
    alternates: {
      canonical: href(lang, "story"),
      languages: { en: href("en", "story"), ar: href("ar", "story"), "x-default": href("en", "story") },
    },
  };
}

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Hub lang={lang} fonts={face.variable} />;
}
