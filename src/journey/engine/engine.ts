import * as THREE from "three";

import { NOISE, clamp, disposeWorld, smooth, type Frame, type World } from "./kit";

/* --------------------------------------------------------------------------
   Runs the journey: which world is on screen, how two worlds pass through
   each other in cloud, and how the picture is graded. Knows nothing about
   what is inside a world.
   -------------------------------------------------------------------------- */

export type WorldLoader = () => Promise<World>;

export type EngineOptions = {
  canvas: HTMLCanvasElement;
  loaders: WorldLoader[];
  /** One element per world, in document order. */
  sections: HTMLElement[];
  dir: 1 | -1;
  reduced: boolean;
  onReady?: () => void;
  /** Called when the world in the middle of the screen changes. */
  onWorld?: (index: number) => void;
  /** Every frame: the world, progress through it, and the stop reached. */
  onFrame?: (world: number, p: number, s: number) => void;
  /** True while there is no picture of the place on screen worth showing. */
  onHide?: (hidden: boolean) => void;
  /** The graphics context went away, or came back. */
  onLost?: (lost: boolean) => void;
};

const QUAD = new THREE.PlaneGeometry(2, 2);
const VERT = /* glsl */ `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;

const pass = (fragmentShader: string, uniforms: Record<string, THREE.IUniform>) =>
  new THREE.ShaderMaterial({
    vertexShader: VERT,
    fragmentShader,
    uniforms,
    depthTest: false,
    depthWrite: false,
  });

export function createEngine(o: EngineOptions) {
  const renderer = new THREE.WebGLRenderer({
    canvas: o.canvas,
    antialias: false,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.info.autoReset = false;

  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const maxRatio = Math.min(window.devicePixelRatio || 1, coarse ? 1.5 : 1.75);
  let ratio = maxRatio;

  const target = (samples: number) =>
    new THREE.WebGLRenderTarget(4, 4, {
      type: THREE.HalfFloatType,
      samples,
      depthBuffer: samples > 0,
    });
  const rtA = target(coarse ? 2 : 4);
  const rtB = target(coarse ? 2 : 4);
  const mips = [target(0), target(0), target(0), target(0)];

  const quad = new THREE.Mesh(QUAD);
  quad.frustumCulled = false;
  const flat = new THREE.Scene().add(quad);
  const flatCam = new THREE.Camera();

  /* The cloud a traveller passes through between two places. */
  const MIX = /* glsl */ `
    uniform sampler2D tA,tB;uniform float uMix,uAsp,uT,uDirX;uniform vec3 uCloudA,uCloudB;
    ${NOISE}
    vec3 scene(vec2 uv){
      if(uMix<=0.) return texture2D(tA,uv).rgb;
      if(uMix>=1.) return texture2D(tB,uv).rgb;
      vec2 q=vec2(uv.x*uAsp,uv.y);
      float n=fbm(q*1.7+vec2(uT*.03*uDirX,-uMix*1.4));
      n=n*.75+fbm(q*5.+n*2.+vec2(0.,-uMix*2.6))*.25;
      float th=mix(-.35,1.35,uMix);
      float d=n*.8+uv.y*.35;
      float k=smoothstep(th+.16,th-.16,d);
      float near=exp(-pow((d-th)*3.6,2.));
      vec2 bend=vec2(n-.5,.5-n)*near*.05;
      vec3 a=texture2D(tA,uv+bend).rgb,b=texture2D(tB,uv-bend).rgb;
      vec3 cloud=mix(uCloudA,uCloudB,uMix)*(.86+.3*n);
      return mix(mix(a,b,k),cloud,clamp(near*1.15,0.,.97)*smoothstep(0.,.12,uMix)*smoothstep(1.,.88,uMix));
    }`;

  const mixU = {
    tA: { value: rtA.texture },
    tB: { value: rtB.texture },
    uMix: { value: 0 },
    uAsp: { value: 1 },
    uT: { value: 0 },
    uDirX: { value: o.dir },
    uCloudA: { value: new THREE.Color() },
    uCloudB: { value: new THREE.Color() },
  };

  const bright = pass(
    /* glsl */ `varying vec2 vUv;uniform vec2 uPx;${MIX}
    void main(){
      vec3 c=vec3(0.);
      for(int i=0;i<4;i++){vec2 q=vUv+uPx*vec2(i<2?-.5:.5,(i==0||i==2)?-.5:.5);
        vec3 s=min(scene(q),vec3(8.));float l=max(s.r,max(s.g,s.b));c+=s*smoothstep(.82,1.7,l);}
      gl_FragColor=vec4(c*.25,1.);
    }`,
    { ...mixU, uPx: { value: new THREE.Vector2() } },
  );
  const blur = pass(
    /* glsl */ `varying vec2 vUv;uniform sampler2D t;uniform vec2 uStep;
    void main(){
      vec3 c=texture2D(t,vUv).rgb*.2270270270;
      c+=(texture2D(t,vUv+uStep*1.3846).rgb+texture2D(t,vUv-uStep*1.3846).rgb)*.3162162162;
      c+=(texture2D(t,vUv+uStep*3.2308).rgb+texture2D(t,vUv-uStep*3.2308).rgb)*.0702702703;
      gl_FragColor=vec4(c,1.);
    }`,
    { t: { value: null }, uStep: { value: new THREE.Vector2() } },
  );
  const grade = pass(
    /* glsl */ `varying vec2 vUv;uniform sampler2D tG0,tG1;uniform float uExp,uBloom,uSeed;${MIX}
    vec3 tone(vec3 c){
      /* Khronos neutral: rolls off highlights, leaves the paint alone. */
      float x=min(c.r,min(c.g,c.b));float off=x<.08?x-6.25*x*x:.04;c-=off;
      float pk=max(c.r,max(c.g,c.b));const float s=.76;if(pk<s)return c;
      float d=1.-s;float np=1.-d*d/(pk+d-s);c*=np/pk;
      float g=1.-1./(.15*(pk-np)+1.);return mix(c,vec3(np),g);
    }
    void main(){
      vec3 c=scene(vUv);
      c+=(texture2D(tG0,vUv).rgb*.6+texture2D(tG1,vUv).rgb*.75)*uBloom;
      vec2 q=vUv-.5;
      c*=uExp*(1.-dot(q,q)*.42);
      c=tone(c);
      c=mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c));
      c+=(h21(gl_FragCoord.xy+uSeed)-.5)*.022;
      gl_FragColor=vec4(c,1.);
    }`,
    {
      ...mixU,
      tG0: { value: null },
      tG1: { value: null },
      uExp: { value: 1 },
      uBloom: { value: 0.6 },
      uSeed: { value: 0 },
    },
  );

  const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => {
    quad.material = m;
    renderer.setRenderTarget(to);
    renderer.render(flat, flatCam);
  };

  /* ---------------------------------------------------------------- layout */

  let W = 1;
  let H = 1;
  let tops: number[] = [];
  let heights: number[] = [];
  let stops: number[][] = [];
  let docH = 1;
  const stopEls = o.sections.map((s) => [...s.querySelectorAll<HTMLElement>("[data-stop]")]);

  const measure = () => {
    const y = window.scrollY;
    tops = o.sections.map((s) => s.getBoundingClientRect().top + y);
    heights = o.sections.map((s) => s.offsetHeight);
    stops = stopEls.map((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return r.top + y + r.height / 2;
      }),
    );
    docH = document.documentElement.scrollHeight;
  };

  /** The stop in the middle of the window, as a fraction between two stops. */
  const stopAt = (world: number, mid: number) => {
    const c = stops[world] ?? [];
    const n = c.length;
    if (n < 2) return 0;
    let k = 0;
    while (k < n - 2 && mid > c[k + 1]) k++;
    return clamp(k + (mid - c[k]) / Math.max(1, c[k + 1] - c[k]), -0.5, n - 0.5);
  };

  const resize = () => {
    // Taken from the element, not innerHeight: a phone's address bar must not
    // reallocate every render target each time it slides.
    W = o.canvas.clientWidth || window.innerWidth;
    H = o.canvas.clientHeight || window.innerHeight;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    const w = Math.round(W * ratio);
    const h = Math.round(H * ratio);
    rtA.setSize(w, h);
    rtB.setSize(w, h);
    mips[0].setSize(w >> 2, h >> 2);
    mips[1].setSize(w >> 2, h >> 2);
    mips[2].setSize(w >> 4, h >> 4);
    mips[3].setSize(w >> 4, h >> 4);
    mixU.uAsp.value = W / H;
    measure();
  };

  /* ---------------------------------------------------------------- worlds */

  const worlds: (World | undefined)[] = o.loaders.map(() => undefined);
  const pending: (Promise<void> | undefined)[] = o.loaders.map(() => undefined);
  let dead = false;

  const ensure = (i: number) => {
    if (i < 0 || i >= o.loaders.length) return Promise.resolve();
    pending[i] ??= o.loaders[i]()
      .then(async (w) => {
        if (dead) return disposeWorld(w);
        // Compile and upload off-screen, so arriving never drops a frame.
        frameFor(w, 0.02, -0.45);
        await renderer.compileAsync(w.scene, w.camera).catch(() => {});
        if (dead) return disposeWorld(w);
        worlds[i] = w;
      })
      .catch((e) => {
        // A dropped connection: leave it a moment, then ask again.
        console.warn(`World ${i} did not load.`, e);
        setTimeout(() => (pending[i] = undefined), 4000);
      });
    return pending[i]!;
  };

  /* ----------------------------------------------------------------- frame */

  const pointer = new THREE.Vector2();
  const pointerGoal = new THREE.Vector2();
  let focus: string | null = null;
  let scroll = window.scrollY;
  let last = performance.now();
  let clock = 0;
  let current = -1;
  let slow = 0;
  let fast = 0;
  /** Seconds per frame, averaged over the last third of a second or so. */
  let pace = 1 / 60;
  /** How things were before the picture was made coarser. */
  let sharp: { ratio: number; pace: number } | null = null;
  /** A pace that fewer pixels cannot improve, or 0. */
  let cap = 0;
  /** The canvas must change size, which clears it: do that before drawing. */
  let refit = false;
  let ready = false;
  let raf = 0;
  let paused = false;
  let lost = false;
  let hidden = false;
  /** Leaving for a place far away: when the picture may come back. */
  let away = 0;
  /** The world whose surroundings were asked for. */
  let wanted = -1;
  /** The world that fills the screen, or -1 while two of them are mixed. */
  let shown = -1;
  let still = "";
  let stillSince = 0;
  let drawn = 0;
  let pinned: { world: number; p: number; s: number } | null = null;

  const frameFor = (w: World, p: number, s: number, dt = 0) => {
    const f: Frame = {
      // Reduced motion: hold each stop at one view and cut between them.
      p: o.reduced ? 0.45 : clamp(p),
      s: o.reduced ? Math.max(0, Math.round(s)) : s,
      t: clock,
      dt,
      aspect: W / H,
      dir: o.dir,
      pointer,
      focus,
      reduced: o.reduced,
    };
    w.update(f);
  };

  /** Where the middle of the screen is, as a world, its progress and a mix. */
  const locate = () => {
    const vh = window.innerHeight;
    const mid = scroll + vh / 2;
    const band = vh * 0.42;
    const n = tops.length;
    let i = 0;
    while (i < n - 1 && mid >= tops[i + 1]) i++;
    const prog = (k: number) => {
      const a = k === 0 ? vh / 2 : tops[k] - band;
      const b = k === n - 1 ? docH - vh / 2 : tops[k] + heights[k] + band;
      return clamp((mid - a) / Math.max(1, b - a));
    };
    // The nearer boundary decides which pair of worlds may be mixed.
    let a = i;
    let b = i;
    let m = 0;
    if (i < n - 1 && tops[i + 1] - mid < band) {
      b = i + 1;
      m = smooth(tops[i + 1] - band, tops[i + 1] + band, mid);
    } else if (i > 0 && mid - tops[i] < band) {
      a = i - 1;
      m = smooth(tops[i] - band, tops[i] + band, mid);
    }
    return { i, a, b, m, pa: prog(a), pb: prog(b), p: prog(i), sa: stopAt(a, mid), sb: stopAt(b, mid) };
  };

  const hide = (v: boolean) => {
    if (v === hidden) return;
    hidden = v;
    o.onHide?.(v);
  };

  const render = (now: number) => {
    raf = requestAnimationFrame(render);
    if (refit) {
      refit = false;
      resize();
    }
    const raw = (now - last) / 1000;
    last = now;
    const dt = Math.min(raw, 0.05);
    clock += o.reduced ? 0 : dt;

    const goal = window.scrollY;
    // Smoothed for wheels; a reader who asked for less motion gets none of it.
    scroll = o.reduced ? goal : goal + (scroll - goal) * Math.exp(-dt * 9);
    const lag = Math.abs(goal - scroll);
    // A leap is not a flight: do not race through everything in between.
    if (lag < 0.4 || lag > window.innerHeight * 2.5) scroll = goal;
    pointer.lerp(pointerGoal, 1 - Math.exp(-dt * 4));

    let at = locate();
    if (pinned) {
      const { world, p, s } = pinned;
      at = { i: world, a: world, b: world, m: 0, pa: p, pb: p, p, sa: s, sb: s };
    }
    if (at.i !== current) {
      current = at.i;
      o.onWorld?.(current);
    }
    // Load the place being arrived at, not the ones being rushed past.
    if (wanted !== current || !pending[current]) {
      if (lag < window.innerHeight * 0.8) {
        const here = (wanted = current);
        void ensure(here).then(() => {
          if (wanted !== here || !worlds[here]) return;
          void ensure(here + 1);
          void ensure(here - 1);
        });
      }
    }
    o.onFrame?.(at.i, at.p, at.i === at.a ? at.sa : at.sb);

    const A = worlds[at.a];
    const B = worlds[at.b];
    // Until this place is ready, the painted sky behind the canvas stands in.
    hide(!worlds[at.i] || now < away);
    if (!A && !B) return;
    const two = at.a !== at.b && A && B;
    const only = two ? null : ((at.i === at.a ? A : B) ?? A ?? B)!;
    shown = !two ? worlds.indexOf(only!) : at.m < 0.25 ? at.a : at.m > 0.75 ? at.b : -1;

    // Without motion a page at rest is a picture. Draw it, then leave it.
    if (o.reduced) {
      const now2 = `${goal} ${W} ${H} ${ratio} ${focus} ${worlds.filter(Boolean).length}`;
      if (now2 !== still) {
        still = now2;
        stillSince = now;
      }
      if (now - stillSince > 4000 && now - drawn < 1000) return;
      drawn = now;
    }

    renderer.info.reset();
    if (only) {
      if (only === A) frameFor(only, at.pa, at.sa, dt);
      else frameFor(only, at.pb, at.sb, dt);
      renderer.setRenderTarget(rtA);
      renderer.render(only.scene, only.camera);
      mixU.uMix.value = 0;
      grade.uniforms.uExp.value = only.exposure ?? 1;
      grade.uniforms.uBloom.value = only.bloom ?? 0.6;
    } else {
      frameFor(A!, at.pa, at.sa, dt);
      renderer.setRenderTarget(rtA);
      renderer.render(A!.scene, A!.camera);
      frameFor(B!, at.pb, at.sb, dt);
      renderer.setRenderTarget(rtB);
      renderer.render(B!.scene, B!.camera);
      mixU.uMix.value = at.m;
      const mixn = (x: number, y: number) => x + (y - x) * at.m;
      grade.uniforms.uExp.value = mixn(A!.exposure ?? 1, B!.exposure ?? 1);
      grade.uniforms.uBloom.value = mixn(A!.bloom ?? 0.6, B!.bloom ?? 0.6);
      mixU.uCloudA.value.copy(A!.air.u.uHorizon.value).lerp(A!.air.u.uMid.value, 0.25);
      mixU.uCloudB.value.copy(B!.air.u.uHorizon.value).lerp(B!.air.u.uMid.value, 0.25);
    }
    mixU.uT.value = clock;

    bright.uniforms.uPx.value.set(1 / mips[0].width, 1 / mips[0].height);
    draw(bright, mips[0]);
    const soften = (src: number, tmp: number) => {
      blur.uniforms.t.value = mips[src].texture;
      blur.uniforms.uStep.value.set(1 / mips[tmp].width, 0);
      draw(blur, mips[tmp]);
      blur.uniforms.t.value = mips[tmp].texture;
      blur.uniforms.uStep.value.set(0, 1 / mips[src].height);
      draw(blur, mips[src]);
    };
    soften(0, 1);
    blur.uniforms.t.value = mips[0].texture;
    blur.uniforms.uStep.value.set(1 / mips[2].width, 0);
    draw(blur, mips[3]);
    blur.uniforms.t.value = mips[3].texture;
    blur.uniforms.uStep.value.set(0, 1 / mips[2].height);
    draw(blur, mips[2]);
    soften(2, 3);
    grade.uniforms.tG0.value = mips[0].texture;
    grade.uniforms.tG1.value = mips[2].texture;
    grade.uniforms.uSeed.value = o.reduced ? 0 : (clock * 61) % 97;
    draw(grade, null);

    if (!ready) {
      ready = true;
      o.onReady?.();
    }

    // Trade resolution for smoothness, never the other way round mid-scroll.
    if (raw < 0.2) {
      pace += (raw - pace) * 0.05;
      if (raw > Math.max(1 / 42, cap * 1.2)) slow++;
      else slow = Math.max(0, slow - 2);
      fast = raw < 1 / 55 ? fast + 1 : 0;
      if (fast > 120) {
        cap = 0;
        sharp = null;
      }
      if (slow > 45 && ratio > 0.8) {
        sharp ??= { ratio, pace };
        ratio = Math.max(0.8, ratio * 0.82);
        slow = 0;
        refit = true;
      } else if (slow > 45 && sharp && pace > sharp.pace * 0.92) {
        // Pixels were not the trouble: a phone that saves power draws 30 frames
        // a second whatever the picture. Give the sharpness back.
        ratio = sharp.ratio;
        cap = pace;
        sharp = null;
        slow = 0;
        refit = true;
      } else if (slow > 90 && rtA.samples) {
        // The last thing to give up is smooth edges.
        for (const t of [rtA, rtB]) {
          t.samples = 0;
          t.dispose();
        }
        slow = 0;
      } else if (fast > 900 && ratio < maxRatio) {
        ratio = Math.min(maxRatio, ratio * 1.12);
        fast = 0;
        refit = true;
      }
    }
  };

  /* ---------------------------------------------------------------- events */

  const ray = new THREE.Raycaster();
  const at = (x: number, y: number) => {
    const w = worlds[shown];
    if (!w?.picks || hidden) return null;
    const r = o.canvas.getBoundingClientRect();
    ray.setFromCamera(
      new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2),
      w.camera,
    );
    const hit = ray.intersectObjects(w.picks, true)[0]?.object;
    for (let n: THREE.Object3D | null = hit ?? null; n; n = n.parent) {
      if (typeof n.userData.slug === "string") return n.userData.slug as string;
    }
    return null;
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    pointerGoal.set((e.clientX / W) * 2 - 1, (e.clientY / H) * 2 - 1);
  };
  /** Run only while there is something to see and something to draw with. */
  const wake = () => {
    cancelAnimationFrame(raf);
    if (document.hidden || paused || lost || dead) return;
    last = performance.now();
    raf = requestAnimationFrame(render);
  };
  const onLost = (e: Event) => {
    e.preventDefault();
    lost = true;
    wake();
    o.onLost?.(true);
  };
  const onRestored = () => {
    lost = false;
    still = "";
    wake();
    o.onLost?.(false);
  };

  const ro = new ResizeObserver(() => (refit = true));
  ro.observe(o.canvas);
  const ro2 = new ResizeObserver(measure);
  o.sections.forEach((s) => ro2.observe(s));
  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("visibilitychange", wake);
  o.canvas.addEventListener("webglcontextlost", onLost);
  o.canvas.addEventListener("webglcontextrestored", onRestored);

  resize();
  raf = requestAnimationFrame(render);

  return {
    setFocus(slug: string | null) {
      focus = slug;
    },
    pick: at,
    /** Stop drawing while something else covers the scene. */
    pause(v: boolean) {
      if (v === paused) return;
      paused = v;
      wake();
    },
    /** Fade out, `go` to a place far away, and fade in once it is there. */
    leap(go: () => void) {
      if (o.reduced || lost) return go();
      away = performance.now() + 900;
      hide(true);
      setTimeout(go, 320);
    },
    /** Development only: hold one world still to look at it. */
    pin(world: number | null, s = 0) {
      const n = world === null ? 0 : stops[world].length;
      pinned = world === null ? null : { world, s, p: clamp((s + 0.5) / Math.max(1, n)) };
    },
    info: () => ({
      ...renderer.info.render,
      ratio,
      programs: renderer.info.programs?.length,
      loaded: worlds.map(Boolean),
      at: locate(),
    }),
    dispose() {
      dead = true;
      cancelAnimationFrame(raf);
      ro.disconnect();
      ro2.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", wake);
      o.canvas.removeEventListener("webglcontextlost", onLost);
      o.canvas.removeEventListener("webglcontextrestored", onRestored);
      worlds.forEach((w) => w && disposeWorld(w));
      [rtA, rtB, ...mips].forEach((r) => r.dispose());
      [bright, blur, grade].forEach((m) => m.dispose());
      renderer.dispose();
      // Browsers keep few contexts. In development the canvas is used again.
      if (process.env.NODE_ENV === "production") renderer.forceContextLoss();
    },
  };
}

export type Engine = ReturnType<typeof createEngine>;
