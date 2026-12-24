import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";
import { people } from "../people";

/** The words under each spread. Facts are the chapters'; a page may split one. */
export type Page = {
  tab: Record<Locale, string>;
  chapter: ChapterId;
  title?: Record<Locale, string>;
  body?: Record<Locale, string[]>;
  works?: string[];
  /** What pulling the red tab does, and what it says once pulled. */
  pull: Record<Locale, [string, string]>;
};

export const PAGES: Page[] = [
  {
    tab: { en: "2018", ar: "2018" },
    chapter: "student",
    pull: { en: ["Light the desks", "Lights on"], ar: ["أضئ المقاعد", "أُضيئت"] },
  },
  {
    tab: { en: "2020", ar: "2020" },
    chapter: "tangle",
    pull: { en: ["Put it on hold", "On hold"], ar: ["أجّل الدراسة", "مؤجّلة"] },
  },
  {
    tab: { en: "2021", ar: "2021" },
    chapter: "first",
    pull: { en: ["Run it", "It works"], ar: ["شغّله", "يعمل"] },
  },
  {
    tab: { en: "Work", ar: "العمل" },
    chapter: "work",
    pull: { en: ["Walk to the next job", "Orange to Repzo"], ar: ["انتقل إلى العمل التالي", "من أورنج إلى Repzo"] },
  },
  {
    tab: { en: "Return", ar: "العودة" },
    chapter: "return",
    pull: { en: ["Throw the cap", "Excellent"], ar: ["ارمِ القبعة", "امتياز"] },
  },
  {
    tab: { en: "Malabji", ar: "ملعبجي" },
    chapter: "people",
    ...people.malabji,
    pull: { en: ["Shoot", "Goal"], ar: ["سدّد", "هدف"] },
  },
  {
    tab: { en: "For people", ar: "للناس" },
    chapter: "people",
    ...people.tools,
    pull: { en: ["Drop the coin", "Saved"], ar: ["أسقط القطعة", "في الحصّالة"] },
  },
  {
    tab: { en: "For me first", ar: "لنفسي أولًا" },
    chapter: "self",
    pull: { en: ["Draw the curtain", "Covered"], ar: ["أسدل الستارة", "مستور"] },
  },
  {
    tab: { en: "Today", ar: "اليوم" },
    chapter: "today",
    pull: { en: ["Open the shop", "Open"], ar: ["افتح المتجر", "مفتوح"] },
  },
  {
    tab: { en: "Write to me", ar: "راسلني" },
    chapter: "contact",
    pull: { en: ["Take out the letter", "Your turn"], ar: ["أخرج الرسالة", "دورك"] },
  },
];

export const words: Record<Locale, Record<string, string>> = {
  en: {
    openBook: "Open the book",
    next: "Next page",
    prev: "Previous page",
    close: "Close the book",
    contents: "Pages",
    hint: "Turn pages with the arrows, or drag. Pull the red tab on every page.",
  },
  ar: {
    openBook: "افتح الكتاب",
    next: "الصفحة التالية",
    prev: "الصفحة السابقة",
    close: "أغلق الكتاب",
    contents: "الصفحات",
    hint: "قلّب الصفحات بالأسهم أو بالسحب، واسحب اللسان الأحمر في كل صفحة.",
  },
};
