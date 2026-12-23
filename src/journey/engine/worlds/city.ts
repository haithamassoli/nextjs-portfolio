import * as THREE from "three";

import {
  Builder,
  glowPoints,
  instances,
  matte,
  rng,
  standingBox,
  trs,
  type Air,
} from "../kit";

/* --------------------------------------------------------------------------
   Amman, the way it is built: limestone cubes stacked up the hillsides, a
   road along every contour, and a water tank on every roof.
   -------------------------------------------------------------------------- */

const STONE = ["#efe3cc", "#e6d7bb", "#f3ead9", "#dccbae", "#e9d9c4", "#d9cdb9", "#e7cfb4"];

export type HouseSpot = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rot: number;
  c?: THREE.Color;
  /** 0 keeps the windows dark, 1 lights every one. Default follows the city. */
  lit?: number;
};

const FACADE_HEAD = /* glsl */ `
uniform float uLit;uniform vec3 uGlass;uniform float uWarm,uName,uDim;
varying vec3 vIO;varying float vLit;
`;

/** Windows, frames, courses of stone and a parapet, drawn in metres. */
const FACADE = /* glsl */ `
float seed=h21(floor(vIO.xz*3.7));
vec3 an=abs(vON);vec3 wGlow=vec3(0.);
if(an.y<.5){
  float sx=an.x>.5?vS.z:vS.x;
  float u=(an.x>.5?vO.z:vO.x)+sx*.5;
  float v=vS.y-vO.y;
  float n=max(1.,floor((sx-.8)/2.6)),cw=(sx-.8)/n;
  vec2 c=vec2((u-.4)/cw,(v-.55)/3.2);vec2 id=floor(c),f=fract(c)-.5;
  float r=h31(vec3(id,seed*91.+dot(vON,vec3(3.,0.,7.))));
  float r2=h11(r*57.3+seed);
  float px=max(fwidth(v),fwidth(u));
  vec2 half_=vec2(mix(.42,.95,step(.72,r2)),.74);
  vec2 q=abs(f*vec2(cw,3.2)+vec2(0.,.05))-half_;float sd=max(q.x,q.y);
  float has=step(.1,r)*step(0.,c.y)*step(0.,c.x)*step(c.x,n);
  float far=smoothstep(.45,1.8,px);
  float w=mix((1.-smoothstep(-px,px,sd))*has,.17*has,far);
  float frame=(1.-smoothstep(.16-px,.16+px,sd))*has*(1.-far);
  float course=smoothstep(.06,.0,abs(fract(v/.34)-.5)-.44)*(1.-smoothstep(.02,.1,px));
  diffuseColor.rgb*=.86+.2*vn(vec2(u,v)*.9+seed*40.)-.1*(1.-course)*(1.-smoothstep(.02,.1,px));
  diffuseColor.rgb*=1.-.16*smoothstep(2.,14.,v);
  diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.16,frame*(1.-w));
  vec2 m=f*vec2(cw,3.2)+vec2(0.,.05);
  float grid=max(smoothstep(.05,.02,abs(m.x)),smoothstep(.05,.02,abs(m.y+.18)))*(1.-smoothstep(.01,.05,px));
  vec3 pane=uGlass*(.45+.8*r2)+skyColor(vec3(vON.x*.4,.35,vON.z*.4))*.1*(.6-m.y*.5);
  diffuseColor.rgb=mix(diffuseColor.rgb,mix(pane,vec3(.5,.42,.32),grid*.75),w);
  float k=(vLit<0.?uLit:vLit)*(vLit>.5?1.:uDim);
  float on=mix(step(1.-k,h11(r*31.7+seed*5.)),k,far);
  float bar=mix(1.-.55*smoothstep(.07,.0,abs(f.x*cw)-.0)*(1.-far),1.,far);
  wGlow=mix(vec3(1.,.63,.27),mix(vec3(1.,.82,.52),vec3(.72,.95,.86),step(.88,r2)),r2*.8)*w*on*bar*(.55+.75*r2)*uWarm;
}else{
  vec2 e=vS.xz*.5-abs(vO.xz);float ed=min(e.x,e.y);
  float in_=smoothstep(.26,.34,ed);
  diffuseColor.rgb*=mix(1.04,.72+.14*vn(vW.xz*.8),in_);
  /* Letters are lit from the right edge of the word to the left. */
  float turn=.5-vIO.x/717.;
  float up=smoothstep(turn-.02,turn+.05,uName-h21(vIO.xz)*.09)*step(.5,vLit);
  wGlow=mix(vec3(1.,.44,.1),vec3(1.,.62,.24),h21(vIO.xz+9.))*up*(.62+1.15*h21(vIO.zx+3.))*mix(1.,.55,in_);
}
`;

type Lit = {
  /** Share of windows lit. */
  uLit: THREE.IUniform;
  uWarm: THREE.IUniform;
  /** 0 to 1: how much of the written name has its roofs lit. */
  uName?: THREE.IUniform;
  uDim?: THREE.IUniform;
};

export function facade(air: Air, uniforms: Lit, glass = "#2b3b4c") {
  return matte(air, {
    uniforms: { uName: { value: -9 }, uDim: { value: 1 }, ...uniforms, uGlass: { value: new THREE.Color(glass) } },
    vertHead: "varying vec3 vIO;varying float vLit;\n#ifdef USE_INSTANCING\nattribute float aLit;\n#endif",
    vert: /* glsl */ `
      #ifdef USE_INSTANCING
        vIO=instanceMatrix[3].xyz;vLit=aLit;
      #else
        vIO=vec3(0.);vLit=-1.;
      #endif`,
    head: FACADE_HEAD,
    albedo: FACADE,
    glow: "totalEmissiveRadiance+=wGlow;",
  });
}

export function houses(air: Air, list: HouseSpot[], uniforms: Lit, glass?: string) {
  const geo = standingBox();
  const lit = new Float32Array(list.length);
  const mesh = instances(
    geo,
    facade(air, uniforms, glass),
    list.map((s, i) => {
      lit[i] = s.lit ?? -1;
      return { m: trs([s.x, s.y, s.z], s.rot, [s.w, s.h, s.d]), c: s.c };
    }),
  );
  geo.setAttribute("aLit", new THREE.InstancedBufferAttribute(lit, 1));
  return mesh;
}

/** Roof furniture: water tanks, solar heaters and dishes. */
export function roofs(air: Air, list: HouseSpot[], seed: number, density = 0.75) {
  const r = rng(seed);
  const tanks: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const panels: { m: THREE.Matrix4 }[] = [];
  const huts: { m: THREE.Matrix4; c?: THREE.Color }[] = [];
  const white = new THREE.Color("#f1efe9");
  const black = new THREE.Color("#23272c");
  for (const s of list) {
    if (r() > density) continue;
    const top = s.y + s.h;
    const c = Math.cos(s.rot);
    const n = Math.sin(s.rot);
    const put = (lx: number, lz: number): [number, number, number] => [
      s.x + lx * c + lz * n,
      top,
      s.z - lx * n + lz * c,
    ];
    const sx = (r() - 0.5) * (s.w - 3);
    const sz = (r() - 0.5) * (s.d - 3);
    const count = 1 + Math.floor(r() * 3);
    for (let i = 0; i < count; i++) {
      tanks.push({
        m: trs(put(sx + i * 1.35 - 1, sz), 0, [0.58, 1.5 + r() * 0.3, 0.58]),
        c: r() < 0.24 ? black : white,
      });
    }
    if (r() < 0.45) panels.push({ m: trs(put(-sx * 0.7, -sz * 0.7), 0.4, [2, 0.08, 1.3], 0.7) });
    if (r() < 0.5) huts.push({ m: trs(put(-sx, sz * 0.4), s.rot, [2.6, 2.3, 2.8]), c: s.c });
  }
  const group = new THREE.Group();
  group.add(
    instances(new THREE.CylinderGeometry(1, 1, 1, 9).translate(0, 0.55, 0), matte(air), tanks),
    instances(standingBox(), matte(air, { color: "#22364d" }), panels),
    instances(standingBox(), matte(air), huts),
  );
  return group;
}

export type Terrain = (x: number, z: number) => number;

/** Fill hillsides with houses, terraced along the contours. */
export function settle(
  height: Terrain,
  area: { x0: number; x1: number; z0: number; z1: number },
  o: { seed: number; step?: number; keep?: (x: number, z: number, y: number) => number },
) {
  const r = rng(o.seed);
  const step = o.step ?? 9;
  const list: HouseSpot[] = [];
  const lamps: [number, number, number][] = [];
  for (let z = area.z0; z < area.z1; z += step) {
    for (let x = area.x0; x < area.x1; x += step) {
      const px = x + (r() - 0.5) * step * 0.55;
      const pz = z + (r() - 0.5) * step * 0.55;
      const y = height(px, pz);
      const keep = o.keep?.(px, pz, y) ?? 1;
      const roll = r();
      const contour = ((y % 15) + 15) % 15;
      const e = 2;
      const gx = height(px + e, pz) - height(px - e, pz);
      const gz = height(px, pz + e) - height(px, pz - e);
      const slope = Math.hypot(gx, gz) / (2 * e);
      if (contour < 1.9 && slope > 0.12) {
        if (r() < 0.5) lamps.push([px, y + 4.5, pz]);
        continue;
      }
      if (roll > keep) continue;
      const rot = slope > 0.08 ? Math.atan2(gx, gz) + (r() - 0.5) * 0.16 : Math.floor(r() * 4) * 0.4;
      const w = step * (0.72 + r() * 0.5);
      const d = step * (0.7 + r() * 0.35);
      const floors = 2 + Math.floor(r() * 3.4);
      const buried = slope * d * 0.6 + 1.5;
      const c = new THREE.Color(STONE[Math.floor(r() * STONE.length)]);
      c.offsetHSL(0, 0, (r() - 0.5) * 0.07);
      list.push({ x: px, y: y - buried, z: pz, w, h: floors * 3.2 + 0.8 + buried, d, rot, c });
    }
  }
  return { list, lamps };
}

export function streetLamps(air: Air, spots: [number, number, number][], seed: number) {
  const r = rng(seed);
  const pos: number[] = [];
  const colr: number[] = [];
  const size: number[] = [];
  for (const s of spots) {
    pos.push(...s);
    const cool = r() < 0.18;
    colr.push(...(cool ? [0.75, 0.9, 1] : [1, 0.62, 0.26]));
    size.push(1.4 + r() * 1.1);
  }
  return glowPoints(air, pos, colr, size);
}

/** A slim Ammani minaret with its green light. */
export function minaret(b: Builder, x: number, y: number, z: number, h: number) {
  const s = "#ece2cf";
  b.box(s, [x, y - 6, z], [3.4, h * 0.62 + 6, 3.4]);
  b.box("#d8c9ad", [x, y + h * 0.62, z], [4.8, 0.7, 4.8]);
  b.cyl(s, [x, y + h * 0.62, z], 1.35, 1.25, h * 0.2, 8);
  b.cyl("#d8c9ad", [x, y + h * 0.82, z], 1.9, 1.9, 0.5, 8);
  b.cyl(s, [x, y + h * 0.82, z], 1, 0.9, h * 0.08, 8);
  b.cyl("#8fa39a", [x, y + h * 0.9, z], 1.1, 0.02, h * 0.1, 8);
  return [x, y + h * 0.66, z] as [number, number, number];
}

export function trees(
  air: Air,
  spots: { x: number; y: number; z: number; s: number; tall?: boolean }[],
) {
  const cypress = new THREE.ConeGeometry(0.22, 1, 7).translate(0, 0.5, 0);
  const pine = new THREE.IcosahedronGeometry(0.5, 1).translate(0, 0.62, 0);
  const mat = matte(air, {
    flat: true,
    albedo: "diffuseColor.rgb*=.75+.5*vn(vO.xz*2.+vO.y);",
  });
  const c = new THREE.Color();
  const g = new THREE.Group();
  const of = (tall: boolean) =>
    spots
      .filter((s) => Boolean(s.tall) === tall)
      .map((s, i) => ({
        m: trs([s.x, s.y - 0.4, s.z], i * 1.7, [s.s, tall ? s.s * 1.15 : s.s * 0.85, s.s]),
        c: c.set(tall ? "#2f4a37" : "#4d6340").clone().offsetHSL(0, 0, ((i % 7) - 3) * 0.008),
      }));
  g.add(instances(cypress, mat, of(true)), instances(pine, mat, of(false)));
  return g;
}

/** Jordan's flag on the tall pole over the city; the cloth moves on the GPU. */
export function flag(air: Air, at: [number, number, number], height: number, size: number) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.9, height, 8).translate(0, height / 2, 0),
    matte(air, { color: "#d7dce0" }),
  );
  const cloth = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 2, size, 48, 12).translate(size, 0, 0),
    matte(air, {
      double: true,
      vertHead: "varying vec2 vF;",
      vert: /* glsl */ `
        vF=uv;float k=uv.x;
        transformed.z+=sin(k*8.-uTime*2.6+uv.y*1.4)*k*${(size * 0.13).toFixed(2)};
        transformed.y-=k*k*${(size * 0.12).toFixed(2)}+sin(k*5.-uTime*2.1)*k*${(size * 0.04).toFixed(2)};
        transformed.x-=k*k*${(size * 0.1).toFixed(2)};`,
      head: /* glsl */ `
        varying vec2 vF;
        float star7(vec2 p){float a=atan(p.x,p.y),n=6.2831853/7.;a=mod(a+n*.5,n)-n*.5;
          vec2 q=length(p)*vec2(cos(a),abs(sin(a)));
          vec2 A=vec2(1.,0.),B=.52*vec2(cos(n*.5),sin(n*.5));vec2 e=B-A,w=q-A;
          return e.x*w.y-e.y*w.x;}`,
      albedo: /* glsl */ `
        vec3 fc=vF.y>.6667?vec3(.02):vF.y>.3333?vec3(.95):vec3(0.,.24,.1);
        float tri=1.-vF.x*2.-abs(vF.y-.5)*2.;
        if(tri>0.){fc=vec3(.62,.02,.05);
          vec2 sp=(vec2(vF.x*2.,vF.y)-vec2(.36,.5))/.085;
          if(star7(sp)>0.) fc=vec3(.95);}
        diffuseColor.rgb=fc*(.78+.3*sin(vF.x*8.-uTime*2.6+vF.y*1.4));`,
    }),
  );
  cloth.position.y = height - size * 0.55;
  g.add(pole, cloth);
  g.position.set(...at);
  return g;
}
