"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ContactLinks, NoScript, StoryShell, Works, useStory } from "../Shell";
import { people } from "../people";
import type { StoryData } from "../types";
import { useContextLife } from "../useScene";
import { ACTS, words } from "./acts";
import type { Stage } from "./engine";
import { flat } from "./flat";
import "./shadow.css";

/** Where the words go under the cloth instead of beside it. The same query is in the style sheet. */
const NARROW = "(max-width: 900px) and (min-height: 521px), (max-width: 900px) and (orientation: portrait)";

export default function Shadow({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="shadow" data={data} className={fonts}>
      <Theatre />
    </StoryShell>
  );
}

function Theatre() {
  const { data, rtl, play } = useStory();
  const { lang } = data;
  const w = words[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<Stage>(null);
  const plaque = useRef<HTMLElement>(null);
  const [act, setAct] = useState(0);
  const now = useRef(0);
  const [mode, setMode] = useState<"loading" | "live" | "flat">("loading");
  const [near, setNear] = useState(1);
  const { life, lost } = useContextLife(canvas);

  useEffect(() => {
    let gone = false;
    let made: Stage | undefined;
    void import("./engine")
      .then(({ Stage }) => {
        const el = canvas.current;
        if (gone || !el) return;
        made = new Stage({
          canvas: el,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          name: data.name,
          font: getComputedStyle(el).getPropertyValue("--f-display"),
          room: () => {
            const [W, H] = [el.clientWidth, el.clientHeight];
            const b = plaque.current?.getBoundingClientRect();
            if (!b || matchMedia(NARROW).matches) return { x: 0, y: 64, w: W, h: Math.max(120, (b?.top ?? H / 2) - 64) };
            const top = H < 521 ? 52 : 70;
            return { x: rtl ? 0 : b.right, y: top, w: rtl ? b.left : W - b.right, h: H - top - 10 };
          },
          play,
        });
        // On a phone the plaque grows with its words, and the figures make room.
        if (plaque.current) made.watch(plaque.current);
        stage.current = made;
        made.go(now.current);
        setNear(made.distance);
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __stage: made });
        setMode("live");
      })
      .catch(() => setMode("flat"));
    return () => {
      gone = true;
      made?.dispose();
      stage.current = null;
    };
  }, [rtl, play, data.name, life]);

  const next = useRef<HTMLButtonElement>(null);
  const go = useCallback((to: number) => {
    const n = Math.min(ACTS.length - 1, Math.max(0, to));
    if (n === now.current) return;
    now.current = n;
    // The back button goes away on the first act; the focus must not go with it.
    if (!n && document.activeElement?.matches(".act-step")) next.current?.focus();
    setAct(n);
    stage.current?.go(n);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const on = e.target as Element;
      if (document.querySelector("dialog[open]") || e.altKey || e.metaKey || e.ctrlKey || on.closest(".lamp, input")) return;
      const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      go(now.current + step);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [rtl, go]);

  // React's wheel listener is passive, and this one must keep the page still.
  const lamp = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = lamp.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!stage.current || e.ctrlKey) return;
      e.preventDefault();
      stage.current.distance += e.deltaY * 0.0012;
      setNear(stage.current.distance);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const press = useRef<{ x: number; y: number } | null>(null);
  const carry = (e: React.PointerEvent) =>
    // A finger hides what is under it, so the lamp goes a little above.
    stage.current?.carry(e.clientX, e.clientY - (e.pointerType === "touch" ? 60 : 0));

  const live = mode === "live" && !lost;
  const a = ACTS[act];
  const chapter = data.chapters.find((c) => c.id === a.chapter)!;
  const part = a.part && people[a.part];
  const last = act === ACTS.length - 1;
  const Title = act === 0 ? "h1" : "h2";

  return (
    <main className="shade" data-mode={lost ? "flat" : mode} data-first={act === 0 || undefined}>
      <canvas ref={canvas} aria-hidden />
      {act > 0 && <h1 className="sr">{data.name}</h1>}
      {(lost || mode === "flat") && <div className="shade-flat" aria-hidden dangerouslySetInnerHTML={{ __html: flat(a) }} />}
      <div
        ref={lamp}
        className="lamp"
        {...(live ? { role: "group", "aria-label": w.lampHelp, tabIndex: 0 } : { "aria-hidden": true })}
        onPointerDown={(e) => {
          if (e.button) return;
          press.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
          carry(e);
        }}
        onPointerMove={(e) => (e.pointerType === "mouse" || press.current) && carry(e)}
        onPointerLeave={() => stage.current?.release()}
        onPointerUp={(e) => {
          const p = press.current;
          press.current = null;
          if (e.pointerType !== "mouse") stage.current?.release();
          if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) stage.current?.shake();
        }}
        onPointerCancel={() => (press.current = null)}
        onKeyDown={(e) => {
          const d = { ArrowLeft: [-7, 0], ArrowRight: [7, 0], ArrowUp: [0, -7], ArrowDown: [0, 7] }[e.key];
          if (e.key === "Enter" || e.key === " ") stage.current?.shake();
          else if (d) stage.current?.nudge(d[0], d[1]);
          else return;
          e.preventDefault();
        }}
      />
      <div className="valance" aria-hidden />

      <section className="plaque" ref={plaque}>
        <div className="plaque-live" aria-live="polite">
        <div className="plaque-in" key={act}>
          {act > 0 && (
            <p className="act-no">{w.act.replace("{n}", String(act)).replace("{all}", String(ACTS.length - 1))}</p>
          )}
          <Title>{part?.title?.[lang] ?? chapter.title}</Title>
          {(part?.body[lang] ?? chapter.body).map((x) => (
            <p key={x}>{x}</p>
          ))}
          {a.chapter === "contact" ? <ContactLinks /> : <Works slugs={part?.works ?? chapter.works} />}
          {act === 0 && live && (
            <p className="act-hint">
              <span className="for-mouse">{w.hintMouse} <span className="if-motion">{w.hintShake}</span></span>
              <span className="for-touch">{w.hintTouch} <span className="if-motion">{w.hintTap}</span></span>
            </p>
          )}
        </div>
        </div>
        <div className="plaque-hands">
          {act > 0 && (
            <button type="button" className="act-step" onClick={() => go(act - 1)} aria-label={w.prev}>
              <Arrow back />
            </button>
          )}
          <button key="go" ref={next} type="button" className="act-go" onClick={() => go(last ? 0 : act + 1)}>
            {act === 0 ? w.start : last ? w.again : w.next}
          </button>
          {live && (
            <label className="flame">
              <svg viewBox="0 0 24 24" aria-hidden>
                <path d="M12 3c4 5 5 7 5 10a5 5 0 0 1-10 0c0-3 1-5 5-10Z" />
              </svg>
              <span className="sr">{w.near}</span>
              <input
                type="range"
                min={0.62}
                max={1.6}
                step={0.02}
                value={near}
                onChange={(e) => {
                  const z = Number(e.target.value);
                  setNear(z);
                  if (stage.current) stage.current.distance = z;
                }}
              />
            </label>
          )}
        </div>
        <nav className="acts" aria-label={w.acts}>
          {ACTS.map((x, i) => (
            <button
              key={i}
              type="button"
              aria-label={(x.part && people[x.part].title?.[lang]) ?? data.chapters.find((c) => c.id === x.chapter)!.title}
              aria-current={i === act ? "step" : undefined}
              onClick={() => go(i)}
            >
              <svg viewBox="-12 -12 24 24" aria-hidden>
                <path d="M-7-7H7V7H-7ZM0-9.9 9.9 0 0 9.9-9.9 0Z" />
              </svg>
            </button>
          ))}
        </nav>
      </section>
      <NoScript />
    </main>
  );
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={back ? "back" : undefined}>
    <path d="M4 12h15m-6-6 6 6-6 6" />
  </svg>
);
