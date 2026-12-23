import type { Metadata, Viewport } from "next";
import { Overpass, Rakkas } from "next/font/google";
import localFont from "next/font/local";
import { Analytics } from "@vercel/analytics/react";

import { SITE } from "@/libs/i18n";
import "./game.css";

/**
 * Its own root layout: the game has no header, no showreel and no Tailwind.
 * Rakkas is drawn after hand-painted ruqaa shop signs, in Arabic and Latin.
 * Overpass descends from the lettering on road signs.
 */
const display = Rakkas({
  subsets: ["arabic", "latin"],
  weight: "400",
  variable: "--font-display",
});
const latin = Overpass({ subsets: ["latin"], variable: "--font-latin" });
const arabic = localFont({
  src: [
    { path: "../../fonts/thmanyahsans-Regular.woff2", weight: "400" },
    { path: "../../fonts/thmanyahsans-Bold.woff2", weight: "700" },
  ],
  variable: "--font-arabic",
  display: "swap",
  preload: false,
});

const title = "Seven Hills | Haitham Assoli";
const description =
  "Walk through a small Amman at dusk and open its shops. Every shop is a project by Haitham Assoli, full-stack web and mobile engineer.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title,
  description,
  alternates: { canonical: "/game" },
  openGraph: {
    type: "website",
    url: "/game",
    title,
    description,
    siteName: "Haitham Assoli",
    images: [{ url: "/game-og.jpg", width: 1200, height: 630, alt: title }],
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
    creator: "@haithamassoli",
    images: ["/game-og.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#10234a",
  viewportFit: "cover",
};

/**
 * Picks the language before first paint: the link, then the last visit, then
 * the browser. The page is static English HTML, so other languages stay hidden
 * for the moment it takes React to translate it.
 */
const languageScript = `try{var d=document.documentElement,q=new URLSearchParams(location.search).get("lang"),s=localStorage.getItem("seven-hills:lang"),l=/^(en|ar)$/.test(q)?q:s||(/^ar/i.test(navigator.language)?"ar":"en");if(l==="ar"){d.lang="ar";d.dir="rtl";d.setAttribute("data-wait","")}}catch(e){}`;

export default function GameLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      dir="ltr"
      className={`${display.variable} ${latin.variable} ${arabic.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: languageScript }} />
      </head>
      <body>
        {children}
        <Analytics />
      </body>
    </html>
  );
}
