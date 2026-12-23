/* --------------------------------------------------------------------------
   The sound of each place: wind, water, birds, crickets and footsteps. All of
   it is filtered noise and short clicks made on the spot. There is no music
   here, and nothing that sounds like it.
   -------------------------------------------------------------------------- */

type Bed = { out: GainNode; level: number };

export function createSound() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  const limit = ctx.createDynamicsCompressor();
  master.connect(limit).connect(ctx.destination);
  const { sampleRate: rate } = ctx;

  const noise = (seconds: number, brown = false) => {
    const b = ctx.createBuffer(1, rate * seconds, rate);
    const d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      last = brown ? (last + 0.02 * w) / 1.02 : w;
      d[i] = brown ? last * 3.2 : w;
    }
    // Join the ends, so the loop has no seam to hear.
    const n = Math.floor(rate * 0.3);
    for (let i = 0; i < n; i++) {
      const k = i / n;
      d[i] = d[i] * k + d[d.length - n + i] * (1 - k);
    }
    return b;
  };
  const white = noise(3);
  const brown = noise(7, true);

  const filter = (type: BiquadFilterType, f: number, q = 0.7) => {
    const n = ctx.createBiquadFilter();
    n.type = type;
    n.frequency.value = f;
    n.Q.value = q;
    return n;
  };
  const gain = (v: number) => {
    const g = ctx.createGain();
    g.gain.value = v;
    return g;
  };
  /** Slow drift on any parameter: gusts, waves, the breath of a canyon. */
  const drift = (p: AudioParam, hz: number, depth: number) => {
    const o = ctx.createOscillator();
    o.frequency.value = hz;
    const g = gain(depth);
    o.connect(g).connect(p);
    o.start();
  };
  const loop = (buffer: AudioBuffer, speed: number, ...chain: AudioNode[]) => {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = speed;
    let node: AudioNode = s;
    for (const n of chain) node = node.connect(n);
    s.start(0, Math.random() * buffer.duration);
  };
  const bed = (level: number, build: (out: GainNode) => void): Bed => {
    const out = gain(0);
    out.connect(master);
    build(out);
    return { out, level };
  };

  /** Wind: brown noise through a wandering window. */
  const wind = (f: number, q: number, sway: number, level: number) =>
    bed(level, (out) => {
      const w = filter("bandpass", f, q);
      drift(w.frequency, 0.07, f * sway);
      drift(w.frequency, 0.19, f * sway * 0.4);
      const g = gain(0.7);
      drift(g.gain, 0.11, 0.25);
      loop(brown, 1, w, g, out);
    });
  /** Small waves on a flat shore. */
  const lapping = bed(0.5, (out) => {
    for (const [hz, f, at] of [[0.13, 620, 0.5], [0.09, 380, 0.7]] as const) {
      const g = gain(at * 0.4);
      drift(g.gain, hz, at * 0.38);
      loop(white, 0.6 + hz, filter("lowpass", f), g, out);
    }
  });
  /** A basin filling in a courtyard. */
  const basin = bed(0.09, (out) => {
    const g = gain(0.6);
    drift(g.gain, 6.3, 0.14);
    drift(g.gain, 2.1, 0.12);
    loop(white, 0.9, filter("bandpass", 1900, 0.9), g, out);
    loop(white, 0.5, filter("bandpass", 700, 1.4), gain(0.5), out);
  });
  /** Crickets: a high buzz, chopped into chirps. */
  const crickets = bed(0.035, (out) => {
    for (const [f, trill, chirp] of [[4300, 31, 2.1], [4750, 27, 1.7]] as const) {
      const g = gain(0.25);
      drift(g.gain, trill, 0.25);
      const g2 = gain(0.35);
      drift(g2.gain, chirp, 0.35);
      loop(white, 1, filter("bandpass", f, 34), g, g2, gain(9), out);
    }
  });
  const breeze = wind(420, 0.6, 0.35, 0.42);
  const gorge = wind(210, 2.6, 0.3, 0.75);
  const desert = wind(150, 0.8, 0.4, 0.75);
  const hum = bed(0.16, (out) => loop(brown, 0.6, filter("lowpass", 160), out));

  /** Which beds belong to which place, by index. */
  const scenes: Bed[][] = [
    [breeze, hum],
    [breeze, hum],
    [breeze],
    [basin],
    [gorge],
    [lapping],
    [desert],
    [crickets, hum],
  ];
  const beds = [breeze, gorge, desert, lapping, basin, crickets, hum];

  /** One short sound shaped out of noise. */
  const puff = (o: {
    at?: number;
    f: number;
    f1?: number;
    q?: number;
    type?: BiquadFilterType;
    len: number;
    level: number;
    attack?: number;
    pan?: number;
  }) => {
    const t = ctx.currentTime + (o.at ?? 0);
    const s = ctx.createBufferSource();
    s.buffer = white;
    const f = filter(o.type ?? "bandpass", o.f, o.q ?? 1);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + o.len);
    const g = gain(0);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.level, t + (o.attack ?? 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.len);
    const p = ctx.createStereoPanner();
    p.pan.value = o.pan ?? 0;
    s.connect(f).connect(g).connect(p).connect(master);
    s.start(t, Math.random() * 2);
    s.stop(t + o.len + 0.05);
  };
  const thump = (f: number, len: number, level: number) => {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(f, t);
    o.frequency.exponentialRampToValueAtTime(f * 0.4, t + len);
    const g = gain(0);
    g.gain.setValueAtTime(level, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + len);
  };
  /** A sparrow, a few houses away. */
  const bird = () => {
    const pan = Math.random() * 1.6 - 0.8;
    const base = 3100 + Math.random() * 1500;
    const n = 1 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const t = ctx.currentTime + i * (0.09 + Math.random() * 0.05);
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(base * (1.1 + Math.random() * 0.25), t);
      o.frequency.exponentialRampToValueAtTime(base * 0.82, t + 0.055);
      const g = gain(0);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.011, t + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      o.connect(g).connect(p).connect(master);
      o.start(t);
      o.stop(t + 0.08);
    }
  };

  let on = false;
  let rest: ReturnType<typeof setTimeout> | undefined;
  let place = 0;
  let stride = 0;
  let foot = 1;
  let nextBird = 0;

  const mix = () => {
    for (const b of beds) {
      const v = scenes[place].includes(b) ? b.level : 0;
      b.out.gain.setTargetAtTime(v, ctx.currentTime, 0.9);
    }
  };

  const sfx = {
    /** A pebble: something under the pointer answered. */
    tick: () => puff({ f: 2600, q: 5, len: 0.05, level: 0.09 }),
    /** A heavy door on felt. */
    open: () => {
      thump(120, 0.22, 0.2);
      puff({ f: 500, f1: 1500, q: 0.8, len: 0.32, level: 0.05, attack: 0.06 });
    },
    close: () => {
      thump(90, 0.18, 0.18);
      puff({ f: 1300, f1: 420, q: 0.8, len: 0.24, level: 0.045, attack: 0.02 });
    },
    step: () => {
      foot = -foot;
      thump(82 + Math.random() * 16, 0.09, 0.07);
      puff({ f: 900 + Math.random() * 500, q: 0.8, len: 0.075, level: 0.045, pan: foot * 0.18 });
      puff({ at: 0.05, f: 2400, q: 1.4, len: 0.05, level: 0.014, pan: foot * 0.18 });
    },
    kick: () => {
      thump(150, 0.14, 0.34);
      puff({ f: 1500, q: 0.6, len: 0.06, level: 0.13 });
    },
    /** Through the cloud between two places. */
    pass: () => {
      puff({ f: 260, f1: 1100, q: 0.7, len: 1.5, level: 0.16, attack: 0.55, pan: -0.3 });
      puff({ at: 0.15, f: 900, f1: 220, q: 0.7, len: 1.6, level: 0.12, attack: 0.6, pan: 0.3 });
    },
    /** A light switch somewhere in the city. */
    lamp: () => puff({ f: 3400 + Math.random() * 1800, q: 9, len: 0.03, level: 0.05, pan: Math.random() * 1.6 - 0.8 }),
  };

  return {
    ctx,
    enable(v: boolean) {
      on = v;
      if (v) {
        void ctx.resume();
        mix();
      }
      master.gain.setTargetAtTime(v ? 0.9 : 0, ctx.currentTime, v ? 0.5 : 0.12);
      clearTimeout(rest);
      if (!v) rest = setTimeout(() => void ctx.suspend(), 700);
    },
    /** Silence while the tab is in the background. */
    pause(hidden: boolean) {
      if (on) void (hidden ? ctx.suspend() : ctx.resume());
    },
    place(i: number) {
      if (i === place) return;
      place = i;
      if (!on) return;
      mix();
      sfx.pass();
    },
    /** Called every frame with where the reader is. */
    move(world: number, s: number, before: number) {
      if (!on) return;
      if (world <= 1 && ctx.currentTime > nextBird) {
        if (nextBird) bird();
        nextBird = ctx.currentTime + 1.4 + Math.random() * 5;
      }
      // One footfall per stretch of stair or arcade actually walked.
      if (world === 1 || world === 3) {
        const at = Math.floor(s * (world === 1 ? 11 : 5));
        if (at !== stride) {
          stride = at;
          sfx.step();
        }
      }
      if (world === 2 && (before - 0.62) * (s - 0.62) < 0) sfx.kick();
      if (world === 7 && s > 1.05 && s < 1.9 && Math.random() < Math.abs(s - before) * 45) sfx.lamp();
    },
    play: (name: keyof typeof sfx) => {
      if (on) sfx[name]();
    },
    dispose() {
      clearTimeout(rest);
      void ctx.close();
    },
  };
}

export type Sound = ReturnType<typeof createSound>;
