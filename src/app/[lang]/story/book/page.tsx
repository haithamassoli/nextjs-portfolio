import { Beiruti, IBM_Plex_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import Book from "@/story/book/Book";
import { storyData } from "@/story/data";
import { storyMetadata, type StoryProps } from "@/story/page";

const display = Beiruti({ subsets: ["arabic", "latin"], variable: "--f-display" });
const body = IBM_Plex_Sans_Arabic({
  subsets: ["arabic", "latin"],
  weight: ["400", "600"],
  variable: "--f-body",
});

export const generateMetadata = storyMetadata("book");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Book data={await storyData(lang)} fonts={`${display.variable} ${body.variable}`} />;
}
