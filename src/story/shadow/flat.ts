import type { Act } from "./acts";

/** One act as a still picture, for browsers without WebGL. */
export function flat(act: Act, t = 5) {
  const parts = act.pieces.map((p) => {
    if (!p.art) return "";
    const [x, y, w, h] = p.art.box;
    const d = typeof p.d === "number" ? p.d : p.d(t);
    const k = 1 / (1 - d);
    const m = p.m(t, 0).map((v) => (v * k).toFixed(3));
    return `<g transform="matrix(${m.join(" ")})" opacity="${(p.o?.(t) ?? 1) * (1 - d * 0.6)}" style="mix-blend-mode:multiply"><svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="${p.art.box.join(" ")}">${p.art.svg}</svg></g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-72 -52 144 96" preserveAspectRatio="xMidYMid slice"><defs><radialGradient id="l"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#f3bd66"/><stop offset="1" stop-color="#a85f22"/></radialGradient></defs><rect x="-150" y="-80" width="300" height="170" fill="#a85f22"/><circle cy="-10" r="96" fill="url(#l)"/>${parts.join("")}</svg>`;
}
