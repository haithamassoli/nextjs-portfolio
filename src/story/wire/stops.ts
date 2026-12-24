import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";
import type { DrawingId } from "./drawings";

/** One picture and the words beside it. Text comes from the chapter unless said here. */
export type Stop = {
  drawing: DrawingId;
  chapter?: ChapterId;
  /** Which paragraphs of the chapter; all when missing. */
  only?: number[];
  /** A project that has a picture of its own. */
  work?: string;
  title?: Record<Locale, string>;
  body?: Record<Locale, string>;
  /** Hide the chapter's year and title when it goes on from the last stop. */
  goesOn?: boolean;
};

export const STOPS: Stop[] = [
  { drawing: "portrait", chapter: "open" },
  { drawing: "lamp", chapter: "student" },
  { drawing: "knot", chapter: "tangle", only: [0] },
  {
    drawing: "pause",
    chapter: "tangle",
    only: [1],
    goesOn: true,
    title: { en: "So I pressed pause", ar: "فضغطت زر الإيقاف المؤقت" },
  },
  { drawing: "clock", chapter: "first" },
  { drawing: "dashboard", chapter: "work" },
  { drawing: "cap", chapter: "return" },
  { drawing: "football", work: "malabji" },
  { drawing: "paper", work: "aoun" },
  { drawing: "tea", work: "wens" },
  { drawing: "coins", work: "pennywise" },
  { drawing: "stand", work: "quran" },
  { drawing: "quiet", work: "naqi" },
  { drawing: "eye", work: "sitr" },
  { drawing: "beads", work: "azkari" },
  { drawing: "shop", chapter: "today" },
  { drawing: "name", chapter: "contact" },
];

export const words: Record<Locale, Record<string, string>> = {
  en: {
    hint: "Drag the wire to see it from another side",
    scroll: "Scroll to bend the wire",
    lampOff: "Open the circuit",
    lampOn: "Close the circuit",
    more: "More about it",
    self: "I needed these four myself first, then shared them with the intention that they benefit others.",
    people: "Things people use",
    name: "هيثم is my name. Its four letters are always joined, so it is one line too.",
  },
  ar: {
    hint: "اسحب السلك لتراه من جهة أخرى",
    scroll: "مرّر لينثني السلك",
    lampOff: "افتح الدائرة",
    lampOn: "أغلق الدائرة",
    more: "المزيد عنه",
    self: "هذه الأربعة احتجتها لنفسي أولًا، ثم شاركتها بنيّة أن تنفع غيري.",
    people: "أشياء يستخدمها الناس",
    name: "هكذا يُكتب اسمي: أربعة أحرف متصلة دائمًا، فهو أيضًا خط واحد.",
  },
};
