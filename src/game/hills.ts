import type { I18n } from "@/content";
import type { HillId, Kind, Panel, Progress } from "./types";

/**
 * The seven hills of old Amman, each given one part of the work. The names are
 * the real ones. Al-Natheef means "the clean one", so it holds the filters;
 * Al-Ashrafieh has the Abu Darwish mosque, so it holds the Quran and dhikr apps.
 */
export type HillInfo = {
  id: HillId;
  name: I18n;
  theme: I18n;
  quest: I18n;
  /** What the quest counts, and how many of them it asks for. */
  kind: Kind;
  target: number;
  done: I18n;
  color: string;
  /** In street order: the first six stand on the lower street. */
  shops: string[];
};

export const HILLS: HillInfo[] = [
  {
    id: "hussein",
    name: { en: "Jabal Al-Hussein", ar: "جبل الحسين" },
    theme: { en: "Schools and students", ar: "المدارس والطلاب" },
    quest: { en: "Collect the certificates", ar: "اجمع الشهادات" },
    kind: "cert",
    target: 8,
    done: {
      en: "All eight certificates found.",
      ar: "وجدتَ الشهادات الثماني كلها.",
    },
    color: "#2f7f86",
    shops: [
      "aoun",
      "eecommittee",
      "almadrsa",
      "devcards",
      "hadanati",
      "al-manal",
      "ai-school",
    ],
  },
  {
    id: "weibdeh",
    name: { en: "Jabal Al-Weibdeh", ar: "جبل اللويبدة" },
    theme: { en: "Websites and storefronts", ar: "المواقع والمتاجر" },
    quest: { en: "Climb the painted stairs", ar: "اصعد الدرج الملوّن" },
    kind: "step",
    target: 53,
    done: {
      en: "You climbed a whole year of GitHub activity.",
      ar: "صعدتَ سنة كاملة من نشاطي على GitHub.",
    },
    color: "#c2603a",
    shops: [
      "pastehtml",
      "alharameen",
      "ghurza",
      "hijabk",
      "hafiz-platform",
      "assoli-site",
      "cv-assoli-site",
      "portfolio",
    ],
  },
  {
    id: "qalaa",
    name: { en: "The Citadel", ar: "جبل القلعة" },
    theme: { en: "Cities and public services", ar: "المدن والخدمات العامة" },
    quest: { en: "Read the temple columns", ar: "اقرأ أعمدة المعبد" },
    kind: "job",
    target: 7,
    done: {
      en: "Seven columns, seven jobs. You've read my whole career.",
      ar: "سبعة أعمدة لسبع وظائف. قرأتَ مسيرتي كلها.",
    },
    color: "#b98a2f",
    shops: [
      "rooh-al-jouf",
      "discover-ajloun",
      "marafiq-plus",
      "tawsilah-abshir",
      "sawt",
      "kheir",
      "hirfati",
      "service",
    ],
  },
  {
    id: "taj",
    name: { en: "Jabal Al-Taj", ar: "جبل التاج" },
    theme: { en: "Tools for developers and readers", ar: "أدوات للمطوّرين والقرّاء" },
    quest: { en: "Boot the simulators", ar: "شغّل المحاكيات" },
    kind: "phone",
    target: 3,
    done: {
      en: "Three simulators, one boot at a time. That's SimPilot.",
      ar: "ثلاثة محاكيات، واحد تلو الآخر. هكذا يعمل SimPilot.",
    },
    color: "#5a5fb0",
    shops: [
      "t3-code",
      "simpilot",
      "tafrigh",
      "cohere-transcribe",
      "telestream",
      "feedgram",
      "horizon",
      "recruiter-connector",
    ],
  },
  {
    id: "amman",
    name: { en: "Jabal Amman", ar: "جبل عمّان" },
    theme: { en: "Play and people", ar: "اللعب والناس" },
    quest: { en: "Score three goals", ar: "سجّل ثلاثة أهداف" },
    kind: "goal",
    target: 3,
    done: {
      en: "The pitch is yours. I built Malabji to book ones like it.",
      ar: "الملعب لك. بنيتُ «ملعبجي» لحجز ملاعب مثله.",
    },
    color: "#2f8f57",
    shops: [
      "malabji",
      "khatwa",
      "gift",
      "wens",
      "maan",
      "irtajil",
      "wedding-invitation",
      "fazuwjuh",
    ],
  },
  {
    id: "natheef",
    name: { en: "Jabal Al-Natheef", ar: "جبل النظيف" },
    theme: { en: "Private AI on your device", ar: "ذكاء اصطناعي على جهازك" },
    quest: { en: "Catch the stray music", ar: "التقط الموسيقى الشاردة" },
    kind: "note",
    target: 12,
    done: {
      en: "Quiet again. Naqi does this to video, on the phone.",
      ar: "عاد الهدوء. هذا ما يفعله «نقيّ» بالفيديو على الهاتف.",
    },
    color: "#3f9a93",
    shops: [
      "naqi",
      "sitr",
      "ghadd",
      "halal-ai-models",
      "halal-camera",
      "nomusic",
      "mubah",
      "sada",
    ],
  },
  {
    id: "ashrafieh",
    name: { en: "Jabal Al-Ashrafieh", ar: "جبل الأشرفية" },
    theme: { en: "Quran and remembrance", ar: "القرآن والذكر" },
    quest: { en: "Light the lanterns", ar: "أضئ الفوانيس" },
    kind: "lantern",
    target: 5,
    done: {
      en: "The courtyard is lit.",
      ar: "أضاءت الساحة.",
    },
    color: "#8a4f7d",
    shops: [
      "quran",
      "azkari",
      "kashaf-alkulify",
      "majalis",
      "riwaq",
      "rihla",
      "hay-al-salam",
      "islamic-game",
      "mi-band-dhikr",
      "telegram-archive",
    ],
  },
];

export const HILL_IDS = HILLS.map((h) => h.id);

export const hillById = Object.fromEntries(HILLS.map((h) => [h.id, h])) as Record<
  HillId,
  HillInfo
>;

export const DOWNTOWN: { name: I18n; theme: I18n } = {
  name: { en: "Downtown", ar: "وسط البلد" },
  theme: { en: "Start here", ar: "ابدأ من هنا" },
};

/** The stalls in the downtown market. Order matches `skills` in the data. */
export const SKILL_NAMES: Record<string, I18n> = {
  languages: { en: "Languages", ar: "لغات البرمجة" },
  frontend: { en: "Web interfaces", ar: "واجهات الويب" },
  mobile: { en: "Mobile apps", ar: "تطبيقات الجوال" },
  backend: { en: "Servers and APIs", ar: "الخوادم وواجهات API" },
  data: { en: "Databases and search", ar: "قواعد البيانات والبحث" },
  ai: { en: "On-device AI", ar: "ذكاء اصطناعي على الجهاز" },
  infra: { en: "Shipping and hosting", ar: "النشر والاستضافة" },
  craft: { en: "Design and quality", ar: "التصميم والجودة" },
};

/** One cat per interest in the profile, in the profile's order. */
export const HOBBY_LINES: Record<string, I18n> = {
  Football: {
    en: "Football. I founded Malabji, an app for booking pitches.",
    ar: "كرة القدم. أسّستُ «ملعبجي» لحجز الملاعب.",
  },
  Worship: {
    en: "Worship. Azkari shows one remembrance every so often.",
    ar: "العبادة. «أذكاري» يعرض ذِكرًا بين الحين والآخر.",
  },
  Walking: {
    en: "Walking. Khatwa trades a few steps for a better ride.",
    ar: "المشي. «خطوة» يستبدل بضع خطوات برحلة أفضل.",
  },
  Learning: {
    en: "Learning. AI School exists only for that.",
    ar: "التعلّم. «نظام المدرسة الذكية» موجود لهذا السبب وحده.",
  },
  Swimming: {
    en: "Swimming. No app for that one yet.",
    ar: "السباحة. لم أبنِ لها تطبيقًا بعد.",
  },
  Reading: {
    en: "Reading. Kashaf lets you search lessons like a book.",
    ar: "القراءة. «كشّاف» يجعل الدروس قابلة للبحث كالكتاب.",
  },
};

export const panelKey = (p: Panel) =>
  p.kind === "shop"
    ? `shop:${p.slug}`
    : "index" in p
      ? `${p.kind}:${p.index}`
      : p.kind;

export const isDone = (hill: HillInfo, progress: Progress) =>
  progress.counts[hill.kind] >= hill.target;

export const hillsDone = (progress: Progress) =>
  HILLS.filter((hill) => isDone(hill, progress)).length;
