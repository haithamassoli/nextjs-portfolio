"use client";

import Image from "next/image";
import { flushSync } from "react-dom";
import { useCallback, useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { profile } from "@/content/profile";
import { ContactLinks, NoScript, Sheet, StoryShell, Works, useStory } from "../Shell";
import type { StoryData } from "../types";
import { closest, entry } from "./match";
import { slipsFor, words, type Slip } from "./slips";
import "./box.css";

export default function Box({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="box" data={data} className={fonts}>
      <Table />
    </StoryShell>
  );
}

/** How long a slip takes from the box to the hand. */
const LONG = 1320;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where each slip stands, by row and column of four: the first question at the back, all of them to be read. */
const stand = (i: number) => {
  const [row, col] = [Math.floor(i / 4), i % 4];
  return {
    "--bx": `${28.7 + col * 14.2 + (row % 2) * 0.9 - 0.45}%`,
    "--bu": `${33 - row * 8.2 + ((i * 53) % 5) * 0.12}%`,
    "--turn": `${(((i * 29) % 7) - 3) * 0.35}deg`,
    "--row": row,
  };
};
/** A small screen has room for nine that can be read. The rest are in the list. */
const NINE = ["who", "first", "stop", "learn", "job", "return", "malabji", "faith", "hire"];
const few = (id: string) => {
  const i = NINE.indexOf(id);
  const [row, col] = [Math.floor(i / 3), i % 3];
  return i < 0 ? {} : { "--fx": `${31.2 + col * 18.8 + (row % 2) * 0.8 - 0.4}%`, "--fr": row };
};

function Table() {
  const { data, t, play, openIndex } = useStory();
  const { lang } = data;
  const w = words[lang];
  const slips = useMemo(() => slipsFor(data, t("minute.hours", { n: data.hours.toLocaleString("en-US") })), [data, t]);
  const entries = useMemo(
    () => [
      // Asked by name, a project answers for itself, unless it has a slip of its own.
      ...data.works.filter((x) => !["malabji", "pennywise"].includes(x.slug)).map((x) => entry(`work:${x.slug}`, `${x.title} ${x.slug}`)),
      ...slips.map((s) => entry(s.id, `${s.hints}`, s.asks)),
    ],
    [slips, data.works],
  );
  const [seen, setSeen] = useState<string[]>([]);
  const [drawn, setDrawn] = useState<{ slip: Slip; from?: DOMRect; key: number }>();
  const [query, setQuery] = useState("");
  const typed = useDeferredValue(query);
  const near = useMemo(() => (typed.trim().length > 1 ? closest(typed, entries) : undefined), [typed, entries]);

  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDialogElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const count = useRef(0);

  const draw = useCallback(
    (slip: Slip) => {
      const el = box.current?.querySelector(`[data-slip="${slip.id}"]`) ?? box.current?.querySelector(".mouth");
      setDrawn({ slip, from: el?.getBoundingClientRect(), key: ++count.current });
      setSeen((s) => (s.includes(slip.id) || !slips.includes(slip) ? s : [...s, slip.id]));
      play("paper");
    },
    [play, slips],
  );
  // Once all are read, they come round again.
  const following = slips.find((s) => !seen.includes(s.id)) ?? slips[(slips.findIndex((s) => s.id === drawn?.slip.id) + 1) % slips.length];

  const ask = (q: string) => {
    const best = closest(q, entries);
    if (best) {
      const slip = slips.find((s) => s.id === best);
      if (slip) return draw(slip);
      const work = data.works.find((x) => `work:${x.slug}` === best)!;
      return draw({ id: best, ask: w.what.replace("{x}", work.title), body: [work.summary], works: [work.slug], hints: "", asks: "" });
    }
    draw({ id: "blank", ask: q, body: [w.none], works: [], end: "send", hints: "", asks: "" });
  };

  const paper = useRef<{ close: () => void }>(null);
  /** The slip that has just come home. */
  const home = useRef<string>(undefined);
  const putAway = useCallback((id: string, key: number) => {
    home.current = id;
    // Another slip may have been drawn while this one was on its way.
    setDrawn((d) => (d?.key === key ? undefined : d));
  }, []);
  // After the slip stands in the box again, or it could not take the focus.
  useEffect(() => {
    if (drawn || !home.current) return;
    const slip = box.current?.querySelector<HTMLElement>(`[data-slip="${home.current}"]`);
    home.current = undefined;
    const typing = document.activeElement === field.current && !!field.current?.value;
    if (slip?.offsetWidth && !calm()) slip.animate([{ translate: "0 -6cqw" }, { translate: "0 0" }], { duration: 420, easing: "cubic-bezier(.3,1.5,.5,1)" });
    // Not the field: on a phone that would bring up the keyboard.
    if (!typing) (slip?.offsetWidth ? slip : next.current)?.focus({ preventScroll: true });
  }, [drawn]);
  useEffect(() => {
    if (!drawn) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.querySelector("dialog[open]")) paper.current?.close();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [drawn]);

  return (
    <main className="ask" data-reading={drawn ? "" : undefined}>
      {drawn && <h1 className="sr">{data.name}</h1>}
      <div className="ask-side">
        {drawn ? (
          <Paper key={drawn.key} ref={paper} slip={drawn.slip} from={drawn.from} slot={() => box.current?.querySelector(`[data-slip="${drawn.slip.id}"]`)?.getBoundingClientRect()} busy={() => document.activeElement === field.current && !!field.current?.value} onGone={() => putAway(drawn.slip.id, drawn.key)}>
            {drawn.slip.end === "projects" && (
              <button type="button" className="ask-do" onClick={openIndex}>
                {w.projects}
              </button>
            )}
            {drawn.slip.end === "send" && (
              <a className="ask-do" href={`mailto:${profile.email}?subject=${encodeURIComponent(w.subject)}&body=${encodeURIComponent(drawn.slip.ask)}`}>
                {w.send}
              </a>
            )}
          </Paper>
        ) : (
          <div className="ask-hello">
            <h1>{data.name}</h1>
            <p>{w.lede}</p>
            <p className="ask-how">{w.how}</p>
          </div>
        )}

        <div className="ask-hands">
          <button type="button" className="ask-next" ref={next} onClick={() => draw(following)}>
            {seen.length ? w.next : w.first}
          </button>
          {drawn && (
            <button type="button" className="ask-back" onClick={() => paper.current?.close()}>
              {w.back}
            </button>
          )}
          <button type="button" className="ask-all" onClick={() => list.current?.showModal()}>
            {w.all}
          </button>
          <p role="status">{seen.length === slips.length ? w.done : seen.length > 0 && w.read.replace("{n}", String(seen.length)).replace("{all}", String(slips.length))}</p>
        </div>

        <form
          className="ask-form"
          onSubmit={(e) => {
            e.preventDefault();
            const q = query.trim();
            if (!q) return field.current?.focus();
            ask(q);
            setQuery("");
          }}
        >
          <label className="sr" htmlFor="ask">
            {w.question}
          </label>
          <input id="ask" ref={field} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={w.placeholder} autoComplete="off" enterKeyHint="send" maxLength={300} />
          <button type="submit">{w.ask}</button>
        </form>
      </div>

      <div className="box" ref={box} role="group" aria-label={w.box}>
        <Image src="/story/box/back.webp" alt="" fill priority unoptimized draggable={false} />
        <span className="mouth" data-near={near?.startsWith("work:") || undefined} aria-hidden />
        {slips.map((s, i) => (
          <Standing
            key={s.id}
            slip={s}
            index={i}
            read={seen.includes(s.id)}
            out={drawn?.slip.id === s.id}
            near={near === s.id}
            onDraw={() => draw(s)}
          />
        ))}
        <Image className="box-front" src="/story/box/front.webp" alt="" fill priority unoptimized draggable={false} />
        <div className="box-wall" aria-hidden />
      </div>

      <Sheet ref={list} label={w.all} className="sheet-questions">
        <h2>{w.all}</h2>
        <ol>
          {slips.map((s) => (
            <li key={s.id}>
              <button
                type="button"
                data-read={seen.includes(s.id) || undefined}
                onClick={() => {
                  list.current?.close();
                  draw(s);
                }}
              >
                {s.ask}
                {seen.includes(s.id) && <span className="sr">, {w.seen}</span>}
              </button>
            </li>
          ))}
        </ol>
      </Sheet>
      <NoScript />
    </main>
  );
}

/** A folded slip in the box. Click it, or take it by the edge and pull. */
function Standing({ slip, index, read, out, near, onDraw }: { slip: Slip; index: number; read: boolean; out: boolean; near: boolean; onDraw: () => void }) {
  const { data, play } = useStory();
  const grip = useRef<{ y: number; done: boolean } | null>(null);
  const pulled = useRef(false);
  const let_go = (el: HTMLElement) => {
    grip.current = null;
    el.style.removeProperty("--pull");
    delete el.dataset.held;
  };
  return (
    <button
      type="button"
      className="slip"
      data-slip={slip.id}
      data-read={read || undefined}
      data-out={out || undefined}
      data-near={near || undefined}
      data-few={NINE.includes(slip.id) || undefined}
      style={{ ...stand(index), ...few(slip.id) } as CSSProperties}
      onPointerDown={(e) => {
        if (e.button) return;
        pulled.current = false;
        grip.current = { y: e.clientY, done: false };
        e.currentTarget.dataset.held = "";
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const g = grip.current;
        if (!g) return;
        const up = Math.max(0, g.y - e.clientY);
        if (up > 6 && !pulled.current) {
          pulled.current = true;
          play("slide");
        }
        e.currentTarget.style.setProperty("--pull", `${-up}px`);
        if (up < e.currentTarget.offsetHeight * 0.5) return;
        // It is out: from here it unfolds by itself. The rect is read before letting go.
        onDraw();
        let_go(e.currentTarget);
      }}
      onPointerUp={(e) => let_go(e.currentTarget)}
      onPointerCancel={(e) => let_go(e.currentTarget)}
      onClick={() => {
        // A pull that stopped half way is not a click.
        if (pulled.current) pulled.current = false;
        else onDraw();
      }}
    >
      <span>{slip.ask}</span>
      {read && <span className="sr">, {words[data.lang].seen}</span>}
    </button>
  );
}

/** A slip out of the box: it flies here folded in three, and opens. */
function Paper({ ref, slip, from, slot, busy, onGone, children }: { ref: React.Ref<{ close: () => void }>; slip: Slip; from?: DOMRect; slot: () => DOMRect | undefined; busy: () => boolean; onGone: () => void; children: ReactNode }) {
  const { play } = useStory();
  const whole = useRef<HTMLElement>(null);
  const folds = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [height, setHeight] = useState(0);
  const [open, setOpen] = useState(false);
  const running = useRef<Animation[]>([]);
  const closing = useRef(false);

  useLayoutEffect(() => {
    if (calm()) setOpen(true);
    else setHeight(whole.current!.offsetHeight);
  }, []);

  /** The way from the box to the open page. Backwards, it is the way home. */
  const moves = useCallback((high: number, slot?: DOMRect) => {
    const el = folds.current!;
    const here = el.getBoundingClientRect();
    const strip = high / 3;
    const [a, b, c] = el.querySelectorAll<HTMLElement>(".fold");
    const s = slot?.width ? slot.width / here.width : 0.4;
    const x = slot?.width ? slot.left + slot.width / 2 - (here.left + here.width / 2) : 0;
    const y = slot?.width ? slot.top + (strip * s) / 2 - (here.top + strip / 2) : 200;
    // All of them end together, so that they can also turn back together.
    const time = (delay: number, duration: number, easing: string) => ({ delay, duration, endDelay: LONG - delay - duration, easing, fill: "both" }) as const;
    const turn = (delay: number) => time(delay, 520, "cubic-bezier(.35,.1,.2,1.15)");
    return [
      a.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${s}) rotate(3deg)` },
          { transform: `translate(${x * 0.75}px, ${Math.min(y, 0) - 40}px) scale(${(s + 1) / 2}) rotate(-4deg)`, offset: 0.45 },
          { transform: `translate(0, ${strip * 0.5}px) scale(1) rotate(0deg)` },
        ],
        time(0, 620, "cubic-bezier(.3,.9,.3,1)"),
      ),
      a.animate([{ translate: "0 0" }, { translate: `0 ${-strip * 0.5}px` }], turn(520)),
      b.animate([{ transform: "rotateX(-178deg)" }, { transform: "rotateX(0deg)" }], turn(520)),
      c.animate([{ transform: "rotateX(177deg)" }, { transform: "rotateX(0deg)" }], turn(800)),
      ...[b, c].map((f, i) => f.querySelector(".fold-shade")!.animate([{ opacity: 0.55 }, { opacity: 0 }], turn(520 + i * 280))),
    ];
  }, []);

  useLayoutEffect(() => {
    if (!height || closing.current) return;
    const now = moves(height, from);
    running.current = now;
    const sound = setTimeout(() => play("page"), 560);
    now[0].finished.then(() => !closing.current && setOpen(true)).catch(() => {});
    return () => {
      clearTimeout(sound);
      now.forEach((r) => r.cancel());
    };
  }, [height, from, play, moves]);

  // Hidden things cannot be focused, so this waits until the page is there.
  // Someone who is already typing the next question is told, and keeps the field.
  const [told, setTold] = useState(false);
  const latest = useRef({ slot, busy, onGone });
  useEffect(() => {
    latest.current = { slot, busy, onGone };
  });
  useEffect(() => {
    if (!open) return;
    if (latest.current.busy()) setTold(true);
    else title.current?.focus({ preventScroll: true });
  }, [open]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    play("slide");
    if (calm() || !running.current.length) return latest.current.onGone();
    if (open) {
      // The window or the box may have changed since it was opened, so the way home is measured anew.
      const high = whole.current!.offsetHeight;
      flushSync(() => {
        setHeight(high);
        setOpen(false);
      });
      running.current.forEach((r) => r.cancel());
      running.current = moves(high, latest.current.slot());
      running.current.forEach((r) => (r.currentTime = LONG));
    }
    running.current.forEach((r) => {
      r.playbackRate = -1.5;
      r.play();
    });
    void Promise.all(running.current.map((r) => r.finished)).then(() => latest.current.onGone(), () => {});
  }, [play, open, moves]);
  // Taken away on its way home, it must not come back to close the next one.
  useEffect(() => () => running.current.forEach((r) => r.cancel()), []);
  useLayoutEffect(() => {
    if (typeof ref === "function") return void ref({ close });
    if (ref) (ref as React.RefObject<{ close: () => void } | null>).current = { close };
  }, [ref, close]);

  const inside = (head: ReactNode) => (
    <>
      {head}
      {slip.body.map((p) => (
        <p key={p}>{p}</p>
      ))}
      {slip.list && (
        <dl>
          {slip.list.map((g) => (
            <div key={g.label}>
              <dt>{g.label}</dt>
              <dd dir="ltr">{g.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      )}
      {slip.end === "contact" ? <ContactLinks /> : <Works slugs={slip.works} />}
      {children}
    </>
  );
  return (
    <div className="paper-room">
      <article className="paper" ref={whole} data-open={open || undefined} data-blank={slip.id === "blank" || undefined}>
        {inside(
          <h2 ref={title} tabIndex={-1}>
            {slip.ask}
          </h2>,
        )}
      </article>
      <p className="sr" role="status">
        {told && slip.ask}
      </p>
      {height > 0 && (
        // Three strips, each with its third of the same page, seen only while the paper moves.
        <div className="folds" ref={folds} aria-hidden inert data-still={open || undefined} style={{ height }}>
          {[2, 1, 0].reduce<ReactNode>(
            (inner, i) => (
              <div className="fold" style={{ height: height / 3 + 0.5 }}>
                <div className="fold-face">
                  <div className="paper" data-copy data-blank={slip.id === "blank" || undefined} style={{ top: (-i * height) / 3, height }}>
                    {inside(<h2>{slip.ask}</h2>)}
                  </div>
                  <div className="fold-shade" />
                </div>
                <div className="fold-back" />
                {inner}
              </div>
            ),
            null,
          )}
        </div>
      )}
    </div>
  );
}
