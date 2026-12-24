"use client";

import Image from "next/image";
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

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where each slip stands: two rows of eight, none quite straight. */
const stand = (i: number): CSSProperties => {
  const back = i % 2 === 0;
  const k = Math.floor(i / 2);
  return {
    "--x": `${23 + k * 7.1 + (back ? 0 : 3.2) + ((i * 37) % 5) * 0.25}%`,
    "--up": `${(back ? 16.5 : 9.5) + ((i * 53) % 7) * 0.55}%`,
    "--turn": `${((i * 29) % 9) - 4}deg`,
    zIndex: back ? 1 : 2,
  } as CSSProperties;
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
      ...slips.map((s) => entry(s.id, `${s.hints} ${s.ask}`)),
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
  const next = slips.find((s) => !seen.includes(s.id));

  const ask = (q: string) => {
    const best = closest(q, entries);
    if (best) {
      const slip = slips.find((s) => s.id === best);
      if (slip) return draw(slip);
      const work = data.works.find((x) => `work:${x.slug}` === best)!;
      return draw({ id: best, ask: w.what.replace("{x}", work.title), body: [work.summary], works: [work.slug], hints: "" });
    }
    draw({ id: "blank", ask: q, body: [w.none], works: [], end: "send", hints: "" });
  };

  const paper = useRef<{ close: () => void }>(null);
  const putAway = useCallback(() => {
    setDrawn((d) => {
      // Back to where it was taken from, or to the question.
      const from = d && box.current?.querySelector<HTMLElement>(`[data-slip="${d.slip.id}"]`);
      requestAnimationFrame(() => (from ?? field.current)?.focus({ preventScroll: true }));
      return undefined;
    });
  }, []);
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
      <div className="ask-side">
        {drawn ? (
          <Paper key={drawn.key} ref={paper} slip={drawn.slip} from={drawn.from} onGone={putAway}>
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
          <button type="button" className="ask-next" onClick={() => draw(next ?? slips[slips.length - 1])}>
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
  const { play } = useStory();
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
      style={stand(index)}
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
    </button>
  );
}

/** A slip out of the box: it flies here folded in three, and opens. */
function Paper({ ref, slip, from, onGone, children }: { ref: React.Ref<{ close: () => void }>; slip: Slip; from?: DOMRect; onGone: () => void; children: ReactNode }) {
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

  useLayoutEffect(() => {
    const el = folds.current;
    if (!height || !el) return;
    const here = el.getBoundingClientRect();
    const strip = height / 3;
    const [a, b, c] = el.querySelectorAll<HTMLElement>(".fold");
    const x = from ? from.left + from.width / 2 - (here.left + here.width / 2) : 0;
    const y = from ? from.top + from.height / 2 - (here.top + strip / 2) : 200;
    const s = from ? from.width / here.width : 0.4;
    const fly = { duration: 620, easing: "cubic-bezier(.3,.9,.3,1)", fill: "both" } as const;
    const turn = (delay: number) => ({ duration: 520, delay, easing: "cubic-bezier(.35,.1,.2,1.15)", fill: "both" }) as const;
    running.current = [
      a.animate(
        [
          { transform: `translate(${x}px, ${y}px) scale(${s}) rotate(3deg)` },
          { transform: `translate(${x * 0.75}px, ${Math.min(y, 0) - 40}px) scale(${(s + 1) / 2}) rotate(-4deg)`, offset: 0.45 },
          { transform: `translate(0, ${strip * 0.5}px) scale(1) rotate(0deg)` },
        ],
        fly,
      ),
      a.animate([{ translate: `0 0` }, { translate: `0 ${-strip * 0.5}px` }], turn(520)),
      b.animate([{ transform: "rotateX(-178deg)" }, { transform: "rotateX(0deg)" }], turn(520)),
      c.animate([{ transform: "rotateX(177deg)" }, { transform: "rotateX(0deg)" }], turn(800)),
      ...[b, c].map((f, i) => f.querySelector(".fold-shade")!.animate([{ opacity: 0.55 }, { opacity: 0 }], turn(520 + i * 280))),
    ];
    const sound = setTimeout(() => play("page"), 560);
    const last = running.current[3];
    let gone = false;
    last.finished
      .then(() => {
        if (gone || closing.current) return;
        setOpen(true);
      })
      .catch(() => {});
    return () => {
      gone = true;
      clearTimeout(sound);
      running.current.forEach((r) => r.cancel());
    };
  }, [height, from, play]);

  // Hidden things cannot be focused, so this waits until the page is there.
  useEffect(() => {
    if (open) title.current?.focus({ preventScroll: true });
  }, [open]);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    play("slide");
    if (calm() || !running.current.length) return onGone();
    setOpen(false);
    running.current.forEach((r) => {
      r.updatePlaybackRate(-1.7);
      r.play();
    });
    void Promise.all(running.current.map((r) => r.finished)).then(onGone, () => {});
  }, [onGone, play]);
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
      <article className="paper" ref={whole} data-open={open || undefined}>
        {inside(
          <h2 ref={title} tabIndex={-1}>
            {slip.ask}
          </h2>,
        )}
      </article>
      {height > 0 && !open && (
        // Three strips, each with its third of the same page, only while the paper moves.
        <div className="folds" ref={folds} aria-hidden inert style={{ height }}>
          {[2, 1, 0].reduce<ReactNode>(
            (inner, i) => (
              <div className="fold" style={{ height: height / 3 + 0.5 }}>
                <div className="fold-face">
                  <div className="paper" data-copy style={{ top: (-i * height) / 3, height }}>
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
