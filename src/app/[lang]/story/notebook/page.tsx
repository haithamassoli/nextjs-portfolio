import { Mada, Playpen_Sans_Arabic } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import { storyData } from "@/story/data";
import Notebook from "@/story/notebook/Notebook";
import { storyMetadata, type StoryProps } from "@/story/page";

const hand = Playpen_Sans_Arabic({ subsets: ["arabic", "latin"], variable: "--f-display" });
const typed = Mada({ subsets: ["arabic", "latin"], variable: "--f-body" });

export const generateMetadata = storyMetadata("notebook");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Notebook data={await storyData(lang)} fonts={`${hand.variable} ${typed.variable}`} />;
}
