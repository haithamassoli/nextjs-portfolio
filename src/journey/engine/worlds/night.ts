import * as THREE from "three";

import {
  Air,
  Builder,
  Rail,
  glowPoints,
  lerp,
  matte,
  noise2,
  rng,
  smooth,
  standingBox,
  trs,
  type Frame,
  type World,
} from "../kit";
import { houses, minaret, roofs, settle, streetLamps, trees, type HouseSpot } from "./city";
import { crescent, displayFont } from "./props";

const CELL = 6.4;
const COLS = 112;
const ROWS = 58;

/**
 * Which blocks of the city spell the name. The word is set in the display
 * face and read back one pixel per block, so the letters join correctly.
 */
function readName(font: string) {
  const S = 6;
  const c = document.createElement("canvas");
  c.width = COLS * S;
  c.height = ROWS * S;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.direction = "rtl";
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = `700 200px ${font}`;
  const m0 = g.measureText("هيثم");
  const w0 = m0.actualBoundingBoxLeft + m0.actualBoundingBoxRight;
  const h0 = m0.actualBoundingBoxAscent + m0.actualBoundingBoxDescent;
  const px = 200 * Math.min((c.width * 0.86) / w0, (c.height * 0.8) / h0);
  g.font = `700 ${px}px ${font}`;
  const m = g.measureText("هيثم");
  const x = c.width / 2 + (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2;
  const y = c.height / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  g.fillText("هيثم", x, y);
  const d = g.getImageData(0, 0, c.width, c.height).data;
  return (i: number, j: number) => {
    let a = 0;
    for (let v = 0; v < S; v++) for (let u = 0; u < S; u++) a += d[((j * S + v) * c.width + i * S + u) * 4 + 3];
    return a / (S * S * 255) > 0.5;
  };
}

export async function night(slugs: string[], dir: 1 | -1): Promise<World> {
  const font = await displayFont(700);
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#070d2a", mid: "#16266a", horizon: "#6a5486", sunCol: "#8fa4ff", sun: [0.45, 0.5, -0.8], glow: 0.14, air: "#2a3270", fog: 0.0019, key: "#9db2ff", keyI: 1.3, up: "#41579f", down: "#3a2a4a", fillI: 1.3, stars: 1.2 }],
      [1, { zenith: "#060b22", mid: "#0f1b48", horizon: "#2f3570", sunCol: "#8fa4ff", sun: [0.45, 0.5, -0.8], glow: 0.12, air: "#141c42", fog: 0.0009, key: "#8ea6ff", keyI: 0.7, up: "#2c3f85", down: "#1a1832", fillI: 0.95, stars: 1 }],
    ],
    { disc: 0 },
  );

  const inName = readName(font);
  const r = rng(2026);
  const list: HouseSpot[] = [];
  const named: HouseSpot[] = [];
  const X0 = (-COLS * CELL) / 2;
  const Z0 = (-ROWS * CELL) / 2;
  const flat = (x: number, z: number) => {
    const d = Math.max(Math.abs(x) - 372, Math.abs(z) - 196, 0);
    const rise = Math.min(1, d / 120);
    const hill = (cx: number, cz: number, a: number, w: number) => a * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / (w * w));
    return Math.min(46, d * 0.3) + rise * (hill(-260, -420, 120, 150) + hill(80, -520, 150, 190) + hill(380, -400, 110, 140) + hill(-520, -60, 120, 150) + hill(540, 0, 110, 160)) + (noise2(x * 0.015, z * 0.015) - 0.5) * 18 * Math.min(1, d / 40);
  };
  for (let j = 0; j < ROWS; j++) {
    for (let i = 0; i < COLS; i++) {
      const on = inName(i, j);
      // Lanes run between the blocks outside the letters, as they do.
      if (!on && (i % 9 === 4 || j % 8 === 3 || r() < 0.12)) continue;
      const w = CELL * (on ? 0.97 : 0.8 + r() * 0.16);
      const spot: HouseSpot = {
        x: X0 + (i + 0.5) * CELL,
        z: Z0 + (j + 0.5) * CELL,
        y: -1,
        w,
        d: w,
        h: on ? 12 + Math.floor(r() * 3) * 3.2 : 5 + Math.floor(r() * 3) * 3.2,
        rot: 0,
        c: new THREE.Color(on ? "#e9dabd" : "#cdbfa8").offsetHSL(0, 0, (r() - 0.5) * 0.06),
        lit: on ? 0.62 : 0.16 + r() * 0.3,
      };
      (on ? named : list).push(spot);
    }
  }

  const uName = { value: 0 };
  const lit = { uLit: { value: 0.3 }, uWarm: { value: 1.9 }, uDim: { value: 1 } };
  const block = houses(air, [...list, ...named], { ...lit, uName }, "#0d1730");
  scene.add(block);
  scene.add(roofs(air, list.filter((_, i) => i % 2 === 0), 12, 0.7));

  const { list: around, lamps } = settle(flat, { x0: -640, x1: 640, z0: -560, z1: 430 }, { seed: 5, step: 11.5, keep: (x, z) => (Math.abs(x) < 366 && Math.abs(z) < 190 ? 0 : 0.86) });
  scene.add(houses(air, around, lit, "#0d1730"));
  const extra: [number, number, number][] = [...lamps];
  for (let i = 4; i < COLS; i += 9) {
    for (let j = 1; j < ROWS; j += 3) if (!inName(i, j)) extra.push([X0 + (i + 0.5) * CELL, 5, Z0 + j * CELL]);
  }
  const street = streetLamps(air, extra, 6);
  scene.add(street.points);

  const land = new THREE.PlaneGeometry(3000, 3000, 150, 150).rotateX(-Math.PI / 2).translate(0, 0, -60);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setY(i, flat(lp.getX(i), lp.getZ(i)) - 0.8);
  land.computeVertexNormals();
  scene.add(new THREE.Mesh(land, matte(air, { color: "#6d6572", albedo: "diffuseColor.rgb*=.7+.4*fbm(vW.xz*.05);" })));

  const b = new Builder();
  const lights = [
    minaret(b, -396, flat(-396, -150), -150, 46),
    minaret(b, 402, flat(402, 40), 40, 48),
    minaret(b, 150, flat(150, -260), -260, 46),
    minaret(b, -180, flat(-180, -290), -290, 52),
    minaret(b, 300, flat(300, 250), 250, 40),
    minaret(b, -260, flat(-260, 262), 262, 40),
  ];
  scene.add(new THREE.Mesh(b.build(), matte(air, { vertexColors: true })));
  const g = lights.flat();
  scene.add(
    glowPoints(air, [...g, ...g], lights.concat(lights).flatMap(() => [0.16, 1, 0.52]), [...lights.map(() => 7), ...lights.map(() => 20)], { twinkle: 0.05, max: 150 }).points,
  );
  scene.add(
    trees(
      air,
      Array.from({ length: 260 }, () => {
        const x = (r() - 0.5) * 1000;
        const z = -420 + r() * 760;
        return { x, y: flat(x, z), z, s: 6 + r() * 6, tall: r() < 0.6 };
      }).filter((t) => Math.abs(t.x) > 372 || Math.abs(t.z) > 196),
    ),
  );

  /* Headlights along the lanes. */
  const cars = 190;
  const cp = new Float32Array(cars * 3);
  const ca = new Float32Array(cars * 4);
  for (let i = 0; i < cars; i++) {
    const across = r() < 0.5;
    const lane = across
      ? Z0 + (Math.floor(r() * 7) * 8 + 3.5) * CELL
      : X0 + (Math.floor(r() * 12) * 9 + 4.5) * CELL;
    ca.set([across ? 1 : 0, lane + (r() < 0.5 ? 1.2 : -1.2), r(), (r() < 0.5 ? 1 : -1) * (0.012 + r() * 0.02)], i * 4);
  }
  const cg = new THREE.BufferGeometry();
  cg.setAttribute("position", new THREE.BufferAttribute(cp, 3));
  cg.setAttribute("aCar", new THREE.BufferAttribute(ca, 4));
  const traffic = new THREE.Points(
    cg,
    new THREE.ShaderMaterial({
      uniforms: { uTime: air.u.uTime, uFog: air.u.uFog },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `attribute vec4 aCar;varying vec3 vC;uniform float uTime,uFog;
        void main(){float k=fract(aCar.z+uTime*aCar.w)*2.-1.;
          vec3 p=aCar.x>.5?vec3(k*${((COLS * CELL) / 2).toFixed(1)},1.2,aCar.y):vec3(aCar.y,1.2,k*${((ROWS * CELL) / 2).toFixed(1)});
          vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;
          gl_PointSize=clamp(1500./d,1.5,14.);
          vC=(aCar.w>0.?vec3(1.,.93,.78):vec3(1.,.16,.09))*exp(-pow(d*uFog,1.5))*smoothstep(1.,.9,abs(k));}`,
      fragmentShader: "varying vec3 vC;void main(){float q=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vC*max(0.,exp(-q*q*4.)-.018)*1.7,1.);}",
    }),
  );
  traffic.frustumCulled = false;
  traffic.renderOrder = 20;
  scene.add(traffic);

  /* Every project has an address. Point at one and its roof answers. */
  const home = new Map<string, HouseSpot>();
  // On the side of the picture that the list of names leaves open.
  const open = named.filter((h) => h.x * dir > -10 && h.z > -90);
  slugs.forEach((slug, i) => home.set(slug, open[Math.floor(((i + 0.5) / slugs.length) * open.length)]));
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.4, 2.4, 1, 20, 1, true).translate(0, 0.5, 0),
    new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 } },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: "varying vec2 vU;uniform float uOn;void main(){gl_FragColor=vec4(vec3(.35,1.,.68)*pow(1.-vU.y,1.6)*uOn*1.5,1.);}",
    }),
  );
  beam.scale.y = 130;
  beam.renderOrder = 22;
  beam.frustumCulled = false;
  scene.add(beam);
  const marker = new THREE.Mesh(standingBox(), matte(air, { glow: "totalEmissiveRadiance+=vec3(.35,1.,.68)*1.6;" }));
  marker.applyMatrix4(trs([0, 0, 0], 0, [CELL, 0.6, CELL]));
  scene.add(marker);
  scene.add(crescent(air, [-150, 250, -620], 74));
  let glow = 0;

  const rail = new Rail(
    [
      { at: -0.5, pos: [-60, 88, 336], look: [0, 70, -80], fov: 44 },
      { at: 0, pos: [-20, 78, 292], look: [-10, 52, -80], fov: 44 },
      { at: 1, pos: [40, 104, 262], look: [0, 14, -40], fov: 44 },
      { at: 1.5, pos: [0, 380, 220], look: [0, 0, 4], fov: 44 },
      { at: 2, pos: [0, 700, 70], look: [0, 0, 1], fov: 44 },
      { at: 2.5, pos: [0, 700, 40], look: [0, 0, 1], fov: 44 },
    ],
    [
      { at: -0.5, pos: [-60, 88, 336], look: [0, 70, -80], fov: 44 },
      { at: 0, pos: [-20, 78, 292], look: [-10, 52, -80], fov: 44 },
      { at: 1, pos: [40, 110, 262], look: [0, 14, -40], fov: 44 },
      { at: 1.5, pos: [0, 560, 260], look: [0, 0, 4], fov: 44 },
      { at: 2, pos: [0, 1090, 90], look: [0, 0, 1], fov: 44 },
      { at: 2.5, pos: [0, 1090, 60], look: [0, 0, 1], fov: 44 },
    ],
  );

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.12,
    bloom: 0.85,
    update(f: Frame) {
      air.update(f.p, f.t);
      const top = smooth(1.05, 1.7, f.s);
      // A tall screen needs more height to fit the word, and clearer air.
      if (f.aspect < 1) air.u.uFog.value *= lerp(1, 0.5, top);
      rail.update(f.s, f, f.aspect < 1 ? lerp(0.3, 0.12, top) : lerp(0.22, 0, top), f.aspect < 1 ? 0 : top * 0.1);
      // Lights come on in reading order: right to left.
      uName.value = smooth(1.05, 1.85, f.s) * 1.25;
      lit.uDim.value = lerp(1, 0.22, smooth(1.05, 1.7, f.s));
      street.uniforms.uOn.value = lerp(1.25, 0.35, smooth(1.1, 1.8, f.s));
      const at = f.focus ? home.get(f.focus) : undefined;
      if (at) {
        beam.position.set(at.x, at.y + at.h, at.z);
        marker.position.set(at.x, at.y + at.h, at.z);
      }
      glow = lerp(glow, at ? 1 : 0, 1 - Math.exp(-(f.dt || 0.016) * 9));
      (beam.material as THREE.ShaderMaterial).uniforms.uOn.value = glow;
      marker.visible = beam.visible = glow > 0.01;
    },
  };
}
