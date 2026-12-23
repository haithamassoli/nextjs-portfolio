import { createSfx } from "@/libs/sfx";

/**
 * The city's sounds. Everything is synthesised and nothing is music: no
 * melody, no instruments, only steps, shutters, switches, birds, cats and wind.
 */
export function createAudio() {
  const ctx = new AudioContext();
  const fx = createSfx(ctx);
  const { tone, hiss, bus } = fx;
  const LEVEL = 0.85;
  let muted = false;

  // Wind, always there and never the same.
  const wind = ctx.createGain();
  wind.gain.value = 0;
  {
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      last = last * 0.985 + (Math.random() * 2 - 1) * 0.015;
      d[i] = last * 6;
    }
    // Fade the seam, or the loop clicks.
    const n = 4000;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      d[i] = d[i] * t + d[d.length - n + i] * (1 - t);
    }
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    src.loopEnd = 4 - n / ctx.sampleRate;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = 420;
    band.Q.value = 0.5;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 0.07;
    depth.gain.value = 190;
    lfo.connect(depth).connect(band.frequency);
    lfo.start();
    src.connect(band).connect(wind).connect(bus);
    src.start();
  }

  const now = () => ctx.currentTime + 0.005;
  let nextCricket = 0;
  let foot = 1;
  let combo = 0;
  let comboAt = 0;

  /** A voice: a buzzing source through two moving formants. */
  const meow = (pan: number) => {
    const t = now();
    const f = 1 + (Math.random() - 0.5) * 0.24;
    const o = ctx.createOscillator();
    const env = ctx.createGain();
    const p = ctx.createStereoPanner();
    o.type = "sawtooth";
    o.frequency.setValueAtTime(430 * f, t);
    o.frequency.linearRampToValueAtTime(640 * f, t + 0.16);
    o.frequency.linearRampToValueAtTime(400 * f, t + 0.55);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(0.5, t + 0.07);
    env.gain.setValueAtTime(0.5, t + 0.28);
    env.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    p.pan.value = pan;
    for (const [a, b, q, g] of [[700, 1150, 6, 0.6], [2100, 1500, 8, 0.35]]) {
      const band = ctx.createBiquadFilter();
      const amount = ctx.createGain();
      band.type = "bandpass";
      band.Q.value = q;
      band.frequency.setValueAtTime(a, t);
      band.frequency.linearRampToValueAtTime(b, t + 0.22);
      band.frequency.linearRampToValueAtTime(a * 0.8, t + 0.55);
      amount.gain.value = g;
      o.connect(band).connect(amount).connect(env);
    }
    env.connect(p).connect(bus);
    o.start(t);
    o.stop(t + 0.65);
    // And a purr after it.
    for (let i = 0; i < 22; i++) hiss(t + 0.75 + i * 0.045, 0.035, "lowpass", 260, 180, 1, 0.13, { wet: 0, pan });
  };

  return {
    resume: () => ctx.resume(),
    setMuted(value: boolean) {
      muted = value;
      bus.gain.setTargetAtTime(value ? 0 : LEVEL, ctx.currentTime, 0.05);
    },
    /** Pauses the clock too, so a hidden tab costs nothing. */
    setAwake(awake: boolean) {
      void (awake ? ctx.resume() : ctx.suspend());
    },
    /** Stops the wind while the notebook is open; `ambience` brings it back. */
    hush: () => wind.gain.setTargetAtTime(0, ctx.currentTime, 0.2),
    ambience(dt: number, night: number, height: number) {
      if (muted || ctx.state !== "running") return;
      wind.gain.setTargetAtTime(0.1 + height * 0.02, ctx.currentTime, 0.8);
      nextCricket -= dt;
      if (night > 0.25 && nextCricket <= 0) {
        nextCricket = 0.7 + Math.random() * 2.6;
        const t = now();
        const pan = Math.random() * 1.6 - 0.8;
        const f = 4100 + Math.random() * 500;
        for (let i = 0; i < 3 + Math.floor(Math.random() * 3); i++)
          tone(t + i * 0.07, 0.045, f, f * 0.99, 0.012 * night, "sine", { pan, wet: 0.3 });
      }
    },
    step(surface: "stone" | "grass" | "road") {
      foot = -foot;
      const t = now();
      const f = surface === "grass" ? 520 : surface === "road" ? 900 : 1500;
      hiss(t, surface === "grass" ? 0.1 : 0.055, "bandpass", f * (0.9 + Math.random() * 0.2), f * 0.6, 1.4, 0.12, { pan: foot * 0.12, wet: 0.08 });
      tone(t, 0.05, 130, 70, 0.1, "sine", { wet: 0 });
    },
    jump: () => hiss(now(), 0.16, "bandpass", 500, 1500, 0.9, 0.14, { attack: 0.05, wet: 0.05 }),
    land: (force: number) => tone(now(), 0.14, 120, 46, Math.min(0.5, 0.08 + force * 0.03), "sine", { wet: 0.05 }),
    page: () => hiss(now(), 0.2, "highpass", 1800, 5200, 0.6, 0.12, { attack: 0.06, pan: 0.3, pan1: -0.3 }),
    /** A roller shutter going up, then the shop's lights catching. */
    shutter() {
      const t = now();
      for (let i = 0; i < 17; i++) {
        const at = t + 0.62 * (i / 17) ** 0.85;
        hiss(at, 0.03, "bandpass", 1500 + (i % 3) * 500 + i * 40, 900, 5, 0.3, { wet: 0.2 });
        tone(at, 0.03, 190, 120, 0.09, "square", { wet: 0 });
      }
      hiss(t, 0.66, "bandpass", 240, 620, 0.8, 0.22, { attack: 0.1, wet: 0.2 });
      fx.impact(t + 0.68, 0.28);
      for (const [d, v] of [[0.8, 0.2], [0.9, 0.12], [1.02, 0.24]] as const) fx.tick(t + d, 3400, v);
    },
    commit() {
      const t = ctx.currentTime;
      combo = t - comboAt < 1.4 ? Math.min(combo + 1, 9) : 0;
      comboAt = t;
      tone(now(), 0.05, 900 + combo * 70, 1500 + combo * 90, 0.13, "sine", { wet: 0.1 });
      fx.tick(now() + 0.012, 4200, 0.06);
    },
    note() {
      const t = now();
      hiss(t, 0.24, "bandpass", 500, 3600, 3, 0.3, { attack: 0.2, wet: 0.1 });
      fx.pop(t + 0.24, 0.34);
    },
    lantern() {
      const t = now();
      fx.tick(t, 1900, 0.25);
      hiss(t + 0.04, 0.5, "bandpass", 700, 300, 0.7, 0.24, { attack: 0.04, wet: 0.3 });
    },
    painted: (i: number) => {
      fx.tick(now(), 1300 + (i % 7) * 140, 0.16);
      hiss(now(), 0.07, "highpass", 3000, 5000, 0.7, 0.05);
    },
    column() {
      const t = now();
      tone(t, 0.5, 88, 40, 0.55, "sine", { wet: 0.5 });
      hiss(t, 0.4, "lowpass", 900, 200, 0.7, 0.24, { wet: 0.6 });
    },
    boot() {
      const t = now();
      fx.tick(t, 2200, 0.25);
      hiss(t + 0.05, 1.7, "bandpass", 300, 1300, 4, 0.1, { attack: 1.2, wet: 0.1 });
      fx.bwup(t + 1.75);
    },
    deny: () => tone(now(), 0.14, 170, 120, 0.2, "square", { wet: 0 }),
    kick(power: number) {
      const t = now();
      tone(t, 0.12, 210, 70, 0.3 + power * 0.03, "sine", { wet: 0.08 });
      hiss(t, 0.03, "highpass", 1800, 1800, 0.7, 0.14);
    },
    post: () => {
      const t = now();
      tone(t, 0.3, 780, 740, 0.16, "triangle", { wet: 0.2 });
      hiss(t, 0.03, "highpass", 2500, 2500, 0.7, 0.2);
    },
    goal() {
      const t = now();
      // A whistle, then the neighbours.
      for (let i = 0; i < 9; i++) tone(t + i * 0.035, 0.034, i % 2 ? 2650 : 2850, 2750, 0.09, "sine", { wet: 0.3 });
      for (let i = 0; i < 6; i++)
        hiss(t + 0.2 + i * 0.06, 1.3 + Math.random() * 0.5, "bandpass", 500 + i * 190, 900 + i * 130, 2.2, 0.16, {
          attack: 0.25, pan: i / 3 - 0.8, pan1: 0, wet: 0.5,
        });
    },
    meow,
    flutter() {
      const t = now();
      for (let i = 0; i < 46; i++)
        hiss(t + (i / 46) * 1.5 + Math.random() * 0.03, 0.035, "bandpass", 900 + Math.random() * 900, 500, 1.4, 0.16 * (1 - i / 50), {
          pan: Math.random() * 1.4 - 0.7, wet: 0.15,
        });
    },
    honk(dx: number) {
      const t = now();
      const pan = Math.max(-0.8, Math.min(0.8, dx / 8));
      for (const at of [0, 0.17]) {
        tone(t + at, 0.12, 425, 420, 0.1, "square", { pan, wet: 0.2, attack: 0.01 });
        tone(t + at, 0.12, 510, 505, 0.08, "square", { pan, wet: 0.2, attack: 0.01 });
      }
    },
    taxi() {
      const t = now();
      hiss(t, 0.09, "lowpass", 900, 200, 1, 0.5);
      hiss(t + 0.1, 1.3, "lowpass", 160, 520, 3, 0.55, { attack: 0.8, wet: 0.1 });
      fx.whoosh(t + 0.35, 1, 300, 1400, -0.8, 0.8, 0.3);
    },
    /** The power coming back on: a hum, a breaker, then a street of switches. */
    hill() {
      const t = now();
      tone(t, 0.9, 48, 100, 0.35, "sawtooth", { attack: 0.7, wet: 0.1 });
      fx.impact(t + 0.9, 0.7);
      for (let i = 0; i < 26; i++)
        fx.tick(t + 1 + (i / 26) ** 1.4 * 1.8, 2000 + Math.random() * 2400, 0.14 * (1 - i / 34));
    },
    whoosh: () => fx.whoosh(now(), 1.4, 220, 900, -0.5, 0.5, 0.35),
    /** One soft drop of water, for a remembrance. */
    drop() {
      const t = now();
      tone(t, 0.09, 620, 1350, 0.12, "sine", { wet: 0.9 });
    },
    dispose: () => void ctx.close(),
  };
}

export type GameAudio = ReturnType<typeof createAudio>;
