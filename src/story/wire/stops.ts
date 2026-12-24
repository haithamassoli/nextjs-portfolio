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
  /** The line that opens a group of projects. */
  before?: "people" | "self";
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
  { drawing: "line", chapter: "first", only: [0] },
  {
    drawing: "clock",
    chapter: "first",
    only: [1],
    goesOn: true,
    title: { en: "Then a clock that ticked", ar: "ثم ساعة تدقّ" },
  },
  { drawing: "dashboard", chapter: "work" },
  { drawing: "cap", chapter: "return" },
  {
    drawing: "football",
    work: "malabji",
    before: "people",
    body: {
      en: "I love football, so I founded an app to book a pitch and find players. I look after all of it, from the design to the support.",
      ar: "أحب كرة القدم، فأسّست تطبيقًا لحجز الملاعب والعثور على لاعبين. وأتولّى كل ما فيه، من التصميم إلى الدعم.",
    },
  },
  { drawing: "paper", work: "aoun" },
  { drawing: "tea", work: "wens" },
  {
    drawing: "coins",
    work: "pennywise",
    body: {
      en: "It turns bank messages into a private expense tracker. It belongs to everyone who writes it: I am the second-largest contributor, with 248 merged pull requests.",
      ar: "يحوّل رسائل البنك إلى سجل مصاريف يحفظ الخصوصية. وهو ملك كل من يكتب فيه: أنا ثاني أكبر مساهم، بـ 248 طلب دمج مقبولًا.",
    },
  },
  {
    drawing: "stand",
    work: "quran",
    before: "self",
    body: {
      en: "A Quran to read, and to review what I have memorised.",
      ar: "مصحف أقرأ فيه وأراجع حفظي.",
    },
  },
  {
    drawing: "quiet",
    work: "naqi",
    body: {
      en: "I wanted a video without its music. It works on your own device, so what you watch stays with you.",
      ar: "أردت الفيديو بلا موسيقى. يعمل على جهازك وحده، فيبقى ما تشاهده عندك.",
    },
  },
  { drawing: "eye", work: "sitr" },
  {
    drawing: "beads",
    work: "azkari",
    body: { en: "A reminder of God while I work.", ar: "تذكير بذكر الله وأنا أعمل." },
  },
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
