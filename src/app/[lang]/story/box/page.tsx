import { Rakkas, Tajawal } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import Box from "@/story/box/Box";
import { storyData } from "@/story/data";
import { storyMetadata, type StoryProps } from "@/story/page";

const sign = Rakkas({ subsets: ["arabic", "latin"], weight: "400", variable: "--f-display" });
const text = Tajawal({ subsets: ["arabic", "latin"], weight: ["400", "500", "700"], variable: "--f-body" });

export const generateMetadata = storyMetadata("box");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Box data={await storyData(lang)} fonts={`${sign.variable} ${text.variable}`} />;
}
