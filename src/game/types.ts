import type { I18n, ProjectLinks, ProjectStatus } from "@/content";
import type { Locale } from "@/libs/i18n";

export type HillId =
  | "hussein"
  | "weibdeh"
  | "qalaa"
  | "taj"
  | "amman"
  | "natheef"
  | "ashrafieh";

/** One shop on a hill street. */
export type Shop = {
  slug: string;
  hill: HillId;
  /** The number on its enamel plate. */
  no: number;
  title: I18n;
  tagline: I18n;
  summary: I18n;
  role?: I18n;
  status: ProjectStatus;
  year: I18n;
  stack: string[];
  cover: string;
  links: ProjectLinks;
  /** true when /projects/[slug] exists on the main site. */
  caseStudy: boolean;
};

export type Job = {
  company: I18n;
  role: I18n;
  period: I18n;
  highlights: { en: string[]; ar: string[] };
};

export type Cert = { name: I18n; issuer: I18n; date: I18n; description: I18n };

export type School = { school: I18n; degree: I18n; period: I18n; note?: I18n };

export type SkillGroup = { id: string; name: I18n; items: string[] };

export type Hobby = { name: I18n; line: I18n };

export type Stats = {
  /** GitHub's 0-4 bucket for every day of the past year, oldest first. */
  levels: number[];
  contributions: number;
  currentStreak: number;
  activeDays: number;
  totalHours: number;
  languages: { name: string; hours: number }[];
  stale: boolean;
};

export type GameData = {
  name: I18n;
  title: I18n;
  tagline: I18n;
  location: I18n;
  about: { en: string[]; ar: string[] };
  email: string;
  phone: string;
  links: { github: string; linkedin: string; resume: string; website: string };
  shops: Shop[];
  jobs: Job[];
  certs: Cert[];
  schools: School[];
  skills: SkillGroup[];
  hobbies: Hobby[];
  stats: Stats;
};

/** Everything that can be found, opened, lit or scored, by id prefix. */
export type Kind =
  | "shop"
  | "cert"
  | "step"
  | "job"
  | "phone"
  | "goal"
  | "note"
  | "lantern"
  | "cat"
  | "commit"
  | "finale";

/** The whole save file: ids such as `shop:aoun` or `cat:2`. */
export type Progress = { seen: string[]; counts: Record<Kind, number> };

export type Panel =
  | { kind: "shop"; slug: string }
  | { kind: "job"; index: number }
  | { kind: "skill"; index: number }
  | { kind: "school"; index: number }
  | { kind: "about" }
  | { kind: "contact" }
  | { kind: "stats" }
  | { kind: "finale" };

export type Phase = "loading" | "title" | "play" | "map" | "cinema" | "failed";

/** What the visitor is standing next to. */
export type Focus = {
  id: string;
  title: I18n;
  verb: I18n;
  /** Already opened, read or lit. */
  done: boolean;
};

export type Toast = {
  id: number;
  title: I18n;
  body?: I18n;
  tone: "hill" | "cert" | "cat" | "dhikr";
};

export type GameState = {
  phase: Phase;
  loaded: number;
  lang: Locale;
  muted: boolean;
  touch: boolean;
  journal: boolean;
  district: HillId | "downtown";
  focus: Focus | null;
  panel: Panel | null;
  toast: Toast | null;
  progress: Progress;
  commitTotal: number;
};
