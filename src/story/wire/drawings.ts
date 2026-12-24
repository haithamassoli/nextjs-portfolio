/* --------------------------------------------------------------------------
   Every picture here is one stroke. It enters on the left, draws, and leaves
   on the right without lifting; where a line has to be crossed twice the wire
   doubles back over itself. x runs -500..500, y is up, the ground is y = 0.
   -------------------------------------------------------------------------- */

export type Point = [x: number, y: number];

class Stroke {
  pts: Point[] = [[-480, 0]];
  get end() {
    return this.pts[this.pts.length - 1];
  }
  l(...p: number[]) {
    for (let i = 0; i < p.length; i += 2) this.pts.push([p[i], p[i + 1]]);
    return this;
  }
  h(x: number) {
    return this.l(x, this.end[1]);
  }
  v(y: number) {
    return this.l(this.end[0], y);
  }
  /** Cubic curves, six numbers each. */
  c(...p: number[]) {
    for (let i = 0; i < p.length; i += 6) {
      const [x0, y0] = this.end;
      const [x1, y1, x2, y2, x3, y3] = p.slice(i, i + 6);
      for (let k = 1; k <= 24; k++) {
        const t = k / 24;
        const u = 1 - t;
        this.pts.push([
          u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3,
          u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3,
        ]);
      }
    }
    return this;
  }
  /** An arc from the current point around a centre, in degrees. */
  arc(cx: number, cy: number, degrees: number, squash = 1) {
    const [x, y] = this.end;
    const r = Math.hypot(x - cx, (y - cy) / squash);
    const a0 = Math.atan2((y - cy) / squash, x - cx);
    const n = Math.max(8, Math.round(Math.abs(degrees) / 6));
    for (let k = 1; k <= n; k++) {
      const a = a0 + ((degrees * Math.PI) / 180) * (k / n);
      this.pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a) * squash]);
    }
    return this;
  }
  /** Go somewhere, then come back along the same wire. */
  detour(go: (s: this) => void) {
    const from = this.pts.length - 1;
    go(this);
    this.pts.push(...this.pts.slice(from, -1).reverse());
    return this;
  }
}

export type Bead = { at: Point; r: number; pinned?: boolean };
export type Drawing = {
  pts: Point[];
  beads: Bead[];
  /** How much of the wire wears its plastic sleeve; the ground on both sides if not said. */
  sleeve?: "all" | "none";
  /** How bright the room is. */
  light: number;
  /** How far it strays in depth. */
  depth: number;
  /** The wire stops at the last point instead of running on. */
  cut?: boolean;
};

const draw = (
  build: (s: Stroke) => Stroke,
  { beads = [], light = 1, depth = 1, cut, sleeve }: Partial<Omit<Drawing, "pts">> = {},
): Drawing => {
  const s = build(new Stroke());
  if (!cut) s.l(480, 0);
  return { pts: s.pts, beads, light, depth, cut, sleeve };
};

/** Haitham at his laptop, without a face, like the portrait on his site. */
const portrait = draw((s) =>
  s
    .h(-236)
    .c(-252, 70, -258, 140, -196, 176)
    .c(-160, 196, -116, 200, -104, 232)
    .c(-104, 252, -108, 262, -112, 276)
    .c(-150, 320, -146, 392, -92, 404)
    .c(-50, 418, 6, 418, 44, 408)
    .c(66, 376, 48, 350, 22, 346)
    .c(-6, 342, -36, 350, -52, 330)
    .c(-56, 318, -58, 312, -62, 304)
    .c(-84, 326, -100, 288, -68, 280)
    // The beard is the wire folded back and forth.
    .c(-68, 262, -62, 244, -44, 230)
    .c(-28, 218, 8, 218, 22, 232)
    .c(32, 246, 32, 268, 32, 288)
    .v(346)
    .v(284)
    .l(20, 236, 14, 282, 2, 228, -6, 274, -16, 226, -24, 268, -34, 232, -42, 274, -54, 246, -58, 292, -44, 230)
    .c(-30, 220, -14, 218, -6, 222)
    .c(-8, 214, -8, 206, -2, 200)
    .c(48, 176, 72, 150, 92, 104)
    .l(120, 62)
    .c(136, 40, 158, 40, 176, 26)
    .c(150, 14, 100, 16, 60, 30)
    .l(-60, 52)
    .c(-84, 60, -92, 90, -92, 128)
    .c(-92, 90, -96, 40, -110, 0)
    .h(196)
    .l(258, 196)
    .c(262, 206, 268, 208, 276, 208)
    .h(384)
    .c(394, 208, 396, 200, 392, 190)
    .l(330, 0),
);

/** Resistor, lamp, coil. */
const lamp = draw((s) => {
  s.h(-400).l(-385, 38, -355, -38, -325, 38, -295, -38, -265, 38, -235, -38, -220, 0).h(-44);
  s.v(64).l(44, 76, -44, 90, 44, 102, -44, 116);
  s.c(-44, 158, -132, 176, -132, 262).c(-132, 338, -74, 388, 0, 388);
  s.c(74, 388, 132, 338, 132, 262).c(132, 176, 44, 158, 44, 116);
  s.l(18, 116).v(190).l(46, 262, 24, 232, 10, 270, 0, 232, -10, 270, -24, 232, -46, 262, -18, 190).v(116);
  s.l(44, 102).v(0).h(214);
  for (let i = 0; i < 5; i++) s.c(262 + i * 34, 0, 266 + i * 34, 84, 232 + i * 34, 84).c(204 + i * 34, 84, 208 + i * 34, 0, 248 + i * 34, 0);
  return s;
});

/** Lectures over a screen. It never becomes a picture, from any side. */
const knot = draw(
  (s) => {
    s.h(-330);
    for (let i = 0; i <= 420; i++) {
      const t = i / 420;
      const a = t * Math.PI * 2;
      const grow = Math.sin(t * Math.PI) ** 0.35;
      s.l(
        -330 + 660 * t + grow * (190 * Math.sin(a * 7.3) + 95 * Math.sin(a * 12.1 + 1)),
        grow * (190 + 120 * Math.sin(a * 5.2 - 1.2) + 78 * Math.cos(a * 11.4)),
      );
    }
    return s.l(330, 0);
  },
  { sleeve: "all", depth: 1.5, light: 0.74 },
);

const pause = draw(
  (s) => {
    for (const x of [-120, 36]) {
      s.h(x + 20).c(x, 0, x, 8, x, 24).v(306).c(x, 336, x + 84, 336, x + 84, 306).v(24).c(x + 84, 8, x + 84, 0, x + 64, 0);
    }
    return s;
  },
  { sleeve: "all", depth: 0.7, light: 0.84 },
);

/** "I wrote a line": the knot pulled straight, bare from end to end. */
const line = draw((s) => s.l(480, 0), { sleeve: "none", depth: 0.12, light: 1.16 });

/** One of his first exercises was a clock. */
const clock = draw((s) => {
  s.h(-250).c(-262, 0, -262, 22, -246, 26).l(-196, 34).v(330).c(-196, 346, -190, 350, -176, 350);
  s.h(176).c(190, 350, 196, 346, 196, 330).v(34).h(0).v(88);
  s.arc(0, 196, 360).detour((d) => d.v(116)).arc(0, 196, 0);
  // Hands: up from the rim to the centre, out to ten past, back again.
  s.v(196).detour((d) => d.l(62, 232)).detour((d) => d.v(270));
  s.v(34).h(196).l(246, 26).c(262, 22, 262, 0, 250, 0).h(-250).h(250);
  return s;
});

const dashboard = draw((s) => {
  s.h(-70).c(-40, 0, -34, 20, -30, 62).h(-262).v(368).h(262).v(62);
  for (const [x, y] of [
    [206, 150],
    [112, 300],
    [18, 214],
    [-76, 254],
    [-170, 124],
  ])
    s.h(x).v(y).h(x - 50).v(62);
  s.h(30).c(34, 20, 40, 0, 70, 0);
  return s;
});

const cap = draw((s) =>
  s
    .h(-128)
    .v(168)
    .l(-256, 226, 0, 342, 256, 226, 0, 110, -128, 168)
    .v(60)
    .c(-90, 8, 90, 8, 128, 60)
    .v(168)
    .l(256, 226)
    .v(116)
    .c(236, 104, 236, 70, 246, 48)
    .l(256, 100, 262, 46, 268, 100, 280, 48)
    .c(284, 74, 276, 104, 258, 112)
    .c(300, 90, 300, 30, 330, 0),
);

const football = draw((s) => {
  s.h(-400).v(270).h(40).v(0);
  s.l(-22, 270, -84, 0, -148, 270, -212, 0, -274, 270, -338, 0, -400, 270);
  s.v(180).h(40).v(90).h(-400).v(0).h(240);
  const [cx, cy] = [240, 86];
  s.arc(cx, cy, 360);
  const at = (r: number, k: number): Point => {
    const a = -Math.PI / 2 - (k * Math.PI * 2) / 5;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };
  s.l(...at(36, 0));
  for (let k = 1; k <= 5; k++) {
    s.l(...at(36, k));
    if (k < 5) s.detour((d) => d.l(...at(84, k)));
  }
  return s.v(0);
});

/** A past paper, solved. */
const paper = draw((s) => {
  s.h(-150).v(232).detour((d) =>
    d
      .h(76)
      .c(96, 232, 96, 194, 76, 194)
      .h(-90)
      .c(-110, 194, -110, 156, -90, 156)
      .h(0)
      .l(24, 156, 62, 70, 172, 214),
  );
  s.v(330).c(-150, 346, -146, 350, -130, 350).h(70).l(150, 270, 70, 270).v(350).l(150, 270).v(0);
  return s;
});

/** Two glasses of tea and one phone between them. */
const tea = draw((s) => {
  const glass = (x: number) => {
    s.h(x - 52).c(x - 58, 60, x - 96, 100, x - 82, 186);
    s.h(x).detour((d) => d.c(x - 34, 226, x + 34, 256, x, 300, x - 24, 330, x + 14, 346, x, 372)).h(x + 82);
    s.c(x + 90, 160, x + 86, 146, x + 82, 134).detour((d) => d.c(x + 40, 122, x - 40, 146, x - 84, 134));
    s.c(x + 70, 90, x + 56, 50, x + 52, 0);
  };
  glass(-250);
  s.h(-62).v(196).c(-62, 212, -56, 218, -40, 218).h(40).c(56, 218, 62, 212, 62, 196).v(0);
  s.h(40).v(24).h(-40).v(192).h(40).v(24).v(0);
  glass(250);
  return s;
});

/** A bank message, and what is left of the salary. */
const coins = draw((s) => {
  s.h(-300).l(-262, 96).c(-340, 100, -384, 130, -384, 214);
  s.detour((d) => d.h(-300).v(248).h(-70).c(-50, 248, -50, 212, -70, 212).h(-282).c(-300, 212, -300, 176, -282, 176).h(-160));
  s.c(-384, 300, -320, 336, -230, 336).h(-130).c(-40, 336, 14, 300, 14, 214).c(14, 130, -40, 96, -130, 96);
  s.h(-206).l(-300, 0);
  const stack = (x: number, n: number) => {
    s.h(x + 62);
    for (let i = 0; i < n; i++) {
      const y = 16 + i * 30;
      s.l(x + 62, y).arc(x, y, 360, 0.24);
    }
    s.v(0);
  };
  stack(110, 3);
  stack(256, 6);
  stack(396, 4);
  return s;
});

/** A Quran on its stand. No text: the book is closed to decoration. */
const stand = draw((s) => {
  s.h(-170).c(-160, 20, -140, 30, -124, 40).l(0, 128, 196, 262);
  s.c(212, 274, 226, 268, 222, 250).l(196, 262);
  s.c(150, 316, 60, 312, 0, 252).c(-60, 312, -150, 316, -196, 262);
  s.l(-190, 292).c(-150, 344, -60, 340, 0, 280).c(60, 340, 150, 344, 190, 292).l(196, 262, 190, 292);
  s.c(150, 344, 60, 340, 0, 280).v(252).c(-60, 312, -150, 316, -196, 262);
  s.c(-226, 268, -226, 246, -210, 250).l(-196, 262, 0, 128, 124, 40).c(140, 30, 160, 20, 170, 0);
  return s;
});

/** Sound going in with everything, and coming out with the voice only. */
const quiet = draw((s) => {
  s.h(-430);
  const loud = [40, 120, 70, 210, 130, 290, 180, 340, 220, 300, 150, 250, 110, 180, 60];
  loud.forEach((a, i) => s.l(-420 + i * 24, i % 2 ? 0 : a, -408 + i * 24, i % 2 ? a : 0));
  s.l(-60, 0, -60, 330, 60, 330, 60, 0, -60, 0, 60, 0);
  for (let i = 0; i <= 90; i++) {
    const t = i / 90;
    s.l(70 + 340 * t, 60 * Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 9) ** 2);
  }
  return s;
});

/** An eye that chooses not to look. */
const eye = draw((s) => {
  s.h(-440).c(-350, 0, -370, 200, -262, 210);
  const lid = (t: number): Point => [-262 + 524 * t, 210 - 128 * Math.sin(t * Math.PI)];
  for (let k = 1; k <= 48; k++) {
    s.l(...lid(k / 48));
    if (k % 8 === 0 && k < 48) {
      const [x, y] = lid(k / 48);
      s.detour((d) => d.l(x * 1.24, y - 66 + Math.abs(x) * 0.09));
    }
  }
  s.c(210, 330, 100, 372, 0, 372).c(-100, 372, -210, 330, -262, 210).c(-210, 330, -100, 372, 0, 372);
  s.c(100, 372, 210, 330, 262, 210).c(370, 200, 350, 0, 440, 0);
  return s;
});

const beadLoop = (k: number, n: number): Point => {
  const a = -Math.PI / 2 + (k / n) * Math.PI * 2;
  return [158 * Math.cos(a) * (1 + 0.1 * Math.sin(a)), 226 + 158 * Math.sin(a)];
};
/** Thirty-three beads and the wire they hang on. */
const beads = draw(
  (s) => {
    s.h(-60).c(-20, 0, 0, 20, 0, 68);
    for (let k = 1; k <= 132; k++) s.l(...beadLoop(k, 132));
    s.c(0, 20, 20, 0, 60, 0);
    return s;
  },
  {
    depth: 0.8,
    beads: [
      ...Array.from({ length: 33 }, (_, k) => ({ at: beadLoop(k + 0.5, 33), r: 13 })),
      { at: [0, 46] as Point, r: 17 },
    ],
  },
);

const shop = draw((s) => {
  s.h(-190).h(-120).v(168).h(-10).v(0).detour((d) => d.v(84).h(-26)).h(-190).v(230);
  s.h(-236).l(-196, 344).h(196).l(236, 230);
  for (let i = 0; i < 6; i++) s.arc(236 - 39.33 - i * 78.67, 230, -180);
  s.h(190).v(0);
  s.h(146).v(70).h(36).v(168).h(146).v(70).v(0);
  return s;
});

/**
 * هيثم, built from the left because the wire comes from there. All four letters
 * join, so the name really is one line, and the wire ends where the name begins.
 */
const name = draw(
  (s) =>
    s
      .h(-470)
      .c(-420, 0, -420, 90, -370, 90)
      .h(-290)
      .c(-300, 150, -286, 226, -226, 226)
      .c(-166, 226, -152, 150, -166, 90)
      .h(-290)
      .h(-6)
      .detour((d) => d.v(230))
      .h(156)
      .detour((d) => d.v(230))
      .h(292)
      .c(262, 214, 330, 290, 446, 290)
      .v(80)
      .c(446, -4, 292, -8, 292, 82)
      .v(90)
      .h(446),
  {
    sleeve: "none",
    depth: 0.8,
    cut: true,
    beads: [
      { at: [-50, 306], r: 19, pinned: true },
      { at: [38, 306], r: 19, pinned: true },
      { at: [-6, 380], r: 19, pinned: true },
      { at: [114, 14], r: 19, pinned: true },
      { at: [198, 14], r: 19, pinned: true },
    ],
  },
);

export const DRAWINGS = {
  portrait,
  lamp,
  knot,
  pause,
  line,
  clock,
  dashboard,
  cap,
  football,
  paper,
  tea,
  coins,
  stand,
  quiet,
  eye,
  beads,
  shop,
  name,
};
export type DrawingId = keyof typeof DRAWINGS;

/** For the page without WebGL: the same picture as an SVG path. */
export const svgPath = (id: DrawingId) =>
  DRAWINGS[id].pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(0)} ${(-y).toFixed(0)}`).join("");
