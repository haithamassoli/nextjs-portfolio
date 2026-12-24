"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

import { ContactLinks, NoScript, StoryShell, Works, useStory } from "../Shell";
import { people } from "../people";
import type { StoryData } from "../types";
import { useContextLife } from "../useScene";
import type { Bench } from "./engine";
import { THINGS, words, type Thing } from "./things";
import "./teardown.css";

export default function Teardown({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="teardown" data={data} className={fonts}>
      <Desk />
    </StoryShell>
  );
}

const picture = (x: Thing) => (x.models.length > 1 ? "desk" : x.models[0]);

function Desk() {
  const { data, rtl, play } = useStory();
  const { lang } = data;
  const w = words[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pins = useRef<SVGSVGElement>(null);
  const bench = useRef<Bench>(null);
  const [at, setAt] = useState(0);
  const now = useRef(0);
  const [apart, setApart] = useState(0);
  const [whole, setWhole] = useState(false);
  const [mode, setMode] = useState<"loading" | "live" | "flat">("loading");
  const { life, lost } = useContextLife(canvas);

  /** A thing that did not arrive is a still picture; the next one may be here again. */
  const show = useCallback(async (n: number) => {
    const b = bench.current;
    if (!b) return;
    const mode = await b.go(n).then(() => "live" as const, () => "flat" as const);
    if (b === bench.current && n === now.current) setMode(mode);
  }, []);

  useEffect(() => {
    let gone = false;
    let made: Bench | undefined;
    const el = canvas.current!;
    const font = getComputedStyle(el).getPropertyValue("--f-display");
    // The faces are painted once, so the letters have to be here first.
    void Promise.all([import("./engine"), document.fonts.load(`700 40px ${font}`, "Aعلم")])
      .then(async ([{ Bench }]) => {
        if (gone) return;
        made = new Bench({
          canvas: el,
          stage: stage.current!,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          rtl,
          text: { font, lang },
          room: () => {
            const b = stage.current!.getBoundingClientRect();
            return { x: b.left, y: b.top, w: b.width, h: b.height };
          },
          pins: () => {
            const lines = pins.current?.querySelectorAll("path") ?? [];
            return [...(stage.current?.querySelectorAll<HTMLElement>(".pin") ?? [])].map((dot, i) => ({ dot, line: lines[i] }));
          },
          onApart: setApart,
          onWhole: setWhole,
          play,
        });
        bench.current = made;
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __bench: made });
        await show(now.current);
      })
      .catch(() => !gone && setMode("flat"));
    return () => {
      gone = true;
      made?.dispose();
      bench.current = null;
    };
  }, [rtl, lang, play, life, show]);

  const next = useRef<HTMLButtonElement>(null);
  const go = useCallback((to: number) => {
    const n = Math.min(THINGS.length - 1, Math.max(0, to));
    if (n === now.current) return;
    now.current = n;
    if (!n && document.activeElement?.matches(".tear-prev")) next.current?.focus();
    setAt(n);
    setWhole(false);
    void show(n);
  }, [show]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const on = e.target as Element;
      if (document.querySelector("dialog[open]") || e.altKey || e.metaKey || e.ctrlKey || on.closest(".bench, input")) return;
      const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      go(now.current + step);
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [rtl, go]);

  // React's wheel listener is passive, and this one must keep the page still.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!bench.current || e.ctrlKey) return;
      e.preventDefault();
      bench.current.set(bench.current.amount + e.deltaY * 0.0011);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // On a phone the desk is a strip; keep the thing in hand in sight.
  const tray = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = tray.current?.querySelector<HTMLElement>("[aria-current]");
    if (el) tray.current!.scrollTo({ left: el.offsetLeft - (tray.current!.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [at]);

  const drag = useRef<{ id: number; x: number; y: number; far: number } | null>(null);
  const x = THINGS[at];
  const live = mode === "live" && !lost;
  const chapter = data.chapters.find((c) => c.id === x.chapter)!;
  const half = x.half && people[x.half];
  const last = at === THINGS.length - 1;
  const Title = at === 0 ? "h1" : "h2";

  return (
    <main className="tear" data-mode={lost ? "flat" : mode}>
      <canvas ref={canvas} aria-hidden />
      {at > 0 && <h1 className="sr">{data.name}</h1>}
      <svg className="pin-lines" ref={pins} aria-hidden>
        {THINGS[at].rows.map((_, i) => (
          <path key={`${at}-${i}`} />
        ))}
      </svg>

      <div className="tear-words">
        <section className="tear-text">
          <div aria-live="polite">
            <div className="tear-in" key={at}>
              <p className="tear-when">{chapter.when}</p>
              <Title>{half?.title?.[lang] ?? chapter.title}</Title>
              {(half?.body[lang] ?? chapter.body).map((p) => (
                <p key={p}>{p}</p>
              ))}
              {x.chapter === "contact" ? <ContactLinks /> : <Works slugs={half?.works ?? chapter.works} />}
            </div>
          </div>
        </section>
        {x.rows.length > 0 && (
          <section className="parts" key={at} aria-label={w.parts}>
            <h3>{x.name[lang]}</h3>
            <ol>
              {x.rows.map((r) => (
                <li key={r.part} onPointerEnter={(e) => e.pointerType === "mouse" && bench.current?.nudge(r.part)}>
                  <strong>{r.name[lang]}</strong>
                  <span>{r.was[lang]}</span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </div>

      <div
        ref={stage}
        className="bench"
        {...(live ? { role: "group", "aria-label": w.stage, tabIndex: 0 } : {})}
        onPointerDown={(e) => {
          if (e.button || !live || drag.current) return;
          drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          const b = bench.current;
          if (!d || !b || d.id !== e.pointerId) return;
          const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
          d.far += Math.abs(dx) + Math.abs(dy);
          Object.assign(d, { x: e.clientX, y: e.clientY });
          if (d.far < 6) return;
          b.spin(dx * 0.011);
          if (Math.abs(dy) > 0) b.set(b.amount - dy / Math.max(220, e.currentTarget.clientHeight * 0.55));
        }}
        onPointerUp={(e) => {
          const d = drag.current;
          if (d?.id !== e.pointerId) return;
          drag.current = null;
          if (d.far < 6) bench.current?.flick(e.clientX, e.clientY);
        }}
        onPointerCancel={(e) => {
          if (drag.current?.id === e.pointerId) drag.current = null;
        }}
        onKeyDown={(e) => {
          const b = bench.current;
          if (!b) return;
          if (e.key === "ArrowUp" || e.key === "ArrowDown") b.set(b.amount + (e.key === "ArrowUp" ? 0.1 : -0.1));
          else if (e.key === "ArrowLeft" || e.key === "ArrowRight") b.spin(e.key === "ArrowLeft" ? -0.2 : 0.2);
          else return;
          e.preventDefault();
        }}
      >
        {!live && mode !== "loading" && <Image unoptimized className="tear-flat" key={at} src={`/story/teardown/${picture(x)}.webp`} alt="" width={900} height={900} />}
        {live &&
          x.rows.map((_, i) => (
            <span key={`${at}-${i}`} className="pin" aria-hidden>
              <b>{i + 1}</b>
            </span>
          ))}
        <p className="tear-lit" role="status">
          {whole && <span>{x.chapter === "contact" ? w.built : w.lit}</span>}
        </p>
      </div>

      <div className="tear-hands">
        {live && (
          <label className="pull">
            <span>{w.apart}</span>
            <input type="range" min={0} max={1} step={0.01} value={apart} aria-valuetext={`${Math.round(apart * 100)}%`} onChange={(e) => bench.current?.set(Number(e.target.value))} />
          </label>
        )}
        <nav className="tray" aria-label={w.things} ref={tray}>
          {THINGS.map((t, i) => (
            <button key={i} type="button" aria-label={t.name[lang]} title={t.name[lang]} aria-current={i === at ? "step" : undefined} onClick={() => go(i)}>
              {t.models.length > 1 ? (
                <span className="tray-all">
                  {(["ball", "keypad", "phone", "counter"] as const).map((m) => (
                    <Image unoptimized key={m} src={`/story/teardown/${m}-small.webp`} alt="" width={30} height={30} />
                  ))}
                </span>
              ) : (
                <Image unoptimized src={`/story/teardown/${t.models[0]}-small.webp`} alt="" width={60} height={60} />
              )}
            </button>
          ))}
        </nav>
        <div className="tear-steps">
          {at > 0 && (
            <button type="button" className="tear-prev" aria-label={w.prev} onClick={() => go(at - 1)}>
              <Arrow />
            </button>
          )}
          <button key="next" ref={next} type="button" className="tear-next" onClick={() => go(last ? 0 : at + 1)}>
            {last ? w.again : w.next}
          </button>
        </div>
      </div>
      <NoScript />
    </main>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M20 12H5m6-6-6 6 6 6" />
  </svg>
);
