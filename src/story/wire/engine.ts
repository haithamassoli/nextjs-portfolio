import {
  AgXToneMapping,
  BufferAttribute,
  BufferGeometry,
  Color,
  DirectionalLight,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  SphereGeometry,
  SpotLight,
  Vector3,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

import { DRAWINGS, type Drawing, type DrawingId, type Point } from "./drawings";

/* --------------------------------------------------------------------------
   One tube, one wall. A drawing is stored flat; each of its points is then slid
   along the line of sight of the place it is meant to be seen from. From that
   place nothing has moved. From anywhere else it is a tangle.
   -------------------------------------------------------------------------- */

const ENDS = 40; // points spent on each run of wire that leaves the picture
const REACH = 2100; // how far those runs go
const WALL = -380;
const DEPTH = 250;
const FOV = 26;
const CENTRE = 185; // the height the camera looks at
const MAX_BEADS = 40;

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (x: number) => x * x * (3 - 2 * x);
const span = (x: number, a: number, b: number) => smooth(clamp((x - a) / (b - a)));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Even steps along the stroke, with the corners eased the way wire bends. */
function resample(points: Point[], n: number): Float32Array {
  const at = [0];
  for (let i = 1; i < points.length; i++) {
    at.push(at[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  }
  const total = at[at.length - 1];
  let out = new Float32Array(n * 2);
  for (let i = 0, j = 1; i < n; i++) {
    const want = (total * i) / (n - 1);
    while (j < at.length - 1 && at[j] < want) j++;
    const t = clamp((want - at[j - 1]) / (at[j] - at[j - 1] || 1));
    out[i * 2] = mix(points[j - 1][0], points[j][0], t);
    out[i * 2 + 1] = mix(points[j - 1][1], points[j][1], t);
  }
  const passes = Math.round(clamp((26 * n) / total, 2, 14));
  for (let k = 0; k < passes; k++) {
    const next = out.slice();
    for (let i = 1; i < n - 1; i++) {
      for (let c = 0; c < 2; c++) {
        next[i * 2 + c] = (out[i * 2 - 2 + c] + 2 * out[i * 2 + c] + out[i * 2 + 2 + c]) / 4;
      }
    }
    out = next;
  }
  return out;
}

type Built = {
  drawing: Drawing;
  /** The place it is seen from, and the wire in space. */
  eye: Vector3;
  wire: Float32Array;
  beads: Vector3[];
  /** First and last point without the sleeve. */
  bare: [number, number];
};

export type WireOptions = {
  canvas: HTMLCanvasElement;
  drawings: DrawingId[];
  reduced: boolean;
  /** Where the picture sits: -1..1 across, and up. */
  place: () => { x: number; y: number; width: number };
  onSettle?: (index: number) => void;
};

export class WireEngine {
  /** Position in the story, in drawings. Set by scrolling. */
  target = 0;
  /** Lamp switched on by hand. */
  lampOn = true;

  /** Where the wire is now; it follows the target. */
  at = 0;
  private drag = { x: 0, y: 0, vx: 0, vy: 0, held: false };
  private hover = { x: 0, y: 0, tx: 0, ty: 0 };
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FOV, 1, 100, 9000);
  private readonly key: SpotLight;
  private readonly glow = new PointLight("#ffb347", 0, 1600, 1.6);
  private readonly bulb: Mesh<SphereGeometry, MeshStandardMaterial>;
  private readonly beads: InstancedMesh;
  private readonly tube: Mesh<BufferGeometry, MeshPhysicalMaterial>;
  private readonly count: number;
  private readonly sides: number;
  private readonly path: Float32Array;
  private readonly built: Built[] = [];
  private readonly noise: Float32Array;
  private readonly ro: ResizeObserver;
  private raf = 0;
  private last = 0;
  private settled = -1;
  private dirty = true;
  private slow = 0;
  private disposed = false;

  constructor(private readonly o: WireOptions) {
    const phone = matchMedia("(max-width: 760px)").matches;
    this.count = phone ? 1300 : 2100;
    this.sides = phone ? 7 : 10;

    const r = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: "high-performance" });
    this.renderer = r;
    r.setPixelRatio(Math.min(devicePixelRatio, phone ? 1.75 : 2));
    r.toneMapping = AgXToneMapping;
    r.toneMappingExposure = 1.22;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;

    const pmrem = new PMREMGenerator(r);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
    this.scene.environmentIntensity = 0.62;
    pmrem.dispose();

    const plaster = new Mesh(
      new PlaneGeometry(9000, 6000),
      new MeshStandardMaterial({ color: "#c4ccc6", roughness: 0.95, bumpMap: null, envMapIntensity: 0.55 }),
    );
    plaster.position.z = WALL;
    plaster.receiveShadow = true;
    this.scene.add(plaster);
    this.scene.background = new Color("#c4ccc6");

    this.key = new SpotLight("#fff2df", 5.2, 0, 0.62, 0.9, 0);
    this.key.castShadow = true;
    this.key.shadow.mapSize.setScalar(phone ? 1024 : 2048);
    this.key.shadow.radius = 3;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 1.5;
    this.key.shadow.camera.near = 400;
    this.key.shadow.camera.far = 6000;
    this.key.target.position.set(0, CENTRE, 0);
    const fill = new DirectionalLight("#cfe4ef", 0.55);
    fill.position.set(-600, 300, 900);
    this.scene.add(this.key, this.key.target, fill, this.glow);

    const copper = new MeshPhysicalMaterial({
      color: "#ffffff",
      vertexColors: true,
      metalness: 1,
      roughness: 0.27,
      clearcoat: 0.35,
      clearcoatRoughness: 0.35,
    });
    // The sleeve is plastic, the wire is metal; one attribute says which is which.
    copper.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute float bare; varying float vBare;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvBare = bare;");
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying float vBare;")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vBare;")
        .replace(
          "#include <roughnessmap_fragment>",
          "float roughnessFactor = mix(0.55, roughness, vBare);",
        );
    };

    const { count: n, sides } = this;
    this.path = new Float32Array(n * 3);
    const g = new BufferGeometry();
    for (const [name, size] of [
      ["position", 3],
      ["normal", 3],
      ["color", 3],
      ["bare", 1],
    ] as const) {
      g.setAttribute(name, new BufferAttribute(new Float32Array(n * sides * size), size).setUsage(DynamicDrawUsage));
    }
    const index: number[] = [];
    for (let i = 0; i < n - 1; i++) {
      for (let j = 0; j < sides; j++) {
        const a = i * sides + j;
        const b = i * sides + ((j + 1) % sides);
        index.push(a, b, a + sides, b, b + sides, a + sides);
      }
    }
    g.setIndex(index);
    this.tube = new Mesh(g, copper);
    this.tube.castShadow = true;
    this.tube.frustumCulled = false;

    this.beads = new InstancedMesh(
      new SphereGeometry(1, 24, 16),
      new MeshPhysicalMaterial({ color: "#c07a4e", metalness: 1, roughness: 0.24 }),
      MAX_BEADS,
    );
    this.beads.castShadow = true;
    this.beads.frustumCulled = false;
    this.bulb = new Mesh(
      new SphereGeometry(26, 24, 16),
      new MeshStandardMaterial({ color: "#000", emissive: "#ffc163", emissiveIntensity: 0, transparent: true, opacity: 0 }),
    );
    this.scene.add(this.tube, this.beads, this.bulb);

    // Slow, smooth wandering in depth, the same on every visit.
    this.noise = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const t = i / n;
      this.noise[i] =
        Math.sin(t * 41) * 0.5 + Math.sin(t * 97 + 1.7) * 0.32 + Math.sin(t * 13 + 0.6) * 0.38;
    }

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.canvas);
    this.resize();
    addEventListener("pointermove", this.onMove, { passive: true });
    document.addEventListener("visibilitychange", this.wake);
    this.wake();
  }

  /** Turn the wire by hand; it swings back when let go. */
  grab(held: boolean) {
    this.drag.held = held;
    this.wake();
  }
  turn(dx: number, dy: number) {
    this.drag.x = clamp(this.drag.x + dx * 0.0042, -0.95, 0.95);
    this.drag.y = clamp(this.drag.y + dy * 0.002, -0.3, 0.3);
    this.wake();
  }
  invalidate() {
    this.dirty = true;
    this.wake();
  }

  private onMove = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || this.o.reduced) return;
    this.hover.tx = e.clientX / innerWidth - 0.5;
    this.hover.ty = e.clientY / innerHeight - 0.5;
    this.wake();
  };

  private resize() {
    const { clientWidth: w, clientHeight: h } = this.o.canvas;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.build();
    this.invalidate();
  }

  /** Slide every drawing along its own line of sight, for this window's size. */
  private build() {
    const { x, y, width } = this.o.place();
    const { clientWidth: w, clientHeight: h } = this.o.canvas;
    const view = 2 * Math.tan((FOV * Math.PI) / 360);
    // Far enough back for a picture 1000 wide to fill `width` of the window.
    const far = Math.max(1060 / (view * this.camera.aspect * width), 640 / view);
    this.camera.setViewOffset(w, h, (-x * w) / 2, (y * h) / 2, w, h);
    const n = this.count;
    this.built.length = 0;
    this.o.drawings.forEach((id, k) => {
      const drawing = DRAWINGS[id];
      const yaw = this.o.reduced ? 0 : (k % 2 ? 1 : -1) * 0.5;
      const eye = new Vector3(Math.sin(yaw) * far, CENTRE + far * (k % 3 === 1 ? 0.1 : 0.04), Math.cos(yaw) * far);
      const look = new Vector3(0, CENTRE, 0).sub(eye).normalize();
      const right = new Vector3().crossVectors(look, new Vector3(0, 1, 0)).normalize();
      const up = new Vector3().crossVectors(right, look);
      const flat = resample(drawing.pts, n - ENDS * 2);
      const wire = new Float32Array(n * 3);
      const p = new Vector3();
      const slide = (u: number, v: number, z: number) => {
        p.set(0, CENTRE, 0).addScaledVector(right, u).addScaledVector(up, v - CENTRE);
        return p.sub(eye).multiplyScalar((z - eye.z) / p.z).add(eye);
      };
      for (let i = 0; i < n; i++) {
        const inner = clamp(i - ENDS, 0, n - ENDS * 2 - 1);
        let u = flat[inner * 2];
        const v = flat[inner * 2 + 1];
        const out = Math.max(ENDS - i, i - (n - 1 - ENDS), 0) / ENDS;
        if (i < ENDS) u -= out * REACH;
        else if (out > 0 && !drawing.cut) u += out * REACH;
        const calm = smooth(clamp(Math.min(i, n - 1 - i) / (ENDS * 4)));
        slide(u, v, this.noise[i] * DEPTH * drawing.depth * calm).toArray(wire, i * 3);
      }
      // The sleeve is cut just before the wire first leaves the ground.
      let from = 0;
      let to = n - ENDS * 2 - 1;
      while (from < to && Math.abs(flat[from * 2 + 1]) < 1) from++;
      while (to > from && Math.abs(flat[to * 2 + 1]) < 1) to--;
      const bare: [number, number] =
        drawing.sleeve === "all"
          ? [n / 2, n / 2]
          : drawing.sleeve === "none"
            ? [-9, n + 9]
            : [from + ENDS - 14, drawing.cut ? n + 9 : to + ENDS + 14];
      const beads = drawing.beads.map((b) => {
        if (b.pinned) return slide(b.at[0], b.at[1], WALL * 0.2).clone();
        // On the wire: take the depth of the nearest point.
        let best = 0;
        let near = Infinity;
        for (let i = 0; i < n - ENDS * 2; i++) {
          const d = (flat[i * 2] - b.at[0]) ** 2 + (flat[i * 2 + 1] - b.at[1]) ** 2;
          if (d < near) [near, best] = [d, i];
        }
        return new Vector3().fromArray(wire, (best + ENDS) * 3);
      });
      this.built.push({ drawing, eye, wire, beads, bare });
    });
  }

  private wake = () => {
    if (!this.raf && !document.hidden && !this.disposed) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  private frame = (now: number) => {
    this.raf = 0;
    const dt = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60;
    if (this.last) this.pace(now - this.last);
    this.last = now;

    const { hover, drag, o } = this;
    const before = this.at;
    const gap = this.target - this.at;
    // Follow the scroll closely, but never faster than the eye can.
    this.at = o.reduced ? Math.round(this.target) : this.at + gap * (1 - Math.exp(-dt * 6));
    if (Math.abs(gap) < 0.0004) this.at = o.reduced ? Math.round(this.target) : this.target;
    hover.x += (hover.tx - hover.x) * (1 - Math.exp(-dt * 4));
    hover.y += (hover.ty - hover.y) * (1 - Math.exp(-dt * 4));
    if (!drag.held) {
      for (const [p, v] of [["x", "vx"], ["y", "vy"]] as const) {
        drag[v] += (-drag[p] * 60 - drag[v] * 9) * dt;
        drag[p] += drag[v] * dt;
      }
    } else drag.vx = drag.vy = 0;

    this.render(before !== this.at || this.dirty);
    this.dirty = false;

    const moving =
      Math.abs(this.target - this.at) > 0.0004 ||
      Math.abs(hover.tx - hover.x) + Math.abs(hover.ty - hover.y) > 0.001 ||
      Math.abs(drag.x) + Math.abs(drag.y) + Math.abs(drag.vx) > 0.0008;
    if (moving && !document.hidden && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  /** Give up pixels, never frames. */
  private pace(ms: number) {
    this.slow = ms > 24 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 24 && this.renderer.getPixelRatio() > 1) {
      this.renderer.setPixelRatio(Math.max(1, this.renderer.getPixelRatio() - 0.5));
      this.slow = 0;
    }
  }

  private render(reshape: boolean) {
    const { built, camera } = this;
    if (!built.length) return;
    const i = Math.min(Math.floor(this.at), built.length - 1);
    const a = built[i];
    const b = built[Math.min(i + 1, built.length - 1)];
    const u = this.at - i;
    const fly = span(u, 0.12, 0.92);
    const bend = span(u, 0.26, 0.6);

    // The lamp goes ahead: it reaches the next place first, so the wall shows
    // the next picture while the wire still hides it.
    const rest = new Vector3(-900, 1500, 1900);
    const lead = span(u, 0.22, 0.5) * (1 - span(u, 0.74, 0.98));
    this.key.position.copy(rest).lerp(b.eye, lead);

    const eye = a.eye.clone().lerp(b.eye, fly);
    const far = eye.length();
    const yaw = Math.atan2(eye.x, eye.z) + this.hover.x * 0.09 + this.drag.x;
    const pitch = Math.asin((eye.y - CENTRE) / far) - this.hover.y * 0.05 + this.drag.y;
    camera.position.set(
      Math.sin(yaw) * Math.cos(pitch) * far,
      CENTRE + Math.sin(pitch) * far,
      Math.cos(yaw) * Math.cos(pitch) * far,
    );
    camera.lookAt(0, CENTRE, 0);

    if (reshape) this.shape(a, b, bend, u);

    this.renderer.toneMappingExposure = 1.22 * mix(a.drawing.light, b.drawing.light, fly);

    const lamp = this.o.drawings.indexOf("lamp");
    const lit = this.lampOn ? 1 - clamp(Math.abs(this.at - lamp) * 4) : 0;
    const spot = new Vector3().fromArray(built[Math.max(lamp, 0)].wire, 0);
    spot.set(built[Math.max(lamp, 0)].beads[0]?.x ?? 0, 250, 20);
    this.glow.position.copy(spot);
    this.glow.intensity = lit * 260000;
    this.bulb.position.copy(spot);
    this.bulb.material.emissiveIntensity = lit * 6;
    this.bulb.material.opacity = lit;
    this.bulb.visible = lit > 0.01;

    this.renderer.render(this.scene, camera);

    const now = Math.abs(this.at - Math.round(this.at)) < 0.06 ? Math.round(this.at) : -1;
    if (now !== this.settled) {
      this.settled = now;
      if (now >= 0) this.o.onSettle?.(now);
    }
  }

  private shape(a: Built, b: Built, bend: number, u: number) {
    const { count: n, sides, path } = this;
    const loose = Math.sin(bend * Math.PI) * 90;
    for (let i = 0; i < n; i++) {
      const k = i * 3;
      // The bend runs along the wire instead of happening everywhere at once.
      const t = smooth(clamp(bend * 1.5 - (i / n) * 0.5));
      for (let c = 0; c < 3; c++) path[k + c] = mix(a.wire[k + c], b.wire[k + c], t);
      const w = i / n;
      path[k + 1] += Math.sin(w * 23 + 2) * Math.sin(w * Math.PI) * loose;
      path[k + 2] += Math.sin(w * 31) * Math.sin(w * Math.PI) * loose;
    }

    const g = this.tube.geometry;
    const pos = g.attributes.position.array as Float32Array;
    const nor = g.attributes.normal.array as Float32Array;
    const col = g.attributes.color.array as Float32Array;
    const bare = g.attributes.bare.array as Float32Array;
    const from = mix(a.bare[0], b.bare[0], bend);
    const to = mix(a.bare[1], b.bare[1], bend);
    const cut = mix(a.drawing.cut ? 1 : 0, b.drawing.cut ? 1 : 0, bend);
    let nx = 0;
    let ny = 0;
    let nz = 1;
    for (let i = 0; i < n; i++) {
      const p = Math.max(i - 1, 0) * 3;
      const q = Math.min(i + 1, n - 1) * 3;
      let tx = path[q] - path[p];
      let ty = path[q + 1] - path[p + 1];
      let tz = path[q + 2] - path[p + 2];
      const len = Math.hypot(tx, ty, tz) || 1;
      tx /= len;
      ty /= len;
      tz /= len;
      // Carry the last normal along so the tube never twists.
      const d = nx * tx + ny * ty + nz * tz;
      nx -= d * tx;
      ny -= d * ty;
      nz -= d * tz;
      const m = Math.hypot(nx, ny, nz) || 1;
      nx /= m;
      ny /= m;
      nz /= m;
      const bx = ty * nz - tz * ny;
      const by = tz * nx - tx * nz;
      const bz = tx * ny - ty * nx;
      const edge = Math.min(i - from, to - i);
      const metal = clamp(edge / 2 + 0.5);
      let radius = mix(9.6, 6.6, metal);
      if (cut > 0) radius *= mix(1, Math.sqrt(clamp((n - 1 - ENDS - i) / 3)), cut);
      for (let j = 0; j < sides; j++) {
        const w = (j / sides) * Math.PI * 2;
        const cs = Math.cos(w);
        const sn = Math.sin(w);
        const v = i * sides + j;
        const ox = nx * cs + bx * sn;
        const oy = ny * cs + by * sn;
        const oz = nz * cs + bz * sn;
        pos[v * 3] = path[i * 3] + ox * radius;
        pos[v * 3 + 1] = path[i * 3 + 1] + oy * radius;
        pos[v * 3 + 2] = path[i * 3 + 2] + oz * radius;
        nor[v * 3] = ox;
        nor[v * 3 + 1] = oy;
        nor[v * 3 + 2] = oz;
        col[v * 3] = mix(0.035, 0.83, metal);
        col[v * 3 + 1] = mix(0.17, 0.36, metal);
        col[v * 3 + 2] = mix(0.15, 0.17, metal);
        bare[v] = metal;
      }
    }
    for (const k of ["position", "normal", "color", "bare"]) g.attributes[k].needsUpdate = true;

    const m = new Matrix4();
    const near = u < 0.5 ? a : b;
    const show = u < 0.5 ? 1 - span(u, 0.1, 0.3) : span(u, 0.72, 0.95);
    for (let i = 0; i < MAX_BEADS; i++) {
      const at = near.beads[i];
      const size = at ? near.drawing.beads[i].r * show : 0;
      m.makeScale(size, size, size);
      if (at) m.setPosition(at);
      this.beads.setMatrixAt(i, m);
    }
    this.beads.instanceMatrix.needsUpdate = true;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    removeEventListener("pointermove", this.onMove);
    document.removeEventListener("visibilitychange", this.wake);
    this.scene.traverse((o) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        (o.material as MeshStandardMaterial).dispose();
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
