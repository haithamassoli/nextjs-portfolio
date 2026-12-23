import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/* --------------------------------------------------------------------------
   Shared building blocks for the worlds: seeded randomness, the sky and air
   that every material is lit by, a camera rail, and a geometry builder.
   Nothing here loads a file; every surface is computed.
   -------------------------------------------------------------------------- */

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Mulberry32: the same seed always builds the same city. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Value noise on the CPU, for terrain that the camera has to clear. */
export function noise2(x: number, y: number) {
  const h = (i: number, j: number) => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = x - xi;
  const fy = y - yi;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  return lerp(
    lerp(h(xi, yi), h(xi + 1, yi), u),
    lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u),
    v,
  );
}

/* ---------------------------------------------------------------- shaders */

export const NOISE = /* glsl */ `
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}
float fbm3(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn3(p);p=p*2.03+17.1;a*=.5;}return s;}
`;

/** Sky colour by direction. The fog samples it too, so hills melt into it. */
const AIR = /* glsl */ `
uniform vec3 uZenith,uMid,uHorizon,uSunCol,uSun,uAir;
uniform float uGlow,uFog,uMist,uMistY,uMistH,uTime;
vec3 skyColor(vec3 d){
  float h=max(d.y,0.);
  vec3 c=mix(uHorizon,uMid,smoothstep(0.,.24,h));
  c=mix(c,uZenith,smoothstep(.12,.85,h));
  float s=max(dot(d,uSun),0.);
  return c+uSunCol*(pow(s,5.)*.16+pow(s,36.)*.42)*uGlow;
}
vec3 aerial(vec3 c,vec3 w){
  vec3 v=w-cameraPosition;float d=length(v);vec3 dir=v/max(d,.001);
  float f=1.-exp(-pow(d*uFog,1.5));
  float m=uMist*exp(-max(w.y-uMistY,0.)/uMistH)*(1.-exp(-d*.008));
  if(uMist>.001) m*=.55+.9*fbm(w.xz*.012+vec2(uTime*.012,0.));
  f=clamp(f+m*(1.-f),0.,1.);
  // Near haze takes the colour of the air; only far things take the sky's.
  vec3 far=skyColor(normalize(vec3(dir.x,max(dir.y,0.)*.7+.015,dir.z)));
  float s=max(dot(dir,uSun),0.);
  return mix(c,mix(uAir+uSunCol*uGlow*pow(s,8.)*.22,far,f*f),f);
}
`;

type V3 = [number, number, number];

/** One moment of light. Colours are sRGB hex; the rest are plain numbers. */
export type Light = {
  zenith: string;
  mid: string;
  horizon: string;
  /** Glow of the sun in the air around it. */
  sunCol: string;
  sun: V3;
  glow: number;
  /** Colour of nearby haze. Defaults to the horizon. */
  air?: string;
  /** Air density: 1 / the distance at which things fade. */
  fog: number;
  mist?: number;
  key: string;
  keyI: number;
  /** Where the key light comes from, when it is not the sun in the sky. */
  keyDir?: V3;
  up: string;
  down: string;
  fillI: number;
  stars?: number;
  cloud?: number;
};

const colours = new Map<string, THREE.Color>();
/** One shared colour per hex. Copy it, never change it. */
const col = (hex: string) => {
  let c = colours.get(hex);
  if (!c) colours.set(hex, (c = new THREE.Color(hex)));
  return c;
};

/** The air of one world: uniforms, a sun, a fill light and the sky dome. */
export class Air {
  readonly u = {
    uZenith: { value: new THREE.Color() },
    uMid: { value: new THREE.Color() },
    uHorizon: { value: new THREE.Color() },
    uSunCol: { value: new THREE.Color() },
    uAir: { value: new THREE.Color() },
    uSun: { value: new THREE.Vector3(0, 1, 0) },
    uGlow: { value: 1 },
    uFog: { value: 0.002 },
    uMist: { value: 0 },
    uMistY: { value: 0 },
    uMistH: { value: 20 },
    uTime: { value: 0 },
    uStars: { value: 0 },
    uCloud: { value: 0 },
    uDisc: { value: 1 },
  };
  readonly key = new THREE.DirectionalLight();
  readonly fill = new THREE.HemisphereLight();
  readonly dome: THREE.Mesh;
  /** Where the shadow-casting light looks, and how wide it covers. */
  readonly focus = new THREE.Vector3();
  private reach = 60;

  constructor(
    private scene: THREE.Scene,
    private track: [number, Light][],
    opts: { shadow?: number; reach?: number; disc?: number } = {},
  ) {
    this.u.uDisc.value = opts.disc ?? 1;
    this.reach = opts.reach ?? 60;
    const { key, fill } = this;
    if (opts.shadow) {
      const r = this.reach;
      key.castShadow = true;
      const size = window.matchMedia("(pointer: coarse)").matches ? opts.shadow / 2 : opts.shadow;
      key.shadow.mapSize.set(size, size);
      Object.assign(key.shadow.camera, {
        left: -r,
        right: r,
        top: r,
        bottom: -r,
        near: 1,
        far: r * 6,
      });
      key.shadow.camera.updateProjectionMatrix();
      key.shadow.bias = -0.0006;
      key.shadow.normalBias = r * 0.0012;
      key.shadow.radius = 3;
    }
    this.dome = new THREE.Mesh(
      new THREE.SphereGeometry(1, 48, 32),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        depthTest: true,
        uniforms: this.u,
        vertexShader: /* glsl */ `
          varying vec3 vD;
          void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
        fragmentShader: /* glsl */ `
          varying vec3 vD;uniform float uStars,uCloud,uDisc;
          ${NOISE}${AIR}
          void main(){
            vec3 d=normalize(vD);vec3 c=skyColor(d);
            if(uCloud>.001){
              vec2 q=d.xz/(d.y+.16);
              float n=fbm(q*vec2(.7,2.1)+vec2(uTime*.006,0.));
              float k=smoothstep(.5,.86,n)*smoothstep(.02,.2,d.y)*uCloud;
              c=mix(c,mix(uHorizon,vec3(1.),.25)+uSunCol*.25*pow(max(dot(d,uSun),0.),4.),k);
            }
            if(uStars>.001){
              vec3 g=d*150.;vec3 id=floor(g);float r=h31(id);
              vec3 o=vec3(h31(id+7.),h31(id+13.),h31(id+29.))-.5;
              float s=length(fract(g)-.5-o*.55);
              float tw=.72+.28*sin(uTime*(1.+r*2.)+r*90.);
              float a=smoothstep(.985,1.,r)*smoothstep(.2,.02,s)*tw;
              c+=mix(vec3(.75,.85,1.),vec3(1.,.9,.75),h31(id+3.))*a*uStars*smoothstep(0.,.25,d.y)*1.6;
            }
            float s=dot(d,uSun);
            c+=uSunCol*smoothstep(.99955,.99975,s)*6.*uDisc;
            gl_FragColor=vec4(c,1.);
          }`,
      }),
    );
    this.dome.frustumCulled = false;
    this.dome.renderOrder = 10;
    scene.add(this.dome, key, key.target, fill);
  }

  update(p: number, t: number) {
    const tr = this.track;
    let i = 0;
    while (i < tr.length - 2 && p > tr[i + 1][0]) i++;
    const [pa, a] = tr[i];
    const [pb, b] = tr[Math.min(i + 1, tr.length - 1)];
    const k = pb === pa ? 0 : clamp((p - pa) / (pb - pa));
    const u = this.u;
    const mixc = (target: THREE.Color, x: string, y: string) =>
      target.copy(col(x)).lerp(col(y), k);
    mixc(u.uZenith.value, a.zenith, b.zenith);
    mixc(u.uMid.value, a.mid, b.mid);
    mixc(u.uHorizon.value, a.horizon, b.horizon);
    mixc(u.uSunCol.value, a.sunCol, b.sunCol);
    mixc(u.uAir.value, a.air ?? a.horizon, b.air ?? b.horizon);
    u.uSun.value
      .set(...a.sun)
      .normalize()
      .lerp(new THREE.Vector3(...b.sun).normalize(), k)
      .normalize();
    u.uGlow.value = lerp(a.glow, b.glow, k);
    u.uFog.value = lerp(a.fog, b.fog, k);
    u.uMist.value = lerp(a.mist ?? 0, b.mist ?? 0, k);
    u.uStars.value = lerp(a.stars ?? 0, b.stars ?? 0, k);
    u.uCloud.value = lerp(a.cloud ?? 0, b.cloud ?? 0, k);
    u.uTime.value = t;
    mixc(this.key.color, a.key, b.key);
    this.key.intensity = lerp(a.keyI, b.keyI, k);
    mixc(this.fill.color, a.up, b.up);
    mixc(this.fill.groundColor, a.down, b.down);
    this.fill.intensity = lerp(a.fillI, b.fillI, k);
    this.key.target.position.copy(this.focus);
    const from = a.keyDir ? new THREE.Vector3(...a.keyDir).normalize() : u.uSun.value;
    this.key.position.copy(this.focus).addScaledVector(from, this.reach * 3);
  }

  add(...objects: THREE.Object3D[]) {
    this.scene.add(...objects);
  }
}

export type MatteOptions = {
  color?: string;
  vertexColors?: boolean;
  flat?: boolean;
  double?: boolean;
  map?: THREE.Texture;
  alphaTest?: number;
  transparent?: boolean;
  /** Extra GLSL: declarations, albedo edits, light added, vertex movement. */
  head?: string;
  albedo?: string;
  glow?: string;
  vertHead?: string;
  vert?: string;
  uniforms?: Record<string, THREE.IUniform>;
};

/** Matte stone, paint and cloth: Lambert, seen through this world's air. */
export function matte(air: Air, o: MatteOptions = {}) {
  const m = new THREE.MeshLambertMaterial({
    color: o.color ?? "#ffffff",
    vertexColors: o.vertexColors ?? false,
    flatShading: o.flat ?? false,
    side: o.double ? THREE.DoubleSide : THREE.FrontSide,
    map: o.map ?? null,
    alphaTest: o.alphaTest ?? 0,
    transparent: o.transparent ?? false,
  });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, air.u, o.uniforms);
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec3 vS;uniform float uTime;\n${o.vertHead ?? ""}`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vON=normal;vS=vec3(1.);
        #ifdef USE_INSTANCING
          vS=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        #endif
        vO=position*vS;
        ${o.vert ?? ""}`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
        vec4 w0=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          w0=instanceMatrix*w0;
        #endif
        vW=(modelMatrix*w0).xyz;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vW;varying vec3 vO;varying vec3 vON;varying vec3 vS;\n${NOISE}${AIR}${o.head ?? ""}`,
      )
      .replace("#include <color_fragment>", `#include <color_fragment>\n${o.albedo ?? ""}`)
      .replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>\n${o.glow ?? ""}`,
      )
      .replace(
        "#include <opaque_fragment>",
        `outgoingLight=aerial(outgoingLight,vW);\n#include <opaque_fragment>`,
      );
  };
  const key = [o.head, o.albedo, o.glow, o.vertHead, o.vert].join("|");
  m.customProgramCacheKey = () => key;
  return m;
}

/** Unlit light in the air: lamps, dust, water glints. */
export function glowPoints(
  air: Air,
  positions: number[],
  colors: number[],
  sizes: number[],
  o: { twinkle?: number; max?: number } = {},
) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  g.setAttribute("size", new THREE.Float32BufferAttribute(sizes, 1));
  const uniforms = {
    ...air.u,
    uPx: { value: 900 },
    uOn: { value: 1 },
    uTw: { value: o.twinkle ?? 0.15 },
    uMax: { value: o.max ?? 60 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec3 color;attribute float size;varying vec3 vC;varying float vF;
      uniform float uPx,uTime,uTw,uFog,uMax;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;
        float d=-mv.z;float ph=position.x*3.1+position.z*7.7;
        vF=exp(-pow(d*uFog,1.5))*(1.-uTw+uTw*sin(uTime*2.+ph));
        vC=color;float px=size*uPx/max(d,.1);
        vF*=min(1.,px/1.5);
        gl_PointSize=clamp(px,1.5,uMax);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vC;varying float vF;uniform float uOn;
      void main(){
        float r=length(gl_PointCoord-.5)*2.;
        float a=exp(-r*r*5.)-.0067;if(a<=0.)discard;
        gl_FragColor=vec4(vC*a*vF*uOn*2.2,1.);
      }`,
  });
  const p = new THREE.Points(g, m);
  p.frustumCulled = false;
  p.renderOrder = 20;
  return { points: p, uniforms };
}

/* --------------------------------------------------------------- geometry */

const WHITE = new THREE.Color("#ffffff");

/** Collects coloured primitives and merges them into one draw call. */
export class Builder {
  private parts: THREE.BufferGeometry[] = [];

  add(
    geo: THREE.BufferGeometry,
    color: string | THREE.Color,
    pos: V3 = [0, 0, 0],
    rot: V3 = [0, 0, 0],
    scale: V3 = [1, 1, 1],
  ) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const name of Object.keys(g.attributes)) {
      if (name !== "position" && name !== "normal") g.deleteAttribute(name);
    }
    g.applyMatrix4(
      new THREE.Matrix4().compose(
        new THREE.Vector3(...pos),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
        new THREE.Vector3(...scale),
      ),
    );
    const c = typeof color === "string" ? new THREE.Color(color) : color;
    const n = g.attributes.position.count;
    const a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) (c ?? WHITE).toArray(a, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    this.parts.push(g);
    return this;
  }

  /** A box by its centre-bottom, the way buildings are thought about. */
  box(
    color: string | THREE.Color,
    [x, y, z]: V3,
    [w, h, d]: V3,
    rotY = 0,
    tilt = 0,
  ) {
    return this.add(UNIT_BOX, color, [x, y + h / 2, z], [tilt, rotY, 0], [w, h, d]);
  }

  cyl(
    color: string | THREE.Color,
    [x, y, z]: V3,
    r0: number,
    r1: number,
    h: number,
    seg = 12,
  ) {
    return this.add(
      new THREE.CylinderGeometry(r1, r0, h, seg),
      color,
      [x, y + h / 2, z],
    );
  }

  build() {
    const g = mergeGeometries(this.parts);
    for (const p of this.parts) p.dispose();
    this.parts = [];
    return g;
  }
}

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);

/** A unit cube standing on y = 0, the seed of every instanced house. */
export const standingBox = () =>
  new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);

export function instances(
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  list: { m: THREE.Matrix4; c?: THREE.Color }[],
) {
  const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, list.length));
  mesh.count = list.length;
  list.forEach(({ m, c }, i) => {
    mesh.setMatrixAt(i, m);
    if (c) mesh.setColorAt(i, c);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  return mesh;
}

export const trs = (
  p: V3,
  rotY: number,
  s: V3,
  tiltX = 0,
  tiltZ = 0,
) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(...p),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(tiltX, rotY, tiltZ, "YXZ")),
    new THREE.Vector3(...s),
  );

export function canvasTexture(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* ----------------------------------------------------------------- camera */

export type Key = { at: number; pos: V3; look: V3; fov?: number; roll?: number };

/** A camera on a rail: C1-smooth through every keyframe, at its own time. */
export class Rail {
  readonly camera = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
  /** `tall` replaces the path on portrait screens, where words sit below. */
  constructor(
    private wide: Key[],
    private tall: Key[] = wide,
  ) {}

  /** `pan` slides the picture sideways, or up on a tall screen, to leave room
      for the words; `rise` slides it up on a wide one. */
  update(p: number, f: Frame, pan = 0.3, rise = 0) {
    const k = f.aspect < 1 ? this.tall : this.wide;
    let i = 0;
    while (i < k.length - 2 && p > k[i + 1].at) i++;
    const h = k[i + 1].at - k[i].at;
    const t = clamp((p - k[i].at) / h);
    const get = (n: number, c: (key: Key) => number) => c(k[clamp(n, 0, k.length - 1)]);
    const at = (c: (key: Key) => number) => {
      const slope = (n: number) => {
        const a = clamp(n - 1, 0, k.length - 1);
        const b = clamp(n + 1, 0, k.length - 1);
        return n === 0 || n === k.length - 1
          ? 0.6 * ((c(k[b]) - c(k[a])) / (k[b].at - k[a].at))
          : (c(k[b]) - c(k[a])) / (k[b].at - k[a].at);
      };
      const p0 = get(i, c);
      const p1 = get(i + 1, c);
      const m0 = slope(i) * h;
      const m1 = slope(i + 1) * h;
      const t2 = t * t;
      const t3 = t2 * t;
      return (
        (2 * t3 - 3 * t2 + 1) * p0 +
        (t3 - 2 * t2 + t) * m0 +
        (-2 * t3 + 3 * t2) * p1 +
        (t3 - t2) * m1
      );
    };
    const cam = this.camera;
    cam.position.set(at((q) => q.pos[0]), at((q) => q.pos[1]), at((q) => q.pos[2]));
    const look = new THREE.Vector3(
      at((q) => q.look[0]),
      at((q) => q.look[1]),
      at((q) => q.look[2]),
    );
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    // A breath of drift, so a still page is not a still picture.
    if (!f.reduced) {
      cam.rotateY(-f.pointer.x * 0.022 + Math.sin(f.t * 0.23) * 0.0035);
      cam.rotateX(f.pointer.y * 0.014 + Math.sin(f.t * 0.31) * 0.0025);
    }
    cam.rotateZ(at((q) => q.roll ?? 0));
    const fov = at((q) => q.fov ?? 42);
    cam.aspect = f.aspect;
    // Portrait screens keep the width of the shot rather than its height.
    const minH = THREE.MathUtils.degToRad(fov * 0.98);
    const v = 2 * Math.atan(Math.tan(minH / 2) / Math.min(f.aspect, 1));
    cam.fov = THREE.MathUtils.radToDeg(f.aspect < 1 ? Math.min(v, 1.35) : THREE.MathUtils.degToRad(fov));
    cam.updateProjectionMatrix();
    if (f.aspect < 1) cam.projectionMatrix.elements[9] -= Math.abs(pan) * 0.9;
    else {
      cam.projectionMatrix.elements[8] -= pan * f.dir;
      cam.projectionMatrix.elements[9] -= rise;
    }
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.updateMatrixWorld();
  }
}

/* ------------------------------------------------------------------ world */

export type Frame = {
  /** Progress through this world, 0 to 1. */
  p: number;
  /**
   * Which `[data-stop]` of the section sits in the middle of the window:
   * 0 on the first, 1 on the second, 0.5 halfway. Runs from -0.5 to n - 0.5.
   */
  s: number;
  t: number;
  dt: number;
  aspect: number;
  /** 1 when text sits on the left (English), -1 on the right (Arabic). */
  dir: 1 | -1;
  pointer: THREE.Vector2;
  /** Slug under the pointer, in the page or in the scene. */
  focus: string | null;
  reduced: boolean;
};

export interface World {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  air: Air;
  update(f: Frame): void;
  /** Meshes that stand for projects; `userData.slug` names the project. */
  picks?: THREE.Object3D[];
  exposure?: number;
  bloom?: number;
}

export function disposeWorld(w: World) {
  w.scene.traverse((o) => {
    const mesh = o as THREE.Mesh;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const m of mats) {
      if (!m) continue;
      const { map, uniforms } = m as THREE.MeshBasicMaterial & Partial<THREE.ShaderMaterial>;
      map?.dispose();
      for (const u of Object.values(uniforms ?? {})) {
        if (u.value instanceof THREE.Texture) u.value.dispose();
      }
      m.dispose();
    }
    // Instanced meshes and the sea's mirror hold more than geometry.
    (o as Partial<THREE.InstancedMesh>).dispose?.();
  });
  w.air.key.shadow?.map?.dispose();
}
