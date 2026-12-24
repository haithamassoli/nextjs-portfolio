import type { Foley } from "../sound";
import { SKETCHES, type Mark, type Pen, type Sketch, type SketchId } from "./sketches";

/* --------------------------------------------------------------------------
   One pen for the whole notebook. Scrolling says how much should be on the
   page by now; the pen goes and writes it. What is written stays written.
   -------------------------------------------------------------------------- */

const COLOR: Record<Pen, string> = { pencil: "#43484b", ink: "#2446a6", red: "#cf332e", marker: "#f6df6d" };
const STEP = 2.4; // sketch units between samples

type Run = { pen: Pen; x: Float32Array; y: Float32Array; w: Float32Array; lift: Uint8Array; time: number } | { pen: Pen; text: Extract<Mark, { t: string }>; time: number };
type Item = {
  el: HTMLElement;
  /** How long it takes to write, in seconds. */
  time: number;
  want: number;
  have: number;
  draw: (from: number, to: number) => { x: number; y: number; pen: Pen; typed?: { x: number; y: number } } | undefined;
  redo?: () => void;
  /** Work that can wait until the item is about to be seen. */
  prep?: () => void;
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const wobble = (i: number, k: number) => Math.sin(i * 0.031 + k * 7.1) * 0.6 + Math.sin(i * 0.083 + k * 3.7) * 0.34 + Math.sin(i * 0.37 + k) * 0.1;

/** A path as a hand would follow it: a little off, thicker where it slows. */
function trace(m: Extract<Mark, { d: string }>, k: number): Run {
  const ns = "http://www.w3.org/2000/svg";
  const [ox, oy, s] = [m.at?.[0] ?? 0, m.at?.[1] ?? 0, m.at?.[2] ?? 1];
  const xs: number[] = [];
  const ys: number[] = [];
  const ws: number[] = [];
  const lift: number[] = [];
  const base = m.w ?? 2.6;
  for (const part of m.d.split(/(?=M)/)) {
    const path = document.createElementNS(ns, "path");
    path.setAttribute("d", part);
    const len = path.getTotalLength();
    const n = Math.max(2, Math.ceil((len * s) / STEP));
    let px = 0;
    let py = 0;
    let turn = 0;
    for (let i = 0; i < n; i++) {
      const p = path.getPointAtLength((len * i) / (n - 1));
      const q = xs.length;
      const x = ox + p.x * s + wobble(q, k) * 1.1;
      const y = oy + p.y * s + wobble(q + 400, k) * 1.1;
      const a = Math.atan2(y - py, x - px);
      const bend = i > 1 ? Math.abs(Math.atan2(Math.sin(a - turn), Math.cos(a - turn))) : 0;
      turn = a;
      px = x;
      py = y;
      const end = Math.min(i, n - 1 - i);
      xs.push(x);
      ys.push(y);
      ws.push(base * (0.72 + 0.3 * Math.min(1, end / 5) + Math.min(0.35, bend * 0.5) + wobble(q * 2, k + 2) * 0.14));
      lift.push(i ? 0 : 1);
    }
  }
  return { pen: m.pen ?? "pencil", x: Float32Array.from(xs), y: Float32Array.from(ys), w: Float32Array.from(ws), lift: Uint8Array.from(lift), time: (xs.length * STEP) / 900 / (m.quick ?? 1) + 0.04 };
}

export type DeskOptions = {
  root: HTMLElement;
  pen: HTMLElement;
  reduced: boolean;
  rtl: boolean;
  hand: string;
  play: (name: Foley) => void;
};

export class Desk {
  private readonly items: Item[] = [];
  private readonly io: ResizeObserver;
  private raf = 0;
  private last = 0;
  private tip = { x: 0, y: 0, tx: 0, ty: 0, up: 1, pen: "pencil" as Pen };
  private quiet = 0;
  private heard = 0;
  private disposed = false;

  constructor(private readonly o: DeskOptions) {
    o.root.querySelectorAll<HTMLElement>("[data-write], [data-sketch]").forEach((el, i) => {
      const id = el.dataset.sketch as SketchId | undefined;
      this.items.push(id ? this.sketch(el as HTMLCanvasElement, SKETCHES[id], i) : this.words(el));
    });
    if (o.reduced) this.items.forEach((it) => this.write(it, 1));
    else {
      // What can be read already is not taken back to be written.
      for (const it of this.items) if (!it.prep && it.el.getBoundingClientRect().top < innerHeight) this.write(it, 1);
      o.root.dataset.writing = "";
      addEventListener("scroll", this.wake, { passive: true });
      document.addEventListener("visibilitychange", this.wake);
      addEventListener("beforeprint", this.finish);
    }
    this.io = new ResizeObserver(() => {
      this.items.forEach((it) => it.redo?.());
      this.wake();
    });
    this.items.forEach((it) => it.redo && this.io.observe(it.el));
    this.wake();
  }

  /** Paper has no scrolling: write all of it. */
  private finish = () => this.items.forEach((it) => this.write(it, 1));
  private write(it: Item, to: number) {
    it.prep?.();
    const tip = it.draw(it.have, to);
    it.have = to;
    return tip;
  }

  private sketch(el: HTMLCanvasElement, s: Sketch, seed: number): Item {
    const c = el.getContext("2d")!;
    const [w, h] = s.size;
    let runs: Run[] = [];
    let total = 1;
    const it: Item = { el, time: 1, want: 0, have: 0, draw: () => undefined };
    it.prep = () => {
      it.prep = undefined;
      runs = s.marks.map((m, i): Run => ("d" in m ? trace(m, seed + i) : { pen: m.pen ?? "pencil", text: m, time: 0.06 + m.t.length * 0.022 }));
      it.time = total = runs.reduce((n, r) => n + r.time, 0);
    };
    let k = 1;
    const fit = () => {
      const d = Math.min(devicePixelRatio, 2);
      const W = Math.round(el.clientWidth * d);
      if (!W || W === el.width) return false;
      el.width = W;
      el.height = Math.round((W * h) / w);
      k = W / w;
      c.setTransform(k, 0, 0, k, 0, 0);
      return true;
    };
    fit();
    it.redo = () => fit() && it.draw(0, it.have);
    it.draw = (from, to) => {
      let t = 0;
      let tip: { x: number; y: number; pen: Pen } | undefined;
      for (const r of runs) {
        const a = clamp((from * total - t) / r.time);
        const b = clamp((to * total - t) / r.time);
        t += r.time;
        if (b <= a && !(from === 0 && b > 0)) continue;
        c.strokeStyle = c.fillStyle = COLOR[r.pen];
        c.lineCap = c.lineJoin = "round";
        if ("text" in r) {
          const m = r.text;
          // The page may read from the right; a formula does not.
          c.direction = "ltr";
          c.textAlign = "left";
          c.font = `${m.mono ? "" : "500 "}${m.size}px ${this.o.hand}`;
          const full = c.measureText(m.t).width;
          c.save();
          c.beginPath();
          c.rect(m.x - 4 + full * a, m.y - m.size * 1.4, full * (b - a) + (b === 1 ? 14 : 0), m.size * 2.2);
          c.clip();
          c.fillText(m.t, m.x, m.y);
          c.restore();
          tip = { x: m.x + full * b, y: m.y - m.size * 0.3 + Math.sin(b * m.t.length * 3) * m.size * 0.26, pen: r.pen };
          continue;
        }
        const n = r.x.length - 1;
        const i0 = Math.max(1, Math.floor(a * n));
        const i1 = Math.ceil(b * n);
        for (let i = i0; i <= i1; i++) {
          if (r.lift[i]) continue;
          if (s.dent && r.pen === "red") {
            // Pressed so hard that the paper took it: light below, shade above.
            c.strokeStyle = "#ffffff90";
            this.line(c, r.x[i - 1], r.y[i - 1] + 2.4, r.x[i], r.y[i] + 2.4, r.w[i]);
            c.strokeStyle = COLOR.red;
          }
          this.line(c, r.x[i - 1], r.y[i - 1], r.x[i], r.y[i], r.w[i]);
        }
        tip = { x: r.x[i1], y: r.y[i1], pen: r.pen };
      }
      if (!tip) return;
      return { x: (tip.x / w) * el.clientWidth, y: (tip.y / h) * el.clientHeight, pen: tip.pen };
    };
    return it;
  }
  private line(c: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number) {
    c.lineWidth = w;
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x1, y1);
    c.stroke();
  }

  private words(el: HTMLElement): Item {
    const list = [...el.querySelectorAll<HTMLElement>(".w")];
    const sizes = list.map((w) => (w.textContent ?? "").length + 1);
    const total = sizes.reduce((a, b) => a + b, 0);
    const pen = (el.dataset.write || "ink") as Pen;
    let cut: HTMLElement | undefined;
    return {
      el,
      time: total * (el.matches("h1, h2") ? 0.034 : el.querySelector(".typed") ? 0.018 : 0.0085) + 0.08,
      want: 0,
      have: 0,
      draw: (_, to) => {
        let n = 0;
        let tip;
        if (cut) cut.style.clipPath = "";
        list.forEach((w, i) => {
          const part = clamp((to * total - n) / sizes[i]);
          n += sizes[i];
          w.classList.toggle("on", part > 0);
          if (part <= 0 || part >= 1) return;
          const typed = w.matches(".typed");
          // The keyboard puts down whole letters.
          const shown = typed ? Math.floor(part * sizes[i]) / sizes[i] : part;
          const hide = `${(1 - shown) * 100}%`;
          // A Latin word is written left to right on an Arabic page too.
          const rtl = /[\u0600-\u06ff]/.test(w.textContent ?? "") || (this.o.rtl && !/[a-z]/i.test(w.textContent ?? ""));
          w.style.clipPath = rtl ? `inset(-30% -10% -30% ${hide})` : `inset(-30% ${hide} -30% -10%)`;
          cut = w;
          const x = w.offsetLeft + w.offsetWidth * (rtl ? 1 - part : part);
          tip = { x, y: w.offsetTop + w.offsetHeight * (0.62 + 0.14 * Math.sin(part * sizes[i] * 2.6)), pen, typed: typed ? { x: this.o.rtl ? el.clientWidth - 250 : 0, y: el.clientHeight + 34 } : undefined };
        });
        return tip;
      },
    };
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
    this.last = now;
    const H = innerHeight;
    const { tip, o } = this;
    let busy = 0;
    let typing = false;
    let prepared = false;
    let writing: Item | undefined;
    let at: { x: number; y: number; pen: Pen } | undefined;

    for (const it of this.items) {
      if (it.have >= 1) continue;
      const b = it.el.getBoundingClientRect();
      // One drawing at a time is worked out, a little before it is needed.
      if (it.prep && !prepared && b.top < H * 2) {
        it.prep();
        prepared = true;
      }
      // Something is due once its top is well inside the window, and all of it
      // is due by the time its end gets there.
      it.want = Math.max(it.want, b.top < H * 0.84 ? clamp((H * 0.9 - b.top) / Math.max(120, b.height * 0.8)) : 0);
      if (b.bottom < 0) it.want = 1;
      if (it.have >= it.want) continue;
      busy++;
      // Passed already: no point in making anyone wait for it.
      const hurry = b.bottom < H * 0.3 ? 8 : 1;
      if (writing && hurry === 1 && busy > 3) continue;
      const to = Math.min(it.want, it.have + (dt * hurry) / it.time);
      const p = this.write(it, to);
      if (p?.typed) {
        if (now - this.heard > 75) {
          o.play("tap");
          this.heard = now;
        }
        // The pen is laid down under the line, and nothing is drawn meanwhile.
        if (writing || !it.el.matches("p")) continue;
        [tip.tx, tip.ty, typing] = [b.left + p.typed.x, b.top + p.typed.y, true];
        break;
      } else if (p && !writing) {
        writing = it;
        at = { x: b.left + p.x, y: b.top + p.y, pen: p.pen };
      }
    }

    if (at) {
      tip.tx = at.x;
      tip.ty = at.y;
      tip.pen = at.pen;
      this.quiet = 0;
      if (now - this.heard > 190) {
        o.play("scratch");
        this.heard = now;
      }
    } else this.quiet += dt;
    if (typing) this.quiet = 0;
    const near = 1 - Math.exp(-dt * (at ? 34 : 6));
    tip.x += (tip.tx - tip.x) * near;
    tip.y += (tip.ty - tip.y) * near;
    tip.up += ((at || typing ? 0 : 1) - tip.up) * (1 - Math.exp(-dt * 9));
    const gone = this.quiet > 0.9;
    o.pen.style.transform = `translate(${tip.x.toFixed(1)}px, ${(tip.y - tip.up * 26).toFixed(1)}px)`;
    o.pen.style.setProperty("--up", tip.up.toFixed(3));
    o.pen.dataset.pen = tip.pen;
    o.pen.dataset.gone = gone ? "1" : "";
    if (typing) o.pen.dataset.lying = "1";
    else if (at || gone) delete o.pen.dataset.lying;
    if ((busy || !gone) && !document.hidden && !this.disposed) this.raf = requestAnimationFrame(this.frame);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.io.disconnect();
    removeEventListener("beforeprint", this.finish);
    removeEventListener("scroll", this.wake);
    document.removeEventListener("visibilitychange", this.wake);
    delete this.o.root.dataset.writing;
  }
}
