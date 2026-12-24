import type { Locale } from "@/libs/i18n";
import type { ChapterId } from "../chapters";
import type { people } from "../people";
import { BODY, THINGS, type Art } from "./art";

/* --------------------------------------------------------------------------
   What stands behind the cloth, and how it moves. `t` is the time since the
   act began, `j` is how hard somebody just shook the figures.
   -------------------------------------------------------------------------- */

export type Mat = [number, number, number, number, number, number];
export const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
/** Move, turn (degrees), scale. */
export const at = (x: number, y: number, turn = 0, sx = 1, sy = sx): Mat => {
  const a = (turn * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [c * sx, s * sx, -s * sy, c * sy, x, y];
};

export type Piece = {
  art?: Art;
  /** Letters cut out of hide: the name. */
  text?: true;
  m: (t: number, j: number) => Mat;
  /** How far it is held from the cloth, 0 to 1: farther is larger and softer. */
  d: number | ((t: number) => number);
  /** How much of the dye is there. */
  o?: (t: number) => number;
  /** Part of the man: neighbours like this are laid over each other, then dyed as one. */
  body?: true;
  /** How many times the picture repeats, side by side. */
  repeat?: number;
};
export type Act = {
  chapter: ChapterId;
  part?: keyof typeof people;
  /** The act waits in the dark until the lamp comes here. */
  find?: { x: number; y: number };
  pieces: Piece[];
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const go = (t: number, from: number, to: number) => {
  const x = clamp((t - from) / (to - from));
  return x * x * (3 - 2 * x);
};
const wave = (t: number, speed = 1, phase = 0) => Math.sin(t * speed + phase);

const still = (art: Art, x = 0, y = 0, d = 0.02, s = 1): Piece => ({ art, m: () => at(x, y, 0, s), d });

/** One strip, its pattern repeated: wide enough for any window. */
const ground = (art: Art, m = (_: number) => at(0, 0), d = 0.02): Piece[] =>
  [{ art, m, d, repeat: 2 }];

type Pose = {
  x: number;
  y?: number;
  lean?: number;
  head?: number;
  /** Shoulder and elbow, 0 hangs down, minus is forward. */
  near?: [number, number];
  far?: [number, number];
  nearLeg?: [number, number];
  farLeg?: [number, number];
};

/** Nine pieces on eight pins, and the two rods that hold them up. */
function man(
  pose: (t: number) => Pose,
  o: { s?: number; flip?: boolean; d?: number; cap?: boolean; near?: (hand: (t: number, j: number) => Mat) => Piece[]; far?: (hand: (t: number, j: number) => Mat) => Piece[] } = {},
): Piece[] {
  const { s = 1.12, flip, d = 0.03 } = o;
  const hip = (t: number, j: number) => {
    const p = pose(t);
    return at(p.x, 34 - 21.6 * s + (p.y ?? 0) - Math.abs(j) * 2, (p.lean ?? 0) + j * 4, flip ? -s : s, s);
  };
  const arm = (k: "near" | "far", swing: number) => {
    const upper = (t: number, j: number) => mul(hip(t, j), at(k === "near" ? -0.6 : 1.4, -17.4, (pose(t)[k]?.[0] ?? swing) + wave(t, 1.1, swing) * 1.6 + j * 26 * (k === "near" ? 1 : -1)));
    const lower = (t: number, j: number) => mul(upper(t, j), at(0, 9, (pose(t)[k]?.[1] ?? -12) - Math.abs(j) * 20));
    return { upper, lower, hand: (t: number, j: number) => mul(lower(t, j), at(0.6, 11)) };
  };
  const leg = (k: "nearLeg" | "farLeg", x: number, swing: number) => {
    const upper = (t: number, j: number) => mul(hip(t, j), at(x, 0, (pose(t)[k]?.[0] ?? swing) - (pose(t).lean ?? 0) + j * 14 * Math.sign(swing)));
    const lower = (t: number, j: number) => mul(upper(t, j), at(0, 9.6, (pose(t)[k]?.[1] ?? 0) + Math.abs(j) * 14));
    return { upper, lower };
  };
  const near = arm("near", 6);
  const far = arm("far", -14);
  const legs = [leg("farLeg", 1.8, -5), leg("nearLeg", -1.8, 5)];
  const headAt = (t: number, j: number) => mul(hip(t, j), at(0, -19.4, (pose(t).head ?? 0) + wave(t, 0.9) * 1.4 - j * 10));
  const list: Piece[] = [
    { art: BODY.armUpper, m: far.upper, d },
    { art: BODY.armLower, m: far.lower, d },
    ...(o.far?.(far.hand) ?? []),
    ...legs.flatMap((l): Piece[] => [
      { art: BODY.legUpper, m: l.upper, d },
      { art: BODY.legLower, m: l.lower, d },
    ]),
    { art: BODY.torso, m: hip, d },
    { art: BODY.head, m: headAt, d },
    ...(o.cap ? [{ art: BODY.cap, m: headAt, d }] : []),
    { art: BODY.armUpper, m: near.upper, d },
    { art: BODY.armLower, m: near.lower, d },
    ...(o.near?.(near.hand) ?? []),
    // The rod is held away from the cloth, so it is the softest thing on it.
    { art: THINGS.rod, m: (t, j) => mul(at(pose(t).x + (flip ? 3 : -3), 34 - 30 * s + (pose(t).y ?? 0), flip ? -5 : 5), at(0, j)), d: 0.2, o: () => 0.55 },
  ];
  return list.map((x) => (x.art === THINGS.rod ? x : { ...x, body: true }));
}

const paper = (x: number, y: number, turn: number, d: number, k: number): Piece => ({
  art: THINGS.sheet,
  m: (t, j) => at(x + wave(t, 0.4, k) * 4, y + wave(t, 0.53, k * 2) * 3, turn + wave(t, 0.3, k) * 10 + j * 30, 0.9),
  d,
});

const walk = (t: number, end: number): Pick<Pose, "nearLeg" | "farLeg"> => {
  const k = 1 - go(t, end - 0.5, end);
  const a = wave(t, 5.4) * 24 * k;
  return {
    nearLeg: [a + 4 * (1 - k), Math.max(0, wave(t, 5.4, 1.2)) * 30 * k],
    farLeg: [-a - 4 * (1 - k), Math.max(0, -wave(t, 5.4, 1.2)) * 30 * k],
  };
};

export const ACTS: Act[] = [
  {
    chapter: "open",
    pieces: [
      ...ground(THINGS.rug),
      { art: THINGS.sun, m: (t) => at(-47, 10, t * 3, 0.9), d: 0.3 },
      { art: THINGS.sun, m: (t) => at(47, 10, -t * 3, 0.9), d: 0.3 },
      { text: true, m: () => at(0, -38), d: 0.04 },
      ...man((t) => ({ x: -4, near: [-6, -20], far: [-104 + wave(t, 1.3) * 5, -10], head: -4 }), {
        far: (hand) => [
          { art: THINGS.lantern, m: (t, j) => { const h = hand(t, j); return at(h[4], h[5], wave(t, 1.7) * 7 + j * 30, 1.05); }, d: 0.05 },
        ],
        s: 0.98,
      }),
    ],
  },
  {
    chapter: "student",
    find: { x: 22, y: 2 },
    pieces: [
      ...ground(THINGS.earth),
      still(THINGS.pylon, 47, 0, 0.12),
      still(THINGS.wires, 0, 0),
      still(THINGS.bench, -8, 0),
      still(THINGS.bulb, 22, 0),
      { ...still(THINGS.bulbOff, 22, 0), o: (t) => 1 - go(t, 2.2, 2.5) },
      { ...still(THINGS.rays, 22, 0), o: (t) => go(t, 2.3, 2.9), d: 0.04 },
      { art: THINGS.lever, m: (t) => at(0, 13.4, -48 + go(t, 1.6, 2.2) * 98), d: 0.03 },
      ...man((t) => ({ x: -34, lean: 4 + go(t, 1.4, 2.2) * 5, head: 6, far: [-62 - go(t, 0.4, 1.4) * 8 + go(t, 1.6, 2.2) * 12, -10], near: [-22, -32] })),
    ],
  },
  {
    chapter: "tangle",
    find: { x: -20, y: -31 },
    pieces: [
      ...ground(THINGS.earth),
      still(THINGS.desk, 10, 0),
      still(THINGS.monitor, 13, 0),
      still(THINGS.stool, -22, 0),
      { art: THINGS.knot, m: (t, j) => at(-20 + wave(t, 0.5) * 2, -31, wave(t, 0.4) * 6 + j * 20, 1.05), d: 0.16 },
      paper(-52, -16, -18, 0.34, 1),
      paper(47, -26, 14, 0.4, 2),
      paper(-50, 20, 8, 0.24, 3),
      paper(49, 12, -12, 0.3, 4),
      paper(24, -36, 30, 0.46, 5),
      ...man((t) => ({ x: -22, y: 6.4, lean: 15 + wave(t, 0.7) * 1.5, head: 24, near: [-88, -118], far: [-78, -124], nearLeg: [-86, 84], farLeg: [-80, 80] })),
    ],
  },
  {
    chapter: "first",
    find: { x: 20, y: -8 },
    pieces: [
      ...ground(THINGS.earth),
      { art: THINGS.wheel, m: (t) => at(20, -8, t * 5, 1.1), d: 0.03 },
      { art: THINGS.hour, m: (t) => at(20, -8, 60 + t * 6, 1.1), d: 0.02 },
      { art: THINGS.minute, m: (t) => at(20, -8, t * 72, 1.1), d: 0.02 },
      { art: THINGS.bracketL, m: (t, j) => at(-52 + wave(t, 0.8), -14, j * 12, 0.86), d: 0.12 },
      { art: THINGS.bracketR, m: (t, j) => at(58 - wave(t, 0.8), -14, j * 12, 0.86), d: 0.12 },
      ...man((t) => {
        const up = go(t, 0.7, 1.3);
        const hop = up * Math.max(0, wave(t, 5)) * (1 - go(t, 4.4, 5.4));
        return { x: -28, y: -hop * 5, head: -8 * up, near: [-20 - up * 130, -14], far: [-20 - up * 120, -22], nearLeg: [6 + hop * 18, hop * 30], farLeg: [-8 - hop * 14, hop * 24] };
      }),
    ],
  },
  {
    chapter: "work",
    find: { x: 30, y: 2 },
    pieces: [
      ...ground(THINGS.waves, (t) => at(wave(t, 0.5) * 6, 1), 0.1),
      ...[
        { art: THINGS.mates, m: () => at(-11, -2), d: 0.03 },
        ...man((t) => ({ x: 34, y: -23.6, head: -4, far: [-84 + wave(t, 1) * 6, -6], near: [4, -20] }), { s: 0.86 }).slice(0, -1),
        { art: THINGS.ship, m: () => at(0, 0), d: 0.03 },
      ].map((p): Piece => ({ ...p, m: (t, j) => mul(at(-56 * (1 - go(t, 0, 3.4)) + wave(t, 0.35) * 3, 9 + wave(t, 1.2) * 1.2, wave(t, 1.2, 1) * 2.2 + j * 5, 0.94), p.m(t, j)) })),
      ...ground(THINGS.waves, (t) => at(5 - wave(t, 0.5) * 8, 4)),
      { art: THINGS.fish, m: (t, j) => at(-44 + ((t * 9) % 110), 33 - Math.max(0, wave(t, 1.4)) * 13 - Math.abs(j) * 8, -28 * Math.cos(t * 1.4), -0.9, 0.9), d: 0.05 },
    ],
  },
  {
    chapter: "return",
    find: { x: 22, y: 16 },
    pieces: [
      ...ground(THINGS.field),
      still(THINGS.trees, -46, 0, 0.1),
      still(THINGS.tower, -14, 0, 0.03),
      still(THINGS.tower, 58, 0, 0.03),
      still(THINGS.gate, 22, 0),
      ...man((t) => ({ x: -64 + go(t, 0, 3.6) * 40, y: -Math.abs(wave(t, 5.4)) * (1 - go(t, 3.1, 3.6)), head: -3, near: [wave(t, 5.4) * -20 * (1 - go(t, 3.1, 3.6)) + 8, -14], far: [-46 - go(t, 3.6, 4.4) * 70, -40 + go(t, 3.6, 4.4) * 26], ...walk(t, 3.6) }), {
        cap: true,
        far: (hand) => [{ art: THINGS.book, m: (t, j) => mul(hand(t, j), at(0.6, 2, 90)), d: 0.03 }],
      }),
    ],
  },
  {
    chapter: "people",
    part: "malabji",
    find: { x: -14, y: 27 },
    pieces: [
      ...ground(THINGS.field),
      still(THINGS.flood, -52, 0, 0.12),
      still(THINGS.goal, 40, 0),
      { art: THINGS.phone, m: (t, j) => at(-2, -24, -6 + wave(t, 0.8) * 4 + j * 14, 0.95), d: 0.2 },
      {
        art: THINGS.ball,
        m: (t) => {
          const u = clamp(((t % 5) - 1.35) / 0.75);
          return at(-14 + u * 56, 29 - Math.sin(u * 2.2) * 32 + (u === 1 ? go(t % 5, 2.1, 2.7) * 26 : 0), u * 620);
        },
        d: 0.04,
      },
      ...man((t) => {
        const c = t % 5;
        const back = go(c, 0.5, 1.1) - go(c, 1.2, 1.4);
        const kick = go(c, 1.2, 1.42) - go(c, 1.7, 2.4);
        return { x: -27, lean: 6 * back - 10 * kick, near: [30 * back - 60 * kick, -20], far: [-40 * back + 40 * kick, -26], nearLeg: [44 * back - 66 * kick + 4, 60 * back], farLeg: [-6, 4] };
      }),
    ],
  },
  {
    chapter: "people",
    part: "tools",
    find: { x: 25, y: 14 },
    pieces: [
      ...ground(THINGS.rug),
      { art: THINGS.notice, m: (t, j) => at(-46, -8, wave(t, 0.7) * 1.6 + j * 10, 1), d: 0.06 },
      still(THINGS.tray, -8, 0),
      still(THINGS.tea, -17, 16.4, 0.02, 1.1),
      still(THINGS.tea, 1, 16.4, 0.02, 1.1),
      ...[-17, 1].map((x, i): Piece => ({ art: THINGS.steam, m: (t) => at(x + wave(t, 1, i) * 0.8, 3 - ((t * 3 + i * 4) % 8), wave(t, 1.4, i) * 8), d: 0.1, o: (t) => Math.sin((((t * 3 + i * 4) % 8) / 8) * Math.PI) })),
      still(THINGS.jar, 25, 0),
      ...[0, 1, 2].map((i): Piece => {
        const f = (t: number) => ((t + i * 0.8) % 2.4) / 0.9;
        return { art: THINGS.coin, m: (t) => at(33 - Math.min(f(t), 1) * 7.6, -20 + Math.min(f(t), 1) ** 2 * 24, f(t) * 200, 0.9), d: 0.04, o: (t) => (f(t) < 1 ? 1 : 0) };
      }),
      ...man(() => ({ x: 49, head: -2, far: [-104, -22], near: [-8, -24] }), { flip: true }),
    ],
  },
  {
    chapter: "self",
    find: { x: 24, y: -22 },
    pieces: [
      still(THINGS.arch, 0, 0, 0.02),
      ...ground(THINGS.rug),
      { art: THINGS.fanous, m: (t, j) => at(24, -42, wave(t, 0.9) * 6 + j * 14, 0.92), d: 0.08 },
      still(THINGS.stand, 5, 0, 0.03, 1.12),
      ...man((t) => ({ x: -26, y: 14, lean: 9 + wave(t, 0.8) * 2, head: 14, near: [-46, -34], far: [-58, -40], nearLeg: [-92, 158], farLeg: [-88, 156] }), {
        near: (hand) => [{ art: THINGS.beads, m: (t, j) => { const h = hand(t, j); return at(h[4], h[5], wave(t, 1.2) * 5 + j * 30, 0.62); }, d: 0.05 }],
      }),
    ],
  },
  {
    chapter: "today",
    find: { x: 24, y: -4 },
    pieces: [
      ...ground(THINGS.tiles),
      still(THINGS.shop, 24, 0),
      { art: THINGS.helix, m: (t, j) => at(-52, 0, wave(t, 0.6) * 4 + j * 14, 1), d: 0.14 },
      still(THINGS.stool, -33, 0),
      still(THINGS.desk, -14, 0, 0.02, 1),
      still(THINGS.laptop, -15, 10.4, 0.03),
      ...man((t) => ({ x: -33, y: 6.4, lean: 8, head: 6, near: [-52 + wave(t, 9) * 3, -44], far: [-60 - wave(t, 8) * 3, -38], nearLeg: [-86, 84], farLeg: [-80, 80] })),
    ],
  },
  {
    chapter: "contact",
    find: { x: 34, y: -24 },
    pieces: [
      ...ground(THINGS.field),
      still(THINGS.tree, 46, 0, 0.05),
      ...man((t) => ({ x: -28, head: -12, far: [-118 + wave(t, 1.2) * 5, -14], near: [-2, -18] })),
      ...(["wing", "bird", "wing", "letter"] as const).map((k, i): Piece => ({
        art: THINGS[k],
        m: (t, j) => {
          const u = go(t, 0.3, 4);
          const fly = at(66 - u * 58, -34 + u * 14 + wave(t, 1.6) * 2 - Math.abs(j) * 10, -5, -1.05, 1.05);
          if (k === "bird") return fly;
          if (k === "letter") return mul(fly, at(9, 9, wave(t, 2) * 8));
          return mul(fly, at(i ? 1 : 3, -3, wave(t, 7) * 34 + 6, 1, 1));
        },
        d: 0.05,
      })),
    ],
  },
];

export const words: Record<Locale, Record<string, string>> = {
  en: {
    start: "Begin",
    next: "Next act",
    prev: "Previous act",
    again: "From the beginning",
    acts: "Acts",
    act: "Act {n} of {all}",
    lamp: "The lamp",
    lampHelp: "The lamp behind the cloth. Arrow keys move it.",
    near: "Lamp distance",
    hintMouse: "Move the mouse: the lamp behind the cloth follows it. Turn the wheel to bring the lamp closer to the figures. Bring it to the glimmer on the cloth, and the act begins.",
    hintShake: "Click the cloth to shake the figures.",
    hintTouch: "Drag on the cloth to carry the lamp behind it. Bring it to the glimmer, and the act begins.",
    hintTap: "Tap the cloth to shake the figures.",
  },
  ar: {
    start: "ابدأ العرض",
    next: "الفصل التالي",
    prev: "الفصل السابق",
    again: "من البداية",
    acts: "الفصول",
    act: "الفصل {n} من {all}",
    lamp: "المصباح",
    lampHelp: "المصباح خلف الستارة. حرّكه بالأسهم.",
    near: "بُعد المصباح",
    hintMouse: "حرّك الفأرة فيتبعها المصباح خلف الستارة، وأدِر العجلة لتقرّبه من الشخوص. خذه إلى البصيص على الستارة فيبدأ الفصل.",
    hintShake: "اضغط على الستارة لتهزّ الشخوص.",
    hintTouch: "اسحب إصبعك على الستارة لتحمل المصباح خلفها. خذه إلى البصيص فيبدأ الفصل.",
    hintTap: "المس الستارة لتهزّ الشخوص.",
  },
};
