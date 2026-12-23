import * as THREE from "three";

import {
  Air,
  Rail,
  clamp,
  glowPoints,
  lerp,
  matte,
  noise2,
  rng,
  smooth,
  type Frame,
  type Key,
  type World,
} from "../kit";

const LEN = 190;
const HIGH = 46;

/** The path the water cut. */
const px = (s: number) => Math.sin(s * 0.045) * 9 + Math.sin(s * 0.021 + 1.3) * 12 + Math.sin(s * 0.11) * 1.6;
const at = (s: number) => new THREE.Vector3(px(s), 0, -s);
const side = (s: number) => {
  const d = new THREE.Vector3(px(s + 0.5) - px(s - 0.5), 0, -1).normalize();
  return new THREE.Vector3(-d.z, 0, d.x);
};

const STRATA = /* glsl */ `
vec3 strata(vec3 w){
  float warp=fbm(vec2(w.x+w.z,w.y)*.07)*7.+fbm(vec2(w.z-w.x,w.y*1.6)*.21)*2.4;
  float v=w.y*.34+warp;
  float a=vn(vec2(v*1.05,3.)),b=vn(vec2(v*3.1,9.)),c=vn(vec2(v*8.5,21.));
  vec3 cream=vec3(.88,.7,.52),rose=vec3(.8,.43,.31),red=vec3(.6,.21,.13),wine=vec3(.36,.12,.12),lilac=vec3(.6,.42,.47),ochre=vec3(.84,.55,.27);
  vec3 k=mix(red,rose,smoothstep(.2,.55,a));
  k=mix(k,cream,smoothstep(.58,.8,a)*.85);
  k=mix(k,ochre,smoothstep(.62,.8,b)*.7);
  k=mix(k,lilac,smoothstep(.72,.88,vn(vec2(v*1.9,40.)))*.75);
  k=mix(k,wine,smoothstep(.74,.9,c)*.35);
  return k;
}`;

/* The four layers Naqi hears in a song. Only the first one is a person. */
const STEMS: { color: string; y: number; x: number; amp: number }[] = [
  { color: "#fff0d2", y: 3.3, x: 1.15, amp: 1.05 },
  { color: "#ff7a4c", y: 1.7, x: 0.3, amp: 0.8 },
  { color: "#7d93ff", y: 5.0, x: 1.6, amp: 0.75 },
  { color: "#58dcc0", y: 6.3, x: 0.2, amp: 0.7 },
];

export async function siq(dir: 1 | -1): Promise<World> {
  const scene = new THREE.Scene();
  const air = new Air(
    scene,
    [
      [0, { zenith: "#5aa7dd", mid: "#a9d6ee", horizon: "#ffe2b4", sunCol: "#ffd9a0", sun: [0.4, 0.86, -0.3], glow: 0.5, air: "#d08a66", fog: 0.0075, key: "#ffdcab", keyI: 2.6, up: "#d3d3ee", down: "#a5523a", fillI: 1.5 }],
      [1, { zenith: "#5fa2d2", mid: "#b7d6e2", horizon: "#ffdfaa", sunCol: "#ffcf8a", sun: [0.4, 0.6, -0.7], glow: 0.9, air: "#eeb07c", fog: 0.0095, key: "#ffcf92", keyI: 2.7, up: "#dcd0e2", down: "#ad5a3c", fillI: 1.55 }],
    ],
    { disc: 0 },
  );

  const rock = matte(air, {
    head: STRATA,
    albedo: /* glsl */ `
      vec3 k=strata(vW);
      float grit=fbm3(vW*vec3(1.1,2.6,1.1))*.6+vn3(vW*vec3(5.,13.,5.))*.4;
      diffuseColor.rgb=k*(.72+.55*grit);
      /* Down here the light only arrives second-hand. */
      diffuseColor.rgb*=mix(.4,1.2,smoothstep(0.,26.,vW.y));`,
    glow: /* glsl */ `
      float hi=smoothstep(9.,34.,vW.y);
      vec3 q0=vW*vec3(1.4,3.,1.4);float n0=fbm3(q0);
      vec3 bump=vec3(fbm3(q0+vec3(.12,0.,0.))-n0,fbm3(q0+vec3(0.,.12,0.))-n0,fbm3(q0+vec3(0.,0.,.12))-n0)*8.;
      normal=normalize(normal-(viewMatrix*vec4(bump,0.)).xyz*.55);
      totalEmissiveRadiance+=k*vec3(1.,.66,.4)*(.035+.42*hi)*(.7+.5*grit);`,
  });

  const NS = 300;
  const NY = 76;
  for (const sgn of [-1, 1]) {
    const g = new THREE.PlaneGeometry(1, 1, NS, NY);
    const p = g.attributes.position;
    for (let j = 0; j <= NY; j++) {
      for (let i = 0; i <= NS; i++) {
        const s = -14 + (i / NS) * (LEN + 40);
        const y = Math.pow(j / NY, 1.25) * HIGH;
        // Water widened the bottom, then the walls lean together and part again.
        const open = smooth(LEN - 22, LEN + 14, s) * 16 + smooth(6, -14, s) * 7;
        let w = 2.9 + noise2(s * 0.05, y * 0.05 + sgn * 9) * 3.2 + Math.sin(y * 0.13 + s * 0.03 + sgn) * 1.15 + open;
        w += smooth(0, 5, y) * -0.6 + smooth(20, HIGH, y) * 3.4;
        // Ledges: every band of stone wears at its own speed.
        const band = y * 0.42 + noise2(s * 0.06, y * 0.1) * 2.4;
        w += (noise2(Math.floor(band) * 3.7, sgn * 4) - 0.5) * 1.15 * smooth(0, 0.2, band - Math.floor(band));
        w += (noise2(s * 0.32, y * 0.3 + sgn * 31) - 0.5) * 1.5 + (noise2(s * 0.95, y * 0.8 + sgn * 17) - 0.5) * 0.5;
        const c = at(s).addScaledVector(side(s), sgn * Math.max(1.7, w));
        p.setXYZ(j * (NS + 1) + i, c.x, y - 0.3, c.z);
      }
    }
    if (sgn > 0) {
      const idx = g.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        idx.setX(i, idx.getX(i + 1));
        idx.setX(i + 1, a);
      }
    }
    g.computeVertexNormals();
    // Whichever way the strip was wound, the lit side faces the path.
    const nrm = g.attributes.normal;
    const mid = Math.floor(NS / 2) + 20 * (NS + 1);
    const inward = side(-14 + 0.5 * (LEN + 40)).multiplyScalar(-sgn);
    if (nrm.getX(mid) * inward.x + nrm.getZ(mid) * inward.z < 0) {
      const idx = g.index!;
      for (let i = 0; i < idx.count; i += 3) {
        const a = idx.getX(i);
        idx.setX(i, idx.getX(i + 1));
        idx.setX(i + 1, a);
      }
      g.computeVertexNormals();
    }
    scene.add(new THREE.Mesh(g, rock));
  }

  const sand = new THREE.PlaneGeometry(70, LEN + 90, 70, 260).rotateX(-Math.PI / 2).translate(0, 0, -LEN / 2);
  const sp = sand.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const s = -sp.getZ(i);
    const x = sp.getX(i) + px(s);
    sp.setX(i, x);
    sp.setY(i, (noise2(x * 0.5, s * 0.4) - 0.5) * 0.35 + Math.pow(Math.min(6, Math.abs(sp.getX(i) - px(s))) * 0.16, 2) * 0.5);
  }
  sand.computeVertexNormals();
  scene.add(
    new THREE.Mesh(
      sand,
      matte(air, {
        color: "#c98452",
        albedo: "diffuseColor.rgb*=.55+.4*fbm(vW.xz*1.4)+.12*vn(vW.xz*9.);",
        glow: "totalEmissiveRadiance+=diffuseColor.rgb*.12;",
      }),
    ),
  );

  /* The layers, as bars of sound standing in the canyon. */
  const step = 0.17;
  const per = Math.floor((LEN - 14) / step);
  const count = per * STEMS.length;
  const bar = new THREE.BoxGeometry(0.045, 1, 0.045);
  const bars = new THREE.InstancedMesh(
    bar,
    matte(air, {
      vertHead: "attribute vec4 aBar;attribute vec3 aCol;uniform float uGone;varying vec3 vCol;varying float vA;",
      vert: /* glsl */ `
        float s=aBar.x,stem=aBar.y,amp=aBar.z,sd=aBar.w;
        float w=sin(s*1.9+stem*2.+uTime*2.2)*.5+sin(s*.63-uTime*1.3+stem)*.7+sin(s*5.3+uTime*3.1*(1.+stem*.2))*.35;
        float env=.35+.65*abs(sin(s*.21+stem*1.7));
        float h=.12+amp*(stem<.5?1.+uGone*.9:1.)*env*abs(w)*.75;
        /* The music lets go from the near end and falls as sand. */
        float gone=stem<.5?0.:clamp((uGone-(s/${LEN}.)*.55-sd*.12)*5.,0.,1.);
        /* Close to the eye the bars thin out, so nothing swings past it. */
        float nr=smoothstep(3.,11.,distance((instanceMatrix*vec4(0.,0.,0.,1.)).xyz,cameraPosition));
        transformed.y*=h*(1.-gone)*nr;transformed.xz*=(.4+.6*nr)*(stem<.5?1.+uGone*.5:1.);
        transformed.y-=gone*gone*5.;
        transformed.x+=gone*(sd-.5)*2.4;
        vCol=aCol;vA=1.-gone;`,
      head: "varying vec3 vCol;varying float vA;",
      albedo: "if(vA<.02)discard;diffuseColor.rgb=vCol*.2;",
      glow: "totalEmissiveRadiance+=vCol*(1.05*vA);",
      uniforms: {},
    }),
    count,
  );
  const gone = { value: 0 };
  const mat = bars.material as THREE.MeshLambertMaterial;
  const compile = mat.onBeforeCompile;
  mat.onBeforeCompile = (s, r) => {
    compile.call(mat, s, r);
    s.uniforms.uGone = gone;
  };
  const aBar = new Float32Array(count * 4);
  const aCol = new Float32Array(count * 3);
  const r = rng(12);
  const m4 = new THREE.Matrix4();
  let i = 0;
  STEMS.forEach((st, k) => {
    const c = new THREE.Color(st.color);
    for (let q = 0; q < per; q++, i++) {
      const s = 6 + q * step;
      const n = side(s);
      const p = at(s).addScaledVector(n, dir * st.x + Math.sin(s * 0.06 + k) * 0.4);
      m4.makeRotationY(Math.atan2(n.x, n.z) + Math.PI / 2);
      m4.setPosition(p.x, st.y + Math.sin(s * 0.09 + k * 2) * 0.5, p.z);
      bars.setMatrixAt(i, m4);
      aBar.set([s, k, st.amp, r()], i * 4);
      c.toArray(aCol, i * 3);
    }
  });
  bar.setAttribute("aBar", new THREE.InstancedBufferAttribute(aBar, 4));
  bar.setAttribute("aCol", new THREE.InstancedBufferAttribute(aCol, 3));
  bars.frustumCulled = false;
  scene.add(bars);

  const pos: number[] = [];
  const colr: number[] = [];
  const size: number[] = [];
  for (let k = 0; k < 900; k++) {
    const s = r() * LEN;
    const c = at(s).addScaledVector(side(s), (r() - 0.5) * 5);
    pos.push(c.x, r() * 13, c.z);
    colr.push(0.6, 0.36, 0.18);
    size.push(0.02 + r() * 0.035);
  }
  const dust = glowPoints(air, pos, colr, size, { twinkle: 0.9, max: 8 });
  scene.add(dust.points);

  const keys: Key[] = Array.from({ length: 12 }, (_, q) => {
    const t = q / 11;
    const s = lerp(-3, LEN - 12, t);
    const c = at(s);
    const a = at(s + 15);
    const up = q === 0 ? 7 : 0;
    return {
      at: lerp(-0.5, 2.5, t),
      pos: [c.x, 3.4 + Math.sin(t * 7) * 0.7 + up * 0.2, c.z],
      look: [a.x, 7 + up + Math.sin(t * 5) * 1.6, a.z],
      fov: 58,
      roll: clamp(px(s + 6) - px(s), -3, 3) * -0.012,
    };
  });
  const rail = new Rail(keys);

  return {
    scene,
    camera: rail.camera,
    air,
    exposure: 1.12,
    bloom: 0.6,
    update(f: Frame) {
      air.update(f.p, f.t);
      gone.value = smooth(0.35, 1.5, f.s) * 1.1;
      rail.update(f.s, f, 0.2);
    },
  };
}
