import * as THREE from "three";

import {
  Air,
  Builder,
  Rail,
  canvasTexture,
  instances,
  matte,
  noise2,
  rng,
  standingBox,
  trs,
  type Frame,
  type Key,
  type World,
} from "../kit";
import { houses, roofs, settle, trees, type HouseSpot } from "./city";
import { displayFont } from "./props";

/* One flight per landing in the story, painted the way Amman paints them. */
const FLIGHTS = [
  { year: "2018", base: "#1f4e79", ink: "#f7e3b0", edge: "#e98a4b" },
  { year: "2021", base: "#e9a23b", ink: "#23344f", edge: "#c9502f" },
  { year: "2022", base: "#1d7a72", ink: "#f8ead0", edge: "#f0b24a" },
  { year: "2025", base: "#b63a36", ink: "#fbe9d2", edge: "#25506f" },
  { year: "2026", base: "#f3e7cf", ink: "#1f4e79", edge: "#d9543f" },
];
const STEPS = 20;
const RISE = 0.17;
const RUN = 0.34;
const LANDING = 4.4;
const HALF = 3.5;
const FLIGHT_Y = STEPS * RISE;
const FLIGHT_Z = STEPS * RUN + LANDING;

/** Height of the stair under any z; climbs towards -z. */
export const stairY = (z: number) => {
  const d = -z;
  if (d <= 0) return 0;
  const f = Math.min(FLIGHTS.length, Math.floor(d / FLIGHT_Z));
  const into = d - f * FLIGHT_Z;
  return f * FLIGHT_Y + (f === FLIGHTS.length ? 0 : Math.min(1, into / (STEPS * RUN)) * FLIGHT_Y);
};

export async function stairs(): Promise<World> {
  const font = await displayFont();
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#3b82c4", mid: "#8fc3e6", horizon: "#ffe3bd", sunCol: "#fff0cf", sun: [0.62, 0.62, 0.42], glow: 0.35, fog: 0.0052, key: "#ffdfae", keyI: 3.1, up: "#a8cdf0", down: "#c39a72", fillI: 1.35, cloud: 0.55 }],
      [1, { zenith: "#2f7cc8", mid: "#86c2ec", horizon: "#f3ecd6", sunCol: "#fff6df", sun: [0.45, 0.86, 0.36], glow: 0.35, fog: 0.0046, key: "#fff0d2", keyI: 3.3, up: "#b4d8f5", down: "#c8a47e", fillI: 1.4, cloud: 0.6 }],
    ],
    { shadow: 2048, reach: 24 },
  );

  /* ------------------------------------------------------------- the stair */
  const b = new Builder();
  const risers: THREE.Mesh[] = [];
  const total = FLIGHTS.length * FLIGHT_Z;
  FLIGHTS.forEach((flight, f) => {
    const y0 = f * FLIGHT_Y;
    const z0 = -f * FLIGHT_Z;
    const tex = canvasTexture(1024, 500, (c) => {
      c.fillStyle = flight.base;
      c.fillRect(0, 0, 1024, 500);
      c.fillStyle = flight.edge;
      c.fillRect(0, 0, 1024, 26);
      c.fillRect(0, 474, 1024, 26);
      c.fillStyle = flight.ink;
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
      c.font = `800 100px ${font}`;
      const fit = 900 / c.measureText(flight.year).width;
      c.font = `800 ${Math.round(100 * fit)}px ${font}`;
      const m = c.measureText(flight.year);
      const h = m.actualBoundingBoxAscent;
      // Stretched to the flight, like letters painted on a road.
      c.save();
      c.translate(512, 250);
      c.scale(1, 380 / h);
      c.fillText(flight.year, 0, h / 2);
      c.restore();
      // Foot traffic wears the middle of every step.
      c.globalCompositeOperation = "source-atop";
      for (let i = 0; i < 900; i++) {
        const x = 512 + (Math.random() + Math.random() - 1) * 430;
        c.fillStyle = `rgba(226,210,180,${Math.random() * 0.16})`;
        c.fillRect(x, Math.random() * 500, 6 + Math.random() * 40, 2 + Math.random() * 4);
      }
    });
    const face: number[] = [];
    const uv: number[] = [];
    for (let i = 0; i < STEPS; i++) {
      const y = y0 + i * RISE;
      const z = z0 - i * RUN;
      b.box("#d9c7a5", [0, y - 0.8, z - RUN / 2 - 0.02], [HALF * 2, RISE + 0.8, RUN + 0.02]);
      b.box("#e9dabb", [0, y + RISE - 0.035, z - RUN / 2 + 0.02], [HALF * 2, 0.045, RUN + 0.05]);
      const v0 = i / STEPS;
      const v1 = (i + 0.8) / STEPS;
      const q = [
        [-HALF, y, 0, v0], [HALF, y, 1, v0], [HALF, y + RISE * 0.8, 1, v1],
        [-HALF, y, 0, v0], [HALF, y + RISE * 0.8, 1, v1], [-HALF, y + RISE * 0.8, 0, v1],
      ];
      for (const [x, yy, u, v] of q) {
        face.push(x, yy, z + 0.006);
        uv.push(u, v);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(face, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    const paint = new THREE.Mesh(g, matte(air, { map: tex, albedo: "diffuseColor.rgb*=.9+.2*vn(vW.xy*9.);" }));
    paint.receiveShadow = true;
    risers.push(paint);
    b.box("#e0cfae", [0, y0 + FLIGHT_Y - 1, z0 - STEPS * RUN - LANDING / 2], [HALF * 2, 1, LANDING]);
  });
  b.box("#e0cfae", [0, FLIGHTS.length * FLIGHT_Y - 1, -total - 14], [HALF * 2 + 14, 1, 28]);
  b.box("#d5c4a3", [0, -1, 13], [HALF * 2 + 10, 1, 26]);
  // A blue handrail runs up the middle, polished by hands.
  const railGeo = (from: [number, number], to: [number, number], y: number, x: number, r: number) => {
    const len = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const a = Math.atan2(to[1] - from[1], -(to[0] - from[0]));
    b.add(new THREE.CylinderGeometry(r, r, len, 6).rotateX(-Math.PI / 2), "#2d6da3", [x, (from[1] + to[1]) / 2 + y, (from[0] + to[0]) / 2], [a, 0, 0]);
  };
  FLIGHTS.forEach((_, f) => {
    const y0 = f * FLIGHT_Y;
    const z0 = -f * FLIGHT_Z;
    railGeo([z0, y0], [z0 - STEPS * RUN, y0 + FLIGHT_Y], 0.98, 1.9, 0.035);
    railGeo([z0, y0], [z0 - STEPS * RUN, y0 + FLIGHT_Y], 0.55, 1.9, 0.022);
    for (let i = 0; i <= STEPS; i += 5) {
      const z = z0 - i * RUN + (i === STEPS ? 0.05 : -0.1);
      b.cyl("#2d6da3", [1.9, stairY(z), z], 0.03, 0.03, 1, 6);
    }
  });

  /* ------------------------------------------- the houses that lean over it */
  const r = rng(42);
  const near: HouseSpot[] = [];
  const PAINT = ["#2f6f9f", "#2b7f76", "#8c3b34", "#3f5f45", "#c98a2e"];
  const leaves: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const pots: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const cloth: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const bulbs: { m: THREE.Matrix4 }[] = [];
  const wires: number[] = [];

  const plant = (x: number, y: number, z: number, s: number, flower?: string) => {
    const n = flower ? 90 : 26;
    for (let i = 0; i < n; i++) {
      const a = r() * 6.28;
      const q = Math.sqrt(r()) * s;
      const drop = flower ? -r() * s * 1.5 : r() * s * 1.1;
      leaves.push({
        m: trs(
          [x + Math.cos(a) * q * 0.7, y + drop + (flower ? s * 0.5 : 0), z + Math.sin(a) * q],
          r() * 6.28,
          [0.1 + r() * 0.12, 0.1 + r() * 0.1, 0.1 + r() * 0.12],
          r() * 3,
          r() * 3,
        ),
        c: new THREE.Color(flower && r() < 0.72 ? flower : ["#4e7a3c", "#5f8f45", "#3d6636"][Math.floor(r() * 3)]).offsetHSL(0, 0, (r() - 0.5) * 0.1),
      });
    }
  };

  for (const side of [-1, 1]) {
    let z = 20;
    let k = 0;
    while (z > -total - 20) {
      const w = 5.6 + r() * 2.6;
      const mid = z - w / 2;
      const y = stairY(mid);
      const h = 5.4 + r() * 4.6;
      const d = 8 + r() * 3;
      const set = r() * 0.7;
      const x = side * (HALF + 0.35 + set + d / 2);
      near.push({ x, y: y - 3, z: mid, w: d, h: h + 3, d: w - 0.12, rot: 0, c: new THREE.Color(["#efe1c6", "#e7d3b3", "#f3e8d4", "#e3cdb0", "#eed9bd"][k % 5]) });
      const fx = side * (HALF + 0.35 + set);
      const inn = -side;
      // Doors open straight onto the steps.
      if (r() < 0.8) {
        const dz = mid + (r() - 0.5) * (w - 2.4);
        const dy = stairY(dz) + 0.05;
        const c = PAINT[Math.floor(r() * PAINT.length)];
        b.box("#f4ead6", [fx + inn * 0.02, dy - 0.4, dz], [0.24, 2.9, 1.5]);
        b.box(c, [fx + inn * 0.1, dy, dz], [0.18, 2.1, 1.05]);
        b.add(new THREE.CylinderGeometry(0.52, 0.52, 0.18, 14, 1, false, 0, Math.PI), c, [fx + inn * 0.1, dy + 2.1, dz], [0, 0, Math.PI / 2]);
        b.box("#cfbc98", [fx + inn * 0.3, dy - 0.45, dz], [0.75, 0.45, 1.6]);
        for (let i = -1; i <= 1; i += 2) {
          if (r() < 0.75) {
            const pz = dz + i * 1.15;
            const py = stairY(pz) + 0.02;
            pots.push({ m: trs([fx + inn * 0.42, py, pz], r(), [0.36, 0.42, 0.36]), c: new THREE.Color(["#c9653f", "#2f6f9f", "#e6b13c", "#d9d2c3"][Math.floor(r() * 4)]) });
            plant(fx + inn * 0.42, py + 0.45, pz, 0.38);
          }
        }
      }
      // Balconies, awnings and shutters break the wall into a street.
      const by = y + 3.3 + r() * 0.6;
      if (h > 6 && r() < 0.65) {
        const bw = 1.8 + r() * 1.4;
        b.box("#dccaa8", [fx + inn * 0.45, by, mid], [0.95, 0.16, bw]);
        b.box("#2d3a45", [fx + inn * 0.9, by + 0.95, mid], [0.05, 0.05, bw]);
        for (let i = 0; i <= 10; i++) b.box("#2d3a45", [fx + inn * 0.9, by + 0.16, mid - bw / 2 + (i / 10) * bw], [0.03, 0.8, 0.03]);
        if (r() < 0.6) plant(fx + inn * 0.75, by + 0.5, mid - bw * 0.3, 0.42);
      } else if (r() < 0.6) {
        b.box(PAINT[k % 5], [fx + inn * 0.5, by - 0.2, mid], [1.1, 0.07, 1.9], 0, 0);
      }
      if (r() < 0.5) {
        const f = ["#c2307a", "#d8436a", "#e8e0ee", "#b03a9a"][Math.floor(r() * 4)];
        plant(fx + inn * 0.12, y + h - 0.4, mid + (r() - 0.5) * w * 0.5, 1.25, f);
      }
      // Lines of washing and bulbs, from one side to the other.
      if (side === -1 && r() < 0.62) {
        const ly = y + 4.6 + r() * 1.3;
        const lz = mid;
        const n = 18;
        const kind = r() < 0.5;
        for (let i = 0; i < n; i++) {
          const at = (q: number): [number, number, number] => [
            -HALF - 0.6 + (q / n) * (HALF * 2 + 1.2),
            ly - Math.sin((q / n) * Math.PI) * 0.7,
            lz + Math.sin(q) * 0.02,
          ];
          wires.push(...at(i), ...at(i + 1));
          const p = at(i + 0.5);
          // None right in front of the first view, which has a year to show.
          if (kind && lz < -9 && i % 3 === 1) {
            cloth.push({ m: trs([p[0], p[1], p[2]], 0, [0.78, 0.7 + r() * 0.5, 1]), c: new THREE.Color(["#f4efe4", "#e7b24a", "#4d86ad", "#cf5a48", "#f4efe4", "#6fa08b"][Math.floor(r() * 6)]) });
          } else if (!kind && i % 2) {
            bulbs.push({ m: trs([p[0], p[1] - 0.12, p[2]], 0, [0.075, 0.1, 0.075]) });
          }
        }
      }
      z -= w;
      k++;
    }
  }

  const solid = new THREE.Mesh(
    b.build(),
    matte(air, { vertexColors: true, albedo: "diffuseColor.rgb*=.84+.3*fbm(vW.xz*2.3+vW.y*1.7);" }),
  );
  solid.castShadow = solid.receiveShadow = true;
  const lit = { uLit: { value: 0.03 }, uWarm: { value: 0.5 } };
  const row = houses(air, near, lit, "#36506a");
  row.castShadow = row.receiveShadow = true;
  const leaf = instances(new THREE.OctahedronGeometry(1, 0), matte(air, { flat: true }), leaves);
  leaf.castShadow = true;
  const pot = instances(new THREE.CylinderGeometry(0.5, 0.36, 1, 10).translate(0, 0.5, 0), matte(air), pots);
  pot.castShadow = true;
  const wash = instances(
    new THREE.PlaneGeometry(1, 1, 6, 6).translate(0, -0.5, 0),
    matte(air, {
      double: true,
      vert: "float wx=instanceMatrix[3].x*2.+instanceMatrix[3].z;transformed.z+=sin(uTime*1.8+wx+position.x*3.)*.16*(-position.y);",
    }),
    cloth,
  );
  wash.castShadow = true;
  const bulb = instances(new THREE.SphereGeometry(1, 8, 6), matte(air, { glow: "totalEmissiveRadiance+=vec3(1.,.8,.45)*.8;" }), bulbs);
  const wg = new THREE.BufferGeometry();
  wg.setAttribute("position", new THREE.Float32BufferAttribute(wires, 3));
  scene.add(solid, row, leaf, pot, wash, bulb, ...risers, new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#3a3f46" })));
  scene.add(roofs(air, near, 8, 1));

  /* The rest of the hill, stacked behind the first row on both sides. */
  const slope = (x: number, z: number) =>
    stairY(z) + Math.max(0, Math.abs(x) - 12) * 0.36 + (noise2(x * 0.05, z * 0.05) - 0.5) * 5 - (z < -total ? (z + total) * -0.35 : 0);
  const { list } = settle(slope, { x0: -95, x1: 95, z0: -190, z1: 4 }, { seed: 21, step: 8.2, keep: (x) => (Math.abs(x) < 17 ? 0 : 0.95) });
  scene.add(houses(air, list, lit, "#36506a"), roofs(air, list.filter((h) => h.z > -90), 4));
  scene.add(
    trees(
      air,
      Array.from({ length: 70 }, () => {
        const x = (r() < 0.5 ? -1 : 1) * (15 + r() * 60);
        const z = -r() * 130;
        return { x, y: slope(x, z) + 2, z, s: 4 + r() * 5, tall: r() < 0.65 };
      }),
    ),
  );
  const floor = new THREE.PlaneGeometry(220, 230, 60, 60).rotateX(-Math.PI / 2).translate(0, 0, -90);
  const fp = floor.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    fp.setY(i, Math.abs(x) < 12 ? stairY(fp.getZ(i)) - 2.5 : slope(x, fp.getZ(i)) - 1);
  }
  floor.computeVertexNormals();
  scene.add(new THREE.Mesh(floor, matte(air, { color: "#c5ae88" })));

  /* The climb: a walker's eye, a little higher than a walker. Each landing in
     the page meets the flight that carries its year. */
  const step = (at: number, z: number, lift = 0): Key => {
    const y = stairY(z - 1.5);
    return {
      at,
      pos: [Math.sin(at * 1.7) * 0.5 - 0.2, y + 2.7 + lift, z],
      look: [Math.sin(at * 1.7 + 1) * 0.6, y + 4.2 + lift * 1.6, z - 9.5],
      fov: 52,
    };
  };
  const rail = new Rail([
    step(-0.5, 17, 1.4),
    step(0, 12.5, 0.7),
    ...FLIGHTS.map((_, i) => step(i + 1, 5.4 - i * FLIGHT_Z)),
    step(FLIGHTS.length + 0.5, -total + 3, 3.2),
  ]);

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 0.98,
    bloom: 0.35,
    update(f: Frame) {
      rail.update(f.s, f, 0.36);
      air.focus.set(0, rail.camera.position.y, rail.camera.position.z - 12);
      air.update(f.p, f.t);
    },
  };
}
