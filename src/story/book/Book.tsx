"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { ContactLinks, StoryShell, Works, useStory } from "../Shell";
import type { StoryData } from "../types";
import { SPREADS } from "./art";
import type { BookEngine } from "./engine";
import { PAGES, words } from "./pages";
import { useContextLife } from "../useScene";
import "./book.css";

export default function Book({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="book" data={data} className={fonts}>
      <Scene />
    </StoryShell>
  );
}

const picture = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

function Scene() {
  const { data, rtl, play, t } = useStory();
  const { lang } = data;
  const w = words[lang];
  const canvas = useRef<HTMLCanvasElement>(null);
  const opened = useRef(0);
  const engine = useRef<BookEngine>(null);
  const { life, lost } = useContextLife(canvas);
  const [mode, setMode] = useState<"loading" | "live" | "flat">("loading");
  const [page, setPage] = useState(0);
  const [pulled, setPulled] = useState(false);

  useEffect(() => {
    let gone = false;
    let made: BookEngine | undefined;
    const narrow = matchMedia("(max-width: 860px)");
    void import("./engine")
      .then(({ BookEngine }) => {
        const el = canvas.current;
        if (gone || !el) return;
        made = new BookEngine({
          canvas: el,
          rtl,
          reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
          name: data.name,
          font: getComputedStyle(el).getPropertyValue("--f-display"),
          place: () => (narrow.matches ? { y: 0.17, width: 0.98 } : { y: 0.12, width: 0.66 }),
          onPage: (n) => {
            opened.current = n;
            setPage(n);
          },
          onPull: setPulled,
          play,
        });
        engine.current = made;
        made.go(opened.current);
        if (process.env.NODE_ENV !== "production") Object.assign(window, { __book: made });
        setMode("live");
      })
      .catch(() => setMode("flat"));
    return () => {
      gone = true;
      made?.dispose();
      engine.current = null;
    };
  }, [rtl, play, data.name, life]);

  // On a phone the tabs are a strip; keep the open one in sight.
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(".book-tabs [aria-current]");
    el?.parentElement?.scrollTo({ left: el.offsetLeft - (el.parentElement.clientWidth - el.offsetWidth) / 2, behavior: "smooth" });
  }, [page]);

  const go = useCallback((to: number) => {
    const next = Math.min(PAGES.length, Math.max(0, to));
    if (engine.current) engine.current.go(next);
    else setPage(next);
  }, []);

  useEffect(() => {
    if (mode !== "live") return;
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]") || e.altKey || e.metaKey || e.ctrlKey) return;
      const step = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, PageDown: 1, PageUp: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      go((engine.current?.page ?? 0) + step);
    };
    let turned = 0;
    let sum = 0;
    const onWheel = (e: WheelEvent) => {
      if (document.querySelector("dialog[open]")) return;
      // Let a long caption scroll before the page turns.
      const box = (e.target as Element).closest?.(".book-text");
      if (box && box.scrollHeight > box.clientHeight + 2) return;
      if (e.timeStamp - turned < 900) return;
      sum += e.deltaY;
      if (Math.abs(sum) > 60) {
        go((engine.current?.page ?? 0) + Math.sign(sum));
        turned = e.timeStamp;
        sum = 0;
      }
    };
    addEventListener("keydown", onKey);
    addEventListener("wheel", onWheel, { passive: true });
    return () => {
      removeEventListener("keydown", onKey);
      removeEventListener("wheel", onWheel);
    };
  }, [mode, rtl, go]);

  if (mode === "flat") return <Flat />;

  const p = PAGES[page - 1];
  return (
    <main className="book" data-open={page > 0 || undefined} data-lost={lost || undefined}>
      <canvas ref={canvas} aria-hidden />
      <nav className="book-tabs" aria-label={w.contents}>
        {PAGES.map((x, i) => (
          <button key={i} type="button" aria-current={page === i + 1 ? "page" : undefined} onClick={() => go(i + 1)}>
            {x.tab[lang]}
          </button>
        ))}
      </nav>
      <div className="book-foot">
        <div className="book-text" aria-live="polite" key={page} data-cover={!p || undefined}>
          {p ? <Caption index={page - 1} /> : <Cover open={() => go(1)} />}
        </div>
        {p && (
          <div className="book-hands">
            <button type="button" className="book-pull" aria-pressed={pulled} onClick={() => engine.current?.setPull(pulled ? 0 : 1)}>
              {p.pull[lang][pulled ? 1 : 0]}
            </button>
            <span>
              <button type="button" onClick={() => go(page - 1)} aria-label={page === 1 ? w.close : w.prev}>
                <Arrow back />
              </button>
              <button type="button" onClick={() => go(page + 1)} disabled={page === PAGES.length} aria-label={w.next}>
                <Arrow />
              </button>
            </span>
          </div>
        )}
      </div>
      <noscript>
        {data.chapters.map((c) => (
          <section key={c.id}>
            <h2>{c.title}</h2>
            {c.body.map((x) => (
              <p key={x}>{x}</p>
            ))}
          </section>
        ))}
        <a href="mailto:haitham.b.assoli@gmail.com">{t("contact.email")}</a>
      </noscript>
    </main>
  );
}

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={back ? "back" : undefined}>
    <path d="M4 12h15m-6-6 6 6-6 6" />
  </svg>
);

function Cover({ open }: { open: () => void }) {
  const { data } = useStory();
  const w = words[data.lang];
  const c = data.chapters[0];
  return (
    <>
      <h1 className="sr">{data.name}</h1>
      <p>{c.body[0]}</p>
      <button type="button" className="book-pull" onClick={open}>
        {w.openBook}
      </button>
      <p className="book-hint">{w.hint}</p>
    </>
  );
}

function Caption({ index }: { index: number }) {
  const { data, t } = useStory();
  const { lang } = data;
  const p = PAGES[index];
  const c = data.chapters.find((x) => x.id === p.chapter)!;
  return (
    <>
      <h2>{p.title?.[lang] ?? c.title}</h2>
      <div>
        {(p.body?.[lang] ?? c.body).map((x) => (
          <p key={x}>{x}</p>
        ))}
        {p.chapter === "today" && <p>{t("minute.hours", { n: data.hours.toLocaleString("en-US") })}</p>}
        {p.chapter === "contact" ? <ContactLinks /> : <Works slugs={p.works ?? c.works} />}
      </div>
    </>
  );
}

/** Without WebGL the same paper lies flat, one page under the other. */
function Flat() {
  const { data } = useStory();
  return (
    <main className="book-flat">
      <header>
        <h1>{data.name}</h1>
        <p>{data.chapters[0].body[0]}</p>
      </header>
      {PAGES.map((_, i) => (
        <section key={i}>
          <div className="book-stack">
            {SPREADS[i].layers.map((l, k) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={k} src={picture(l.art)} alt="" />
            ))}
          </div>
          <Caption index={i} />
        </section>
      ))}
    </main>
  );
}
