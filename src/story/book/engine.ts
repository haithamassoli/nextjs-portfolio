import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  DirectionalLight,
  Float32BufferAttribute,
  Group,
  HemisphereLight,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  Plane,
  PlaneGeometry,
  Raycaster,
  RepeatWrapping,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Texture,
} from "three";

import { pacer } from "../pace";
import { COVER, SPREADS, type Slide } from "./art";

/* --------------------------------------------------------------------------
   A book that folds the way paper does. Every spread lies between two leaves.
   The angle between them is the only input: each V-fold is glued along a line
   on either page, its crease has to stay square to both lines, and that fixes
   where the crease points. Close the pages and the scene folds itself flat.
   -------------------------------------------------------------------------- */

const W = 10; // page width
const D = 11; // page depth
const LEAF = 0.09;
const COUNT = SPREADS.length;
const T = LEAF * (COUNT + 1);
const FOV = 27;

/** A tall card folds down past the back of the page; what would stick out is not drawn. */
const PAGE_END = [new Plane(new Vector3(0, 0, 1), D / 2 + 0.25)];

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (x: number) => mix(x, x * x * (3 - 2 * x), 0.7);

type Slider = { slide: Slide; maps: Texture };
type Built = {
  root: Group;
  /** Right and left halves of every V-fold, and of the page itself. */
  folds: {
    z: number;
    angle: number; halves: [Group, Group];
  }[];
  owned: { dispose: () => void }[];
  pages: [Mesh, Mesh];
  glows: MeshBasicMaterial[];
  sliders: Slider[];
  ball?: Mesh;
  ready: boolean;
};

export type BookOptions = {
  canvas: HTMLCanvasElement;
  rtl: boolean;
  reduced: boolean;
  name: string;
  font: string;
  /** The part of the window left for the book: top and bottom in pixels, width as a share. */
  room: () => { top: number; bottom: number; width: number };
  onPage: (page: number) => void;
  onPull: (pulled: boolean) => void;
  play: (name: "page" | "snap" | "slide" | "switch" | "tap" | "thud") => void;
};

export class BookEngine {
  /** 0 is the closed cover; page k is open at k. */
  private at = 0;
  private speed = 0;
  private target = 0;
  private pull = 0;
  private pullTo = 0;
  private drag?: { kind: "leaf" | "tab"; x: number; y: number; from: number; moved: boolean };
  private readonly hover = new Vector2();
  private readonly look = new Vector2();
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 1, 200);
  private readonly book = new Group();
  private readonly spreads = new Map<number, Built>();
  private readonly leaves: Group[] = [];
  private readonly stacks: Mesh[] = [];
  private readonly boards: Mesh[] = [];
  private readonly tab: Mesh;
  private readonly bump: Texture;
  private readonly owned = new Set<{ dispose: () => void }>();
  private readonly half: [BufferGeometry, BufferGeometry];
  private readonly core: [BufferGeometry, BufferGeometry];
  private readonly flat: [BufferGeometry, BufferGeometry];
  private readonly ro: ResizeObserver;
  private readonly res: number;
  private raf = 0;
  private last = 0;
  private readonly pace: (ms: number) => void;
  private shown = -1;
  private dirty = true;
  private disposed = false;

  constructor(private readonly o: BookOptions) {
    const phone = matchMedia("(max-width: 760px)").matches;
    this.res = phone ? 900 : 1500;
    const r = new WebGLRenderer({ canvas: o.canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer = r;
    r.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.pace = pacer(r);
    r.localClippingEnabled = true;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;

    const key = new DirectionalLight("#fff3e2", 2.7);
    key.position.set(-8, 13, 17);
    key.castShadow = true;
    key.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    Object.assign(key.shadow.camera, { left: -15, right: 15, top: 14, bottom: -12, near: 2, far: 50 });
    key.shadow.radius = 4;
    key.shadow.bias = -0.0006;
    key.shadow.normalBias = 0.02;
    this.scene.add(key, new HemisphereLight("#eef4ff", "#a5b0c0", 1.5), this.book);

    this.bump = this.fibre();
    const table = new Mesh(new PlaneGeometry(200, 200), this.own(new ShadowMaterial({ color: "#1b2c48", opacity: 0.34 })));
    table.rotation.x = -Math.PI / 2;
    table.position.y = -T - 0.16;
    table.receiveShadow = true;
    this.scene.add(table);

    this.half = [this.quad(1, 0), this.quad(-1, 0)];
    this.core = [this.quad(1, -0.015, -0.03, -0.045, -0.06), this.quad(-1, -0.015, -0.03, -0.045, -0.06)];
    this.flat = [this.pageQuad(1), this.pageQuad(-1)];

    const white = this.paper("#f3f5f2");
    const cloth = this.own(new MeshStandardMaterial({ color: "#1e2a4a", roughness: 0.8, bumpMap: this.bump, bumpScale: 1.4 }));
    const slab = this.own(new BoxGeometry(W, LEAF * 0.7, D));
    slab.translate(W / 2, 0, 0);
    const board = this.own(new BoxGeometry(W + 0.35, 0.16, D + 0.6));
    board.translate((W + 0.35) / 2, 0, 0);
    for (let j = 0; j <= COUNT; j++) {
      const g = new Group();
      const cover = j === 0;
      const m = new Mesh(cover ? board : slab, cover ? cloth : white);
      m.castShadow = m.receiveShadow = true;
      if (cover) m.position.y = o.rtl ? -0.06 : 0.06;
      g.add(m);
      this.leaves.push(g);
      this.book.add(g);
    }
    void this.coverArt();

    const edge = this.own(new MeshStandardMaterial({ map: this.edges(), roughness: 0.95 }));
    const block = this.own(new BoxGeometry(W - 0.05, 1, D - 0.05));
    block.translate(W / 2, -0.5, 0);
    for (let k = 0; k < 2; k++) {
      const s = new Mesh(block, edge);
      const b = new Mesh(board, cloth);
      s.castShadow = s.receiveShadow = b.castShadow = b.receiveShadow = true;
      this.stacks.push(s);
      this.boards.push(b);
      this.book.add(s, b);
    }

    this.tab = new Mesh(this.own(new BoxGeometry(1.5, 0.05, 2.6)), this.own(new MeshStandardMaterial({ color: "#c8423b", roughness: 0.75, bumpMap: this.bump })));
    this.tab.castShadow = true;
    this.book.add(this.tab);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.canvas);
    this.resize();
    const c = o.canvas;
    c.addEventListener("pointerdown", this.onDown);
    c.addEventListener("pointermove", this.onMove);
    c.addEventListener("pointerup", this.onUp);
    c.addEventListener("pointercancel", this.onUp);
    document.addEventListener("visibilitychange", this.wake);
    void this.prepare(1);
  }

  /** Open at a page; 0 closes the book. */
  go(page: number) {
    const to = clamp(page, 0, COUNT);
    if (to === this.target) return;
    this.target = to;
    this.setPull(0);
    this.o.play(to === 0 ? "thud" : "page");
    this.o.onPage(to);
    void this.prepare(to);
    if (this.o.reduced) {
      this.at = to;
      this.speed = 0;
    }
    this.wake();
  }
  get page() {
    return this.target;
  }
  setPull(to: number) {
    if (to === this.pullTo) return;
    this.pullTo = to;
    this.o.onPull(to === 1);
    if (this.o.reduced) this.pull = to;
    if (this.target > 0) this.o.play(to ? "slide" : "tap");
    this.wake();
  }

  /* ---- making paper ---- */

  private own<X extends { dispose: () => void }>(x: X) {
    this.owned.add(x);
    return x;
  }
  private paper(color: string) {
    return this.own(new MeshStandardMaterial({ color, roughness: 0.94, bumpMap: this.bump, bumpScale: 0.7 }));
  }
  private fibre() {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const x = c.getContext("2d")!;
    const d = x.createImageData(256, 256);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < d.data.length; i += 4) {
      const v = 120 + rnd() * 60;
      d.data.set([v, v, v, 255], i);
    }
    x.putImageData(d, 0, 0);
    x.globalAlpha = 0.16;
    for (let i = 0; i < 700; i++) {
      x.strokeStyle = rnd() > 0.5 ? "#fff" : "#333";
      const [px, py, a] = [rnd() * 256, rnd() * 256, rnd() * 6.3];
      x.beginPath();
      x.moveTo(px, py);
      x.quadraticCurveTo(px + 6 * Math.cos(a), py + 6 * Math.sin(a), px + 12 * Math.cos(a + 0.6), py + 12 * Math.sin(a + 0.6));
      x.stroke();
    }
    const t = this.own(new CanvasTexture(c));
    t.wrapS = t.wrapT = RepeatWrapping;
    t.repeat.set(3, 3);
    return t;
  }
  private edges() {
    const c = document.createElement("canvas");
    c.width = 4;
    c.height = 64;
    const x = c.getContext("2d")!;
    for (let i = 0; i < 64; i++) {
      x.fillStyle = i % 6 < 1 ? "#a9b2bd" : i % 2 ? "#eef0ec" : "#dfe3e2";
      x.fillRect(0, i, 4, 1);
    }
    const t = this.own(new CanvasTexture(c));
    t.colorSpace = SRGBColorSpace;
    return t;
  }

  /** Sheets a hair apart: behind an alpha-cut picture they give it a real edge. */
  private quad(side: 1 | -1, ...sheets: number[]) {
    const pos: number[] = [];
    const uv: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    for (const z of sheets) {
      const [x0, x1] = side > 0 ? [0, 10] : [-10, 0];
      const b = pos.length / 3;
      pos.push(x0, 0, z, x1, 0, z, x1, 9.2, z, x0, 9.2, z);
      const [u0, u1] = side > 0 ? [0.5, 1] : [0, 0.5];
      uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
      for (let i = 0; i < 4; i++) nor.push(0, 0, 1);
      idx.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    return this.geometry(pos, uv, nor, idx);
  }
  /** Half a page, lying in x and z, seen from above. */
  private pageQuad(side: 1 | -1) {
    const [x0, x1, u0, u1] = side > 0 ? [0, W, 0.5, 1] : [-W, 0, 0, 0.5];
    const y = LEAF * 0.35 + 0.012;
    const h = D / 2;
    return this.geometry(
      [x0, y, h, x1, y, h, x1, y, -h, x0, y, -h],
      [u0, 0, u1, 0, u1, 1, u0, 1],
      [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
      [0, 1, 2, 0, 2, 3],
    );
  }
  private geometry(pos: number[], uv: number[], nor: number[], idx: number[]) {
    const g = this.own(new BufferGeometry());
    g.setAttribute("position", new Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
    g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  private async raster(svg: string, w: number, h: number, after?: (x: CanvasRenderingContext2D) => void) {
    const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
    try {
      const img = new Image(w, h);
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d")!;
      x.drawImage(img, 0, 0, w, h);
      after?.(x);
      const t = this.own(new CanvasTexture(c));
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      return t;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  private async coverArt() {
    await document.fonts.load(`600 60px ${this.o.font}`, this.o.name);
    const map = await this.raster(COVER, 1000, 1100, (x) => {
      x.fillStyle = "#e4e9f0";
      x.textAlign = "center";
      x.textBaseline = "middle";
      const [first, ...rest] = this.o.name.split(" ");
      x.font = `600 150px ${this.o.font}`;
      x.fillText(first, 500, 470);
      x.fillText(rest.join(" "), 500, 640);
    });
    if (this.disposed) return;
    const m = new Mesh(
      this.own(new PlaneGeometry(W + 0.35, D + 0.6)),
      this.own(new MeshStandardMaterial({ map, roughness: 0.75, bumpMap: this.bump, bumpScale: 1.6 })),
    );
    m.rotation.x = -Math.PI / 2;
    // On the outside of the cover, whichever way the book opens: an Arabic book
    // rests on its left half, so there the outside is the underside of the leaf.
    m.position.set((W + 0.35) / 2, 0.146, 0);
    if (this.o.rtl) {
      m.position.y = -0.146;
      m.rotation.set(Math.PI / 2, 0, Math.PI);
    }
    m.receiveShadow = true;
    this.leaves[0].add(m);
    this.invalidate();
  }

  private async prepare(page: number) {
    for (const k of [page, page + 1, page - 1]) {
      if (k < 1 || k > COUNT || this.spreads.has(k)) continue;
      const built: Built = { root: new Group(), folds: [], owned: [], pages: [] as unknown as [Mesh, Mesh], glows: [], sliders: [], ready: false };
      this.spreads.set(k, built);
      await this.build(k, built);
      if (this.disposed) return;
    }
    for (const [k, b] of this.spreads) {
      if (!b.ready || Math.abs(k - this.target) <= 2 || Math.abs(k - this.at) <= 2) continue;
      this.book.remove(b.root);
      b.owned.forEach((x) => {
        x.dispose();
        this.owned.delete(x);
      });
      this.spreads.delete(k);
    }
  }

  private async build(k: number, b: Built) {
    const own = <X extends { dispose: () => void }>(x: X) => {
      b.owned.push(x);
      return this.own(x);
    };
    const raster = async (...a: Parameters<BookEngine["raster"]>) => own(await this.raster(...a));
    const s = SPREADS[k - 1];
    const w = this.res;
    const h = Math.round(w * 0.46);
    const cut = (map: Texture) =>
      own(new MeshStandardMaterial({ map, alphaTest: 0.5, alphaToCoverage: true, clippingPlanes: PAGE_END, clipShadows: true, roughness: 0.94, side: 2 }));
    const lit = (map: Texture) => {
      const m = own(new MeshBasicMaterial({ map, transparent: true, opacity: 0, depthWrite: false }));
      b.glows.push(m);
      return m;
    };
    const [page, pageGlow, ...layers] = await Promise.all([
      raster(s.page, w, Math.round(w * 0.55)),
      s.pageGlow ? raster(s.pageGlow, Math.round(w * 0.7), Math.round(w * 0.385)) : undefined,
      ...s.layers.map(async (l) => ({
        l,
        art: await raster(l.art, w, h),
        glow: l.glow ? await raster(l.glow, Math.round(w * 0.6), Math.round(h * 0.6)) : undefined,
        slides: await Promise.all((l.slides ?? []).map(async (x) => ({ x, map: await raster(x.art, w, h) }))),
      })),
    ]);
    if (this.disposed) return;

    const pageMaterial = own(new MeshStandardMaterial({ map: page as Texture, roughness: 0.95, bumpMap: this.bump, bumpScale: 0.6 }));
    b.pages = this.flat.map((g) => {
      const m = new Mesh(g, pageMaterial);
      m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      b.root.add(m);
      return m;
    }) as unknown as [Mesh, Mesh];
    if (pageGlow) {
      const m = lit(pageGlow as Texture);
      b.pages.forEach((pg, i) => {
        const g = new Mesh(this.flat[i], m);
        g.position.y = 0.01;
        pg.add(g);
      });
    }
    for (const { l, art, glow, slides } of layers as { l: (typeof s.layers)[number]; art: Texture; glow?: Texture; slides: { x: Slide; map: Texture }[] }[]) {
      const material = cut(art);
      const glowing = glow && lit(glow);
      const moving = slides.map(({ x, map }) => {
        map.matrixAutoUpdate = false;
        b.sliders.push({ slide: x, maps: map });
        return { x, m: cut(map) };
      });
      const halves = this.half.map((g, side) => {
        const group = new Group();
        group.matrixAutoUpdate = false;
        const add = (m: Material, z: number, shadow = true) => {
          const mesh = new Mesh(g, m);
          mesh.position.z = z;
          mesh.castShadow = mesh.receiveShadow = shadow;
          group.add(mesh);
          if (!shadow) return;
          const core = new Mesh(this.core[side], m);
          core.position.z = z;
          group.add(core);
        };
        add(material, 0);
        if (glowing) add(glowing, 0.02, false);
        moving.forEach(({ x, m }, i) => add(m, x.behind ? -0.16 : 0.16 + i * 0.09));
        b.root.add(group);
        return group;
      }) as [Group, Group];
      b.folds.push({ z: l.z, angle: (l.spread * Math.PI) / 180, halves });
    }
    if (s.ball) {
      b.ball = new Mesh(own(new SphereGeometry(0.42, 24, 16)), own(new MeshStandardMaterial({ color: "#f6f8f5", roughness: 0.6 })));
      b.ball.castShadow = true;
      b.root.add(b.ball);
    }
    b.root.visible = false;
    this.book.add(b.root);
    b.ready = true;
    this.invalidate();
  }

  /* ---- moving it ---- */

  invalidate() {
    this.dirty = true;
    this.wake();
  }
  private wake = () => {
    if (!this.raf && !document.hidden && !this.disposed) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  /** Make room again when this changes size. */
  watch(el: Element) {
    this.ro.observe(el);
  }
  private readonly fit = { middle: 0, high: 0, width: 1 };
  private readonly aim = { middle: 0, high: 0, width: 1 };
  private measure() {
    const { top, bottom, width } = this.o.room();
    Object.assign(this.aim, { middle: (top + bottom) / 2, high: Math.max(160, bottom - top), width });
    if (!this.fit.high || this.o.reduced) Object.assign(this.fit, this.aim);
  }

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.o.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.measure();
    this.invalidate();
  }

  private frame = (now: number) => {
    this.raf = 0;
    const ms = this.last ? now - this.last : 16;
    this.last = now;
    this.pace(ms);
    const dt = Math.min(ms / 1000, 0.04);

    if (this.drag?.kind !== "leaf") {
      // A heavy page: it falls, lands a little past flat, and settles.
      const far = this.target - this.at;
      const stiff = 26;
      const push = Math.abs(far) > 1 ? Math.sign(far) * (1 + (Math.abs(far) - 1) * 0.6) : far;
      this.speed += (push * stiff - this.speed * 7.4) * dt;
      this.at += this.speed * dt;
      if (Math.abs(far) < 0.0006 && Math.abs(this.speed) < 0.004) {
        this.at = this.target;
        this.speed = 0;
      }
    }
    const was = this.pull;
    if (this.drag?.kind !== "tab") this.pull += (this.pullTo - this.pull) * (1 - Math.exp(-dt * 4.2));
    if (Math.abs(this.pullTo - this.pull) < 0.001) this.pull = this.pullTo;
    if (was < 0.7 && this.pull >= 0.7 && this.pullTo) this.o.play("switch");
    this.look.lerp(this.hover, 1 - Math.exp(-dt * 4));

    const near = 1 - Math.exp(-dt * 6);
    for (const k of ["middle", "high", "width"] as const) this.fit[k] += (this.aim[k] - this.fit[k]) * near;

    this.render();
    const busy =
      Math.abs(this.aim.middle - this.fit.middle) + Math.abs(this.aim.high - this.fit.high) > 0.4 ||
      this.at !== this.target ||
      this.speed !== 0 ||
      (this.pull !== this.pullTo && !this.drag) ||
      this.look.distanceTo(this.hover) > 0.002 ||
      this.dirty;
    this.dirty = false;
    if (busy && !document.hidden && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  /** Rest angle of a leaf: pages slope down to the table where the pile is thin. */
  private lean(read: boolean) {
    const p = clamp(this.at, 0, COUNT);
    const pile = read ? p * LEAF : (COUNT + 1 - p) * LEAF;
    return Math.asin(clamp((T - pile) / W, 0, 0.2)) * (read ? clamp(this.at) : 1);
  }
  private leafAngle(j: number) {
    const f = ease(clamp(this.at - j));
    const read = mix(-this.lean(false), Math.PI + this.lean(true), f);
    return this.o.rtl ? Math.PI - read : read;
  }

  private render() {
    const { at, book, camera, o } = this;
    const { clientWidth: w, clientHeight: h } = o.canvas;
    const sign = o.rtl ? -1 : 1;
    const open = clamp(at);

    // The closed book is one page wide, so it sits a little to the side.
    book.position.x = -sign * (W / 2) * (1 - ease(open));

    const wide = mix(14, 22, ease(open));
    const view = 2 * Math.tan((FOV * Math.PI) / 360);
    // A page standing up is taller than the scene on it: step back to see it turn.
    const lift = Math.sin((at - Math.floor(at)) * Math.PI);
    const { fit } = this;
    const far = Math.max(wide / (view * camera.aspect * fit.width), (12.3 * h) / (view * fit.high)) * (1 + 0.3 * lift);
    const tilt = 0.6 + this.look.y * 0.1;
    const turn = this.look.x * 0.16;
    camera.position.set(Math.sin(turn) * Math.cos(tilt) * far, 1.9 + Math.sin(tilt) * far, Math.cos(turn) * Math.cos(tilt) * far);
    camera.lookAt(0, mix(0, 1.9, open), 0);
    camera.setViewOffset(w, h, 0, h / 2 - fit.middle, w, h);

    const m = new Matrix4();
    const x = new Vector3();
    const y = new Vector3();
    const up3 = new Vector3();
    const z = new Vector3(0, 0, 1);
    this.leaves.forEach((g, j) => {
      const f = at - j;
      g.visible = f > -1.02 && f < 2.02;
      g.rotation.z = this.leafAngle(j);
    });
    const p = clamp(at, 0, COUNT);
    [false, true].forEach((read, i) => {
      const pile = Math.max(0.001, (read ? p - 0.5 : COUNT + 0.5 - p) * LEAF);
      const lean = this.lean(read);
      const right = read === o.rtl;
      const s = this.stacks[i];
      const b = this.boards[i];
      const a = right ? -lean : Math.PI + lean;
      s.rotation.z = right ? -lean : lean;
      s.scale.set(right ? 1 : -1, pile, 1);
      s.visible = read ? at > 1.4 : true;
      s.position.y = -LEAF * 0.4;
      b.rotation.z = a;
      b.position.set(0, -pile - 0.1, 0);
      b.visible = !read;
    });

    for (const [k, b] of this.spreads) {
      if (!b.ready) continue;
      const near = Math.abs(at - k);
      b.root.visible = near < 0.985 || (k === this.target && near < 0.985);
      if (!b.root.visible) continue;
      // Leaf k-1 is on the side already read, leaf k on the side still to come.
      const [one, two] = [this.leafAngle(k - 1), this.leafAngle(k)];
      const a = Math.min(one, two);
      const c = Math.max(one, two);
      const middle = (a + c) / 2;
      const spread = Math.max((c - a) / 2, 0.02);
      b.pages[0].matrix.makeRotationZ(a);
      b.pages[1].matrix.makeRotationZ(c - Math.PI);

      for (const f of b.folds) {
        const [sn, cs] = [Math.sin(f.angle), Math.cos(f.angle)];
        // Crease square to both glue lines: (up, along) from one dot product.
        const up = cs;
        const along = -sn * Math.cos(spread);
        const len = Math.hypot(up, along);
        y.set((Math.cos(middle) * up) / len, (Math.sin(middle) * up) / len, along / len);
        [a, c].forEach((angle, side) => {
          x.set(Math.cos(angle) * sn, Math.sin(angle) * sn, cs);
          if (side) x.negate();
          z.crossVectors(x, y).normalize();
          // Folded, a card may not reach past the back of its page: a tall one is pleated.
          const pleat = Math.min(1, (f.z + D / 2 + 0.25) / (Math.abs(y.z) * 6.5 + 1e-6));
          up3.copy(y).multiplyScalar(Math.max(0.05, pleat));
          m.makeBasis(x, up3, z).setPosition(0, 0.03, f.z);
          f.halves[side].matrix.copy(m);
        });
      }
      const t = k === Math.round(at) ? this.pull : 0;
      const power = clamp((t - 0.55) / 0.35);
      for (const g of b.glows) {
        g.opacity = power;
        g.visible = power > 0.01;
      }
      for (const { slide, maps } of b.sliders) {
        const v = slide.move(t);
        const [cs, sn] = [Math.cos(v.turn ?? 0), Math.sin(v.turn ?? 0)];
        const flat = 92 / 200;
        // Turned about its middle, in a picture that is wider than it is high.
        maps.matrix.set(
          cs, sn * flat, 0.5 - (cs + sn * flat) / 2 - v.x / 200,
          -sn / flat, cs, 0.5 - (cs - sn / flat) / 2 - v.y / 92,
          0, 0, 1,
        );
      }
      if (b.ball) {
        const u = clamp(t * 1.1);
        b.ball.visible = spread > 1.35;
        b.ball.position.set(mix(-0.1, 2.7, u), mix(0.55, 1.7, u) + Math.sin(u * Math.PI) * 1.9, mix(3.5, -1.6, u));
        b.ball.rotation.x = -u * 9;
      }
    }

    this.tab.visible = at > 0.9;
    const a = -this.lean(o.rtl);
    this.tab.position.set(Math.cos(a) * 4.6, Math.sin(a) * 4.6 - 0.02, D / 2 - 0.45 + this.pull * 0.95);
    this.tab.rotation.z = a;

    this.renderer.render(this.scene, camera);
    const settled = this.at === this.target ? this.target : -1;
    if (settled !== this.shown) {
      this.shown = settled;
      if (settled > 0) o.play("snap");
    }
  }

  /* ---- hands ---- */

  private onTab(e: PointerEvent) {
    const b = this.o.canvas.getBoundingClientRect();
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), this.camera);
    if (!this.tab.visible) return false;
    const hit = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), 0), new Vector3());
    if (!hit) return false;
    const reach = e.pointerType === "touch" ? 1 : 0.35;
    const near = this.tab.position.clone().add(this.book.position);
    return Math.abs(hit.x - near.x) < 0.75 + reach && hit.z > D / 2 - 0.5 && hit.z < near.z + 1.3 + reach;
  }
  private onDown = (e: PointerEvent) => {
    if (e.button) return;
    const kind = this.onTab(e) ? "tab" : "leaf";
    this.drag = { kind, x: e.clientX, y: e.clientY, from: kind === "tab" ? this.pull : this.at, moved: false };
    this.o.canvas.setPointerCapture(e.pointerId);
  };
  private onMove = (e: PointerEvent) => {
    const { drag, o } = this;
    if (e.pointerType === "mouse" && !o.reduced) {
      this.hover.set(e.clientX / innerWidth - 0.5, e.clientY / innerHeight - 0.5);
      if (!drag) o.canvas.style.cursor = this.onTab(e) ? "ns-resize" : "grab";
      this.wake();
    }
    if (!drag) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (drag.kind === "tab") {
      this.pull = clamp(drag.from + dy / 90);
    } else {
      const d = (dx / (o.canvas.clientWidth * 0.6)) * (o.rtl ? 1 : -1);
      this.at = clamp(drag.from + d, Math.max(0, this.target - 1), Math.min(COUNT, this.target + 1));
      this.speed = 0;
      void this.prepare(Math.round(drag.from + Math.sign(d)));
    }
    this.dirty = true;
    this.wake();
  };
  private onUp = () => {
    const { drag } = this;
    this.drag = undefined;
    if (!drag) return;
    if (drag.kind === "tab") {
      if (drag.moved) {
        const to = this.pull > 0.4 ? 1 : 0;
        this.pullTo = 1 - to;
        this.setPull(to);
      } else this.setPull(this.pullTo ? 0 : 1);
    } else if (drag.moved) {
      const d = this.at - drag.from;
      // A page caught in the air goes on to the side it was pushed to.
      if (Math.abs(d) > 0.12) this.go(d > 0 ? Math.floor(drag.from + 1.001) : Math.ceil(drag.from - 1.001));
    } else if (this.target === 0) this.go(1);
    this.wake();
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    const c = this.o.canvas;
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointercancel", this.onUp);
    document.removeEventListener("visibilitychange", this.wake);
    this.owned.forEach((x) => x.dispose());
    this.renderer.dispose();
  }
}
