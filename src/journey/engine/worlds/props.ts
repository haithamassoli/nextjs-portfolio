import * as THREE from "three";

import { canvasTexture, matte, type Air } from "../kit";

const loader = new THREE.TextureLoader();

/** A picture that starts as plain paper and arrives when it arrives. */
export function picture(url: string) {
  const t = loader.load(url);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** The page's own display face, so painted words match the written ones. */
export async function displayFont(weight = 700) {
  const name =
    getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() ||
    "sans-serif";
  await Promise.race([
    Promise.all([
      document.fonts.load(`${weight} 64px ${name}`, "2018 H"),
      document.fonts.load(`${weight} 64px ${name}`, "هيثم"),
    ]).catch(() => {}),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  return name;
}

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const x = -w / 2;
  s.moveTo(x + r, 0);
  s.lineTo(x + w - r, 0);
  s.quadraticCurveTo(x + w, 0, x + w, r);
  s.lineTo(x + w, h - r);
  s.quadraticCurveTo(x + w, h, x + w - r, h);
  s.lineTo(x + r, h);
  s.quadraticCurveTo(x, h, x, h - r);
  s.lineTo(x, r);
  s.quadraticCurveTo(x, 0, x + r, 0);
  return s;
}

/** Shape geometry with UVs stretched over its own bounds. */
export function face(w: number, h: number, r: number) {
  const g = new THREE.ShapeGeometry(roundedRect(w, h, r), 6);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h);
  return g;
}

/** A lit screen: gives off its own light, still seen through the air. */
export function screenMaterial(air: Air, map: THREE.Texture, gain = 0.95) {
  const lift = { value: 0 };
  const m = matte(air, {
    map,
    uniforms: { uLift: lift, uGain: { value: gain } },
    head: "uniform float uLift,uGain;",
    glow: "totalEmissiveRadiance+=diffuseColor.rgb*(uGain+uLift*.35);diffuseColor.rgb*=.06;",
  });
  return { m, lift };
}

/** A phone or a page, standing on y = 0 and facing +z. */
export function slab(
  air: Air,
  slug: string,
  url: string,
  o: { w: number; h: number; r: number; depth: number; rim: number; body?: string; gain?: number },
) {
  const g = new THREE.Group();
  g.userData.slug = slug;
  const body = new THREE.Mesh(
    new THREE.ExtrudeGeometry(roundedRect(o.w, o.h, o.r), {
      depth: o.depth,
      bevelEnabled: true,
      bevelSize: o.depth * 0.16,
      bevelThickness: o.depth * 0.16,
      bevelSegments: 2,
      curveSegments: 6,
    }).translate(0, 0, -o.depth),
    matte(air, { color: o.body ?? "#1b1f26" }),
  );
  body.castShadow = true;
  const { m, lift } = screenMaterial(air, picture(url), o.gain);
  const screen = new THREE.Mesh(
    face(o.w - o.rim * 2, o.h - o.rim * 2, Math.max(0.01, o.r - o.rim)).translate(0, o.rim, o.depth * 0.16 + 0.02),
    m,
  );
  g.add(body, screen);
  return { group: g, lift };
}

/** A soft round blot, for shade under things and light around them. */
export const blot = () =>
  canvasTexture(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.5, "rgba(255,255,255,.35)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });

/** A new moon: two circles, one of them missing. */
export function crescent(air: Air, pos: [number, number, number], size: number) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: air.u,
      vertexShader:
        "varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: /* glsl */ `varying vec2 vU;void main(){vec2 p=vU*1.9;
        float e=fwidth(p.x)*1.2;
        float a=smoothstep(.4+e,.4-e,length(p)),b=smoothstep(.385-e,.385+e,length(p-vec2(-.11,.12)));
        float h=max(0.,exp(-dot(p,p)*3.2)-.03)*.1;
        gl_FragColor=vec4(vec3(1.,.93,.8)*(a*b*2.2+h+a*.03),1.);}`,
    }),
  );
  m.position.set(...pos);
  m.lookAt(0, 0, 0);
  m.renderOrder = 15;
  return m;
}
