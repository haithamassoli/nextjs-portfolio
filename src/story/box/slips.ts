import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";
import { people } from "../people";
import type { StoryData } from "../types";

/* --------------------------------------------------------------------------
   Sixteen questions, in the order his life answers them. The answers are the
   same words the other stories use; only what is asked is written here.
   -------------------------------------------------------------------------- */

type I18n = Record<Locale, string>;
type Source = {
  id: string;
  ask: I18n;
  /** Other words people use for it, in both languages. */
  hints: string;
  chapter?: ChapterId;
  half?: keyof typeof people;
  /** Only these paragraphs of the chapter. */
  only?: number;
  end?: "contact" | "projects";
};

const SOURCES: Source[] = [
  { id: "who", chapter: "open", ask: { en: "Who are you?", ar: "من أنت؟" }, hints: "مين انت name haitham assoli introduce yourself about where from jordan amman اسمك هيثم العسولي عرف نفسك من وين الاردن عمان" },
  { id: "first", chapter: "student", ask: { en: "What did you study first?", ar: "ماذا درست أولًا؟" }, hints: "electrical engineering electricity university 2018 committee major هندسة كهربائية كهرباء تخصص تخصصك لجنة جامعة" },
  { id: "stop", chapter: "tangle", ask: { en: "Why did you stop studying?", ar: "لماذا توقفت عن الدراسة؟" }, hints: "covid corona postpone pause hold uni university leave left quit drop out dropped exams cheating online 2020 كورونا اجلت تاجيل غش امتحانات وقفت تركت سبت الجامعة" },
  { id: "learn", chapter: "first", ask: { en: "How did you learn to program?", ar: "كيف تعلمت البرمجة؟" }, hints: "programming coding code start begin love self taught 2021 بديت بدات تبرمج شيفرة كود احببت" },
  { id: "job", chapter: "work", ask: { en: "What was your first job?", ar: "ما أول عمل لك؟" }, hints: "leave left quit تركت سبت orange repzo trainee intern experience company worked career وظيفة اورنج ريبزو تدريب خبرة شركة اشتغلت" },
  { id: "return", chapter: "return", ask: { en: "Why did you go back to university?", ar: "لماذا عدت إلى الجامعة؟" }, hints: "computer science degree graduate bachelor irbid grade excellent رجعت شهادة بكالوريوس علم الحاسوب اربد تخرجت معدل امتياز" },
  { id: "malabji", chapter: "people", half: "malabji", ask: { en: "What is Malabji?", ar: "ما هو ملعبجي؟" }, hints: "ملعبجي football pitch players booking startup founder company own ملاعب كرة قدم حجز لاعبين شركتك مؤسس" },
  { id: "used", chapter: "people", half: "tools", only: 0, ask: { en: "What else did you make?", ar: "وماذا صنعت أيضًا؟" }, hints: "people use aoun wens couples students games apps products عون ونس ازواج طلاب العاب تطبيقات" },
  { id: "open", chapter: "people", half: "tools", only: 1, ask: { en: "Do you write open source?", ar: "هل تساهم في المصدر المفتوح؟" }, hints: "pennywise github contribute contributor pull requests expense tracker مساهم طلبات دمج مصاريف بني وايز" },
  { id: "faith", chapter: "self", ask: { en: "Why do you build Islamic tools?", ar: "لماذا تبني أدوات إسلامية؟" }, hints: "faith religion quran dhikr azkar prayer muslim music filter naqi sitr دين قران اذكار ذكر مسلم موسيقى نقي ستر مصحف" },
  { id: "now", chapter: "today", only: 0, ask: { en: "What do you do now?", ar: "ماذا تعمل الآن؟" }, hints: "work working employer current today job goldentik bionl vendors stores research company حاليا اليوم وظيفتك تشتغل بتشتغل جولدن تك متاجر بائعون" },
  { id: "stack", ask: { en: "What do you build with?", ar: "بماذا تبني؟" }, hints: "tech stack technologies tools languages framework react next typescript node database skills تقنيات ادوات لغات مهارات اطار" },
  { id: "count", ask: { en: "How many projects have you made?", ar: "كم مشروعًا صنعت؟" }, hints: "portfolio works list all projects show اعمال مشروع مشاريع عدد كلها معرض", end: "projects" },
  { id: "hours", ask: { en: "How many hours have you coded?", ar: "كم ساعة برمجت حتى الآن؟" }, hints: "long hours wakatime years experience ساعات وقت سنوات خبرة" },
  { id: "rest", chapter: "today", only: 1, ask: { en: "And away from the keyboard?", ar: "وبعيدًا عن لوحة المفاتيح؟" }, hints: "outside play sport بتلعب كورة رياضة hobbies hobby free interests fun swim walk read football worship هوايات هواية فراغ اهتمامات سباحة مشي قراءة" },
  { id: "hire", chapter: "contact", ask: { en: "Can we work together?", ar: "هل نعمل معًا؟" }, hints: "talk reach phone number message email اتواصل اراسلك رقم هاتف نشتغل سوا تطبيق اعمل hire available freelance contact email price cost charge rate pay cv resume idea build app website make توظيف متاح تواصل بريد سعر تكلفة سيرة فكرة اسعار تبني تصمم موقع", end: "contact" },
];

export type Slip = {
  id: string;
  ask: string;
  body: string[];
  works: string[];
  list?: { label: string; items: string[] }[];
  end?: "contact" | "projects" | "send";
  hints: string;
  /** The question itself, in both languages. */
  asks: string;
};

export function slipsFor(data: StoryData, hoursLine: string): Slip[] {
  const { lang } = data;
  return SOURCES.map((s) => {
    const chapter = data.chapters.find((c) => c.id === s.chapter);
    const half = s.half && people[s.half];
    const all = half?.body[lang] ?? chapter?.body ?? [];
    const own: Record<string, string[]> = {
      stack: [words[lang].stack],
      count: [words[lang].count.replace("{n}", String(data.works.length))],
      hours: [hoursLine],
      who: [words[lang].name.replace("{x}", data.name), ...all],
      // The question has said it already.
      rest: [(all[1] ?? "").replace(/^[^:]+: *(.)/, (_, x: string) => x.toUpperCase())],
    };
    const works: string[] = half?.works ?? chapter?.works ?? [];
    return {
      id: s.id,
      ask: s.ask[lang],
      hints: `${s.hints} ${s.id === "stack" ? data.tools.flatMap((g) => g.items).join(" ") : ""}`,
      asks: `${s.ask.en} ${s.ask.ar}`,
      body: own[s.id] ?? (s.only === undefined ? all : [all[s.only]]),
      works: s.id === "used" ? works.filter((w) => w !== "pennywise") : s.id === "open" ? ["pennywise"] : s.id === "rest" ? [] : works,
      list: s.id === "stack" ? data.tools.map((g) => ({ label: g.label, items: g.items })) : undefined,
      end: s.end,
    };
  });
}

export const words: Record<Locale, Record<string, string>> = {
  en: {
    lede: "Ask me anything. The answers are in the box, one on each slip.",
    how: "Pull out a slip, or write your own question.",
    placeholder: "Why did you stop studying?",
    question: "Your question",
    ask: "Ask",
    first: "Draw the first slip",
    next: "Next slip",
    back: "Put it back",
    all: "All the questions",
    read: "{n} of {all} read",
    done: "You have read every slip.",
    seen: "read",
    box: "The question box",
    stack: "These are the tools I reach for most.",
    name: "My name is {x}.",
    count: "{n} projects, from tools for students to apps in the stores. They are all listed here.",
    projects: "See all the projects",
    none: "There is no slip for this one. Send me the question and I will answer it myself.",
    send: "Send me the question",
    what: "What is {x}?",
    subject: "A question for the box",
  },
  ar: {
    lede: "اسألني ما تشاء. الأجوبة في الصندوق، كل جواب في ورقة.",
    how: "اسحب ورقة، أو اكتب سؤالك.",
    placeholder: "لماذا توقفت عن الدراسة؟",
    question: "سؤالك",
    ask: "اسأل",
    first: "اسحب أول ورقة",
    next: "الورقة التالية",
    back: "أعدها إلى الصندوق",
    all: "كل الأسئلة",
    read: "قرأت {n} من {all}",
    done: "قرأت كل الأوراق.",
    seen: "مقروءة",
    box: "صندوق الأسئلة",
    stack: "هذه أكثر الأدوات التي أعمل بها.",
    name: "اسمي {x}.",
    count: "{n} مشروعًا، من أدوات للطلاب إلى تطبيقات في المتاجر. كلها هنا.",
    projects: "شاهد كل المشاريع",
    none: "ليس في الصندوق ورقة لهذا السؤال. أرسله إليّ وسأجيبك بنفسي.",
    send: "أرسل إليّ السؤال",
    what: "ما هو {x}؟",
    subject: "سؤال للصندوق",
  },
};
