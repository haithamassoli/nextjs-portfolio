import { Almarai, Changa } from "next/font/google";
import { notFound } from "next/navigation";

import { isLocale } from "@/libs/i18n";
import { storyData } from "@/story/data";
import { storyMetadata, type StoryProps } from "@/story/page";
import Teardown from "@/story/teardown/Teardown";

const label = Changa({ subsets: ["arabic", "latin"], variable: "--f-display" });
const text = Almarai({ subsets: ["arabic", "latin"], weight: ["400", "700"], variable: "--f-body" });

export const generateMetadata = storyMetadata("teardown");

export default async function Page({ params }: StoryProps) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return <Teardown data={await storyData(lang)} fonts={`${label.variable} ${text.variable}`} />;
}
