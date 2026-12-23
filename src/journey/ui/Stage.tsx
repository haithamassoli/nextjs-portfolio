"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { dirOf, href, type Locale } from "@/libs/i18n";
import type { Engine } from "../engine/engine";
import type { WorldData } from "../engine/worlds";
import { places as stops } from "../places";
import { clock, prayerTimes } from "../prayer";
import { createSound, type Sound } from "../sound";

/* --------------------------------------------------------------------------
   Everything that is not words: the canvas behind the page, the day drawn
   across the top, and the sound. The page reads fine without any of it.
   -------------------------------------------------------------------------- */

type Labels = Record<
  | "day"
  | "lang"
  | "langAria"
  | "sound"
  | "soundOn"
  | "soundOff"
  | "contact"
  | "am"
  | "pm",
  string
>;

type Props = {
  lang: Locale;
  other: Locale;
  places: { id: string; name: string; when: string }[];
  labels: Labels;
  world: Omit<WorldData, "dir" | "coarse" | "sky"> & {
    groups: { name: string; items: string[] }[];
    days: number[];
  };
};

/* The height of the sun at each stop: 1 at noon, 0 on the horizon. */
const SUN = [-0.34, 0.42, 1, 0.84, 0.46, 0, -0.42, -0.76, -0.9];
const LEGS = SUN.length - 1;
const HI = 6;
const LO = 42;
const sunAt = (t: number) => {
  const i = Math.min(LEGS - 1, Math.max(0, Math.floor(t)));
  const k = t - i;
  const [a, b, c, d] = [SUN[i - 1] ?? SUN[i], SUN[i], SUN[i + 1], SUN[i + 2] ?? SUN[i + 1]];
  // Catmull-Rom, so the day has no corners.
  return 0.5 * (2 * b + (c - a) * k + (2 * a - 5 * b + 4 * c - d) * k * k + (3 * b - a - 3 * c + d) * k ** 3);
};
const yOf = (t: number) => HI + ((1 - sunAt(t)) / 1.9) * (LO - HI);
const PATH = Array.from({ length: 81 }, (_, i) => {
  const t = (i / 80) * LEGS;
  return `${i ? "L" : "M"}${((t / LEGS) * 400).toFixed(1)} ${yOf(t).toFixed(1)}`;
}).join("");
const HORIZON = HI + (1 / 1.9) * (LO - HI);

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export default function Stage({ lang, other, places, labels: l, world }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const sound = useRef<Sound | null>(null);
  const time = useRef<HTMLTimeElement>(null);
  const sun = useRef<HTMLSpanElement>(null);
  /** What covers the scene completely, if anything does. */
  const under = useRef({ sheet: false, end: false });
  const [place, setPlace] = useState(0);
  const [on, setOn] = useState(false);
  const router = useRouter();
  const path = usePathname();

  /** Rest the graphics chip while nobody can see what it draws. */
  const rest = () => engine.current?.pause(under.current.sheet || under.current.end);

  /* ------------------------------------------------------- where we are */
  useEffect(() => {
    const root = document.documentElement;
    const sections = stops.map((s) => document.getElementById(s.id)!);
    const end = document.getElementById("contact")!;
    const today = prayerTimes(new Date());
    let raf = 0;
    let was = -1;

    const read = () => {
      raf = 0;
      const mid = window.innerHeight / 2;
      let i = 0;
      sections.forEach((s, k) => {
        if (s.getBoundingClientRect().top <= mid) i = k;
      });
      const r = sections[i].getBoundingClientRect();
      const lead = i ? 0 : mid;
      const p = clamp((mid - r.top - lead) / Math.max(1, r.height - lead));
      const next = stops[i + 1]?.at(today) ?? today.isha + 1.5;
      const now = stops[i].at(today) + (next - stops[i].at(today)) * p;
      if (time.current) time.current.textContent = `${clock(now)} ${now % 24 < 12 ? l.am : l.pm}`;
      sun.current?.style.setProperty("--x", `${((i + p) / LEGS) * 100}%`);
      sun.current?.style.setProperty("--y", `${yOf(i + p)}px`);
      sun.current?.toggleAttribute("data-moon", i + p > 5.2);
      under.current.end = end.getBoundingClientRect().top <= 0;
      rest();
      if (i !== was) {
        was = i;
        root.dataset.place = stops[i].id;
        setPlace(i);
      }
    };
    const soon = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", soon);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", soon);
    };
  }, [l.am, l.pm]);

  /* --------------------------------------------------------- the worlds */
  useEffect(() => {
    let gone = false;
    let before = 0;
    const root = document.documentElement;
    const dir = dirOf(lang) === "rtl" ? -1 : 1;

    void Promise.all([import("../engine/engine"), import("../engine/worlds")])
      .then(([{ createEngine }, { loaders }]) => {
        if (gone || !canvas.current) return;
        const { groups, days, ...rest } = world;
        engine.current = createEngine({
          canvas: canvas.current,
          sections: stops.map((s) => document.getElementById(s.id)!),
          dir,
          reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          loaders: loaders({
            ...rest,
            dir,
            coarse: window.matchMedia("(pointer: coarse)").matches,
            sky: { groups, days, rtl: dir < 0, portrait: innerWidth < innerHeight },
          }),
          onReady: () => root.setAttribute("data-live", ""),
          onHide: (v) => root.toggleAttribute("data-away", v),
          onLost: (v) => root.toggleAttribute("data-live", !v),
          onWorld: (i) => sound.current?.place(i),
          onFrame: (i, _, s) => {
            sound.current?.move(i, s, before);
            before = s;
          },
        });
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __j: engine.current });
      })
      // No WebGL: the painted skies behind the page stay.
      .catch((e) => console.warn("The 3D scenes could not start.", e));

    return () => {
      gone = true;
      root.removeAttribute("data-live");
      root.removeAttribute("data-away");
      engine.current?.dispose();
      engine.current = null;
      sound.current?.dispose();
      sound.current = null;
    };
    // The page never changes its data while it is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ------------------------------------- the page and the scene, linked */
  useEffect(() => {
    const url = (slug: string) => `${href(lang, "new")}/work/${slug}`;
    let lit: string | null = null;
    let raf = 0;

    const light = (slug: string | null) => {
      if (slug === lit) return;
      lit = slug;
      engine.current?.setFocus(slug);
      document.querySelectorAll("[data-lit]").forEach((n) => n.removeAttribute("data-lit"));
      if (!slug) return;
      sound.current?.play("tick");
      document.querySelectorAll(`[data-focus="${slug}"]`).forEach((n) => n.setAttribute("data-lit", ""));
      if (!slug.startsWith("group:")) router.prefetch(url(slug));
    };
    /** Null when the pointer is over words, which keep their own clicks. */
    const inScene = (e: MouseEvent) =>
      (e.target as Element).closest?.("a,button,input,textarea,summary,dialog,.plate,.hud,.archive,.ending")
        ? null
        : (engine.current?.pick(e.clientX, e.clientY) ?? null);

    const over = (e: Event) => {
      const el = (e.target as Element).closest?.<HTMLElement>("[data-focus]");
      if (el) light(el.dataset.focus!);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch" || raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        if ((e.target as Element).closest?.("[data-focus]")) return;
        const slug = inScene(e);
        document.documentElement.toggleAttribute("data-point", !!slug);
        light(slug);
      });
    };
    /** A link to a place far down the page flies there above the clouds. */
    const leap = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href^="#"]');
      const to = a && document.getElementById(a.hash.slice(1));
      if (!to || !engine.current || e.metaKey || e.ctrlKey || e.shiftKey) return false;
      if (Math.abs(to.getBoundingClientRect().top) < innerHeight * 2.5) return false;
      e.preventDefault();
      engine.current.leap(() => {
        history.pushState(null, "", a.hash);
        to.scrollIntoView({ behavior: "instant" });
        // Keep the keyboard where the reader now is, as a plain link would.
        to.tabIndex = -1;
        to.focus({ preventScroll: true });
      });
      return true;
    };
    const click = (e: MouseEvent) => {
      if (leap(e)) return;
      const link = (e.target as Element).closest?.("a[data-open]");
      if (link) {
        if (!e.metaKey && !e.ctrlKey) sound.current?.play("open");
        return;
      }
      const slug = inScene(e);
      if (!slug) return;
      sound.current?.play("open");
      router.push(url(slug), { scroll: false });
    };
    const hide = () => sound.current?.pause(document.hidden);

    document.addEventListener("pointerover", over);
    document.addEventListener("focusin", over);
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("click", click);
    document.addEventListener("visibilitychange", hide);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("pointerover", over);
      document.removeEventListener("focusin", over);
      document.removeEventListener("pointermove", move);
      document.removeEventListener("click", click);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [lang, router]);

  /* A sheet closing sounds like one. */
  const open = path.includes("/work/");
  const wasOpen = useRef(open);
  useEffect(() => {
    if (wasOpen.current && !open) sound.current?.play("close");
    wasOpen.current = open;
    // Only on a small screen does the sheet cover everything.
    under.current.sheet = open && window.matchMedia("(max-width: 54rem)").matches;
    rest();
  }, [open]);

  const toggle = () => {
    const next = !on;
    setOn(next);
    // Made inside the click itself: Safari allows sound to start nowhere else.
    if (next) sound.current ??= createSound();
    sound.current?.place(place);
    sound.current?.enable(next);
  };

  return (
    <>
      <div className="sky" aria-hidden="true" />
      <canvas ref={canvas} className="scene" aria-hidden="true" />
      <header className="hud">
        <p className="here">
          <b>{places[place].name}</b>
          <time ref={time} suppressHydrationWarning />
        </p>
        <nav className="day" aria-label={l.day}>
          <svg viewBox="0 0 400 48" preserveAspectRatio="none" aria-hidden="true">
            <path className="land" d={`M0 ${HORIZON}H400`} />
            <path d={PATH} />
          </svg>
          <ol>
            {places.map((p, i) => (
              <li key={p.id} style={{ "--x": `${(i / LEGS) * 100}%`, "--y": `${yOf(i)}px` } as React.CSSProperties}>
                <a
                  href={`#${p.id}`}
                  aria-label={`${p.name}${lang === "ar" ? "،" : ","} ${p.when}`}
                  aria-current={i === place ? "location" : undefined}
                >
                  <span>
                    {p.name}
                    <small> {p.when}</small>
                  </span>
                </a>
              </li>
            ))}
          </ol>
          <span ref={sun} className="sun" aria-hidden="true" />
        </nav>
        <div className="tools">
          <button type="button" aria-pressed={on} onClick={toggle} title={on ? l.soundOff : l.soundOn}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path className="cone" d="M4 9.5v5h3.6L13 19V5L7.6 9.5z" />
              {on ? <path d="M16 9a4.2 4.2 0 010 6M18.6 6.4a8 8 0 010 11.2" /> : <path d="M16.5 9.5l5 5M21.5 9.5l-5 5" />}
            </svg>
            <span>{l.sound}</span>
          </button>
          {/* A full load: the scenes are painted for one language. */}
          <a
            href={`${href(other, "new")}${place ? `#${places[place].id}` : ""}`}
            hrefLang={other}
            lang={other}
            title={l.langAria}
          >
            {l.lang}
          </a>
          <a href="#contact" className="to-contact">
            {l.contact}
          </a>
        </div>
      </header>
    </>
  );
}
