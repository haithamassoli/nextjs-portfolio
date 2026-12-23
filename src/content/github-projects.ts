import type { Project } from "./types";

/** The part of a project the game needs; these have no written case study yet. */
export type RepoProject = Pick<
  Project,
  | "slug"
  | "title"
  | "tagline"
  | "summary"
  | "category"
  | "status"
  | "year"
  | "stack"
  | "cover"
  | "links"
>;

/**
 * Public repositories that are newer than `projects.ts`. Every line comes from
 * the repo's own README. They appear at /game only: the main site counts and
 * lists `projects`, which holds full case studies.
 */
export const githubProjects: RepoProject[] = [
  {
    slug: "quran",
    title: { en: "Ay wa Bayan", ar: "آي وبيان" },
    tagline: {
      en: "Read the Quran, explore tafsir and review what you've memorised.",
      ar: "اقرأ القرآن، وتدبّر آياته، وراجع حفظك.",
    },
    summary: {
      en: "A Quran app for Android, iOS and the web. It holds all 604 pages of the mushaf offline, puts tafsir beside the page and, in the phone apps, follows your recitation with a model that runs on the device.",
      ar: "تطبيق للقرآن الكريم على أندرويد وiOS والويب. يضم صفحات المصحف الـ604 دون اتصال، ويعرض التفسير مع الصفحة، ويتابع تسميعك في تطبيقي الهاتف بنموذج يعمل على جهازك.",
    },
    category: "mobile",
    status: "live",
    year: "2026",
    stack: [
      "Kotlin Multiplatform",
      "Compose Multiplatform",
      "Next.js",
      "On-device ASR",
    ],
    cover: "/projects/quran.webp",
    links: { github: "https://github.com/haithamassoli/quran" },
  },
  {
    slug: "sitr",
    title: { en: "Sitr", ar: "ستر" },
    tagline: {
      en: "Hides people on your Mac screen as they appear, in every app.",
      ar: "يستر الأشخاص على شاشة الماك لحظة ظهورهم، في كل تطبيق.",
    },
    summary: {
      en: "A macOS menu bar app that finds people on screen with Core ML and covers them with a blur, pixels or a solid block. It is sandboxed with no network entitlement, so nothing can leave the Mac.",
      ar: "تطبيق في شريط قوائم الماك يكتشف الأشخاص على الشاشة عبر Core ML ويغطيهم بالتمويه أو البكسلة أو لون مصمت. يعمل معزولًا وبلا صلاحية اتصال بالشبكة، فلا يخرج شيء من الجهاز.",
    },
    category: "ai",
    status: "live",
    year: "2026",
    stack: ["Swift", "ScreenCaptureKit", "Core ML", "Neural Engine"],
    cover: "/projects/sitr.webp",
    links: {
      live: "https://sitr-rho.vercel.app",
      github: "https://github.com/haithamassoli/Sitr",
    },
  },
  {
    slug: "halal-ai-models",
    title: { en: "Halal AI Models", ar: "نماذج الذكاء الحلال" },
    tagline: {
      en: "A comparison of open AI models for Muslim-friendly media.",
      ar: "مقارنة بين النماذج المفتوحة لوسائط تناسب المسلمين.",
    },
    summary: {
      en: "Models for removing music, blurring faces and bodies, and covering immodest scenes, sorted by the device you have: phone, browser, computer or GPU. The next developer can pick one in minutes.",
      ar: "نماذج لإزالة الموسيقى، وتمويه الوجوه والأجسام، وتغطية المشاهد غير المحتشمة، مرتبة حسب جهازك: هاتف أو متصفح أو حاسوب أو معالج رسومي. فيختار المطوّر التالي ما يناسبه في دقائق.",
    },
    category: "ai",
    status: "live",
    year: "2026",
    stack: ["Python", "ONNX", "Benchmarks", "Demucs", "YOLO"],
    cover: "/projects/halal-ai-models.webp",
    links: {
      live: "https://haithamassoli.github.io/halal-ai-models/",
      github: "https://github.com/haithamassoli/halal-ai-models",
    },
  },
  {
    slug: "simpilot",
    title: { en: "SimPilot", ar: "سيم بايلوت" },
    tagline: {
      en: "One shared pool of iOS simulators for all your coding agents.",
      ar: "مجموعة محاكيات iOS واحدة تتقاسمها وكلاء البرمجة.",
    },
    summary: {
      en: "AI agents tend to boot a simulator each and leave it running. SimPilot leases them from a fixed pool with a queue and heartbeats, and turns off the iOS services an app doesn't need. An idle simulator drops from about 2.1 GiB to 0.56 GiB.",
      ar: "يشغّل كل وكيل ذكاء اصطناعي محاكيًا لنفسه ثم يتركه يعمل. يعيرها SimPilot من مجموعة ثابتة عبر طابور ونبضات، ويطفئ خدمات iOS التي لا يحتاجها التطبيق، فتنخفض ذاكرة المحاكي الخامل من نحو 2.1 إلى 0.56 غيغابايت.",
    },
    category: "desktop",
    status: "live",
    year: "2026",
    stack: ["Node.js", "SQLite", "simctl", "SimSlim", "launchd"],
    cover: "",
    links: { github: "https://github.com/haithamassoli/SimPilot" },
  },
  {
    slug: "alharameen",
    title: { en: "Al-Harameen Watches", ar: "ساعات الحرمين" },
    tagline: {
      en: "A shop for adhan watches in Jordan, ordered over WhatsApp.",
      ar: "متجر ساعات الأذان في الأردن، والطلب عبر واتساب.",
    },
    summary: {
      en: "Shoppers browse the watches, fill a cart, choose a delivery area and send a ready-made order over WhatsApp. The page takes a watch apart, one feature at a time, as you scroll.",
      ar: "يتصفح الزبون الساعات ويملأ السلة ويختار منطقة التوصيل، ثم يرسل طلبًا جاهزًا عبر واتساب. وتعرض الصفحة مزايا الساعة واحدة تلو الأخرى أثناء التمرير.",
    },
    category: "web",
    status: "live",
    year: "2026",
    stack: ["Astro", "TypeScript", "PWA", "Vitest", "Playwright"],
    cover: "/projects/alharameen.webp",
    links: {
      live: "https://alharameen.assoli.site",
      github: "https://github.com/haithamassoli/alharameen-store",
    },
  },
  {
    slug: "riwaq",
    title: { en: "Riwaq", ar: "رِواق" },
    tagline: {
      en: "A playable story neighbourhood where children learn Islam.",
      ar: "حيّ حكايات يتعلّم فيه الأطفال الإسلام باللعب.",
    },
    summary: {
      en: "A browser game in Arabic for ages 6 to 12: a square to explore, a reed bridge to cross, a corner for memorising a hadith, and a notebook for parents. It has no music, on purpose.",
      ar: "لعبة متصفح بالعربية من 6 إلى 12 سنة: ساحة تستكشفها، وجسر قصب تعبره، وركن لحفظ حديث السلام، ودفتر للأهل. وهي بلا موسيقى عمدًا.",
    },
    category: "web",
    status: "wip",
    year: "2026",
    stack: ["TypeScript", "Phaser", "React", "Vite", "Convex"],
    cover: "/projects/riwaq.webp",
    links: {
      live: "https://haithamassoli.github.io/islam-game/",
      github: "https://github.com/haithamassoli/islam-game",
    },
  },
  {
    slug: "rihla",
    title: { en: "Rihlat Al-Islam", ar: "رحلة الإسلام" },
    tagline: {
      en: "Seven illustrated worlds that teach children their faith.",
      ar: "سبعة عوالم مصوّرة تعلّم الأطفال دينهم.",
    },
    summary: {
      en: "An Arabic site for ages 6 to 10 with 111 lessons, 227 questions and a library of adhkar. A family account saves each child's progress and lets a parent review it.",
      ar: "موقع عربي من 6 إلى 10 سنوات فيه 111 درسًا و227 سؤالًا ومكتبة أذكار. يحفظ حساب الأسرة تقدّم كل طفل ويتيح للوالد مراجعته.",
    },
    category: "web",
    status: "live",
    year: "2026",
    stack: ["Next.js", "TypeScript", "Convex", "Convex Auth"],
    cover: "/projects/rihla.webp",
    links: {
      live: "https://teaching-children-islam.vercel.app",
      github: "https://github.com/haithamassoli/Teaching-Children-Islam",
    },
  },
  {
    slug: "hay-al-salam",
    title: { en: "Hay Al-Salam", ar: "حيّ السلام" },
    tagline: {
      en: "An Arab neighbourhood in Roblox that teaches good manners.",
      ar: "حيّ عربي في روبلوكس يعلّم حسن الخلق.",
    },
    summary: {
      en: "An early Roblox prototype. One server script builds the whole neighbourhood when play starts, with three short quests about greeting people, honesty and visiting the sick.",
      ar: "نموذج روبلوكس أولي. يبني سكربت واحد الحي كاملًا عند بدء اللعب، وفيه ثلاث مهام قصيرة عن السلام والصدق وزيارة المريض.",
    },
    category: "web",
    status: "wip",
    year: "2026",
    stack: ["Luau", "Roblox Studio", "DataStoreService"],
    cover: "/projects/hay-al-salam.webp",
    links: { github: "https://github.com/haithamassoli/hay-al-salam" },
  },
  {
    slug: "islamic-game",
    title: { en: "Islamic Game", ar: "اللعبة الإسلامية" },
    tagline: {
      en: "A 3D adventure about honesty in trade. In planning.",
      ar: "مغامرة ثلاثية الأبعاد عن الأمانة في التجارة، قيد التخطيط.",
    },
    summary: {
      en: "A Unity game for ages 10 to 18. You live as a merchant in a town inspired by Madyan and learn honesty from what your decisions lead to. It is in the planning stage, with no code yet, and Islamic Game is only a working title.",
      ar: "لعبة Unity من 10 إلى 18 سنة. تعيش تاجرًا في بلدة مستوحاة من مدين، وتتعلم الأمانة من عواقب قراراتك. ما زالت في مرحلة التخطيط وبلا كود، واسمها الحالي مؤقت.",
    },
    category: "desktop",
    status: "wip",
    year: "2026",
    stack: ["Unity 6", "URP", "C#"],
    cover: "",
    links: { github: "https://github.com/haithamassoli/islamic-game" },
  },
  {
    slug: "mi-band-dhikr",
    title: { en: "Dhikr for Mi Band 10", ar: "ذكر لسوار شاومي 10" },
    tagline: {
      en: "Prayer times, dhikr and a tasbih counter on a fitness band.",
      ar: "مواقيت الصلاة والذكر والمسبحة على سوار رياضي.",
    },
    summary: {
      en: "The band works out prayer times and the Hijri date by itself, with no phone nearby. It also comes with a Lua watch face that puts the times on the home screen.",
      ar: "يحسب السوار مواقيت الصلاة والتاريخ الهجري بنفسه دون هاتف. ومعه واجهة ساعة بلغة Lua تعرض المواقيت على الشاشة الرئيسية.",
    },
    category: "mobile",
    status: "live",
    year: "2026",
    stack: ["Vela quick app", "JavaScript", "Lua", "Python"],
    cover: "",
    links: { github: "https://github.com/haithamassoli/mi-band-10-dhikr" },
  },
  {
    slug: "telegram-archive",
    title: { en: "Telegram Archive", ar: "أرشيف تيليجرام" },
    tagline: {
      en: "Archives lesson channels and transcribes every recording.",
      ar: "يؤرشف قنوات الدروس ويفرّغ كل تسجيل فيها.",
    },
    summary: {
      en: "The new pipeline for Kashaf. It copies Telegram channels to storage, resumes after any interruption without losing a message, and turns the audio into searchable transcripts.",
      ar: "خط المعالجة الجديد لمنصة «كشّاف». ينسخ قنوات تيليجرام إلى التخزين، ويستأنف بعد أي انقطاع دون فقد رسالة، ويحوّل الصوت إلى نصوص قابلة للبحث.",
    },
    category: "ai",
    status: "wip",
    year: "2026",
    stack: ["Python", "Convex", "Cloudflare R2", "ASR"],
    cover: "",
    links: { github: "https://github.com/haithamassoli/telegram-archive" },
  },
  {
    slug: "ai-school",
    title: { en: "AI School OS", ar: "نظام المدرسة الذكية" },
    tagline: {
      en: "A school system designed around AI, over-engineered to learn.",
      ar: "نظام مدرسي مبني حول الذكاء الاصطناعي، بهندسة مبالغ فيها للتعلّم.",
    },
    summary: {
      en: "A full written design for a school platform with five roles, each with its own AI assistant that respects permissions. A deliberate learning project: every document explains why a technology was chosen.",
      ar: "تصميم مكتوب كامل لمنصة مدرسية بخمسة أدوار، لكل دور مساعد ذكي يلتزم بصلاحياته. مشروع تعلّم مقصود: كل وثيقة تشرح سبب اختيار التقنية.",
    },
    category: "ai",
    status: "wip",
    year: "2026",
    stack: ["Architecture", "PostgreSQL RLS", "Turborepo", "PWA"],
    cover: "",
    links: { github: "https://github.com/haithamassoli/AI-School" },
  },
];
