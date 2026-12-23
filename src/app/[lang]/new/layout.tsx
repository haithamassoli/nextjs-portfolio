import type { Metadata, Viewport } from "next";
import { Kufam } from "next/font/google";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import { Analytics } from "@vercel/analytics/react";

import "@/journey/journey.css";
import { profile } from "@/content";
import { useCopy } from "@/journey/copy";
import { SITE, dirOf, isLocale, locales } from "@/libs/i18n";

/** Kufic, with Latin letters drawn by the same hand. */
const kufam = Kufam({
  subsets: ["latin", "arabic"],
  variable: "--font-display",
  display: "swap",
});

const thmanyah = localFont({
  src: [
    { path: "../../../fonts/thmanyahsans-Regular.woff2", weight: "400", style: "normal" },
    { path: "../../../fonts/thmanyahsans-Medium.woff2", weight: "500", style: "normal" },
    { path: "../../../fonts/thmanyahsans-Bold.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-body",
  display: "swap",
});

type Props = {
  children: React.ReactNode;
  sheet: React.ReactNode;
  params: Promise<{ lang: string }>;
};

/** Any other language is a 404 for the whole site to answer. */
export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = {
  themeColor: "#0a1740",
  viewportFit: "cover",
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const c = useCopy(lang);
  const title = c("meta.title");
  const description = c("meta.desc");
  return {
    metadataBase: new URL(SITE),
    title: { default: title, template: `%s | ${profile.name[lang]}` },
    description,
    // A second design of the same portfolio. Remove when it takes over `/`.
    robots: { index: false, follow: true },
    alternates: {
      canonical: `/${lang}/new`,
      languages: { en: "/en/new", ar: "/ar/new", "x-default": "/en/new" },
    },
    openGraph: {
      type: "website",
      url: `/${lang}/new`,
      title,
      description,
      locale: lang === "ar" ? "ar_JO" : "en_US",
      images: [{ url: "/og.png", width: 1200, height: 630, alt: title }],
    },
  };
}

/** Its own root layout: the journey shares no CSS with the classic site. */
export default async function JourneyLayout({ children, sheet, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return (
    <html
      lang={lang}
      dir={dirOf(lang)}
      className={`${kufam.variable} ${thmanyah.variable}`}
      data-place="amman"
      suppressHydrationWarning
    >
      <body>
        {children}
        {sheet}
        <Analytics />
      </body>
    </html>
  );
}
