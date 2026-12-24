import { Lalezar, Vazirmatn } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import { storyData } from "@/story/data";
import { storyMetadata, type StoryProps } from "@/story/page";
import Shadow from "@/story/shadow/Shadow";

const display = Lalezar({ subsets: ["arabic", "latin"], weight: "400", variable: "--f-display" });
const body = Vazirmatn({ subsets: ["arabic", "latin"], variable: "--f-body" });

export const generateMetadata = storyMetadata("shadow");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Shadow data={await storyData(lang)} fonts={`${display.variable} ${body.variable}`} />;
}
