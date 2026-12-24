/* --------------------------------------------------------------------------
   The cut paper. Everything is SVG text: the 3D book turns it into textures,
   and the page without WebGL stacks the same pictures flat.
   Units: 10 to one page unit. x -100..100 across the spread, y is up as -y.
   -------------------------------------------------------------------------- */

const C = {
  white: "#f6f8f5",
  ink: "#1e2a4a",
  blue: "#4668a0",
  sky: "#b8cde2",
  red: "#c8423b",
  amber: "#f0b03a",
  green: "#3c7a62",
  leaf: "#7fb08f",
  skin: "#dcae86",
  hair: "#1c1d26",
  silver: "#98a2ae",
  wood: "#c79a63",
};

const p = (d: string, fill: string, extra = "") => `<path d="${d}" fill="${fill}" filter="url(#lift)" ${extra}/>`;
const r = (x: number, y: number, w: number, h: number, fill: string, rx = 0, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" filter="url(#lift)" ${extra}/>`;
const o = (x: number, y: number, rad: number, fill: string, extra = "") =>
  `<circle cx="${x}" cy="${y}" r="${rad}" fill="${fill}" filter="url(#lift)" ${extra}/>`;
const line = (d: string, stroke: string, w = 1, extra = "") =>
  `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const limb = (d: string, stroke: string, w: number) => line(d, stroke, w, 'filter="url(#lift)"');
const at = (x: number, y: number, s: number, body: string) => `<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`;
const times = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join("");

type Pose = {
  shirt?: string;
  legs?: string[];
  arms?: string[];
  beard?: boolean;
  tilt?: number;
  over?: string;
};
/** A man of cut paper, 50 tall, feet at 0. He never has a face. */
const man = ({ shirt = C.red, legs, arms, beard = true, tilt = 0, over = "" }: Pose = {}) => {
  const [l1, l2] = legs ?? ["M-3 -22L-4 -2", "M3 -22L4 -2"];
  const [a1, a2] = arms ?? ["M-7 -35L-10 -22", "M7 -35L10 -22"];
  return `${limb(l1, C.ink, 5)}${limb(l2, C.ink, 5)}${limb(a1, shirt, 4.4)}
  ${p("M-8 -20C-9 -30 -9 -38 -3 -39H3C9 -38 9 -30 8 -20Z", shirt)}
  <g transform="rotate(${tilt} 0 -39)">${r(-2, -43, 4, 5, C.skin)}
  ${p("M-5.6 -48C-5.6 -55 5.6 -55 5.6 -48C5.6 -41 3 -39.6 0 -39.6C-3 -39.6 -5.6 -41 -5.6 -48Z", C.skin)}
  ${beard ? p("M-5.7 -48C-5.7 -40.5 -3 -38.4 0 -38.4C3 -38.4 5.7 -40.5 5.7 -48C4.6 -44.6 3 -45 0 -45C-3 -45 -4.6 -44.6 -5.7 -48Z", C.hair) : ""}
  ${p("M-6.2 -47C-7.4 -57 -2 -58 2 -57.4C7 -57 7.2 -52 6.2 -47C5.4 -51 4 -52 0 -52C-4 -52 -5.4 -51 -6.2 -47Z", C.hair)}</g>
  ${limb(a2, shirt, 4.4)}${over}`;
};

const ground = (fill: string, h = 5, w = 96) => p(`M${-w} 0V${-h}Q0 ${-h - 3} ${w} ${-h}V0Z`, fill);
const tree = (x: number, s: number, fill = C.green) =>
  at(x, -3, s, `${r(-1.6, -18, 3.2, 18, C.ink)}${p("M0 -52C14 -50 17 -34 12 -24C8 -15 -8 -15 -12 -24C-17 -34 -14 -50 0 -52Z", fill)}${line("M0 -18V-40M0 -26L6 -33M0 -30L-6 -37", C.ink, 1)}`);
const desk = (x: number, w: number, h: number, fill = C.white) =>
  `${r(x - w / 2, -h, w, 3.4, fill, 1)}${r(x - w / 2 + 2, -h + 3, 2.6, h - 3, fill)}${r(x + w / 2 - 4.6, -h + 3, 2.6, h - 3, fill)}`;

const wrap = (body: string, glow = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -92 200 92"><defs>
  <filter id="lift" filterUnits="userSpaceOnUse" x="-150" y="-150" width="300" height="300"><feDropShadow dx=".35" dy=".7" stdDeviation=".55" flood-color="#0b1430" flood-opacity=".42"/></filter>
  <filter id="cut" x="-5%" y="-5%" width="110%" height="110%"><feMorphology in="SourceAlpha" operator="dilate" radius=".9" result="d"/><feFlood flood-color="${C.white}"/><feComposite in2="d" operator="in" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <filter id="glow" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs><g filter="url(#${glow ? "glow" : "cut"})">${body}</g></svg>`;

/** A page: both halves of the spread seen from above, -100..100 by -55..55. */
const sheet = (body: string, glow = false) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-100 -55 200 110"><defs>
  <filter id="lift"><feDropShadow dx="0" dy=".3" stdDeviation=".3" flood-color="#0b1430" flood-opacity=".2"/></filter>
  <filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
  <g${glow ? ' filter="url(#glow)"' : ""}>${body}</g></svg>`;

export type Slide = {
  art: string;
  /** Where the loose piece goes when the tab is pulled, 0..1. */
  move: (t: number) => { x: number; y: number; turn?: number };
  /** Behind its layer instead of in front. */
  behind?: boolean;
};
export type Layer = {
  /** Where the crease meets the spine, and how wide the V opens. */
  z: number;
  spread: number;
  art: string;
  glow?: string;
  slides?: Slide[];
};
export type Spread = { page: string; pageGlow?: string; layers: Layer[]; ball?: boolean };

const trace = (d: string, on = false) => line(d, on ? C.amber : C.silver, on ? 1.1 : 1.3);
/** The tab sits at the front of the page; every circuit begins there. */
const wires = [
  "M46 55V38H-62V20M46 38H22V6M-22 38V6M46 38H70V20",
  "M46 55V44H20V24H-30V6",
  "M46 55V30H0V-6",
  "M46 55V40H-78V-4M46 40H78V-4",
  "M46 55V34H0V-20",
  "M46 55V46H-88V-30M46 46H88V-30",
  "M46 55V36H10V18M10 36H-40V10",
  "M46 55V42H-20V4M46 42H60V10",
  "M46 55V36H0V-14",
];
const floor = (i: number, tint: string, body = "") => ({
  page: sheet(`<rect x="-100" y="-55" width="200" height="110" fill="${C.white}"/>
    <path d="M-96 -51H96V40Q0 52 -96 40Z" fill="${tint}"/>${body}${trace(wires[i])}
    ${[...wires[i].matchAll(/V(-?\d+)(?=M|$)/g)].length ? "" : ""}<circle cx="46" cy="50" r="2.4" fill="${C.silver}"/>`),
  pageGlow: sheet(trace(wires[i], true), true),
});

const window4 = (x: number, y: number, w: number, h: number, fill: string) =>
  `${r(x, y, w, h, C.white)}${r(x + 2, y + 2, w - 4, h - 4, fill)}${line(`M${x + w / 2} ${y + 2}V${y + h - 2}M${x + 2} ${y + h / 2}H${x + w - 2}`, C.white, 1.6)}`;
const books = (x: number, y: number, hs: number[], cols: string[]) =>
  hs.map((h, i) => r(x + i * 4.6, y - h, 4, h, cols[i % cols.length], 0.4)).join("");
const bulb = (x: number, y: number) =>
  `${line(`M${x} ${y - 14}V${y - 5}`, C.ink, 0.8)}${p(`M${x - 5} ${y}Q${x - 4} ${y - 6} ${x} ${y - 6}Q${x + 4} ${y - 6} ${x + 5} ${y}Z`, C.ink)}<circle cx="${x}" cy="${y + 0.8}" r="2" fill="#fff"/>`;

const boy = (x: number, shirt: string) =>
  at(x, -5, 0.74, `${man({ shirt, beard: false, legs: ["M0 -20L0 -20", "M0 -20L0 -20"], arms: ["M-7 -34L-9 -25L-2 -22", "M7 -34L9 -25L2 -22"] })}`) +
  desk(x, 30, 20) + r(x - 6, -23, 12, 3, C.sky, 0.5);

/* ---- 2018: the lab, and the committee ---- */
const lab: Spread = {
  ...floor(0, "#d8e4ee"),
  layers: [
    {
      z: -3.9,
      spread: 78,
      art: wrap(`${p("M-96 0V-66L-60 -74H60L96 -66V0Z", C.sky)}
        ${window4(-86, -56, 30, 34, "#dfeaf3")}
        ${r(-44, -64, 40, 40, C.ink, 1)}${line("M-38 -44H-32L-30 -48L-26 -40L-22 -48L-18 -40L-16 -44H-10V-32H-38Z", C.white, 1)}${o(-24, -32, 3, C.ink, `stroke="${C.white}" stroke-width="1"`)}
        ${r(6, -30, 46, 3, C.wood)}${r(6, -48, 46, 3, C.wood)}${books(8, -48, [12, 10, 13, 11, 9, 12, 10], [C.red, C.white, C.blue, C.amber])}${books(28, -30, [11, 13, 9, 12], [C.green, C.white, C.ink])}
        ${r(9, -41, 15, 11, C.white, 1)}${line("M11 -36Q13.5 -42 16 -36T21 -36", C.green, 1)}
        ${window4(60, -56, 28, 34, "#dfeaf3")}`),
    },
    {
      z: -0.7,
      spread: 80,
      art: wrap(`${ground(C.white, 3, 92)}${boy(-66, C.blue)}${boy(-24, C.green)}${boy(24, C.amber)}${boy(66, C.ink)}
        ${[-66, -24, 24, 66].map((x) => `${line(`M${x} -84V-72`, C.ink, 0.9)}`).join("")}
        ${line("M-88 -84H88", C.ink, 2)}${r(-90, -86, 3, 86, C.ink)}${r(87, -86, 3, 86, C.ink)}${[-66, -24, 24, 66].map((x) => bulb(x, -70)).join("")}`),
      glow: wrap([-66, -24, 24, 66].map((x) => `<path d="M${x - 5} -70H${x + 5}L${x + 14} -23H${x - 14}Z" fill="${C.amber}" opacity=".3"/><circle cx="${x}" cy="-69" r="3" fill="#ffd98a"/>`).join(""), true),
    },
    {
      z: 2.5,
      spread: 82,
      art: wrap(`${ground(C.blue, 4, 84)}
        ${at(-46, -4, 0.92, man({ arms: ["M-7 -35L-13 -26L-18 -33", "M7 -35L14 -30L20 -34"], over: `${p("M-24 -44L-13 -46L-12 -33L-23 -31Z", C.white)}${line("M-21 -41L-15 -42M-21 -38L-15 -39M-20 -35L-15 -36", C.blue, 0.8)}${p("M16 -46L27 -45L26 -32L15 -33Z", C.white)}${line("M18.5 -42L24.5 -41.5M18.5 -39L24 -38.5", C.blue, 0.8)}` }))}
        ${desk(48, 50, 16, C.wood)}${r(30, -30, 20, 14, C.ink, 1.5)}${line("M33 -23Q36 -30 39 -23T45 -23", C.amber, 1.1)}${r(56, -20, 14, 4, C.white, 1)}${line("M58 -20Q56 -28 62 -28", C.red, 1.2)}`),
    },
  ],
};

/* ---- 2020: lectures read from a PDF ---- */
const pdf = (x: number, y: number, s: number, turn: number) =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${s})">${r(-8, -11, 16, 22, C.white, 0.6)}${line("M-5 -6H5M-5 -3H3M-5 0H5M-5 3H1", C.silver, 0.9)}${r(-8, 6, 9, 5, C.red, 0.4)}</g>`;
const covid: Spread = {
  ...floor(1, "#cfd6de"),
  layers: [
    {
      z: -3.9,
      spread: 79,
      art: wrap(`${p("M-78 0V-3L-70 -8H70L78 -3V0Z", C.silver)}${r(-66, -82, 132, 74, C.ink, 4)}${r(-61, -77, 122, 62, "#dbe3ea", 1)}
        ${r(-40, -73, 62, 58, C.white)}${line("M-34 -66H10M-34 -61H4", C.silver, 1.4)}
        ${line("M-26 -38Q-28 -54 -23 -54M-26 -38Q-26 -30 -31 -31", C.ink, 1.7)}${line("M-20 -45L-13 -36M-13 -45L-20 -36M-10 -47Q-6 -51 -6 -47L-10 -43H-5.6M9 -48V-36M9 -38Q1 -34 2 -40T9 -41M13 -45L20 -36M20 -45L13 -36", C.ink, 1.5)}${line("M-34 -26H12M-34 -21H-4", C.silver, 1.4)}
        ${r(24, -73, 33, 24, C.blue, 1)}${o(40.5, -63, 5, C.sky)}${p("M31 -49Q31 -57 40.5 -57Q50 -57 50 -49Z", C.sky)}
        ${r(24, -45, 33, 12, C.sky, 1)}${r(24, -29, 33, 12, C.sky, 1)}`),
    },
    {
      z: -0.4,
      spread: 81,
      art: wrap(`${ground(C.silver, 3, 92)}
        ${pdf(-78, -14, 1, -12)}${pdf(-60, -60, 0.9, 14)}${line("M-60 -52V-42", C.silver, 0.7)}${pdf(70, -58, 0.9, -10)}${line("M70 -49V-34", C.silver, 0.7)}${pdf(84, -14, 1, 9)}`),
      // Putting the studies on hold is what clears the tangle.
      slides: [
        { art: wrap(`${line("M-90 -4C-70 -50 -50 10 -40 -24S-84 -34 -62 -46S-30 -20 -34 -6S-70 -16 -50 -30S-20 -10 -14 -4", C.red, 2, 'filter="url(#lift)"')}`), move: (t) => ({ x: -112 * t * t, y: 6 * Math.sin(t * 9) * (1 - t) }), behind: true },
        { art: wrap(`${line("M14 -4C30 -40 50 0 62 -24S30 -40 46 -48S84 -30 80 -14S54 -26 70 -34S92 -14 90 -4", C.blue, 2, 'filter="url(#lift)"')}`), move: (t) => ({ x: 112 * t * t, y: 6 * Math.sin(t * 8) * (1 - t) }), behind: true },
      ],
    },
    {
      z: 2.6,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 80)}${at(-40, -14, 0.95, man({ legs: ["M0 -20V-20", "M0 -20V-20"], tilt: 12, arms: ["M-7 -35L-12 -20L-2 -18", "M7 -35L13 -24L7 -41"] }))}${desk(-38, 52, 20, C.white)}${p("M-60 -20L-56 -31H-42L-46 -20Z", C.silver)}
        ${r(34, -34, 34, 30, C.white, 1)}${r(34, -34, 34, 7, C.red, 1)}${line("M40 -37V-31M62 -37V-31", C.ink, 1.6)}${times(12, (i) => r(38 + (i % 4) * 7, -24 + Math.floor(i / 4) * 6, 5, 4, C.sky, 0.4))}`),
      slides: [
        {
          art: wrap(`${r(37, -26, 28, 20, C.ink, 1.5)}${r(45, -22, 4, 12, C.amber, 0.6)}${r(53, -22, 4, 12, C.amber, 0.6)}`),
          move: (t) => ({ x: 0, y: (1 - t) * -26 }),
          behind: false,
        },
      ],
    },
  ],
};

/* ---- 2021: it works ---- */
const face = (stroke: string, fill: string) =>
  `<circle cx="0" cy="-50" r="27" fill="${fill}" stroke="${stroke}" stroke-width="3.4"/>${times(12, (i) => {
    const a = (i * Math.PI) / 6;
    return line(`M${(22 * Math.sin(a)).toFixed(1)} ${(-50 - 22 * Math.cos(a)).toFixed(1)}L${((i % 3 ? 20 : 17) * Math.sin(a)).toFixed(1)} ${(-50 - (i % 3 ? 20 : 17) * Math.cos(a)).toFixed(1)}`, stroke, 1.8);
  })}${line("M0 -50V-66M0 -50L10 -43", stroke, 2.6)}`;
const run: Spread = {
  ...floor(2, "#f1e6c9"),
  layers: [
    {
      z: -3.6,
      spread: 80,
      art: wrap(`${p("M-34 0L-30 -10H30L34 0Z", C.silver)}${r(-52, -86, 104, 74, C.ink, 4)}${r(-47, -81, 94, 62, "#31406a", 1)}${face("#5a6a96", "#31406a")}`),
      glow: wrap(`<rect x="-47" y="-81" width="94" height="62" fill="#f0b03a" opacity=".28"/>${face("#ffe3a3", "none")}`, true),
    },
    {
      z: 0,
      spread: 80,
      art: wrap(`${ground(C.amber, 4, 92)}${limb("M-58 -52L-84 -30L-58 -8", C.red, 9)}${limb("M58 -52L84 -30L58 -8", C.red, 9)}`),
    },
    {
      z: 2.9,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 74)}${at(-34, -4, 0.98, man({ legs: ["M-3 -22L-8 -2", "M3 -22L8 -2"], arms: ["M-7 -35L-15 -42L-13 -54", "M7 -35L15 -42L14 -54"] }))}${desk(34, 44, 17, C.white)}${p("M20 -17L24 -32H46L42 -17Z", C.silver)}`),
    },
  ],
};

/* ---- 2021 to 2023: two jobs ---- */
const block = (x: number, w: number, h: number, fill: string, lit: string) =>
  `${r(x, -h, w, h, fill)}${times(Math.floor((h - 18) / 12), (j) => times(Math.floor((w - 6) / 10), (i) => r(x + 5 + i * 10, -h + 7 + j * 12, 6, 7, lit, 0.4)))}${r(x + w / 2 - 5, -13, 10, 13, C.ink, 0.6)}`;
const city: Spread = {
  ...floor(3, "#dfe5df", `<path d="M-96 6H96V26H-96Z" fill="${C.silver}"/><path d="M-90 16H92" stroke="${C.white}" stroke-width="1.4" stroke-dasharray="7 5"/>`),
  layers: [
    {
      z: -3.7,
      spread: 78,
      art: wrap(`${ground(C.leaf, 4, 96)}${block(-90, 28, 48, C.sky, C.white)}${block(-58, 42, 76, C.amber, C.white)}${r(-50, -84, 26, 9, C.ink, 1)}${line("M-46 -79.5H-28", C.amber, 1.6)}
        ${block(14, 46, 82, C.blue, C.sky)}${block(64, 28, 52, C.sky, C.white)}`),
      glow: wrap(`${times(5, (j) => times(3, (i) => (i * 7 + j * 5) % 4 ? `<rect x="${-53 + i * 10}" y="${-69 + j * 12}" width="6" height="7" fill="#fff2c4"/>` : ""))}${times(5, (j) => times(4, (i) => (i * 5 + j * 3) % 4 ? `<rect x="${19 + i * 10}" y="${-75 + j * 12}" width="6" height="7" fill="#ffe3a3"/>` : ""))}`, true),
    },
    {
      z: -0.6,
      spread: 81,
      art: wrap(`${ground(C.green, 4, 94)}${tree(-82, 0.8)}${tree(-8, 0.62, C.leaf)}${tree(84, 0.8)}
        ${r(20, -26, 2.4, 24, C.ink)}${r(6, -36, 32, 14, C.white, 1)}${[7, 12, 6, 10, 14].map((h, i) => r(10 + i * 5, -24 - h * 0.7, 3.2, h * 0.7, i === 4 ? C.red : C.blue)).join("")}`),
    },
    {
      z: 2.8,
      spread: 84,
      art: wrap(`${ground(C.ink, 5, 90)}${line("M-84 -2.6H84", C.white, 0.7, 'stroke-dasharray="4 3"')}`),
      slides: [
        {
          art: wrap(at(0, -4, 0.98, man({ legs: ["M-2 -22L-9 -12L-13 -2", "M2 -22L9 -13L8 -2"], arms: ["M-7 -35L-13 -27L-9 -20", "M7 -35L12 -26L17 -30"], over: r(8, -28, 13, 9, C.wood, 1) }))),
          move: (t) => ({ x: -58 + 112 * t, y: 1.4 * Math.abs(Math.sin(t * Math.PI * 7)) }),
        },
      ],
    },
  ],
};

/* ---- 2022 to 2024: back to university ---- */
const campus: Spread = {
  ...floor(4, "#dbe6dc", `<path d="M-14 -50H14L30 48H-30Z" fill="${C.white}"/>`),
  layers: [
    {
      z: -3.9,
      spread: 78,
      art: wrap(`${p("M-94 0V-46H94V0Z", C.sky)}${p("M-40 0V-62L0 -84L40 -62V0Z", C.blue)}${p("M-46 -60L0 -88L46 -60L42 -56L0 -80L-42 -56Z", C.white)}
        ${p("M-17 0V-30Q-17 -46 0 -48Q17 -46 17 -30V0Z", C.ink)}${o(0, -60, 6, C.white)}${line("M0 -60V-64M0 -60L3 -58", C.ink, 0.9)}
        ${[-34, -26, 23, 31].map((x) => r(x, -54, 3.4, 54, C.white)).join("")}${[-86, -70, -54, 48, 64, 80].map((x) => p(`M${x - 4} -14V-30Q${x} -37 ${x + 4} -30V-14Z`, C.white)).join("")}`),
      glow: wrap(`<path d="M-16 0V-30Q-16 -45 0 -47Q16 -45 16 -30V0Z" fill="#ffd98a"/>`, true),
    },
    {
      z: -0.6,
      spread: 80,
      art: wrap(`${ground(C.leaf, 4, 94)}${tree(-78, 0.98)}${tree(-52, 0.7, C.leaf)}${tree(54, 0.7, C.leaf)}${tree(80, 0.98)}`),
    },
    {
      z: 2.8,
      spread: 82,
      art: wrap(`${ground(C.green, 4, 80)}${at(-28, -4, 1.02, man({ shirt: C.ink, arms: ["M-7 -35L-12 -26L-10 -19", "M7 -35L13 -42L15 -52"], over: `${p("M-5 -39L0 -28L5 -39L2.6 -39L0 -33L-2.6 -39Z", C.red)}` }))}
        ${r(28, -32, 36, 24, C.white, 1)}${r(30, -30, 32, 20, C.white, 0, `stroke="${C.blue}" stroke-width=".8"`)}${line("M35 -25H57M38 -21H54", C.blue, 1)}${o(46, -14.5, 3, C.red)}${line("M32 -8L28 -4M60 -8L64 -4", C.ink, 1.6)}`),
      slides: [
        {
          art: wrap(`<g transform="translate(-28 -63)">${p("M-12 0L0 -6L12 0L0 6Z", C.ink)}${p("M-6 2V7Q0 10 6 7V2L0 5Z", C.ink)}${line("M0 0L10 2V8", C.amber, 1)}</g>`),
          move: (t) => ({ x: 14 * t, y: 18 * Math.sin(t * Math.PI * 0.62), turn: t * 0.5 }),
        },
      ],
    },
  ],
};

/* ---- Malabji ---- */
const pitch: Spread = {
  ...floor(5, "#8fbd97", `<g fill="none" stroke="${C.white}" stroke-width="1.4"><path d="M-90 -46H90V36Q0 46 -90 36Z"/><path d="M-34 -46V-14H34V-46"/><path d="M-22 -14Q0 -2 22 -14"/><circle cx="0" cy="26" r="1.2"/></g>`),
  ball: true,
  layers: [
    {
      z: -4.4,
      spread: 80,
      art: wrap(`${r(-90, -84, 3, 84, C.silver)}${r(87, -84, 3, 84, C.silver)}${r(-98, -90, 19, 12, C.ink, 1)}${r(79, -90, 19, 12, C.ink, 1)}${times(3, (i) => `${o(-94 + i * 5.5, -84, 2, C.white)}${o(83 + i * 5.5, -84, 2, C.white)}`)}
        ${times(4, (i) => r(-80 + i * 3, -14 - i * 10, 160 - i * 6, 10, i % 2 ? C.sky : C.blue))}
        ${times(4, (j) => times(16 - j, (i) => (i * 3 + j * 5) % 4 ? o(-70 + j * 4 + i * 9.3, -16 - j * 10, 2.5, [C.white, C.red, C.amber, C.ink][(i + j * 2) % 4]) : ""))}`),
      glow: wrap(times(3, (i) => `<circle cx="${-94 + i * 5.5}" cy="-84" r="3" fill="#fff2c4"/><circle cx="${83 + i * 5.5}" cy="-84" r="3" fill="#fff2c4"/>`), true),
    },
    {
      z: -2.1,
      spread: 85,
      art: wrap(`${line(times(12, (i) => `M${-44 + i * 8} -38V-2`) + times(5, (i) => `M-44 ${-34 + i * 8}H44`), C.white, 0.9)}${limb("M-46 -2V-40H46V-2", C.white, 3.4)}`),
      slides: [
        {
          art: wrap(at(0, -2, 0.62, man({ shirt: C.amber, beard: false, legs: ["M-3 -22L-9 -2", "M3 -22L9 -2"], arms: ["M-7 -35L-20 -42", "M7 -35L20 -42"] }))),
          move: (t) => ({ x: 24 * t, y: 5 * Math.sin(t * Math.PI), turn: -0.55 * t }),
        },
      ],
    },
    {
      z: 2.6,
      spread: 83,
      art: wrap(`${ground(C.green, 3.5, 78)}${at(-26, -3, 1.05, man({ legs: ["M-2 -22L-5 -12L-9 -2", "M2 -22L12 -16L22 -8"], arms: ["M-7 -35L-17 -38L-22 -32", "M7 -35L14 -28L9 -21"], tilt: 6 }))}
        ${r(38, -34, 20, 32, C.ink, 2.4)}${r(40, -31, 16, 26, C.white, 0.6)}${times(6, (i) => r(41.6 + (i % 2) * 7, -29 + Math.floor(i / 2) * 7.6, 5.8, 5.6, i === 3 ? C.red : C.leaf, 0.6))}`),
    },
  ],
};

/* ---- Aoun, Wens, PennyWise ---- */
const glass = (x: number) =>
  `${p(`M${x - 7} -44H${x + 7}Q${x + 4} -36 ${x + 6} -28H${x - 6}Q${x - 4} -36 ${x - 7} -44Z`, C.white)}${p(`M${x - 6} -40H${x + 6}Q${x + 4} -35 ${x + 5} -29.4H${x - 5}Q${x - 4} -35 ${x - 6} -40Z`, C.red)}${line(`M${x} -47Q${x - 3} -51 ${x} -55T${x} -62`, C.silver, 1.2)}`;
const coin = (x: number, y: number) => `${o(x, y, 4.4, C.amber)}<circle cx="${x}" cy="${y}" r="2.8" fill="none" stroke="#b87c14" stroke-width=".8"/>`;
const home: Spread = {
  ...floor(6, "#e9ddd0"),
  layers: [
    {
      z: -3.9,
      spread: 79,
      art: wrap(`${r(-88, -80, 80, 80, C.wood, 1)}${times(3, (j) => r(-84, -76 + j * 25, 72, 22, "#8b6237"))}
        ${times(3, (j) => books(-83 + (j % 2) * 5, -54 + j * 25, [18, 15, 19, 16, 17, 14, 18, 16, 19, 15, 17, 16, 14].slice(0, 13 - j), [C.red, C.white, C.blue, C.amber, C.green, C.sky, C.ink]))}
        ${p("M8 0V-76H90V0Z", C.sky)}${r(22, -66, 38, 46, C.white, 0.6, 'transform="rotate(-3 41 -43)"')}${line("M28 -58H53M28 -53H50M28 -48H53M28 -43H44", C.silver, 1.5)}${line("M34 -32L41 -25L56 -46", C.red, 3.4)}${r(66, -58, 16, 24, C.white, 0.6)}${line("M69 -52H79M69 -47H79M69 -42H75", C.silver, 1.2)}`),
    },
    {
      z: -0.4,
      spread: 81,
      art: wrap(`${ground(C.white, 3, 92)}${desk(-46, 78, 28, C.wood)}${glass(-70)}${glass(-22)}${r(-54, -48, 16, 20, C.ink, 1.6)}${r(-52, -46, 12, 15, C.leaf, 0.4)}${p("M-46 -36C-50 -39.5 -49 -43 -46 -41C-43 -43 -42 -39.5 -46 -36Z", C.red)}`),
    },
    {
      z: 2.6,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 82)}${at(-48, -4, 0.96, man({ arms: ["M-7 -35L-12 -25L-9 -18", "M7 -35L15 -36L21 -41"] }))}
        ${r(-2, -58, 40, 17, C.white, 3)}${p("M4 -42L0 -34L12 -42Z", C.white)}${line("M4 -53H31M4 -48H22", C.blue, 1.6)}
        ${r(46, -32, 26, 28, "#d4e2ec", 4, 'opacity=".92"')}${r(44, -36, 30, 5, C.silver, 1.5)}${[[52, -9], [60, -9], [66, -10], [56, -15], [63, -16]].map(([x, y]) => coin(x, y)).join("")}`),
      slides: [
        { art: wrap(coin(18, -36)), move: (t) => ({ x: 41 * t, y: 26 * Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.72) - 14 * t * t }) },
      ],
    },
  ],
};

/* ---- Tools he needed himself ---- */
const room: Spread = {
  ...floor(7, "#cddad2"),
  layers: [
    {
      z: -3.9,
      spread: 79,
      art: wrap(`${p("M-94 0V-78H94V0Z", C.green)}${r(-44, -70, 88, 54, C.ink, 3)}${r(-40, -66, 80, 46, C.sky, 0.6)}
        ${p("M-12 -20Q-13 -42 0 -42Q13 -42 12 -20Z", C.blue)}${o(0, -50, 8, C.blue)}${line("M-34 -28H-22M22 -28H34M-34 -34H-26M26 -34H34", C.white, 1.6)}
        ${p("M-76 -46L-68 -58L-60 -46V-26H-76Z", C.ink)}${r(-73, -43, 10, 14, C.amber, 1)}${line("M-68 -58V-78", C.ink, 1)}${p("M60 -46L68 -58L76 -46V-26H60Z", C.ink)}${r(63, -43, 10, 14, C.amber, 1)}${line("M68 -58V-78", C.ink, 1)}`),
      glow: wrap(`<rect x="-73" y="-43" width="10" height="14" fill="#ffd98a"/><rect x="63" y="-43" width="10" height="14" fill="#ffd98a"/>`, true),
      slides: [
        { art: wrap(p("M-42 -68H1L-1 -18H-42Z", C.red) + times(5, (i) => line(`M${-36 + i * 8} -66V-20`, "#8f2a26", 1.2))), move: (t) => ({ x: -42 * (1 - t), y: 0 }) },
        { art: wrap(p("M42 -68H-1L1 -18H42Z", C.red) + times(5, (i) => line(`M${4 + i * 8} -66V-20`, "#8f2a26", 1.2))), move: (t) => ({ x: 42 * (1 - t), y: 0 }) },
      ],
    },
    {
      z: -0.3,
      spread: 80,
      art: wrap(`${ground(C.white, 3, 90)}${limb("M-20 -4L17 -36", C.wood, 5)}${limb("M20 -4L-17 -36", C.wood, 5)}
        ${p("M0 -30C-8 -39 -18 -40 -27 -36L-27 -41C-18 -45 -8 -44 0 -35C8 -44 18 -45 27 -41L27 -36C18 -40 8 -39 0 -30Z", C.white)}${line("M0 -35V-30", C.silver, 1)}
        ${times(9, (i) => r(-80 + i * 5, -10 - [6, 16, 10, 24, 14, 28, 12, 18, 6][i], 3, 6 + [6, 16, 10, 24, 14, 28, 12, 18, 6][i], C.blue, 1.4))}${times(7, (i) => r(46 + i * 5, -10 - [2, 5, 3, 7, 4, 6, 2][i], 3, 6 + [2, 5, 3, 7, 4, 6, 2][i], C.leaf, 1.4))}`),
    },
    {
      z: 2.7,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 80)}${at(-46, -4, 0.96, man({ arms: ["M-7 -35L-13 -27L-9 -20", "M7 -35L12 -27L17 -31"], over: `${line("M17 -31C12 -20 20 -14 23 -18S22 -28 17 -31", C.wood, 0.7)}${times(8, (i) => `<circle cx="${(19 + 4.6 * Math.cos(i * 0.785)).toFixed(1)}" cy="${(-23 + 7 * Math.sin(i * 0.785)).toFixed(1)}" r="1.15" fill="${C.wood}"/>`)}` }))}
        ${r(34, -34, 34, 23, C.ink, 2)}${r(36.5, -31.5, 29, 18, C.white, 0.6)}${line("M42 -20Q51 -30 60 -20Q51 -16 42 -20M44 -17L42 -15M51 -16V-13.6M58 -17L60 -15", C.ink, 1.3)}${p("M30 -8H72L76 -4H26Z", C.silver)}`),
    },
  ],
};

/* ---- Today: a shop for many sellers, a lab, and the things off the desk ---- */
const today: Spread = {
  ...floor(3, "#dce6ec"),
  layers: [
    {
      z: -3.9,
      spread: 79,
      art: wrap(`${ground(C.leaf, 4, 96)}${r(-90, -66, 96, 66, C.white, 1)}${r(-84, -44, 40, 38, C.ink)}${r(-36, -44, 18, 44, C.blue)}${r(-14, -44, 14, 24, C.ink)}
        ${times(3, (i) => r(-80 + i * 12, -26, 9, 16, [C.amber, C.sky, C.red][i], 0.6))}
        ${r(20, -78, 70, 78, C.blue, 1)}${r(26, -72, 58, 40, C.white, 1)}${line("M32 -52C38 -68 44 -68 50 -52S62 -36 68 -52S76 -66 78 -60M32 -52C38 -36 44 -36 50 -52S62 -68 68 -52S76 -40 78 -44M38 -61V-43M44 -64V-40M56 -60V-44M62 -64V-40M72 -60V-46", C.green, 1.5)}${r(48, -24, 14, 24, C.ink)}`),
      glow: wrap(`<rect x="-14" y="-44" width="14" height="24" fill="#ffe3a3"/><rect x="-84" y="-44" width="40" height="38" fill="#ffd98a" opacity=".35"/>`, true),
      slides: [{ art: wrap(`${r(-84.5, -44, 41, 38, C.silver)}${times(8, (i) => line(`M-84 ${-40 + i * 4.6}H-44`, "#7d8894", 0.8))}`), move: (t) => ({ x: 0, y: 36 * t }), behind: false },
        // The awning hangs in front of the shutter it swallows.
        { art: wrap(`${r(-82, -84, 80, 12, C.ink, 1.4)}${line("M-70 -78H-14", C.amber, 2)}${times(8, (i) => p(`M${-92 + i * 12.5} -66H${-79.5 + i * 12.5}V-52Q${-85.75 + i * 12.5} -45 ${-92 + i * 12.5} -52Z`, i % 2 ? C.white : C.red))}`), move: () => ({ x: 0, y: 0 }) }],
    },
    {
      z: -0.4,
      spread: 81,
      art: wrap(`${ground(C.green, 4, 94)}${tree(12, 0.72)}${o(-78, -15, 11, C.white)}${p("M-78 -20.5L-73 -17L-75 -11H-81L-83 -17Z", C.ink)}${line("M-78 -20.5V-26M-73 -17L-67.6 -19M-75 -11L-71.6 -6M-81 -11L-84.4 -6M-83 -17L-88.4 -19", C.ink, 1.2)}
        ${p("M46 -4V-24H57V-15Q68 -14 70 -4Z", C.wood)}${r(45, -6, 26, 3, C.ink, 1)}${line("M58 -15L61 -12M55 -18H59", C.white, 1)}${books(76, -4, [22, 18, 20], [C.red, C.white, C.amber])}`),
    },
    {
      z: 2.8,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 80)}${at(-30, -14, 0.98, man({ legs: ["M0 -20V-20", "M0 -20V-20"], arms: ["M-7 -35L-13 -24L-2 -19", "M7 -35L13 -24L8 -19"] }))}${desk(-24, 56, 20, C.white)}${p("M-22 -20L-17 -33H1L-4 -20Z", C.silver)}${limb("M34 -19Q50 -27 66 -19", C.red, 2.6)}${o(40, -13, 7, C.sky, `stroke="${C.ink}" stroke-width="2"`)}${o(60, -13, 7, C.sky, `stroke="${C.ink}" stroke-width="2"`)}`),
    },
  ],
};

/* ---- Today, and a letter ---- */
const letter: Spread = {
  ...floor(8, "#e6e0ec"),
  layers: [
    {
      z: -3.4,
      spread: 81,
      art: wrap(`${p("M-62 0V-46L0 -16L62 -46V0Z", C.blue)}${p("M-62 0L-10 -22L0 -16L10 -22L62 0Z", C.ink)}${o(0, -14, 6.4, C.red)}${line("M-2.6 -14L-0.6 -11.6L3 -16.6", C.white, 1.4)}`),
      slides: [
        {
          art: wrap(`${r(-48, -56, 96, 54, C.white, 0.6)}${line("M-38 -46H14M-38 -39H34M-38 -32H26", C.silver, 1.7)}${r(24, -51, 16, 11, C.amber, 0.6)}`),
          move: (t) => ({ x: 0, y: 4 + 28 * t }),
          behind: true,
        },
      ],
    },
    {
      z: 0.1,
      spread: 81,
      art: wrap(`${ground(C.leaf, 4, 92)}${tree(-80, 0.86)}${r(66, -24, 3.4, 22, C.ink)}${p("M54 -24V-38Q54 -46 62 -46H76Q84 -46 84 -38V-24Z", C.red)}${r(59, -38, 14, 2.4, C.ink, 1)}${limb("M84 -36V-48H90", C.amber, 2)}`),
    },
    {
      z: 2.8,
      spread: 82,
      art: wrap(`${ground(C.ink, 4, 76)}${at(-34, -4, 1.02, man({ arms: ["M-7 -35L-12 -25L-9 -18", "M7 -35L15 -41L13 -53"] }))}${tree(48, 0.5, C.leaf)}`),
    },
  ],
};

export const SPREADS: Spread[] = [lab, covid, run, city, campus, pitch, home, room, today, letter];

/** Copper-free cover: silver lines on indigo cloth. The name is set by the page's own font. */
export const COVER = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110"><rect width="100" height="110" fill="${C.ink}"/>
<g fill="none" stroke="#c3ccd8" stroke-width=".7" stroke-linecap="round"><rect x="5" y="5" width="90" height="100" rx="1.5"/><path d="M50 5V22M50 88V105M5 55H16M84 55H95M20 5V14H34M80 5V14H66M20 105V96H34M80 105V96H66"/></g>
<g fill="#c3ccd8"><circle cx="34" cy="14" r="1.3"/><circle cx="66" cy="14" r="1.3"/><circle cx="34" cy="96" r="1.3"/><circle cx="66" cy="96" r="1.3"/><circle cx="16" cy="55" r="1.3"/><circle cx="84" cy="55" r="1.3"/></g>
<circle cx="50" cy="24" r="2.6" fill="${C.amber}"/><circle cx="50" cy="86" r="1.3" fill="#c3ccd8"/></svg>`;
