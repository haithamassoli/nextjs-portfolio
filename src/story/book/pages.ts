import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";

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
    pull: { en: ["Look at the calendar", "On hold"], ar: ["انظر إلى التقويم", "مؤجّل"] },
  },
  {
    tab: { en: "2021", ar: "2021" },
    chapter: "first",
    pull: { en: ["Run it", "It works"], ar: ["شغّله", "يعمل"] },
  },
  {
    tab: { en: "Work", ar: "العمل" },
    chapter: "work",
    pull: { en: ["Walk to the next job", "Orange to Repzo"], ar: ["امشِ إلى العمل التالي", "من أورنج إلى Repzo"] },
  },
  {
    tab: { en: "Return", ar: "العودة" },
    chapter: "return",
    pull: { en: ["Throw the cap", "Excellent"], ar: ["ارمِ القبعة", "امتياز"] },
  },
  {
    tab: { en: "Malabji", ar: "ملعبجي" },
    chapter: "people",
    title: { en: "A pitch, and enough players", ar: "ملعب، ولاعبون يكفون" },
    body: {
      en: [
        "I love football, and I founded Malabji: an app to book a pitch and find players. I look after the product, the design, the app, the server, the store releases and the support.",
      ],
      ar: [
        "أحب كرة القدم، فأسّست ملعبجي: تطبيق لحجز الملاعب والعثور على لاعبين. أتولّى المنتج والتصميم والتطبيق والخادم والنشر والدعم.",
      ],
    },
    works: ["malabji"],
    pull: { en: ["Shoot", "Goal"], ar: ["سدّد", "هدف"] },
  },
  {
    tab: { en: "For people", ar: "للناس" },
    chapter: "people",
    body: {
      en: [
        "Aoun gathers summaries and past exams for Jordanian students. Wens has 39 short games for married couples, on one phone.",
        "PennyWise turns bank messages into a private expense tracker. It is open source, and I am its second-largest contributor, with 248 merged pull requests.",
      ],
      ar: [
        "«عون» يجمع لطلاب الأردن الملخصات والامتحانات السابقة. و«ونس» فيه 39 لعبة قصيرة للزوجين على هاتف واحد.",
        "وPennyWise يحوّل رسائل البنك إلى سجل مصاريف يحفظ الخصوصية. هو مفتوح المصدر، وأنا ثاني أكبر مساهم فيه، بـ 248 طلب دمج مقبولًا.",
      ],
    },
    works: ["aoun", "wens", "pennywise"],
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
