"use client";

import { useEffect, useRef, useState } from "react";

import { ContactLinks, StoryShell, Works, useStory } from "../Shell";
import type { StoryData } from "../types";
import { DRAWINGS, svgPath } from "./drawings";
import type { WireEngine } from "./engine";
import { STOPS, words, type Stop } from "./stops";
import { useContextLife } from "../useScene";
import "./wire.css";

export default function Wire({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="wire" data={data} className={fonts}>
      <Scene />
    </StoryShell>
  );
}

function Scene() {
  const { data, rtl, play } = useStory();
  const canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<WireEngine>(null);
  const [ready, setReady] = useState(false);
  const { life, lost } = useContextLife(canvas);
  const live = ready && !lost;
  const [lamp, setLamp] = useState(true);
  const lit = useRef(true);
  const w = words[data.lang];

  useEffect(() => {
    let gone = false;
    let stop = () => {};
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = matchMedia("(max-width: 860px)");
    void import("./engine")
      .then(({ WireEngine }) => {
        const el = canvas.current;
        if (gone || !el) return;
        let last = -1;
        const e = new WireEngine({
          canvas: el,
          drawings: STOPS.map((s) => s.drawing),
          reduced,
          place: () =>
            narrow.matches
              ? { x: 0, y: 0.34, width: 0.94 }
              : { x: rtl ? -0.29 : 0.29, y: -0.16, width: 0.7 },
          onSettle: (i) => {
            if (last >= 0 && i !== last) play("tap");
            last = i;
          },
        });
        engine.current = e;
        e.lampOn = lit.current;
        const sections = [...document.querySelectorAll<HTMLElement>(".wire-stop")];
        let bent = 0;
        // On a phone the words start under the wire, however long they are.
        const middle = (s: HTMLElement) =>
          s.offsetTop + (narrow.matches ? innerHeight : s.offsetHeight) / 2;
        const onScroll = () => {
          const y = scrollY + innerHeight / 2;
          let at = 0;
          for (let i = 0; i < sections.length; i++) {
            const mid = middle(sections[i]);
            const next = sections[i + 1];
            if (y < mid) break;
            at = !next ? i : i + Math.min(1, (y - mid) / (middle(next) - mid));
          }
          e.target = Math.min(at, sections.length - 1);
          e.invalidate();
          if (Math.abs(e.target - bent) > 0.34) {
            bent = e.target;
            play("bend");
          }
        };
        addEventListener("scroll", onScroll, { passive: true });
        addEventListener("resize", onScroll);
        onScroll();
        setReady(true);
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __wire: e });
        stop = () => {
          removeEventListener("scroll", onScroll);
          removeEventListener("resize", onScroll);
          e.dispose();
        };
      })
      // No WebGL: the drawings below are already on the page as SVG.
      .catch(() => {});
    return () => {
      gone = true;
      stop();
      engine.current = null;
    };
  }, [rtl, play, life]);

  // Drag sideways to look around; up and down still scrolls.
  const held = useRef<{ x: number; y: number } | null>(null);
  const grab = {
    onPointerDown: (e: React.PointerEvent) => {
      if (e.button) return;
      if ((e.target as HTMLElement).closest("a, button, h1, h2, p, dialog")) return;
      held.current = { x: e.clientX, y: e.clientY };
      e.currentTarget.setPointerCapture(e.pointerId);
      engine.current?.grab(true);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (!held.current) return;
      engine.current?.turn(held.current.x - e.clientX, e.clientY - held.current.y);
      held.current = { x: e.clientX, y: e.clientY };
    },
    onPointerUp: () => {
      held.current = null;
      engine.current?.grab(false);
    },
    onPointerCancel: () => {
      held.current = null;
      engine.current?.grab(false);
    },
  };

  return (
    <main className="wire" data-live={live || undefined} {...grab}>
      <canvas ref={canvas} aria-hidden />
      {STOPS.map((stop, i) => (
        <section key={stop.drawing} className="wire-stop" id={stop.drawing}>
          <Fallback stop={stop} />
          <Words stop={stop} first={i === 0}>
            {i === 0 && (
              <p className="wire-hint">
                {live && w.scroll}
                <br />
                {live && w.hint}
              </p>
            )}
            {stop.drawing === "lamp" && live && (
              <button
                type="button"
                className="wire-switch"
                onClick={() => {
                  setLamp(!lamp);
                  play("switch");
                  if (engine.current) {
                    lit.current = engine.current.lampOn = !lamp;
                    engine.current.invalidate();
                  }
                }}
              >
                {lamp ? w.lampOff : w.lampOn}
              </button>
            )}
          </Words>
        </section>
      ))}
    </main>
  );
}

function Words({ stop, first, children }: { stop: Stop; first: boolean; children: React.ReactNode }) {
  const { data, work, t, open } = useStory();
  const { lang } = data;
  const w = words[lang];
  if (stop.work) {
    const p = work(stop.work);
    return (
      <div className="wire-words">
        <p className="wire-when">{stop.before ? w[stop.before] : p.role}</p>
        <h2>{p.title}</h2>
        <p>{stop.body?.[lang] ?? p.tagline}</p>
        <p className="works">
          <button type="button" onClick={() => open(p.slug)} aria-label={`${w.more}: ${p.title}`}>
            {w.more}
          </button>
        </p>
      </div>
    );
  }
  const c = data.chapters.find((x) => x.id === stop.chapter)!;
  const Title = first ? "h1" : "h2";
  return (
    <div className="wire-words" data-first={first || undefined}>
      {!stop.goesOn && !first && stop.chapter !== "contact" && <p className="wire-when">{c.when}</p>}
      <Title>{stop.title?.[lang] ?? c.title}</Title>
      {c.body
        .filter((_, i) => !stop.only || stop.only.includes(i))
        .map((p) => (
          <p key={p}>{p}</p>
        ))}
      <Works slugs={c.works} />
      {stop.chapter === "today" && <p className="wire-hours">{t("minute.hours", { n: data.hours.toLocaleString("en-US") })}</p>}
      {stop.chapter === "contact" && (
        <>
          <ContactLinks />
          <p className="wire-name">{w.name}</p>
        </>
      )}
      {children}
    </div>
  );
}

function Fallback({ stop }: { stop: Stop }) {
  return (
    <svg className="wire-flat" viewBox="-500 -430 1000 470" aria-hidden>
      <path d={svgPath(stop.drawing)} />
      {DRAWINGS[stop.drawing].beads.map((b) => (
        <circle key={b.at.join()} cx={b.at[0].toFixed(1)} cy={(-b.at[1]).toFixed(1)} r={b.r} />
      ))}
    </svg>
  );
}
