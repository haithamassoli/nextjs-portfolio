/* --------------------------------------------------------------------------
   Foley. Every sound is filtered noise with a low Q, so nothing has a pitch:
   effects only, no music and no tones.
   -------------------------------------------------------------------------- */

type Hit = {
  dur: number;
  type?: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  vol: number;
  attack?: number;
  at?: number;
};

const grains = (n: number, gap: number, hit: Hit): Hit[] =>
  Array.from({ length: n }, (_, i) => ({
    ...hit,
    from: hit.from * (0.75 + Math.random() * 0.5),
    vol: hit.vol * (0.35 + Math.random() * 0.65),
    at: i * gap * (0.6 + Math.random() * 0.8),
  }));

const FOLEY = {
  tap: () => [{ dur: 0.03, from: 2400, to: 1500, vol: 0.3 }],
  switch: () => [
    { dur: 0.025, from: 3200, to: 2000, vol: 0.4 },
    { dur: 0.04, from: 1300, to: 700, vol: 0.45, at: 0.05 },
  ],
  snap: () => [
    { dur: 0.04, type: "highpass", from: 2200, vol: 0.35 },
    { dur: 0.09, from: 900, to: 400, vol: 0.3, at: 0.008 },
  ],
  paper: () => grains(9, 0.035, { dur: 0.09, from: 3400, to: 5200, q: 0.6, vol: 0.22, attack: 0.02 }),
  page: () => [
    { dur: 0.5, from: 700, to: 3800, q: 0.5, vol: 0.2, attack: 0.25 },
    ...grains(8, 0.05, { dur: 0.08, from: 4200, q: 0.6, vol: 0.12, attack: 0.015 }),
    { dur: 0.12, type: "lowpass", from: 420, to: 160, vol: 0.4, at: 0.45 },
  ],
  slide: () => [{ dur: 0.28, from: 1100, to: 1900, q: 0.6, vol: 0.16, attack: 0.08 }],
  scratch: () => grains(3, 0.05, { dur: 0.07, from: 4300, to: 3000, q: 0.8, vol: 0.12, attack: 0.02 }),
  thud: () => [
    { dur: 0.2, type: "lowpass", from: 260, to: 90, vol: 0.8 },
    { dur: 0.03, from: 1500, vol: 0.12 },
  ],
  wood: () => [
    { dur: 0.08, from: 620, to: 380, q: 1, vol: 0.55 },
    { dur: 0.02, type: "highpass", from: 2600, vol: 0.12 },
  ],
  bend: () => grains(7, 0.045, { dur: 0.03, from: 2600, to: 1700, q: 1, vol: 0.13 }),
  cloth: () => [{ dur: 0.7, type: "lowpass", from: 500, to: 1100, vol: 0.22, attack: 0.3 }],
} satisfies Record<string, () => Hit[]>;

export type Foley = keyof typeof FOLEY;

export class Sound {
  private ctx?: AudioContext;
  private out?: AudioNode;
  private noise?: AudioBuffer;
  private last = new Map<Foley, number>();
  on = false;

  /** Call from a click: browsers refuse audio before one. */
  set(on: boolean) {
    this.on = on;
    if (!on) {
      void this.ctx?.suspend();
      return;
    }
    if (!this.ctx) {
      const ctx = new AudioContext();
      const gain = ctx.createGain();
      gain.gain.value = 0.7;
      gain.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
      const noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      Object.assign(this, { ctx, out: gain, noise });
    }
    void this.ctx?.resume();
  }

  play = (name: Foley) => {
    const { ctx, out, noise } = this;
    if (!this.on || !ctx || !out || !noise || document.hidden) return;
    const now = ctx.currentTime;
    if (now - (this.last.get(name) ?? -1) < 0.06) return;
    this.last.set(name, now);
    for (const h of FOLEY[name]() as Hit[]) {
      const t = now + (h.at ?? 0);
      const src = ctx.createBufferSource();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      src.buffer = noise;
      src.loop = true;
      filter.type = h.type ?? "bandpass";
      filter.Q.value = h.q ?? 0.8;
      filter.frequency.setValueAtTime(h.from, t);
      filter.frequency.exponentialRampToValueAtTime(h.to ?? h.from, t + h.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(h.vol, t + (h.attack ?? 0.003));
      gain.gain.exponentialRampToValueAtTime(0.0001, t + h.dur);
      src.connect(filter).connect(gain).connect(out);
      src.start(t, Math.random() * 0.9);
      src.stop(t + h.dur + 0.02);
    }
  };

  close() {
    void this.ctx?.close();
    this.ctx = undefined;
    this.on = false;
  }
}
