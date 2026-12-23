import * as THREE from "three";

import {
  Air,
  Builder,
  Rail,
  canvasTexture,
  glowPoints,
  lerp,
  matte,
  rng,
  type Frame,
  type Key,
  type World,
} from "../kit";
import { trees } from "./city";
import { slab } from "./props";

const BAY = 6;
const WIDE = 3.3;
const SPRING = 2.7;
const TOP = 6.1;

/** Eight-pointed stars and crosses, cut out of a wooden screen. */
const lattice = () => {
  const t = canvasTexture(1024, 1024, (c) => {
    c.clearRect(0, 0, 1024, 1024);
    const n = 4;
    const s = 1024 / n;
    c.strokeStyle = "#5a3a22";
    c.lineJoin = "round";
    for (let i = 0; i <= n; i++) {
      for (let j = 0; j <= n; j++) {
        const x = i * s;
        const y = j * s;
        c.lineWidth = 15;
        for (const a of [0, Math.PI / 4]) {
          c.save();
          c.translate(x, y);
          c.rotate(a);
          const q = s * 0.354;
          c.strokeRect(-q, -q, q * 2, q * 2);
          c.restore();
        }
        c.lineWidth = 11;
        c.beginPath();
        c.arc(x, y, s * 0.15, 0, 7);
        c.stroke();
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
          c.beginPath();
          c.moveTo(x + Math.cos(a) * s * 0.15, y + Math.sin(a) * s * 0.15);
          c.lineTo(x + Math.cos(a) * s * 0.383, y + Math.sin(a) * s * 0.383);
          c.stroke();
        }
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
};

/** A pointed horseshoe arch of alternating stones, spanning along x at z = 0. */
function arch(b: Builder, r: number, thick: number, depth: number, place: { pos: [number, number, number]; rotY: number }, colors: [string, string]) {
  const n = 17;
  const from = -0.16;
  const to = Math.PI + 0.16;
  const pt = (a: number, rad: number): [number, number] => {
    // Pulled up at the crown, so it comes to a soft point.
    const lift = Math.pow(Math.max(0, Math.sin(a)), 7) * 0.3;
    return [Math.cos(a) * rad, Math.sin(a) * rad + lift];
  };
  for (let i = 0; i < n; i++) {
    const a0 = lerp(from, to, i / n);
    const a1 = lerp(from, to, (i + 1) / n);
    const s = new THREE.Shape();
    const q = [pt(a0, r), pt(a0, r + thick), pt(a1, r + thick), pt(a1, r)];
    s.moveTo(...q[0]);
    q.slice(1).forEach((p) => s.lineTo(...p));
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
    b.add(g, colors[i % 2], place.pos, [0, place.rotY, 0]);
  }
}

/** The wall above an arch. */
function spandrel(b: Builder, w: number, r: number, h: number, depth: number, place: { pos: [number, number, number]; rotY: number }, color: string) {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-r, 0);
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI - (i / 24) * Math.PI;
    s.lineTo(Math.cos(a) * r, Math.sin(a) * r + Math.pow(Math.max(0, Math.sin(a)), 7) * 0.3);
  }
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, h);
  s.lineTo(-w / 2, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  b.add(g, color, place.pos, [0, place.rotY, 0]);
}

export async function arcade(dir: 1 | -1, items: { slug: string; image: string }[]): Promise<World> {
  const scene = new THREE.Scene();
  // Pictures hang on the side away from the words; light comes from the other.
  const wall = dir;
  const yard = -dir;
  const air = new Air(
    scene,
    [
      [0, { zenith: "#3c93d8", mid: "#9ad0ef", horizon: "#f3ecd8", sunCol: "#fff3d6", sun: [0.8 * yard, 0.72, 0.16], glow: 0.3, air: "#d9b98c", fog: 0.0062, key: "#ffe2ae", keyI: 5.4, up: "#c6cede", down: "#c98a58", fillI: 1.75, cloud: 0.4 }],
      [1, { zenith: "#3f8fd0", mid: "#a5d0e8", horizon: "#f7e6c4", sunCol: "#ffe9bd", sun: [0.88 * yard, 0.52, 0.3], glow: 0.35, air: "#dcae78", fog: 0.0064, key: "#ffcf8a", keyI: 5.4, up: "#c2c6d6", down: "#cc8754", fillI: 1.7, cloud: 0.4 }],
    ],
    { shadow: 2048, reach: 15 },
  );

  const bays = items.length + 5;
  const len = bays * BAY;
  const b = new Builder();
  const cream = "#ecdcbd";
  const red = "#a9583a";
  for (let i = -1; i <= bays; i++) {
    const z = -i * BAY;
    // Columns on the courtyard side, engaged piers on the wall side.
    b.box("#d9c6a2", [yard * WIDE, 0, z], [0.86, 0.34, 0.86]);
    b.cyl("#e7d8b9", [yard * WIDE, 0.34, z], 0.3, 0.26, SPRING - 0.95, 20);
    b.cyl("#cdb88f", [yard * WIDE, SPRING - 0.62, z], 0.27, 0.46, 0.42, 8);
    b.box("#d9c6a2", [yard * WIDE, SPRING - 0.2, z], [0.92, 0.2, 0.92]);
    b.box("#e4d3b1", [wall * (WIDE - 0.05), 0, z], [0.5, SPRING, 0.7]);
    b.box("#cdb88f", [wall * (WIDE - 0.08), SPRING - 0.18, z], [0.66, 0.2, 0.86]);
    // Across the walk.
    const r = WIDE - 0.42;
    arch(b, r, 0.56, 0.5, { pos: [0, SPRING, z], rotY: 0 }, [cream, red]);
    spandrel(b, WIDE * 2, r + 0.55, TOP - SPRING, 0.42, { pos: [0, SPRING, z], rotY: 0 }, "#e6d5b4");
    // Along the courtyard.
    const mid = z - BAY / 2;
    const r2 = BAY / 2 - 0.46;
    arch(b, r2, 0.52, 0.6, { pos: [yard * WIDE, SPRING, mid], rotY: Math.PI / 2 }, [red, cream]);
    spandrel(b, BAY, r2 + 0.5, TOP - SPRING + 0.4, 0.52, { pos: [yard * WIDE, SPRING, mid], rotY: Math.PI / 2 }, "#e6d5b4");
    // Timber ceiling.
    for (let k = 0; k < 6; k++) b.box("#6b4426", [0, TOP - 0.24, z - (k + 0.5) * (BAY / 6)], [WIDE * 2, 0.26, 0.24]);
    // A blind arch frames each picture.
    arch(b, 1.92, 0.3, 0.16, { pos: [wall * (WIDE + 0.02), 2.3, mid], rotY: Math.PI / 2 }, [red, cream]);
    for (const e of [-1, 1]) b.box("#e2d0ac", [wall * (WIDE + 0.02), 0.95, mid + e * 2.05], [0.18, 1.2, 0.3]);
    b.box("#d5c096", [wall * (WIDE - 0.06), 0.72, mid], [0.34, 0.2, 4.7]);
  }
  b.box("#8a5a33", [0, TOP, -len / 2 + BAY], [WIDE * 2 + 1.2, 0.3, len + BAY * 3]);
  b.box("#ddccaa", [wall * (WIDE + 0.3), -0.4, -len / 2 + BAY], [0.7, TOP + 0.4, len + BAY * 3]);
  const body = new THREE.Mesh(
    b.build(),
    matte(air, {
      vertexColors: true,
      albedo: /* glsl */ `
        float n=fbm(vW.xy*1.7+vW.z*1.3);diffuseColor.rgb*=.82+.34*n;
        float j=fract(vW.y/.46);float side=step(.5,abs(vON.x));
        diffuseColor.rgb*=1.-.13*side*smoothstep(.05,0.,abs(j-.5)-.46);`,
    }),
  );
  body.castShadow = body.receiveShadow = true;
  scene.add(body);

  /* Floor: the same star, inlaid. */
  const tile = canvasTexture(512, 512, (c) => {
    c.fillStyle = "#d8c4a0";
    c.fillRect(0, 0, 512, 512);
    const star = (x: number, y: number, r: number, fill: string) => {
      c.fillStyle = fill;
      c.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        const q = k % 2 ? r * 0.765 : r;
        c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
      }
      c.fill();
    };
    star(256, 256, 236, "#8d4a33");
    star(256, 256, 206, "#e9dabb");
    star(256, 256, 120, "#3f5f66");
    star(256, 256, 92, "#ead9b6");
    for (const [x, y] of [[0, 0], [512, 0], [0, 512], [512, 512]]) star(x, y, 108, "#3f5f66"), star(x, y, 78, "#d8c4a0");
    c.strokeStyle = "rgba(90,60,40,.35)";
    c.lineWidth = 3;
    c.strokeRect(0, 0, 512, 512);
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.set(4, (len + BAY * 3) / 1.65);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(WIDE * 2 + 0.6, len + BAY * 3).rotateX(-Math.PI / 2),
    matte(air, { map: tile, albedo: "diffuseColor.rgb*=.8+.3*vn(vW.xz*2.);" }),
  );
  floor.position.z = -len / 2 + BAY;
  floor.receiveShadow = true;
  scene.add(floor);

  /* Screens in every other arch, so light and pattern take turns. */
  const lat = lattice();
  for (let i = -1; i <= bays; i++) {
    if (i % 3 === 2) continue;
    const g = new THREE.PlaneGeometry(BAY - 0.9, 4.9);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 1.75, uv.getY(k) * 1.7);
    const m = matte(air, { map: lat, alphaTest: 0.5, double: true });
    const s = new THREE.Mesh(g, m);
    s.rotation.y = Math.PI / 2;
    s.position.set(yard * (WIDE + 0.12), 2.75, -i * BAY - BAY / 2);
    s.castShadow = true;
    s.customDepthMaterial = new THREE.MeshDepthMaterial({ map: lat, alphaTest: 0.5, side: THREE.DoubleSide });
    scene.add(s);
  }

  /* The courtyard: a basin, citrus trees and another arcade across the way. */
  const c = new Builder();
  const cx = yard * 15;
  c.box("#efe0c0", [yard * 16, -0.55, -len / 2], [25.4, 0.5, len + 60]);
  for (let i = 0; i < 3; i++) {
    const z = -8 - i * 26;
    c.cyl("#dcc8a2", [cx, -0.1, z], 3.4, 3.4, 0.85, 8);
    c.cyl("#5fb3b0", [cx, 0.72, z], 3, 3, 0.06, 8);
    c.cyl("#dcc8a2", [cx, 0.5, z], 0.34, 0.24, 1.3, 8);
    c.cyl("#e7d8b9", [cx, 1.7, z], 0.4, 1.05, 0.34, 8);
  }
  for (let i = -2; i < bays + 3; i++) {
    const z = -i * BAY;
    c.box("#e4d2ae", [yard * 28, 0, z], [0.9, 3, 0.9]);
    arch(c, 2.5, 0.5, 0.6, { pos: [yard * 28, 3, z - BAY / 2], rotY: Math.PI / 2 }, [red, cream]);
    spandrel(c, BAY, 3, 4.4, 0.5, { pos: [yard * 28, 3, z - BAY / 2], rotY: Math.PI / 2 }, "#efdfbe");
  }
  c.box("#c89c66", [yard * 31, 0, -len / 2], [0.4, 7.4, len + 60]);
  const court = new THREE.Mesh(c.build(), matte(air, { vertexColors: true, albedo: "diffuseColor.rgb*=.86+.24*fbm(vW.xz*.8+vW.y);" }));
  court.receiveShadow = true;
  scene.add(court);
  scene.add(
    trees(
      air,
      Array.from({ length: 16 }, (_, i) => ({ x: yard * (9.5 + (i % 2) * 11), y: -0.6, z: 4 - Math.floor(i / 2) * 9.5, s: 5.2 })),
    ),
  );

  /* The pictures. */
  const n = items.length;
  const hung = items.map((it, i) => {
    const { group, lift } = slab(air, it.slug, it.image, { w: 3.15, h: 1.97, r: 0.05, depth: 0.09, rim: 0.05, body: "#5d3a20", gain: 0.72 });
    group.position.set(wall * (WIDE - 0.05), 1.08, -(i + 1) * BAY - BAY / 2);
    group.rotation.y = -wall * Math.PI / 2;
    scene.add(group);
    return { slug: it.slug, group, lift, on: 0, z: -(i + 1) * BAY - BAY / 2 };
  });

  /* Dust hangs where the light comes in. */
  const r = rng(4);
  const pos: number[] = [];
  const colr: number[] = [];
  const size: number[] = [];
  for (let i = 0; i < 700; i++) {
    pos.push((r() - 0.5) * WIDE * 1.8, r() * 4.6, 6 - r() * (len + 6));
    colr.push(0.55, 0.42, 0.25);
    size.push(0.02 + r() * 0.03);
  }
  const dust = glowPoints(air, pos, colr, size, { twinkle: 0.9, max: 9 });
  scene.add(dust.points);

  /* Shafts of light, one per arch. */
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { ...air.u },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: "varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec2 vU;varying vec3 vP;uniform float uTime;${NOISE_ONLY}
      void main(){float e=smoothstep(0.,.25,vU.x)*smoothstep(1.,.75,vU.x)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.85,vU.y);
      float n=.55+.6*vn(vP.zy*1.6+uTime*.05);float d=smoothstep(1.5,7.,distance(vP,cameraPosition));
      gl_FragColor=vec4(vec3(1.,.78,.46)*e*n*d*.034,1.);}`,
  });
  const sg: THREE.BufferGeometry[] = [];
  for (let i = -1; i <= bays; i++) {
    for (let k = 0; k < 5; k++) {
      const z = -i * BAY - 1.4 - k * 0.8;
      const g = new THREE.BufferGeometry();
      const run = 5.6;
      g.setAttribute("position", new THREE.Float32BufferAttribute([yard * WIDE, 0.4, z, yard * WIDE, 5, z, yard * (WIDE - run), 5 - run * 0.8, z, yard * (WIDE - run), -0.2 - run * 0.8, z], 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      sg.push(g);
    }
  }
  for (const g of sg) scene.add(new THREE.Mesh(g, shaftMat));

  const end = -(n + 2) * BAY;
  const first: Key[] = [
    { at: -0.5, pos: [yard * 0.4, 1.9, 7.6], look: [0, 2.9, -12], fov: 52 },
    { at: 0, pos: [yard * 0.4, 1.9, 3.4], look: [0, 2.6, -16], fov: 50 },
  ];
  const final: Key = { at: n + 0.5, pos: [0, 2, end + 4], look: [yard * 2, 2.6, end - 12], fov: 50 };
  const rail = new Rail(
    [
      ...first,
      ...hung.map((h, i): Key => ({ at: i + 1, pos: [yard * 1.75, 1.9, h.z + 3.7], look: [wall * 2.2, 2.05, h.z - 0.5], fov: 48 })),
      final,
    ],
    [
      ...first,
      ...hung.map((h, i): Key => ({ at: i + 1, pos: [yard * 2.2, 1.95, h.z + 2.4], look: [wall * WIDE, 2.05, h.z], fov: 48 })),
      final,
    ],
  );

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.02,
    bloom: 0.5,
    picks: hung.map((h) => h.group),
    update(f: Frame) {
      rail.update(f.s, f, 0.24);
      air.focus.set(0, 1, rail.camera.position.z - 8);
      air.update(f.p, f.t);
      for (const h of hung) {
        h.on = lerp(h.on, f.focus === h.slug ? 1 : 0, 1 - Math.exp(-(f.dt || 0.016) * 8));
        h.lift.value = h.on;
        h.group.position.x = wall * (WIDE - 0.05 - h.on * 0.18);
      }
    },
  };
}

const NOISE_ONLY = /* glsl */ `
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
`;
