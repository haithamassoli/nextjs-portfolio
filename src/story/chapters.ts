import type { I18n } from "@/content";

/* --------------------------------------------------------------------------
   The life all six stories tell. The facts come from Haitham and from
   `content/profile.ts`; a story may cut a line, but none adds to them.
   -------------------------------------------------------------------------- */

export const CHAPTER_IDS = [
  "open",
  "student",
  "tangle",
  "first",
  "work",
  "return",
  "people",
  "self",
  "today",
  "contact",
] as const;
export type ChapterId = (typeof CHAPTER_IDS)[number];

type Source = {
  when: I18n;
  title: I18n;
  body: { en: string[]; ar: string[] };
  works: string[];
};

export const chapters: Record<ChapterId, Source> = {
  open: {
    when: { en: "Amman, Jordan", ar: "عمّان، الأردن" },
    title: { en: "Haitham Assoli", ar: "هيثم العسولي" },
    body: {
      en: [
        "I build web and mobile apps, from the first idea to the stores, and I stay with them afterwards. This is how I got here.",
      ],
      ar: [
        "أبني تطبيقات الويب والجوال، من أول فكرة حتى النشر في المتاجر، وأبقى معها بعد ذلك. وهذه حكاية وصولي إلى هنا.",
      ],
    },
    works: [],
  },
  student: {
    when: { en: "2018", ar: "2018" },
    title: { en: "I started with electricity", ar: "بدأت بالكهرباء" },
    body: {
      en: [
        "I went to university to study electrical engineering, and volunteered with the department's student committee.",
        "Out of that came an app that keeps everything an engineering student needs in one place. I still maintain it.",
      ],
      ar: [
        "دخلت الجامعة لأدرس الهندسة الكهربائية، وتطوّعت مع لجنة القسم لأساعد زملائي.",
        "ومن هناك خرج تطبيق يجمع لطالب الهندسة كل ما يحتاجه في مكان واحد. وما زلت أصونه حتى اليوم.",
      ],
    },
    works: ["eecommittee"],
  },
  tangle: {
    when: { en: "2020", ar: "2020" },
    title: { en: "Then everything tangled", ar: "ثم تشابك كل شيء" },
    body: {
      en: [
        "COVID moved our lectures to a screen, and teachers were not used to teaching online. Maths problems were read out to us from a PDF.",
        "Cheating spread. Exams got harder. I decided to put my studies on hold.",
      ],
      ar: [
        "نقلت كورونا محاضراتنا إلى الشاشة، ولم يكن المدرّسون معتادين على التعليم عن بُعد. صارت المسائل الرياضية تُقرأ علينا من ملف PDF.",
        "كثر الغش، وصعُبت الامتحانات. فقررت أن أؤجّل دراستي.",
      ],
    },
    works: [],
  },
  first: {
    when: { en: "2021", ar: "2021" },
    title: { en: "I wrote a line and saw it work", ar: "كتبت سطرًا فرأيته يعمل" },
    body: {
      en: [
        "While my studies waited, I began to learn programming and loved it. I could apply what I learned and see the result right in front of me.",
        "My first exercises are still on GitHub: a clock, a calculator, a weather page.",
      ],
      ar: [
        "في فترة التأجيل بدأت أتعلّم البرمجة فأحببتها، لأني أطبّق ما أتعلّمه وأرى نتيجة عملي أمامي.",
        "وما زالت تماريني الأولى على GitHub: ساعة، وآلة حاسبة، وصفحة للطقس.",
      ],
    },
    works: [],
  },
  work: {
    when: { en: "2021 to 2023", ar: "2021 إلى 2023" },
    title: { en: "From trainee to engineer", ar: "من متدرّب إلى مهندس" },
    body: {
      en: [
        "Orange Jordan took me in as a trainee: seven months and ten web projects, built with peers and mentors.",
        "Then Repzo hired me as a software engineer, to build and look after a large operations dashboard.",
      ],
      ar: [
        "دخلت تدريب أورنج الأردن: سبعة أشهر وعشرة مشاريع ويب، مع زملائي والمشرفين.",
        "ثم انضممت إلى Repzo مهندس برمجيات، أبني لوحة تحكم تشغيلية كبيرة وأصونها.",
      ],
    },
    works: [],
  },
  return: {
    when: { en: "2022 to 2024", ar: "2022 إلى 2024" },
    title: { en: "I went back, and chose computer science", ar: "عدت إلى الجامعة، واخترت علم الحاسوب" },
    body: {
      en: [
        "I had already worked as a programmer when I decided to return to university. This time I picked the subject I loved.",
        "I finished a BSc in computer science at Irbid National University with an Excellent grade.",
      ],
      ar: [
        "كنت قد عملت مبرمجًا حين قررت أن أعود إلى مقاعد الدراسة. وهذه المرة اخترت التخصص الذي أحببته.",
        "أنهيت بكالوريوس علم الحاسوب في جامعة إربد الأهلية بتقدير امتياز.",
      ],
    },
    works: [],
  },
  people: {
    when: { en: "Since 2022", ar: "منذ 2022" },
    title: { en: "Things people use", ar: "أشياء يستخدمها الناس" },
    body: {
      en: [
        "I founded Malabji to book football pitches and find players. Aoun gathers summaries and past exams for Jordanian students. Wens has 39 short games for married couples, on one phone.",
        "In open source, I am the second-largest contributor to PennyWise, a private expense tracker, with 248 merged pull requests.",
      ],
      ar: [
        "أسّست ملعبجي لحجز ملاعب كرة القدم والعثور على لاعبين. و«عون» يجمع لطلاب الأردن الملخصات والامتحانات السابقة. و«ونس» فيه 39 لعبة قصيرة للزوجين على هاتف واحد.",
        "وفي المصدر المفتوح، أنا ثاني أكبر مساهم في PennyWise، وهو تطبيق مصاريف يحفظ الخصوصية، ولي فيه 248 طلب دمج مقبولًا.",
      ],
    },
    works: ["malabji", "aoun", "wens", "pennywise"],
  },
  self: {
    when: { en: "2023 to today", ar: "2023 إلى اليوم" },
    title: { en: "I needed these myself first", ar: "احتجتها لنفسي أولًا" },
    body: {
      en: [
        "A video without its music. A reminder of God while I work. A Quran to read and review what I have memorised. I built what I needed, then shared it with the intention that it benefits others.",
        "Naqi and Sitr do their work on your own device, so what you watch stays with you.",
      ],
      ar: [
        "فيديو بلا موسيقى، وتذكير بذكر الله وأنا أعمل، ومصحف أقرأ فيه وأراجع حفظي. بنيت ما احتجته، ثم شاركته بنيّة أن ينفع غيري.",
        "ويعمل «نقيّ» و«سِتر» على جهازك وحده، فيبقى ما تشاهده عندك.",
      ],
    },
    works: ["quran", "naqi", "sitr", "azkari"],
  },
  today: {
    when: { en: "Today", ar: "اليوم" },
    title: { en: "Still building", ar: "ما زلت أبني" },
    body: {
      en: [
        "I am a software engineer at GoldenTik, working on online stores shared by many vendors. Before that, I built research tools at Bionl.Ai, on a platform used by more than 8,000 researchers.",
        "Away from the keyboard: football, worship, walking, swimming, reading and learning.",
      ],
      ar: [
        "أعمل مهندس برمجيات في GoldenTik على متاجر إلكترونية يتشاركها بائعون كثيرون. وقبلها بنيت أدوات بحثية في Bionl.Ai، ضمن منصة يستخدمها أكثر من 8,000 باحث.",
        "وبعيدًا عن لوحة المفاتيح: كرة القدم، والعبادة، والمشي، والسباحة، والقراءة، والتعلّم.",
      ],
    },
    works: ["kashaf-alkulify", "pastehtml", "simpilot"],
  },
  contact: {
    when: { en: "Next", ar: "التالي" },
    title: { en: "What should we build?", ar: "ماذا نبني معًا؟" },
    body: {
      en: ["Tell me about your idea. I reply within two business days."],
      ar: ["حدّثني عن فكرتك. أرد خلال يومي عمل."],
    },
    works: [],
  },
};
