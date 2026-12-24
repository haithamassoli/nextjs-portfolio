import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  Color,
  DirectionalLight,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Quaternion,
  Raycaster,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
  type Material,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { pacer } from "../pace";
import type { Foley } from "../sound";
import { face, type FaceText } from "./faces";
import { THINGS, type Model } from "./things";

/* --------------------------------------------------------------------------
   Every model comes from Blender (see scripts/teardown.py) as separate parts,
   and every part knows where it goes when the thing is pulled open. One number,
   `apart`, moves them all: the outside leaves first and comes back last.
   -------------------------------------------------------------------------- */

type Part = {
  name: string;
  node: Object3D;
  home: Vector3;
  turn: Quaternion;
  out: Vector3;
  spin: number;
  /** When it leaves, as a share of the whole pull. */
  from: number;
  /** Points on it, seen from its own origin: its middle, then its surface. */
  spots: Vector3[];
  /** How far from the axis it reaches and between which heights: at home, then outside. */
  reach: [number, number];
  low: [number, number];
  high: [number, number];
  gone: boolean;
  hop: number;
  hopping: number;
  /** Leans on the screw that will not come out. */
  held: boolean;
};
type Built = { index: number; root: Group; parts: Part[]; radius: number; wide: number; low: number; high: number; shift: number; led?: { node: Object3D; paint: MeshStandardMaterial } };
/** What a row's number points at now: a part, and a point of it that can be seen. */
type Aim = { part: Part; spot: Vector3 } | undefined;
export const named = (row: string, part: string) => (row.endsWith("*") ? part.startsWith(row.slice(0, -1)) : row === part);

export type BenchOptions = {
  canvas: HTMLCanvasElement;
  stage: Element;
  reduced: boolean;
  rtl: boolean;
  text: FaceText;
  /** Where the thing may stand, in CSS pixels of the window. */
  room: () => { x: number; y: number; w: number; h: number };
  pins: () => { dot: HTMLElement; line: SVGPathElement }[];
  onApart: (x: number) => void;
  onWhole: (whole: boolean) => void;
  play: (name: Foley) => void;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const Y = new Vector3(0, 1, 0);
const TILT = 0.56;
const FOV = 24;
/** Seconds spent on the screw that will not turn. */
const TRIES = 2.6;
const OVERLAP = 0.42;
/** The laptop's fourth screw stays in, so all above it can only lift from the far corner. */
const STUCK = new Vector3(4.9, 0.55, -3.1);
const HELD = ["deck", "keys", "pad", "hinge", "lid", "panel", "screen", "bezel"];
const HINGE = new Vector3(-3.1, 0, -4.9).normalize();
const LEAN = 0.42;
const RISE = 5.4;
/** What is under it can only slide out through the open side. */
const SLIDE: Record<string, [number, number, number]> = { battery: [-1.6, 0.7, 5], fan: [3.4, 0.9, 6.2], board: [0, 0.1, 0] };

export class Bench {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 400);
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly sun = new DirectionalLight("#fff4e2", 2.6);
  private readonly lamp = new PointLight("#ffa42e", 0, 30, 1.6);
  private readonly mat: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly env: WebGLRenderTarget;
  private readonly files = new Map<Model, Promise<Group>>();
  private readonly owned = new Set<{ dispose: () => void }>();
  private readonly ro: ResizeObserver;
  private readonly pace: (ms: number) => void;
  private now?: Built;
  private leaving?: Built;
  private index = -1;
  private apart = 0;
  private want = 0;
  private yaw = -0.5;
  private yawGoal = -0.5;
  private view = { r: 0, high: 0, dist: 0 };
  private place = { x: 0, y: 0, w: 1, h: 1 };
  private aims: Aim[] = [];
  private turnOf = 0;
  private unseen = 0;
  private touched = false;
  private opensAt = Infinity;
  private whole = false;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private disposed = false;

  constructor(private readonly o: BenchOptions) {
    const r = (this.renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: "high-performance" }));
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 1.02;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.pace = pacer(r);
    const pm = new PMREMGenerator(r);
    const room = new RoomEnvironment();
    this.env = pm.fromScene(room, 0.05);
    room.dispose();
    pm.dispose();
    this.scene.environment = this.env.texture;
    this.scene.environmentIntensity = 0.48;
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    this.mat = this.cuttingMat();
    this.scene.add(sun, sun.target, this.mat, this.lamp);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.canvas);
    this.ro.observe(o.stage);
    document.addEventListener("visibilitychange", this.wake);
  }

  /** The green mat a tinkerer works on: a centimetre grid and a cut or two. */
  private cuttingMat() {
    const c = document.createElement("canvas");
    c.width = c.height = 1024;
    const x = c.getContext("2d")!;
    x.fillStyle = "#6a8b78";
    x.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i <= 40; i++) {
      x.strokeStyle = i % 5 ? "#ffffff1f" : "#ffffff4d";
      x.lineWidth = i % 5 ? 1.5 : 2.5;
      const p = 32 + i * 24;
      x.beginPath();
      x.moveTo(p, 32);
      x.lineTo(p, 992);
      x.moveTo(32, p);
      x.lineTo(992, p);
      x.stroke();
    }
    x.strokeStyle = "#33493d66";
    x.lineWidth = 2;
    for (const [a, b, d, e] of [[180, 700, 420, 612], [610, 220, 700, 420], [640, 840, 880, 806]]) {
      x.beginPath();
      x.moveTo(a, b);
      x.lineTo(d, e);
      x.stroke();
    }
    const map = this.own(new CanvasTexture(c));
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
    const m = new Mesh(this.own(new PlaneGeometry(1, 1)), this.own(new MeshStandardMaterial({ map, roughness: 0.92 })));
    m.rotation.x = -Math.PI / 2;
    m.position.y = -0.03;
    m.receiveShadow = true;
    return m;
  }
  private own<T extends { dispose: () => void }>(x: T) {
    this.owned.add(x);
    return x;
  }

  private file(model: Model) {
    let f = this.files.get(model);
    if (!f) {
      f = this.loader.loadAsync(`/story/teardown/${model}.glb`).then(({ scene }) => {
        scene.traverse((n) => {
          if (!(n instanceof Mesh)) return;
          n.castShadow = n.receiveShadow = true;
          this.own(n.geometry);
          const m = this.own(n.material as MeshStandardMaterial);
          if (m.transparent && m.opacity < 0.5) n.castShadow = false;
          if (m.name.startsWith("face_")) {
            m.map = this.own(face(m.name, this.o.text) ?? new CanvasTexture(document.createElement("canvas")));
            m.color = new Color("#fff");
            n.castShadow = false;
          }
        });
        return scene;
      });
      f.catch(() => this.files.delete(model));
      this.files.set(model, f);
    }
    return f;
  }

  private async build(i: number): Promise<Built> {
    const thing = THINGS[i];
    const many = thing.models.length > 1;
    const files = await Promise.all(thing.models.map((m) => this.file(m)));
    // The screw that would not turn is still on the mat when the next thing is built.
    const kept = thing.models[0] === "board" && !many ? (await this.file("laptop").catch(() => undefined))?.getObjectByName("stuck")?.clone() : undefined;
    const root = new Group();
    const parts: Part[] = [];
    let led: Built["led"];
    files.forEach((f, k) => {
      const copy = f.clone();
      if (kept) {
        kept.name = "kept";
        kept.position.set(2.9, 0.24, 4.3);
        kept.rotation.set(0.3, 0.7, Math.PI / 2, "YXZ");
        kept.userData = {};
        copy.add(kept);
      }
      const place = new Vector3();
      if (many) {
        const s = 0.8;
        place.set(((k % 3) - 1) * 12.4, 0, (Math.floor(k / 3) - 1) * 10.6);
        copy.scale.setScalar(s);
        copy.rotation.y = [0.25, -0.2, 0.1, 0.35, -0.15, 0.2, 0, -0.45, 0.3][k];
      }
      copy.position.copy(place);
      root.add(copy);
      copy.updateMatrixWorld(true);
      const far = Math.max(...copy.children.map((n) => new Vector3(...((n.userData.ex ?? [0, 0, 0]) as [number, number, number])).length()), 1);
      for (const node of copy.children) {
        const out = new Vector3(...((node.userData.ex ?? [0, 0, 0]) as [number, number, number]));
        const laptop = !many && thing.models[0] === "laptop";
        const held = laptop && HELD.includes(node.name);
        if (laptop && SLIDE[node.name]) out.set(...SLIDE[node.name]);
        if (held) out.y = Math.max(0, out.y - RISE);
        // The whole desk opens only a little, or the things would run into each other.
        if (many) out.multiplyScalar(0.62);
        const share = clamp(out.length() / (many ? 0.62 : 1) / far);
        parts.push({
          name: many ? thing.models[k] : node.name,
          node,
          home: node.position.clone(),
          turn: node.quaternion.clone(),
          out,
          spin: node.userData.spin ?? 0,
          from: clamp((1 - share) * OVERLAP + (node.userData.late ?? 0) * 0.3 + (many ? (k % 5) * 0.03 : 0), 0, OVERLAP + 0.1),
          spots: [],
          reach: [0, 0],
          low: [0, 0],
          high: [0, 0],
          gone: false,
          hop: 0,
          hopping: 0,
          held,
        });
        node.traverse((n) => {
          if (n instanceof Mesh && (n.material as Material).name === "led") led = { node: n, paint: n.material as MeshStandardMaterial };
        });
      }
    });
    root.updateMatrixWorld(true);
    // How much room it needs, closed and open, however it is turned.
    const shut = new Box3().setFromObject(root);
    const mid = shut.getCenter(new Vector3());
    root.children.forEach((c) => c.position.add(new Vector3(-mid.x, 0, -mid.z)));
    root.updateMatrixWorld(true);
    let [radius, wide, high] = [0, 0, 0];
    const box = new Box3();
    const size = new Vector3();
    const turned = new Quaternion();
    const mid0 = STUCK.clone().sub(new Vector3(mid.x, 0, mid.z));
    for (const p of parts) {
      box.setFromObject(p.node).getSize(size);
      const here = box.getCenter(new Vector3());
      const leant = (v: Vector3) => (p.held ? v.sub(mid0).applyAxisAngle(HINGE, LEAN).add(mid0) : v);
      const there = leant(here.clone().add(p.out.clone().applyQuaternion(p.node.parent!.getWorldQuaternion(turned)).multiplyScalar(p.node.parent!.scale.x)));
      const half = Math.hypot(size.x, size.z) / 2;
      const corner = Math.max(...[box.min.x, box.max.x].flatMap((x) => [box.min.z, box.max.z].map((z) => Math.hypot(x, z))));
      p.reach = [corner, Math.hypot(there.x, there.z) + half];
      p.low = [box.min.y, there.y - size.y / 2];
      p.high = [box.max.y, there.y + size.y / 2];
      p.spots = [here, ...this.surface(p.node)].map((v) => p.node.worldToLocal(v.clone()));
      radius = Math.max(radius, p.reach[0]);
      wide = Math.max(wide, p.reach[1]);
      high = Math.max(high, p.high[1]);
    }
    return { index: i, root, parts, radius, wide: Math.max(wide, radius), low: shut.max.y, high: Math.max(high, shut.max.y), shift: 0, led };
  }

  /** A few points spread over a part, for a line to end on. */
  private surface(node: Object3D) {
    const found: Vector3[] = [];
    node.traverse((n) => {
      if (!(n instanceof Mesh)) return;
      const at = n.geometry.getAttribute("position");
      const step = Math.max(1, Math.floor(at.count / 14));
      for (let i = Math.floor(step / 2); i < at.count; i += step) found.push(new Vector3().fromBufferAttribute(at, i).applyMatrix4(n.matrixWorld));
    });
    // The higher ones first: they are the likeliest to be seen.
    return found.sort((a, b) => b.y - a.y).slice(0, 24);
  }

  private asked = 0;
  private going = Promise.resolve();
  go(i: number) {
    return i === this.index ? this.going : (this.going = this.bring(i));
  }
  /** The thing on the desk is not the one asked for yet. */
  private get late() {
    return this.now?.index !== this.index;
  }
  private async bring(i: number) {
    const forward = i > this.index;
    this.index = i;
    const ask = ++this.asked;
    const built = await this.build(i).catch((e) => {
      // So that asking again tries again.
      if (ask === this.asked) {
        this.index = this.now?.index ?? -1;
        this.going = Promise.resolve();
      }
      throw e;
    });
    if (this.disposed || ask !== this.asked) return;
    const thing = THINGS[i];
    if (this.leaving) this.scene.remove(this.leaving.root);
    this.leaving = this.now;
    const first = !this.now;
    this.now = built;
    const side = (forward ? 1 : -1) * (this.o.rtl ? -1 : 1);
    if (this.leaving) this.leaving.shift = -side;
    built.shift = first || this.o.reduced ? 0 : side;
    this.enter = first || this.o.reduced ? 1 : 0;
    this.scene.add(built.root);
    this.touched = false;
    this.whole = false;
    if (this.led) this.led.paint.emissiveIntensity = 0;
    this.led = thing.reverse ? built.led : undefined;
    this.aims = [];
    this.lamp.intensity = 0;
    this.apart = thing.reverse ? 1 : 0;
    this.want = this.apart;
    this.yawGoal = thing.models.length > 1 ? -0.35 : -0.5;
    if (this.o.reduced) {
      this.apart = this.want = thing.reverse ? 0 : 0.8;
      this.yaw = this.yawGoal;
    }
    built.parts.forEach((p) => (p.gone = this.apart > 0.5));
    // It shows by itself that it opens; from then on it is the visitor's. The last pen closes.
    this.opensAt = this.o.reduced ? Infinity : this.clock + (first ? 0.9 : 1.15);
    if (first) Object.assign(this.view, { r: built.radius, high: built.low });
    this.o.onApart(this.want);
    this.o.onWhole(false);
    if (!first) this.o.play("slide");
    this.wake();
    for (const m of THINGS[i + 1]?.models ?? []) if (THINGS[i + 1].models.length === 1) void this.file(m).catch(() => {});
  }
  private enter = 1;
  private led?: Built["led"];

  /** 0 is in one piece, 1 is all over the desk. */
  set(x: number) {
    if (this.late) return;
    this.want = clamp(x);
    this.touched = true;
    this.o.onApart(this.want);
    this.wake();
  }
  get amount() {
    return this.want;
  }
  spin(by: number) {
    this.yawGoal += by;
    this.wake();
  }

  /** Lift the parts called this. */
  nudge(name: string) {
    if (this.o.reduced) return;
    for (const p of this.now?.parts ?? []) if (named(name, p.name)) p.hopping = Math.max(p.hopping, 9);
    this.wake();
  }
  /** Flick the part under a point of the window. */
  flick(x: number, y: number) {
    if (!this.now || this.o.reduced) return;
    const b = this.o.canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camera);
    let n: Object3D | null = ray.intersectObject(this.now.root, true)[0]?.object ?? null;
    let part: Part | undefined;
    while (n && !(part = this.now.parts.find((p) => p.node === n))) n = n.parent;
    if (!part) return;
    part.hopping = 15;
    this.o.play("tap");
    this.wake();
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.o.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    // Measured here and not in every frame, where it would force a layout.
    this.place = this.o.room();
    this.view.dist = 0;
    this.wake();
  }

  private wake = () => {
    if (!this.raf && !document.hidden && !this.disposed) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  private frame = (ms: number) => {
    this.raf = 0;
    const gap = this.last ? ms - this.last : 16;
    if (this.last) this.pace(gap);
    const dt = Math.min(gap / 1000, 0.05);
    this.last = ms;
    this.clock += dt;
    const { now, o } = this;
    if (!now) return;
    const jump = o.reduced;
    const thing = THINGS[now.index];
    if (this.clock > this.opensAt) {
      this.opensAt = Infinity;
      if (!this.touched) {
        this.want = thing.chapter === "contact" ? 0 : thing.reverse ? 1 : thing.chapter === "open" ? 0.75 : 0.85;
        if (!this.late) o.onApart(this.want);
      }
    }
    const ease = (k: number) => (jump ? 1 : 1 - Math.exp(-dt * k));
    let moving = this.opensAt < Infinity;
    const step = (from: number, to: number, k: number) => {
      const next = from + (to - from) * ease(k);
      if (Math.abs(to - next) < 4e-4) return to;
      moving = true;
      return next;
    };
    this.apart = step(this.apart, this.want, this.touched ? 11 : 2.6);
    this.yaw = step(this.yaw, this.yawGoal, 9);
    this.enter = step(this.enter, 1, 5);

    const a = this.apart;
    let left = 0;
    // Three tries at the last screw, and it does not give.
    const stuck = now.parts.find((p) => p.name === "stuck" && THINGS[now.index].models.length === 1);
    let tug = 0;
    if (a < 0.3) this.tried = this.tries = 0;
    if (stuck && !jump && this.tried < TRIES && (this.tried || a > 0.62)) {
      this.tried += dt;
      moving = true;
      tug = Math.max(0, Math.sin((this.tried / TRIES) * Math.PI * 6));
      if (this.tried < TRIES && Math.floor((this.tried / TRIES) * 3) >= this.tries) {
        this.tries++;
        o.play("bend");
      }
    }
    this.lean = step(this.lean, stuck && this.tried > 0 && this.tried < TRIES && !jump ? 1 : 0, 4);
    tilt.setFromAxisAngle(HINGE, LEAN * smooth(clamp((a - 0.2) / 0.7)) + tug * 0.07);
    now.parts.forEach((p, i) => {
      const t = smooth(clamp((a - p.from) / (1 - OVERLAP - 0.1 + 0.1 * (1 - p.from))));
      p.node.position.copy(p.home).addScaledVector(p.out, t);
      if (p.hopping || p.hop) {
        // A small spring: up, down, and still.
        p.hopping += (-p.hop * 160 - p.hopping * 7) * dt;
        p.hop += p.hopping * dt;
        if (Math.abs(p.hop) < 0.004 && Math.abs(p.hopping) < 0.06) p.hop = p.hopping = 0;
        else moving = true;
        p.node.position.y += Math.max(0, p.hop);
      }
      let turn = p.spin * (1 - t) * 1.6;
      if (p === stuck) turn += tug * 0.22;
      p.node.quaternion.copy(p.turn);
      if (p.held) {
        p.node.position.sub(STUCK).applyQuaternion(tilt).add(STUCK);
        p.node.quaternion.premultiply(tilt);
      }
      if (turn) p.node.quaternion.multiply(spinQ.setFromAxisAngle(Y, turn));
      const gone = t > 0.04;
      if (gone !== p.gone) {
        p.gone = gone;
        left = p.out.lengthSq() > 0.2 ? i + 1 : left;
      }
    });
    if (left) o.play(left % 3 ? "tap" : "snap");

    const whole = a < 0.012 && this.want === 0;
    if (whole !== this.whole) {
      this.whole = whole;
      if (thing.reverse && !this.late) {
        o.onWhole(whole);
        if (whole) o.play("switch");
      }
      if (whole && thing.chapter === "contact") this.nudge("button");
    }
    if (this.led) {
      const { node, paint } = this.led;
      const glow = step(paint.emissiveIntensity, whole ? 3.4 : 0, 12);
      paint.emissive.set("#ff8a1c");
      paint.color.set("#ff9a1a");
      paint.emissiveIntensity = glow;
      this.lamp.intensity = glow * 26;
      node.getWorldPosition(this.lamp.position).y += 1;
    }

    const open = smooth(clamp(a * 1.1));
    this.view.r = step(this.view.r, now.radius + (now.wide - now.radius) * open, 6);
    this.view.high = step(this.view.high, now.low + (now.high - now.low) * open, 6);
    const fit = this.distance(now, open);
    this.view.dist = this.view.dist ? step(this.view.dist, fit, 7) : fit;
    this.look();
    now.root.position.x = (1 - this.enter) * now.shift * this.reach;
    now.root.rotation.y = this.yaw * this.enter;
    if (this.leaving) {
      this.leaving.root.position.x = this.enter * this.leaving.shift * this.reach;
      if (this.enter > 0.985) {
        this.scene.remove(this.leaving.root);
        this.leaving = undefined;
      }
    }
    this.renderer.render(this.scene, this.camera);
    // One number a frame looks again at what it points to; all of them have their turn before it rests.
    if (moving) this.unseen = THINGS[now.index].rows.length;
    if (this.unseen > 0) {
      this.unseen--;
      this.aim(this.turnOf++ % Math.max(1, THINGS[now.index].rows.length));
    }
    this.pin();
    if (moving || this.unseen > 0) this.raf = requestAnimationFrame(this.frame);
    else this.last = 0;
  };
  private tried = 0;
  private tries = 0;
  /** How far the camera has come to see the screw. */
  private lean = 0;
  private reach = 40;

  /** How far the camera has to be for every part to stay in its room, however the thing is turned. */
  private distance({ parts }: Built, open: number) {
    const { clientHeight: H } = this.o.canvas;
    const t = Math.tan((FOV * Math.PI) / 360);
    const [tx, ty] = [(t * this.place.w) / H, (t * this.place.h) / H];
    const [cos, sin] = [Math.cos(TILT), Math.sin(TILT)];
    const middle = this.view.high / 2;
    const mix = ([a, b]: [number, number]) => a + (b - a) * open;
    let far = 8;
    for (const p of parts) {
      const [r, low, high] = [mix(p.reach), mix(p.low) - middle, mix(p.high) - middle];
      far = Math.max(far, r / tx + r * 0.45 * cos + high * sin, (high * cos + r * sin) / ty - r * cos + high * sin, (-low * cos + r * sin) / ty + r * cos + low * sin);
    }
    return far * 1.03;
  }

  private look() {
    const { camera, view, sun, mat } = this;
    const { clientWidth: W, clientHeight: H } = this.o.canvas;
    const room = this.place;
    const t = Math.tan((FOV * Math.PI) / 360);
    const dist = view.dist * (1 - 0.13 * this.lean);
    const y = view.high / 2;
    camera.position.set(0, y + Math.sin(TILT) * dist, Math.cos(TILT) * dist);
    camera.lookAt(0, y, 0);
    camera.near = dist * 0.2;
    camera.far = dist * 3;
    camera.setViewOffset(W, H, W / 2 - (room.x + room.w / 2), H / 2 - (room.y + room.h / 2), W, H);
    this.reach = (t * dist * W) / H + view.r * 2.2;
    // The mat stays out from under the words.
    const s = Math.min(Math.max(view.r, 4) * 2.7, ((room.w / H) * 2 * t * dist) * 0.88);
    mat.scale.set(s, s * 0.86, 1);
    sun.position.set(-view.r * 1.1, view.high + view.r * 2.4, view.r * 1.2);
    sun.target.position.set(0, view.high * 0.3, 0);
    const e = Math.max(view.r * 1.5, view.high * 1.1);
    const c = sun.shadow.camera;
    Object.assign(c, { left: -e, right: e, top: e, bottom: -e, near: 0.5, far: view.high + view.r * 8 });
    c.updateProjectionMatrix();
  }

  /** Numbers beside the thing, each with a line to its part, as on a drawing. */
  private pin() {
    const { now, o, camera } = this;
    if (!now) return;
    const { clientWidth: W, clientHeight: H } = o.canvas;
    const rows = THINGS[now.index].rows;
    const room = this.place;
    const small = room.w < 560;
    const show = this.enter > 0.9 && !this.late;
    const spots = o.pins().map((pin, i) => {
      const aim = this.aims[i];
      if (!aim) return { ...pin, x: 0, y: 0, px: 0, py: 0, left: false, ok: false };
      aim.part.node.localToWorld(at.copy(aim.spot)).project(camera);
      return { ...pin, px: ((at.x + 1) / 2) * W, py: ((1 - at.y) / 2) * H, x: 0, y: 0, left: at.x < 0, ok: i < rows.length };
    });
    const middle = room.x + room.w / 2;
    // Half on each side, sorted by where the parts are.
    const byX = spots.filter((s) => s.ok).sort((p, q) => p.px - q.px);
    byX.forEach((s, i) => (s.left = i < byX.length / 2 && (byX.length > 1 || s.px < middle)));
    const half = Math.min(room.w / 2 - (small ? 24 : 40), this.span() + (small ? 10 : 46));
    for (const left of [true, false]) {
      let floor = room.y + 20;
      for (const s of byX.filter((q) => q.left === left).sort((p, q) => p.py - q.py)) {
        s.x = middle + (left ? -half : half);
        s.y = clamp(s.py - 26, floor, room.y + room.h - 20);
        floor = s.y + 44;
      }
    }
    for (const s of spots) {
      const vis = s.ok && show ? "1" : "0";
      s.dot.style.opacity = s.line.style.opacity = vis;
      if (!s.ok) continue;
      s.dot.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
      const kx = s.x + (s.left ? 34 : -34);
      s.line.setAttribute("d", `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${kx.toFixed(1)} ${s.y.toFixed(1)}L${s.px.toFixed(1)} ${s.py.toFixed(1)}`);
    }
  }
  /** Find a point of the row's part that nothing covers. If there is none, the number waits. */
  private aim(i: number) {
    const { now, camera } = this;
    const row = now && THINGS[now.index].rows[i];
    if (!row) return;
    const seen = (part: Part, spot: Vector3) => {
      part.node.localToWorld(at.copy(spot));
      ray.set(camera.position, off.copy(at).sub(camera.position).normalize());
      const far = at.distanceTo(camera.position);
      for (const hit of ray.intersectObject(now.root, true)) {
        let n: Object3D | null = hit.object;
        while (n && n.parent && !now.parts.some((p) => p.node === n)) n = n.parent;
        const over = now.parts.find((p) => p.node === n);
        // A label belongs to what it is stuck on, and glass hides nothing.
        if (over && (over === part || over.name === `${part.name}face`)) return true;
        const paint = (hit.object as Mesh).material as Material;
        if (hit.distance < far - 0.05 && !(paint.transparent && paint.opacity < 0.5)) return false;
      }
      return true;
    };
    const old = this.aims[i];
    if (old && now.parts.includes(old.part) && seen(old.part, old.spot)) return;
    const choice = now.parts.filter((p) => named(row.part, p.name));
    // Of several alike, the one nearest to the eye.
    if (choice.length > 1) choice.sort((p, q) => p.node.getWorldPosition(at).distanceTo(camera.position) - q.node.getWorldPosition(off).distanceTo(camera.position));
    for (const part of choice.slice(0, 3)) {
      const spot = part.spots.find((v) => seen(part, v));
      if (spot) return void (this.aims[i] = { part, spot });
    }
    this.aims[i] = undefined;
  }

  /** Half the width of the thing on the screen. */
  private span() {
    const { clientHeight: H } = this.o.canvas;
    const d = this.camera.position.length();
    return ((this.view.r / (Math.tan((FOV * Math.PI) / 360) * d)) * H) / 2;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    this.owned.forEach((x) => x.dispose());
    this.env.dispose();
    this.sun.dispose();
    this.renderer.dispose();
  }
}

const at = new Vector3();
const off = new Vector3();
const spinQ = new Quaternion();
const tilt = new Quaternion();
const ray = new Raycaster();
