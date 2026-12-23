import * as THREE from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";

import {
  Air,
  NOISE,
  Rail,
  instances,
  lerp,
  matte,
  noise2,
  rng,
  smooth,
  trs,
  type Frame,
  type Key,
  type World,
} from "../kit";
import { slab } from "./props";

const GAP = 19;
const W = 9.6;
const H = 6;

/** How far off the path each page stands. */
const pageX = (i: number) => (i % 2 ? 6.6 : 5.4);

const WATER = {
  name: "StillWater",
  uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;
    void main(){vR=textureMatrix*vec4(position,1.);vW=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;uniform vec3 color;varying vec4 vR;varying vec3 vW;
    uniform vec3 uZenith,uMid,uHorizon,uSunCol,uSun;uniform float uGlow,uTime;
    ${NOISE}
    vec2 slope(vec2 p,float t){
      vec2 e=vec2(.08,0.);
      #define HH(q) (vn((q)*vec2(.55,1.5)+vec2(t*.22,t*.1))*.6+vn((q)*vec2(1.7,3.8)-vec2(t*.3,-t*.14))*.25+vn((q)*vec2(5.,9.)+t*.5)*.08)
      float h=HH(p);return vec2(HH(p+e.xy)-h,HH(p+e.yx)-h)/e.x;}
    void main(){
      vec3 v=cameraPosition-vW;float d=length(v);v/=d;
      float calm=1./(1.+d*.035);
      vec2 n=slope(vW.xz,uTime)*(.05+.16*calm);
      vec3 N=normalize(vec3(-n.x,1.,-n.y));
      vec2 uv=vR.xy/vR.w;
      uv+=vec2(n.x*.32,abs(n.y)*.55+n.y*.2)*mix(.35,1.,calm);
      vec3 r=vec3(0.);
      /* A few taps down the column: still water smears, it does not blur. */
      for(int i=0;i<4;i++) r+=texture2D(tDiffuse,clamp(uv+vec2(0.,float(i)*.0035*(1.-calm*.5)),.001,.999)).rgb;
      r*=.25;
      float f=.06+.94*pow(1.-max(dot(N,v),0.),3.4);
      vec3 deep=mix(vec3(.015,.075,.1),uMid*.16,.4);
      vec3 c=mix(deep,r,clamp(f*1.05,0.,1.));
      vec3 h=normalize(v+uSun);
      c+=uSunCol*pow(max(dot(N,h),0.),420.)*7.*uGlow*(.3+vn(vW.xz*5.+uTime));
      c=mix(c,uHorizon*.92,1.-exp(-pow(d*.0011,2.)));
      gl_FragColor=vec4(c,1.);
    }`,
};

export async function sea(dir: 1 | -1, items: { slug: string; image: string }[], coarse: boolean): Promise<World> {
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#3a6fa8", mid: "#e9b48a", horizon: "#ffd49a", sunCol: "#ffc37a", sun: [-0.16 * dir, 0.13, -1], glow: 0.9, air: "#e8b48c", fog: 0.00125, key: "#ffcf96", keyI: 2.2, up: "#b8c4e0", down: "#c9906a", fillI: 1.4, cloud: 0.75 }],
      [0.5, { zenith: "#2f4f8e", mid: "#e58a72", horizon: "#ffb06a", sunCol: "#ff9a55", sun: [-0.16 * dir, 0.045, -1], glow: 1.1, air: "#d98a78", fog: 0.0013, key: "#ff9f66", keyI: 1.8, up: "#9a9fd4", down: "#a8685c", fillI: 1.25, cloud: 0.9 }],
      [1, { zenith: "#1d2a5e", mid: "#8c4f7c", horizon: "#f0825a", sunCol: "#ff7a45", sun: [-0.16 * dir, -0.03, -1], glow: 0.8, air: "#a0607e", fog: 0.0014, key: "#c878a0", keyI: 0.9, up: "#7a78bc", down: "#6e4660", fillI: 1.15, stars: 0.35, cloud: 0.8 }],
    ],
    {},
  );

  const water = new Reflector(new THREE.PlaneGeometry(2600, 2600), {
    shader: WATER,
    textureWidth: coarse ? 512 : 1024,
    textureHeight: coarse ? 512 : 1024,
    multisample: coarse ? 0 : 4,
    clipBias: 0.002,
  });
  const wu = (water.material as THREE.ShaderMaterial).uniforms;
  for (const k of ["uZenith", "uMid", "uHorizon", "uSunCol", "uSun", "uGlow", "uTime"] as const) wu[k] = air.u[k];
  water.rotation.x = -Math.PI / 2;
  water.position.z = -300;
  scene.add(water);

  /* The far shore, three ridges deep. */
  for (const [z, h, seed, c] of [
    [-820, 95, 3, "#6f5a63"],
    [-1050, 150, 8, "#7d6470"],
    [-1300, 215, 15, "#8a7080"],
  ] as const) {
    const g = new THREE.PlaneGeometry(3000, 1, 260, 5).translate(0, 0.5, 0);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      const y = p.getY(i);
      const ridge = noise2(x * 0.0042 + seed, seed) * 0.62 + noise2(x * 0.014, seed * 2) * 0.26 + noise2(x * 0.05, seed) * 0.12;
      p.setY(i, y * ridge * h - 1);
      p.setZ(i, (1 - y) * 120 + noise2(x * 0.03, y * 4) * 30);
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, matte(air, { color: c, flat: true }));
    m.position.z = z;
    scene.add(m);
  }

  /* Salt grows out of the shallows in rings and stools. */
  const r = rng(31);
  const salt: { m: THREE.Matrix4; c: THREE.Color }[] = [];
  const clumps: [number, number, number][] = [];
  const n = items.length;
  for (let i = 0; i < n * 2 + 8; i++) {
    const s = r() < 0.62 ? 1 : -1;
    clumps.push([dir * s * (s > 0 ? 9 + r() * 16 : 8 + r() * 14), 6 - (i / (n * 2 + 8)) * (n + 2.5) * GAP, 1 + r() * 2.2]);
  }
  for (const [x, z, s] of clumps) {
    const k = 12 + Math.floor(r() * 14);
    for (let i = 0; i < k; i++) {
      const a = r() * 6.28;
      const q = Math.sqrt(r()) * s;
      const w = (0.35 + r() * 0.75) * (1.2 - q / (s * 1.6));
      const hgt = (0.16 + r() * 0.32) * (1.35 - q / s) * s * 0.55;
      salt.push({
        m: trs([x + Math.cos(a) * q, hgt * 0.35 - 0.05, z + Math.sin(a) * q * 0.8], r() * 6, [w, hgt, w]),
        c: new THREE.Color("#fbf4ec").offsetHSL(0, 0, -r() * 0.06),
      });
    }
  }
  const blob = new THREE.IcosahedronGeometry(1, 3);
  const bp = blob.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(bp, i);
    const k = 0.86 + noise2(v.x * 3 + 5, v.z * 3 + v.y * 2) * 0.3;
    bp.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  blob.computeVertexNormals();
  scene.add(instances(blob, matte(air, { albedo: "diffuseColor.rgb*=.86+.22*vn(vW.xz*9.);", glow: "totalEmissiveRadiance+=diffuseColor.rgb*uHorizon*.12;" }), salt));

  /* Pages stand on the water like sails. */
  const pages = items.map((it, i) => {
    const { group, lift } = slab(air, it.slug, it.image, { w: W, h: H, r: 0.22, depth: 0.14, rim: 0.1, body: "#f4ece0", gain: 0.88 });
    const z = -(i + 1) * GAP;
    group.position.set(dir * pageX(i), 0.55, z);
    group.rotation.y = -dir * (0.2 + (i % 2) * 0.12);
    scene.add(group);
    return { slug: it.slug, group, lift, on: 0, i, z };
  });

  /* Glide up to a page, then swing wide around its edge to the next. */
  const end = -(n + 1) * GAP;
  const path = (tall: boolean): Key[] => {
    const back = tall ? 15.5 : 13;
    const keys: Key[] = [
      { at: -0.5, pos: [0, 6.4, 22], look: [-dir * 2, 6.6, -60], fov: 44 },
      { at: 0, pos: [-dir, 4.8, 13], look: [-dir * 2, 5, -60], fov: 44 },
    ];
    pages.forEach((q, i) => {
      const x = pageX(i);
      const here = i + 1;
      keys.push({ at: here, pos: [dir * (tall ? x - 1 : x - 3.6), 2.9 + Math.sin(i) * 0.3, q.z + back], look: [dir * (tall ? x : x - 1.6), 3.5, q.z], fov: 44 });
      keys.push({ at: here + (i < n - 1 ? 0.56 : 0.3), pos: [-dir * 3.6, 3.1, q.z + 1.5], look: [dir * 1.6, 3.6, q.z - 22], fov: 45 });
    });
    keys.push({ at: n + 0.5, pos: [0, 7.5, end + 4], look: [-dir * 6, 8.5, end - 70], fov: 46 });
    return keys;
  };
  const rail = new Rail(path(false), path(true));

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.02,
    bloom: 0.55,
    picks: pages.map((q) => q.group),
    update(f: Frame) {
      air.update(f.p, f.t);
      rail.update(f.s, f, 0.3);
      for (const q of pages) {
        q.on = lerp(q.on, f.focus === q.slug ? 1 : 0, 1 - Math.exp(-(f.dt || 0.016) * 8));
        q.lift.value = q.on * 0.7;
        const near = smooth(46, 20, Math.abs(rail.camera.position.z - q.z));
        q.group.position.y = 0.42 + q.on * 0.35 + (f.reduced ? 0 : Math.sin(f.t * 0.7 + q.i * 1.9) * 0.09) - (1 - near) * 0.25;
        q.group.rotation.z = f.reduced ? 0 : Math.sin(f.t * 0.5 + q.i) * 0.006;
      }
    },
  };
}
