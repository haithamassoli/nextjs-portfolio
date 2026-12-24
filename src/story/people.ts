import type { Locale } from "@/libs/i18n";

/** The "people" chapter in two halves, for stories that give Malabji a scene of its own. */
export const people = {
  malabji: {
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
  },
  tools: {
    title: undefined,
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
  },
} satisfies Record<string, { title?: Record<Locale, string>; body: Record<Locale, string[]>; works: string[] }>;
