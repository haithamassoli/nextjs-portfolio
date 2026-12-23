import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Mesh,
  SRGBColorSpace,
  Sprite,
  SpriteMaterial,
  type Material,
} from "three";

import { Builder, place } from "./kit";
import {
  THEATRE,
  clamp,
  damp,
  ground,
  hillPos,
  lerp,
  rng,
} from "./world";

const SKIN = "#e2ae86";
const HAIR = "#1d2433";
const SWEATER = "#16365f";
const TROUSERS = "#d9c7a2";
const SHOE = "#f3efe6";
const SCARF = "#c0262f";

export type HeroPose = {
  speed: number;
  grounded: boolean;
  vy: number;
  dt: number;
  time: number;
};

/**
 * Haitham, after the avatar on the main site: swept hair, beard, navy sweater
 * and no facial features. The author of three face-hiding apps gets no face.
 */
export function createHero(material: Material) {
  const root = new Group();
  const body = new Group();
  root.add(body);
  const part = (parent: Group, build: (b: Builder) => void, x = 0, y = 0, z = 0) => {
    const g = new Group();
    g.position.set(x, y, z);
    const b = new Builder();
    build(b);
    const mesh = new Mesh(b.build(), material);
    mesh.castShadow = true;
    g.add(mesh);
    parent.add(g);
    return g;
  };

  const torso = part(body, (b) => {
    b.cyl(0, 0, 0, 0.25, 0.3, 0.52, SWEATER, { seg: 10 });
    b.ball(0, 0.5, 0, 0.3, SWEATER, { sy: 0.55 });
    // Laptop bag.
    b.box(0, 0.06, -0.33, 0.42, 0.46, 0.18, "#7a4b30");
    b.box(0, 0.3, -0.44, 0.34, 0.16, 0.06, "#5f3822");
    b.box(0, 0.16, -0.43, 0.09, 0.09, 0.04, "#e8c06a");
  }, 0, 0.66);
  const head = part(torso, (b) => {
    b.cyl(0, -0.06, 0, 0.1, 0.1, 0.14, SKIN, { seg: 8 });
    b.ball(0, 0.27, 0, 0.27, SKIN, { sy: 1.08, seg: 14 });
    b.ball(0, 0.16, 0.05, 0.255, HAIR, { sy: 0.72, sz: 0.98, seg: 12 });
    b.ball(0, 0.4, -0.045, 0.29, HAIR, { sy: 0.72, seg: 12 });
    b.ball(0.06, 0.56, 0.12, 0.19, HAIR, { sx: 1.25, sy: 0.62, sz: 0.95, seg: 9 });
    b.ball(-0.27, 0.24, 0, 0.065, SKIN, { seg: 6 });
    b.ball(0.27, 0.24, 0, 0.065, SKIN, { seg: 6 });
  }, 0, 0.62);
  part(torso, (b) => {
    b.cyl(0, 0, 0, 0.27, 0.19, 0.15, SCARF, { seg: 9 });
    b.cyl(0, 0.05, 0, 0.245, 0.215, 0.05, "#f3ece0", { seg: 9 });
  }, 0, 0.52);
  const tails = [-1, 1].map((s) =>
    part(torso, (b) => {
      for (let i = 0; i < 4; i++)
        b.box(0, -0.13 - i * 0.12, -0.02 * i, 0.13, 0.13, 0.035, i % 2 ? "#f3ece0" : SCARF);
    }, s * 0.1, 0.58, -0.22),
  );
  const arms = [-1, 1].map((s) =>
    part(torso, (b) => {
      b.cyl(0, -0.44, 0, 0.075, 0.1, 0.46, SWEATER, { seg: 7 });
      b.ball(0, -0.48, 0, 0.085, SKIN, { seg: 7 });
    }, s * 0.34, 0.46),
  );
  const legs = [-1, 1].map((s) =>
    part(body, (b) => {
      b.cyl(0, -0.56, 0, 0.09, 0.13, 0.58, TROUSERS, { seg: 7 });
      b.box(0, -0.66, 0.05, 0.18, 0.13, 0.32, SHOE);
      b.box(0, -0.67, 0.05, 0.19, 0.045, 0.34, SCARF);
    }, s * 0.13, 0.67),
  );

  let phase = 0;
  let squash = 0;
  let run = 0;

  return {
    root,
    /** Feet hit the ground twice a cycle; the caller plays a step on each. */
    update({ speed, grounded, vy, dt, time }: HeroPose): boolean {
      const before = Math.floor(phase / Math.PI);
      run = damp(run, grounded ? clamp(speed / 9, 0, 1.2) : 0, 12, dt);
      phase += dt * speed * 1.55;
      const swing = Math.sin(phase) * run;
      const idle = 1 - Math.min(1, run * 2);
      const air = grounded ? 0 : 1;
      legs[0].rotation.x = air ? lerp(legs[0].rotation.x, -0.9, 0.2) : swing * 0.95;
      legs[1].rotation.x = air ? lerp(legs[1].rotation.x, 0.5, 0.2) : -swing * 0.95;
      arms[0].rotation.x = air ? lerp(arms[0].rotation.x, -2.3, 0.15) : -swing * 0.85;
      arms[1].rotation.x = air ? lerp(arms[1].rotation.x, -2.3, 0.15) : swing * 0.85;
      arms[0].rotation.z = -0.12 - air * 0.4;
      arms[1].rotation.z = 0.12 + air * 0.4;
      torso.rotation.x = run * 0.2;
      torso.rotation.y = swing * 0.14;
      head.rotation.x = -run * 0.13 + Math.sin(time * 1.3) * 0.03 * idle;
      head.rotation.y = Math.sin(time * 0.5) * 0.3 * idle;
      squash = damp(squash, 0, 11, dt);
      body.position.y = Math.abs(Math.cos(phase)) * 0.09 * run + Math.sin(time * 2.2) * 0.012 * idle;
      const stretch = grounded ? -squash : clamp(vy * 0.012, -0.1, 0.14);
      body.scale.set(1 - stretch * 0.6, 1 + stretch, 1 - stretch * 0.6);
      tails.forEach((tail, i) => {
        const lift = clamp(speed * 0.09 - vy * 0.05, -0.2, 1.7);
        tail.rotation.x = damp(tail.rotation.x, lift + Math.sin(time * 9 + i * 2) * 0.12 * (0.2 + run), 9, dt);
        tail.rotation.z = Math.sin(time * 5 + i) * 0.12 * run;
      });
      return grounded && speed > 1 && Math.floor(phase / Math.PI) !== before;
    },
    land(force: number) {
      squash = clamp(force * 0.018, 0.04, 0.26);
    },
  };
}

// ------------------------------------------------------------------- cats

export type Cat = { x: number; y: number; z: number; ry: number };

/** One per interest in the profile, each somewhere that suits it. */
export const CAT_SPOTS: Cat[] = [
  { x: hillPos.amman.x + 4.5, y: hillPos.amman.h[2], z: hillPos.amman.z - 6.2, ry: 3.5 },
  { x: hillPos.ashrafieh.x + 4, y: hillPos.ashrafieh.h[2], z: hillPos.ashrafieh.z - 8, ry: 0.6 },
  { x: hillPos.weibdeh.x + 4.2, y: hillPos.weibdeh.h[2], z: hillPos.weibdeh.z - 7.6, ry: -0.4 },
  { x: hillPos.hussein.x - 4.4, y: hillPos.hussein.h[2], z: hillPos.hussein.z - 9, ry: 0.5 },
  { x: -10.8, y: 0.56, z: 9.2, ry: 2.4 },
  { x: THEATRE.x - 5, y: THEATRE.rise * 3, z: THEATRE.z - 7.6, ry: 0.5 },
];

const COATS = [
  ["#e39a4b", "#fff3e0"],
  ["#f4efe6", "#d9cfc0"],
  ["#4a4650", "#f2ece2"],
  ["#a99784", "#efe5d6"],
  ["#8b8f98", "#f4f1ea"],
  ["#2f2d33", "#2f2d33"],
];

export function createCats(material: Material) {
  const group = new Group();
  const cats = CAT_SPOTS.map((spot, i) => {
    const [coat, belly] = COATS[i];
    const cat = new Group();
    const b = new Builder();
    b.ball(0, 0.2, -0.04, 0.2, coat, { sx: 0.85, sy: 0.9, sz: 1.25, seg: 9 });
    b.ball(0, 0.32, 0.12, 0.15, belly, { sy: 1.25, seg: 8 });
    b.ball(0, 0.56, 0.17, 0.17, coat, { sx: 1.1, seg: 10 });
    b.ball(0, 0.51, 0.3, 0.075, belly, { sx: 1.3, sy: 0.8, seg: 7 });
    for (const s of [-1, 1]) {
      b.cone(s * 0.1, 0.67, 0.15, 0.07, 0.15, coat, 4);
      b.box(s * 0.07, 0, 0.22, 0.075, 0.26, 0.08, belly);
      b.ball(s * 0.13, 0.08, -0.1, 0.1, coat, { sz: 1.5, sy: 0.8, seg: 7 });
    }
    const body = new Mesh(b.build(), material);
    body.castShadow = true;
    const t = new Builder();
    for (let k = 0; k < 6; k++)
      t.ball(0, 0.03 + k * 0.095, -0.03 - Math.sin(k * 0.55) * 0.12, 0.05, k > 3 ? belly : coat, { sy: 1.4, seg: 6 });
    const tail = new Mesh(t.build(), material);
    tail.position.set(0, 0.1, -0.26);
    cat.add(body, tail);
    cat.position.set(spot.x, spot.y, spot.z);
    cat.rotation.y = spot.ry;
    group.add(cat);
    return { cat, tail, hop: 0, look: spot.ry };
  });
  return {
    group,
    pet(i: number) {
      cats[i].hop = 1;
    },
    update(dt: number, time: number, px: number, pz: number) {
      cats.forEach(({ cat, tail }, i) => {
        const c = cats[i];
        tail.rotation.z = Math.sin(time * 1.7 + i * 2) * 0.5;
        const dx = px - cat.position.x;
        const dz = pz - cat.position.z;
        if (dx * dx + dz * dz < 36) {
          const want = Math.atan2(dx, dz);
          const turn = Math.atan2(Math.sin(want - cat.rotation.y), Math.cos(want - cat.rotation.y));
          cat.rotation.y += turn * Math.min(1, dt * 4);
        }
        c.hop = Math.max(0, c.hop - dt * 2.2);
        cat.position.y = CAT_SPOTS[i].y + Math.sin(c.hop * Math.PI) * 0.45;
        cat.scale.setScalar(1.18 + Math.sin(time * 2.3 + i) * 0.012);
      });
    },
  };
}

// ---------------------------------------------------------------- pigeons

type Bird = {
  x: number; y: number; z: number;
  hx: number; hy: number; hz: number;
  fly: number; ry: number; t: number;
};

/** The plaza flock. Walk into it and it goes up; it comes back when you leave. */
export function createPigeons(material: Material, onFlush: () => void) {
  const N = 26;
  const rand = rng(41);
  const b = new Builder();
  b.ball(0, 0.16, 0, 0.12, "#8d93a3", { sz: 1.65, seg: 7 });
  b.ball(0, 0.25, 0.15, 0.065, "#5d7f7a", { seg: 6 });
  b.ball(0, 0.33, 0.17, 0.052, "#6d7488", { seg: 6 });
  b.box(0, 0.31, 0.225, 0.018, 0.018, 0.04, "#4a4148");
  b.box(0, 0.14, -0.25, 0.1, 0.025, 0.16, "#5a5f6e");
  const w = new Builder();
  w.box(0.17, 0, 0, 0.3, 0.02, 0.18, "#c5cad6");
  w.box(0.38, 0, -0.03, 0.16, 0.018, 0.13, "#5a5f6e");
  const body = new InstancedMesh(b.build(), material, N);
  const wings = new InstancedMesh(w.build(), material, N * 2);
  body.castShadow = true;
  for (const m of [body, wings]) {
    m.frustumCulled = false;
    m.instanceMatrix.setUsage(DynamicDrawUsage);
  }
  const birds: Bird[] = Array.from({ length: N }, () => {
    const a = rand() * 6.28;
    const r = Math.sqrt(rand()) * 4.4;
    const x = 5 + Math.cos(a) * r * 1.5;
    const z = 7.5 + Math.sin(a) * r;
    return { x, y: 0, z, hx: x, hy: 0, hz: z, fly: 0, ry: a, t: rand() * 9 };
  });
  let away = 0;
  return {
    meshes: [body, wings],
    update(dt: number, time: number, px: number, pz: number, speed: number) {
      away -= dt;
      const near = birds.some((o) => o.fly === 0 && Math.hypot(o.x - px, o.z - pz) < 2.3);
      if (near && speed > 2.5 && away <= 0) {
        away = 14;
        onFlush();
        birds.forEach((o) => {
          o.fly = 1;
          o.t = -rand() * 0.45;
          const a = Math.atan2(o.z - pz, o.x - px) + (rand() - 0.5);
          o.hx = o.x + Math.cos(a) * 14;
          o.hz = o.z - Math.abs(Math.sin(a)) * 16 - 8;
          o.hy = 11 + rand() * 5;
          o.ry = a;
        });
      }
      if (away < 5 && birds[0].fly === 1)
        birds.forEach((o) => {
          const a = rand() * 6.28;
          const r = Math.sqrt(rand()) * 4.4;
          o.hx = 5 + Math.cos(a) * r * 1.5;
          o.hz = 7.5 + Math.sin(a) * r;
          o.hy = 0;
          o.fly = 2;
          o.t = -rand() * 1.4;
        });
      birds.forEach((o, i) => {
        o.t += dt;
        let flap = 0;
        let peck = 0;
        if (o.fly && o.t > 0) {
          const k = o.fly === 1 ? 1.1 : 1.5;
          // Circle while up, so the flock reads as a flock.
          const cx = o.hx + (o.fly === 1 ? Math.cos(time * 0.9 + i * 0.4) * 6 : 0);
          const cz = o.hz + (o.fly === 1 ? Math.sin(time * 0.9 + i * 0.4) * 5 : 0);
          const ox = o.x;
          const oz = o.z;
          o.x = damp(o.x, cx, k, dt);
          o.z = damp(o.z, cz, k, dt);
          o.y = damp(o.y, o.hy, k * 1.2, dt);
          if (Math.hypot(o.x - ox, o.z - oz) > 0.001) o.ry = Math.atan2(o.x - ox, o.z - oz);
          flap = Math.sin(time * 26 + i) * 0.9;
          if (o.fly === 2 && o.y < 0.05) {
            o.fly = 0;
            o.y = 0;
          }
        } else if (!o.fly) {
          peck = Math.max(0, Math.sin(o.t * 2.3 + i)) ** 8 * 0.7;
          if (Math.sin(o.t * 0.7 + i * 1.7) > 0.93) {
            o.ry += dt * 2.4 * (i % 2 ? 1 : -1);
            o.x += Math.sin(o.ry) * dt * 0.5;
            o.z += Math.cos(o.ry) * dt * 0.5;
          }
        }
        place(body, i, o.x, o.y, o.z, 1.15, 1.15, 1.15, o.ry, peck);
        for (const s of [0, 1])
          place(wings, i * 2 + s, o.x, o.y + 0.24, o.z, o.fly ? 1.15 : 0.5, 1.15, 1.15, o.ry + s * Math.PI, 0, flap + (o.fly ? 0 : -1.15));
      });
      body.instanceMatrix.needsUpdate = true;
      wings.instanceMatrix.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------- cars

type Loop = { x0: number; x1: number; z0: number; z1: number };
const LANES: Loop[] = [
  { x0: -36, x1: 36, z0: -10, z1: 87.6 },
  { x0: -32.2, x1: 32.2, z0: -6, z1: 84 },
  { x0: -104, x1: 104, z0: -10, z1: 87.6 },
  { x0: -100.2, x1: 100.2, z0: -6, z1: 84 },
];

export function createCars(material: Material, onHonk: (x: number) => void) {
  const make = (paint: string, sign: string | null) => {
    const b = new Builder();
    b.box(0, 0.34, 0, 1.75, 0.62, 4, paint);
    b.box(0, 0.92, -0.15, 1.5, 0.6, 2.1, "#2a3947");
    b.box(0, 1.44, -0.15, 1.46, 0.1, 1.95, paint);
    for (const s of [-1, 1]) {
      b.box(s * 0.55, 0.62, 2.0, 0.36, 0.2, 0.06, "#fff2c9", { glow: 1.2 });
      b.box(s * 0.6, 0.62, -2.0, 0.34, 0.18, 0.06, "#e0333a", { glow: 0.9 });
      for (const k of [-1.25, 1.25]) {
        const wheel = new Builder();
        wheel.cyl(0, 0, 0, 0.36, 0.36, 0.24, "#1f2126", { seg: 12, rz: Math.PI / 2 });
        b.add(wheel.build().translate(s * 0.82, 0.24, k), "#1f2126");
      }
      b.box(s * 0.75, 0.96, -0.15, 0.05, 0.5, 0.1, paint);
    }
    if (sign) b.box(0, 1.54, -0.1, 0.7, 0.24, 0.26, sign, { glow: 0.8 });
    return b.build();
  };
  const models = [make("#f3f1ea", "#fff0c0"), make("#e8b524", "#fff0c0"), make("#8fa3ad", null)];
  const PLAN = [0, 0, 1, 0, 2, 0, 1, 0, 2, 0];
  const group = new Group();
  const cars = PLAN.map((model, i) => {
    const mesh = new Mesh(models[model], material);
    mesh.castShadow = true;
    group.add(mesh);
    const lane = LANES[i % 4];
    const dir = i % 2 ? -1 : 1;
    const length = 2 * (lane.x1 - lane.x0 + lane.z1 - lane.z0);
    return { mesh, lane, dir, length, s: ((i * 0.37) % 1) * length, v: 0, max: 7 + (i % 3) * 1.4, honk: 0, ry: 0, x: 0, z: 0 };
  });
  const at = (l: Loop, s: number): [number, number, number] => {
    const w = l.x1 - l.x0;
    const h = l.z1 - l.z0;
    if (s < w) return [l.x0 + s, l.z0, Math.PI / 2];
    s -= w;
    if (s < h) return [l.x1, l.z0 + s, 0];
    s -= h;
    if (s < w) return [l.x1 - s, l.z1, -Math.PI / 2];
    s -= w;
    return [l.x0, l.z1 - s, Math.PI];
  };
  return {
    group,
    cars,
    update(dt: number, px: number, py: number, pz: number) {
      for (const car of cars) {
        let blocked = false;
        const fx = Math.sin(car.ry);
        const fz = Math.cos(car.ry);
        const ahead = (x: number, z: number, reach: number, side: number) => {
          const dx = x - car.x;
          const dz = z - car.z;
          const f = dx * fx + dz * fz;
          return f > 0 && f < reach && Math.abs(dx * fz - dz * fx) < side;
        };
        if (py < 1.5 && ahead(px, pz, 6.5, 1.6)) {
          blocked = true;
          if (car.v > 2 && car.honk <= 0) {
            car.honk = 5;
            onHonk(car.x - px);
          }
        }
        for (const o of cars)
          if (o !== car && ahead(o.x, o.z, 6.4, 1.4) && Math.cos(o.ry - car.ry) > 0.3) blocked = true;
        car.honk -= dt;
        car.v = damp(car.v, blocked ? 0 : car.max, blocked ? 7 : 1.6, dt);
        car.s = (car.s + car.dir * car.v * dt + car.length) % car.length;
        const [x, z, ry] = at(car.lane, car.s);
        const want = ry + (car.dir < 0 ? Math.PI : 0);
        car.ry += Math.atan2(Math.sin(want - car.ry), Math.cos(want - car.ry)) * Math.min(1, dt * 7);
        car.x = x;
        car.z = z;
        car.mesh.position.set(x, 0.02, z);
        car.mesh.rotation.y = car.ry;
      }
    },
  };
}

// ------------------------------------------------------------------ kites

export function createKites(material: Material, tints: string[]) {
  const group = new Group();
  const kites = tints.map((tint) => {
    const b = new Builder();
    const face = (pts: number[], c: string) => {
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
      b.add(g, c, 0.5);
    };
    face([0, 1.4, 0, 0, 0, 0.12, 0.95, 0.3, 0], tint);
    face([0, 1.4, 0, -0.95, 0.3, 0, 0, 0, 0.12], "#fff4de");
    face([0, -1.5, 0, 0.95, 0.3, 0, 0, 0, 0.12], "#fff4de");
    face([0, -1.5, 0, 0, 0, 0.12, -0.95, 0.3, 0], tint);
    for (let i = 0; i < 7; i++)
      b.box(Math.sin(i * 0.9) * 0.22, -2.1 - i * 0.55, 0, 0.36, 0.14, 0.03, i % 2 ? tint : "#fff4de", { glow: 0.5, rz: 0.5 });
    const mesh = new Mesh(b.build(), material);
    mesh.visible = false;
    mesh.scale.setScalar(1.5);
    group.add(mesh);
    return mesh;
  });
  const born: (number | null)[] = tints.map(() => null);
  return {
    group,
    launch(i: number, time: number) {
      if (born[i] !== null) return;
      born[i] = time;
      kites[i].visible = true;
    },
    update(time: number, homes: { x: number; z: number; top: number }[]) {
      kites.forEach((kite, i) => {
        const since = born[i];
        if (since === null) return;
        const t = clamp((time - since) / 5, 0, 1);
        const rise = 1 - (1 - t) ** 3;
        const home = homes[i];
        kite.position.set(
          home.x + Math.sin(time * 0.5 + i * 2) * 4 * rise + 5,
          home.top + 1 + rise * 15 + Math.sin(time * 0.9 + i) * 1.1,
          home.z - 6 + Math.cos(time * 0.4 + i) * 2,
        );
        kite.rotation.set(0.25, 0, Math.sin(time * 1.4 + i) * 0.3);
      });
    },
  };
}

// ------------------------------------------------------------- stray notes

/** Where the loudspeaker's music has drifted to on Jabal Al-Natheef. */
export function createNotes() {
  const { x, z } = hillPos.natheef;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#ff5a52";
  g.strokeStyle = "#5a0f14";
  g.lineWidth = 7;
  g.lineJoin = "round";
  const path = () => {
    g.beginPath();
    g.ellipse(38, 96, 19, 14, -0.35, 0, 7);
    g.ellipse(92, 84, 19, 14, -0.35, 0, 7);
    g.rect(48, 26, 9, 70);
    g.rect(102, 14, 9, 70);
    g.moveTo(48, 28);
    g.lineTo(111, 12);
    g.lineTo(111, 32);
    g.lineTo(48, 48);
  };
  path();
  g.stroke();
  path();
  g.fill();
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  const material = new SpriteMaterial({ map, transparent: true, depthWrite: false });
  const at: [number, number, number][] = [
    [-9, 14, 0], [9, 14, 0], [-18, 13.6, 0], [18, 13.6, 0],
    [-9, 3, 0], [9, 3, 0], [-19, 2.6, 0], [19, 2.6, 0],
    [-13, -8, 0], [13, -8, 0], [-5, -11, 0], [6, -13, 0],
  ];
  const group = new Group();
  const notes = at.map(([lx, lz]) => {
    const sprite = new Sprite(material);
    const bx = x + lx;
    const bz = z + lz;
    sprite.scale.setScalar(1.15);
    group.add(sprite);
    return { sprite, bx, bz, x: bx, z: bz, y: ground(bx, bz) + 1.2, gone: -1 };
  });
  return {
    group,
    notes,
    update(dt: number, time: number, px: number, py: number, pz: number, onCatch: (i: number) => void) {
      notes.forEach((n, i) => {
        if (n.gone > 1) return;
        if (n.gone >= 0) {
          // Sucked into the walker, shrinking to nothing.
          n.gone += dt * 3;
          n.x = damp(n.x, px, 12, dt);
          n.z = damp(n.z, pz, 12, dt);
          n.y = damp(n.y, py + 1, 12, dt);
          n.sprite.scale.setScalar(Math.max(0.001, 1.15 * (1 - n.gone)));
          n.sprite.material.rotation = 0;
          if (n.gone > 1) n.sprite.visible = false;
        } else {
          const dx = n.x - px;
          const dz = n.z - pz;
          const d = Math.hypot(dx, dz);
          // They shy away, but only as far as their patch.
          if (d < 4.2 && d > 0.01) {
            n.x += (dx / d) * dt * 2.6;
            n.z += (dz / d) * dt * 1.3;
          }
          n.x = clamp(damp(n.x, n.bx, 0.7, dt), n.bx - 2.6, n.bx + 2.6);
          n.z = clamp(damp(n.z, n.bz, 1.4, dt), n.bz - 1.1, n.bz + 1.1);
          n.y = ground(n.x, n.z) + 1.25 + Math.sin(time * 2.6 + i) * 0.22;
          if (d < 1.35 && Math.abs(n.y - py - 1) < 1.8) {
            n.gone = 0;
            onCatch(i);
          }
        }
        n.sprite.position.set(n.x, n.y, n.z);
      });
    },
  };
}

// -------------------------------------------------------------- the ball

export type Ball = {
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  mesh: Mesh;
};

export function createBall(material: Material, x: number, y: number, z: number): Ball {
  const b = new Builder();
  b.ball(0, 0, 0, 0.32, "#fbfbf6", { seg: 12 });
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4;
    const h = 1 - (i + 0.5) / 4;
    const r = Math.sqrt(1 - h * h);
    b.ball(Math.cos(a) * r * 0.255, h * 0.255, Math.sin(a) * r * 0.255, 0.095, "#23262e", { seg: 6 });
  }
  const mesh = new Mesh(b.build(), material);
  mesh.castShadow = true;
  return { x, y: y + 0.32, z, vx: 0, vy: 0, vz: 0, mesh };
}
