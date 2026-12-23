import * as THREE from "three";

import {
  Air,
  Rail,
  canvasTexture,
  glowPoints,
  lerp,
  matte,
  noise2,
  rng,
  smooth,
  type Frame,
  type World,
} from "../kit";
import { crescent, displayFont } from "./props";

/** Dunes with a long windward back and a sharp fall on the other side. */
const dune = (x: number, z: number) => {
  const warp = noise2(x * 0.008 + 3, z * 0.007) * 2.1;
  const u = x * 0.0052 + z * 0.0098 + warp;
  const f = u - Math.floor(u);
  const crest = f < 0.74 ? Math.pow(f / 0.74, 1.35) : 1 - smooth(0.74, 1, f);
  const big = noise2(x * 0.006 + 40, z * 0.006 + 9);
  return crest * (7 + big * 24) + big * 10 + (noise2(x * 0.05, z * 0.05) - 0.5) * 0.9;
};

export type SkyData = {
  groups: { name: string; items: string[] }[];
  /** GitHub's year, 0 to 4 per day, oldest first. */
  days: number[];
  rtl: boolean;
  portrait: boolean;
};

const R = 420;
/** Where the camera ends up looking, in degrees above the horizon. */
const END_ALT = 62;
/** A point on the sky, by compass angle and height in degrees. */
const onSky = (az: number, alt: number, r = R) => {
  const a = THREE.MathUtils.degToRad(az);
  const h = THREE.MathUtils.degToRad(alt);
  return new THREE.Vector3(Math.sin(a) * Math.cos(h) * r, Math.sin(h) * r, -Math.cos(a) * Math.cos(h) * r);
};

export async function dunes(data: SkyData): Promise<World> {
  const font = await displayFont(600);
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#1b2458", mid: "#7c4a7a", horizon: "#f39a63", sunCol: "#ff7d42", sun: [-1, 0.13, -0.55], glow: 0.9, air: "#c0705f", fog: 0.0013, key: "#ffa066", keyI: 3.6, keyDir: [-1, 0.44, 0.12], up: "#a08cd0", down: "#b0544a", fillI: 1.5, stars: 0.35, cloud: 0.5 }],
      [0.42, { zenith: "#0f1a45", mid: "#3d3a78", horizon: "#b9606c", sunCol: "#ff7a50", sun: [-1, 0.07, -0.55], glow: 0.5, air: "#75507c", fog: 0.0014, key: "#e98b86", keyI: 2.2, keyDir: [-1, 0.42, 0.1], up: "#7378c4", down: "#7a4358", fillI: 1.35, stars: 0.8, cloud: 0.2 }],
      [1, { zenith: "#070d28", mid: "#14235a", horizon: "#4b4a86", sunCol: "#ff7a50", sun: [-1, 0.02, -0.55], glow: 0.1, air: "#2a3263", fog: 0.0017, key: "#93a9ff", keyI: 0.6, up: "#3f55a8", down: "#2b2145", fillI: 0.95, stars: 1.1 }],
    ],
    { disc: 0 },
  );

  const g = new THREE.PlaneGeometry(900, 900, 340, 340).rotateX(-Math.PI / 2).translate(0, 0, -250);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, dune(p.getX(i), p.getZ(i)));
  g.computeVertexNormals();
  scene.add(
    new THREE.Mesh(
      g,
      matte(air, {
        color: "#e58a5c",
        albedo: "diffuseColor.rgb*=.84+.24*fbm(vW.xz*.05)+.1*vn(vW.xz*3.);",
        glow: /* glsl */ `
          /* Wind ripples, only as fine as the pixels can hold. */
          float wp=fbm(vW.xz*.09)*9.;float ph=vW.x*2.1+vW.z*4.4+wp;
          float fade=1.-smoothstep(.25,1.4,fwidth(ph));
          vec3 rp=normalize(vec3(2.1,0.,4.4))*cos(ph)*.3*fade;
          normal=normalize(normal-(viewMatrix*vec4(rp,0.)).xyz);`,
      }),
    ),
  );

  /* Sandstone mountains, fluted by the same wind. */
  const rock = matte(air, {
    color: "#c06a50",
    albedo: /* glsl */ `
      float b=vn(vec2(vW.y*.22+fbm(vW.xz*.02)*3.,4.));
      diffuseColor.rgb*=mix(.74,1.24,b)*(.72+.5*fbm(vec2((vW.x+vW.z)*.3,vW.y*.07)));`,
  });
  const jebel = (x: number, z: number, w: number, h: number, seed: number) => {
    const c = new THREE.CylinderGeometry(1, 1, 1, 160, 34).translate(0, 0.5, 0);
    const q = c.attributes.position;
    for (let i = 0; i < q.count; i++) {
      const y = q.getY(i);
      const a = Math.atan2(q.getZ(i), q.getX(i));
      const rad = Math.hypot(q.getX(i), q.getZ(i));
      const cx = Math.cos(a);
      const cz = Math.sin(a);
      const form = 0.6 + noise2(cx * 1.7 + seed * 3, cz * 1.7 + seed) * 0.95;
      // Deep gullies between buttresses, then finer cracks.
      const gully = Math.abs(noise2(cx * 5 + seed, cz * 5 + 7) - 0.5) * 2;
      const crack = Math.abs(noise2(cx * 15 + seed * 2, cz * 15 + y * 0.8) - 0.5) * 2;
      const talus = Math.pow(Math.max(0, 1 - y / 0.3), 1.6) * 0.42;
      const step = (noise2(Math.floor(y * 7 + gully * 2) * 5.1, seed) - 0.5) * 0.09;
      const k = rad * w * form * (0.74 + gully * 0.26 + crack * 0.09 + talus + step - y * 0.1);
      const crown = noise2(cx * 2.6 * rad + seed * 5, cz * 2.6 * rad) * 0.42 + noise2(cx * 8 * rad, cz * 8 * rad + seed) * 0.12;
      const up = y > 0.55 ? 1 - crown * ((y - 0.55) / 0.45) * 0.9 : 1;
      q.setXYZ(i, cx * k, y * up * h, cz * k * 0.75);
    }
    c.computeVertexNormals();
    const m = new THREE.Mesh(c, rock);
    m.position.set(x, -4, z);
    scene.add(m);
  };
  jebel(-190, -330, 82, 128, 1);
  jebel(-70, -470, 70, 104, 5);
  jebel(150, -300, 74, 118, 9);
  jebel(255, -430, 96, 150, 14);
  jebel(60, -560, 96, 120, 21);
  jebel(-330, -480, 120, 170, 33);
  jebel(-300, -160, 60, 90, 41);

  /* A new moon, low in the west after sunset. */
  const sky = new THREE.Group();
  sky.add(crescent(air, onSky(-17, 22).toArray() as [number, number, number], 46));

  /* A year of commits: one star a day, seven to a week, as bright as the day. */
  const pos: number[] = [];
  const colr: number[] = [];
  const size: number[] = [];
  const r = rng(99);
  const weeks = Math.ceil(data.days.length / 7);
  data.days.forEach((level, i) => {
    const w = Math.floor(i / 7) / Math.max(1, weeks - 1);
    const t = data.rtl ? 1 - w : w;
    const az = lerp(-64, 64, t);
    const arc = Math.sin(t * Math.PI);
    const alt = 14 + arc * 20 + ((i % 7) - 3) * 1.5 + (r() - 0.5) * 0.8;
    const v = onSky(az + (r() - 0.5) * 0.9, alt);
    pos.push(v.x, v.y, v.z);
    const k = level / 4;
    const warm = new THREE.Color("#8fa6e8").lerp(new THREE.Color("#ffd9a0"), k);
    colr.push(warm.r, warm.g, warm.b);
    size.push(level === 0 ? 0.9 : 1.8 + k * 4.4);
  });
  const year = glowPoints(air, pos, colr, size, { twinkle: 0.3, max: 40 });
  sky.add(year.points);

  /* The toolbox, drawn as constellations higher up. They are laid out on the
     picture the last camera takes, so every name lands clear of the words. */
  type Group = {
    stars: ReturnType<typeof glowPoints>;
    line: THREE.LineBasicMaterial;
    names: THREE.SpriteMaterial[];
    /** 1 while it is chosen, 0 while another one is, 0.5 at rest. */
    lit: number;
  };
  const HUES = ["#ffd9a0", "#9fd8ff", "#ffb09a", "#a9f0cf", "#d9b8ff", "#fff0b8", "#9fb8ff", "#ffc4d6"];
  const view = onSky(0, END_ALT, 1);
  const right = new THREE.Vector3(1, 0, 0);
  const upward = new THREE.Vector3().crossVectors(right, view).normalize();
  const tanV = Math.tan(THREE.MathUtils.degToRad(29));
  const tanH = data.portrait ? tanV : tanV * 1.6;
  /** -1 to 1 across and up the final frame. */
  const inFrame = (x: number, y: number) =>
    view.clone().addScaledVector(right, x * tanH).addScaledVector(upward, y * tanV).normalize().multiplyScalar(R);
  const cols = data.portrait ? 1 : 2;
  const rows = Math.ceil(data.groups.length / cols);
  const text = 18;
  const groups = data.groups.map((group, k): Group => {
    const spos: number[] = [];
    const scol: number[] = [];
    const ssize: number[] = [];
    const lines: number[] = [];
    const names: THREE.SpriteMaterial[] = [];
    const c = cols === 1 ? 0 : data.rtl ? 1 - (k % 2) : k % 2;
    const cx = cols === 1 ? 0 : data.rtl ? (c ? 0.18 : -0.44) : c ? 0.42 : -0.2;
    const cy = (data.portrait ? 1.25 : 0.86) - ((Math.floor(k / cols) + 0.5) / rows) * (data.portrait ? 2.1 : 1.76);
    const hue = new THREE.Color(HUES[k % HUES.length]);
    const n = group.items.length;
    // Neighbours meet end to start, so their names take turns above and below.
    const beside = c ? data.groups[data.rtl ? k + 1 : k - 1] : undefined;
    const flip = beside && beside.items.length % 2 ? 1 : 0;
    let before: THREE.Vector3 | null = null;
    group.items.forEach((name, i) => {
      const t = n === 1 ? 0.5 : i / (n - 1);
      const zig = (i + flip) % 2 ? 1 : -1;
      const v = inFrame(cx + (t - 0.5) * (cols === 1 ? 1.5 : 0.48), cy + zig * (0.035 + r() * 0.045) + (r() - 0.5) * 0.04);
      spos.push(v.x, v.y, v.z);
      scol.push(hue.r, hue.g, hue.b);
      ssize.push(5 + r() * 5);
      if (before) lines.push(...before.toArray(), ...v.toArray());
      before = v;
      // On a phone the words cover this part of the sky and say the names.
      if (data.portrait) return;
      const tex = canvasTexture(512, 80, (g2) => {
        g2.font = `500 46px ${font}`;
        g2.textAlign = "center";
        g2.textBaseline = "middle";
        g2.fillStyle = "#fff";
        g2.direction = "ltr";
        g2.fillText(name, 256, 42, 500);
      });
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: hue.clone().lerp(new THREE.Color("#fff"), 0.6) }));
      s.position.copy(v).addScaledVector(upward, zig * 15);
      s.scale.set(text * 4, (text * 4 * 80) / 512, 1);
      s.renderOrder = 30;
      names.push(s.material);
      sky.add(s);
    });
    const stars = glowPoints(air, spos, scol, ssize, { twinkle: 0.18, max: 60 });
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(lines, 3));
    const line = new THREE.LineBasicMaterial({ color: "#b9c8ff", transparent: true, opacity: 0, depthWrite: false });
    const web = new THREE.LineSegments(lg, line);
    web.renderOrder = 25;
    sky.add(stars.points, web);
    return { stars, line, names, lit: 0.5 };
  });
  scene.add(sky);

  const eye = dune(0, 70) + 16;
  const far = (alt: number, y: number, z: number): [number, number, number] => {
    const v = onSky(0, alt, 200);
    return [v.x, y + v.y, z + v.z];
  };
  const rail = new Rail([
    { at: -0.5, pos: [-40, eye + 18, 112], look: [-26, eye - 8, -60], fov: 44 },
    { at: 0, pos: [-28, eye + 11, 92], look: [-24, eye - 4, -70], fov: 44 },
    { at: 1, pos: [-6, eye + 15, 52], look: [-14, eye + 5, -90], fov: 46 },
    { at: 1.5, pos: [0, eye + 9, 30], look: far(32, eye + 2, 30), fov: 53 },
    { at: 2, pos: [0, eye + 2, 24], look: far(END_ALT, eye + 2, 24), fov: 58 },
    { at: 2.45, pos: [0, eye + 2, 22], look: far(END_ALT - 8, eye + 2, 22), fov: 58 },
    { at: 3, pos: [0, eye + 2, 18], look: far(27, eye + 2, 18), fov: 60 },
    { at: 3.5, pos: [0, eye + 9, 8], look: far(24, eye + 9, 8), fov: 60 },
  ]);

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.06,
    bloom: 0.7,
    update(f: Frame) {
      air.update(f.p, f.t);
      rail.update(f.s, f, f.aspect < 1 ? 0.2 : lerp(0.2, 0.3, smooth(1, 2, f.s)));
      sky.position.copy(rail.camera.position);
      const a = smooth(1.1, 1.8, f.s);
      year.uniforms.uOn.value = 0.12 + smooth(1, 2, f.s) * 0.88;
      const hot = f.focus?.startsWith("group:") ? Number(f.focus.slice(6)) : -1;
      const ease = 1 - Math.exp(-(f.dt || 0.05) * 7);
      const words = a * (1 - smooth(2.4, 2.9, f.s) * 0.7);
      groups.forEach((g, k) => {
        g.lit = lerp(g.lit, hot < 0 ? 0.5 : k === hot ? 1 : 0, ease);
        // From the quietest, through the resting state, to the chosen one.
        const mix = (low: number, rest: number, high: number) =>
          g.lit < 0.5 ? lerp(low, rest, g.lit * 2) : lerp(rest, high, g.lit * 2 - 1);
        g.stars.uniforms.uOn.value = a * mix(0.3, 1, 1.9);
        g.line.opacity = a * mix(0.08, 0.3, 0.95);
        for (const m of g.names) m.opacity = words * mix(0.22, 0.82, 1);
      });
    },
  };
}
