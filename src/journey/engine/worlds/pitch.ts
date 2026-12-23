import * as THREE from "three";

import {
  Air,
  Builder,
  Rail,
  lerp,
  matte,
  noise2,
  rng,
  smooth,
  type Frame,
  type World,
} from "../kit";
import { houses, roofs, settle, trees } from "./city";
import { slab } from "./props";

/** Eleven apps in a 4-3-3. x across the pitch, z towards our own goal. */
export const LINEUP: { slug: string; x: number; z: number }[] = [
  { slug: "eecommittee", x: 0, z: 45 },
  { slug: "marafiq-plus", x: -25, z: 25 },
  { slug: "sawt", x: -8.6, z: 28 },
  { slug: "discover-ajloun", x: 8.6, z: 28 },
  { slug: "rooh-al-jouf", x: 25, z: 25 },
  { slug: "tawsilah-abshir", x: -17.5, z: 5 },
  { slug: "majalis", x: 0, z: 9 },
  { slug: "khatwa", x: 17.5, z: 5 },
  { slug: "recruiter-connector", x: -21, z: -17 },
  { slug: "malabji", x: 0, z: -21 },
  { slug: "kheir", x: 21, z: -17 },
];
const W = 7;
const H = 15.2;

export async function pitch(): Promise<World> {
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#2a86d6", mid: "#7cc4f0", horizon: "#dff1f7", sunCol: "#ffffff", sun: [0.24, 1, 0.3], glow: 0.2, fog: 0.0019, key: "#fff6e2", keyI: 3.1, up: "#bfe3ff", down: "#7fa06a", fillI: 1.5, cloud: 0.6 }],
      [1, { zenith: "#2a80cc", mid: "#7cc0ea", horizon: "#e6f0ec", sunCol: "#fffaf0", sun: [0.4, 0.9, 0.36], glow: 0.25, fog: 0.0021, key: "#fff1d8", keyI: 3.1, up: "#bfe3ff", down: "#8aa06e", fillI: 1.4, cloud: 0.7 }],
    ],
    { shadow: 2048, reach: 66 },
  );

  /* The grass is one plane; stripes and chalk are measured in metres. */
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(92, 130).rotateX(-Math.PI / 2),
    matte(air, {
      color: "#4f9a4c",
      head: /* glsl */ `
        float ln(float d,float w){float a=fwidth(d);return 1.-smoothstep(w-a,w+a,abs(d));}
        float bx(vec2 p,vec2 c,vec2 h,float w){vec2 q=abs(p-c)-h;float d=max(q.x,q.y);return ln(d,w);}`,
      albedo: /* glsl */ `
        vec2 g=vW.xz;
        float st=smoothstep(-.05,.05,sin(g.y*3.14159/5.25));
        diffuseColor.rgb*=mix(.86,1.1,st)*(.86+.28*fbm(g*.6))*(.92+.16*vn(g*7.));
        float in_=step(abs(g.x),34.)*step(abs(g.y),52.5);
        float w=.12,c=0.;
        c=max(c,bx(g,vec2(0.),vec2(34.,52.5),w));
        c=max(c,ln(g.y,w)*in_);
        c=max(c,ln(length(g)-9.15,w));c=max(c,1.-smoothstep(.22,.34,length(g)));
        for(int i=0;i<2;i++){float s=i==0?1.:-1.;
          c=max(c,bx(g,vec2(0.,s*44.25),vec2(20.16,8.25),w));
          c=max(c,bx(g,vec2(0.,s*49.75),vec2(9.16,2.75),w));
          vec2 pk=vec2(0.,s*41.5);c=max(c,1.-smoothstep(.2,.32,length(g-pk)));
          c=max(c,ln(length(g-pk)-9.15,w)*step(s*g.y,36.));
          c=max(c,ln(length(g-vec2(34.,s*52.5))-1.,w)*in_);c=max(c,ln(length(g-vec2(-34.,s*52.5))-1.,w)*in_);}
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.95),c*.92*(.8+.2*vn(g*3.)));`,
    }),
  );
  grass.receiveShadow = true;
  scene.add(grass);

  /* Terraces, masts and nets: a neighbourhood ground, not a stadium. */
  const b = new Builder();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      b.box(i % 2 ? "#e9dcc0" : "#dfcfae", [s * (49 + i * 1.5), -1, 0], [1.5, 1.5 + i * 0.75, 96]);
    }
    for (const z of [-46, 46]) {
      b.cyl("#c9ced2", [s * 47, 0, z], 0.45, 0.28, 30, 8);
      b.box("#dfe4e6", [s * 46.6, 28, z], [1, 3.4, 7], 0, 0);
    }
    const z = s * 52.5;
    b.cyl("#ffffff", [-3.66, 0, z], 0.09, 0.09, 2.6, 8);
    b.cyl("#ffffff", [3.66, 0, z], 0.09, 0.09, 2.6, 8);
    b.box("#ffffff", [0, 2.5, z], [7.5, 0.17, 0.17]);
  }
  for (let i = 0; i < 28; i++) {
    const x = -46 + (i % 14) * 7.1;
    b.cyl("#3b7a5b", [x, 0, i < 14 ? -62 : 62], 0.1, 0.1, 7, 6);
  }
  const built = new THREE.Mesh(b.build(), matte(air, { vertexColors: true, albedo: "diffuseColor.rgb*=.88+.2*fbm(vW.xz*.9+vW.y);" }));
  built.castShadow = built.receiveShadow = true;
  scene.add(built);
  const net = new THREE.Mesh(
    new THREE.PlaneGeometry(94, 7).translate(0, 3.5, 0),
    matte(air, {
      double: true,
      transparent: true,
      color: "#2f8a62",
      albedo: "vec2 q=abs(fract(vW.xy*2.2)-.5);float px=fwidth(vW.x)*2.2;float t=smoothstep(.42-px,.5,max(q.x,q.y));diffuseColor.a=mix(t,.32,smoothstep(.3,1.,px))*.8;",
    }),
  );
  net.position.z = -62;
  scene.add(net);
  for (const s of [-1, 1]) {
    const goal = new THREE.Mesh(
      new THREE.BoxGeometry(7.3, 2.5, 2).translate(0, 1.25, 0),
      matte(air, {
        double: true,
        transparent: true,
        albedo: "vec3 q3=abs(fract(vW*4.)-.5);float px=fwidth(vW.x+vW.y+vW.z)*4.;float t=smoothstep(.4-px,.5,max(max(q3.x*step(abs(vON.x),.5),q3.y*step(abs(vON.y),.5)),q3.z*step(abs(vON.z),.5)));diffuseColor.a=mix(t,.35,smoothstep(.3,1.,px))*.75;",
      }),
    );
    goal.position.z = s * 53.6;
    scene.add(goal);
  }

  /* The city looks down on the pitch from every side. */
  const bowl = (x: number, z: number) => {
    const d = Math.max(0, Math.max(Math.abs(x) - 66, Math.abs(z) - 74));
    return Math.min(74, d * 0.42) + (noise2(x * 0.02, z * 0.02) - 0.5) * 14 * Math.min(1, d / 30) - 1;
  };
  const { list } = settle(bowl, { x0: -330, x1: 330, z0: -330, z1: 230 }, { seed: 77, step: 10, keep: (x, z) => (Math.abs(x) < 64 && Math.abs(z) < 72 ? 0 : 0.88) });
  const lit = { uLit: { value: 0.0 }, uWarm: { value: 0.2 } };
  scene.add(houses(air, list, lit, "#40586f"), roofs(air, list, 6, 0.6));
  const land = new THREE.PlaneGeometry(760, 700, 110, 100).rotateX(-Math.PI / 2).translate(0, 0, -50);
  const lp = land.attributes.position;
  for (let i = 0; i < lp.count; i++) lp.setY(i, bowl(lp.getX(i), lp.getZ(i)) - 0.6);
  land.computeVertexNormals();
  const soil = new THREE.Mesh(land, matte(air, { color: "#c9b48d", albedo: "diffuseColor.rgb*=.85+.3*fbm(vW.xz*.08);" }));
  soil.receiveShadow = true;
  scene.add(soil);
  const r = rng(9);
  scene.add(
    trees(
      air,
      Array.from({ length: 220 }, (_, i) => {
        const ring = i < 60;
        const a = (i / 60) * Math.PI * 2;
        const x = ring ? Math.cos(a) * 62 + Math.sign(Math.cos(a)) * 2 : (r() - 0.5) * 480;
        const z = ring ? Math.sin(a) * 70 : -240 + r() * 400;
        return { x, y: bowl(x, z), z, s: 6 + r() * 6, tall: ring ? r() < 0.8 : r() < 0.4 };
      }).filter((t) => Math.max(Math.abs(t.x) / 56, Math.abs(t.z) / 66) > 1),
    ),
  );

  /* The players. They lie on the grass until the eagle comes down to them. */
  const team = LINEUP.map((q, i) => {
    const { group, lift } = slab(air, q.slug, `/new/phones/${q.slug}.webp`, {
      w: W,
      h: H,
      r: 0.95,
      depth: 0.7,
      rim: 0.24,
      body: q.slug === "malabji" ? "#e7a93c" : "#20262d",
      gain: 0.9,
    });
    scene.add(group);
    return { ...q, group, lift, i, up: 0 };
  });

  const ball = new THREE.Mesh(
    new THREE.SphereGeometry(1.05, 40, 28),
    matte(air, {
      head: /* glsl */ `
        float pent(vec3 n){const float a=.525731,b=.850651;float m=0.;
          vec3 v[6];v[0]=vec3(0.,a,b);v[1]=vec3(0.,-a,b);v[2]=vec3(a,b,0.);v[3]=vec3(-a,b,0.);v[4]=vec3(b,0.,a);v[5]=vec3(-b,0.,a);
          for(int i=0;i<6;i++) m=max(m,abs(dot(n,v[i])));return m;}`,
      albedo: "float pn=pent(normalize(vO));diffuseColor.rgb=mix(vec3(.95),vec3(.05,.07,.1),smoothstep(.935,.945,pn));",
    }),
  );
  ball.castShadow = true;
  scene.add(ball);

  const rail = new Rail([
    { at: -0.5, pos: [0, 160, 12], look: [0, 0, 6], fov: 40 },
    { at: 0, pos: [0, 140, 22], look: [0, 0, 7], fov: 40 },
    { at: 0.55, pos: [-14, 84, 78], look: [0, 0, 8], fov: 40 },
    { at: 1, pos: [-24, 44, 84], look: [0, 4, 6], fov: 40 },
    { at: 1.5, pos: [-13, 17, 42], look: [0, 7, -12], fov: 42 },
    { at: 2, pos: [-8.5, 7.5, 9], look: [0, 8.4, -21], fov: 45 },
    { at: 2.5, pos: [-6, 11, 0], look: [0, 12, -24], fov: 46 },
  ]);
  const last = new THREE.Vector3();

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 0.92,
    bloom: 0.28,
    picks: team.map((q) => q.group),
    update(f: Frame) {
      air.update(f.p, f.t);
      rail.update(f.s, f, 0.34);
      for (const q of team) {
        // Front line first, keeper last.
        const wave = 0.3 + ((q.z + 21) / 66) * 0.28;
        const stand = smooth(wave, wave + 0.36, f.s);
        const spring = stand + Math.sin(stand * Math.PI) * 0.06;
        const flat = 1 - spring;
        const hot = f.focus === q.slug ? 1 : 0;
        q.up = lerp(q.up, hot, 1 - Math.exp(-(f.dt || 0.016) * 10));
        q.group.rotation.x = -flat * Math.PI * 0.5;
        q.group.position.set(q.x, 0.5 + q.up * 1.7, q.z + (flat * H) / 2);
        q.group.rotation.y = q.up * 0.12 * (q.x > 0 ? -1 : 1);
        q.lift.value = q.up;
      }
      const go = smooth(0.6, 2.2, f.s);
      const x = Math.sin(go * Math.PI) * 6.5 * f.dir;
      const z = lerp(0, -14.5, go);
      ball.position.set(x, 1.05, z);
      const dx = x - last.x;
      const dz = z - last.z;
      ball.rotateOnWorldAxis(new THREE.Vector3(1, 0, 0), dz / 1.05);
      ball.rotateOnWorldAxis(new THREE.Vector3(0, 0, 1), -dx / 1.05);
      last.copy(ball.position);
    },
  };
}
