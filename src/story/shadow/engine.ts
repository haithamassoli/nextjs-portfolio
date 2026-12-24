import { ACTS, type Act, type Piece } from "./acts";
import { DYE, type Art } from "./art";

/* --------------------------------------------------------------------------
   One lamp, one cloth, and hides between them. For a lamp at L, a hide held at
   d throws a shadow that is the hide itself, scaled about L by z / (z - d). Its
   edge is as soft as the flame is wide. Dye multiplies: red over blue is dark.
   -------------------------------------------------------------------------- */

const QUAD = `#version 300 es
in vec2 a;
uniform vec4 box, view; // view: centre in pixels, pixels per unit
uniform vec2 size, lamp, pad;
uniform vec4 turn;
uniform vec2 move;
uniform float grow;
out vec2 uv;
void main() {
  uv = mix(-pad, 1. + pad, a);
  vec2 q = box.xy + uv * box.zw;
  vec2 p = vec2(turn.x * q.x + turn.z * q.y, turn.y * q.x + turn.w * q.y) + move;
  p = lamp + (p - lamp) * grow;
  vec2 px = view.xy + p * view.z;
  gl_Position = vec4(px / size * 2. - 1., 0, 1);
  gl_Position.y *= -1.;
}`;
const HIDE = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D map;
uniform vec2 soft; // blur radius in uv
uniform float lod, dye;
out vec4 o;
vec4 at(vec2 p) {
  vec2 in2 = step(vec2(0), p) * step(p, vec2(1));
  return textureLod(map, p, lod) * in2.x * in2.y;
}
void main() {
  vec4 c = vec4(0);
  if (lod < .3) c = texture(map, uv);
  else {
    for (int i = 0; i < 20; i++) {
      float r = sqrt((float(i) + .5) / 20.), k = float(i) * 2.39996;
      c += at(uv + soft * r * vec2(cos(k), sin(k)));
    }
    c /= 20.;
  }
  o = vec4(mix(vec3(1), 1. - c.a + c.rgb, dye), 1);
}`;
const FULL = `#version 300 es
in vec2 a;
void main() { gl_Position = vec4(a * 2. - 1., 0, 1); }`;
const CLOTH = `#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 view;
uniform vec2 lamp;
uniform float z, flame, dpr;
out vec4 o;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float n(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + 1.), f.x), f.y);
}
void main() {
  vec2 px = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y);
  vec2 p = (px - view.xy) / view.z;
  float r = length(p - lamp) / (62. * z);
  float light = pow(1. + r * r, -1.5) * flame / mix(z, 1., .55);
  // The cloth hangs, so it has long soft folds and a visible weave.
  float fold = n(vec2(p.x * .07 + n(p * .03) * 2., p.y * .012)) - .5;
  float weave = (sin(px.x / dpr * 2.1) * sin(px.y / dpr * 2.1)) * .5 + (n(px / dpr * vec2(.9, .06)) + n(px / dpr * vec2(.06, .9)) - 1.) * .9;
  light *= 1. + fold * .16 + weave * .05;
  vec3 far = vec3(.34, .15, .055), mid = vec3(.93, .63, .29), near = vec3(1., .93, .74);
  vec3 c = mix(far, mid, smoothstep(.08, .62, light));
  c = mix(c, near, smoothstep(.5, 1.1, light));
  c += vec3(1., .8, .45) * exp(-r * r * 60.) * .3;
  o = vec4(c + (h(px) - .5) / 128., 1);
}`;

type Skin = { tex: WebGLTexture; w: number; ready: boolean };
type Shown = { act: Act; since: number; here: number; leaving: boolean };

export type StageOptions = {
  canvas: HTMLCanvasElement;
  reduced: boolean;
  name: string;
  font: string;
  /** The part of the window the figures may use, in CSS pixels. */
  room: () => { x: number; y: number; w: number; h: number };
  play: (name: "wood" | "cloth" | "tap") => void;
};

export class Stage {
  private readonly gl: WebGL2RenderingContext;
  private readonly hide: WebGLProgram;
  private readonly cloth: WebGLProgram;
  private readonly at = new Map<string, WebGLUniformLocation | null>();
  private readonly skins = new Map<Art | "name", Skin>();
  private readonly ro: ResizeObserver;
  private shown: Shown[] = [];
  private view = { x: 0, y: 0, s: 1 };
  private aim = { x: 0, y: 0, s: 0 };
  /** Where the lamp is and where the hand wants it, in stage units. */
  readonly lamp = { x: 0, y: -12, z: 1, tx: 0, ty: -12, tz: 1 };
  private touched = -99;
  private shaken = -99;
  private raf = 0;
  private last = 0;
  private now = 0;
  private disposed = false;

  constructor(private readonly o: StageOptions) {
    const gl = o.canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "high-performance" });
    if (!gl) throw new Error("no WebGL2");
    this.gl = gl;
    this.hide = this.program(QUAD, HIDE);
    this.cloth = this.program(FULL, CLOTH);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(o.canvas);
    this.resize();
    document.addEventListener("visibilitychange", this.wake);
  }

  async show(i: number) {
    const act = ACTS[i];
    if (this.shown.some((s) => s.act === act && !s.leaving)) return;
    // Hides for this act and the next one; the rest are put away.
    const keep = new Set<Art | "name">();
    for (const a of [act, ACTS[i + 1], ACTS[i - 1]]) a?.pieces.forEach((p) => keep.add(p.art ?? "name"));
    const wait = act.pieces.map((p) => this.skin(p.art ?? "name"));
    this.shown.forEach((s) => (s.leaving = true));
    this.o.play("cloth");
    await Promise.all(wait);
    if (this.disposed || this.shown.some((s) => s.act === act && !s.leaving)) return;
    // Someone may have asked for another act while this one was being cut.
    if (this.wanted !== i) return;
    const back = this.shown.find((s) => s.act === act);
    if (back) back.leaving = false;
    else this.shown.push({ act, since: this.now + 0.25, here: this.o.reduced ? 1 : 0, leaving: false });
    if (this.o.reduced) this.shown = this.shown.filter((s) => !s.leaving);
    this.wake();
    for (const a of [ACTS[i + 1], ACTS[i - 1]]) for (const p of a?.pieces ?? []) void this.skin(p.art ?? "name");
    for (const [art, skin] of this.skins) {
      if (keep.has(art) || !skin.ready) continue;
      this.gl.deleteTexture(skin.tex);
      this.skins.delete(art);
    }
  }
  private wanted = -1;
  go(i: number) {
    this.wanted = i;
    void this.show(i);
    this.wake();
  }

  /** Make room again whenever this changes size. */
  watch(el: Element) {
    this.ro.observe(el);
  }

  /** Put the lamp behind a point of the window, in CSS pixels. */
  carry(x: number, y: number) {
    this.lamp.tx = (x - this.view.x) / this.view.s;
    this.lamp.ty = (y - this.view.y) / this.view.s;
    this.touched = this.now;
    this.wake();
  }
  nudge(dx: number, dy: number) {
    this.lamp.tx = Math.min(80, Math.max(-80, this.lamp.tx + dx));
    this.lamp.ty = Math.min(44, Math.max(-48, this.lamp.ty + dy));
    this.touched = this.now + 6;
    this.wake();
  }
  set distance(z: number) {
    this.lamp.tz = Math.min(1.6, Math.max(0.62, z));
    this.wake();
  }
  get distance() {
    return this.lamp.tz;
  }
  shake() {
    this.shaken = this.now;
    this.o.play("wood");
    this.wake();
  }

  private program(vs: string, fs: string) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    }
    gl.bindAttribLocation(p, 0, "a");
    gl.linkProgram(p);
    return p;
  }
  private u(p: WebGLProgram, name: string) {
    const key = (p === this.hide ? "h." : "c.") + name;
    if (!this.at.has(key)) this.at.set(key, this.gl.getUniformLocation(p, name));
    return this.at.get(key)!;
  }

  private async skin(art: Art | "name") {
    if (this.skins.has(art)) return this.making.get(art);
    const { gl } = this;
    const [, , w, h] = art === "name" ? NAME_BOX : art.box;
    const px = Math.min(this.aim.s * this.dpr * 1.08, 15, 2048 / w);
    const skin: Skin = { tex: gl.createTexture()!, w: Math.ceil(w * px), ready: false };
    this.skins.set(art, skin);
    const job = (async () => {
      const c = document.createElement("canvas");
      c.width = skin.w;
      c.height = Math.ceil(h * px);
      const x = c.getContext("2d")!;
      if (art === "name") await this.letters(x, c.width, c.height);
      else {
        const url = URL.createObjectURL(
          new Blob([`<svg xmlns="http://www.w3.org/2000/svg" width="${c.width}" height="${c.height}" viewBox="${art.box.join(" ")}">${art.svg}</svg>`], { type: "image/svg+xml" }),
        );
        const img = new Image();
        img.src = url;
        await img.decode().finally(() => URL.revokeObjectURL(url));
        x.drawImage(img, 0, 0);
      }
      if (this.disposed) return;
      gl.bindTexture(gl.TEXTURE_2D, skin.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      skin.ready = true;
    })();
    this.making.set(art, job);
    return job;
  }
  private readonly making = new Map<Art | "name", Promise<void>>();

  /** The name, cut from one hide and hung from the top. */
  private async letters(x: CanvasRenderingContext2D, w: number, h: number) {
    const { name, font } = this.o;
    await document.fonts.load(`100px ${font}`, name);
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.font = `100px ${font}`;
    const size = Math.min((w * 0.94 * 100) / x.measureText(name).width, h * 0.74);
    x.font = `${size}px ${font}`;
    x.lineJoin = "round";
    x.lineWidth = size * 0.085;
    x.strokeStyle = DYE.dark;
    x.strokeText(name, w / 2, h * 0.53);
    x.fillStyle = DYE.red;
    x.fillText(name, w / 2, h * 0.53);
    // Two bands of holes, only where there is hide.
    x.globalCompositeOperation = "source-atop";
    x.fillStyle = "#fffaf0";
    for (const [k, y] of [0.47, 0.6].entries()) {
      for (let i = 0; i < 90; i++) {
        x.beginPath();
        x.arc(((i + k / 2) / 90) * w, h * y, size * 0.021, 0, 7);
        x.fill();
      }
    }
  }

  private get dpr() {
    return Math.min(devicePixelRatio, 2) * this.sharp;
  }
  private sharp = 1;
  private resize() {
    const { canvas } = this.o;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (!w || !h) return;
    const [W, H] = [Math.round(w * this.dpr), Math.round(h * this.dpr)];
    if (canvas.width !== W || canvas.height !== H) Object.assign(canvas, { width: W, height: H });
    const r = this.o.room();
    const s = Math.min(r.w / 134, r.h / 90);
    const first = !this.aim.s || this.o.reduced;
    this.aim = { x: r.x + r.w / 2, y: r.y + r.h / 2 + 5 * s, s };
    if (first) this.view = { ...this.aim };
    this.wake();
  }

  private wake = () => {
    if (!this.raf && !document.hidden && !this.disposed) {
      this.last = 0;
      this.raf = requestAnimationFrame(this.frame);
    }
  };

  private slow = 0;
  private frame = (ms: number) => {
    this.raf = 0;
    const gap = this.last ? ms - this.last : 16;
    const dt = Math.min(gap / 1000, 0.05);
    this.last = ms;
    this.now += dt;
    // The blur is the only heavy part; fewer pixels are enough for soft edges.
    this.slow = gap > 40 && gap < 200 ? this.slow + 1 : Math.max(0, this.slow - 0.5);
    if (this.slow > 20 && this.sharp > 0.5) {
      this.sharp -= 0.25;
      this.slow = 0;
      this.resize();
    }
    const { lamp, o, now } = this;
    if (!o.reduced && now - this.touched > 5) {
      // Nobody holds it: the lamp swings a little on its own.
      lamp.tx = Math.sin(now * 0.33) * 26;
      lamp.ty = -14 + Math.sin(now * 0.47) * 9;
    }
    const k = o.reduced ? 1 : 1 - Math.exp(-dt * 7);
    lamp.x += (lamp.tx - lamp.x) * k;
    lamp.y += (lamp.ty - lamp.y) * k;
    lamp.z += (lamp.tz - lamp.z) * k;
    for (const a of ["x", "y", "s"] as const) this.view[a] += (this.aim[a] - this.view[a]) * (o.reduced ? 1 : 1 - Math.exp(-dt * 5));
    for (const s of this.shown) s.here = Math.min(1, Math.max(0, s.here + (s.leaving ? -dt / 0.7 : now > s.since ? dt / 1.1 : 0)));
    this.shown = this.shown.filter((s) => !s.leaving || s.here > 0);
    this.draw();
    if (!o.reduced && !document.hidden && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  private draw() {
    const { gl, view, lamp, now, o } = this;
    const { width: w, height: h } = o.canvas;
    const { dpr } = this;
    const flame = o.reduced ? 1 : 1 + (Math.sin(now * 11) * 0.4 + Math.sin(now * 17.3 + 1) * 0.35 + Math.sin(now * 3.1)) * 0.012;
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(this.cloth);
    const c = (n: string) => this.u(this.cloth, n);
    gl.uniform2f(c("size"), w, h);
    gl.uniform4f(c("view"), view.x * dpr, view.y * dpr, view.s * dpr, 0);
    gl.uniform2f(c("lamp"), lamp.x, lamp.y);
    gl.uniform1f(c("z"), lamp.z);
    gl.uniform1f(c("flame"), flame);
    gl.uniform1f(c("dpr"), dpr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    gl.useProgram(this.hide);
    const q = (n: string) => this.u(this.hide, n);
    gl.uniform2f(q("size"), w, h);
    gl.uniform4f(q("view"), view.x * dpr, view.y * dpr, view.s * dpr, 0);
    gl.uniform2f(q("lamp"), lamp.x, lamp.y);
    const age = now - this.shaken;
    const j = age < 4 && !o.reduced ? Math.sin(age * 11) * Math.exp(-age * 2.4) : 0;
    for (const s of this.shown) {
      const t = o.reduced ? 5 : Math.max(0, now - s.since);
      s.act.pieces.forEach((p, i) => this.piece(p, t, j, Math.min(1, Math.max(0, s.here * 1.5 - (i / s.act.pieces.length) * 0.5))));
    }
  }

  private piece(p: Piece, t: number, j: number, here: number) {
    const { gl, view, lamp } = this;
    const skin = this.skins.get(p.art ?? "name");
    const e = here * here * (3 - 2 * here);
    const dye = (p.o?.(t) ?? 1) * Math.min(1, e * 1.4);
    if (!skin?.ready || dye <= 0.004) return;
    const [bx, by, bw, bh] = p.art?.box ?? NAME_BOX;
    const base = typeof p.d === "number" ? p.d : p.d(t);
    // Figures come from near the lamp: huge and soft first, then sharp on the cloth.
    const d = Math.min(base + (1 - e) * 0.5, lamp.z - 0.12);
    const grow = lamp.z / (lamp.z - d);
    const m = p.m(t, j);
    const size = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    const blur = (2.7 * d) / lamp.z / size; // in the hide's own units
    const q = (n: string) => this.u(this.hide, n);
    const texel = skin.w / bw;
    const pixels = (view.s * this.dpr * grow * size) / texel; // screen pixels per texel
    const wide = blur * texel;
    gl.uniform4f(q("box"), bx, by, bw, bh);
    gl.uniform4f(q("turn"), m[0], m[1], m[2], m[3]);
    gl.uniform2f(q("move"), m[4], m[5]);
    gl.uniform1f(q("grow"), grow);
    gl.uniform2f(q("soft"), blur / bw, blur / bh);
    gl.uniform2f(q("pad"), blur / bw, blur / bh);
    gl.uniform1f(q("lod"), wide * pixels < 1.2 ? 0 : Math.max(0.31, Math.log2(wide * 0.55)));
    gl.uniform1f(q("dye"), dye);
    gl.bindTexture(gl.TEXTURE_2D, skin.tex);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.ro.disconnect();
    document.removeEventListener("visibilitychange", this.wake);
    for (const s of this.skins.values()) this.gl.deleteTexture(s.tex);
    this.gl.deleteProgram(this.hide);
    this.gl.deleteProgram(this.cloth);
  }
}

const NAME_BOX: Art["box"] = [-60, -13, 120, 26];
