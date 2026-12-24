import { CanvasTexture, SRGBColorSpace } from "three";

/* What is shown on the flat faces of the models: screens, keys, paper. */

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;
export type FaceText = { font: string; lang: "en" | "ar" };

const mono = "ui-monospace, Menlo, Consolas, monospace";
const fill = (c: CanvasRenderingContext2D, w: number, h: number, color: string) => {
  c.fillStyle = color;
  c.fillRect(0, 0, w, h);
};
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "center") => {
  c.font = font;
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(s, x, y);
};
/** Digits of seven bars, as on a cheap display. */
const digits = (c: CanvasRenderingContext2D, s: string, x: number, y: number, h: number) => {
  const on: Record<string, string> = { 0: "abcdef", 1: "bc", 2: "abged", 3: "abgcd", 4: "fgbc", 5: "afgcd", 6: "afgedc", 7: "abc", 8: "abcdefg", 9: "abcdfg" };
  const w = h * 0.52;
  const t = h * 0.11;
  for (const ch of s) {
    if (ch === ".") {
      c.fillRect(x - t * 0.9, y + h - t, t, t);
      continue;
    }
    const bars: Record<string, [number, number, number, number]> = {
      a: [t, 0, w - 2 * t, t],
      g: [t, h / 2 - t / 2, w - 2 * t, t],
      d: [t, h - t, w - 2 * t, t],
      f: [0, t, t, h / 2 - 1.5 * t],
      b: [w - t, t, t, h / 2 - 1.5 * t],
      e: [0, h / 2 + t / 2, t, h / 2 - 1.5 * t],
      c: [w - t, h / 2 + t / 2, t, h / 2 - 1.5 * t],
    };
    for (const k of on[ch] ?? "") c.fillRect(x + bars[k][0], y + bars[k][1], bars[k][2], bars[k][3]);
    x += w + t * 1.6;
  }
};
const lcd = (s: string, unit: string): Draw => (c, w, h) => {
  fill(c, w, h, "#b9c7a8");
  c.fillStyle = "#1d2a20";
  digits(c, s, w * 0.12, h * 0.18, h * 0.64);
  if (unit) text(c, unit, w * 0.9, h * 0.7, `700 ${h * 0.26}px ${mono}`, "#1d2a20", "right");
};

/** One small sign for each of the ten projects. */
const SIGNS = ["M-8 6V-6H8V6ZM-8-2H8", "M-7 7V0H-3V7ZM-1 7V-7H3V7ZM5 7V-3H9V7Z", "M0-8A8 8 0 1 0 .1-8M0-5V0L4 3", "M-8-5H8V5H-2L-6 9V5H-8Z", "M-8 0L-2 6L8-6", "M-8 7L-2-2L3 4L5 1L9 7ZM4-6h2v2h-2Z", "M-7-7H7V7H-7ZM-7-2H7M-2-2V7", "M0 7C-14-2-6-11 0-4C6-11 14-2 0 7Z", "M-8-6H-5L-3 3H6L8-3H-4M-2 6h1M5 6h1", "M-3-6L-9 0L-3 6M3-6L9 0L3 6"];

const FACES: Record<string, [number, number, (o: FaceText) => Draw]> = {
  face_meter: [512, 228, () => lcd("5.00", "V")],
  face_counter: [512, 200, () => lcd("033", "")],
  face_chip: [380, 200, () => (c, w, h) => {
    fill(c, w, h, "#22292b");
    text(c, "2021", w / 2, h * 0.36, `700 74px ${mono}`, "#c8d0cd");
    text(c, "HTML CSS JS", w / 2, h * 0.76, `600 36px ${mono}`, "#8f9b98");
  }],
  face_laptop: [1024, 632, () => (c, w, h) => {
    // A shared PDF, a wall of maths, and a small dark square for the teacher.
    fill(c, w, h, "#39424a");
    c.fillStyle = "#f7f5ee";
    c.fillRect(150, 40, 640, 560);
    c.textBaseline = "alphabetic";
    c.textAlign = "left";
    c.fillStyle = "#23292c";
    ["∫ x² eˣ dx", "= x² eˣ − ∫ 2x eˣ dx", "= eˣ (x² − 2x + 2) + C", "∮ E · dA = Q / ε₀"].forEach((s, i) => {
      c.font = `italic ${i ? 44 : 58}px Georgia, "Times New Roman", serif`;
      c.fillText(s, 200, 132 + i * 98);
    });
    c.fillStyle = "#c9c6ba";
    for (let i = 0; i < 4; i++) c.fillRect(200, 486 + i * 24, 540 - (i % 3) * 90, 9);
    c.fillStyle = "#14191c";
    c.fillRect(816, 40, 180, 120);
    c.strokeStyle = "#e05a4c";
    c.lineWidth = 9;
    c.lineCap = "round";
    c.beginPath();
    c.arc(906, 92, 17, Math.PI, 0);
    c.moveTo(906, 110);
    c.lineTo(906, 128);
    c.moveTo(878, 128);
    c.lineTo(934, 72);
    c.stroke();
  }],
  face_cert: [1024, 740, ({ font, lang }) => (c, w, h) => {
    const ar = lang === "ar";
    fill(c, w, h, "#fbf7ea");
    c.direction = ar ? "rtl" : "ltr";
    text(c, ar ? "علم الحاسوب" : "Computer Science", w / 2, h * 0.4, `700 ${ar ? 104 : 86}px ${font}`, "#23405f");
    text(c, ar ? "امتياز" : "Excellent", w / 2, h * 0.58, `600 58px ${font}`, "#b3392f");
    text(c, "2022 – 2024", w / 2, h * 0.7, `500 36px ${font}`, "#6a6a60");
  }],
  face_phone: [420, 952, ({ font, lang }) => (c, w, h) => {
    const ar = lang === "ar";
    fill(c, w, h, "#f3f1ea");
    c.direction = ar ? "rtl" : "ltr";
    const rows: [string, string][] = [[ar ? "عون" : "Aoun", "#2f5fa8"], [ar ? "ونس" : "Wens", "#c2476a"], ["PennyWise", "#2f7a52"], [ar ? "ملعبجي" : "Malabji", "#ee7b2d"]];
    text(c, "9:41", w / 2, 50, `700 30px ${font}`, "#2f383a");
    rows.forEach(([name, color], i) => {
      const y = 110 + i * 205;
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(32, y, w - 64, 180, 34);
      c.fill();
      text(c, name, ar ? w - 66 : 66, y + 92, `700 50px ${font}`, "#fff", ar ? "right" : "left");
    });
  }],
};
for (let i = 0; i < 10; i++)
  FACES[`face_key${i}`] = [128, 128, () => (c, w, h) => {
    fill(c, w, h, i === 4 ? "#ee7b2d" : "#f4f3ee");
    c.translate(w / 2, h / 2);
    c.scale(4.4, 4.4);
    c.lineWidth = 1.9;
    c.lineCap = c.lineJoin = "round";
    c.strokeStyle = i === 4 ? "#fff" : "#2f383a";
    c.stroke(new Path2D(SIGNS[i]));
  }];

export function face(name: string, o: FaceText) {
  const [w, h, make] = FACES[name] ?? [];
  if (!w || !h || !make) return;
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  make(o)(el.getContext("2d")!, w, h);
  const t = new CanvasTexture(el);
  t.colorSpace = SRGBColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}
