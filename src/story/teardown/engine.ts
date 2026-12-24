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
  type Material,
  type Texture,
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
  centre: Vector3;
  gone: boolean;
  hop: number;
  hopping: number;
};
type Built = { index: number; root: Group; parts: Part[]; radius: number; low: number; high: number; tall: number; shift: number; led?: MeshStandardMaterial };
export type Pin = { side: 1 | -1; dot: HTMLElement; line: SVGPathElement };

export type BenchOptions = {
  canvas: HTMLCanvasElement;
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
const OVERLAP = 0.42;

export class Bench {
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 400);
  private readonly loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  private readonly sun = new DirectionalLight("#fff4e2", 2.6);
  private readonly lamp = new PointLight("#ffa42e", 0, 30, 1.6);
  private readonly mat: Mesh<PlaneGeometry, MeshStandardMaterial>;
  private readonly env: Texture;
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
  private view = { r: 0, low: 0, high: 0 };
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
    this.env = pm.fromScene(room, 0.05).texture;
    room.dispose();
    pm.dispose();
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.48;
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.radius = 5;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.03;
    this.mat = this.cuttingMat();
    this.lamp.position.set(3.4, 3.4, -0.6);
    this.scene.add(sun, sun.target, this.mat, this.lamp);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.canvas);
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
    const root = new Group();
    const parts: Part[] = [];
    let led: MeshStandardMaterial | undefined;
    files.forEach((f, k) => {
      const copy = f.clone();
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
        // The whole desk opens only a little, or the things would run into each other.
        if (many) out.multiplyScalar(0.62);
        const box = new Box3().setFromObject(node);
        const share = clamp(out.length() / (many ? 0.62 : 1) / far);
        parts.push({
          name: many ? thing.models[k] : node.name,
          node,
          home: node.position.clone(),
          turn: node.quaternion.clone(),
          out,
          spin: node.userData.spin ?? 0,
          from: clamp((1 - share) * OVERLAP + (node.userData.late ?? 0) * 0.3 + (many ? (k % 5) * 0.03 : 0), 0, OVERLAP + 0.1),
          centre: box.getCenter(new Vector3()).sub(node.getWorldPosition(new Vector3())),
          gone: false,
          hop: 0,
          hopping: 0,
        });
        node.traverse((n) => {
          if (n instanceof Mesh && (n.material as Material).name === "led") led = n.material as MeshStandardMaterial;
        });
      }
    });
    root.updateMatrixWorld(true);
    // How much room it needs, closed and open, however it is turned.
    const shut = new Box3().setFromObject(root);
    const mid = shut.getCenter(new Vector3());
    root.children.forEach((c) => c.position.add(new Vector3(-mid.x, 0, -mid.z)));
    root.updateMatrixWorld(true);
    let radius = 0;
    let tall = 0;
    let wide = 0;
    const box = new Box3();
    const size = new Vector3();
    for (const p of parts) {
      box.setFromObject(p.node);
      box.getSize(size);
      const c = box.getCenter(new Vector3());
      const reach = (v: Vector3) => Math.hypot(v.x, v.z) + Math.min(size.x, size.z) / 2;
      radius = Math.max(radius, ...[box.min, box.max].map((v) => Math.hypot(v.x, v.z)));
      wide = Math.max(wide, reach(c.add(p.out)));
      tall = Math.max(tall, box.max.y + p.out.y);
    }
    return { index: i, root, parts, radius, low: shut.max.y, high: Math.max(tall, shut.max.y), tall: Math.max(wide, radius), shift: 0, led };
  }

  private asked = 0;
  async go(i: number) {
    if (i === this.index) return;
    const forward = i > this.index;
    this.index = i;
    const ask = ++this.asked;
    const built = await this.build(i);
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
    if (this.led) this.led.emissiveIntensity = 0;
    this.led = built.led;
    this.lamp.intensity = 0;
    this.apart = thing.reverse ? 1 : 0;
    this.want = this.apart;
    built.parts.forEach((p) => (p.gone = !!thing.reverse));
    this.yawGoal = thing.models.length > 1 ? -0.35 : -0.5;
    if (this.o.reduced) {
      this.apart = this.want = thing.reverse ? 0 : 0.8;
      this.yaw = this.yawGoal;
    }
    // It shows by itself that it opens; from then on it is the visitor's. The last pen closes.
    this.opensAt = this.o.reduced ? Infinity : this.clock + (first ? 0.9 : 1.15);
    if (first) Object.assign(this.view, { r: built.radius, low: 0, high: built.low });
    this.o.onApart(this.want);
    this.o.onWhole(false);
    if (!first) this.o.play("slide");
    this.wake();
    for (const m of THINGS[i + 1]?.models ?? []) if (THINGS[i + 1].models.length === 1) void this.file(m).catch(() => {});
  }
  private enter = 1;
  private led?: MeshStandardMaterial;

  /** 0 is in one piece, 1 is all over the desk. */
  set(x: number) {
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
    for (const p of this.now?.parts ?? []) if (p.name === name) p.hopping = Math.max(p.hopping, 9);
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
        o.onApart(this.want);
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
      if (p.name === "stuck" && a > 0.3) {
        // Three tries, and it does not give.
        this.tried += dt;
        if (this.tried < 2.4) {
          moving = true;
          turn += Math.max(0, Math.sin(this.tried * 8)) * 0.16;
          if (Math.floor(this.tried * 1.273) > this.tries) {
            this.tries++;
            o.play("bend");
          }
        }
      }
      p.node.quaternion.copy(p.turn);
      if (turn) p.node.quaternion.multiply(spinQ.setFromAxisAngle(Y, turn));
      const gone = t > 0.04;
      if (gone !== p.gone) {
        p.gone = gone;
        left = p.out.lengthSq() > 0.2 ? i + 1 : left;
      }
    });
    if (now.parts[0] && a < 0.3) this.tried = this.tries = 0;
    if (left) o.play(left % 3 ? "tap" : "snap");

    const whole = a < 0.012 && this.want === 0;
    if (whole !== this.whole) {
      this.whole = whole;
      if (thing.reverse) {
        o.onWhole(whole);
        if (whole) o.play("switch");
      }
      if (whole && thing.chapter === "contact") this.nudge("button");
    }
    if (this.led) {
      const on = whole ? 1 : 0;
      const glow = step(this.led.emissiveIntensity, on * 3.4, 12);
      this.led.emissive.set("#ff8a1c");
      this.led.color.set("#ff9a1a");
      this.led.emissiveIntensity = glow;
      this.lamp.intensity = glow * 26;
    }

    // Frame it: a cylinder that holds the thing however it is turned.
    const open = smooth(clamp(a * 1.1));
    const goal = { r: now.radius + (now.tall - now.radius) * open, high: now.low + (now.high - now.low) * open };
    this.view.r = step(this.view.r, goal.r, 6);
    this.view.high = step(this.view.high, goal.high, 6);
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
    this.pin(a);
    if (moving) this.raf = requestAnimationFrame(this.frame);
    else this.last = 0;
  };
  private tried = 0;
  private tries = 0;
  private reach = 40;

  private look() {
    const { camera, view, sun, mat } = this;
    const { clientWidth: W, clientHeight: H } = this.o.canvas;
    const room = this.o.room();
    const t = Math.tan((FOV * Math.PI) / 360);
    const tall = (view.high / 2) * Math.cos(TILT) + view.r * Math.sin(TILT);
    const dist = Math.max((tall * H) / (t * room.h), (view.r * H) / (t * room.w)) * 1.04 + view.r * 0.75;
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
  private pin(apart: number) {
    const { now, o, camera } = this;
    if (!now) return;
    const { clientWidth: W, clientHeight: H } = o.canvas;
    const rows = THINGS[now.index].rows;
    const room = o.room();
    const small = room.w < 560;
    const show = this.enter > 0.9 ? 1 : 0;
    const spots = o.pins().map((pin, i) => {
      const part = now.parts.filter((p) => p.name === rows[i]?.part)[0];
      if (!part) return { ...pin, x: 0, y: 0, px: 0, py: 0, left: false, ok: false };
      part.node.getWorldPosition(at).add(off.copy(part.centre).applyAxisAngle(Y, now.root.rotation.y)).project(camera);
      return { ...pin, px: ((at.x + 1) / 2) * W, py: ((1 - at.y) / 2) * H, x: 0, y: 0, left: at.x < 0, ok: true };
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
      const vis = s.ok && show && apart > -1 ? "1" : "0";
      s.dot.style.opacity = s.line.style.opacity = vis;
      if (!s.ok) continue;
      s.dot.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`;
      const kx = s.x + (s.left ? 34 : -34);
      s.line.setAttribute("d", `M${s.x.toFixed(1)} ${s.y.toFixed(1)}L${kx.toFixed(1)} ${s.y.toFixed(1)}L${s.px.toFixed(1)} ${s.py.toFixed(1)}`);
    }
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
