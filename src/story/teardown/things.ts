import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";
import type { people } from "../people";

/* --------------------------------------------------------------------------
   One thing from the desk for each part of the story. A row of the parts list
   names a piece of the model (as it is called in the GLB) and what it was.
   -------------------------------------------------------------------------- */

export const MODELS = ["pen", "multimeter", "laptop", "board", "keypad", "certificate", "ball", "phone", "counter"] as const;
export type Model = (typeof MODELS)[number];
type I18n = Record<Locale, string>;
export type Row = { part: string; name: I18n; was: I18n };
export type Thing = {
  chapter: ChapterId;
  half?: keyof typeof people;
  /** Several models: the whole desk. */
  models: readonly Model[];
  name: I18n;
  /** Comes in pieces, and is put together instead. */
  reverse?: true;
  rows: Row[];
};

export const THINGS: Thing[] = [
  {
    chapter: "open",
    models: ["pen"],
    name: { en: "A pen", ar: "قلم" },
    rows: [
      { part: "refill", name: { en: "Refill", ar: "الحشوة" }, was: { en: "Drag up: the pen comes apart", ar: "اسحب إلى الأعلى فيتفكّك القلم" } },
      { part: "barrel", name: { en: "Barrel", ar: "الجسم" }, was: { en: "Drag sideways: it turns", ar: "اسحب جانبًا فيدور" } },
      { part: "button", name: { en: "Button", ar: "الزر" }, was: { en: "Click any part: it jumps", ar: "اضغط أي قطعة فتقفز" } },
    ],
  },
  {
    chapter: "student",
    models: ["multimeter"],
    name: { en: "A multimeter", ar: "جهاز قياس" },
    rows: [
      { part: "dial", name: { en: "Dial", ar: "القرص" }, was: { en: "Electrical engineering, my first subject", ar: "الهندسة الكهربائية، تخصصي الأول" } },
      { part: "battery", name: { en: "Battery", ar: "البطارية" }, was: { en: "The student committee, where I volunteered", ar: "اللجنة الطلابية التي تطوّعت فيها" } },
      { part: "board", name: { en: "Circuit", ar: "الدارة" }, was: { en: "The app that came out of it", ar: "التطبيق الذي خرج منها" } },
    ],
  },
  {
    chapter: "tangle",
    models: ["laptop"],
    name: { en: "The lecture laptop", ar: "حاسوب المحاضرات" },
    rows: [
      { part: "screen", name: { en: "Screen", ar: "الشاشة" }, was: { en: "All that was left of the lecture hall", ar: "كل ما بقي من قاعة المحاضرات" } },
      { part: "fan", name: { en: "Fan", ar: "المروحة" }, was: { en: "Harder exams, and more cheating", ar: "امتحانات أصعب، وغش أكثر" } },
      { part: "stuck", name: { en: "Fourth screw", ar: "البرغي الرابع" }, was: { en: "It would not turn. I stopped here", ar: "لم يدُر. هنا توقّفت" } },
    ],
  },
  {
    chapter: "first",
    models: ["board"],
    reverse: true,
    name: { en: "A first circuit", ar: "دارة أولى" },
    rows: [
      { part: "crystal", name: { en: "Crystal", ar: "البلورة" }, was: { en: "A clock", ar: "ساعة" } },
      { part: "chip", name: { en: "Chip", ar: "المعالج" }, was: { en: "A calculator", ar: "آلة حاسبة" } },
      { part: "cap1", name: { en: "Capacitor", ar: "المكثّف" }, was: { en: "A weather page", ar: "صفحة للطقس" } },
      { part: "led", name: { en: "Lamp", ar: "المصباح" }, was: { en: "Put it all together and it lights", ar: "ركّب القطع كلها فيضيء" } },
    ],
  },
  {
    chapter: "work",
    models: ["keypad"],
    name: { en: "Ten keys and a knob", ar: "عشرة أزرار وقرص دوّار" },
    rows: [
      { part: "key*", name: { en: "Ten keys", ar: "عشرة أزرار" }, was: { en: "Ten projects at Orange, in seven months", ar: "عشرة مشاريع في أورنج، في سبعة أشهر" } },
      { part: "plate", name: { en: "Plate", ar: "الصفيحة" }, was: { en: "The peers and mentors who held it together", ar: "الزملاء والمشرفون الذين حملوا العمل معي" } },
      { part: "knob", name: { en: "Knob", ar: "القرص الدوّار" }, was: { en: "Repzo: one large dashboard", ar: "Repzo: لوحة تحكم كبيرة واحدة" } },
    ],
  },
  {
    chapter: "return",
    models: ["certificate"],
    name: { en: "A frame", ar: "إطار" },
    rows: [
      { part: "glass", name: { en: "Glass", ar: "الزجاج" }, was: { en: "Grade: Excellent", ar: "التقدير: امتياز" } },
      { part: "paper", name: { en: "Paper", ar: "الورقة" }, was: { en: "BSc in computer science", ar: "بكالوريوس علم الحاسوب" } },
      { part: "back", name: { en: "Back", ar: "اللوح الخلفي" }, was: { en: "The studies I had put on hold", ar: "الدراسة التي كنت أجّلتها" } },
    ],
  },
  {
    chapter: "people",
    half: "malabji",
    models: ["ball"],
    name: { en: "A football", ar: "كرة قدم" },
    rows: [
      { part: "hex*", name: { en: "White panels", ar: "القطع البيضاء" }, was: { en: "The app: pitches and players", ar: "التطبيق: ملاعب ولاعبون" } },
      { part: "pent*", name: { en: "Black panels", ar: "القطع السوداء" }, was: { en: "The design", ar: "التصميم" } },
      { part: "bladder", name: { en: "Bladder", ar: "الكيس الداخلي" }, was: { en: "The server: nobody sees it, and it holds the shape", ar: "الخادم: لا يراه أحد، وهو ما يحفظ الشكل" } },
    ],
  },
  {
    chapter: "people",
    half: "tools",
    models: ["phone"],
    name: { en: "A phone", ar: "هاتف" },
    rows: [
      { part: "display", name: { en: "Screen", ar: "الشاشة" }, was: { en: "Aoun: summaries and past exams", ar: "عون: ملخصات وامتحانات سابقة" } },
      { part: "speaker", name: { en: "Speaker", ar: "السماعة" }, was: { en: "Wens: 39 games for a couple, on one phone", ar: "ونس: 39 لعبة لزوجين على هاتف واحد" } },
      { part: "board", name: { en: "Circuit", ar: "الدارة" }, was: { en: "PennyWise: 248 merged pull requests", ar: "PennyWise:\u200f 248 طلب دمج مقبولًا" } },
    ],
  },
  {
    chapter: "self",
    models: ["counter"],
    name: { en: "A tasbih counter", ar: "عدّاد تسبيح" },
    rows: [
      { part: "button", name: { en: "Button", ar: "الزر" }, was: { en: "Azkari: a reminder while I work", ar: "أذكاري: تذكير وأنا أعمل" } },
      { part: "lcd", name: { en: "Display", ar: "الشاشة" }, was: { en: "Ay wa Bayan: reading and revision", ar: "آي وبيان: قراءة ومراجعة" } },
      { part: "board", name: { en: "Circuit", ar: "الدارة" }, was: { en: "Naqi and Sitr: all of it on your own device", ar: "نقيّ وسِتر: كل شيء على جهازك" } },
    ],
  },
  {
    chapter: "today",
    models: MODELS,
    name: { en: "The whole desk", ar: "المكتب كله" },
    rows: [
      { part: "keypad", name: { en: "Keys", ar: "الأزرار" }, was: { en: "GoldenTik: stores with many vendors", ar: "GoldenTik: متاجر فيها بائعون كثيرون" } },
      { part: "ball", name: { en: "Ball", ar: "الكرة" }, was: { en: "Still football", ar: "كرة القدم، كما كانت" } },
      { part: "pen", name: { en: "Pen", ar: "القلم" }, was: { en: "Still learning", ar: "وما زلت أتعلّم" } },
    ],
  },
  {
    chapter: "contact",
    models: ["pen"],
    reverse: true,
    name: { en: "The same pen", ar: "القلم نفسه" },
    rows: [],
  },
];

export const words: Record<Locale, Record<string, string>> = {
  en: {
    parts: "Parts",
    apart: "Pull apart",
    stage: "The object. Up and down arrows pull it apart and put it back; left and right arrows turn it.",
    things: "Things on the desk",
    next: "Next",
    prev: "Previous",
    again: "From the beginning",
    lit: "It works.",
    built: "In one piece.",
  },
  ar: {
    parts: "القطع",
    apart: "فكّك",
    stage: "القطعة. السهمان الأعلى والأسفل يفكّكانها ويركّبانها، والأيمن والأيسر يديرانها.",
    things: "ما على المكتب",
    next: "التالي",
    prev: "السابق",
    again: "من البداية",
    lit: "اشتغلت.",
    built: "قطعة واحدة.",
  },
};
