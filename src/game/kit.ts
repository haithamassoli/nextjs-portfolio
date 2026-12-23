import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  AdditiveBlending,
  DynamicDrawUsage,
  type WebGLProgramParametersWithUniforms,
} from "three";

/** Uniforms shared by every material in the city. */
export const U = {
  uTime: { value: 0 },
  /** 0 is golden hour, 1 is full night. */
  uNight: { value: 0 },
  /** The walker in view space; walls between them and the camera dissolve. */
  uFocus: { value: new Vector3() },
  uFade: { value: 1 },
  /** How awake each zone is: seven hills, downtown, the far city. */
  uLit: { value: new Float32Array(9) },
};

const FADE_PARS = /* glsl */ `
uniform vec3 uFocus;
uniform float uFade;
float bayer(vec2 p) {
  ivec2 i = ivec2(mod(p, 4.0));
  int k = i.x + i.y * 4;
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[k]) + 0.5) / 16.0;
}
void dissolve(vec3 viewPos) {
  if (uFade < 0.5 || viewPos.z < uFocus.z + 1.1) return;
  // Nothing lower than the walker's shoes can hide them.
  if (dot(viewMatrix[1].xyz, viewPos - uFocus) < -0.6) return;
  vec2 a = viewPos.xy / -viewPos.z;
  vec2 b = uFocus.xy / -uFocus.z;
  float near = smoothstep(9.0, 4.0, -viewPos.z);
  float keep = smoothstep(0.055, 0.15, length((a - b) * vec2(1.0, 0.8)));
  if (min(keep, 1.0 - near) < bayer(gl_FragCoord.xy)) discard;
}
`;

type Patch = {
  fade?: boolean;
  vertexPars?: string;
  vertex?: string;
  fragmentPars?: string;
  /** Runs after the base colour is known; may write `glow`. */
  fragment?: string;
};

/** A Lambert material with the city's extras spliced in. */
export function cityMaterial(
  params: ConstructorParameters<typeof MeshLambertMaterial>[0],
  key: string,
  { fade, vertexPars = "", vertex = "", fragmentPars = "", fragment = "" }: Patch,
) {
  const material = new MeshLambertMaterial(params);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${vertexPars}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n${vertex}`);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uTime;
uniform float uNight;
uniform float uLit[9];
${FADE_PARS}
float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
${fragmentPars}`,
      )
      .replace(
        "#include <clipping_planes_fragment>",
        `#include <clipping_planes_fragment>\n${fade ? "dissolve(-vViewPosition);" : ""}\nvec3 glow = vec3(0.0);`,
      )
      .replace("#include <color_fragment>", `#include <color_fragment>\n${fragment}`)
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += glow;",
      );
  };
  material.customProgramCacheKey = () => key;
  return material;
}

/** Vertex-coloured props. `aGlow` makes a part give off its own colour. */
export const propMaterial = () =>
  cityMaterial({ vertexColors: true, flatShading: true, side: DoubleSide }, "prop", {
    fade: true,
    vertexPars: "attribute float aGlow;\nvarying float vGlow;",
    vertex: "vGlow = aGlow;",
    fragmentPars: "varying float vGlow;",
    fragment: "glow += diffuseColor.rgb * vGlow;",
  });

/** The limestone houses: blocks, windows and window light, all in the shader. */
export const houseMaterial = () =>
  cityMaterial({}, "house", {
    fade: true,
    vertexPars: /* glsl */ `
attribute vec4 aInfo;
varying vec3 vLp;
varying vec3 vScl;
varying vec3 vOn;
varying vec4 vInfo;`,
    vertex: /* glsl */ `
vScl = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
vLp = position * vScl;
vOn = normal;
vInfo = aInfo;`,
    fragmentPars: /* glsl */ `
varying vec3 vLp;
varying vec3 vScl;
varying vec3 vOn;
varying vec4 vInfo;`,
    fragment: /* glsl */ `
float seed = vInfo.x;
if (abs(vOn.y) < 0.5) {
  bool side = abs(vOn.x) > 0.5;
  float u = side ? vLp.z : vLp.x;
  float w = side ? vScl.z : vScl.x;
  float v = vScl.y - vLp.y;
  float px = fwidth(u) + fwidth(v);
  float close = 1.0 - smoothstep(0.04, 0.2, px);
  float course = floor(v / 0.34);
  float shift = u / 0.72 + 0.5 * mod(course, 2.0) + seed * 9.0;
  diffuseColor.rgb *= 1.0 + (hash21(vec2(floor(shift), course) + seed * 77.0) - 0.5) * 0.17 * close;
  float joint = max(
    smoothstep(0.43, 0.5, abs(fract(v / 0.34) - 0.5)),
    smoothstep(0.465, 0.5, abs(fract(shift) - 0.5)));
  diffuseColor.rgb *= 1.0 - 0.17 * joint * close;
  diffuseColor.rgb *= v < 0.34 ? 1.07 : 1.0;

  bool front = vInfo.w > 0.5 && vOn.z > 0.5;
  float n = max(1.0, floor((w - 0.4) / 1.5));
  float cw = (w - 0.4) / n;
  float cu = (u + w * 0.5 - 0.2) / cw;
  float col = floor(cu);
  float row = floor((v - 0.5) / 1.9);
  if (!front && row >= 0.0 && col >= 0.0 && col < n) {
    float face = (side ? 31.0 : 0.0) + (vOn.x + vOn.z < 0.0 ? 57.0 : 0.0);
    vec2 cell = vec2(col + row * 7.0 + face, seed * 91.0);
    float id = hash21(cell);
    float order = hash21(cell + 13.7);
    vec2 c = vec2((fract(cu) - 0.5) * cw, (v - 0.5) - row * 1.9 - 0.92);
    vec2 dd = abs(c) - vec2(0.33, 0.52);
    float sd = max(dd.x, dd.y);
    if (seed > 0.5 && c.y < -0.19) sd = length(c - vec2(0.0, -0.19)) - 0.33;
    float aa = px * 0.6 + 0.004;
    float here = step(0.14, id);
    float trim = (1.0 - smoothstep(-aa, aa, sd - 0.1)) * here;
    float glass = (1.0 - smoothstep(-aa, aa, sd)) * here;
    float bar = 1.0 - smoothstep(0.018, 0.018 + aa, min(abs(c.x), abs(c.y + 0.05)));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.16, trim);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.17, 0.24), glass * (1.0 - 0.55 * bar));
    float awake = max(vInfo.y, uLit[int(vInfo.z + 0.5)]);
    float on = smoothstep(order - 0.02, order + 0.02, awake * 0.86) * step(0.002, awake);
    vec3 lamp = mix(vec3(1.0, 0.56, 0.2), vec3(1.0, 0.8, 0.5), id);
    if (id > 0.955) lamp = vec3(0.5, 0.78, 0.95) * (0.85 + 0.15 * sin(uTime * 7.0 + seed * 40.0));
    glow += lamp * glass * on * (1.0 - 0.5 * bar) * (0.62 + 0.72 * uNight) * (0.75 + 0.35 * smoothstep(-0.5, 0.5, -c.y));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1), glass * on * 0.7);
  }
} else {
  vec2 edge = vScl.xz * 0.5 - abs(vLp.xz);
  float rim = 1.0 - smoothstep(0.2, 0.24, min(edge.x, edge.y));
  diffuseColor.rgb *= mix(0.86 + 0.06 * hash21(floor(vLp.xz * 1.3) + seed), 1.06, rim);
}`,
  });

// ------------------------------------------------------------------ builder

const m4 = new Matrix4();
const v3 = new Vector3();
const color = new Color();

/** Collects coloured primitives and merges them into one mesh's geometry. */
export class Builder {
  private pos: number[] = [];
  private col: number[] = [];
  private lum: number[] = [];

  /** Without a tint, the geometry keeps its own vertex colours. */
  add(geometry: BufferGeometry, tint?: string | number, glow = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    const p = g.attributes.position;
    const own = tint === undefined ? g.attributes.color : null;
    if (tint !== undefined) color.set(tint);
    for (let i = 0; i < p.count; i++) {
      if (own) color.fromBufferAttribute(own as BufferAttribute, i);
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      this.col.push(color.r, color.g, color.b);
      this.lum.push(glow);
    }
    return this;
  }

  /** `y` is the underside. */
  box(
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    tint: string | number,
    { ry = 0, rx = 0, rz = 0, glow = 0 } = {},
  ) {
    const g = new BoxGeometry(w, h, d);
    if (rx || ry || rz) g.applyMatrix4(m4.makeRotationFromEuler(new Euler(rx, ry, rz)));
    return this.add(g.translate(x, y + h / 2, z), tint, glow);
  }

  cyl(
    x: number, y: number, z: number,
    r0: number, r1: number, h: number,
    tint: string | number,
    { seg = 10, glow = 0, rx = 0, rz = 0 } = {},
  ) {
    const g = new CylinderGeometry(r1, r0, h, seg);
    if (rx || rz) g.applyMatrix4(m4.makeRotationFromEuler(new Euler(rx, 0, rz)));
    return this.add(g.translate(x, y + h / 2, z), tint, glow);
  }

  cone(x: number, y: number, z: number, r: number, h: number, tint: string | number, seg = 8) {
    return this.add(new ConeGeometry(r, h, seg).translate(x, y + h / 2, z), tint);
  }

  ball(
    x: number, y: number, z: number,
    r: number,
    tint: string | number,
    { sx = 1, sy = 1, sz = 1, glow = 0, seg = 10 } = {},
  ) {
    return this.add(
      new SphereGeometry(r, seg, Math.max(5, seg - 3)).scale(sx, sy, sz).translate(x, y, z),
      tint,
      glow,
    );
  }

  /** The upper half of a sphere, standing on `y`. */
  dome(x: number, y: number, z: number, r: number, tint: string | number, sy = 1) {
    return this.add(
      new SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y, z),
      tint,
    );
  }

  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute("color", new BufferAttribute(new Float32Array(this.col), 3));
    g.setAttribute("aGlow", new BufferAttribute(new Float32Array(this.lum), 1));
    g.computeVertexNormals();
    return g;
  }
}

const q = new Quaternion();
const euler = new Euler();
const s3 = new Vector3();

/** Shorthand for an instance's transform. */
export function place(
  mesh: InstancedMesh,
  i: number,
  x: number, y: number, z: number,
  sx = 1, sy = sx, sz = sx,
  ry = 0, rx = 0, rz = 0,
) {
  q.setFromEuler(euler.set(rx, ry, rz));
  mesh.setMatrixAt(i, m4.compose(v3.set(x, y, z), q, s3.set(sx, sy, sz)));
}

// --------------------------------------------------------------------- glow

/**
 * Every lamp, bulb and lit doorway: camera-facing (or ground-hugging) additive
 * sprites in one draw call. Cheaper than bloom, and it works on phones.
 */
export class Glow {
  private items: number[][] = [];
  mesh!: InstancedMesh;
  private level!: InstancedBufferAttribute;

  /** `zone` dims the light with that part of the city; -1 is always on. */
  add(
    x: number, y: number, z: number,
    size: number,
    tint: string,
    { zone = -1, flat = false, level = 1, day = 0.25 } = {},
  ) {
    color.set(tint);
    this.items.push([x, y, z, size, color.r, color.g, color.b, level, zone, flat ? 1 : 0, day]);
    return this.items.length - 1;
  }

  build() {
    const n = this.items.length;
    const at = new Float32Array(n * 4);
    const tint = new Float32Array(n * 3);
    const info = new Float32Array(n * 3);
    const level = new Float32Array(n);
    this.items.forEach((it, i) => {
      at.set(it.slice(0, 4), i * 4);
      tint.set(it.slice(4, 7), i * 3);
      level[i] = it[7];
      info.set(it.slice(8, 11), i * 3);
    });
    const g = new PlaneGeometry(1, 1);
    g.setAttribute("aAt", new InstancedBufferAttribute(at, 4));
    g.setAttribute("aTint", new InstancedBufferAttribute(tint, 3));
    g.setAttribute("aInfo", new InstancedBufferAttribute(info, 3));
    this.level = new InstancedBufferAttribute(level, 1).setUsage(DynamicDrawUsage);
    g.setAttribute("aLevel", this.level);
    const material = new ShaderMaterial({
      uniforms: { ...U, uFog: { value: 220 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      vertexShader: /* glsl */ `
attribute vec4 aAt; attribute vec3 aTint; attribute vec3 aInfo; attribute float aLevel;
uniform float uLit[9]; uniform float uNight; uniform float uTime;
varying vec2 vUv; varying vec3 vTint; varying float vD;
void main() {
  vUv = uv * 2.0 - 1.0;
  float zone = aInfo.x < -0.5 ? 1.0 : uLit[int(aInfo.x + 0.5)];
  float flick = 0.94 + 0.06 * sin(uTime * 3.1 + aAt.x * 5.0 + aAt.z * 3.0);
  float power = aLevel * zone * mix(aInfo.z, 1.0, uNight) * flick;
  vTint = aTint * power;
  vec4 mv;
  if (aInfo.y > 0.5) {
    mv = viewMatrix * vec4(aAt.x + position.x * aAt.w, aAt.y, aAt.z - position.y * aAt.w, 1.0);
  } else {
    mv = viewMatrix * vec4(aAt.xyz, 1.0);
    mv.xy += position.xy * aAt.w;
    mv.z += 0.25;
  }
  vD = -mv.z;
  gl_Position = power < 0.004 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
}`,
      fragmentShader: /* glsl */ `
varying vec2 vUv; varying vec3 vTint; varying float vD;
uniform float uFog;
void main() {
  float r = length(vUv);
  float a = pow(max(0.0, 1.0 - r), 2.4) + 0.5 * smoothstep(0.16, 0.05, r);
  gl_FragColor = vec4(vTint * a * exp(-vD / uFog), 1.0);
  #include <colorspace_fragment>
}`,
    });
    this.mesh = new InstancedMesh(g, material, n);
    // The real positions live in aAt; identity matrices keep three happy.
    for (let i = 0; i < n; i++) this.mesh.setMatrixAt(i, m4.identity());
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 5;
    return this.mesh;
  }

  set(i: number, level: number) {
    if (this.level.array[i] === level) return;
    this.level.array[i] = level;
    this.level.needsUpdate = true;
  }

  move(i: number, x: number, y: number, z: number) {
    const at = this.mesh.geometry.attributes.aAt as InstancedBufferAttribute;
    at.setXYZ(i, x, y, z);
    at.needsUpdate = true;
  }
}
