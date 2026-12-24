"use client";

import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { profile } from "@/content/profile";
import type { ChapterId } from "../chapters";
import { people } from "../people";
import { ContactLinks, NoScript, StoryShell, Works, useStory } from "../Shell";
import type { StoryData } from "../types";
import { Desk } from "./desk";
import { SKETCHES, type Pen, type SketchId } from "./sketches";
import { CODE, words } from "./words";
import "./notebook.css";

export default function Notebook({ data, fonts }: { data: StoryData; fonts: string }) {
  return (
    <StoryShell id="notebook" data={data} className={fonts}>
      <Pages />
    </StoryShell>
  );
}

/** Written by the pen, word by word, and typed from word number `keys` on. The words are ordinary text all along. */
function Hand({ as: Tag = "p", pen, keys = Infinity, className, children }: { as?: "h1" | "h2" | "h3" | "p"; pen?: Pen; keys?: number; className?: string; children: string }) {
  return (
    <Tag data-write={pen ?? ""} className={className}>
      {children.split(" ").map((w, i) => (
        <span key={i}>
          {i > 0 && " "}
          <span className={i < keys ? "w" : "w typed"}>{w}</span>
        </span>
      ))}
    </Tag>
  );
}

function Drawn({ id, className, style }: { id: SketchId; className?: string; style?: CSSProperties }) {
  const [w, h] = SKETCHES[id].size;
  return <canvas data-sketch={id} aria-hidden className={`drawn ${className ?? ""}`} style={{ aspectRatio: `${w} / ${h}`, ...style }} />;
}

function Pages() {
  const { data, rtl, play, t } = useStory();
  const { lang } = data;
  const w = words[lang];
  const root = useRef<HTMLElement>(null);
  const pen = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let desk: Desk | undefined;
    let gone = false;
    const hand = getComputedStyle(root.current!).getPropertyValue("--f-display");
    // The notes are measured and drawn with the hand's own letters.
    void document.fonts.load(`500 20px ${hand}`, "∫ x² V").then(() => {
      if (gone || !root.current || !pen.current) return;
      desk = new Desk({
        root: root.current,
        pen: pen.current,
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        rtl,
        hand,
        play,
      });
      if (process.env.NODE_ENV !== "production") Object.assign(window, { __desk: desk });
    });
    return () => {
      gone = true;
      desk?.dispose();
    };
  }, [rtl, play]);

  const c = (id: ChapterId) => data.chapters.find((x) => x.id === id)!;

  return (
    <main className="notes" ref={root}>
      <Sheet id="open" first>
        <div className="label">
          <p>{w.label}</p>
          <h1>{data.name}</h1>
          <dl>
            <dt>{w.subject}</dt>
            <dd>
              <s>{w.subjects}</s> {w.subjects2}
            </dd>
          </dl>
        </div>
        <Drawn id="name" className="sign" />
        <Hand className="lede">{c("open").body[0]}</Hand>
        <p className="hint">
          <span className="for-mouse">{w.scroll}</span>
          <span className="for-touch">{w.scrollTouch}</span>
        </p>
      </Sheet>

      <Sheet id="student">
        <Text id="student" />
        <Drawn id="circuit" />
      </Sheet>

      <Sheet id="tangle">
        <Text id="tangle" />
        <Drawn id="maths" className="wide" />
      </Sheet>

      <Sheet id="first">
        <Text id="first" />
        <Hand as="p" pen="red" className="note">
          {w.try}
        </Hand>
        <Editor />
      </Sheet>

      <Sheet id="work" typed>
        <Text id="work" />
        <figure>
          <Hand as="p" pen="red" className="note">
            {w.ten}
          </Hand>
          <Drawn id="ten" />
        </figure>
        <figure className="late">
          <Hand as="p" pen="red" className="note">
            {w.repzo}
          </Hand>
          <Drawn id="dashboard" />
        </figure>
      </Sheet>

      <Sheet id="return" typed>
        <Text id="return" />
        <div className="graded">
          <Drawn id="cap" />
          <p className="grade">
            <strong>
              {w.grade}
              <Drawn id="circle" />
            </strong>
            <span>{w.gradeNote}</span>
          </p>
        </div>
      </Sheet>

      <Sheet id="people" typed>
        <div className="say">
          <Hand as="h2" keys={0}>{people.malabji.title[lang]}</Hand>
          {people.malabji.body[lang].map((x) => (
            <p key={x}>{x}</p>
          ))}
          <Works slugs={people.malabji.works} />
        </div>
        <Drawn id="pitch" />
        <div className="pair">
          {(["papers", "cups"] as const).map((k) => (
            <figure key={k}>
              <Drawn id={k} />
              <Hand className="note">{w[k]}</Hand>
              <Works slugs={[k === "papers" ? "aoun" : "wens"]} />
            </figure>
          ))}
        </div>
        <figure className="count">
          <Hand as="h3" keys={0}>PennyWise</Hand>
          <p>{people.tools.body[lang][1]}</p>
          <Works slugs={["pennywise"]} />
          <Drawn id="tally" />
          <Hand pen="red" className="note">
            {w.tally}
          </Hand>
        </figure>
      </Sheet>

      <Sheet id="self" typed>
        <Text id="self" />
        <Drawn id="stand" />
      </Sheet>

      <Sheet id="today" typed>
        <Text id="today">
          <p>{t("minute.hours", { n: data.hours.toLocaleString("en-US") })}</p>
        </Text>
        <figure>
          <Drawn id="shops" />
          <Hand pen="red" className="note">
            {w.shops}
          </Hand>
        </figure>
        <Drawn id="hobbies" className="margin-art" />
      </Sheet>

      <Sheet id="contact" typed>
        <Text id="contact" plain />
        <Letter />
      </Sheet>

      <div className="pen" ref={pen} aria-hidden data-gone="1">
        <svg viewBox="0 0 300 300">
          <path className="pen-shade" d="M0 0 24-7H190V7H24Z" />
          <g transform="rotate(-52)">
            <path className="pen-nib" d="M0 0 22-9V9Z" />
            <path className="pen-lead" d="M0 0 8-3.3V3.3Z" />
            <path className="pen-body" d="M22-9.4H250q8 0 8 9.4t-8 9.4H22Z" />
            <path className="pen-side" d="M22 2.6H257q-1.600 6.800-7 6.800H22Z" />
            <path className="pen-cap" d="M226-9.400h24q8 0 8 9.400t-8 9.400h-24Z" />
          </g>
        </svg>
      </div>
      <NoScript />
    </main>
  );
}

/** One sheet. Hold the mouse on empty paper to draw on it. */
function Sheet({ id, first, typed, children }: { id: ChapterId; first?: boolean; typed?: boolean; children: ReactNode }) {
  const { data, play } = useStory();
  const w = words[data.lang];
  const ink = useRef<SVGSVGElement>(null);
  const line = useRef<{ path: SVGPathElement; d: string; x: number; y: number } | null>(null);
  const [marked, setMarked] = useState(false);
  const when = data.chapters.find((c) => c.id === id)!.when;
  const point = (e: React.PointerEvent) => {
    const b = ink.current!.getBoundingClientRect();
    // In thousandths of the sheet, so that a drawing keeps its place when the sheet changes size.
    return `${(((e.clientX - b.left) / b.width) * 1000).toFixed(2)} ${(((e.clientY - b.top) / b.height) * 1000).toFixed(2)}`;
  };
  const stop = () => (line.current = null);
  return (
    <section
      className={`sheet-of sheet-${id}`}
      tabIndex={-1}
      data-typed={typed || undefined}
      onPointerDown={(e) => {
        const on = e.target as Element;
        if (e.pointerType === "touch" || e.button || on.closest("a, button, p, h1, h2, h3, dl, textarea, iframe, .code, .letter")) return;
        e.preventDefault();
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        const at = point(e);
        line.current = { path, d: `M${at}`, x: e.clientX, y: e.clientY };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const l = line.current;
        if (!l) return;
        if (!l.path.isConnected) {
          // A click is not a drawing.
          if (Math.hypot(e.clientX - l.x, e.clientY - l.y) < 4) return;
          ink.current!.append(l.path);
          play("scratch");
          setMarked(true);
        }
        l.d += `L${point(e)}`;
        l.path.setAttribute("d", l.d);
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
    >
      {!first && <p className="when">{when}</p>}
      <div className="on-sheet">{children}</div>
      <svg className="own-ink" viewBox="0 0 1000 1000" preserveAspectRatio="none" ref={ink} aria-hidden />
      {marked && (
        <button
          type="button"
          className="erase"
          onClick={(e) => {
            // The button goes with the drawing; the focus stays on this sheet.
            e.currentTarget.closest<HTMLElement>(".sheet-of")?.focus({ preventScroll: true });
            ink.current!.replaceChildren();
            setMarked(false);
            play("paper");
          }}
        >
          {w.erase}
        </button>
      )}
    </section>
  );
}

function Text({ id, plain, children }: { id: ChapterId; plain?: boolean; children?: ReactNode }) {
  const { data } = useStory();
  const c = data.chapters.find((x) => x.id === id)!;
  const typed = !["student", "tangle", "first"].includes(id);
  return (
    <div className="say">
      <Hand as="h2" keys={typed ? 0 : undefined}>
        {c.title}
      </Hand>
      {/* By hand until he learns to program. In the middle of that page he puts the pen down and types. */}
      {c.body.map((x, i) =>
        typed ? (
          <p key={x}>{x}</p>
        ) : (
          <Hand key={x} keys={id !== "first" || i < c.body.length - 1 ? undefined : 3}>
            {x}
          </Hand>
        ),
      )}
      {children}
      {!plain && <Works slugs={c.works} />}
    </div>
  );
}

/** What he loved: change a line, and see it work. */
function Editor() {
  const { data, play } = useStory();
  const w = words[data.lang];
  const [code, setCode] = useState(CODE);
  const [shown, setShown] = useState(CODE);
  const area = useRef<HTMLTextAreaElement>(null);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const touched = useRef(false);

  const type = useCallback(() => {
    clearInterval(timer.current);
    let n = 0;
    setCode("");
    setShown("");
    timer.current = setInterval(() => {
      n = Math.min(CODE.length, n + 2);
      setCode(CODE.slice(0, n));
      if (n % 6 < 2) play("tap");
      // The browser does not wait for the end, and neither did he.
      if (CODE[n - 1] === "\n" || CODE[n - 2] === "\n") setShown(CODE.slice(0, n));
      if (n < CODE.length) return;
      clearInterval(timer.current);
      setShown(CODE);
    }, 34);
  }, [play]);

  useEffect(() => {
    const el = area.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (!touched.current) type();
      },
      { threshold: 0.55 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearInterval(timer.current);
    };
  }, [type]);

  const wait = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(wait.current), []);

  return (
    <div className="editor">
      <div className="code">
        <label htmlFor="code">{w.code}</label>
        <textarea
          id="code"
          ref={area}
          dir="ltr"
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          value={code}
          onFocus={() => {
            if (touched.current) return;
            // Taking the keyboard ends the demonstration.
            touched.current = true;
            clearInterval(timer.current);
            setCode(CODE);
            setShown(CODE);
          }}
          onChange={(e) => {
            const next = e.target.value;
            setCode(next);
            play("tap");
            clearTimeout(wait.current);
            wait.current = setTimeout(() => setShown(next), 250);
          }}
        />
        {code !== CODE && touched.current && (
          <button
            type="button"
            onClick={() => {
              clearTimeout(wait.current);
              area.current?.focus();
              setCode(CODE);
              setShown(CODE);
            }}
          >
            {w.reset}
          </button>
        )}
      </div>
      <div className="result">
        {/* Its own origin: nothing typed here can reach the page around it. */}
        {/* A new frame each time: changing the old one would fill the Back button's history. */}
        <iframe key={shown} title={w.result} sandbox="allow-scripts" srcDoc={shown} />
        <Drawn id="browser" />
      </div>
    </div>
  );
}

function Letter() {
  const { data } = useStory();
  const w = words[data.lang];
  const [text, setText] = useState("");
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  return (
    <div className="letter">
      <label htmlFor="letter">{w.letter}</label>
      <textarea
        id="letter"
        ref={area}
        rows={6}
        value={text}
        placeholder={w.placeholder}
        onChange={(e) => {
          setText(e.target.value);
          setCopied(false);
        }}
      />
      <p>
        <a className="send" href={`mailto:${profile.email}?subject=${encodeURIComponent(w.subjectLine)}&body=${encodeURIComponent(text)}`}>
          {w.send}
        </a>
        <button
          type="button"
          className="copy"
          onClick={() =>
            void navigator.clipboard
              .writeText(text)
              .then(() => setCopied(true))
              .catch(() => area.current?.select())
          }
        >
          {w.copy}
        </button>
        <span role="status">{copied && w.copied}</span>
      </p>
      <p>
        <span>
          {w.sendNote} <bdi>{profile.email}</bdi>
        </span>
      </p>
      <Drawn id="envelope" />
      <p className="others">{w.others}</p>
      <ContactLinks />
    </div>
  );
}
