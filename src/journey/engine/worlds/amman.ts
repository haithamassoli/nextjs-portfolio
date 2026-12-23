import * as THREE from "three";

import {
  Air,
  Builder,
  Rail,
  glowPoints,
  matte,
  canvasTexture,
  noise2,
  rng,
  smooth,
  lerp,
  type Frame,
  type World,
} from "../kit";
import { displayFont } from "./props";
import { flag, houses, minaret, roofs, settle, streetLamps, trees } from "./city";

/** Seven hills, as the old city counted them. x, z, height, radius. */
const HILLS: [number, number, number, number][] = [
  [-175, 40, 82, 118],
  [185, 10, 74, 120],
  [12, -190, 84, 112],
  [-235, -270, 104, 150],
  [245, -290, 96, 150],
  [-40, -480, 112, 190],
  [130, 260, 40, 110],
];

export const hills = (x: number, z: number) => {
  let h = 0;
  for (const [cx, cz, a, r] of HILLS) {
    const d2 = ((x - cx) ** 2 + (z - cz) ** 2) / (r * r);
    h = Math.max(h, a * Math.exp(-d2 * 1.15)) + 0.28 * Math.min(h, a * Math.exp(-d2 * 1.15));
  }
  // The Citadel is flat on top; people have been building on it for 7,000 years.
  const d = Math.hypot(x - 12, z + 190);
  h = lerp(h, 80, smooth(62, 34, d));
  return h + (noise2(x * 0.02, z * 0.02) - 0.5) * 9;
};

export async function amman(name: string): Promise<World> {
  const font = await displayFont(800);
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#0a1740", mid: "#2b4a86", horizon: "#c98a93", sunCol: "#ff9d6e", sun: [0.28, -0.07, -1], glow: 0.42, air: "#4a5a94", fog: 0.00135, mist: 0.5, key: "#8fa8e8", keyI: 0.5, up: "#5f7fc4", down: "#4a3d55", fillI: 1.35, stars: 1 }],
      [0.55, { zenith: "#1c3f86", mid: "#6f97c9", horizon: "#ffc09a", sunCol: "#ffb27a", sun: [0.28, 0.03, -1], glow: 0.8, air: "#b99aa8", fog: 0.0012, mist: 0.6, key: "#ffb48a", keyI: 1.1, up: "#86a4da", down: "#6a5058", fillI: 1.7, stars: 0.25, cloud: 0.35 }],
      [1, { zenith: "#3f78bd", mid: "#a3c6e2", horizon: "#ffdcae", sunCol: "#ffc98a", sun: [0.28, 0.1, -1], glow: 1.1, air: "#e8cfae", fog: 0.0011, mist: 0.42, key: "#ffcf9c", keyI: 2.4, up: "#a9c4e8", down: "#8a7060", fillI: 1.9, stars: 0, cloud: 0.5 }],
    ],
    {},
  );
  air.u.uMistY.value = 8;
  air.u.uMistH.value = 22;

  /* Ground */
  const size = 1100;
  const ground = new THREE.PlaneGeometry(size, size, 220, 220).rotateX(-Math.PI / 2).translate(0, 0, -170);
  const gp = ground.attributes.position;
  for (let i = 0; i < gp.count; i++) gp.setY(i, hills(gp.getX(i), gp.getZ(i)) - 0.6);
  ground.computeVertexNormals();
  scene.add(
    new THREE.Mesh(
      ground,
      matte(air, {
        color: "#b7a383",
        albedo: /* glsl */ `
          float ct=mod(vW.y,15.);float road=smoothstep(2.6,1.6,abs(ct-1.));
          diffuseColor.rgb*=.78+.4*fbm(vW.xz*.09);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.19,.21),road*.75);`,
      }),
    ),
  );

  /* The houses climb every hill and leave the Citadel to its ruins. */
  const { list, lamps } = settle(
    hills,
    { x0: -380, x1: 380, z0: -560, z1: 250 },
    {
      seed: 7,
      step: 9.4,
      keep: (x, z, y) => {
        if (Math.hypot(x - 12, z + 190) < 62) return 0;
        if (Math.abs(x) < 16 && z > 30 && y < 26) return 0.2;
        return y < 7 ? 0.55 : 0.93;
      },
    },
  );
  const uLit = { value: 0.18 };
  const uWarm = { value: 1.5 };
  scene.add(houses(air, list, { uLit, uWarm }), roofs(air, list.filter((h) => h.z > -260), 3));
  const street = streetLamps(air, lamps, 5);
  scene.add(street.points);

  /* The Citadel: the Umayyad gate with its dome, and Hercules' columns. */
  const b = new Builder();
  const top = 79;
  const stone = "#d9c39c";
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2;
    b.box("#cbb48c", [12 + Math.cos(a) * 58, top - 9, -190 + Math.sin(a) * 58], [15, 11 + (i % 3), 3], -a + Math.PI / 2);
  }
  b.box(stone, [-8, top - 1, -188], [26, 13, 22]);
  b.box("#cdb68f", [-8, top + 12, -188], [21, 2.4, 18]);
  b.cyl("#c9b187", [-8, top + 14, -188], 7.6, 7.6, 2.4, 20);
  b.add(new THREE.SphereGeometry(7.5, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), "#7f8f98", [-8, top + 16.2, -188]);
  for (const [i, x] of [34, 40.5, 47].entries()) {
    b.cyl(stone, [x, top - 1, -172], 1.35, 1.1, i === 2 ? 11 : 17, 12);
    if (i < 2) b.box(stone, [x, top + 15.8, -172], [3.1, 1.4, 3.1]);
  }
  b.box(stone, [37.2, top + 17.1, -172], [10.6, 2.6, 2.6]);
  const greens = [
    minaret(b, -98, hills(-98, 74), 74, 44),
    minaret(b, 104, hills(104, 30), 30, 48),
    minaret(b, -74, hills(-74, -120), -120, 42),
    minaret(b, 176, hills(176, -210), -210, 50),
    minaret(b, -190, hills(-190, -190), -190, 46),
  ];
  scene.add(new THREE.Mesh(b.build(), matte(air, { vertexColors: true, albedo: "diffuseColor.rgb*=.84+.28*fbm(vW.xy*.35+vW.z*.35);" })));
  const g = greens.flat();
  const green = glowPoints(
    air,
    [...g, ...g],
    greens.concat(greens).flatMap(() => [0.16, 1, 0.52]),
    [...greens.map(() => 6.5), ...greens.map(() => 16)],
    { twinkle: 0.05, max: 140 },
  );
  scene.add(green.points);

  /* Raghadan's flagpole can be seen from most of the city. */
  scene.add(flag(air, [118, hills(118, -118), -118], 92, 17));

  const r = rng(11);
  const woods = Array.from({ length: 900 }, () => {
    const x = (r() - 0.5) * 700;
    const z = -460 + r() * 700;
    return { x, y: hills(x, z), z, s: 5 + r() * 6, tall: r() < 0.55 };
  });
  scene.add(trees(air, woods));

  const rail = new Rail([
    { at: -0.5, pos: [-6, 106, 276], look: [4, 90, -120], fov: 40 },
    { at: 0, pos: [-6, 104, 268], look: [4, 88, -120], fov: 40 },
    { at: 0.5, pos: [-16, 82, 168], look: [6, 74, -160], fov: 41 },
    { at: 1, pos: [-34, 84, 66], look: [12, 82, -200], fov: 43 },
    { at: 1.5, pos: [-50, 122, -10], look: [8, 104, -240], fov: 45 },
  ]);

  const title = skyName(name, font);
  scene.add(title.mesh);

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.06,
    bloom: 0.75,
    update(f: Frame) {
      air.update(f.p, f.t);
      const wake = smooth(0, 0.3, f.p);
      uLit.value = 0.16 + wake * 0.2 - smooth(0.6, 1, f.p) * 0.2;
      uWarm.value = 1.7 - smooth(0.4, 1, f.p) * 1.1;
      street.uniforms.uOn.value = 1 - smooth(0.45, 0.8, f.p);
      green.uniforms.uOn.value = 1 - smooth(0.6, 1, f.p) * 0.8;
      rail.update(f.s, f, f.aspect < 1 ? 0.12 : 0);
      title.place(f, rail.camera.fov);
    },
  };
}

/**
 * The name, standing in the sky behind every hill, so the rooftops cut into
 * it. Wide windows get one line, tall ones get a line per word.
 */
function skyName(name: string, font: string) {
  const Z = -660;
  const rtl = /[\u0600-\u06ff]/.test(name);
  const draw = (lines: string[]) => {
    const size = 300;
    const lead = size * (rtl ? 1.16 : 0.98);
    const probe = document.createElement("canvas").getContext("2d")!;
    const set = (c: CanvasRenderingContext2D) => {
      c.font = `800 ${size}px ${font}`;
      c.direction = rtl ? "rtl" : "ltr";
      c.textAlign = "center";
      c.textBaseline = "alphabetic";
    };
    set(probe);
    const m = lines.map((l) => probe.measureText(l));
    const w = Math.ceil(Math.max(...m.map((x) => x.actualBoundingBoxLeft + x.actualBoundingBoxRight))) + 40;
    const up = Math.ceil(m[0].actualBoundingBoxAscent) + 20;
    const down = Math.ceil(m[m.length - 1].actualBoundingBoxDescent) + 20;
    const h = up + down + lead * (lines.length - 1);
    const map = canvasTexture(w, h, (c) => {
      set(c);
      c.fillStyle = "#fff";
      lines.forEach((l, i) => c.fillText(l, w / 2, up + i * lead));
    });
    return { map, ratio: w / h, below: down / h };
  };
  const wide = draw([name]);
  const tall = draw(name.split(" "));
  const u = { t: { value: wide.map }, uOn: { value: 1 } };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: u,
      vertexShader: "varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: /* glsl */ `varying vec2 vU;uniform sampler2D t;uniform float uOn;
        void main(){float a=texture2D(t,vU).a;gl_FragColor=vec4(mix(vec3(1.,.8,.66),vec3(1.,.97,.93),smoothstep(0.,.75,vU.y)),a*uOn*mix(.7,1.,smoothstep(0.,.5,vU.y)));}`,
    }),
  );
  mesh.renderOrder = 5;
  mesh.frustumCulled = false;
  let shape = 0;
  return {
    mesh,
    /** Sized for the opening view, then left standing where it is. */
    place(f: Frame, fov: number) {
      if (shape !== f.aspect) {
        shape = f.aspect;
        const one = f.aspect > 1.15 ? wide : tall;
        u.t.value = one.map;
        const view = 2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (268 - Z);
        const w = Math.min(view * f.aspect * (f.aspect < 1 ? 0.88 : 0.86), view * 0.42 * one.ratio);
        const h = w / one.ratio;
        mesh.scale.set(w, h, 1);
        // Arabic keeps some of its letters' dots under the line, so it stands higher.
        mesh.position.set(0, (one === tall ? 122 : rtl ? 146 : 96) + h * (0.5 - one.below), Z);
      }
      u.uOn.value = 1 - smooth(0.25, 0.75, f.s);
      mesh.visible = u.uOn.value > 0.01;
    },
  };
}
