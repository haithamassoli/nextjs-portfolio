import type { ProjectCategory, ProjectLinks, ProjectStatus } from "@/content";
import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "./chapters";

/** One project in one language: what the stories need and nothing more. */
export type Work = {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  role: string;
  year: string;
  category: ProjectCategory;
  status: ProjectStatus;
  stack: string[];
  outcomes: string[];
  cover: string;
  links: ProjectLinks;
  /** The full case study, when the classic site has one. */
  study?: string;
};

export type Chapter = {
  id: ChapterId;
  when: string;
  title: string;
  body: string[];
  works: string[];
};

export type StoryData = {
  lang: Locale;
  name: string;
  chapters: Chapter[];
  works: Work[];
  jobs: { company: string; role: string; period: string; points: string[] }[];
  schools: { school: string; degree: string; period: string; note: string }[];
  certs: { name: string; issuer: string; date: string }[];
  tools: { key: string; label: string; items: string[] }[];
  interests: string[];
  hours: number;
  activeDays: number;
};

export const STORIES = ["wire", "book", "shadow", "notebook", "teardown", "box"] as const;
export type StoryId = (typeof STORIES)[number];
