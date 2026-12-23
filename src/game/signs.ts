import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Mesh,
  MeshLambertMaterial,
  SRGBColorSpace,
} from "three";

import type { I18n } from "@/content";

const COLS = 3;
const ROWS = 32;

export type SignStyle = {
  bg: string;
  ink?: string;
  /** Printed in a small enamel plate at the end of the sign. */
  no?: number;
};

const EASTERN = "٠١٢٣٤٥٦٧٨٩";
export const easternDigits = (n: number | string) =>
  String(n).replace(/\d/g, (d) => EASTERN[Number(d)]);

/** Every painted sign in the city, on one texture and one mesh. */
export class Signs {
  private canvas = document.createElement("canvas");
  private ctx: CanvasRenderingContext2D;
  private count = 0;
  private pos: number[] = [];
  private uv: number[] = [];
  private cw: number;
  private ch: number;

  constructor(
    width: number,
    private font: string,
  ) {
    this.canvas.width = width;
    this.canvas.height = width * 2;
    this.cw = width / COLS;
    this.ch = (width * 2) / ROWS;
    this.ctx = this.canvas.getContext("2d")!;
  }

  /** A sign facing south, centred on x, with its underside at y. */
  add(x: number, y: number, z: number, w: number, text: I18n, style: SignStyle) {
    const i = this.count++;
    if (i >= COLS * ROWS) throw new Error("sign atlas is full");
    const cx = (i % COLS) * this.cw;
    const cy = Math.floor(i / COLS) * this.ch;
    this.paint(cx, cy, text, style);

    const h = (w * this.ch) / this.cw;
    const u0 = i % COLS / COLS;
    const u1 = u0 + 1 / COLS;
    const v1 = 1 - Math.floor(i / COLS) / ROWS;
    const v0 = v1 - 1 / ROWS;
    const x0 = x - w / 2;
    const x1 = x + w / 2;
    this.pos.push(x0, y, z, x1, y, z, x1, y + h, z, x0, y, z, x1, y + h, z, x0, y + h, z);
    this.uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }

  private paint(cx: number, cy: number, text: I18n, { bg, ink = "#fdf6e3", no }: SignStyle) {
    const { ctx, cw, ch } = this;
    const pad = ch * 0.09;
    ctx.save();
    ctx.beginPath();
    ctx.rect(cx, cy, cw, ch);
    ctx.clip();
    ctx.fillStyle = "#f1ead8";
    ctx.fillRect(cx, cy, cw, ch);
    ctx.fillStyle = bg;
    ctx.fillRect(cx + pad * 0.6, cy + pad * 0.6, cw - pad * 1.2, ch - pad * 1.2);

    let left = cx + pad * 2.4;
    const right = cx + cw - pad * 2.4;
    if (no !== undefined) {
      const s = ch - pad * 4;
      ctx.fillStyle = "#f1ead8";
      ctx.fillRect(left, cy + pad * 2, s, s);
      ctx.fillStyle = "#123f6d";
      ctx.fillRect(left + 3, cy + pad * 2 + 3, s - 6, s - 6);
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `${s * 0.6}px ${this.font}`;
      ctx.fillText(easternDigits(no), left + s / 2, cy + ch / 2 + s * 0.05);
      left += s + pad * 2;
    }

    ctx.fillStyle = ink;
    ctx.textBaseline = "middle";
    const mid = cy + ch * 0.53;
    const room = right - left;
    const same = text.en === text.ar;
    const size = (t: string, start: number, max: number) => {
      let px = start;
      do ctx.font = `${px}px ${this.font}`;
      while (ctx.measureText(t).width > max && (px -= 2) > 12);
    };
    if (same) {
      ctx.textAlign = "center";
      size(text.en, ch * 0.62, room);
      ctx.fillText(text.en, left + room / 2, mid);
    } else {
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      size(text.ar, ch * 0.62, room * 0.5);
      ctx.fillText(text.ar, right, mid);
      const used = ctx.measureText(text.ar).width;
      ctx.direction = "ltr";
      ctx.textAlign = "left";
      size(text.en, ch * 0.46, room - used - pad * 2);
      ctx.fillText(text.en, left, mid);
    }
    ctx.restore();
  }

  build(anisotropy: number) {
    const map = new CanvasTexture(this.canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = anisotropy;
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.uv), 2));
    g.computeVertexNormals();
    const mesh = new Mesh(
      g,
      new MeshLambertMaterial({ map, emissiveMap: map, emissive: 0xffffff, emissiveIntensity: 0.22 }),
    );
    mesh.receiveShadow = true;
    return mesh;
  }
}
