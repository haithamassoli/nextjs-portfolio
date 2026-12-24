import type { Metadata } from "next";
import { isLocale } from "@/libs/i18n";
import { say } from "./copy";
import type { StoryId } from "./types";

export type StoryProps = { params: Promise<{ lang: string }> };

export const storyMetadata =
  (id: StoryId) =>
  async ({ params }: StoryProps): Promise<Metadata> => {
    const { lang } = await params;
    if (!isLocale(lang)) return {};
    const t = say(lang);
    const url = (l: string) => `/${l}/story/${id}`;
    return {
      title: t(`${id}.name`),
      description: t(`${id}.desc`),
      alternates: {
        canonical: url(lang),
        languages: { en: url("en"), ar: url("ar"), "x-default": url("en") },
      },
    };
  };
