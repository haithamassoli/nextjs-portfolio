import {
  BoxGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  Fog,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  BufferGeometry,
  Float32BufferAttribute,
  Mesh,
  MeshBasicMaterial,
  NeutralToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

import type { I18n } from "@/content";
import {
  CAT_SPOTS,
  createBall,
  createCars,
  createCats,
  createHero,
  createKites,
  createNotes,
  createPigeons,
} from "./actors";
import type { GameAudio } from "./audio";
import { HILLS, hillById, hillsDone, isDone } from "./hills";
import { Builder, Glow, U, place, propMaterial } from "./kit";
import { buildLandmarks, type Spot } from "./landmarks";
import {
  HORIZON,
  POSTER,
  buildBeacons,
  buildFronts,
  buildHouses,
  buildProps,
  buildShutters,
  buildSky,
  buildTerrain,
  posterMesh,
  posterTexture,
} from "./scenery";
import { Signs } from "./signs";
import { countSeen, saveProgress, type Store } from "./store";
import type { GameData, HillId, Kind } from "./types";
import {
  BOUNDS,
  FRONT,
  HILL_POS,
  SPAWN,
  buildCity,
  clamp,
  damp,
  districtAt,
  ground,
  hillPos,
  lerp,
  paveSd,
  rng,
  roadSd,
  smooth,
  terrain,
} from "./world";

const RADIUS = 0.42;
const WALK = 8.6;
const RUN = 12.4;
const GRAVITY = 30;
const JUMP = 10.9;
const STEP_UP = 0.56;

const V = {
  open: { en: "Open the shop", ar: "افتح المحل" },
  look: { en: "Look again", ar: "انظر مجددًا" },
  pet: { en: "Pet the cat", ar: "داعب القطة" },
  shoot: { en: "Shoot", ar: "سدّد" },
} satisfies Record<string, I18n>;

export type EngineOptions = {
  canvas: HTMLCanvasElement;
  data: GameData;
  store: Store;
  audio: GameAudio;
  font: string;
  reducedMotion: boolean;
  /** The floating prompt, moved every frame without React. */
  prompt: HTMLElement;
  /** Map labels, by hill id. */
  labels: Map<string, HTMLElement>;
};

export type Engine = Awaited<ReturnType<typeof createEngine>>;

const breathe = () => new Promise<void>((done) => setTimeout(done, 0));

export async function createEngine({
  canvas, data, store, audio, font, reducedMotion, prompt, labels,
}: EngineOptions) {
  const small = store.get().touch;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.12;
  let dpr = Math.min(window.devicePixelRatio || 1, small ? 1.6 : 2);
  renderer.setPixelRatio(dpr);

  const scene = new Scene();
  const fog = new Fog(HORIZON.day.clone(), 60, 250);
  scene.fog = fog;
  const camera = new PerspectiveCamera(36, 1, 0.5, 900);
  scene.add(camera);

  const progress = store.get().progress;
  const seen = new Set(progress.seen);
  const has = (id: string) => seen.has(id);

  const report = async (loaded: number) => {
    store.set({ loaded });
    await breathe();
  };

  // ------------------------------------------------------------ build the city
  await report(0.08);
  const shopCount = Object.fromEntries(HILLS.map((h) => [h.id, h.shops.length])) as Record<HillId, number>;
  const city = buildCity(shopCount);
  const material = propMaterial();
  const glow = new Glow();
  const signs = new Signs(small ? 2048 : 3072, font);
  await report(0.2);

  scene.add(buildTerrain());
  await report(0.4);

  const houses = buildHouses(city.houses, true);
  const far = buildHouses(city.far, false);
  scene.add(houses.mesh, far.mesh, ...buildProps(city, material));
  await report(0.5);

  const land = buildLandmarks(data, city, signs, glow);
  buildFronts(land.builder, city, data.shops);
  scene.add(...land.meshes, land.steps);

  // --- shops
  type ShopState = {
    x: number; y: number; z: number;
    house: number;
    open: number;
    /** Seconds since E was pressed, or -1. */
    opening: number;
    poster: ReturnType<typeof posterMesh> | null;
    lamp: number;
    pool: number;
  };
  const shops: ShopState[] = [];
  city.houses.forEach((h, i) => {
    if (h.shop === undefined) return;
    const hill = HILL_POS[h.zone];
    const z = h.z + h.d / 2;
    const row = Math.abs(z - hill.z - FRONT[0]) < 0.1 ? 0 : 1;
    const y = hill.h[row];
    const shop = data.shops[h.shop];
    signs.add(h.x, y + 3.16, z + 0.05, 5.5, shop.title, { bg: hillById[shop.hill].color, no: shop.no });
    shops[h.shop] = {
      x: h.x, y, z, house: i, open: 0, opening: -1, poster: null,
      lamp: glow.add(h.x + 2.08, y + 1.9, z + 0.7, 3.6, "#ffc069", { level: 0, day: 0.4 }),
      pool: glow.add(h.x - 0.2, y + 0.08, z + 2.6, 8.4, "#ffb45c", { level: 0, day: 0.16, flat: true }),
    };
  });
  const shutters = buildShutters(shops);
  scene.add(shutters.mesh);
  await report(0.62);

  // --- lamps, and the strings of bulbs a hill earns
  for (const lamp of city.lamps) {
    glow.add(lamp.x, lamp.y + 3.46, lamp.z, 3.4, "#ffbd66", { zone: lamp.zone, day: 0.3 });
    glow.add(lamp.x, lamp.y + 0.07, lamp.z, 8.5, "#ff9f45", { zone: lamp.zone, day: 0.05, flat: true, level: 0.75 });
  }
  const bulbs: number[][] = HILL_POS.map(() => []);
  {
    const wire: number[] = [];
    const BULBS = ["#ffcf70", "#ff8f5a", "#ffe9b0", "#8fe0c8", "#ff7d86"];
    HILL_POS.forEach((hill, zone) => {
      ([[FRONT[0] + 0.1, 16.4, hill.h[0]], [FRONT[1] + 0.1, 5.1, hill.h[1]]] as const).forEach(([near, out, y]) => {
        for (let k = -5; k < 5; k++) {
          const a = [hill.x + k * 4.3, y + (k % 2 ? 4.3 : 3.5), hill.z + (k % 2 ? near : out)];
          const b = [hill.x + (k + 1) * 4.3, y + (k % 2 ? 3.5 : 4.3), hill.z + (k % 2 ? out : near)];
          let last = a;
          for (let i = 1; i <= 7; i++) {
            const t = i / 7;
            const p = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - Math.sin(t * Math.PI) * 0.75, lerp(a[2], b[2], t)];
            wire.push(...last, ...p);
            if (i < 7) bulbs[zone].push(glow.add(p[0], p[1] - 0.12, p[2], 1.15, BULBS[(i + k + 10) % 5], { level: 0, day: 0.75 }));
            last = p;
          }
        }
      });
    });
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(wire, 3));
    scene.add(new LineSegments(g, new LineBasicMaterial({ color: "#2a2c36" })));
  }

  // --- commits
  const commitMesh = new InstancedMesh(
    new BoxGeometry(0.34, 0.34, 0.34),
    new MeshBasicMaterial({ color: "#43d35c" }),
    city.commits.length,
  );
  commitMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  commitMesh.frustumCulled = false;
  scene.add(commitMesh);
  const commitLeft = city.commits.map((_, i) => !has(`commit:${i}`));
  const commitGlow = city.commits.map(([x, y, z], i) =>
    glow.add(x, y, z, 1.7, "#2fbf4f", { level: commitLeft[i] ? 1 : 0, day: 0.45 }),
  );

  // --- certificates: books that hang in the air on Al-Hussein
  const bookAt: [number, number][] = [[-15.8, 14], [15.8, 14], [-9.2, 3], [9.2, 3], [-19, 3], [19, 3], [-4.6, -11], [4.6, -11]];
  const books = data.certs.map((_, i) => {
    const b = new Builder();
    const tint = ["#b3262e", "#1f6f78", "#c98a2b", "#33568f", "#7d4a76", "#3b6b3f", "#a8542f", "#24324a"][i % 8];
    b.box(0, -0.42, 0.08, 0.66, 0.84, 0.05, tint, { glow: 0.12 });
    b.box(0, -0.42, -0.08, 0.66, 0.84, 0.05, tint, { glow: 0.12 });
    b.box(0.02, -0.38, 0, 0.58, 0.76, 0.12, "#f6ecd4", { glow: 0.12 });
    b.box(-0.31, -0.42, 0, 0.05, 0.84, 0.2, tint, { glow: 0.12 });
    b.box(0.02, 0.02, 0.115, 0.36, 0.09, 0.02, "#f2d489", { glow: 0.3 });
    const mesh = new Mesh(b.build(), material);
    mesh.castShadow = true;
    const [lx, lz] = bookAt[i % bookAt.length];
    const x = hillPos.hussein.x + lx;
    const z = hillPos.hussein.z + lz;
    const y = ground(x, z) + 1.25;
    mesh.position.set(x, y, z);
    mesh.visible = !has(`cert:${i}`);
    scene.add(mesh);
    return { mesh, x, y, z, light: glow.add(x, y, z, 2.6, "#ffe2a0", { level: has(`cert:${i}`) ? 0 : 0.7, day: 0.5 }) };
  });

  // --- people, animals, traffic
  const hero = createHero(material);
  scene.add(hero.root);
  const cats = createCats(material);
  scene.add(cats.group);
  const pigeons = createPigeons(material, () => audio.flutter());
  scene.add(...pigeons.meshes);
  const cars = createCars(material, (dx) => audio.honk(dx));
  scene.add(cars.group);
  const headlights = cars.cars.map(() => glow.add(0, 0, 0, 5, "#ffe0a8", { day: 0.05, level: 0.8 }));
  const kites = createKites(material, HILLS.map((h) => h.color));
  scene.add(kites.group);
  const notes = createNotes();
  scene.add(notes.group);
  const { pitch } = land;
  const ball = createBall(material, pitch.x, pitch.y, pitch.z);
  scene.add(ball.mesh);
  const keepers = [-1, 1].map((s) => {
    // A plywood goalkeeper, painted by someone in a hurry.
    const b = new Builder();
    b.box(0, 0, 0, 0.1, 1.15, 0.95, "#d9a441");
    b.cyl(0, 1.15, 0, 0.28, 0.28, 0.1, "#e8c9a0", { seg: 12 });
    b.box(0, 0.72, 0, 0.1, 0.2, 1.7, "#d9a441");
    b.box(s * -0.06, 0.4, 0, 0.02, 0.4, 0.3, "#fff6e2");
    b.box(0, 0, 0, 0.5, 0.1, 0.7, "#6b4630");
    const mesh = new Mesh(b.build(), material);
    mesh.castShadow = true;
    mesh.position.set(pitch.x + s * (pitch.hw - 0.7), pitch.y + 0.05, pitch.z);
    scene.add(mesh);
    return { mesh, s };
  });

  const props = new Mesh(land.builder.build(), material);
  props.castShadow = props.receiveShadow = true;
  props.frustumCulled = false;
  scene.add(props);
  await report(0.78);

  const signMesh = signs.build(renderer.capabilities.getMaxAnisotropy());
  scene.add(signMesh);
  scene.add(glow.build());
  const beacons = buildBeacons();
  scene.add(...beacons.map((b) => b.mesh));
  const sky = buildSky();
  scene.add(sky);

  // --- puffs of dust and sparks
  const PUFFS = 90;
  const puffMesh = new InstancedMesh(new SphereGeometry(1, 6, 5), new MeshBasicMaterial(), PUFFS);
  puffMesh.instanceMatrix.setUsage(DynamicDrawUsage);
  puffMesh.frustumCulled = false;
  const puffs = Array.from({ length: PUFFS }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, size: 0, g: 0 }));
  for (let i = 0; i < PUFFS; i++) {
    place(puffMesh, i, 0, -99, 0, 0.001);
    puffMesh.setColorAt(i, new Color("#fff"));
  }
  scene.add(puffMesh);
  let puffAt = 0;
  const fxRand = rng(99);
  const puff = (x: number, y: number, z: number, n: number, tint: string, { speed = 1.5, up = 1, size = 0.14, life = 0.5, g = 0 } = {}) => {
    if (reducedMotion) return;
    const c = new Color(tint);
    for (let k = 0; k < n; k++) {
      const i = puffAt++ % PUFFS;
      const a = fxRand() * 6.28;
      const s = speed * (0.4 + fxRand() * 0.8);
      Object.assign(puffs[i], { x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: up * (0.4 + fxRand()), life: life * (0.6 + fxRand() * 0.6), size: size * (0.6 + fxRand() * 0.7), g });
      puffs[i].max = puffs[i].life;
      puffMesh.setColorAt(i, c);
    }
    puffMesh.instanceColor!.needsUpdate = true;
  };

  // ------------------------------------------------------------------ lights
  const sun = new DirectionalLight("#ffc48f", 3);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(small ? 1024 : 2048);
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);
  const sky2 = new HemisphereLight("#aebbe8", "#c99a6b", 1.6);
  scene.add(sky2);
  const DAY = { sun: new Color("#ffc890"), sky: new Color("#a6b8f2"), soil: new Color("#c9a184") };
  const DARK = { sun: new Color("#8ea4ff"), sky: new Color("#33448f"), soil: new Color("#3b2c40") };
  let shadowSpan = 0;
  const setShadow = (span: number) => {
    if (span === shadowSpan) return;
    shadowSpan = span;
    const c = sun.shadow.camera;
    c.left = c.bottom = -span;
    c.right = c.top = span;
    c.near = 1;
    c.far = span * 5 + 60;
    c.updateProjectionMatrix();
  };
  setShadow(36);

  // ------------------------------------------------------------------- state
  const P = {
    x: SPAWN.x, y: 0, z: SPAWN.z, vx: 0, vy: 0, vz: 0,
    grounded: true, coyote: 0, buffer: 0, face: Math.PI, show: 0,
  };
  const input = { x: 0, y: 0, run: false, stickX: 0, stickY: 0 };
  const view = { yaw: 0, zoom: 1, wantYaw: 0, wantZoom: 1, shiftX: 0, shiftY: 0 };
  const lit = U.uLit.value;
  const level = new Float32Array(9);
  let time = 0;
  let night = 0;
  let phase = store.get().phase;
  let nearest: Spot | null = null;
  let panelSpot: { x: number; z: number; r: number } | null = null;
  let booting = -1;
  let bootAt = 0;
  let lastStep = -1;
  let toastId = 0;
  let nextDhikr = 240;
  let greeted = false;
  let finaleAt = -1;
  let ballReset = -1;
  let shake = 0;

  /** Lets go of every control. A stick or key may vanish while it is held. */
  const halt = () => Object.assign(input, { x: 0, y: 0, run: false, stickX: 0, stickY: 0 });

  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (ms: number, run: () => void) => {
    const id = setTimeout(() => {
      timers.delete(id);
      run();
    }, ms);
    timers.add(id);
  };

  const say = (tone: "hill" | "cert" | "cat" | "dhikr", title: I18n, body?: I18n) =>
    store.set({ toast: { id: ++toastId, title, body, tone } });

  // ------------------------------------------------------------- interactables
  const spots: Spot[] = [
    ...land.spots,
    ...shops.map((s, i): Spot => ({
      id: `shop:${data.shops[i].slug}`,
      x: s.x, y: s.y, z: s.z + 1.9, r: 2.8,
      title: data.shops[i].title,
      verb: V.open,
      panel: { kind: "shop", slug: data.shops[i].slug },
    })),
    ...CAT_SPOTS.map((c, i): Spot => ({
      id: `cat:${i}`, x: c.x, y: c.y, z: c.z, r: 1.9,
      title: { en: "A street cat", ar: "قطة الحارة" },
      verb: V.pet,
    })),
  ];
  const shopIndex = new Map(data.shops.map((s, i) => [`shop:${s.slug}`, i]));
  const used = (spot: Spot) => has(spot.id);

  const count = (kind: Kind) => store.get().progress.counts[kind];
  const zoneOf = (id: HillId) => HILL_POS.findIndex((h) => h.id === id);

  function refreshLevels() {
    const p = store.get().progress;
    const done = hillsDone(p);
    HILLS.forEach((hill, i) => {
      const opened = hill.shops.filter((slug) => has(`shop:${slug}`)).length;
      level[i] = isDone(hill, p) ? 1 : 0.04 + (0.62 * opened) / hill.shops.length;
    });
    level[7] = 0.3 + (0.7 * done) / HILLS.length;
    level[8] = 0.06 + (0.8 * done) / HILLS.length;
  }

  const nightTarget = () => {
    const p = store.get().progress;
    const t = clamp((hillsDone(p) / 7) * 0.72 + (p.counts.shop / data.shops.length) * 0.75, 0, 1);
    return clamp(1.08 * (1 - (1 - t) ** 1.9), 0, 1);
  };

  /** Records a find. Everything that counts goes through here. */
  function mark(id: string) {
    if (has(id)) return false;
    const before = store.get().progress;
    seen.add(id);
    const after = countSeen([...seen]);
    store.set({ progress: after });
    saveProgress(after);
    for (const hill of HILLS)
      if (!isDone(hill, before) && isDone(hill, after)) finishHill(hill.id);
    refreshLevels();
    return true;
  }

  const finaleDue = () => hillsDone(store.get().progress) === HILLS.length && !has("finale:1");

  function finishHill(id: HillId) {
    const zone = zoneOf(id);
    const hill = hillById[id];
    later(500, () => {
      audio.hill();
      say("hill", hill.name, hill.done);
    });
    wakeHill(zone, true);
    if (finaleDue()) finaleAt = time + 6.5;
  }

  function wakeHill(zone: number, staged: boolean) {
    bulbs[zone].forEach((g, i) => {
      if (staged) later(1500 + i * 16, () => glow.set(g, 1));
      else glow.set(g, 1);
    });
    kites.launch(zone, staged ? time + 1.5 : -60);
    if (HILL_POS[zone].id === "natheef") land.laundry.visible = true;
  }

  function showPoster(i: number) {
    const s = shops[i];
    if (s.poster) return;
    s.poster = posterMesh(posterTexture(data.shops[i], store.get().lang, font));
    s.poster.position.set(s.x + POSTER.x, s.y + POSTER.y + POSTER.h / 2, s.z + 0.08);
    scene.add(s.poster);
  }

  /** Projects without a picture have their name painted on, in one language. */
  let posterLang = store.get().lang;
  function repaint() {
    posterLang = store.get().lang;
    shops.forEach(({ poster }, i) => {
      if (!poster || data.shops[i].cover) return;
      poster.material.map?.dispose();
      poster.material.map = posterTexture(data.shops[i], posterLang, font);
    });
  }

  /** Puts a returning visitor's city back the way they left it. */
  function restore() {
    shops.forEach((s, i) => {
      if (!has(`shop:${data.shops[i].slug}`)) return;
      s.open = 1;
      shutters.set(i, 1);
      houses.light(s.house, 1);
      glow.set(s.lamp, 1);
      glow.set(s.pool, 1);
    });
    for (const spot of land.spots) if (spot.glow !== undefined && has(spot.id)) glow.set(spot.glow, 1);
    for (let i = 0; i < 53; i++) if (has(`step:${i}`)) land.paintStep(i);
    land.phones.forEach((phone, i) => has(`phone:${i}`) && lightPhone(phone));
    land.lanterns.forEach((l, i) => has(`lantern:${i}`) && lightLantern(l));
    notes.notes.forEach((n, i) => {
      if (!has(`note:${i}`)) return;
      n.gone = 2;
      n.sprite.visible = false;
    });
    HILLS.forEach((hill, i) => isDone(hill, store.get().progress) && wakeHill(i, false));
    refreshLevels();
    lit.set(level);
    night = nightTarget();
  }

  function lightPhone(phone: (typeof land.phones)[number]) {
    phone.screen.material.map = phone.home;
    phone.screen.material.color.set("#ffffff");
    phone.screen.material.needsUpdate = true;
    phone.bar.visible = false;
    glow.set(phone.glow, 1);
  }
  function lightLantern(l: (typeof land.lanterns)[number]) {
    glow.set(l.glow, 1);
    glow.set(l.pool, 1);
  }

  // ----------------------------------------------------------------- actions
  function openPanel(spot: Spot) {
    if (!spot.panel) return;
    panelSpot = { x: spot.x, z: spot.z, r: spot.r + 1.7 };
    store.set({ panel: spot.panel });
  }

  function shoot() {
    const dx = ball.x - P.x;
    const dz = ball.z - P.z;
    const d = Math.hypot(dx, dz) || 1;
    // Aim where the walker faces, helped toward the goal on that side.
    const side = Math.sin(P.face) >= 0 ? 1 : -1;
    const gx = pitch.x + side * (pitch.hw + 0.6) - ball.x;
    const gz = pitch.z + clamp(P.z - pitch.z, -1, 1) * -1.5 - ball.z;
    const gd = Math.hypot(gx, gz) || 1;
    const ax = lerp(Math.sin(P.face), gx / gd, 0.92);
    const az = lerp(Math.cos(P.face), gz / gd, 0.92);
    ball.vx = ax * 17 + (dx / d) * 1.5;
    ball.vz = az * 17 + (dz / d) * 1.5;
    ball.vy = 3.6;
    audio.kick(9);
    puff(ball.x, ball.y - 0.2, ball.z, 7, "#a8d69a", { speed: 2.4, size: 0.09 });
  }

  function act() {
    if (phase !== "play") return;
    if (nearest?.id === "ball") return shoot();
    const spot = nearest;
    if (!spot) return;
    const [kind, key] = spot.id.split(":");
    if (kind === "shop") {
      const i = shopIndex.get(spot.id)!;
      if (has(spot.id)) {
        audio.page();
        return openPanel(spot);
      }
      const s = shops[i];
      showPoster(i);
      s.opening = 0;
      audio.shutter();
      mark(spot.id);
      later(750, () => {
        if (phase === "play" && Math.hypot(P.x - spot.x, P.z - spot.z) < spot.r + 1.7) openPanel(spot);
      });
    } else if (kind === "cat") {
      const i = Number(key);
      cats.pet(i);
      audio.meow(clamp((spot.x - P.x) / 3, -0.6, 0.6));
      puff(spot.x, spot.y + 0.9, spot.z, 5, "#ff7d86", { speed: 0.7, up: 1.6, size: 0.075, life: 0.9 });
      mark(spot.id);
      say("cat", data.hobbies[i].name, data.hobbies[i].line);
    } else if (kind === "phone") {
      const i = Number(key);
      if (has(spot.id)) return;
      if (booting >= 0) {
        audio.deny();
        if (booting !== i)
          say("cert", { en: "One boot at a time", ar: "محاكٍ واحد في كل مرة" }, { en: "Wait for the other one to settle.", ar: "انتظر حتى يستقر الآخر." });
        return;
      }
      booting = i;
      bootAt = time;
      land.phones[i].bar.visible = true;
      audio.boot();
    } else if (kind === "taxi") {
      setPhase("map");
    } else {
      if (kind === "job") {
        audio.column();
        shake = 0.25;
      } else audio.page();
      if (spot.glow !== undefined) glow.set(spot.glow, 1);
      mark(spot.id);
      openPanel(spot);
    }
  }

  // ----------------------------------------------------------------- physics
  function walk(dt: number) {
    const c = Math.cos(view.yaw);
    const s = Math.sin(view.yaw);
    let ix = clamp(input.x + input.stickX, -1, 1);
    let iz = clamp(input.y + input.stickY, -1, 1);
    const mag = Math.hypot(ix, iz);
    if (mag > 1) {
      ix /= mag;
      iz /= mag;
    }
    const top = input.run ? RUN : WALK;
    const wx = (ix * c + iz * s) * top;
    const wz = (iz * c - ix * s) * top;
    const grip = P.grounded ? 13 : 5;
    P.vx = damp(P.vx, wx, grip, dt);
    P.vz = damp(P.vz, wz, grip, dt);

    const n = Math.max(1, Math.ceil((Math.hypot(P.vx, P.vz) * dt) / 0.16));
    for (let k = 0; k < n; k++) {
      const mx = (P.vx * dt) / n;
      const mz = (P.vz * dt) / n;
      const steep = (x: number, z: number) => ground(x, z) - P.y > STEP_UP;
      if (!steep(P.x + mx + Math.sign(mx) * 0.34, P.z)) P.x += mx;
      else P.vx *= 0.5;
      if (!steep(P.x, P.z + mz + Math.sign(mz) * 0.34)) P.z += mz;
      else P.vz *= 0.5;
      P.x = clamp(P.x, BOUNDS.x0, BOUNDS.x1);
      P.z = clamp(P.z, BOUNDS.z0, BOUNDS.z1);
      for (const b of city.colliders.near(P.x, P.z)) {
        if (b.y1 <= P.y + STEP_UP || b.y0 >= P.y + 1.6) continue;
        const cx = clamp(P.x, b.x0, b.x1);
        const cz = clamp(P.z, b.z0, b.z1);
        const dx = P.x - cx;
        const dz = P.z - cz;
        const d2 = dx * dx + dz * dz;
        if (d2 >= RADIUS * RADIUS) continue;
        if (d2 > 1e-6) {
          const d = Math.sqrt(d2);
          P.x = cx + (dx / d) * RADIUS;
          P.z = cz + (dz / d) * RADIUS;
        } else {
          // Inside the box: leave by the nearest face.
          const out = [P.x - b.x0, b.x1 - P.x, P.z - b.z0, b.z1 - P.z];
          const m = out.indexOf(Math.min(...out));
          if (m === 0) P.x = b.x0 - RADIUS;
          else if (m === 1) P.x = b.x1 + RADIUS;
          else if (m === 2) P.z = b.z0 - RADIUS;
          else P.z = b.z1 + RADIUS;
        }
      }
    }
    // Traffic pushes, gently.
    for (const car of cars.cars) {
      if (P.y > 1.4) continue;
      const fx = Math.sin(car.ry);
      const fz = Math.cos(car.ry);
      const dx = P.x - car.x;
      const dz = P.z - car.z;
      const f = dx * fx + dz * fz;
      const r = dx * fz - dz * fx;
      if (Math.abs(f) < 2.3 && Math.abs(r) < 1.3) {
        const push = (1.3 - Math.abs(r)) * Math.sign(r || 1);
        P.x += push * fz;
        P.z -= push * fx;
      }
    }

    let floor = ground(P.x, P.z);
    for (const b of city.colliders.near(P.x, P.z))
      if (
        b.y1 <= P.y + STEP_UP && b.y1 > floor &&
        P.x > b.x0 - 0.2 && P.x < b.x1 + 0.2 && P.z > b.z0 - 0.2 && P.z < b.z1 + 0.2
      )
        floor = b.y1;

    P.coyote = P.grounded ? 0.12 : P.coyote - dt;
    P.buffer -= dt;
    if (P.buffer > 0 && P.coyote > 0) {
      P.vy = JUMP;
      P.grounded = false;
      P.buffer = P.coyote = 0;
      audio.jump();
      puff(P.x, P.y + 0.1, P.z, 5, "#e8d9b8", { size: 0.11 });
    }
    if (P.grounded) {
      if (P.y - floor > 0.5) P.grounded = false;
      else P.y = floor;
    }
    if (!P.grounded) {
      P.vy -= GRAVITY * dt;
      P.y += P.vy * dt;
      if (P.y <= floor) {
        const force = -P.vy;
        P.y = floor;
        P.vy = 0;
        P.grounded = true;
        P.show = floor;
        hero.land(force);
        audio.land(force);
        if (force > 6) puff(P.x, P.y + 0.08, P.z, 8, "#e8d9b8", { speed: 2.2, size: 0.13 });
      }
    }
    const speed = Math.hypot(P.vx, P.vz);
    if (speed > 0.6) {
      const want = Math.atan2(P.vx, P.vz);
      P.face += Math.atan2(Math.sin(want - P.face), Math.cos(want - P.face)) * Math.min(1, dt * 14);
    }
    return speed;
  }

  function moveBall(dt: number) {
    if (ballReset > 0) {
      ballReset -= dt;
      if (ballReset <= 0) Object.assign(ball, { x: pitch.x, y: pitch.y + 2.6, z: pitch.z, vx: 0, vy: 0, vz: 0 });
    }
    const dx = ball.x - P.x;
    const dz = ball.z - P.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.85 && Math.abs(ball.y - P.y) < 1.2) {
      const v = Math.hypot(P.vx, P.vz);
      if (v > 1) {
        ball.vx = (dx / (d || 1)) * 2 + P.vx * 1.22;
        ball.vz = (dz / (d || 1)) * 2 + P.vz * 1.22;
        ball.vy = Math.max(ball.vy, 1);
        if (v > 5) audio.kick(3);
      }
      const push = 0.85 - d;
      ball.x += (dx / (d || 1)) * push;
      ball.z += (dz / (d || 1)) * push;
    }
    ball.vy -= 22 * dt;
    const r = 0.32;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    if (ball.y < pitch.y + r) {
      ball.y = pitch.y + r;
      if (ball.vy < -2.5) audio.kick(-ball.vy * 0.12);
      ball.vy = ball.vy < -1.2 ? -ball.vy * 0.56 : 0;
    }
    const drag = Math.exp(-dt * (ball.y < pitch.y + 0.4 ? 0.95 : 0.15));
    ball.vx *= drag;
    ball.vz *= drag;
    const lx = ball.x - pitch.x;
    const lz = ball.z - pitch.z;
    const edge = pitch.hw - r;
    const mouth = Math.abs(lz) < pitch.goal - 0.2 && ball.y < pitch.y + 1.95;
    if (Math.abs(lx) > edge) {
      // After a goal the ball stays in the net until it is put back.
      if (mouth || ballReset > 0) {
        if (Math.abs(lx) > pitch.hw + 0.25 && ballReset <= 0) {
          ballReset = 1.6;
          audio.goal();
          shake = 0.5;
          const n = Math.min(3, count("goal") + 1);
          puff(ball.x, ball.y + 0.5, ball.z, 34, "#ffe08a", { speed: 5, up: 6, size: 0.13, life: 1.2, g: 9 });
          mark(`goal:${n}`);
          say("cert", { en: "Goal!", ar: "هدف!" }, { en: `${n} of 3`, ar: `${n} من 3` });
        }
        if (Math.abs(lx) > pitch.hw + 1.1) {
          ball.x = pitch.x + Math.sign(lx) * (pitch.hw + 1.1);
          ball.vx *= -0.1;
          ball.vz *= 0.4;
        }
      } else {
        // However far a dribble pushed it, the line beside the goal holds.
        ball.x = pitch.x + Math.sign(lx) * edge;
        if (ball.vx * lx > 0) ball.vx *= -0.6;
        if (Math.abs(ball.vx) > 2) audio.post();
      }
    }
    if (Math.abs(lz) > pitch.hd - r) {
      ball.z = pitch.z + Math.sign(lz) * (pitch.hd - r);
      ball.vz *= -0.6;
    }
    keepers.forEach(({ mesh, s }, i) => {
      const reach = pitch.goal - 0.55;
      const track = clamp(lz, -reach, reach) * 0.25 + Math.sin(time * 1.5 + i * 2) * reach * 0.8;
      mesh.position.z = pitch.z + damp(mesh.position.z - pitch.z, clamp(track, -reach, reach), 2.2, dt);
      mesh.rotation.x = Math.sin(time * 6 + i) * 0.05;
      const kx = mesh.position.x;
      if (Math.abs(ball.x - kx) < 0.42 && Math.abs(ball.z - mesh.position.z) < 0.66 && ball.y < pitch.y + 1.5 && Math.sign(ball.vx) === s) {
        ball.vx *= -0.55;
        ball.vz += (ball.z - mesh.position.z) * 4;
        audio.post();
      }
    });
    ball.mesh.position.set(ball.x, ball.y, ball.z);
    ball.mesh.rotation.x += ball.vz * dt * 2.6;
    ball.mesh.rotation.z -= ball.vx * dt * 2.6;
  }

  const ballSpot: Spot = {
    id: "ball", x: 0, y: 0, z: 0, r: 1.9,
    title: { en: "The ball", ar: "الكرة" },
    verb: V.shoot,
  };

  function lookAround() {
    let best: Spot | null = null;
    let score = Infinity;
    const consider = (spot: Spot) => {
      const d = Math.hypot(spot.x - P.x, spot.z - P.z);
      if (d < spot.r && Math.abs(spot.y - P.y) < 1.7 && d / spot.r < score) {
        score = d / spot.r;
        best = spot;
      }
    };
    for (const spot of spots) consider(spot);
    ballSpot.x = ball.x;
    ballSpot.y = pitch.y;
    ballSpot.z = ball.z;
    if (ballReset <= 0) consider(ballSpot);
    let found = best as Spot | null;
    // A booted simulator has nothing more to offer.
    if (found?.id.startsWith("phone:") && used(found)) found = null;
    const done = found ? used(found) : false;
    const focus = store.get().focus;
    if (found?.id !== focus?.id || (found && focus && done !== focus.done)) {
      nearest = found;
      const again = found && done && found.id.startsWith("shop:");
      store.set({
        focus: found ? { id: found.id, title: found.title, verb: again ? V.look : found.verb, done } : null,
      });
    }
    if (panelSpot && Math.hypot(panelSpot.x - P.x, panelSpot.z - P.z) > panelSpot.r) {
      panelSpot = null;
      store.set({ panel: null });
    }
    const here = districtAt(P.x, P.z);
    if (here !== store.get().district) store.set({ district: here });
    if (here === "ashrafieh" && !greeted) {
      greeted = true;
      nextDhikr = Math.min(nextDhikr, 5);
    }
  }

  function gather() {
    city.commits.forEach(([x, y, z], i) => {
      if (commitLeft[i] && Math.abs(x - P.x) < 1.1 && Math.abs(z - P.z) < 1.1 && Math.abs(y - P.y - 0.8) < 1.3) {
        audio.commit();
        puff(x, y, z, 6, "#43d35c", { speed: 2, up: 2, size: 0.09, life: 0.45 });
        glow.set(commitGlow[i], 0);
        commitLeft[i] = false;
        mark(`commit:${i}`);
      }
      place(commitMesh, i, x, y + Math.sin(time * 2.4 + i) * 0.1, z, commitLeft[i] ? 1 : 0.0001, undefined, undefined, time * 1.6 + i, 0.6);
    });
    commitMesh.instanceMatrix.needsUpdate = true;

    books.forEach((book, i) => {
      if (!book.mesh.visible) return;
      book.mesh.rotation.y = time * 1.3 + i;
      book.mesh.position.y = book.y + Math.sin(time * 2 + i) * 0.14;
      if (Math.hypot(book.x - P.x, book.z - P.z) < 1.25 && Math.abs(book.y - P.y - 1) < 1.7) {
        book.mesh.visible = false;
        glow.set(book.light, 0);
        audio.page();
        puff(book.x, book.y, book.z, 14, "#ffe9b8", { speed: 2.4, up: 2.4, size: 0.1, life: 0.7 });
        const cert = data.certs[i];
        say("cert", cert.name, {
          en: `${cert.issuer.en}, ${cert.date.en}`,
          ar: `${cert.issuer.ar}، ${cert.date.ar}`,
        });
        mark(`cert:${i}`);
      }
    });

    land.lanterns.forEach((l, i) => {
      if (has(`lantern:${i}`) || Math.hypot(l.x - P.x, l.z - P.z) > 1.7 || Math.abs(l.y - P.y) > 1) return;
      audio.lantern();
      lightLantern(l);
      puff(l.x, l.y + 2.2, l.z, 10, "#ffcf7a", { speed: 1.2, up: 1.6, size: 0.07, life: 0.8 });
      mark(`lantern:${i}`);
    });

    // Painted steps light under the feet, and none is skipped at a run.
    const hill = hillPos.weibdeh;
    const at = Math.floor(((hill.z + 24 - P.z) / 29.2) * 53);
    if (Math.abs(P.x - hill.x) < 2.7 && at >= 0 && at < 53 && P.grounded) {
      const from = lastStep >= 0 && Math.abs(at - lastStep) < 8 ? lastStep : at;
      for (let i = Math.min(from, at); i <= Math.max(from, at); i++)
        if (!has(`step:${i}`)) {
          land.paintStep(i);
          audio.painted(i);
          mark(`step:${i}`);
        }
      lastStep = at;
    } else lastStep = -1;
  }

  function boot() {
    if (booting < 0) return;
    const phone = land.phones[booting];
    const t = (time - bootAt) / 1.8;
    phone.bar.scale.x = Math.max(0.001, Math.min(1, t) * 1.4);
    phone.screen.material.color.setRGB(0.02 + t * 0.05, 0.025 + t * 0.06, 0.05 + t * 0.12);
    if (t < 1) return;
    lightPhone(phone);
    const i = booting;
    booting = -1;
    mark(`phone:${i}`);
  }

  // ------------------------------------------------------------------ camera
  const cam = { pos: new Vector3(0, 60, 120), look: new Vector3(), fov: 36, fogNear: 60, fogFar: 250 };
  const from = { pos: new Vector3(), look: new Vector3(), fov: 36, fogNear: 60, fogFar: 250 };
  const want = { pos: new Vector3(), look: new Vector3(), fov: 36, fogNear: 60, fogFar: 250 };
  let blend = 1;
  let blendTime = 2;
  let cinemaAt = 0;

  function frameShot() {
    const portrait = camera.aspect < 0.8;
    if (phase === "map") {
      const back = portrait ? 1.75 : camera.aspect < 1.3 ? 1.3 : 1;
      want.pos.set(0, 128 * back, 128 * back);
      want.look.set(0, 0, -3);
      want.fov = 47;
      want.fogNear = 210 * back;
      want.fogFar = 480 * back;
    } else if (phase === "title" || phase === "loading") {
      const t = reducedMotion ? 0 : time;
      const back = portrait ? 1.18 : 1;
      want.pos.set(Math.sin(t * 0.05) * 26, (41 + Math.sin(t * 0.04) * 3) * back, 88 * back);
      want.look.set(Math.sin(t * 0.05) * 9, 4, -28);
      want.fov = portrait ? 56 : 42;
      want.fogNear = 90;
      want.fogFar = 330;
    } else if (phase === "cinema") {
      const t = time - cinemaAt;
      const a = -0.5 + t * 0.075;
      want.pos.set(Math.sin(a) * 118, 52 + t * 2.2, Math.cos(a) * 118);
      want.look.set(0, 6, -6);
      want.fov = portrait ? 62 : 46;
      want.fogNear = 130;
      want.fogFar = 420;
    } else {
      const high = smooth(7, 12, P.show);
      const pitchA = 0.5 - high * 0.05;
      const dist = 25 * view.zoom * (portrait ? 1.2 : 1) * (1 + high * 0.2);
      want.look.set(P.x + P.vx * 0.2, P.show + 2.1, P.z + P.vz * 0.16 - 2);
      want.pos.set(
        want.look.x + Math.sin(view.yaw) * Math.cos(pitchA) * dist,
        want.look.y + Math.sin(pitchA) * dist,
        want.look.z + Math.cos(view.yaw) * Math.cos(pitchA) * dist,
      );
      want.pos.y = Math.max(want.pos.y, terrain(want.pos.x, want.pos.z) + 5);
      want.fov = portrait ? 44 : 36;
      want.fogNear = 62;
      want.fogFar = 255;
    }
  }

  function moveCamera(dt: number) {
    view.yaw = damp(view.yaw, view.wantYaw, 9, dt);
    view.zoom = damp(view.zoom, view.wantZoom, 9, dt);
    frameShot();
    if (blend < 1) {
      blend = Math.min(1, blend + dt / blendTime);
      const t = blend * blend * blend * (blend * (blend * 6 - 15) + 10);
      cam.pos.lerpVectors(from.pos, want.pos, t);
      cam.look.lerpVectors(from.look, want.look, t);
      for (const k of ["fov", "fogNear", "fogFar"] as const) cam[k] = lerp(from[k], want[k], t);
    } else {
      const k = phase === "play" ? 1 - Math.exp(-7 * dt) : 1;
      cam.pos.lerp(want.pos, k);
      cam.look.lerp(want.look, k);
      cam.fov = want.fov;
      cam.fogNear = want.fogNear;
      cam.fogFar = want.fogFar;
    }
    camera.position.copy(cam.pos);
    shake = Math.max(0, shake - dt * 1.4);
    if (!reducedMotion && shake > 0) {
      camera.position.x += Math.sin(time * 61) * shake * 0.25;
      camera.position.y += Math.sin(time * 53) * shake * 0.25;
    }
    camera.lookAt(cam.look);
    fog.near = cam.fogNear;
    fog.far = cam.fogFar;

    // Slide the picture over so an open panel never covers the walker.
    const s = store.get();
    const open = phase === "play" && s.panel !== null;
    const narrow = width < 760;
    const dir = s.lang === "ar" ? -1 : 1;
    view.shiftX = damp(view.shiftX, open && !narrow ? 0.15 * dir : 0, 5, dt);
    view.shiftY = damp(view.shiftY, open && narrow ? -0.2 : 0, 5, dt);
    camera.setViewOffset(width, height, view.shiftX * width, view.shiftY * height, width, height);
    if (camera.fov !== cam.fov) camera.fov = cam.fov;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  // --------------------------------------------------------------- DOM labels
  let width = 1;
  let height = 1;
  const probe = new Vector3();
  const project = (el: HTMLElement, x: number, y: number, z: number) => {
    probe.set(x, y, z).project(camera);
    const ok = probe.z < 1;
    el.style.visibility = ok ? "visible" : "hidden";
    if (ok) {
      const px = clamp((probe.x * 0.5 + 0.5) * width, 0, width);
      const py = (-probe.y * 0.5 + 0.5) * height;
      el.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`;
    }
  };

  // ------------------------------------------------------------------- phases
  function setPhase(next: typeof phase) {
    if (next === phase) return;
    from.pos.copy(cam.pos);
    from.look.copy(cam.look);
    from.fov = cam.fov;
    from.fogNear = cam.fogNear;
    from.fogFar = cam.fogFar;
    blend = reducedMotion ? 1 : 0;
    blendTime = phase === "title" ? 3 : next === "cinema" ? 3.4 : 1.7;
    if (next === "cinema") cinemaAt = time;
    if (phase !== "loading") audio.whoosh();
    phase = next;
    nearest = null;
    halt();
    // Also for someone who left between the last hill and the finale.
    if (next === "play" && finaleAt < 0 && finaleDue()) finaleAt = time + 4;
    store.set({ phase: next, focus: null, ...(next !== "play" && { panel: null }) });
    setShadow(next === "play" ? 36 : 150);
  }

  function travel(id: HillId | "downtown") {
    const hill = id === "downtown" ? null : hillPos[id];
    const x = hill ? hill.x : SPAWN.x;
    // Taxis stop at the foot of the hill, with all its shops in view.
    const z = hill ? hill.z + 24 : SPAWN.z;
    Object.assign(P, { x, z, y: ground(x, z), vx: 0, vy: 0, vz: 0, face: Math.PI, grounded: true });
    P.show = P.y;
    view.wantYaw = 0;
    audio.taxi();
    setPhase("play");
  }

  // -------------------------------------------------------------------- loop
  const sunDir = new Vector3();
  let slow = 0;
  let measured = 0;
  let spent = 0;
  let before = 0;
  let sharp = dpr;
  let settled = false;
  const sharpen = (value: number) => {
    dpr = value;
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
  };

  /** Gives up resolution, then shadows, before giving up smoothness. */
  function tune(dt: number) {
    if (settled) return;
    spent += dt;
    if (++measured < 50) return;
    const ms = (spent / measured) * 1000;
    measured = spent = 0;
    if (before > 0 && ms > before * 0.93) {
      // Fewer pixels bought nothing, so pixels were not the problem. A steady
      // 30 is a phone saving power; anything slower can do without shadows.
      sharpen(sharp);
      if (ms > 36) sun.castShadow = false;
      settled = true;
      return;
    }
    before = 0;
    if (ms > 24) slow++;
    else slow = Math.max(0, slow - 1);
    if (slow < 2) return;
    slow = 0;
    if (dpr > 0.85) {
      before = ms;
      sharp = dpr;
      sharpen(Math.max(0.8, dpr * 0.8));
    } else {
      sun.castShadow = false;
      settled = true;
    }
  }

  function update(dt: number) {
    time += dt;
    U.uTime.value = time;
    const playing = phase === "play";

    if (playing) {
      const speed = walk(dt);
      const stepped = hero.update({ speed, grounded: P.grounded, vy: P.vy, dt, time });
      if (stepped) {
        const road = roadSd(P.x, P.z) < 0;
        audio.step(road ? "road" : paveSd(P.x, P.z) < 0.3 ? "stone" : "grass");
        if (speed > 7) puff(P.x, P.y + 0.06, P.z, 1, "#e2d1ac", { speed: 0.5, up: 0.5, size: 0.1, life: 0.4 });
      }
      lookAround();
      gather();
      boot();
      nextDhikr -= dt;
      if (nextDhikr <= 0 && store.get().panel === null) {
        nextDhikr = 300;
        audio.drop();
        say("dhikr", { en: "Glory be to Allah, and praise be to Him", ar: "سبحان الله وبحمده" }, { en: "One remembrance every so often, as Azkari does", ar: "ذِكرٌ بين الحين والآخر، كما يفعل «أذكاري»" });
      }
      if (finaleAt > 0 && time > finaleAt) {
        finaleAt = -1;
        setPhase("cinema");
      }
    } else {
      hero.update({ speed: 0, grounded: true, vy: 0, dt, time });
      if (phase === "cinema" && time - cinemaAt > (reducedMotion ? 3 : 11)) {
        mark("finale:1");
        setPhase("play");
        panelSpot = { x: P.x, z: P.z, r: 5 };
        store.set({ panel: { kind: "finale" } });
      }
    }
    P.show = P.grounded ? damp(P.show, P.y, 20, dt) : P.y;
    hero.root.position.set(P.x, P.show, P.z);
    hero.root.rotation.y = P.face;

    moveBall(dt);
    cats.update(dt, time, P.x, P.z);
    pigeons.update(dt, time, P.x, P.z, Math.hypot(P.vx, P.vz));
    cars.update(dt, playing ? P.x : 999, P.y, playing ? P.z : 999);
    cars.cars.forEach((car, i) =>
      glow.move(headlights[i], car.x + Math.sin(car.ry) * 2.7, 0.75, car.z + Math.cos(car.ry) * 2.7));
    kites.update(time, HILL_POS.map((h) => ({ x: h.x, z: h.z, top: h.h[2] })));
    notes.update(dt, time, playing ? P.x : 999, P.y, playing ? P.z : 999, (i) => {
      audio.note();
      mark(`note:${i}`);
    });

    shops.forEach((s, i) => {
      if (s.opening >= 0) {
        s.opening += dt;
        s.open = smooth(0, 0.68, s.opening);
        shutters.set(i, s.open);
        const flick = s.opening < 0.8 ? 0 : s.opening < 0.86 ? 0.9 : s.opening < 0.95 ? 0.1 : 1;
        glow.set(s.lamp, flick);
        glow.set(s.pool, flick);
        houses.light(s.house, clamp((s.opening - 0.8) * 1.4, 0, 1));
        if (s.opening - dt < 0.7 && s.opening >= 0.7)
          puff(s.x + POSTER.x, s.y + 1.6, s.z + 0.5, 16, "#ffd98f", { speed: 2.6, up: 2.6, size: 0.085, life: 0.9, g: 5 });
        if (s.opening > 2) s.opening = -1;
      } else if (s.open === 1 && !s.poster && Math.hypot(s.x - P.x, s.z - P.z) < 46) showPoster(i);
    });

    for (let i = 0; i < 9; i++) lit[i] = damp(lit[i], level[i], 1.1, dt);
    night = damp(night, nightTarget(), 0.45, dt);
    U.uNight.value = night;
    beacons.forEach(({ mesh, level: glowLevel }, i) => {
      glowLevel.value = damp(glowLevel.value, isDone(HILLS[i], store.get().progress) || phase === "title" ? 0 : playing ? 0.8 : 0.7, 2, dt);
      mesh.visible = glowLevel.value > 0.01;
    });

    for (let i = 0; i < PUFFS; i++) {
      const p = puffs[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vx *= 1 - dt * 2;
      p.vz *= 1 - dt * 2;
      const t = Math.max(0, p.life / p.max);
      place(puffMesh, i, p.x, p.y, p.z, Math.max(0.0001, p.size * Math.sin(Math.min(1, t * 1.2) * Math.PI * 0.5)));
    }
    puffMesh.instanceMatrix.needsUpdate = true;

    // Light the scene for this moment of the evening.
    sun.color.lerpColors(DAY.sun, DARK.sun, smooth(0.25, 0.8, night));
    sun.intensity = lerp(3.5, 0.85, smooth(0, 0.7, night));
    sky2.color.lerpColors(DAY.sky, DARK.sky, night);
    sky2.groundColor.lerpColors(DAY.soil, DARK.soil, night);
    sky2.intensity = lerp(1.75, 1.7, night);
    signMesh.material.emissiveIntensity = lerp(0.2, 0.62, night);
    fog.color.lerpColors(HORIZON.day, HORIZON.night, night);
    sunDir.set(lerp(-0.72, -0.4, night), lerp(0.52, 0.9, night), lerp(0.62, 0.5, night)).normalize();
    const cx = playing ? Math.round(P.x) : 0;
    const cz = playing ? Math.round(P.z - 6) : 0;
    const cy = playing ? Math.round(P.show) : 0;
    sun.target.position.set(cx, cy, cz);
    sun.position.set(cx, cy, cz).addScaledVector(sunDir, shadowSpan * 2.2 + 20);

    moveCamera(dt);
    sky.position.copy(camera.position);
    U.uFade.value = playing && blend > 0.9 ? 1 : 0;
    U.uFocus.value.set(P.x, P.show + 1, P.z).applyMatrix4(camera.matrixWorldInverse);

    if (nearest) project(prompt, nearest.x, nearest.y + (nearest.id.startsWith("shop") ? 2.6 : nearest.id === "ball" ? 1.1 : 2.4), nearest.z - (nearest.id.startsWith("shop") ? 1.2 : 0));
    if (phase === "map" || phase === "title")
      labels.forEach((el, id) => {
        const hill = id === "downtown" ? null : hillPos[id as HillId];
        project(el, hill?.x ?? 0, hill ? hill.h[2] + 9 : 5, hill ? hill.z - 6 : 4);
      });

    audio.ambience(dt, night, P.show);
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
  }
  resize();
  window.addEventListener("resize", resize);

  restore();
  P.show = P.y;
  frameShot();
  cam.pos.copy(want.pos);
  cam.look.copy(want.look);
  setShadow(150);
  update(1 / 60);
  await report(0.9);
  await renderer.compileAsync(scene, camera);
  await report(1);

  let raf = 0;
  let last = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    if (store.get().journal) {
      // The notebook covers the city: draw nothing behind it.
      if (last) audio.hush();
      last = 0;
      halt();
      return;
    }
    const spentHere = last ? (now - last) / 1000 : 1 / 60;
    last = now;
    if (phase === "play" && spentHere < 0.5) tune(spentHere);
    if (store.get().lang !== posterLang) repaint();
    update(Math.min(0.05, spentHere));
    renderer.render(scene, camera);
  };
  raf = requestAnimationFrame(frame);

  const hidden = () => {
    last = 0;
    audio.setAwake(!document.hidden);
    halt();
  };
  document.addEventListener("visibilitychange", hidden);

  const engine = {
    commits: city.commits.length,
    input,
    act,
    jump() {
      if (phase === "play") P.buffer = 0.14;
    },
    setPhase,
    travel,
    orbit(dx: number) {
      view.wantYaw = clamp(view.wantYaw - dx * 0.005, -1.05, 1.05);
    },
    zoom(d: number) {
      view.wantZoom = clamp(view.wantZoom * (1 + d * 0.0012), 0.55, 1.8);
    },
    closePanel() {
      panelSpot = null;
      store.set({ panel: null });
    },
    /** For browser tests in development. */
    debug: { P, ball, spots, mark, view, renderer, stats: () => renderer.info.render, setNight: (v: number) => (night = v) },
    dispose() {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", hidden);
      scene.traverse((o) => {
        if (!(o instanceof Mesh)) return;
        o.geometry.dispose();
        for (const m of [o.material].flat()) {
          m.map?.dispose();
          m.dispose();
        }
      });
      renderer.dispose();
    },
  };
  return engine;
}
