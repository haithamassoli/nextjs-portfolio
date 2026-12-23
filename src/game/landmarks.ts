import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  SRGBColorSpace,
  TorusGeometry,
} from "three";

import type { I18n } from "@/content";
import { hillById } from "./hills";
import { Builder, Glow, cityMaterial, place } from "./kit";
import type { Signs } from "./signs";
import type { GameData, Panel } from "./types";
import {
  HILL_POS,
  THEATRE,
  hillPos,
  stairProfile,
  type City,
  type Colliders,
} from "./world";

const STONE = "#e4d3b2";
const STONE_LIGHT = "#f2e6cd";
const STONE_DARK = "#bfa983";
const WOOD = "#6b4630";
const IRON = "#3b3f49";
const RED = "#b3262e";

/** Green buckets the way GitHub paints them, on limestone. */
export const LEVELS = ["#cdbf9f", "#9fd6a0", "#4fbf67", "#2a9a4b", "#1b6e37"];

/** Something the visitor can stand next to and use. */
export type Spot = {
  id: string;
  x: number;
  y: number;
  z: number;
  /** Reach. */
  r: number;
  title: I18n;
  verb: I18n;
  panel?: Panel;
  /** The glow that comes on once used. */
  glow?: number;
};

const V = {
  read: { en: "Read", ar: "اقرأ" },
  listen: { en: "Stand here", ar: "قف هنا" },
  look: { en: "Look", ar: "انظر" },
  write: { en: "Write to me", ar: "راسلني" },
  boot: { en: "Boot", ar: "شغّل" },
  ride: { en: "Take a ride", ar: "اركب" },
};

function solid(
  colliders: Colliders,
  x: number, z: number, w: number, d: number, y0: number, y1: number,
) {
  colliders.add({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y0, y1 });
}

export function buildLandmarks(
  data: GameData,
  city: City,
  signs: Signs,
  glow: Glow,
) {
  const b = new Builder();
  const spots: Spot[] = [];
  const { colliders } = city;
  const meshes: Mesh[] = [];

  // ------------------------------------------------------- stairs on every hill
  const paintedHill = hillPos.weibdeh;
  for (const hill of HILL_POS) {
    const flight = (from: number, to: number) => {
      const n = Math.round(Math.abs(from - to) / 0.55);
      for (let i = 0; i < n; i++) {
        const lz = from + ((to - from) * (i + 0.5)) / n;
        const y = stairProfile(hill, lz);
        b.box(hill.x, y - 0.6, hill.z + lz, 4.9, 0.64, 0.57, i % 2 ? STONE_LIGHT : STONE);
      }
    };
    if (hill !== paintedHill) {
      flight(24, 16.8);
      flight(11.5, 5);
      flight(0.6, -6);
    }
    if (hill.back) flight(-33, -21);
  }

  // ---------------------------------------------------- the painted staircase
  // 53 steps, seven tiles each: one step is one week of GitHub contributions.
  const steps = new InstancedMesh(
    new BoxGeometry(1, 1, 1),
    new MeshLambertMaterial({ emissive: 0xffffff, emissiveIntensity: 0 }),
    53 * 7,
  );
  const levels = data.stats.levels.slice(-371);
  const pad = 371 - levels.length;
  const stepColor = (level: number, lit: boolean) =>
    new Color(LEVELS[level]).lerp(new Color("#d8c7a4"), lit ? 0 : 0.72);
  const stepZ = (i: number) => paintedHill.z + 24 - ((i + 0.5) * 29.2) / 53;
  const stepLevel = (i: number, day: number) => levels[i * 7 + day - pad] ?? 0;
  for (let i = 0; i < 53; i++)
    for (let day = 0; day < 7; day++) {
      const z = stepZ(i);
      const y = stairProfile(paintedHill, z - paintedHill.z);
      place(steps, i * 7 + day, paintedHill.x + (day - 3) * 0.7, y - 0.22, z, 0.67, 0.52, 0.54);
      steps.setColorAt(i * 7 + day, stepColor(stepLevel(i, day), false));
    }
  steps.receiveShadow = true;
  steps.instanceColor!.setUsage(DynamicDrawUsage);
  const paintStep = (i: number) => {
    for (let day = 0; day < 7; day++)
      steps.setColorAt(i * 7 + day, stepColor(stepLevel(i, day), true));
    steps.instanceColor!.needsUpdate = true;
  };

  // The same year as a mural on the summit wall.
  {
    const { x, z, h } = paintedHill;
    const mural = document.createElement("canvas");
    mural.width = 1060;
    mural.height = 140;
    const g = mural.getContext("2d")!;
    g.fillStyle = "#f3ead6";
    g.fillRect(0, 0, 1060, 140);
    levels.forEach((level, i) => {
      const at = i + pad;
      g.fillStyle = LEVELS[level];
      g.fillRect(Math.floor(at / 7) * 20 + 2, (at % 7) * 20 + 2, 16, 16);
    });
    const map = new CanvasTexture(mural);
    map.colorSpace = SRGBColorSpace;
    b.box(x, h[2] - 0.3, z - 17.6, 21, 4.9, 0.8, STONE_LIGHT);
    b.box(x, h[2] + 4.6, z - 17.6, 21.6, 0.35, 1.2, STONE_DARK);
    solid(colliders, x, z - 17.6, 21, 0.9, 0, h[2] + 5);
    const wall = new Mesh(
      new PlaneGeometry(19.6, 2.6),
      new MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.3 }),
    );
    wall.position.set(x, h[2] + 2.5, z - 17.17);
    meshes.push(wall);
    spots.push({
      id: "stats",
      x, y: h[2], z: z - 15.6, r: 3.4,
      title: { en: "A year of work, painted", ar: "سنة من العمل على جدار" },
      verb: V.read,
      panel: { kind: "stats" },
      glow: glow.add(x, h[2] + 0.06, z - 14.8, 16, "#ffd9a0", { flat: true, level: 0, day: 0.12 }),
    });
    // Easels and paint pots, for the arts quarter.
    for (const s of [-1, 1]) {
      b.box(x + s * 14.4, h[2], z - 11.5, 0.12, 2.2, 0.12, WOOD, { rz: s * 0.12 });
      b.box(x + s * 13.4, h[2], z - 11.5, 0.12, 2.2, 0.12, WOOD, { rz: -s * 0.12 });
      b.box(x + s * 13.9, h[2] + 0.9, z - 11.38, 1.5, 1.1, 0.08, s > 0 ? "#d98f4e" : "#5e93a8", { rx: -0.12 });
      for (let i = 0; i < 4; i++)
        b.cyl(x + s * (15.2 + i * 0.5), h[2], z - 10.6 - (i % 2) * 0.5, 0.17, 0.17, 0.32, LEVELS[i + 1], { seg: 8 });
    }
  }

  // ----------------------------------------------------------------- theatre
  {
    const { x, z, r0, r1, tiers, rise } = THEATRE;
    const stepR = (r1 - r0) / tiers;
    const verts: number[] = [];
    const tint: number[] = [];
    const quad = (p: number[][], c: string) => {
      const k = new Color(c);
      for (const i of [0, 1, 2, 0, 2, 3]) {
        verts.push(...p[i]);
        tint.push(k.r, k.g, k.b);
      }
    };
    const SEG = 30;
    const at = (r: number, a: number, y: number) => [x + Math.cos(a) * r, y, z - Math.sin(a) * r];
    for (let t = 0; t < tiers; t++) {
      const a0 = r0 + t * stepR;
      const a1 = a0 + stepR;
      const y = (t + 1) * rise;
      for (let s = 0; s < SEG; s++) {
        const p = (s / SEG) * Math.PI;
        const q = ((s + 1) / SEG) * Math.PI;
        const aisle = s % 10 === 4 || s % 10 === 5;
        quad([at(a0, q, y - rise), at(a0, p, y - rise), at(a0, p, y), at(a0, q, y)], aisle ? STONE_LIGHT : STONE_DARK);
        quad([at(a0, q, y), at(a0, p, y), at(a1, p, y), at(a1, q, y)], aisle ? STONE_LIGHT : t % 2 ? STONE : "#dcc9a5");
        if (t === tiers - 1)
          quad([at(a1, p, -1), at(a1, q, -1), at(a1, q, y + 0.7), at(a1, p, y + 0.7)], STONE);
      }
      quad([at(a0, 0, -1), at(a1, 0, -1), at(a1, 0, y), at(a0, 0, y)], STONE);
      quad([at(a1, Math.PI, -1), at(a0, Math.PI, -1), at(a0, Math.PI, y), at(a1, Math.PI, y)], STONE);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(verts), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(tint), 3));
    g.setAttribute("aGlow", new BufferAttribute(new Float32Array(verts.length / 3), 1));
    g.computeVertexNormals();
    b.add(g);
    b.cyl(x, 0, z, 5.4, 5.4, 0.06, "#cdb98f", { seg: 40 });
    b.cyl(x, 0, z, 1.1, 1.1, 0.12, STONE_LIGHT, { seg: 24 });
    // Ruined columns either side of the stage.
    for (const s of [-1, 1])
      [0, 1, 2].forEach((i) => {
        const cx = x + s * (8.4 + i * 2.7);
        b.box(cx, 0, z + 3.2, 1.1, 0.35, 1.1, STONE_DARK);
        b.cyl(cx, 0.35, z + 3.2, 0.42, 0.36, 3.6 - i * 0.9, STONE_LIGHT, { seg: 12 });
        if (i === 0) b.box(cx, 3.95, z + 3.2, 1.05, 0.4, 1.05, STONE);
        solid(colliders, cx, z + 3.2, 1.1, 1.1, 0, 4);
      });
    spots.push({
      id: "about",
      x, y: 0, z, r: 2.2,
      title: { en: "The spot where your voice carries", ar: "النقطة التي يُسمَع منها صوتك" },
      verb: V.listen,
      panel: { kind: "about" },
      glow: glow.add(x, 0.16, z, 7, "#ffcf87", { flat: true, level: 0.35, day: 0.7 }),
    });
  }

  // ----------------------------------------------------- the Citadel's temple
  {
    const { x, z, h } = hillPos.qalaa;
    const y = h[2];
    b.box(x, y - 0.6, z - 14.2, 31, 1.05, 5, STONE);
    b.box(x, y - 0.6, z - 11.2, 31.8, 0.8, 1.2, STONE_LIGHT);
    colliders.add({ x0: x - 15.5, x1: x + 15.5, z0: z - 16.7, z1: z - 11.7, y0: y - 1, y1: y + 0.45 });
    data.jobs.forEach((job, i) => {
      const cx = x + (i - 3) * 4.5;
      const tall = 6.6 - Math.abs(i - 3) * 0.55;
      b.box(cx, y + 0.45, z - 14, 1.7, 0.4, 1.7, STONE_DARK);
      b.cyl(cx, y + 0.85, z - 14, 0.62, 0.53, tall, STONE_LIGHT, { seg: 14 });
      b.cyl(cx, y + 0.85 + tall, z - 14, 0.55, 0.85, 0.5, STONE, { seg: 14 });
      b.box(cx, y + 1.35 + tall, z - 14, 1.8, 0.3, 1.8, STONE);
      solid(colliders, cx, z - 14, 1.5, 1.5, y, y + 8);
      spots.push({
        id: `job:${i}`,
        x: cx, y: y + 0.2, z: z - 11.9, r: 2.1,
        title: job.company,
        verb: V.read,
        panel: { kind: "job", index: i },
        glow: glow.add(cx, y + 2, z - 12.9, 5.5, "#ffb35c", { level: 0, day: 0.5 }),
      });
    });
    // A run of architrave still up, over the middle three.
    b.box(x, y + 8.25, z - 14, 10.8, 0.75, 1.5, STONE);
    b.box(x, y + 9, z - 14, 11.2, 0.3, 1.9, STONE_LIGHT);
    // The Umayyad hall and its lead dome.
    b.box(x + 18.6, y - 1, z - 17.2, 6, 4.6, 5.4, STONE);
    b.box(x + 18.6, y + 3.6, z - 17.2, 6.4, 0.4, 5.8, STONE_LIGHT);
    b.dome(x + 18.6, y + 4, z - 17.2, 2.4, "#8a949c");
    solid(colliders, x + 18.6, z - 17.2, 6, 5.4, y - 1, y + 4);
    // Raghadan's flagpole.
    b.cyl(x - 19.5, y - 1, z - 18, 0.28, 0.14, 27, "#dfe3e6", { seg: 10 });
    b.cyl(x - 19.5, y - 0.2, z - 18, 1.1, 0.9, 0.6, STONE_DARK, { seg: 12 });
    solid(colliders, x - 19.5, z - 18, 1.6, 1.6, y - 1, y + 9);
  }
  const flag = buildFlag();
  flag.position.set(hillPos.qalaa.x - 19.4, hillPos.qalaa.h[2] + 21.4, hillPos.qalaa.z - 18);
  meshes.push(flag);

  // ------------------------------------------------- Al-Hussein's universities
  {
    const { x, z, h } = hillPos.hussein;
    const y = h[2];
    data.schools.forEach((school, i) => {
      const cx = x + (i === 0 ? 10.4 : -10.4);
      const tone = i === 0 ? STONE_LIGHT : "#e9d8b8";
      b.box(cx, y - 1, z - 17.6, 15, 6.4, 5.4, tone);
      b.box(cx, y + 5.4, z - 17.6, 15.6, 0.4, 6, STONE_DARK);
      b.box(cx, y - 0.4, z - 14.3, 9.4, 0.7, 1.8, STONE);
      for (const k of [-3.9, -1.3, 1.3, 3.9])
        b.cyl(cx + k, y + 0.3, z - 14.1, 0.28, 0.24, 3.9, "#fffaf0", { seg: 10 });
      b.box(cx, y + 4.1, z - 14.2, 9.6, 0.5, 1.9, STONE_LIGHT);
      b.box(cx, y + 0.3, z - 14.86, 1.8, 2.7, 0.12, WOOD);
      for (const k of [-6.1, 6.1]) {
        b.box(cx + k, y + 0.9, z - 14.86, 1.2, 1.6, 0.1, "#ffcf8a", { glow: 0.55 });
        b.box(cx + k, y + 3, z - 14.86, 1.2, 1.4, 0.1, "#27405c");
      }
      solid(colliders, cx, z - 17.2, 15, 6.6, y - 1, y + 5.8);
      signs.add(cx, y + 4.72, z - 13.2, 9, school.school, { bg: hillById.hussein.color });
      spots.push({
        id: `school:${i}`,
        x: cx, y, z: z - 12.4, r: 2.6,
        title: school.school,
        verb: V.read,
        panel: { kind: "school", index: i },
        glow: glow.add(cx, y + 2.2, z - 13, 6, "#ffc27a", { level: 0, day: 0.4 }),
      });
    });
    // The clock tower between them.
    b.box(x, y - 1, z - 18, 3, 10, 3, STONE);
    b.box(x, y + 9, z - 18, 3.5, 0.4, 3.5, STONE_DARK);
    b.cone(x, y + 9.4, z - 18, 2.3, 2.2, "#7a3b34", 4);
    b.cyl(x, y + 7.2, z - 16.45, 0.95, 0.95, 0.12, "#fff6df", { seg: 24, rx: Math.PI / 2, glow: 0.35 });
    b.box(x, y + 7.24, z - 16.34, 0.07, 0.66, 0.04, "#1c2733");
    b.box(x + 0.22, y + 7.2, z - 16.34, 0.46, 0.07, 0.04, "#1c2733");
    solid(colliders, x, z - 18, 3, 3, y - 1, y + 10);
  }

  // ------------------------------------------------------- Al-Taj's simulators
  const phones: { screen: Mesh<PlaneGeometry, MeshBasicMaterial>; home: CanvasTexture; bar: Mesh; glow: number }[] = [];
  {
    const { x, z, h } = hillPos.taj;
    const y = h[2];
    // A lattice mast that ends in a crown: al-taj is "the crown".
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const g = new BoxGeometry(0.24, 15, 0.24);
      const p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = p.getY(i) / 15 + 0.5;
        const spread = 2.2 * (1 - t) + 0.45 * t;
        p.setXYZ(i, p.getX(i) + sx * spread, p.getY(i), p.getZ(i) + sz * spread);
      }
      b.add(g.translate(x, y + 7.5, z - 17.6), IRON);
    }
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.6) / 6.6;
      const s = 2 * (2.2 * (1 - t) + 0.45 * t);
      b.box(x, y + t * 15, z - 17.6 + s / 2, s, 0.12, 0.12, i % 2 ? "#e8e4da" : RED);
      b.box(x, y + t * 15, z - 17.6 - s / 2, s, 0.12, 0.12, i % 2 ? "#e8e4da" : RED);
      b.box(x + s / 2, y + t * 15, z - 17.6, 0.12, 0.12, s, i % 2 ? "#e8e4da" : RED);
      b.box(x - s / 2, y + t * 15, z - 17.6, 0.12, 0.12, s, i % 2 ? "#e8e4da" : RED);
    }
    solid(colliders, x, z - 17.6, 4.4, 4.4, y, y + 9);
    b.cyl(x, y + 15, z - 17.6, 1.3, 1.6, 0.7, "#d9a441", { seg: 7 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      b.cone(x + Math.cos(a) * 1.4, y + 15.6, z - 17.6 + Math.sin(a) * 1.4, 0.3, 1.2, "#e8b955", 4);
      glow.add(x + Math.cos(a) * 1.4, y + 16.9, z - 17.6 + Math.sin(a) * 1.4, 1.6, "#ffcf6b", { zone: 3 });
    }
    ["iPhone 17", "iPad Pro", "iPhone Air"].forEach((name, i) => {
      const cx = x + (i - 1) * 9;
      const wide = i === 1 ? 3.4 : 2.3;
      b.box(cx, y, z - 11.6, wide + 1, 0.35, 1.4, STONE_DARK);
      b.box(cx, y + 0.35, z - 11.6, wide, 4.5, 0.34, "#8b929e");
      solid(colliders, cx, z - 11.6, wide + 0.6, 1, y, y + 4.8);
      const screen = new Mesh(
        new PlaneGeometry(wide - 0.24, 4.2),
        new MeshBasicMaterial({ color: "#0a0d13" }),
      );
      screen.position.set(cx, y + 2.6, z - 11.41);
      const bar = new Mesh(
        new PlaneGeometry(1, 0.09).translate(0.5, 0, 0),
        new MeshBasicMaterial({ color: "#ffffff" }),
      );
      bar.position.set(cx - 0.7, y + 2.1, z - 11.4);
      bar.scale.x = 0.001;
      bar.visible = false;
      meshes.push(screen, bar);
      const light = glow.add(cx, y + 2.6, z - 13.9, 9, "#8fa8ff", { level: 0, day: 0.3 });
      phones.push({ screen, home: homeScreen(wide - 0.24, 4.2), bar, glow: light });
      spots.push({
        id: `phone:${i}`,
        x: cx, y, z: z - 9.9, r: 2.4,
        title: { en: name, ar: name },
        verb: V.boot,
      });
    });
  }

  // ----------------------------------------------------- Al-Natheef's loudspeaker
  {
    const { x, z, h } = hillPos.natheef;
    const y = h[2];
    // The loudspeaker the music came from, just off the path.
    const px = x + 4;
    b.cyl(px, y, z - 16.4, 0.22, 0.16, 7.4, IRON, { seg: 8 });
    b.box(px, y, z - 16.4, 1.8, 0.7, 1.8, STONE_DARK);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      b.cyl(px + Math.sin(a) * 0.9, y + 6.1 + (i % 2) * 0.5, z - 16.4 + Math.cos(a) * 0.9, 0.75, 0.14, 1.3, "#d9d2c2", {
        seg: 14,
        rx: -Math.PI / 2 * Math.cos(a),
        rz: Math.PI / 2 * Math.sin(a),
      });
    }
    solid(colliders, px, z - 16.4, 1.6, 1.6, y, y + 7);
    for (const lz of [-9.4, -18.4])
      for (const s of [-1, 1]) {
        b.cyl(x + s * 6, y, z + lz, 0.09, 0.07, 3, WOOD, { seg: 6 });
        b.cyl(x + s * 19, y, z + lz, 0.09, 0.07, 3, WOOD, { seg: 6 });
        b.box(x + s * 12.5, y + 2.86, z + lz, 13, 0.035, 0.035, "#e9e4d8");
      }
  }
  const laundry = buildLaundry();
  laundry.visible = false;
  meshes.push(laundry);

  // --------------------------------------------------- Al-Ashrafieh's mosque
  const lanterns: { x: number; y: number; z: number; glow: number; pool: number }[] = [];
  {
    const { x, z, h } = hillPos.ashrafieh;
    const y = h[2];
    const BLACK = "#33343b";
    const WHITE = "#f7f2e6";
    const cz = z - 17.6;
    // Abu Darwish: alternating courses of black and white stone.
    for (let i = 0; i < 12; i++)
      b.box(x, y - 0.4 + i * 0.52, cz, 19, 0.52, 6.2, i % 2 ? BLACK : WHITE);
    b.box(x, y + 5.84, cz, 19.4, 0.3, 6.6, WHITE);
    for (let i = 0; i < 20; i++)
      b.box(x - 9.2 + i * 0.97, y + 6.14, cz + 3, 0.5, 0.55, 0.3, i % 2 ? BLACK : WHITE);
    for (const k of [-6.6, -3.6, 3.6, 6.6]) {
      b.box(x + k, y + 1, cz + 3.12, 1.2, 2.3, 0.06, "#ffbf6e", { glow: 0.6 });
      b.cyl(x + k, y + 3.27, cz + 3.12, 0.6, 0.6, 0.06, "#ffbf6e", { seg: 16, rx: Math.PI / 2, glow: 0.6 });
    }
    b.box(x, y, cz + 3.2, 2.7, 3.4, 0.2, WHITE);
    b.box(x, y, cz + 3.34, 1.7, 2.5, 0.1, "#3d6b56");
    b.cyl(x, y + 2.45, cz + 3.34, 0.85, 0.85, 0.1, "#3d6b56", { seg: 18, rx: Math.PI / 2 });
    b.cyl(x, y + 6.1, cz, 2.9, 2.9, 0.9, WHITE, { seg: 24 });
    b.dome(x, y + 7, cz, 2.8, "#e9e3d3", 1.05);
    for (const s of [-1, 1]) b.dome(x + s * 6.4, y + 6.1, cz, 1.3, "#e9e3d3", 1.05);
    const crescent = (cx: number, cy: number) => {
      const t = new TorusGeometry(0.3, 0.07, 6, 16, Math.PI * 1.5);
      t.rotateZ(Math.PI * 0.75 - Math.PI / 2 + Math.PI / 4 + 0.3);
      b.box(cx, cy - 0.5, cz, 0.08, 0.6, 0.08, "#d9a441");
      b.add(t.translate(cx, cy + 0.38, cz), "#e3b04b", 0.25);
    };
    crescent(x, y + 10.4);
    for (const [s, tall] of [[-1, 24], [1, 17]] as const) {
      const mx = x + s * 11.2;
      for (let i = 0; i < tall; i++)
        b.cyl(mx, y - 0.4 + i * 0.6, cz + 1, 1.05 - i * 0.008, 1.05 - i * 0.008, 0.6, i % 2 ? BLACK : WHITE, { seg: 10 });
      const top = y - 0.4 + tall * 0.6;
      b.cyl(mx, top - 2.6, cz + 1, 1.1, 1.65, 0.4, WHITE, { seg: 10 });
      b.cyl(mx, top - 2.2, cz + 1, 1.65, 1.65, 0.45, BLACK, { seg: 10 });
      b.dome(mx, top, cz + 1, 1, "#e9e3d3", 1.5);
      const t = top + 1.9;
      b.box(mx, t - 0.5, cz + 1, 0.07, 0.6, 0.07, "#d9a441");
      b.ball(mx, t + 0.2, cz + 1, 0.16, "#e3b04b", { glow: 0.3 });
      glow.add(mx, top - 1.4, cz + 1, 4.6, "#7dffb0", { zone: 6, day: 0.1 });
      solid(colliders, mx, cz + 1, 2, 2, y - 1, top);
    }
    solid(colliders, x, cz, 19.2, 6.6, y - 1, y + 6.4);
    ([[-15, -8.6], [-7.8, -10.6], [0, -9.4], [7.8, -10.6], [15, -8.6]] as const).forEach(([lx, lz]) => {
      const px = x + lx;
      const pz = z + lz;
      b.cyl(px, y, pz, 0.35, 0.28, 0.3, STONE_DARK, { seg: 8 });
      b.cyl(px, y + 0.3, pz, 0.08, 0.07, 1.5, IRON, { seg: 6 });
      b.cyl(px, y + 1.8, pz, 0.16, 0.3, 0.16, "#c9973a", { seg: 6 });
      b.cyl(px, y + 1.96, pz, 0.26, 0.26, 0.55, "#ffd9a3", { seg: 6, glow: 0.12 });
      b.cone(px, y + 2.51, pz, 0.36, 0.4, "#c9973a", 6);
      lanterns.push({
        x: px, y, z: pz,
        glow: glow.add(px, y + 2.25, pz, 4.4, "#ffb44f", { level: 0, day: 0.6 }),
        pool: glow.add(px, y + 0.07, pz, 7.5, "#ffa845", { level: 0, day: 0.25, flat: true }),
      });
    });
  }

  // ---------------------------------------------------------- Jabal Amman's pitch
  const pitch = { x: hillPos.amman.x, z: hillPos.amman.z - 13.4, y: hillPos.amman.h[2], hw: 13, hd: 6, goal: 2.3 };
  {
    const c = document.createElement("canvas");
    c.width = 1040;
    c.height = 480;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 13; i++) {
      g.fillStyle = i % 2 ? "#3f9a52" : "#46a65a";
      g.fillRect(i * 80, 0, 80, 480);
    }
    g.strokeStyle = "#f4fff2";
    g.lineWidth = 5;
    g.strokeRect(12, 12, 1016, 456);
    g.beginPath();
    g.moveTo(520, 12);
    g.lineTo(520, 468);
    g.stroke();
    g.beginPath();
    g.arc(520, 240, 80, 0, 7);
    g.stroke();
    for (const s of [0, 1]) {
      g.strokeRect(s ? 1028 - 130 : 12, 100, 130, 280);
      g.beginPath();
      g.arc(s ? 1028 - 100 : 112, 240, 5, 0, 7);
      g.fillStyle = "#fff";
      g.fill();
    }
    const map = new CanvasTexture(c);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 8;
    const turf = new Mesh(
      new PlaneGeometry(pitch.hw * 2, pitch.hd * 2).rotateX(-Math.PI / 2),
      new MeshLambertMaterial({ map }),
    );
    turf.position.set(pitch.x, pitch.y + 0.05, pitch.z);
    turf.receiveShadow = true;
    meshes.push(turf);
    for (const s of [-1, 1]) {
      const gx = pitch.x + s * pitch.hw;
      for (const k of [-1, 1]) {
        b.cyl(gx, pitch.y, pitch.z + k * pitch.goal, 0.08, 0.08, 2.1, "#ffffff", { seg: 6 });
        b.cyl(gx + s * 1.3, pitch.y, pitch.z + k * pitch.goal, 0.05, 0.05, 1.3, "#dfe5ea", { seg: 5 });
        b.box(gx + s * 0.65, pitch.y + 1.68, pitch.z + k * pitch.goal, 1.54, 0.05, 0.05, "#dfe5ea", { rz: -s * 0.55 });
      }
      b.box(gx, pitch.y + 2.05, pitch.z, 0.16, 0.16, pitch.goal * 2 + 0.1, "#ffffff");
      for (let i = 0; i <= 8; i++) {
        const nz = pitch.z - pitch.goal + (i / 8) * pitch.goal * 2;
        b.box(gx + s * 1.3, pitch.y, nz, 0.025, 1.3, 0.025, "#eef2f5");
        b.box(gx + s * 0.65, pitch.y + 1.68, nz, 1.54, 0.025, 0.025, "#eef2f5", { rz: -s * 0.55 });
      }
      for (let i = 1; i <= 4; i++)
        b.box(gx + s * 1.3, pitch.y + i * 0.3, pitch.z, 0.025, 0.025, pitch.goal * 2, "#eef2f5");
      for (const k of [-1, 1]) {
        const px = pitch.x + s * 9;
        const pz = pitch.z + k * (pitch.hd + 0.9);
        if (k > 0) continue;
        b.cyl(px, pitch.y, pz, 0.13, 0.09, 7.5, "#cfd4d8", { seg: 6 });
        b.box(px, pitch.y + 7.3, pz + 0.15, 2.2, 0.9, 0.25, "#fff6d8", { rx: 0.5, glow: 0.4 });
        glow.add(px, pitch.y + 7.8, pz + 0.5, 7, "#fff1c4", { zone: 4 });
        glow.add(px, pitch.y + 0.12, pz + 5, 16, "#dfffd0", { zone: 4, flat: true, day: 0, level: 0.5 });
        solid(colliders, px, pz, 0.3, 0.3, pitch.y, pitch.y + 7);
      }
    }
  }

  // ----------------------------------------------------------------- downtown
  data.skills.forEach((skill, i) => {
    const x = 44 + (i % 4) * 6.1;
    const z = i < 4 ? 2.6 : 12.4;
    const tint = ["#b3262e", "#1f6f78", "#c98a2b", "#3b6b3f", "#33568f", "#7d4a76", "#a8542f", "#2f7f86"][i];
    for (const s of [-1, 1])
      for (const k of [-1, 1]) b.cyl(x + s * 2.2, 0, z + k * 1.1, 0.07, 0.07, k > 0 ? 2.5 : 3, WOOD, { seg: 6 });
    b.box(x, 0, z + 0.2, 4.2, 1, 1.5, "#8a5a3a");
    b.box(x, 1, z + 0.2, 4.4, 0.1, 1.7, "#a9744c");
    for (let k = 0; k < 8; k++)
      b.box(x - 2.19 + k * 0.625, 2.62, z + 0.1, 0.625, 0.09, 2.7, k % 2 ? "#f5ecd8" : tint, { rx: 0.2 });
    for (let k = 0; k < 5; k++) {
      const bx = x - 1.7 + k * 0.85;
      b.box(bx, 1.1, z + 0.3, 0.75, 0.22, 1.1, WOOD, { rx: 0.16 });
      for (let m = 0; m < 6; m++)
        b.ball(bx - 0.22 + (m % 3) * 0.22, 1.42 + (m < 3 ? 0.06 : 0), z + (m < 3 ? 0.05 : 0.42), 0.13,
          ["#d8572a", "#e8b23a", "#5f8f3a", "#8c2f45", tint][(k + i) % 5], { seg: 6 });
    }
    solid(colliders, x, z + 0.2, 4.3, 1.7, 0, 1.2);
    signs.add(x, 2.98, z + 1.42, 4.5, skill.name, { bg: tint });
    spots.push({
      id: `skill:${i}`,
      x, y: 0, z: z + 2.1, r: 2,
      title: skill.name,
      verb: V.look,
      panel: { kind: "skill", index: i },
      glow: glow.add(x, 2.3, z + 1, 4.4, "#ffbe6e", { level: 0, day: 0.35 }),
    });
  });

  {
    // The post office: how to reach me.
    const x = -52;
    const z = 6.6;
    b.box(x, 0, z, 11, 4.8, 5, STONE_LIGHT);
    b.box(x, 4.8, z, 11.5, 0.35, 5.5, STONE_DARK);
    for (const k of [-3.7, 3.7]) {
      b.box(x + k, 1, z + 2.52, 1.7, 1.9, 0.06, "#ffcf8a", { glow: 0.5 });
      b.box(x + k, 0.9, z + 2.6, 2, 0.12, 0.3, STONE_DARK);
    }
    b.box(x, 0, z + 2.52, 1.9, 2.8, 0.08, "#1b4a7a");
    signs.add(x, 3.3, z + 2.62, 8.6, { en: "Post office", ar: "مكتب البريد" }, { bg: RED });
    b.cyl(x + 2, 0, z + 3.5, 0.42, 0.42, 1.35, RED, { seg: 12 });
    b.dome(x + 2, 1.35, z + 3.5, 0.44, RED, 0.8);
    b.box(x + 2, 1.05, z + 3.9, 0.45, 0.07, 0.1, "#22252c");
    solid(colliders, x, z, 11, 5, 0, 5.1);
    solid(colliders, x + 2, z + 3.5, 0.8, 0.8, 0, 1.7);
    spots.push({
      id: "contact",
      x: x + 1, y: 0, z: z + 4.6, r: 2.8,
      title: { en: "Post office", ar: "مكتب البريد" },
      verb: V.write,
      panel: { kind: "contact" },
      glow: glow.add(x, 1.8, z + 3.2, 6.4, "#ffc27a", { level: 0.3, day: 0.3 }),
    });
  }

  {
    // The service-taxi stand.
    b.cyl(-24.6, 0, -2.75, 0.08, 0.08, 3.3, IRON, { seg: 6 });
    signs.add(-22.6, 2.3, -2.55, 4.2, { en: "Service taxi", ar: "موقف السرفيس" }, { bg: "#123f6d" });
    b.box(-22.6, 2.2, -2.62, 4.4, 0.92, 0.08, "#0d2b4a");
    b.cyl(-20.6, 0, -2.75, 0.08, 0.08, 3.3, IRON, { seg: 6 });
    spots.push({
      id: "taxi",
      x: -22.6, y: 0, z: -1, r: 2.6,
      title: { en: "Service taxi", ar: "موقف السرفيس" },
      verb: V.ride,
    });
    // Fountain, for the cat who likes water.
    b.cyl(-13, 0, 8, 2.7, 2.7, 0.55, STONE, { seg: 8 });
    b.cyl(-13, 0.5, 8, 2.35, 2.35, 0.08, "#4fa3ad", { seg: 24, glow: 0.12 });
    b.cyl(-13, 0, 8, 0.4, 0.28, 1.4, STONE_LIGHT, { seg: 8 });
    b.cyl(-13, 1.4, 8, 0.35, 0.95, 0.28, STONE_LIGHT, { seg: 12 });
    solid(colliders, -13, 8, 4.7, 4.7, 0, 0.56);
    for (const [x, z] of [[9, 3], [9, 13], [-6, 14]]) {
      b.box(x, 0.42, z, 2.6, 0.12, 0.7, WOOD);
      for (const s of [-1, 1]) b.box(x + s, 0, z, 0.2, 0.42, 0.6, IRON);
      solid(colliders, x, z, 2.6, 0.7, 0, 0.55);
    }
  }

  // Enamel plates where each hill's path leaves the main street.
  for (const hill of HILL_POS) {
    const z = hill.back ? -2.4 : -13.4;
    const info = hillById[hill.id];
    b.cyl(hill.x + 4, 0, z - 0.15, 0.08, 0.08, 3.4, IRON, { seg: 6 });
    b.cyl(hill.x + 8, 0, z - 0.15, 0.08, 0.08, 3.4, IRON, { seg: 6 });
    b.box(hill.x + 6, 2.3, z - 0.02, 4.8, 0.98, 0.08, "#0d2b4a");
    signs.add(hill.x + 6, 2.35, z + 0.06, 4.6, info.name, { bg: "#123f6d", ink: "#ffffff" });
    solid(colliders, hill.x + 4, z, 0.3, 0.3, 0, 3);
    solid(colliders, hill.x + 8, z, 0.3, 0.3, 0, 3);
  }

  return { builder: b, spots, meshes, steps, paintStep, stepZ, phones, lanterns, laundry, pitch };
}

/** What a booted simulator shows: a clock and a grid of app icons. */
function homeScreen(w: number, h: number) {
  const c = document.createElement("canvas");
  c.height = 512;
  c.width = Math.round((512 * w) / h);
  const g = c.getContext("2d")!;
  const sky = g.createLinearGradient(0, 0, c.width, 512);
  sky.addColorStop(0, "#3f63c9");
  sky.addColorStop(1, "#8a5fc0");
  g.fillStyle = sky;
  g.fillRect(0, 0, c.width, 512);
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.font = "700 64px sans-serif";
  g.fillText("9:41", c.width / 2, 104);
  const tints = ["#ffc65c", "#43d35c", "#ff6f61", "#fbf6ea", "#46b7c4", "#ff9f45", "#c9d4ff", "#e0628a"];
  const cols = Math.round(c.width / 78);
  const gap = c.width / (cols + 0.4);
  const size = gap * 0.68;
  for (let i = 0; i < cols * 4; i++) {
    const row = Math.floor(i / cols);
    const x = gap * (0.2 + (i % cols) + 0.16);
    // The last row is the dock.
    const y = row === 3 ? 428 : 150 + row * gap * 1.02;
    g.fillStyle = tints[(i * 3 + row) % tints.length];
    g.beginPath();
    g.roundRect(x, y, size, size, size * 0.24);
    g.fill();
  }
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  return map;
}

/** Jordan's flag. The star has seven points; Amman began on seven hills. */
function buildFlag() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  ["#1a1a1a", "#ffffff", "#1c7a3e"].forEach((fill, i) => {
    g.fillStyle = fill;
    g.fillRect(0, (i * 256) / 3, 512, 256 / 3 + 1);
  });
  g.fillStyle = "#c8102e";
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(256, 128);
  g.lineTo(0, 256);
  g.fill();
  g.fillStyle = "#fff";
  g.beginPath();
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 9 : 20;
    g.lineTo(84 + Math.cos(a) * r, 128 + Math.sin(a) * r);
  }
  g.fill();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const material = cityMaterial({ map, side: DoubleSide }, "flag", {
    vertexPars: "uniform float uTime;",
    vertex:
      "float w = position.x / 9.0; transformed.z += sin(position.x * 0.9 - uTime * 3.2) * 0.6 * w; transformed.y += sin(position.x * 0.6 - uTime * 2.4) * 0.22 * w - w * w * 0.5;",
    fragment: "glow += diffuseColor.rgb * 0.18;",
  });
  return new Mesh(new PlaneGeometry(9, 4.5, 24, 6).translate(4.5, 0, 0), material);
}

/** White sheets that come out on the line once the hill is quiet. */
function buildLaundry() {
  const { x, z, h } = hillPos.natheef;
  const material = cityMaterial({ side: DoubleSide }, "laundry", {
    vertexPars: "uniform float uTime;",
    vertex:
      "float hang = 0.5 - position.y; transformed.z += sin(uTime * 2.0 + instanceMatrix[3].x + position.x * 2.0) * 0.28 * hang;",
    fragment: "glow += diffuseColor.rgb * 0.1;",
  });
  const mesh = new InstancedMesh(new PlaneGeometry(1, 1, 6, 6), material, 24);
  const tints = ["#ffffff", "#fdf8ee", "#eaf4f3", "#ffffff"];
  let i = 0;
  for (const lz of [-9.4, -18.4])
    for (const s of [-1, 1])
      for (let k = 0; k < 6; k++) {
        const w = 1.5 + ((k * 7) % 3) * 0.2;
        place(mesh, i, x + s * (7.4 + k * 2.05), h[2] + 1.95, z + lz, w, 1.75, 1);
        mesh.setColorAt(i++, new Color(tints[k % 4]));
      }
  mesh.castShadow = true;
  return mesh as Mesh;
}

/** Ambient houses' colour: Amman's by-laws ask for limestone, and it shows. */
export const HOUSE_TONES = ["#f1e8d3", "#e6d6b6", "#f7f0e0", "#dfcfae", "#eee0c4", "#f3e9d8", "#e4d5bd"];
