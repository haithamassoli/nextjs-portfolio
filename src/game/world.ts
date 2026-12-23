import { HILLS } from "./hills";
import type { HillId } from "./types";

/**
 * The map of the city as plain numbers: no three.js in here. North is -z, and
 * the camera always looks north, so every shop front faces south (+z).
 *
 *   z -92 ┌──────── Hussein ── Weibdeh ─(theatre)─ Citadel ── Taj ────┐
 *   z  -8 │══════════════════ main street ════════════════════════════│
 *         │        post office      plaza       market                │
 *         │        Jabal Amman ─── Al-Natheef ─── Al-Ashrafieh        │
 *   z  85 └────────────────── southern street ────────────────────────┘
 */

// ---------------------------------------------------------------- numbers

/** Seeded, so the city is the same city on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v: number, lo: number, hi: number) =>
  v < lo ? lo : v > hi ? hi : v;
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing toward a target. */
export const damp = (a: number, b: number, rate: number, dt: number) =>
  lerp(a, b, 1 - Math.exp(-rate * dt));

// ------------------------------------------------------------------ hills

export type Hill = {
  id: HillId;
  x: number;
  z: number;
  /** Lower street, upper street, summit. */
  h: [number, number, number];
  /** South-row hills are climbed from downtown up their backs. */
  back: boolean;
};

export const HILL_POS: Hill[] = [
  { id: "hussein", x: -106, z: -50, h: [3, 6.5, 10], back: false },
  { id: "weibdeh", x: -40, z: -50, h: [3, 6.5, 10], back: false },
  { id: "qalaa", x: 40, z: -50, h: [3.8, 8, 12.5], back: false },
  { id: "taj", x: 106, z: -50, h: [3, 6.5, 10], back: false },
  { id: "amman", x: -68, z: 58, h: [3, 6.3, 9.4], back: true },
  { id: "natheef", x: 0, z: 58, h: [3, 6.3, 9], back: true },
  { id: "ashrafieh", x: 68, z: 58, h: [3, 6.5, 10], back: true },
];

export const hillPos = Object.fromEntries(
  HILL_POS.map((h) => [h.id, h]),
) as Record<HillId, Hill>;

export const BOUNDS = { x0: -138, x1: 138, z0: -83, z1: 89 };
export const SPAWN = { x: 0, z: 9 };
export const THEATRE = { x: 0, z: -19, r0: 5.6, r1: 15, tiers: 7, rise: 0.52 };
export const STAIR_HALF = 2.4;

type Profile = [lz: number, level: 0 | 1 | 2 | 3][];

/** South to north through the terraces, with two retaining walls. */
const TERRACES: Profile = [
  [24, 0],
  [16.8, 1],
  [6.1, 1],
  [5.5, 2],
  [-4.7, 2],
  [-5.3, 3],
  [-21, 3],
  [-33, 0],
];
/** The same climb up the middle, where the stairs replace the walls. */
const STAIRS: Profile = [
  [24, 0],
  [16.8, 1],
  [11.5, 1],
  [5, 2],
  [0.6, 2],
  [-6, 3],
  [-21, 3],
  [-33, 0],
];

function along(profile: Profile, lz: number, h: Hill["h"]) {
  const level = (i: number) => (i === 0 ? 0 : h[i - 1]);
  if (lz >= profile[0][0]) return level(profile[0][1]);
  for (let i = 1; i < profile.length; i++) {
    const [z1, l1] = profile[i];
    if (lz >= z1) {
      const [z0, l0] = profile[i - 1];
      return lerp(level(l0), level(l1), (z0 - lz) / (z0 - z1));
    }
  }
  return level(profile[profile.length - 1][1]);
}

/** Where a staircase runs, as local z of its foot and head. */
export const stairProfile = (hill: Hill, lz: number) =>
  along(STAIRS, lz, hill.h);

/** Rows of a rectilinear grid must include these, or the walls smear. */
export const WALL_LINES = [24, 16.8, 11.5, 6.1, 5.5, 5, 0.6, -4.7, -5.3, -6, -21, -33];

/** The bare ground, without stairs, seats or buildings on it. */
export function terrain(x: number, z: number): number {
  let h = 0;
  for (const hill of HILL_POS) {
    const lx = Math.abs(x - hill.x);
    const lz = z - hill.z;
    if (lx > 30 || lz > 24.5 || lz < -33.5) continue;
    let p = along(TERRACES, lz, hill.h);
    if (lx < 2.8 && (lz > -10 || hill.back)) {
      p = lerp(along(STAIRS, lz, hill.h), p, smooth(2.5, 2.8, lx));
    }
    h = Math.max(h, p * (1 - smooth(23.5, 29.5, lx)));
  }
  // The rest of Amman, rising around the edge of the playable part.
  const out = Math.max(Math.abs(x) - 142, -88 - z, (z - 112) * 0.5);
  if (out > 0)
    h = Math.max(
      h,
      Math.min(20, out * 0.34) +
        Math.sin(x * 0.045) * Math.min(4, out * 0.1) +
        Math.cos(z * 0.06 + x * 0.02) * Math.min(3, out * 0.08),
    );
  return h;
}

/** Height of the theatre's seating at a point, or 0 outside it. */
export function seating(x: number, z: number): number {
  const dx = x - THEATRE.x;
  const dz = z - THEATRE.z;
  if (dz > 0.4) return 0;
  const r = Math.hypot(dx, dz);
  if (r < THEATRE.r0 || r > THEATRE.r1) return 0;
  const step = (THEATRE.r1 - THEATRE.r0) / THEATRE.tiers;
  return (Math.floor((r - THEATRE.r0) / step) + 1) * THEATRE.rise;
}

/** What feet stand on, before buildings. */
export const ground = (x: number, z: number) =>
  Math.max(terrain(x, z), seating(x, z));

export function districtAt(x: number, z: number): HillId | "downtown" {
  for (const hill of HILL_POS) {
    const lx = Math.abs(x - hill.x);
    const lz = z - hill.z;
    if (lx < 29 && lz < 25 && lz > -30) return hill.id;
  }
  return "downtown";
}

// --------------------------------------------------------------- colliders

export type Box = {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  /** Underside; anything above the walker's head is passed under. */
  y0: number;
  y1: number;
};

const CELL = 8;

export class Colliders {
  private cells = new Map<string, Box[]>();

  add(box: Box) {
    // Padded by more than a walker's radius, so one cell is always enough.
    const cell = (v: number) => Math.floor(v / CELL);
    for (let i = cell(box.x0 - 1); i <= cell(box.x1 + 1); i++)
      for (let k = cell(box.z0 - 1); k <= cell(box.z1 + 1); k++) {
        const key = `${i},${k}`;
        const list = this.cells.get(key);
        if (list) list.push(box);
        else this.cells.set(key, [box]);
      }
  }

  near(x: number, z: number): readonly Box[] {
    return (
      this.cells.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []
    );
  }
}

// ------------------------------------------------------------------ layout

export type House = {
  x: number;
  z: number;
  w: number;
  d: number;
  /** World y of the roof. */
  top: number;
  /** World y of the box's underside, sunk into the slope. */
  base: number;
  seed: number;
  tone: number;
  /** Index into HILL_POS, 7 for downtown, 8 for the far city. */
  zone: number;
  shop?: number;
};

export type Prop = { x: number; y: number; z: number; s: number; r: number };

/** Street heights and slots of the shops: six on the lower street, six above. */
const SLOTS: [lx: number, row: 0 | 1][] = [
  [-5.95, 0],
  [5.95, 0],
  [-12.6, 0],
  [12.6, 0],
  [-5.95, 1],
  [5.95, 1],
  [-12.6, 1],
  [12.6, 1],
  [-19.25, 0],
  [19.25, 0],
  [-19.25, 1],
  [19.25, 1],
];

export const SHOP_W = 5.7;
export const SHOP_D = 4.9;
/** Local z of the shop fronts on each street. */
export const FRONT = [11.3, 0.4] as const;

type Rect = [x0: number, x1: number, z0: number, z1: number];

/** Everything kept clear of the filler houses. */
const RESERVED: Rect[] = [
  [-150, 150, -13.6, -2.6], // main street
  [-150, 150, 81.6, 90], // southern street
  [29.4, 38.6, -14, 90],
  [-38.6, -29.4, -14, 90],
  [97.6, 107, -14, 90],
  [-107, -97.6, -14, 90],
  [-29, 29, -3, 25], // plaza
  [-18, 18, -38, -12], // theatre
  [39, 67, -3, 19], // market
  [-66, -39, -3, 19], // post office
  ...HILL_POS.flatMap((h): Rect[] => [
    [h.x - 3.6, h.x + 3.6, h.z - 7, h.z + (h.back ? 30 : 40)],
    ...(h.back
      ? ([[h.x - 3.6, h.x + 3.6, h.z - 62, h.z - 18]] as Rect[])
      : []),
    [h.x - 24, h.x + 24, h.z - 22, h.z + 17.2],
  ]),
];

const hits = (a: Rect, b: Rect) =>
  a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];

export type City = {
  houses: House[];
  /** Houses past the edge of the map. Drawn, never touched. */
  far: House[];
  cypress: Prop[];
  olive: Prop[];
  lamps: (Prop & { zone: number })[];
  tanks: (Prop & { kind: number })[];
  commits: [x: number, y: number, z: number][];
  colliders: Colliders;
};

export function buildCity(shopCount: Record<HillId, number>): City {
  const rand = rng(7);
  const colliders = new Colliders();
  const houses: House[] = [];
  const far: House[] = [];
  const cypress: Prop[] = [];
  const olive: Prop[] = [];
  const lamps: City["lamps"] = [];
  const tanks: City["tanks"] = [];

  const lowest = (x: number, z: number, w: number, d: number) =>
    Math.min(
      terrain(x - w / 2, z - d / 2),
      terrain(x + w / 2, z - d / 2),
      terrain(x - w / 2, z + d / 2),
      terrain(x + w / 2, z + d / 2),
    );
  const highest = (x: number, z: number, w: number, d: number) =>
    Math.max(
      terrain(x, z),
      terrain(x - w / 2, z - d / 2),
      terrain(x + w / 2, z - d / 2),
      terrain(x - w / 2, z + d / 2),
      terrain(x + w / 2, z + d / 2),
    );

  const addHouse = (house: House) => {
    houses.push(house);
    colliders.add({
      x0: house.x - house.w / 2,
      x1: house.x + house.w / 2,
      z0: house.z - house.d / 2,
      z1: house.z + house.d / 2,
      y0: house.base,
      y1: house.top,
    });
    // Rooftop water tanks and dishes: no Amman roof is without them.
    const n = 1 + Math.floor(rand() * 2.4);
    for (let i = 0; i < n; i++)
      tanks.push({
        x: house.x + (rand() - 0.5) * (house.w - 1.5),
        y: house.top,
        z: house.z - house.d * 0.12 + (rand() - 0.5) * (house.d - 2),
        s: 0.8 + rand() * 0.35,
        r: rand() * Math.PI * 2,
        kind: rand() < 0.62 ? 0 : 1,
      });
  };

  // --- shops, then the empty slots on the same streets
  let shop = 0;
  // Shop indices follow HILLS, whose order differs from the map's.
  for (const { id } of HILLS) {
    const zone = HILL_POS.findIndex((h) => h.id === id);
    const hill = HILL_POS[zone];
    SLOTS.forEach(([lx, row], slot) => {
      const isShop = slot < shopCount[id];
      const street = hill.h[row];
      const height = isShop ? 4.5 + (slot % 3) * 0.35 : 3.4 + rand() * 1.8;
      const x = hill.x + lx;
      const z = hill.z + FRONT[row] - SHOP_D / 2;
      addHouse({
        x,
        z,
        w: isShop ? SHOP_W : 4.6 + rand(),
        d: SHOP_D,
        top: street + height,
        base: street - 1.2,
        seed: rand(),
        tone: rand(),
        zone,
        shop: isShop ? shop++ : undefined,
      });
    });
  }

  // --- filler houses on a jittered grid
  for (let gx = -148; gx <= 148; gx += 6.1)
    for (let gz = -80; gz <= 95; gz += 5.6) {
      const w = 3.7 + rand() * 1.9;
      const d = 3.6 + rand() * 1.5;
      const x = gx + (rand() - 0.5) * 1.1;
      const z = gz + (rand() - 0.5) * 0.9;
      const tone = rand();
      const seed = rand();
      const roll = rand();
      const rect: Rect = [
        x - w / 2 - 0.25,
        x + w / 2 + 0.25,
        z - d / 2 - 0.25,
        z + d / 2 + 0.25,
      ];
      if (RESERVED.some((r) => hits(rect, r))) continue;
      const lo = lowest(x, z, w, d);
      const hi = highest(x, z, w, d);
      const zone = HILL_POS.findIndex(
        (h) => Math.abs(x - h.x) < 33 && z - h.z < 27 && z - h.z > -36,
      );
      // Low houses in front of a street, so the shops behind them stay in view.
      const hill = HILL_POS[zone];
      const front = hill !== undefined && z - hill.z > 16;
      const strip = z > -26 && z < 26;
      if (roll < (front ? 0.3 : 0.14)) {
        const y = terrain(x, z);
        (roll < 0.07 && !front ? cypress : olive).push({
          x,
          y,
          z,
          s: 0.8 + seed * 0.6,
          r: seed * 6,
        });
        continue;
      }
      const floors = front || strip ? 1 : 1 + Math.floor(seed * 2.6);
      addHouse({
        x,
        z,
        w,
        d,
        top: (front ? lo + 1.1 : hi) + (front ? 1.6 : 1.1) + floors * 1.9,
        base: lo - 0.8,
        seed,
        tone,
        zone: zone === -1 ? 7 : zone,
      });
    }

  // --- the far city, past the edge
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2;
    const r = 1 + rand() * 0.75;
    const x = Math.cos(a) * 168 * r;
    const z = Math.sin(a) * 118 * r;
    if (Math.abs(x) < 146 && z > -88 && z < 104) continue;
    if (z > 104 && z < 128 && Math.abs(x) < 80) continue;
    const w = 4 + rand() * 4;
    const d = 4 + rand() * 4;
    const lo = lowest(x, z, w, d);
    const tower = z < -110 && x < -60 && rand() < 0.1;
    far.push({
      x,
      z,
      w: tower ? 7 : w,
      d: tower ? 7 : d,
      top: lo + (tower ? 22 + rand() * 22 : 3 + rand() * 7),
      base: lo - 2,
      seed: rand(),
      tone: rand(),
      zone: 8,
    });
  }

  // --- planted trees
  const tree = (list: Prop[], x: number, z: number, s = 1) => {
    const y = terrain(x, z);
    list.push({ x, y, z, s, r: x * 3 + z });
    colliders.add({
      x0: x - 0.25,
      x1: x + 0.25,
      z0: z - 0.25,
      z1: z + 0.25,
      y0: y,
      y1: y + 3,
    });
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) tree(cypress, s * (17.5 + i * 2.6), -16, 1.1);
    tree(olive, s * 25, 2, 1.25);
    tree(olive, s * 25, 13, 1.1);
    tree(olive, s * 15, 19, 1.2);
    tree(olive, s * 21, 20, 1);
    for (const x of [44, 52, 60]) tree(olive, s * x, 17.6, 0.9);
  }
  for (const h of HILL_POS)
    for (const s of [-1, 1]) {
      tree(cypress, h.x + s * 22.4, h.z - 7.5, 1.15);
      tree(cypress, h.x + s * 22.4, h.z - 19.6, 1.3);
      tree(olive, h.x + s * 22.6, h.z + 14, 0.8);
      tree(olive, h.x + s * 22.6, h.z + 3.2, 0.8);
    }

  // --- street lamps
  const lamp = (x: number, z: number, zone: number) =>
    lamps.push({ x, y: ground(x, z), z, s: 1, r: 0, zone });
  for (let x = -128; x <= 128; x += 16) {
    if (Math.abs(x) > 18) lamp(x, -13.2, 7);
    if (Math.abs(Math.abs(x) - 34) > 6) lamp(x + 8, 82, 7);
  }
  for (const s of [-1, 1]) {
    lamp(s * 12, -2.4, 7);
    lamp(s * 23, -2.4, 7);
    lamp(s * 12, 16, 7);
    for (let z = 28; z < 78; z += 14) lamp(s * 38.4, z, 7);
  }
  HILL_POS.forEach((h, zone) => {
    for (const s of [-1, 1]) {
      lamp(h.x + s * 3, h.z + 16.4, zone);
      lamp(h.x + s * 15.9, h.z + 16.4, zone);
      lamp(h.x + s * 3, h.z + 5.1, zone);
      lamp(h.x + s * 15.9, h.z + 5.1, zone);
      lamp(h.x + s * 3.1, h.z - 6.4, zone);
      if (h.back) lamp(h.x + s * 3.2, h.z - 21, zone);
    }
  });

  // --- commits: a trail along every way worth taking, and a few on roofs
  const commits: City["commits"] = [];
  const put = (x: number, z: number, lift = 0) =>
    commits.push([x, ground(x, z) + 0.75 + lift, z]);
  for (let z = 4; z >= -14; z -= 4.5) put(0, z);
  for (let x = 12; x <= 128; x += 10) {
    put(x, -8);
    put(-x, -8);
  }
  for (const h of HILL_POS) {
    for (let lz = 27; lz > -5; lz -= 5.4) put(h.x, h.z + lz);
    for (const s of [-1, 1]) {
      put(h.x + s * 9.3, h.z + 14);
      put(h.x + s * 18, h.z + 14);
      put(h.x + s * 9.3, h.z + 2.9);
      put(h.x + s * 18, h.z + 2.9);
    }
    if (h.back)
      for (let lz = -22; lz > -45; lz -= 5.6) put(h.x, h.z + lz);
  }
  for (const s of [-1, 1])
    for (let z = 24; z <= 78; z += 9) put(s * 34, z);
  // Lower-street roofs are one jump from the upper street.
  for (const h of HILL_POS)
    for (const lx of [-12.6, 12.6]) {
      const roof = houses.find(
        (r) => r.x === h.x + lx && r.z === h.z + FRONT[0] - SHOP_D / 2,
      )!;
      commits.push([roof.x, roof.top + 0.75, roof.z]);
    }

  return { houses, far, cypress, olive, lamps, tanks, commits, colliders };
}

// ----------------------------------------------------------------- streets

const ROADS: Rect[] = [
  [-400, 400, -12, -4],
  [-400, 400, 82.4, 89.4],
  [30.5, 37.5, -12, 88],
  [-37.5, -30.5, -12, 88],
  [98.6, 105.6, -12, 88],
  [-105.6, -98.6, -12, 88],
];

const PAVING: Rect[] = [
  [-27, 27, -3.4, 18],
  [-15.6, 15.6, -35, -12.4],
  [40, 66, -3.4, 18],
  [-65, -40, -3.4, 18],
  ...HILL_POS.flatMap((h): Rect[] => [
    [h.x - 23, h.x + 23, h.z + 11.2, h.z + 16.6],
    [h.x - 23, h.x + 23, h.z + 0.2, h.z + 5.5],
    [h.x - 23, h.x + 23, h.z - 21, h.z - 5.3],
    [h.x - 2.6, h.x + 2.6, h.z - 7, h.z + (h.back ? 25 : 38.4)],
    ...(h.back ? ([[h.x - 2.6, h.x + 2.6, h.z - 62.4, h.z - 20]] as Rect[]) : []),
  ]),
];

const rectSd = (r: Rect, x: number, z: number) => {
  const dx = Math.abs(x - (r[0] + r[1]) / 2) - (r[1] - r[0]) / 2;
  const dz = Math.abs(z - (r[2] + r[3]) / 2) - (r[3] - r[2]) / 2;
  return (
    Math.hypot(Math.max(dx, 0), Math.max(dz, 0)) + Math.min(Math.max(dx, dz), 0)
  );
};

/** Signed distance to the nearest asphalt and paving, negative inside. */
export const roadSd = (x: number, z: number) =>
  ROADS.reduce((d, r) => Math.min(d, rectSd(r, x, z)), 99);
export const paveSd = (x: number, z: number) =>
  PAVING.reduce((d, r) => Math.min(d, rectSd(r, x, z)), 99);
