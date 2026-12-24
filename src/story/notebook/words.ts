import type { Locale } from "@/libs/i18n";

export const words: Record<Locale, Record<string, string>> = {
  en: {
    label: "Lecture notes",
    subject: "Subject",
    subjects: "Electrical engineering",
    subjects2: "Computer science",
    scroll: "Scroll, and the pen writes. Hold the mouse button on empty paper to draw something yourself.",
    scrollTouch: "Scroll, and the pen writes.",
    try: "Change the code. The result appears at once, and that is all it took to win me over.",
    code: "Your code",
    result: "The result",
    reset: "Bring the clock back",
    ten: "Ten projects in seven months",
    repzo: "Repzo: one large dashboard, built and looked after",
    grade: "Excellent",
    gradeNote: "BSc, computer science",
    tally: "248 pull requests, one stroke for each",
    papers: "Aoun: summaries and past exams for Jordanian students",
    cups: "Wens: 39 short games for married couples, on one phone",
    shops: "GoldenTik: many vendors, one store",
    margin: "In the margin",
    letter: "Write to me here",
    placeholder: "Dear Haitham,",
    send: "Send it by email",
    sendNote: "It opens in your own email app. No app? Copy it and write to",
    copy: "Copy the letter",
    copied: "Copied",
    subjectLine: "From your notebook",
    erase: "Erase my drawing",
    others: "Or find me here",
  },
  ar: {
    label: "دفتر محاضرات",
    subject: "المادة",
    subjects: "الهندسة الكهربائية",
    subjects2: "علم الحاسوب",
    scroll: "مرّر فيكتب القلم. واضغط بالفأرة على مكان فارغ في الورقة لترسم أنت أيضًا.",
    scrollTouch: "مرّر فيكتب القلم.",
    try: "غيّر الشيفرة، تظهر النتيجة فورًا. هذا وحده كان كافيًا لأحب البرمجة.",
    code: "شيفرتك",
    result: "النتيجة",
    reset: "أعد الساعة",
    ten: "عشرة مشاريع في سبعة أشهر",
    repzo: "Repzo: لوحة تحكم كبيرة بنيتها وصنتها",
    grade: "امتياز",
    gradeNote: "بكالوريوس علم الحاسوب",
    tally: "248 طلب دمج، وخطّ لكل واحد منها",
    papers: "عون: ملخصات وامتحانات سابقة لطلاب الأردن",
    cups: "ونس: 39 لعبة قصيرة للزوجين على هاتف واحد",
    shops: "GoldenTik: بائعون كثيرون في متجر واحد",
    margin: "على الهامش",
    letter: "اكتب لي هنا",
    placeholder: "عزيزي هيثم،",
    send: "أرسلها بالبريد",
    sendNote: "تُفتح في تطبيق البريد عندك. ليس عندك تطبيق؟ انسخها وأرسلها إلى",
    copy: "انسخ الرسالة",
    copied: "نُسخت",
    subjectLine: "من دفترك",
    erase: "امسح رسمي",
    others: "أو تجدني هنا",
  },
};

export const CODE = `<h1 id="clock"></h1>

<style>
  body { display: grid; place-items: center }
  h1 { font: 700 64px sans-serif; color: #2446a6 }
</style>

<script>
  setInterval(() => {
    clock.textContent =
      new Date().toLocaleTimeString("en-GB")
  }, 200)
</script>`;
