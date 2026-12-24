import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/react";

import { profile } from "@/content/profile";
import { SITE, dirOf, isLocale, locales } from "@/libs/i18n";
import { say } from "@/story/copy";

type Props = { children: React.ReactNode; params: Promise<{ lang: string }> };

/** Any other language is a 404 for the whole site to answer. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { viewportFit: "cover" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = say(lang);
  return {
    metadataBase: new URL(SITE),
    title: { default: t("hub.title"), template: `%s | ${profile.name[lang]}` },
    description: t("hub.lede"),
    // Six candidates for one portfolio. Remove when one of them is chosen.
    robots: { index: false, follow: true },
  };
}

/** Its own root layout: the stories share no CSS with the classic site. */
export default async function StoryLayout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html lang={lang} dir={dirOf(lang)} suppressHydrationWarning>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
