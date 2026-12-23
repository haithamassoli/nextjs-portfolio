import type { Locale } from "@/libs/i18n";

/** Every word the journey adds. Project and career text lives in `content/`. */
const en = {
  "meta.title": "Haitham Assoli: one day over Jordan",
  "meta.desc":
    "Fly over Jordan from Fajr to nightfall and meet the web and mobile apps of Haitham Assoli, a full-stack engineer in Amman.",

  "hud.day": "The day so far. Choose a place to fly there",
  "hud.lang": "العربية",
  "hud.langAria": "اقرأ هذه الصفحة بالعربية",
  "hud.sound": "Sound",
  "hud.soundOn": "Turn the sound on. Wind, water and footsteps, no music",
  "hud.soundOff": "Turn the sound off",
  "hud.contact": "Contact",
  "hud.skip": "Skip to all projects",

  "place.amman": "Amman",
  "place.stairs": "The stairs",
  "place.pitch": "The pitch",
  "place.riwaq": "The riwaq",
  "place.siq": "The Siq",
  "place.sea": "The Dead Sea",
  "place.rum": "Wadi Rum",
  "place.city": "Amman by night",
  "time.fajr": "Fajr",
  "time.duha": "Morning",
  "time.dhuhr": "Dhuhr",
  "time.noon": "Early afternoon",
  "time.asr": "Asr",
  "time.maghrib": "Maghrib",
  "time.dusk": "Dusk",
  "time.isha": "Isha",
  "time.am": "am",
  "time.pm": "pm",

  "hero.lede":
    "I build web and mobile apps, from the first sketch to the App Store, Google Play and the web. Then I keep them running.",
  "hero.how":
    "Scroll to fly over Jordan for one day, from Fajr to nightfall. My work is waiting at every stop.",
  "hero.work": "See every project",
  "hero.hire": "Start a project",
  "hero.sound": "Turn the sound on",
  "hero.soundNote": "Wind, water and footsteps. No music.",

  "name.title": "Haitham means a young eagle",
  "name.body":
    "The old Arabic dictionaries give the name two meanings: a young eagle, and a red sand dune. Today you borrow the eagle's eyes. The red dunes come after sunset.",
  "name.place": "This is Amman, where I live and work.",

  "stairs.title": "Eight years of work, one landing at a time",
  "stairs.lede":
    "Amman is built on hills, so everyone here climbs. I started as an engineering student making tools for other students. Each landing is a year when something changed.",
  "stairs.more": "More about this role",

  "pitch.title": "My starting eleven",
  "pitch.lede": "I love football, so here are eleven mobile apps in a 4-3-3.",
  "pitch.gk": "In goal",
  "pitch.df": "At the back",
  "pitch.mf": "In midfield",
  "pitch.fw": "Up front",
  "pitch.captain": "Captain",
  "captain.title": "Malabji wears the armband",
  "captain.body":
    "I founded it. It books football pitches and finds players on iOS and Android, and I look after the product, the design, the app, the backend and the support.",

  "riwaq.title": "Tools for worship and learning",
  "riwaq.lede":
    "A riwaq is the shaded arcade around a courtyard, a place to sit, read and learn. These projects belong in one.",

  "siq.title": "What happens on your phone stays on your phone",
  "siq.lede":
    "The Siq is the narrow gorge that keeps Petra out of sight. Most of my AI work is built the same way: it runs on the device, and your files never leave it.",
  "siq.layersTitle": "Four layers go in, one voice comes out",
  "siq.layers":
    "A song is made of four layers: the voice, the drums, the bass and everything else. Naqi pulls them apart on the phone itself, keeps the voice and lets the music go. Scroll and watch it happen.",
  "siq.voice": "Voice",
  "siq.drums": "Drums",
  "siq.bass": "Bass",
  "siq.other": "Everything else",
  "siq.listTitle": "AI and media tools",

  "sea.title": "Everything floats here",
  "sea.lede":
    "The Dead Sea is so salty that nothing sinks in it. These are websites and web apps I built, afloat before sunset.",

  "rum.title": "The other meaning of my name",
  "rum.lede": "Haitham is also a red sand dune. Wadi Rum has plenty of them.",
  "rum.study": "What I studied",
  "rum.courses": "Courses I finished",
  "rum.enjoy": "What I enjoy away from the keyboard",
  "sky.title": "The tools I use, drawn as constellations",
  "sky.lede": "Point at a group to find it in the sky.",
  "sky.languages": "Languages",
  "sky.frontend": "Web",
  "sky.mobile": "Mobile",
  "sky.backend": "Backend",
  "sky.data": "Data",
  "sky.ai": "On-device AI",
  "sky.infra": "Shipping",
  "sky.craft": "Craft",
  "year.title": "One star for every day of the past year",
  "year.body":
    "The brighter the star, the more I committed to GitHub that day. {count} contributions across {active} days.",
  "year.bodyStale": "The brighter the star, the more I committed to GitHub that day. {active} days had at least one contribution.",
  "year.hours": "{hours} hours of code since I started counting with WakaTime",

  "city.title": "{count} projects, one city",
  "city.lede": "Every project has a house down there. Point at a name and its roof lights up.",
  "city.filter": "Show",
  "city.found": "{count} projects",

  "end.title": "Have a project in mind?",
  "end.lede": "Tell me what you want to build and when you need it. I reply within two business days.",
  "end.budget": "Budget, if you have one",
  "end.note": "This opens your email app with the message written. You press send.",
  "end.name": "The lights below spell my name in Arabic.",
  "end.classic": "Classic version of this site",
  "end.again": "Fly back to dawn",
  "end.rights": "All rights reserved",

  "open": "Read more",
  "openAria": "Read more about {title}",
  "sheet.close": "Close",
  "sheet.shots": "Screenshots of {title}",
  "detail.back": "Back to all projects",
} as const;

export type CopyKey = keyof typeof en;

const ar: Record<CopyKey, string> = {
  "meta.title": "هيثم العسولي: يوم فوق الأردن",
  "meta.desc":
    "حلّق فوق الأردن من الفجر حتى الليل، وتعرّف إلى تطبيقات الويب والجوال التي يبنيها هيثم العسولي، مطوّر متكامل من عمّان.",

  "hud.day": "مسار اليوم. اختر مكانًا لتنتقل إليه",
  "hud.lang": "English",
  "hud.langAria": "Read this page in English",
  "hud.sound": "الصوت",
  "hud.soundOn": "شغّل الصوت: ريح وماء وخطوات، بلا موسيقى",
  "hud.soundOff": "أوقف الصوت",
  "hud.contact": "تواصل معي",
  "hud.skip": "انتقل إلى كل المشاريع",

  "place.amman": "عمّان",
  "place.stairs": "الدرج",
  "place.pitch": "الملعب",
  "place.riwaq": "الرواق",
  "place.siq": "السيق",
  "place.sea": "البحر الميت",
  "place.rum": "وادي رم",
  "place.city": "عمّان ليلًا",
  "time.fajr": "الفجر",
  "time.duha": "الضحى",
  "time.dhuhr": "الظهر",
  "time.noon": "بعد الظهر",
  "time.asr": "العصر",
  "time.maghrib": "المغرب",
  "time.dusk": "الشفق",
  "time.isha": "العشاء",
  "time.am": "ص",
  "time.pm": "م",

  "hero.lede":
    "أبني تطبيقات الويب والجوال، من أول رسم على الورق حتى App Store وGoogle Play والويب، ثم أحافظ على استقرارها.",
  "hero.how":
    "مرّر لتحلّق فوق الأردن يومًا كاملًا، من الفجر حتى الليل. أعمالي تنتظرك في كل محطة.",
  "hero.work": "شاهد كل المشاريع",
  "hero.hire": "ابدأ مشروعًا",
  "hero.sound": "شغّل الصوت",
  "hero.soundNote": "ريح وماء وخطوات. بلا موسيقى.",

  "name.title": "هيثم: فرخ العُقاب",
  "name.body":
    "لاسمي في معاجم العربية معنيان: فرخ العُقاب، والكثيب الأحمر. اليوم ترى الأردن بعين العُقاب، أما الكثبان الحمراء فموعدها بعد الغروب.",
  "name.place": "هذه عمّان، حيث أعيش وأعمل.",

  "stairs.title": "ثماني سنوات من العمل، درجةً درجة",
  "stairs.lede":
    "عمّان مبنية على جبال، فالكل هنا يصعد. بدأتُ طالب هندسة يبني أدوات لزملائه، وكل محطة على هذا الدرج سنةٌ تغيّر فيها شيء.",
  "stairs.more": "المزيد عن هذا الدور",

  "pitch.title": "تشكيلتي الأساسية",
  "pitch.lede": "أحب كرة القدم، فرتّبتُ أحد عشر تطبيق جوال بخطة 4-3-3.",
  "pitch.gk": "حراسة المرمى",
  "pitch.df": "الدفاع",
  "pitch.mf": "الوسط",
  "pitch.fw": "الهجوم",
  "pitch.captain": "القائد",
  "captain.title": "شارة القيادة لملعبجي",
  "captain.body":
    "أسّستُه لحجز ملاعب كرة القدم والعثور على لاعبين، على iOS وأندرويد، وأتولّى فيه المنتج والتصميم والتطبيق والخادم والدعم.",

  "riwaq.title": "أدوات للعبادة وطلب العلم",
  "riwaq.lede":
    "الرواق ممرّ مظلّل حول الصحن، مكان للجلوس والقراءة والتعلّم. وهذه المشاريع مكانها هنا.",

  "siq.title": "ما يجري على هاتفك يبقى على هاتفك",
  "siq.lede":
    "السيق هو الشقّ الضيّق الذي يُخفي البتراء عن الأنظار. ومعظم أعمالي في الذكاء الاصطناعي مبنية بالطريقة نفسها: تعمل على الجهاز، ولا تغادره ملفاتك.",
  "siq.layersTitle": "تدخل أربع طبقات، ويبقى الصوت البشري",
  "siq.layers":
    "تتكوّن الأغنية من أربع طبقات: الصوت البشري والإيقاع والباص وبقية الآلات. يفصلها «نقيّ» على الهاتف نفسه، فيُبقي الصوت البشري ويترك الموسيقى تتلاشى. مرّر وشاهد ذلك.",
  "siq.voice": "الصوت البشري",
  "siq.drums": "الإيقاع",
  "siq.bass": "الباص",
  "siq.other": "بقية الآلات",
  "siq.listTitle": "أدوات الذكاء الاصطناعي والوسائط",

  "sea.title": "كل شيء هنا يطفو",
  "sea.lede":
    "البحر الميت من شدّة ملوحته لا يغرق فيه شيء. وهذه مواقع وتطبيقات ويب بنيتُها، تطفو قبل الغروب.",

  "rum.title": "المعنى الآخر لاسمي",
  "rum.lede": "الهيثم أيضًا هو الكثيب الأحمر، وفي وادي رم منه الكثير.",
  "rum.study": "ماذا درست",
  "rum.courses": "دورات أتممتها",
  "rum.enjoy": "ما أستمتع به بعيدًا عن لوحة المفاتيح",
  "sky.title": "الأدوات التي أستخدمها، مرسومةً كالأبراج",
  "sky.lede": "أشر إلى مجموعة لتجدها في السماء.",
  "sky.languages": "اللغات",
  "sky.frontend": "الويب",
  "sky.mobile": "الجوال",
  "sky.backend": "الخادم",
  "sky.data": "البيانات",
  "sky.ai": "الذكاء على الجهاز",
  "sky.infra": "النشر",
  "sky.craft": "الإتقان",
  "year.title": "نجمة لكل يوم من السنة الماضية",
  "year.body":
    "كلما زاد سطوع النجمة، زاد ما أضفته إلى GitHub في ذلك اليوم. {count} مساهمة في {active} يومًا.",
  "year.bodyStale":
    "كلما زاد سطوع النجمة، زاد ما أضفته إلى GitHub في ذلك اليوم. في {active} يومًا مساهمة واحدة على الأقل.",
  "year.hours": "{hours} ساعة برمجة منذ بدأتُ العدّ مع WakaTime",

  "city.title": "{count} مشروعًا في مدينة واحدة",
  "city.lede": "لكل مشروع بيت هناك في الأسفل. أشر إلى اسم فيضيء سطحه.",
  "city.filter": "اعرض",
  "city.found": "المشاريع: {count}",

  "end.title": "عندك فكرة مشروع؟",
  "end.lede": "أخبرني بما تريد بناءه ومتى تحتاجه، وسأرد خلال يومي عمل.",
  "end.budget": "الميزانية إن وُجدت",
  "end.note": "سيُفتح تطبيق البريد والرسالة مكتوبة، وأنت من يضغط إرسال.",
  "end.name": "أضواء المدينة في الأسفل تكتب اسمي.",
  "end.classic": "النسخة السابقة من الموقع",
  "end.again": "عُد إلى الفجر",
  "end.rights": "جميع الحقوق محفوظة",

  "open": "اقرأ المزيد",
  "openAria": "اقرأ المزيد عن {title}",
  "sheet.close": "إغلاق",
  "sheet.shots": "لقطات من {title}",
  "detail.back": "العودة إلى كل المشاريع",
};

const copy = { en, ar };

/** `c("city.title", { count: 61 })` */
export const useCopy =
  (lang: Locale) =>
  (key: CopyKey, vars: Record<string, string | number> = {}) =>
    Object.entries(vars).reduce<string>(
      (s, [k, v]) => s.replaceAll(`{${k}}`, String(v)),
      copy[lang][key],
    );
