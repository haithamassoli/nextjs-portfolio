"use client";

import Image from "next/image";
import {
  createContext,
  useCallback,
  useContext,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { profile } from "@/content/profile";
import { href } from "@/libs/i18n";
import { say } from "./copy";
import { Sound, type Foley } from "./sound";
import "./shell.css";
import type { StoryData, StoryId, Work } from "./types";

type Ctx = {
  data: StoryData;
  t: ReturnType<typeof say>;
  rtl: boolean;
  play: (name: Foley) => void;
  open: (slug: string) => void;
  openIndex: () => void;
  openMinute: () => void;
  work: (slug: string) => Work;
};
const StoryContext = createContext<Ctx | null>(null);

export function useStory() {
  const ctx = useContext(StoryContext);
  if (!ctx) throw new Error("useStory outside StoryShell");
  return ctx;
}

const LINKS = ["live", "appStore", "playGoogle", "vscode", "github"] as const;
const CATEGORIES = ["all", "web", "mobile", "ai", "client", "desktop", "extension"] as const;

/** Arabic letters people type interchangeably, so a search forgives them. */
const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");

/** What the six stories share: projects, the one-minute summary, sound and language. */
export function StoryShell({
  id,
  data,
  className = "",
  children,
}: {
  id: StoryId;
  data: StoryData;
  className?: string;
  children: ReactNode;
}) {
  const { lang } = data;
  const t = useMemo(() => say(lang), [lang]);
  const sound = useRef<Sound>(null);
  const [soundOn, setSoundOn] = useState(false);
  const [current, setCurrent] = useState<Work>();
  const project = useRef<HTMLDialogElement>(null);
  const index = useRef<HTMLDialogElement>(null);
  const minute = useRef<HTMLDialogElement>(null);

  useEffect(() => () => sound.current?.close(), []);

  const play = useCallback((name: Foley) => sound.current?.play(name), []);
  const show = useCallback(
    (ref: RefObject<HTMLDialogElement | null>) => {
      if (ref.current && !ref.current.open) {
        ref.current.showModal();
        ref.current.scrollTop = 0;
      }
      play("paper");
    },
    [play],
  );
  const ctx = useMemo<Ctx>(() => {
    const bySlug = new Map(data.works.map((w) => [w.slug, w]));
    const work = (slug: string) => {
      const found = bySlug.get(slug);
      if (!found) throw new Error(`story: no project called "${slug}"`);
      return found;
    };
    return {
      data,
      t,
      rtl: lang === "ar",
      play,
      work,
      open: (slug) => {
        setCurrent(work(slug));
        show(project);
      },
      openIndex: () => show(index),
      openMinute: () => show(minute),
    };
  }, [data, t, lang, play, show]);

  const toggleSound = () => {
    sound.current ??= new Sound();
    sound.current.set(!soundOn);
    setSoundOn(!soundOn);
    sound.current.play("switch");
  };

  const other = lang === "ar" ? "en" : "ar";

  return (
    <StoryContext value={ctx}>
      <div className={`story s-${id} ${className}`} data-lang={lang}>
        <nav className="dock" aria-label={t("dock.label")}>
          <a className="dock-home" href={href(lang, "story")} aria-label={t("hub.back")} title={t("hub.back")}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 5h6v6H4zM14 5h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
            </svg>
          </a>
          <button type="button" onClick={ctx.openIndex}>
            {t("dock.projects")}
          </button>
          <button type="button" className="dock-minute" onClick={ctx.openMinute}>
            {t("dock.minute")}
          </button>
          <button
            type="button"
            className="dock-sound"
            aria-pressed={soundOn}
            aria-label={t("dock.sound")}
            title={t("dock.soundHint")}
            onClick={toggleSound}
          >
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M4 9.5v5h3.5L12 18V6L7.5 9.5z" />
              {soundOn ? <path d="M15 9q2.5 3 0 6M17.5 6.5q5 5.5 0 11" /> : <path d="m15.5 9.5 5 5m0-5-5 5" />}
            </svg>
          </button>
          <a href={`/${other}/story/${id}`} hrefLang={other} lang={other} aria-label={t("dock.langAria")}>
            {t("dock.lang")}
          </a>
        </nav>
        {children}

        <Sheet ref={index} label={t("index.title")} className="sheet-index">
          <Index />
        </Sheet>
        <Sheet ref={minute} label={t("minute.title")} className="sheet-minute">
          <Minute />
        </Sheet>
        <Sheet ref={project} label={current?.title ?? ""} className="sheet-work">
          {current && <Detail work={current} />}
        </Sheet>
      </div>
    </StoryContext>
  );
}

/** The story in plain words. The style lets a page that is one fixed scene scroll again. */
export function NoScript() {
  const { data, t } = useStory();
  return (
    <noscript>
      <style>{"main{position:static!important;padding:80px 20px}main>:not(noscript){display:none!important}noscript section{max-width:60ch;margin:0 auto 32px}"}</style>
      {data.chapters.map((c) => (
        <section key={c.id}>
          <h2>{c.title}</h2>
          {c.body.map((x) => (
            <p key={x}>{x}</p>
          ))}
        </section>
      ))}
      <section>
        <a href={`mailto:${profile.email}`}>{t("contact.email")}</a>
      </section>
    </noscript>
  );
}

export function Sheet({
  ref,
  label,
  className,
  children,
}: {
  ref: RefObject<HTMLDialogElement | null>;
  label: string;
  className: string;
  children: ReactNode;
}) {
  const { t, play } = useStory();
  return (
    <dialog
      ref={ref}
      className={`sheet ${className}`}
      aria-label={label}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      onClose={() => play("slide")}
    >
      <div className="sheet-in">
        <button type="button" className="sheet-x" onClick={() => ref.current?.close()} aria-label={t("close")}>
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
        {children}
      </div>
    </dialog>
  );
}

function Detail({ work }: { work: Work }) {
  const { t } = useStory();
  const note =
    work.status === "delisted" ? t("work.delisted") : work.status === "wip" ? t("work.wip") : null;
  return (
    <article className="work" key={work.slug}>
      {work.cover && (
        <div className="work-cover">
          <Image src={work.cover} alt="" fill sizes="(max-width: 760px) 92vw, 420px" />
        </div>
      )}
      <div>
        <p className="work-meta">
          {t(`cat.${work.category}`)}, {work.year}
          {note && ` (${note})`}
        </p>
        <h2>{work.title}</h2>
        <p className="work-sum">{work.summary}</p>
        <dl>
          <dt>{t("work.role")}</dt>
          <dd>{work.role}</dd>
          {work.outcomes.length > 0 && (
            <>
              <dt>{t("work.outcomes")}</dt>
              <dd>
                <ul>
                  {work.outcomes.map((o) => (
                    <li key={o}>{o}</li>
                  ))}
                </ul>
              </dd>
            </>
          )}
          <dt>{t("work.stack")}</dt>
          <dd dir="ltr" className="work-stack">
            {work.stack.join(", ")}
          </dd>
        </dl>
        <p className="work-links">
          {LINKS.map(
            (k) =>
              work.links[k] && (
                <a key={k} href={work.links[k]} target="_blank" rel="noreferrer">
                  {t(k === "github" && work.links.github?.includes("/pulls") ? "work.pulls" : `work.${k}`)}
                </a>
              ),
          )}
          {work.study && <a href={work.study}>{t("work.study")}</a>}
        </p>
      </div>
    </article>
  );
}

function Index() {
  const { data, t, open, play } = useStory();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("all");
  const q = fold(useDeferredValue(query).trim());
  const found = data.works.filter(
    (w) =>
      (cat === "all" || w.category === cat) &&
      (!q || fold([w.title, w.tagline, w.slug, w.summary, ...w.stack].join(" ")).includes(q)),
  );
  return (
    <>
      <h2>{t("index.title")}</h2>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("index.search")}
        aria-label={t("index.search")}
      />
      <div className="chips">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={c === cat}
            onClick={() => {
              setCat(c);
              play("tap");
            }}
          >
            {t(`cat.${c}`)}
          </button>
        ))}
      </div>
      <p className="count" role="status">
        {found.length ? t("index.count", { n: found.length }) : t("index.none")}
      </p>
      <ul className="list">
        {found.map((w) => (
          <li key={w.slug}>
            <button type="button" onClick={() => open(w.slug)}>
              <strong>{w.title}</strong>
              <span>{w.tagline}</span>
              <small>{w.year}</small>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Minute() {
  const { data, t } = useStory();
  return (
    <>
      <h2>{t("minute.title")}</h2>
      <p className="work-sum">{t("minute.lede")}</p>
      <ContactLinks />
      <h3>{t("minute.jobs")}</h3>
      <ul className="rows">
        {data.jobs.map((j) => (
          <li key={j.company}>
            <details>
              <summary>
                <strong>{j.company}</strong> <span>{j.role}</span> <small>{j.period}</small>
              </summary>
              <ul>
                {j.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </details>
          </li>
        ))}
      </ul>
      <h3>{t("minute.study")}</h3>
      <ul className="rows">
        {data.schools.map((s) => (
          <li key={s.school}>
            <strong>{s.degree}</strong>{" "}
            <span>
              {s.school}. {s.note}
            </span>{" "}
            <small>{s.period}</small>
          </li>
        ))}
      </ul>
      <h3>{t("minute.tools")}</h3>
      <p>{t("minute.hours", { n: data.hours.toLocaleString("en-US") })}</p>
      <dl className="tools">
        {data.tools.map((g) => (
          <div key={g.key}>
            <dt>{g.label}</dt>
            <dd dir="ltr">{g.items.join(", ")}</dd>
          </div>
        ))}
      </dl>
      <h3>{t("minute.certs")}</h3>
      <ul className="rows">
        {data.certs.map((c) => (
          <li key={c.name}>
            <strong>{c.name}</strong> <span>{c.issuer}</span> <small>{c.date}</small>
          </li>
        ))}
      </ul>
    </>
  );
}

export function ContactLinks() {
  const { data, t } = useStory();
  return (
    <p className="contact-links">
      <a className="primary" href={`mailto:${profile.email}`}>
        {t("contact.email")}
      </a>
      <a href={href(data.lang, "hire-me")}>{t("contact.hire")}</a>
      <a href={profile.links.resume}>{t("contact.cv")}</a>
      <a href={profile.links.github}>GitHub</a>
      <a href={profile.links.linkedin}>LinkedIn</a>
    </p>
  );
}

/** The projects a chapter names, as buttons. */
export function Works({ slugs, className = "works" }: { slugs: string[]; className?: string }) {
  const { open, work } = useStory();
  if (!slugs.length) return null;
  return (
    <p className={className}>
      {slugs.map((s) => (
        <button key={s} type="button" onClick={() => open(s)}>
          {work(s).title}
        </button>
      ))}
    </p>
  );
}
