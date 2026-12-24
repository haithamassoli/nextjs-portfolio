import { Readex_Pro, Reem_Kufi } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import { storyData } from "@/story/data";
import { storyMetadata, type StoryProps } from "@/story/page";
import Wire from "@/story/wire/Wire";

const display = Reem_Kufi({ subsets: ["arabic", "latin"], variable: "--f-display" });
const body = Readex_Pro({ subsets: ["arabic", "latin"], variable: "--f-body" });

export const generateMetadata = storyMetadata("wire");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Wire data={await storyData(lang)} fonts={`${display.variable} ${body.variable}`} />;
}
