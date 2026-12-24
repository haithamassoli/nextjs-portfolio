import { DRAWINGS, svgPath } from "../wire/drawings";

/* --------------------------------------------------------------------------
   What is drawn in the notebook, stroke by stroke, in the order a hand would
   draw it. Units are arbitrary; `size` is the paper the drawing needs.
   -------------------------------------------------------------------------- */

export type Pen = "pencil" | "ink" | "red" | "marker";
export type Mark =
  | { d: string; pen?: Pen; w?: number; at?: [x: number, y: number, scale?: number]; quick?: number }
  | { t: string; x: number; y: number; size: number; pen?: Pen; mono?: boolean };
export type Sketch = { size: [w: number, h: number]; marks: Mark[]; dent?: boolean };

const many = <T,>(n: number, f: (i: number) => T) => Array.from({ length: n }, (_, i) => f(i));
const box = (x: number, y: number, w: number, h: number) => `M${x} ${y}L${x + w} ${y - 1}L${x + w + 1} ${y + h}L${x} ${y + h + 1}L${x - 1} ${y - 2}`;
const round = (x: number, y: number, r: number) =>
  `M${x} ${y - r}C${x + r * 0.6} ${y - r} ${x + r} ${y - r * 0.5} ${x + r} ${y}S${x + r * 0.5} ${y + r} ${x} ${y + r}S${x - r} ${y + r * 0.55} ${x - r} ${y}S${x - r * 0.5} ${y - r * 1.04} ${x + r * 0.16} ${y - r * 0.98}`;
/** Shading: one line that never lifts. */
const hatch = (x: number, y: number, w: number, h: number, gap = 5) =>
  many(Math.ceil((w + h) / gap), (i) => {
    const k = i * gap;
    const a = [x + Math.max(0, k - h), y + Math.min(h, k)];
    const b = [x + Math.min(w, k), y + Math.max(0, k - w)];
    const [p, q] = i % 2 ? [a, b] : [b, a];
    return `${i ? "L" : "M"}${p.join(" ")}L${q.join(" ")}`;
  }).join("");
const arrow = (x: number, y: number, turn: number, s = 11) => {
  const at = (k: number) => `${(x - s * Math.cos(turn + k)).toFixed(1)} ${(y - s * Math.sin(turn + k)).toFixed(1)}`;
  return `M${at(0.5)}L${x} ${y}L${at(-0.5)}`;
};

/** Bundles of five, the way one keeps count: 248 of them. */
const tally = (n: number, across: number): Mark[] =>
  many(Math.ceil(n / 5), (i) => {
    const x = 12 + (i % across) * 42;
    const y = 12 + Math.floor(i / across) * 40;
    const left = Math.min(5, n - i * 5);
    return {
      d:
        many(Math.min(4, left), (k) => `M${x + k * 7 + ((i + k) % 3) * 0.7} ${y + ((i * 3 + k) % 4)}L${x + k * 7 - 1.4 + ((k * i) % 3) * 0.6} ${y + 25 - ((i + k) % 3)}`).join("") +
        (left === 5 ? `M${x - 6} ${y + 19}L${x + 27} ${y + 6}` : ""),
      pen: "ink" as const,
      w: 2,
      quick: 3.4,
    };
  });

export const SKETCHES = {
  name: {
    size: [1000, 480],
    marks: [
      { d: svgPath("name"), at: [500, 405, 1], pen: "ink", w: 9, quick: 2.6 },
      // The five dots, last, as in writing.
      ...DRAWINGS.name.beads.map(({ at: [x, y] }): Mark => ({ d: `M${492 + x} ${405 - y}L${507 + x} ${408 - y}L${498 + x} ${413 - y}`, pen: "ink", w: 15 })),
    ],
  },

  circuit: {
    size: [560, 350],
    marks: [
      { d: "M96 128L95 60L190 60L200 44L214 76L228 44L242 76L256 44L270 76L280 60L430 60L431 112", w: 2.6 },
      { d: round(431, 146, 34), w: 2.6 },
      { d: "M412 150C418 128 424 128 426 146S436 166 440 146S448 128 452 150", w: 2.2 },
      { d: "M431 180L430 292L300 292M244 292L96 293L96 176", w: 2.6 },
      { d: round(300, 292, 4) + round(244, 292, 4), w: 2.4 },
      { d: "M62 128L130 128M80 144L112 144M62 160L130 160M80 176L112 176", w: 3 },
      { t: "V", x: 34, y: 162, size: 30 },
      { t: "R", x: 222, y: 30, size: 28 },
      { t: "S", x: 262, y: 246, size: 26 },
      // The switch closes last, and only then does anything flow.
      { d: "M303 290L272 288L241 291", w: 4 },
      { d: "M330 84L392 84" + arrow(392, 84, 0), pen: "red", w: 2.4 },
      { t: "I", x: 352, y: 114, size: 26, pen: "red" },
      { t: "V = I R", x: 192, y: 188, size: 38, pen: "ink" },
      { d: "M184 204C230 198 280 208 330 200", pen: "ink", w: 2.4 },
      { d: "M431 96L431 80M472 112L486 98M390 112L376 98M484 146L502 146M378 146L362 146M470 182L484 196M392 182L378 196", pen: "red", w: 2.8 },
    ],
  },

  maths: {
    size: [620, 470],
    dent: true,
    marks: [
      { t: "∫ x² eˣ dx", x: 30, y: 62, size: 46 },
      { t: "= x² eˣ − ∫ 2x eˣ dx", x: 64, y: 132, size: 36 },
      { t: "= x² eˣ − 2x eˣ + 2eˣ + C", x: 64, y: 196, size: 36 },
      { t: "= eˣ (x² − 2x + 2) + C", x: 64, y: 260, size: 36 },
      { t: "?", x: 470, y: 62, size: 62, pen: "red" },
      { t: "PDF, p. 14", x: 440, y: 104, size: 22, pen: "red" },
      { t: "∮ E · dA = Q / ε₀", x: 40, y: 344, size: 36 },
      { t: "dV/dt = I / C", x: 340, y: 412, size: 34 },
      { t: "x → ∞ ?", x: 60, y: 420, size: 32 },
      { d: "M20 30C180 110 420 330 604 452", pen: "red", w: 7, quick: 3 },
      { d: "M606 22C420 130 200 320 16 456", pen: "red", w: 7, quick: 3 },
      {
        d: `M24 60${many(17, (i) => `C${220 + (i % 3) * 40} ${10 + i * 26} ${400 - (i % 4) * 30} ${90 + i * 24} ${i % 2 ? 30 + (i % 5) * 8 : 596 - (i % 4) * 14} ${44 + i * 25}`).join("")}`,
        pen: "red",
        w: 5,
        quick: 5,
      },
    ],
  },

  browser: {
    size: [520, 330],
    marks: [
      { d: box(8, 10, 502, 308), w: 2.8, quick: 2 },
      { d: "M8 50L511 49", w: 2.4, quick: 2 },
      { d: round(30, 30, 7) + round(52, 30, 7) + round(74, 30, 7), w: 2.2, quick: 2 },
      { d: "M106 20C100 28 100 34 106 41L486 40C494 34 494 26 487 20L106 20", w: 2, quick: 2 },
    ],
  },

  ten: {
    size: [560, 250],
    marks: [
      ...many(10, (i): Mark[] => {
        const [x, y] = [14 + (i % 5) * 108, 14 + Math.floor(i / 5) * 118];
        const inside = [
          `M${x + 12} ${y + 24}H${x + 72}M${x + 12} ${y + 40}H${x + 56}M${x + 12} ${y + 56}H${x + 66}`,
          round(x + 43, y + 44, 22) + `M${x + 43} ${y + 44}V${y + 28}M${x + 43} ${y + 44}L${x + 54} ${y + 50}`,
          many(6, (k) => box(x + 12 + (k % 3) * 23, y + 22 + Math.floor(k / 3) * 25, 16, 17)).join(""),
          `M${x + 10} ${y + 66}L${x + 30} ${y + 36}L${x + 46} ${y + 56}L${x + 58} ${y + 42}L${x + 78} ${y + 66}` + round(x + 62, y + 28, 6),
          `M${x + 14} ${y + 66}V${y + 50}M${x + 30} ${y + 66}V${y + 34}M${x + 46} ${y + 66}V${y + 44}M${x + 62} ${y + 66}V${y + 24}`,
        ][i % 5];
        return [
          { d: box(x, y, 86, 80), w: 2.4, quick: 2.4 },
          { d: `M${x} ${y + 13}H${x + 86}`, w: 1.8, quick: 2.4 },
          { d: inside, w: 2, quick: 2.4 },
          { d: `M${x + 60} ${y + 78}L${x + 72} ${y + 94}L${x + 100} ${y + 52}`, pen: "red", w: 4 },
        ];
      }).flat(),
    ],
  },

  dashboard: {
    size: [560, 330],
    marks: [
      { d: box(10, 10, 538, 306), w: 2.8, quick: 1.6 },
      { d: "M104 10L105 316M104 58L548 57", w: 2.2, quick: 1.6 },
      { d: many(6, (i) => `M26 ${40 + i * 32}H${76 + (i % 3) * 6}`).join(""), w: 2.4, quick: 1.6 },
      { d: box(126, 78, 120, 60) + box(268, 78, 120, 60) + box(410, 78, 120, 60), w: 2.2, quick: 1.6 },
      { d: "M140 98H190M140 118H168M282 98H332M282 118H322M424 98H474M424 118H452", w: 2.2, quick: 1.6 },
      { d: "M130 296H384M130 296V164", w: 2.2 },
      ...many(6, (i): Mark => ({ d: hatch(146 + i * 39, 292 - [34, 52, 46, 78, 70, 112][i], 24, [34, 52, 46, 78, 70, 112][i], 6), pen: "ink", w: 1.8, quick: 1.8 })),
      { d: "M156 250C200 224 240 236 280 204S340 190 370 160" + arrow(372, 158, -0.75), pen: "red", w: 3 },
      { d: round(468, 228, 50) + "M468 228V178M468 228L510 254", w: 2.4 },
      { d: hatch(470, 184, 38, 40, 7), pen: "ink", w: 1.8 },
    ],
  },

  cap: {
    size: [420, 300],
    marks: [
      { d: "M30 120L206 48L388 112L214 192L30 120", w: 3 },
      { d: "M104 152L106 222C150 262 270 260 314 218L313 146", w: 3 },
      { d: "M206 118L338 146L340 210", pen: "red", w: 2.8 },
      { d: "M340 210L330 252M340 210L338 256M340 210L348 254M340 210L356 248", pen: "red", w: 2.4 },
      { d: hatch(112, 176, 90, 56, 9), w: 1.6, quick: 2 },
    ],
  },

  pitch: {
    size: [560, 360],
    marks: [
      { d: box(12, 12, 534, 334), w: 3, quick: 1.8 },
      { d: "M280 12L279 346", w: 2.4, quick: 1.8 },
      { d: round(280, 180, 52), w: 2.4, quick: 1.8 },
      { d: "M12 96L92 95L92 264L12 263M546 96L466 95L466 264L546 263", w: 2.4, quick: 1.8 },
      { d: "M12 146L42 146L42 214L12 214M546 146L516 146L516 214L546 214", w: 2.2, quick: 1.8 },
      ...[[150, 80], [150, 280], [206, 180], [342, 90], [350, 262]].map(([x, y]): Mark => ({ d: `M${x - 10} ${y - 10}L${x + 10} ${y + 10}M${x + 10} ${y - 10}L${x - 10} ${y + 10}`, pen: "ink", w: 3.4 })),
      ...[[250, 110], [240, 262], [398, 180], [440, 120], [436, 240]].map(([x, y]): Mark => ({ d: round(x, y, 11), pen: "red", w: 3 })),
      { d: "M166 82C220 60 280 62 326 84" + arrow(328, 86, 0.4), pen: "ink", w: 2.4 },
      { d: "M356 98C400 130 440 160 508 178" + arrow(512, 180, 0.35), pen: "ink", w: 3.4 },
      { d: "M222 184C260 200 300 236 332 256" + arrow(335, 258, 0.6), pen: "ink", w: 2.4 },
    ],
  },

  papers: {
    size: [240, 220],
    marks: [
      { d: "M58 40L176 22L196 170L78 190L58 40", w: 2.6 },
      { d: "M44 58L58 56M78 190L64 192L44 58M30 74L45 72M64 192L50 206L30 74", w: 2.2 },
      { d: "M82 62L156 51M86 84L148 75M89 106L162 95M92 128L140 121", w: 2.2 },
      { d: "M124 152L138 164L166 128", pen: "red", w: 4.4 },
    ],
  },

  cups: {
    size: [240, 220],
    marks: [
      { d: "M28 92L38 178C50 190 82 190 92 178L104 92C80 100 50 100 28 92C50 84 82 84 104 92", w: 2.6 },
      { d: "M136 92L146 178C158 190 190 190 200 178L212 92C188 100 158 100 136 92C158 84 190 84 212 92", w: 2.6 },
      { d: "M52 74C42 60 62 50 52 34M78 74C68 60 88 50 78 34M160 74C150 60 170 50 160 34M186 74C176 60 196 50 186 34", w: 2.2 },
      { d: "M120 152C112 140 98 146 102 158C106 168 114 172 120 178C126 172 136 168 140 158C142 146 128 140 120 152", pen: "red", w: 3.4 },
      { d: "M14 194C80 206 160 206 228 193", w: 2.6 },
    ],
  },

  tally: { size: [560, 210], marks: tally(248, 13) },

  stand: {
    size: [420, 330],
    marks: [
      { d: "M210 116C176 88 128 84 78 100L92 176C134 160 178 164 210 190C242 164 286 160 328 176L342 100C292 84 244 88 210 116L210 190", w: 3 },
      { d: "M104 118C136 108 164 110 190 124M106 134C138 124 166 126 192 140M108 150C140 140 168 142 194 156M316 118C284 108 256 110 230 124M314 134C282 124 254 126 228 140M312 150C280 140 252 142 226 156", w: 1.8, quick: 1.8 },
      { d: "M120 172L296 306L318 300L146 166M300 172L124 306L102 300L274 166", w: 3 },
      { d: hatch(196, 226, 28, 24, 6), w: 1.8 },
      ...many(16, (i): Mark => {
        const a = (i / 16) * Math.PI * 2;
        return { d: round(372 + Math.sin(a) * 28, 236 - Math.cos(a) * 40, 5), pen: "ink", w: 2, quick: 1.6 };
      }),
      { d: "M372 281L372 296M364 296L380 296L384 318M364 296L360 318M368 296L366 318M376 296L378 318", pen: "red", w: 2.2 },
    ],
  },

  shops: {
    size: [560, 330],
    marks: [
      { d: "M214 140L346 138L346 250L214 251L214 140", w: 2.8 },
      { d: "M200 140L222 96L340 96L360 139C352 156 338 156 328 140C320 156 304 156 296 140C288 156 272 156 264 140C256 156 240 156 232 140C224 156 206 156 200 140", w: 2.8 },
      { d: "M290 250L290 184L326 184L326 250M230 172H272V214H230V172M230 193H272M251 172V214", w: 2.4 },
      ...[[62, 60], [64, 180], [70, 288], [492, 62], [500, 182], [486, 290]].flatMap(([x, y], i): Mark[] => [
        { d: box(x - 34, y - 14, 68, 38) + `M${x - 40} ${y - 14}L${x - 30} ${y - 34}H${x + 30}L${x + 40} ${y - 14}`, w: 2.2, quick: 1.6 },
        {
          d: (() => {
            const [ax, bx] = i < 3 ? [x + 44, 196] : [x - 44, 366];
            const by = 150 + (y - 170) * 0.36;
            return `M${ax} ${y}Q${(ax + bx) / 2} ${y} ${bx} ${by}` + arrow(bx, by, Math.atan2((by - y) * 1.4, bx - ax));
          })(),
          pen: "ink",
          w: 2.4,
        },
      ]),
    ],
  },

  hobbies: {
    size: [560, 170],
    marks: [
      { d: round(78, 84, 52), w: 2.8 },
      { d: "M78 62L98 77L90 100H66L58 77L78 62M78 62V33M98 77L127 69M90 100L108 126M66 100L48 126M58 77L29 69", w: 2.4 },
      { d: "M182 118C186 92 184 74 190 52L214 58C214 78 228 88 254 94C280 100 292 104 290 122L182 122M182 110H290M214 74L226 68M222 84L236 78", w: 2.8 },
      { d: "M336 84C334 62 392 60 392 84S338 108 336 84M408 84C408 60 466 62 464 84S408 108 408 84M392 80C398 76 402 76 408 80M336 80C326 72 322 66 318 58M464 80C474 72 478 66 482 58", w: 2.8 },
      { d: "M330 128C344 118 356 138 370 128S396 118 410 128S438 138 452 128S472 118 482 128", pen: "ink", w: 2.6 },
      { d: "M504 40L546 36L552 128L510 132L504 40M512 39L518 131M524 60L540 58", w: 2.6 },
    ],
  },

  envelope: {
    size: [360, 230],
    marks: [
      { d: "M24 34L332 26L340 196L30 204L24 34", w: 3 },
      { d: "M24 34L182 130L332 26M30 204L146 108M340 196L216 106", w: 2.6 },
      { d: round(182, 128, 17), pen: "red", w: 3.4 },
      { d: hatch(172, 118, 20, 20, 5), pen: "red", w: 2.4 },
    ],
  },
  circle: { size: [400, 140], marks: [{ d: "M60 84C20 40 140 8 240 14S398 60 340 100S120 142 52 106S60 30 190 14", pen: "red", w: 4 }] },
  under: { size: [400, 30], marks: [{ d: "M6 14C90 4 200 20 392 8M30 24C140 14 260 26 360 18", pen: "red", w: 4 }] },
} satisfies Record<string, Sketch>;
export type SketchId = keyof typeof SKETCHES;
