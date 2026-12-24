/* --------------------------------------------------------------------------
   Leather figures, drawn the way they were cut: dyed hide, a dark edge, and
   rows of punched holes that let the lamp through. White is a hole. Units are
   stage units: the ground is y = 34 and up is minus.
   -------------------------------------------------------------------------- */

export type Art = { box: [x: number, y: number, w: number, h: number]; svg: string };

const DARK = "#1d110a";
const HOLE = "#fffaf0";
export const DYE = {
  red: "#c22d20",
  wine: "#8a2230",
  blue: "#3a78c4",
  green: "#3f9450",
  amber: "#e8a033",
  brown: "#8a5527",
  skin: "#d99c62",
  sand: "#f0cd8a",
  dark: DARK,
};
type Dye = keyof typeof DYE;

const p = (d: string, dye: Dye, w = 0.7) =>
  `<path d="${d}" fill="${DYE[dye]}" stroke="${DARK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const ink = (d: string, w = 0.7, color = DARK) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const cut = (d: string) => `<path d="${d}" fill="${HOLE}"/>`;
const c = (x: number, y: number, r: number, dye: Dye, w = 0.7) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${DYE[dye]}" stroke="${DARK}" stroke-width="${w}"/>`;
const hole = (x: number, y: number, r = 0.4) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}" fill="${HOLE}"/>`;
const many = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");
/** A row of punched holes. */
const row = (x0: number, y0: number, x1: number, y1: number, n: number, r = 0.4) =>
  many(n, (i) => hole(x0 + ((x1 - x0) * i) / (n - 1), y0 + ((y1 - y0) * i) / (n - 1), r));
const ring = (x: number, y: number, R: number, n: number, r = 0.4) =>
  many(n, (i) => hole(x + R * Math.cos((i / n) * 6.2832), y + R * Math.sin((i / n) * 6.2832), r));
/** The eight-pointed star: two squares, one turned. */
const star = (x: number, y: number, r: number, fill = HOLE, stroke = "none") => {
  const pts = many(16, (i) => {
    const R = i % 2 ? r * 0.765 : r;
    const a = (i * Math.PI) / 8;
    return `${(x + R * Math.cos(a)).toFixed(2)},${(y + R * Math.sin(a)).toFixed(2)} `;
  });
  return `<polygon points="${pts}" fill="${fill}" stroke="${stroke}" stroke-width=".6"/>`;
};
const diamond = (x: number, y: number, w: number, h: number) => cut(`M${x} ${y - h}L${x + w} ${y}L${x} ${y + h}L${x - w} ${y}Z`);
const g = (x: number, y: number, inner: string, s = 1, turn = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${inner}</g>`;

const art = (box: Art["box"], ...svg: string[]): Art => ({ box, svg: svg.join("") });

/* ---- The man: nine pieces on eight pins. Each part hangs from (0, 0). ---- */

const pin = c(0, 0, 0.7, "dark", 0);

export const BODY = {
  torso: art(
    [-9, -22, 18, 31],
    p("M-2.4 -20Q-7 -19 -7 -13L-6 -2L-8 7.5Q0 9.6 8 7.5L6 -2L6.4 -13Q6.2 -19 2.4 -20Z", "red"),
    p("M-6.2 -3.4H6.1L6.4 -0.4H-6.4Z", "amber", 0.5),
    row(-5, -1.9, 5, -1.9, 7, 0.42),
    ink("M0.6 -19.5V-3.6", 0.5),
    row(2.2, -17, 2.2, -5.6, 6, 0.36),
    row(-1, -17, -1, -5.6, 6, 0.36),
    star(-3.7, -11.6, 1.7),
    star(4.2, -11.6, 1.3),
    many(6, (i) => diamond(-5.6 + i * 2.25, 4.9, 0.62, 1.5)),
    row(-5.6, 2, 5.6, 2, 9, 0.32),
  ),
  head: art(
    [-7, -14.5, 14, 17],
    p("M-2 1.4L-2.2 -2.4H2.6L2.4 1.4Z", "skin", 0.5),
    p("M-3.6 -3Q-4.6 -11 1 -11.4Q4.4 -11 4.3 -7.8L5.7 -5.3L4.4 -4.8L4.4 -2.6L0 -1.2Z", "skin"),
    `<path d="M4.6 -4.2L4.9 -1.4Q3.6 2.4 0.4 1.1Q-2.4 -0.6 -1.8 -5.4L-0.6 -5.6Q0 -3.4 1.6 -3.6Z" fill="${DARK}"/>`,
    `<path d="M4.6 -8.9Q4.2 -13.4 -0.6 -13.2Q-5.8 -12.8 -4.7 -5.6L-3 -3.2L-1.7 -5.2L-1.4 -8.4Q1.6 -8.2 4.6 -8.9Z" fill="${DARK}"/>`,
    row(-3.7, -8.2, 1.6, -10.9, 4, 0.34),
    hole(1.4, -1.2, 0.34),
    hole(3, -1.5, 0.34),
  ),
  armUpper: art(
    [-3, -2.5, 6, 14],
    p("M-2.1 -0.8Q0 -2.4 2.1 -0.8L1.8 9.6Q0 11 -1.8 9.6Z", "red"),
    row(0, 2.4, 0, 7.4, 3, 0.4),
    pin,
  ),
  armLower: art(
    [-3, -2.5, 6.6, 16],
    p("M-1.7 -0.8Q0 -2 1.7 -0.8L1.4 6.6H-1.4Z", "red"),
    p("M-1.7 6H1.7V7.9H-1.7Z", "amber", 0.5),
    p("M-1.2 8H1.2L2.2 10.6L1.4 12.6Q-0.6 13 -1.3 11.4Z", "skin", 0.5),
    pin,
  ),
  legUpper: art(
    [-3.6, -2, 7.2, 14],
    p("M-2.7 -1H2.7L2.2 10.3Q0 11.6 -2.2 10.3Z", "blue"),
    row(0, 2, 0, 8, 4, 0.36),
    pin,
  ),
  legLower: art(
    [-3.4, -2, 10, 15.5],
    p("M-2.2 -0.8Q0 -2.2 2.2 -0.8L1.6 9H-1.6Z", "blue"),
    `<path d="M-1.9 8.6H1.9L5.6 11.4Q6 12.8 4.8 12.8H-1.9Z" fill="${DARK}"/>`,
    row(-0.9, 7.6, 0.9, 7.6, 3, 0.26),
    pin,
  ),
  cap: art(
    [-7.5, -17.5, 16, 10],
    p("M-4.4 -9.4L-4 -12.6H4.2L4.6 -9.4Q0 -8 -4.4 -9.4Z", "dark"),
    p("M-7 -12.8L0 -16.6L7.4 -12.8L0 -10.2Z", "wine"),
    ink("M0 -13.4L-5.6 -11.8V-8.4", 0.5, DYE.amber),
  ),
} satisfies Record<string, Art>;

/* ---- Things ---- */

const paper = (w: number, h: number, dye: Dye = "sand") =>
  p(`M${-w} ${-h}H${w}V${h}H${-w}Z`, dye) + many(4, (i) => ink(`M${-w * 0.65} ${-h * 0.55 + i * h * 0.36}H${w * (i % 2 ? 0.3 : 0.65)}`, 0.5));

const bar = (dye: Dye, pattern: (i: number) => string) =>
  art([-96, 33, 192, 9], p("M-99 34H99V41H-99Z", dye), many(32, (i) => g(-93 + i * 6, 37.5, pattern(i))));

const cypress = (dye: Dye, h: number) =>
  p(`M-0.9 ${h * 0.02}V${-h * 0.12}H0.9V${h * 0.02}Z`, "brown") +
  p(`M0 ${-h}Q${h * 0.2} ${-h * 0.42} ${h * 0.13} ${-h * 0.12}Q0 ${-h * 0.06} ${-h * 0.13} ${-h * 0.12}Q${-h * 0.2} ${-h * 0.42} 0 ${-h}Z`, dye) +
  many(5, (i) => diamond(0, -h * (0.24 + i * 0.13), 0.7, 1.7));

export const THINGS = {
  earth: bar("brown", () => cut("M-2 1.8L0 -1.8L2 1.8Z")),
  field: bar("green", () => diamond(0, 0, 1.2, 2)),
  tiles: bar("blue", () => star(0, 0, 2)),
  rug: bar("wine", (i) => (i % 2 ? diamond(0, 0, 1.8, 2.2) : star(0, 0, 1.7, DYE.amber, DARK))),

  /* open */
  lantern: art(
    [-7, -3, 14, 25],
    ink("M0 -2V2", 0.8),
    p("M-3 5L0 1L3 5Z", "amber"),
    p("M-4.4 5H4.4L5.6 8V15L4 18.4H-4L-5.6 15V8Z", "amber"),
    cut("M-3.6 8H-1V15H-3.6ZM1 8H3.6V15H1Z"),
    star(0, 11.4, 1.8, DYE.red, DARK),
    p("M-2.6 18.4H2.6L1.4 20.8H-1.4Z", "red"),
    row(-3, 6.5, 3, 6.5, 5, 0.34),
    row(-3, 16.7, 3, 16.7, 5, 0.34),
  ),
  sun: art(
    [-19, -19, 38, 38],
    star(0, 0, 18, DYE.blue, DARK),
    star(0, 0, 14.6, DYE.amber, DARK),
    ring(0, 0, 15.6, 32, 0.45),
    star(0, 0, 10.4, DYE.red, DARK),
    ring(0, 0, 9, 16, 0.5),
    star(0, 0, 6),
    star(0, 0, 3.2, DYE.blue, DARK),
  ),

  /* student */
  bulb: art(
    [-15, -36, 30, 72],
    p("M-4.6 13.4H4.6V21.4H-4.6Z", "brown"),
    many(3, (i) => ink(`M-4.8 ${15.4 + i * 2.2}L4.8 ${14.4 + i * 2.2}`, 0.6, HOLE)),
    `<path d="M-4.8 13.4Q-5 8 -9.6 3.4A13.4 13.4 0 1 1 9.6 3.4Q5 8 4.8 13.4Z" fill="${HOLE}" stroke="${DARK}" stroke-width="1"/>`,
    ink("M-3 13V1L-5.6 -4L-2.4 -1L0 -5L2.4 -1L5.6 -4L3 1V13", 0.8),
    p("M-7 21.4H7V24.4H-7Z", "dark"),
    p("M-10 24.4H10V34H-10Z", "green"),
    star(-5.4, 29.2, 2.4),
    star(0, 29.2, 2.4),
    star(5.4, 29.2, 2.4),
  ),
  /** The dye that keeps the bulb dark until the switch closes. */
  bulbOff: art(
    [-15, -22, 30, 37],
    `<path d="M-4.6 13Q-4.8 8 -9.4 3.2A13 13 0 1 1 9.4 3.2Q4.8 8 4.6 13Z" fill="#7b5a34"/>`,
  ),
  rays: art(
    [-28, -34, 56, 44],
    many(9, (i) => {
      const a = Math.PI + (i * Math.PI) / 8;
      const [x, y] = [Math.cos(a), Math.sin(a)];
      return ink(`M${x * 18} ${y * 18 - 5}L${x * (i % 2 ? 22 : 25)} ${y * (i % 2 ? 22 : 25) - 5}`, 1.3, DYE.red);
    }),
  ),
  pylon: art(
    [-20, -46, 40, 81],
    ink("M-9 34L-2.6 -26V-44L0 -46L2.6 -44V-26L9 34M-17 -30H17M-13 -38H13M-17 -30L-2.6 -34M17 -30L2.6 -34", 1.1),
    ink("M-8.2 26L6.6 12L-5.6 1L4.2 -11L-3.2 -20M8.2 26L-6.6 12L5.6 1L-4.2 -11L3.2 -20M-2.6 -26H2.6", 0.8),
    [-16, -8, 8, 16].map((x) => p(`M${x - 1} -30H${x + 1}V-25.6H${x - 1}Z`, "red", 0.4)).join(""),
  ),
  bench: art(
    [-17, 7, 36, 28],
    p("M-16 14H18V17.4H-16Z", "brown"),
    row(-14, 15.7, 16, 15.7, 14, 0.42),
    p("M-13 17.4H-9.6V34H-13ZM11.6 17.4H15V34H11.6Z", "brown"),
    p("M-10 9H-2V14H-10Z", "blue"),
    row(-8.6, 11.5, -3.4, 11.5, 4, 0.6),
    c(8, 13.4, 1, "dark"),
    c(13.6, 13.4, 1, "dark"),
  ),
  lever: art([-1.8, -9, 3.6, 11], ink("M0 0V-6", 1.1), c(0, -7, 1.3, "red"), pin),
  wires: art([-40, 12, 80, 24], ink("M-22 13Q-10 34 2 31T30 32", 1, DYE.wine)),

  /* tangle */
  desk: art(
    [-13, 11, 28, 24],
    p("M-12 12H14V15H-12Z", "brown"),
    row(-10, 13.5, 12, 13.5, 11, 0.4),
    p("M9 15H12V34H9ZM-9 15H-6V34H-9Z", "brown"),
  ),
  stool: art([-7, 19, 14, 16], p("M-6 20H6V23H-6Z", "wine"), p("M-4.6 23H-2.4L-3.4 34H-5.6ZM2.4 23H4.6L5.6 34H3.4Z", "brown"), row(-4, 21.5, 4, 21.5, 5, 0.4)),
  monitor: art(
    [-17, -20, 34, 33],
    p("M-16 -19H16V5H-16Z", "dark"),
    `<path d="M-14 -17H14V3H-14Z" fill="${DYE.sand}"/>`,
    ink("M-7.4 -13Q-9.4 -16 -10.4 -12.4L-11 -1.6Q-12 2 -13.4 -0.6", 1),
    ink("M-8 -9L-4 -3M-4 -9L-8 -3M-2.6 -10Q-1 -12.4 -0.2 -10.6L-2.8 -7.6H0.4M6 -11V-3M6 -4.4Q1.8 -2 2 -5.6T6 -6.6M8 -8L12 -3M12 -8L8 -3", 0.9),
    p("M5.6 -16H13V-12H5.6Z", "blue", 0.4),
    p("M-2 5H2V9H-2Z", "dark"),
    p("M-7 9H7V12H-7Z", "dark"),
  ),
  sheet: art([-7, -9, 14, 18], paper(6, 8), p("M1.6 3.6H5V6.4H1.6Z", "red", 0.4)),
  knot: art(
    [-26, -19, 52, 38],
    ink("M-25 4C-8 -20 8 -22 12 -6S-14 16 -12 -2S14 -20 18 -2S-2 20 -6 6S16 -14 6 -12S-22 0 -14 10S22 14 25 -8", 1.2, DYE.wine),
    ink("M-22 -10C-4 6 4 16 14 10S20 -14 4 -8S-18 -2 -4 4S24 4 22 14", 1.1, DYE.blue),
  ),

  /* first */
  wheel: art(
    [-27, -27, 54, 54],
    many(16, (i) => g(0, 0, p("M-2.4 -26H2.4L3 -21H-3Z", "brown", 0.6), 1, i * 22.5)),
    c(0, 0, 22.4, "blue"),
    ring(0, 0, 20.4, 40, 0.5),
    c(0, 0, 18.4, "sand"),
    many(12, (i) => g(0, 0, i % 3 ? ink("M0 -16.4V-14.4", 0.9) : p("M-0.9 -17H0.9V-13H-0.9Z", "red", 0.3), 1, i * 30)),
    star(0, 0, 9, DYE.amber, DARK),
    ring(0, 0, 6.6, 16, 0.42),
  ),
  hour: art([-1.6, -10.6, 3.2, 12.6], p("M-1.2 0L0 -10L1.2 0Z", "dark", 0.3)),
  minute: art([-1.6, -16.6, 3.2, 19], p("M-1 0L0 -16L1 0Z", "red", 0.4), c(0, 0, 1.5, "dark")),
  bracketL: art([-9, -17, 18, 34], p("M6 -16L8 -11L-1.4 0L8 11L6 16L-8 1.6V-1.6Z", "red"), row(4.6, -11.4, -4.4, -0.8, 7, 0.55), row(4.6, 11.4, -4.4, 0.8, 7, 0.55)),
  bracketR: art([-9, -17, 18, 34], p("M-6 -16L-8 -11L1.4 0L-8 11L-6 16L8 1.6V-1.6Z", "red"), row(-4.6, -11.4, 4.4, -0.8, 7, 0.55), row(-4.6, 11.4, 4.4, 0.8, 7, 0.55)),

  /* work: the ship */
  ship: art(
    [-52, -58, 108, 84],
    p("M-1.2 10V-54H1.2V10Z", "brown"),
    p("M1.2 -53L15 -49L1.2 -45Z", "red"),
    p("M-26 -42H27Q20 -22 28 -4H-27Q-20 -22 -26 -42Z", "sand"),
    ink("M-28 -42H29M-29 -4H30", 1.2),
    many(6, (i) => p(`M${-18 + i * 6.6} -9V${-9 - [7, 11, 9, 16, 14, 22][i]}h4.4V-9Z`, (["blue", "blue", "green", "blue", "green", "red"] as Dye[])[i], 0.5) + diamond(-15.8 + i * 6.6, -12.4, 0.6, 1.2)),
    row(-21, -39, 22, -39, 18, 0.45),
    ink("M-28 -42L-42 9M29 -42L46 5M0 -54L-46 8M0 -54L52 0", 0.5),
    p("M-48 6Q-46 24 -28 24H28Q46 22 53 -3L46 0Q42 9 34 9H-34Q-42 9 -44 2Z", "wine"),
    many(11, (i) => star(-32 + i * 6.4, 14.6, 1.9)),
    ink("M-45 11.4Q-42 11.6 -36 11.6H36Q42 11 46 7M-40 18.6H39", 0.6),
    row(-36, 20.8, 34, 20.8, 24, 0.36),
  ),
  mates: art(
    [-24, -20, 48, 31],
    [-16, -5.4, 6, 17]
      .map((x, i) =>
        g(x, 10,
          p("M-3.4 0V-9Q-3.4 -13 0 -13T3.4 -9V0Z", (["blue", "green", "amber", "blue"] as Dye[])[i]) +
            row(-1.8, -8, 1.8, -8, 3, 0.36) + row(-1.8, -4.6, 1.8, -4.6, 3, 0.36) +
            p("M-1.9 -13Q-2.6 -18 0.6 -18.2Q2.6 -18 2.4 -16L3 -14.8L2.2 -14.2V-13Z", "skin", 0.5) +
            `<path d="M2.6 -16.6Q2.4 -19.4 -0.2 -19.2Q-3 -19 -2.3 -14.8L-1 -14.2L-0.8 -16.8Z" fill="${DARK}"/>`),
      )
      .join(""),
  ),
  waves: art(
    [-100, 18, 200, 24],
    `<path d="M-110 44V27${many(22, (i) => `Q${-105 + i * 10} 19 ${-100 + i * 10} 27`)}V44Z" fill="${DYE.blue}" stroke="${DARK}" stroke-width=".7"/>`,
    many(20, (i) => ink(`M${-99 + i * 10} 31Q${-95 + i * 10} 26 ${-91 + i * 10} 31`, 0.9, HOLE)),
    many(40, (i) => hole(-97.5 + i * 5, 36, 0.5)),
  ),
  fish: art([-8, -5, 17, 10], p("M-7 0Q-1 -5.4 4 0L8 -3.4V3.4L4 0Q-1 5.4 -7 0Z", "amber"), hole(-4, -0.6, 0.5), row(-1.6, 0, 2, 0, 3, 0.45)),

  /* return: the gate */
  gate: art(
    [-34, -60, 68, 95],
    p("M-31 34V-14H31V34Z", "sand"),
    // A gable with an open book: a university, not a palace.
    p("M-30 -14L0 -42L30 -14Z", "green"),
    row(-22, -17, 22, -17, 15, 0.5),
    row(-22, -18.6, -2, -37.4, 9, 0.5),
    row(22, -18.6, 2, -37.4, 9, 0.5),
    p("M0 -28Q-5 -32 -12 -29.6V-20.4Q-5 -22.8 0 -19Q5 -22.8 12 -20.4V-29.6Q5 -32 0 -28Z", "sand"),
    ink("M0 -28V-19M-9.6 -27Q-5 -28.4 -2 -25.8M9.6 -27Q5 -28.4 2 -25.8M-9.6 -24Q-5 -25.4 -2 -22.8M9.6 -24Q5 -25.4 2 -22.8", 0.5),
    p("M-34 -14H34V-9H-34Z", "blue"),
    many(13, (i) => star(-30 + i * 5, -11.5, 1.7)),
    p("M-16 34V6Q-16 -5 0 -7.6Q16 -5 16 6V34Z", "wine"),
    `<path d="M-11.4 34V8Q-11.4 0.4 0 -1.8Q11.4 0.4 11.4 8V34Z" fill="${HOLE}" stroke="${DARK}" stroke-width=".7"/>`,
    ring(0, 9, 13.6, 26, 0.5),
    [-23.5, 23.5].map((x) => `<path d="M${x - 4} 16V6Q${x - 4} 1 ${x} 0Q${x + 4} 1 ${x + 4} 6V16Z" fill="${DYE.blue}" stroke="${DARK}" stroke-width=".7"/>` + diamond(x, 8.4, 2, 5) + star(x, 25, 3.4, DYE.red, DARK)).join(""),
  ),
  tower: art(
    [-8, -56, 16, 91],
    p("M-5 34V-34H5V34Z", "sand"),
    p("M-7 -34H7V-38H-7Z", "blue"),
    p("M-7 -38V-42H-4.2V-38ZM-1.4 -38V-42H1.4V-38ZM4.2 -38V-42H7V-38Z", "blue"),
    ink("M0 -42V-55", 0.8),
    p("M0 -55H8L6 -52.4L8 -49.8H0Z", "red"),
    many(5, (i) => diamond(0, -26 + i * 12, 1.8, 3.6)),
    row(-5, -36, 5, -36, 6, 0.45),
  ),
  trees: art([-14, -42, 28, 77], g(-5, 34, cypress("green", 44)), g(7, 34, cypress("green", 30))),
  book: art([-5, -4, 10, 8], p("M-4.4 -3H4.4V3H-4.4Z", "blue"), star(0, 0, 1.7), ink("M-3.4 -3V3", 0.5)),

  /* people */
  goal: art(
    [-20, -12, 40, 47],
    ink("M-15 34V-9H17V34", 1.7, DARK),
    many(8, (i) => ink(`M${-11 + i * 4} -8V33`, 0.45)),
    many(9, (i) => ink(`M-14 ${-4 + i * 4.4}H16`, 0.45)),
  ),
  ball: art([-5.4, -5.4, 10.8, 10.8], c(0, 0, 4.8, "sand", 0.8), p("M0 -2.2L2.1 -0.7L1.3 1.8H-1.3L-2.1 -0.7Z", "dark"), ink("M0 -2.2V-4.6M2.1 -0.7L4.4 -1.5M1.3 1.8L2.8 3.8M-1.3 1.8L-2.8 3.8M-2.1 -0.7L-4.4 -1.5", 0.6)),
  flood: art(
    [-12, -52, 24, 87],
    p("M-1.2 34V-36H1.2V34Z", "dark"),
    p("M-10 -50H10V-36H-10Z", "dark"),
    many(8, (i) => hole(-7 + (i % 4) * 4.7, i < 4 ? -46 : -40, 1.7)),
  ),
  phone: art([-7, -11, 14, 22], p("M-6 -10H6V10H-6Z", "dark"), many(6, (i) => p(`M${-4.4 + (i % 2) * 4.6} ${-7 + Math.floor(i / 2) * 5}h4v3.8h-4Z`, i === 3 ? "red" : "green", 0.3))),

  tray: art(
    [-23, 8, 46, 27],
    p("M-22 16Q0 21 22 16L19 20H-19Z", "amber"),
    row(-16, 18.4, 16, 18.4, 13, 0.4),
    p("M-3 20H3L6 34H-6Z", "brown"),
    many(3, (i) => diamond(0, 23.4 + i * 3.6, 1, 1.5)),
  ),
  tea: art(
    [-6, -14, 12, 16],
    p("M-4.4 -11H4.4L3 -5L4.2 1H-4.2L-3 -5Z", "sand"),
    `<path d="M-3.8 -8.4H3.8L2.6 -5L3.6 0.4H-3.6L-2.6 -5Z" fill="${DYE.red}"/>`,
    row(-2.4, -9.7, 2.4, -9.7, 4, 0.34),
  ),
  steam: art([-3, -12, 6, 13], ink("M0 0C-3 -3 3 -6 0 -11", 0.9, DYE.brown)),
  jar: art(
    [-11, 2, 22, 33],
    p("M-9 10Q-10 34 -7 34H7Q10 34 9 10L6 6H-6Z", "blue"),
    p("M-7 3H7V6.6H-7Z", "amber"),
    star(0, 20, 5),
    row(-6, 30, 6, 30, 7, 0.5),
    row(-6.6, 11, 6.6, 11, 8, 0.45),
  ),
  coin: art([-4, -4, 8, 8], c(0, 0, 3.4, "amber"), star(0, 0, 1.9)),
  notice: art(
    [-15, -22, 30, 44],
    p("M-13 -20H13V20H-13Z", "sand"),
    p("M-14.4 -21.4H14.4V-17.4H-14.4ZM-14.4 17.4H14.4V21.4H-14.4Z", "green"),
    row(-12, -19.4, 12, -19.4, 10, 0.4),
    row(-12, 19.4, 12, 19.4, 10, 0.4),
    many(5, (i) => ink(`M${i % 2 ? -4 : -9} ${-12 + i * 3.6}H9`, 0.7)),
    ink("M-6 10L-2 14L7 6.4", 1.7, DYE.red),
  ),

  /* self */
  stand: art(
    [-15, 4, 30, 31],
    p("M-12 34L8 12L11 14L-8 34ZM12 34L-8 12L-11 14L8 34Z", "brown"),
    row(-7.6, 30.6, 7, 14.4, 8, 0.42),
    row(7.6, 30.6, -7, 14.4, 8, 0.42),
    p("M0 11Q-6 5.6 -14 8.4L-11.6 14.4Q-5 11.6 0 15.6Q5 11.6 11.6 14.4L14 8.4Q6 5.6 0 11Z", "sand"),
    ink("M0 11V15.6M-11 9.6Q-6 8 -1.8 11.2M11 9.6Q6 8 1.8 11.2M-10.4 11.4Q-5.8 9.8 -1.8 13M10.4 11.4Q5.8 9.8 1.8 13", 0.4),
  ),
  fanous: art(
    [-15, -4, 30, 60],
    ink("M0 -3V4", 1),
    p("M-6 10Q-6 4 0 3Q6 4 6 10Z", "amber"),
    p("M-11 10H11V14H-11Z", "wine"),
    row(-9, 12, 9, 12, 9, 0.5),
    p("M-11 14H11L13.4 24V34L10 42H-10L-13.4 34V24Z", "green"),
    star(0, 28, 9.4),
    star(0, 28, 6.4, DYE.red, DARK),
    star(0, 28, 3.4),
    [-1, 1].map((k) => diamond(k * 10.4, 28, 1.6, 5) + star(k * 7.4, 18, 1.7) + star(k * 7.4, 38, 1.7)).join(""),
    p("M-7 42H7L4 48H-4Z", "amber"),
    ink("M0 48V54", 0.8),
    c(0, 52, 1.6, "red"),
  ),
  beads: art(
    [-10, -3, 20, 33],
    many(22, (i) => {
      const a = (i / 22) * 6.2832;
      return c(Math.sin(a) * 7.4, 9.6 - Math.cos(a) * 10, 1.15, i % 11 ? "brown" : "red", 0.4);
    }),
    ink("M0 19.6V24", 0.7),
    p("M-1.6 23H1.6L2.6 28.6H-2.6Z", "red", 0.5),
  ),
  arch: art(
    [-62, -52, 124, 87],
    `<path fill-rule="evenodd" d="M-60 34V-50H60V34H51V-8Q51 -34 0 -42Q-51 -34 -51 -8V34Z" fill="${DYE.blue}" stroke="${DARK}" stroke-width=".8"/>`,
    many(9, (i) => star(-55.5, 28 - i * 7.6, 2.4) + star(55.5, 28 - i * 7.6, 2.4)),
    many(7, (i) => star(-51 + i * 7, -45.5, 2.4) + star(51 - i * 7, -45.5, 2.4)),
    star(0, -46.4, 2.6, DYE.amber, DARK),
    star(-44, -35, 5, DYE.red, DARK),
    star(44, -35, 5, DYE.red, DARK),
    star(-44, -35, 2.6),
    star(44, -35, 2.6),
  ),

  /* today */
  shop: art(
    [-33, -42, 66, 77],
    p("M-29 34V-18H29V34Z", "sand"),
    p("M-27 -40H27V-29H-27Z", "wine"),
    many(7, (i) => star(-21 + i * 7, -34.5, 2.7)),
    many(8, (i) => p(`M${-32 + i * 8} -29H${-24 + i * 8}V-17Q${-28 + i * 8} -11 ${-32 + i * 8} -17Z`, i % 2 ? "sand" : "red", 0.6) + (i % 2 ? "" : row(-28 + i * 8, -26, -28 + i * 8, -18, 3, 0.5))),
    p("M7 34V6Q7 -4 15 -6Q23 -4 23 6V34Z", "blue"),
    many(3, (i) => diamond(15, 6 + i * 9, 2, 3.6)),
    `<path d="M-24 14V-6H1V14Z" fill="${HOLE}" stroke="${DARK}" stroke-width=".8"/>`,
    ink("M-24 4H1", 0.8),
    p("M-20 3.6V-1.4H-15V3.6Z", "green", 0.5) + p("M-10.6 3.6L-9.4 -3.4H-6.6L-5.4 3.6Z", "red", 0.5) + c(-1.6, 1.4, 2, "amber", 0.5),
    p("M-21 13.6L-17.4 7L-14 13.6Z", "blue", 0.5) + c(-9, 11, 2.4, "red", 0.5) + p("M-5 13.6V8H-1V13.6Z", "amber", 0.5),
    p("M-25 14H2V18H-25Z", "brown"),
    row(-22, 16, -1, 16, 9, 0.45),
    many(4, (i) => star(-20 + i * 6, 26, 2.3)),
  ),
  helix: art(
    [-8, -36, 16, 66],
    many(12, (i) => {
      const y = -32 + i * 5.2;
      const w = 5.6 * Math.cos(i * 0.62);
      return ink(`M${-w} ${y}H${w}`, 0.9, i % 2 ? DYE.green : DYE.blue);
    }),
    [1, -1].map((k) => ink(`M${many(48, (i) => `${i ? "L" : ""}${(k * 5.6 * Math.cos((i / 4) * 0.596)).toFixed(2)} ${(-32 + i * 1.25).toFixed(2)}`)}`, 1.5, k > 0 ? DYE.red : DARK)).join(""),
  ),
  laptop: art([-9, -10, 18, 12], p("M-3 0L1 -9H8.4L5 0Z", "dark"), p("M-8 0H6V1.6H-8Z", "dark"), star(3, -4.6, 1.5)),

  /* contact */
  bird: art(
    [-15, -8, 32, 17],
    p("M-14 2L-5 -1Q0 -6 7 -4.4Q9 -8 12 -5.6L16 -4L12.2 -2.8Q9 5 0 5Q-6 5 -14 2Z", "amber"),
    p("M8 -6.4L5.6 -7.6L9.6 -7.2Z", "red", 0.4),
    hole(11, -4.4, 0.5),
    row(-3, 1.6, 5, 1.6, 5, 0.46),
    ink("M-13 2L-7 1.6M-13 3L-6 3.2", 0.4),
  ),
  wing: art([-10, -15, 15, 17], p("M2 1Q-9 -4 -9 -14Q-2 -12 3 -1Z", "wine"), row(-6.6, -10.4, 0, -2.4, 5, 0.46)),
  letter: art([-6, -4.5, 12, 9], p("M-5 -3.4H5V3.4H-5Z", "sand"), ink("M-5 -3.4L0 0.8L5 -3.4", 0.6), c(0, 0.8, 1, "red", 0.4)),
  tree: art(
    [-26, -44, 52, 79],
    p("M-2.4 34Q-1 10 -3 -4H3Q1 10 2.4 34Z", "brown"),
    ink("M0 6Q-9 0 -14 -8M0 0Q8 -6 13 -14M0 -2V-26", 1.5, DYE.brown),
    [[-14, -14, 9], [13, -20, 9.6], [0, -30, 10.4], [-9, -24, 7], [8, -9, 7]].map(([x, y, r]) => c(x, y, r, "green") + ring(x, y, r * 0.66, 10, 0.5) + star(x, y, r * 0.34)).join(""),
  ),
  rod: art([-0.8, 0, 1.6, 62], `<path d="M-.5 0H.5V62H-.5Z" fill="${DARK}"/>`),
} satisfies Record<string, Art>;
