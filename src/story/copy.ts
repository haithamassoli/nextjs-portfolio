import type { Locale } from "@/libs/i18n";

/** Interface words every story shares. Each story keeps its own beside it. */
const en = {
  "hub.title": "One life, told six ways",
  "hub.lede":
    "The same story and the same projects each time. Only the way of telling changes. Pick the one you like.",
  "hub.back": "All six stories",
  "hub.nav": "Site",
  "hub.langAria": "اقرأ هذه الصفحة بالعربية",
  "wire.name": "One wire",
  "wire.desc": "A single copper wire that looks tangled until you stand in the right place.",
  "book.name": "The pop-up book",
  "book.desc": "Paper scenes that stand up when the page opens, with copper circuits you can close.",
  "shadow.name": "Shadow play",
  "shadow.desc": "An old Arab theatre of leather figures. You hold the lamp.",
  "notebook.name": "The notebook",
  "notebook.desc": "An engineer's lecture notes, from integrals to the first line of code.",
  "teardown.name": "Teardown",
  "teardown.desc": "The things on my desk over the years. Pull each one apart.",
  "box.name": "The question box",
  "box.desc": "Draw a slip, unfold it, read my answer.",

  "dock.label": "Tools",
  "dock.projects": "Projects",
  "dock.minute": "I have one minute",
  "dock.sound": "Sound effects",
  "dock.soundHint": "Effects only, no music",
  "dock.lang": "العربية",
  "dock.langAria": "اقرأ هذه القصة بالعربية",

  "index.title": "All projects",
  "index.search": "Search by name, idea or technology",
  "index.count": "{n} projects",
  "index.none": "Nothing matches. Try another word.",
  "cat.all": "All",
  "cat.web": "Web",
  "cat.mobile": "Mobile",
  "cat.ai": "AI",
  "cat.client": "Client work",
  "cat.desktop": "Desktop",
  "cat.extension": "Extensions",

  "work.role": "My role",
  "work.stack": "Built with",
  "work.outcomes": "What came of it",
  "work.study": "Read the full case study",
  "work.live": "Open it",
  "work.appStore": "App Store",
  "work.playGoogle": "Google Play",
  "work.vscode": "VS Code",
  "work.github": "Source code",
  "work.pulls": "My pull requests",
  "work.delisted": "No longer in the store",
  "work.wip": "In progress",

  "minute.title": "Haitham in one minute",
  "minute.lede":
    "Full-stack engineer in Amman. I build web and mobile apps end to end: the data, the server, the interface, the store release and the support after launch.",
  "minute.jobs": "Work",
  "minute.study": "Education",
  "minute.certs": "Courses",
  "minute.tools": "Tools",
  "minute.hours": "{n} hours of code recorded by WakaTime",

  "contact.email": "Email me",
  "contact.hire": "Start a project",
  "contact.cv": "CV",
  close: "Close",

  "tools.languages": "Languages",
  "tools.frontend": "Web",
  "tools.mobile": "Mobile",
  "tools.backend": "Backend",
  "tools.data": "Data",
  "tools.ai": "On-device AI",
  "tools.infra": "Shipping",
  "tools.craft": "Craft",
};

export type StoryKey = keyof typeof en;

const ar: Record<StoryKey, string> = {
  "hub.title": "حياة واحدة، تُحكى بست طرق",
  "hub.lede": "القصة نفسها والمشاريع نفسها في كل مرة، ولا يتغيّر إلا أسلوب الحكاية. اختر ما يعجبك.",
  "hub.back": "القصص الست",
  "hub.nav": "الموقع",
  "hub.langAria": "Read this page in English",
  "wire.name": "سلك واحد",
  "wire.desc": "سلك نحاسي واحد يبدو متشابكًا حتى تقف في المكان الصحيح.",
  "book.name": "الكتاب المجسّم",
  "book.desc": "مشاهد ورقية تقوم حين تُفتح الصفحة، ودوائر نحاسية تغلقها بيدك.",
  "shadow.name": "خيال الظل",
  "shadow.desc": "مسرح عربي قديم من شخوص الجلد، والمصباح في يدك.",
  "notebook.name": "الدفتر",
  "notebook.desc": "دفتر محاضرات مهندس، من التكامل إلى أول سطر برمجة.",
  "teardown.name": "التفكيك",
  "teardown.desc": "أشياء مرّت على مكتبي عبر السنين. فكّكها قطعة قطعة.",
  "box.name": "صندوق الأسئلة",
  "box.desc": "اسحب ورقة، وافتحها، واقرأ جوابي.",

  "dock.label": "أدوات",
  "dock.projects": "المشاريع",
  "dock.minute": "عندي دقيقة واحدة",
  "dock.sound": "المؤثرات الصوتية",
  "dock.soundHint": "مؤثرات فقط، بلا موسيقى",
  "dock.lang": "English",
  "dock.langAria": "Read this story in English",

  "index.title": "كل المشاريع",
  "index.search": "ابحث بالاسم أو الفكرة أو التقنية",
  "index.count": "عدد المشاريع: {n}",
  "index.none": "لا توجد نتيجة. جرّب كلمة أخرى.",
  "cat.all": "الكل",
  "cat.web": "ويب",
  "cat.mobile": "جوال",
  "cat.ai": "ذكاء اصطناعي",
  "cat.client": "أعمال لعملاء",
  "cat.desktop": "سطح المكتب",
  "cat.extension": "إضافات",

  "work.role": "دوري",
  "work.stack": "بُني باستخدام",
  "work.outcomes": "ما نتج عنه",
  "work.study": "اقرأ دراسة الحالة كاملة",
  "work.live": "افتح الموقع",
  "work.appStore": "App Store",
  "work.playGoogle": "Google Play",
  "work.vscode": "VS Code",
  "work.github": "الشيفرة المصدرية",
  "work.pulls": "طلبات الدمج التي قدّمتها",
  "work.delisted": "لم يعد في المتجر",
  "work.wip": "قيد العمل",

  "minute.title": "هيثم في دقيقة",
  "minute.lede":
    "مهندس برمجيات متكامل من عمّان. أبني تطبيقات الويب والجوال كاملة: البيانات، والخادم، والواجهة، والنشر في المتاجر، والدعم بعد الإطلاق.",
  "minute.jobs": "العمل",
  "minute.study": "الدراسة",
  "minute.certs": "الدورات",
  "minute.tools": "الأدوات",
  "minute.hours": "{n} ساعة برمجة سجّلها WakaTime",

  "contact.email": "راسلني",
  "contact.hire": "ابدأ مشروعًا",
  "contact.cv": "السيرة الذاتية",
  close: "إغلاق",

  "tools.languages": "اللغات",
  "tools.frontend": "الويب",
  "tools.mobile": "الجوال",
  "tools.backend": "الخادم",
  "tools.data": "البيانات",
  "tools.ai": "ذكاء اصطناعي على الجهاز",
  "tools.infra": "النشر والتشغيل",
  "tools.craft": "الحِرفة",
};

export const ui: Record<Locale, Record<StoryKey, string>> = { en, ar };

export const say =
  (lang: Locale) =>
  (key: StoryKey, vars: Record<string, string | number> = {}) =>
    Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), ui[lang][key]);
