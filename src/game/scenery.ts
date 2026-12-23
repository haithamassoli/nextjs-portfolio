import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DataTexture,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  LinearFilter,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PlaneGeometry,
  RGBAFormat,
  RepeatWrapping,
  SRGBColorSpace,
  ShaderMaterial,
  SphereGeometry,
  type Material,
} from "three";

import { hillById } from "./hills";
import { Builder, U, cityMaterial, houseMaterial, place } from "./kit";
import { HOUSE_TONES } from "./landmarks";
import type { Shop } from "./types";
import {
  FRONT,
  HILL_POS,
  WALL_LINES,
  clamp,
  paveSd,
  roadSd,
  terrain,
  type City,
  type House,
  type Prop,
} from "./world";

// ---------------------------------------------------------------- terrain

const AREA = { x0: -160, z0: -100, w: 320, d: 210 };

/** Road and paving edges as distances, so they stay sharp at any zoom. */
function streetTexture() {
  const w = AREA.w * 2;
  const h = AREA.d * 2;
  const data = new Uint8Array(w * h * 4);
  for (let k = 0; k < h; k++)
    for (let i = 0; i < w; i++) {
      const x = AREA.x0 + (i + 0.5) / 2;
      const z = AREA.z0 + (k + 0.5) / 2;
      const at = (k * w + i) * 4;
      data[at] = clamp(roadSd(x, z) * 32 + 128, 0, 255);
      data[at + 1] = clamp(paveSd(x, z) * 32 + 128, 0, 255);
      data[at + 3] = 255;
    }
  const texture = new DataTexture(data, w, h, RGBAFormat);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

export function buildTerrain() {
  // A grid whose lines fall exactly on every wall and terrace edge.
  const lines = (from: number, to: number, near0: number, near1: number, extra: number[]) => {
    const set = new Set<number>(extra);
    for (let v = from; v <= to; v += v >= near0 && v < near1 ? 2 : 9) set.add(v);
    return [...set].sort((a, b) => a - b).filter((v, i, all) => i === 0 || v - all[i - 1] > 0.05);
  };
  const xs = lines(-300, 300, -146, 146, HILL_POS.flatMap((h) =>
    [2.5, 2.8, 23.5, 25, 26.5, 28, 29.5].flatMap((o) => [h.x - o, h.x + o])));
  const zs = lines(-240, 220, -92, 92, HILL_POS.flatMap((h) => WALL_LINES.map((o) => h.z + o)));

  const pos = new Float32Array(xs.length * zs.length * 3);
  zs.forEach((z, k) =>
    xs.forEach((x, i) => pos.set([x, terrain(x, z), z], (k * xs.length + i) * 3)),
  );
  const index: number[] = [];
  for (let k = 0; k < zs.length - 1; k++)
    for (let i = 0; i < xs.length - 1; i++) {
      const a = k * xs.length + i;
      const b = a + 1;
      const c = a + xs.length;
      index.push(a, c, b, b, c, c + 1);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setIndex(index);
  g.computeVertexNormals();

  const streets = { value: streetTexture() };
  const material = cityMaterial({ flatShading: true }, "terrain", {
    vertexPars: "varying vec3 vW;",
    vertex: "vW = position;",
    fragmentPars: /* glsl */ `
varying vec3 vW;
uniform sampler2D uStreets;
float noise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + 1.0), f.x), f.y);
}`,
    fragment: /* glsl */ `
vec3 wn = normalize(cross(dFdx(vW), dFdy(vW)));
float px = fwidth(vW.x) + fwidth(vW.z) + fwidth(vW.y);
float close = 1.0 - smoothstep(0.05, 0.3, px);
float n1 = noise2(vW.xz * 0.35) * 0.6 + noise2(vW.xz * 1.7) * 0.4;
vec3 earth = mix(vec3(0.47, 0.35, 0.2), vec3(0.6, 0.47, 0.29), n1);
earth = mix(earth, vec3(0.24, 0.29, 0.11), smoothstep(0.52, 0.78, noise2(vW.xz * 0.16 + 7.0)) * 0.7);
earth *= 0.92 + 0.16 * noise2(vW.xz * 6.0);
if (abs(wn.y) < 0.62) {
  // Retaining walls: coursed limestone.
  float along = abs(wn.x) > abs(wn.z) ? vW.z : vW.x;
  float course = floor(vW.y / 0.5);
  float shift = along / 1.1 + 0.5 * mod(course, 2.0);
  earth = vec3(0.66, 0.54, 0.37) * (0.88 + 0.24 * hash21(vec2(floor(shift), course)));
  earth *= 1.0 - 0.3 * close * max(smoothstep(0.42, 0.5, abs(fract(vW.y / 0.5) - 0.5)), smoothstep(0.46, 0.5, abs(fract(shift) - 0.5)));
}
vec2 suv = (vW.xz - vec2(${AREA.x0.toFixed(1)}, ${AREA.z0.toFixed(1)})) / vec2(${AREA.w.toFixed(1)}, ${AREA.d.toFixed(1)});
if (suv.x > 0.0 && suv.x < 1.0 && suv.y > 0.0 && suv.y < 1.0) {
  vec2 sd = (texture2D(uStreets, suv).rg * 255.0 - 128.0) / 32.0;
  float aa = px * 0.5 + 0.01;
  // Paving: two sizes of slab, laid in a running bond.
  float slab = floor(vW.z / 0.9);
  float run = vW.x / 1.3 + 0.5 * mod(slab, 2.0);
  vec3 stone = vec3(0.72, 0.61, 0.44) * (0.92 + 0.15 * hash21(vec2(floor(run), slab)));
  stone *= 1.0 - 0.2 * close * max(smoothstep(0.45, 0.5, abs(fract(vW.z / 0.9) - 0.5)), smoothstep(0.465, 0.5, abs(fract(run) - 0.5)));
  float pave = 1.0 - smoothstep(-aa, aa, sd.y);
  stone = mix(stone, vec3(0.8, 0.7, 0.53), smoothstep(-0.34 - aa, -0.34 + aa, sd.y));
  if (abs(wn.y) > 0.62) earth = mix(earth, stone, pave);
  // Asphalt, with Amman's yellow and black kerbs.
  vec3 tar = vec3(0.105, 0.105, 0.125) * (0.88 + 0.24 * noise2(vW.xz * 3.0));
  float mainRow = min(abs(vW.z + 8.0), abs(vW.z - 85.9));
  float cross_ = min(min(abs(abs(vW.x) - 34.0), abs(abs(vW.x) - 102.1)), 9.0);
  float dashX = step(0.5, fract(vW.x / 3.2)) * (1.0 - smoothstep(0.07, 0.07 + aa, mainRow)) * step(4.6, cross_);
  float dashZ = step(0.5, fract(vW.z / 3.2)) * (1.0 - smoothstep(0.07, 0.07 + aa, cross_)) * step(4.6, mainRow);
  tar = mix(tar, vec3(0.75, 0.72, 0.62), max(dashX, dashZ) * 0.85);
  // Crossings where a hill's path meets the street.
  float zebra = step(0.5, fract(vW.z / 1.1));
  float lane = min(abs(vW.x), min(abs(abs(vW.x) - 40.0), min(abs(abs(vW.x) - 68.0), abs(abs(vW.x) - 106.0))));
  if (vW.z < 0.0 && lane < 1.9) tar = mix(tar, vec3(0.8, 0.77, 0.68), zebra * 0.8);
  float road = 1.0 - smoothstep(-aa, aa, sd.x);
  float kerb = 1.0 - smoothstep(-aa, aa, abs(sd.x - 0.14) - 0.14);
  vec3 kerbTone = mix(vec3(0.06), vec3(0.82, 0.56, 0.06), step(0.5, fract((vW.x + vW.z) / 1.7)));
  earth = mix(earth, tar, road);
  earth = mix(earth, kerbTone, kerb * (1.0 - road) * (lane < 1.9 && vW.z < 0.0 ? 0.0 : 1.0));
}
diffuseColor.rgb = earth;`,
  });
  const compile = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    compile.call(material, shader, renderer);
    shader.uniforms.uStreets = streets;
  };
  const mesh = new Mesh(g, material);
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
}

// ----------------------------------------------------------------- houses

export function buildHouses(houses: House[], shadows: boolean) {
  const material = houseMaterial();
  const mesh = new InstancedMesh(new BoxGeometry(1, 1, 1).translate(0, 0.5, 0), material, houses.length);
  const info = new Float32Array(houses.length * 4);
  const tone = new Color();
  houses.forEach((h, i) => {
    place(mesh, i, h.x, h.base, h.z, h.w, h.top - h.base, h.d);
    info.set([h.seed, 0, h.zone, h.shop === undefined ? 0 : 1], i * 4);
    tone.set(HOUSE_TONES[Math.floor(h.tone * HOUSE_TONES.length)]).multiplyScalar(0.92 + h.seed * 0.12);
    mesh.setColorAt(i, tone);
  });
  const attribute = new InstancedBufferAttribute(info, 4);
  mesh.geometry.setAttribute("aInfo", attribute);
  mesh.castShadow = shadows;
  mesh.receiveShadow = shadows;
  mesh.frustumCulled = false;
  return {
    mesh,
    light(i: number, level: number) {
      attribute.setY(i, level);
      attribute.needsUpdate = true;
    },
  };
}

// ------------------------------------------------------------------ props

const instanced = (b: Builder, material: Material, props: Prop[], shadow = true) => {
  const mesh = new InstancedMesh(b.build(), material, props.length);
  props.forEach((p, i) => place(mesh, i, p.x, p.y, p.z, p.s, p.s, p.s, p.r));
  mesh.castShadow = shadow;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return mesh;
};

export function buildProps(city: City, material: Material) {
  const cypress = new Builder()
    .cyl(0, 0, 0, 0.13, 0.1, 0.7, "#5b4433", { seg: 5 })
    .cone(0, 0.45, 0, 0.72, 2.4, "#2e4a34", 7)
    .cone(0, 1.7, 0, 0.55, 2.3, "#365a3d", 7)
    .cone(0, 2.9, 0, 0.34, 1.7, "#3e6645", 6);
  const olive = new Builder()
    .cyl(0.05, 0, 0, 0.2, 0.12, 1, "#6a5644", { seg: 6, rz: 0.12 })
    .ball(0, 1.5, 0, 0.85, "#7c8f63", { sy: 0.75, seg: 7 })
    .ball(0.55, 1.25, 0.25, 0.55, "#6b8056", { sy: 0.75, seg: 6 })
    .ball(-0.5, 1.3, -0.15, 0.6, "#8a9c70", { sy: 0.75, seg: 6 });
  const tank = new Builder()
    .cyl(0, 0.22, 0, 0.42, 0.42, 0.85, "#e9ebe8", { seg: 9 })
    .cyl(0, 1.07, 0, 0.36, 0.14, 0.13, "#d4d8d6", { seg: 9 })
    .box(0.28, 0, 0.28, 0.07, 0.24, 0.07, "#555a60")
    .box(-0.28, 0, 0.28, 0.07, 0.24, 0.07, "#555a60")
    .box(0.28, 0, -0.28, 0.07, 0.24, 0.07, "#555a60")
    .box(-0.28, 0, -0.28, 0.07, 0.24, 0.07, "#555a60");
  const dish = new Builder()
    .cyl(0, 0, 0, 0.05, 0.05, 0.55, "#70757c", { seg: 5 })
    .cyl(0, 0.42, 0.06, 0.5, 0.12, 0.2, "#c9cdd0", { seg: 12, rx: 0.9 })
    .cyl(0, 0.66, 0.42, 0.025, 0.025, 0.36, "#70757c", { seg: 4, rx: 0.9 });
  const lamp = new Builder()
    .cyl(0, 0, 0, 0.13, 0.09, 0.3, "#2f3640", { seg: 7 })
    .cyl(0, 0.3, 0, 0.055, 0.045, 3, "#2f3640", { seg: 6 })
    .cyl(0, 3.3, 0, 0.1, 0.2, 0.32, "#ffe2b0", { seg: 6, glow: 0.25 })
    .cone(0, 3.62, 0, 0.27, 0.22, "#2f3640", 6);
  return [
    instanced(cypress, material, city.cypress),
    instanced(olive, material, city.olive),
    instanced(tank, material, city.tanks.filter((t) => t.kind === 0)),
    instanced(dish, material, city.tanks.filter((t) => t.kind === 1).map((t) => ({ ...t, r: 2.6 + t.r * 0.15 }))),
    instanced(lamp, material, city.lamps),
  ];
}

// ------------------------------------------------------------- shop fronts

/** Local layout of a shop front, metres from its centre. */
export const POSTER = { x: -0.58, y: 0.42, w: 3.62, h: 2.26 };
const DOOR = 2.08;

/** The parts of a shop that don't move: frame, door, awning, step. */
export function buildFronts(b: Builder, city: City, shops: Shop[]) {
  for (const house of city.houses) {
    if (house.shop === undefined) continue;
    const { color } = hillById[shops[house.shop].hill];
    const z = house.z + house.d / 2;
    const row = FRONT.indexOf(Number((z - HILL_POS[house.zone].z).toFixed(2)) as 11.3 | 0.4);
    const y = HILL_POS[house.zone].h[row];
    const x = house.x;
    const px = x + POSTER.x;
    b.box(px, y, z + 0.06, POSTER.w + 0.36, POSTER.y, 0.2, "#c9b48b");
    b.box(px, y + POSTER.y + POSTER.h, z + 0.08, POSTER.w + 0.36, 0.22, 0.26, "#3a3f49");
    for (const s of [-1, 1])
      b.box(px + s * (POSTER.w / 2 + 0.09), y + POSTER.y, z + 0.06, 0.18, POSTER.h, 0.2, "#e9dcc0");
    b.box(x + DOOR, y, z + 0.03, 1.12, 2.36, 0.08, "#efe3c8");
    b.box(x + DOOR, y, z + 0.08, 0.84, 1.8, 0.08, color);
    b.cyl(x + DOOR, y + 1.76, z + 0.12, 0.42, 0.42, 0.08, "#ffcf8a", { seg: 16, rx: Math.PI / 2, glow: 0.16 });
    b.box(x + DOOR + 0.26, y + 0.86, z + 0.14, 0.06, 0.14, 0.05, "#e8c06a");
    b.box(x + DOOR, y, z + 0.3, 1.3, 0.12, 0.6, "#d8c7a2");
    // Awning, striped in the hill's colour.
    for (let i = 0; i < 9; i++)
      b.box(px - 1.76 + i * 0.44, y + 2.92, z + 0.36, 0.44, 0.06, 0.74, i % 2 ? "#f6eedb" : color, { rx: 0.42 });
    // A pot by the door.
    b.cyl(x + 2.62, y, z + 0.5, 0.15, 0.2, 0.3, "#a8542f", { seg: 7 });
    b.ball(x + 2.62, y + 0.46, z + 0.5, 0.24, "#5d8a4a", { seg: 6 });
  }
}

/** Roller shutters, one per shop, that slide up out of the way. */
export function buildShutters(fronts: { x: number; y: number; z: number }[]) {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 32;
  const g = c.getContext("2d")!;
  const ramp = g.createLinearGradient(0, 0, 0, 32);
  ramp.addColorStop(0, "#5c5c5c");
  ramp.addColorStop(0.16, "#ffffff");
  ramp.addColorStop(0.7, "#c4c4c4");
  ramp.addColorStop(1, "#6e6e6e");
  g.fillStyle = ramp;
  g.fillRect(0, 0, 4, 32);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.repeat.set(1, 14);
  map.anisotropy = 4;
  const mesh = new InstancedMesh(
    new PlaneGeometry(1, 1).translate(0, -0.5, 0),
    new MeshLambertMaterial({ map }),
    fronts.length,
  );
  const paint = ["#7f97a8", "#8a9b83", "#a78f78", "#9aa3ad", "#6f8b8d", "#a5837a"];
  const set = (i: number, open: number) => {
    const f = fronts[i];
    place(mesh, i, f.x + POSTER.x, f.y + POSTER.y + POSTER.h, f.z + 0.12, POSTER.w, Math.max(0.0001, POSTER.h * (1 - open)), 1);
    mesh.instanceMatrix.needsUpdate = true;
  };
  fronts.forEach((_, i) => {
    set(i, 0);
    mesh.setColorAt(i, new Color(paint[(i * 7) % paint.length]));
  });
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  return { mesh, set };
}

/** Draws a project's cover (or its name, when it has none) for the window. */
export function posterTexture(shop: Shop, lang: "en" | "ar", font: string) {
  const { color } = hillById[shop.hill];
  const c = document.createElement("canvas");
  c.width = 640;
  c.height = 400;
  const g = c.getContext("2d")!;
  g.fillStyle = color;
  g.fillRect(0, 0, 640, 400);
  const map = new CanvasTexture(c);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const lettering = () => {
    g.fillStyle = "#fff6e2";
    g.textAlign = "center";
    g.textBaseline = "middle";
    const text = shop.title[lang];
    let px = 130;
    do g.font = `${px}px ${font}`;
    while (g.measureText(text).width > 560 && (px -= 6) > 30);
    g.fillText(text, 320, 208);
  };
  if (!shop.cover) lettering();
  else {
    const img = new Image();
    img.onload = () => {
      const ratio = img.naturalWidth / img.naturalHeight;
      // Logos are square: show them whole. Screenshots fill the window.
      const fill = ratio > 1.25;
      const s = fill
        ? Math.max(640 / img.naturalWidth, 400 / img.naturalHeight)
        : Math.min(520 / img.naturalWidth, 320 / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      g.drawImage(img, (640 - w) / 2, fill ? 0 : (400 - h) / 2, w, h);
      map.needsUpdate = true;
    };
    img.onerror = () => {
      lettering();
      map.needsUpdate = true;
    };
    img.src = `/_next/image?url=${encodeURIComponent(shop.cover)}&w=640&q=75`;
  }
  return map;
}

export const posterMesh = (map: CanvasTexture) =>
  new Mesh(new PlaneGeometry(POSTER.w, POSTER.h), new MeshBasicMaterial({ map }));

// -------------------------------------------------------------------- sky

/** Exact fog colours, so the far hills melt into the sky behind them. */
export const HORIZON = {
  day: new Color("#e7b9a4"),
  night: new Color("#27305e"),
};

export function buildSky() {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { uNight: U.uNight, uTime: U.uTime, uDay: { value: HORIZON.day }, uDark: { value: HORIZON.night } },
    vertexShader:
      "varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
varying vec3 vD;
uniform float uNight; uniform float uTime; uniform vec3 uDay; uniform vec3 uDark;
float h3(vec3 p) { p = fract(p * 0.3183 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {
  vec3 d = normalize(vD);
  float y = max(d.y, 0.0);
  // The sun is behind the camera: this is the pink and slate band opposite it.
  vec3 day = mix(uDay, vec3(0.62, 0.42, 0.5), smoothstep(0.0, 0.16, y));
  day = mix(day, vec3(0.2, 0.3, 0.55), smoothstep(0.1, 0.42, y));
  day = mix(day, vec3(0.07, 0.15, 0.38), smoothstep(0.35, 0.9, y));
  vec3 night = mix(uDark, vec3(0.012, 0.02, 0.075), smoothstep(0.0, 0.5, y));
  vec3 c = mix(day, night, uNight);
  vec3 cell = floor(d * 190.0);
  float star = step(0.9972, h3(cell)) * smoothstep(0.06, 0.3, y);
  star *= 0.55 + 0.45 * sin(uTime * 2.0 + h3(cell + 3.0) * 40.0);
  c += star * smoothstep(0.25, 0.9, uNight);
  // A young crescent.
  vec3 m = normalize(vec3(0.34, 0.4, -0.86));
  float a = length(d - m);
  float b = length(d - normalize(m + vec3(0.017, 0.012, 0.0)));
  float moon = smoothstep(0.046, 0.043, a) * smoothstep(0.038, 0.043, b);
  c += vec3(1.0, 0.94, 0.8) * moon * (0.35 + uNight) + vec3(0.3, 0.32, 0.5) * exp(-a * 9.0) * 0.4 * uNight;
  gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
}`,
  });
  const mesh = new Mesh(new SphereGeometry(600, 32, 20), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1;
  return mesh;
}

// ---------------------------------------------------------------- beacons

/** A column of light over every hill whose quest is still open. */
export function buildBeacons() {
  return HILL_POS.map((hill) => {
    const material = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      blending: AdditiveBlending,
      uniforms: { uTint: { value: new Color(hillById[hill.id].color) }, uLevel: { value: 1 }, uTime: U.uTime },
      vertexShader:
        "varying vec2 vUv; varying vec3 vN; varying vec3 vP; void main() { vUv = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vP = -mv.xyz; gl_Position = projectionMatrix * mv; }",
      fragmentShader: /* glsl */ `
varying vec2 vUv; varying vec3 vN; varying vec3 vP;
uniform vec3 uTint; uniform float uLevel; uniform float uTime;
void main() {
  float rim = pow(abs(dot(normalize(vN), normalize(vP))), 1.6);
  float a = pow(1.0 - vUv.y, 1.7) * rim * smoothstep(24.0, 74.0, length(vP)) * (0.8 + 0.2 * sin(uTime * 1.6 - vUv.y * 9.0));
  gl_FragColor = vec4((uTint * 1.6 + 0.1) * a * uLevel * 0.42, 1.0);
  #include <colorspace_fragment>
}`,
    });
    const mesh = new Mesh(new CylinderGeometry(1.5, 1.1, 46, 24, 1, true).translate(0, 23, 0), material);
    mesh.position.set(hill.x, hill.h[2], hill.z - 8);
    mesh.renderOrder = 6;
    return { mesh, level: material.uniforms.uLevel };
  });
}
