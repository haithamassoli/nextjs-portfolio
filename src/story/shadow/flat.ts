import type { Act } from "./acts";

/** One act as a still picture, for browsers without WebGL. */
export function flat(act: Act, t = 5) {
  let whole = false;
  const parts = act.pieces.map((p) => {
    if (!p.art) return "";
    const [x, y, w, h] = p.art.box;
    const d = typeof p.d === "number" ? p.d : p.d(t);
    const k = 1 / (1 - d);
    const m = p.m(t, 0).map((v) => (v * k).toFixed(3));
    const copies = p.repeat ? [-2, -1, 0, 1, 2] : [0];
    const art = copies.map((i) => `<svg x="${x + i * w}" y="${y}" width="${w}" height="${h}" viewBox="${p.art!.box.join(" ")}">${p.art!.svg}</svg>`).join("");
    // The man is dyed as one: his limbs cover each other.
    const open = !!p.body === whole ? "" : (whole = !whole) ? '<g style="mix-blend-mode:multiply">' : "</g>";
    return `${open}<g transform="matrix(${m.join(" ")})" opacity="${(p.o?.(t) ?? 1) * (1 - d * 0.6)}"${whole ? "" : ' style="mix-blend-mode:multiply"'}>${art}</g>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-68 -48 136 92" preserveAspectRatio="xMidYMid meet"><defs><radialGradient id="l"><stop offset="0" stop-color="#fff0c4"/><stop offset=".55" stop-color="#f3bd66"/><stop offset="1" stop-color="#a85f22"/></radialGradient></defs><rect x="-600" y="-600" width="1200" height="1200" fill="#a85f22"/><circle cy="-10" r="96" fill="url(#l)"/>${parts.join("")}${whole ? "</g>" : ""}</svg>`;
}
