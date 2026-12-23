"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { dirOf, isLocale, type Locale } from "@/libs/i18n";
import type { GameAudio } from "./audio";
import type { Engine } from "./engine";
import { DOWNTOWN, HILLS, hillById, hillsDone, isDone, panelKey } from "./hills";
import { Journal } from "./Journal";
import { PanelCard } from "./Panel";
import { Star } from "./Star";
import {
  clearProgress,
  countSeen,
  createStore,
  loadProgress,
  type Store,
} from "./store";
import { TEXT, num } from "./text";
import type { GameData, GameState } from "./types";

const INITIAL: GameState = {
  phase: "loading",
  loaded: 0,
  lang: "en",
  muted: false,
  touch: false,
  journal: false,
  district: "downtown",
  focus: null,
  panel: null,
  toast: null,
  progress: countSeen([]),
  commitTotal: 0,
};

const remember = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {}
};
const recall = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d={d} />
  </svg>
);
const ICONS = {
  map: "M9 4 3 6.5v13L9 17l6 2.5 6-2.5V4l-6 2.5L9 4Zm0 0v13m6-10.5v13",
  book: "M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3V4.5Zm0 12.5a3 3 0 0 1 3-3h10.5M9 8.5h5.5",
  sound: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm12-1a5 5 0 0 1 0 7m2.5-9.5a8.5 8.5 0 0 1 0 12",
  mute: "M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Zm12 0 5 5m0-5-5 5",
  exit: "M14 4.5h5.5V10M19.5 4.5 11 13M17 14v5.5H4.5V7H10",
};

/** Which game control a key means, whatever the keyboard's language. */
const MOVES: Record<string, [number, number]> = {
  KeyW: [0, -1], ArrowUp: [0, -1],
  KeyS: [0, 1], ArrowDown: [0, 1],
  KeyA: [-1, 0], ArrowLeft: [-1, 0],
  KeyD: [1, 0], ArrowRight: [1, 0],
};

export default function Game({ data }: { data: GameData }) {
  const [store] = useState<Store>(() => createStore(INITIAL));
  const state = useSyncExternalStore(store.subscribe, store.get, () => INITIAL);
  const { phase, lang, panel, focus, toast, progress, journal, district } = state;
  const t = TEXT[lang];

  const canvas = useRef<HTMLCanvasElement>(null);
  const prompt = useRef<HTMLButtonElement>(null);
  const labels = useRef(new Map<string, HTMLElement>());
  const engine = useRef<Engine | null>(null);
  const audio = useRef<GameAudio | null>(null);
  const [hint, setHint] = useState(true);
  const bookButton = useRef<HTMLButtonElement>(null);
  const byKeyboard = useRef(false);

  const setLang = (next: Locale) => {
    store.set({ lang: next });
    document.documentElement.lang = next;
    document.documentElement.dir = dirOf(next);
    remember("seven-hills:lang", next);
    // A link with ?lang= would otherwise win again on reload.
    const url = new URL(location.href);
    url.searchParams.set("lang", next);
    history.replaceState(null, "", url);
  };

  // --- start the city once
  useEffect(() => {
    // The head script already chose the language, before first paint.
    const chosen = document.documentElement.lang;
    store.set({
      lang: isLocale(chosen) ? chosen : "en",
      touch: matchMedia("(pointer: coarse)").matches,
      muted: recall("seven-hills:muted") === "1",
      progress: loadProgress(),
    });
    document.documentElement.removeAttribute("data-wait");

    let gone = false;
    let built: Engine | null = null;
    let sound: GameAudio | null = null;
    void (async () => {
      try {
        const [{ createEngine }, { createAudio }] = await Promise.all([
          import("./engine"),
          import("./audio"),
        ]);
        const family = getComputedStyle(document.body).getPropertyValue("--font-display").trim();
        await Promise.all([
          document.fonts.load(`40px ${family}`, "سبعة جبال"),
          document.fonts.load(`40px ${family}`, "Seven Hills"),
        ]).catch(() => {});
        if (gone) return;
        sound = createAudio();
        sound.setMuted(store.get().muted);
        audio.current = sound;
        built = await createEngine({
          canvas: canvas.current!,
          data,
          store,
          audio: sound,
          font: family,
          reducedMotion: matchMedia("(prefers-reduced-motion: reduce)").matches,
          prompt: prompt.current!,
          labels: labels.current,
        });
        if (gone) return built.dispose();
        engine.current = built;
        store.set({ commitTotal: built.commits });
        built.setPhase("title");
        if (process.env.NODE_ENV !== "production")
          Object.assign(window, { sevenHills: { engine: built, store } });
      } catch (error) {
        console.error("[seven-hills] the 3D city could not start:", error);
        if (!gone) store.set({ phase: "failed", journal: true });
      }
    })();
    return () => {
      gone = true;
      built?.dispose();
      sound?.dispose();
      engine.current = null;
    };
  }, [data, store]);

  const book = (open: boolean) => {
    if (open) byKeyboard.current = document.activeElement === bookButton.current;
    store.set({ journal: open });
    audio.current?.page();
  };
  // Closing the notebook hands focus back to the button that opened it.
  useEffect(() => {
    if (journal || !byKeyboard.current) return;
    byKeyboard.current = false;
    bookButton.current?.focus();
  }, [journal]);

  const begin = () => {
    void audio.current?.resume();
    engine.current?.setPhase("play");
  };

  const toggleSound = () => {
    const muted = !store.get().muted;
    store.set({ muted });
    audio.current?.setMuted(muted);
    void audio.current?.resume();
    remember("seven-hills:muted", muted ? "1" : "0");
  };

  const toggleMap = () => {
    const now = store.get().phase;
    if (now === "play") engine.current?.setPhase("map");
    else if (now === "map") engine.current?.setPhase("play");
  };

  // --- keyboard
  useEffect(() => {
    const held = new Set<string>();
    const steer = () => {
      const input = engine.current?.input;
      if (!input) return;
      input.x = input.y = 0;
      for (const code of held) {
        const move = MOVES[code];
        if (move) {
          input.x += move[0];
          input.y += move[1];
        }
      }
      input.run = held.has("ShiftLeft") || held.has("ShiftRight");
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const s = store.get();
      if (e.code === "Escape") {
        if (s.journal && s.phase !== "failed") {
          store.set({ journal: false });
        } else if (s.phase === "map") engine.current?.setPhase("play");
        else if (s.panel) engine.current?.closePanel();
        return;
      }
      if (s.journal) return;
      // A focused button or link keeps its own Enter and Space.
      const at = e.target as HTMLElement;
      if (at.closest?.("a, button, .sh-body") && ["Enter", "Space"].includes(e.code)) return;
      // And a focused card scrolls with the arrows.
      if (at.closest?.(".sh-body") && e.code.startsWith("Arrow")) return;
      if (s.phase === "play") {
        if (e.code in MOVES || e.code.startsWith("Shift")) {
          held.add(e.code);
          steer();
          if (e.code in MOVES) {
            e.preventDefault();
            setHint(false);
          }
        } else if (e.code === "Space") {
          e.preventDefault();
          if (!e.repeat) engine.current?.jump();
        } else if ((e.code === "KeyE" || e.code === "Enter") && !e.repeat) {
          if (s.panel) engine.current?.closePanel();
          else engine.current?.act();
        }
      }
      if (e.repeat) return;
      if (e.code === "KeyM") toggleMap();
      if (e.code === "KeyJ" && s.phase === "play") book(true);
    };
    const up = (e: KeyboardEvent) => {
      held.delete(e.code);
      steer();
    };
    const drop = () => {
      held.clear();
      steer();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", drop);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", drop);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store]);

  // --- a first touch brings the thumb controls, also on hybrid laptops
  useEffect(() => {
    const touched = (e: PointerEvent) => {
      if (e.pointerType === "touch" && !store.get().touch) store.set({ touch: true });
    };
    window.addEventListener("pointerdown", touched);
    return () => window.removeEventListener("pointerdown", touched);
  }, [store]);

  // --- toasts leave by themselves
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(
      () => store.get().toast?.id === toast.id && store.set({ toast: null }),
      toast.tone === "hill" ? 6500 : toast.tone === "dhikr" ? 7000 : 4200,
    );
    return () => clearTimeout(id);
  }, [toast, store]);

  // `phase` is here because Next writes its own title once more while loading.
  useEffect(() => {
    document.title = `${TEXT[lang].title} | ${data.name[lang]}`;
  }, [lang, data, phase]);

  // --- look around by dragging the picture
  const drag = useRef<{ id: number; x: number } | null>(null);
  const grab = (e: ReactPointerEvent) => {
    if (phase !== "play") return;
    drag.current = { id: e.pointerId, x: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const pull = (e: ReactPointerEvent) => {
    if (drag.current?.id !== e.pointerId) return;
    engine.current?.orbit(e.clientX - drag.current.x);
    drag.current.x = e.clientX;
  };

  /** A clicked button gives the keyboard back to the walker. */
  const release = (e: ReactPointerEvent) =>
    (e.target as HTMLElement).closest("button")?.blur();

  const hill = district === "downtown" ? null : hillById[district];
  const lit = hillsDone(progress);
  const started = progress.seen.length > 0;
  const loading = phase === "loading";
  const showCity = !journal && phase !== "failed";
  const prompting = showCity && phase === "play" && focus !== null && !panel;

  return (
    <>
      <canvas
        ref={canvas}
        className="sh-canvas"
        aria-hidden="true"
        data-phase={phase}
        onPointerDown={grab}
        onPointerMove={pull}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onWheel={(e) => phase === "play" && engine.current?.zoom(e.deltaY)}
      />

      {/* ------------------------------------------------------------ title */}
      {showCity && (loading || phase === "title") && (
        <div className="sh-title" onPointerUp={release}>
          <button
            type="button"
            className="sh-btn sh-lang"
            lang={lang === "ar" ? "en" : "ar"}
            aria-label={t.otherLabel}
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
          >
            {t.other}
          </button>
          <div className="sh-title-in">
            <h1>
              <Star progress={progress} />
              {t.title}
            </h1>
            <p className="sh-title-by">{t.by}</p>
            <p>{t.lede}</p>
            <div className="sh-links">
              <button
                type="button"
                className="sh-btn sh-btn-main sh-start"
                disabled={loading}
                style={{ "--p": state.loaded } as CSSProperties}
                onClick={begin}
              >
                {loading ? t.building : started ? t.resume : t.start}
              </button>
              <button ref={bookButton} type="button" className="sh-btn" onClick={() => book(true)}>
                {t.list}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* -------------------------------------------------------------- HUD */}
      {showCity && (phase === "play" || phase === "map") && (
        <div className="sh-hud" data-touch={state.touch || undefined} onPointerUp={release}>
          <div className="sh-place" hidden={phase === "map"}>
            <div className="sh-sign" style={{ "--sign": "#123f6d" } as CSSProperties}>
              <Star
                progress={progress}
                label={`${t.hills}: ${lit} ${t.of} ${HILLS.length}`}
              />
              <h2>
                {(hill ?? DOWNTOWN).name[lang]}
                <small>{(hill ?? DOWNTOWN).theme[lang]}</small>
              </h2>
            </div>
            <p className="sh-quest" key={district}>
              {hill ? (
                isDone(hill, progress) ? (
                  t.hillLit
                ) : (
                  <>
                    {hill.quest[lang]}
                    <b>
                      {num(lang, Math.min(hill.target, progress.counts[hill.kind]))}{" "}
                      {t.of} {num(lang, hill.target)}
                    </b>
                  </>
                )
              ) : lit === HILLS.length ? (
                t.allDone
              ) : (
                t.climb
              )}
            </p>
          </div>

          <div className="sh-tools">
            <button type="button" className="sh-tool" aria-pressed={phase === "map"} onClick={toggleMap}>
              <Icon d={ICONS.map} />
              <span>{t.map}</span>
            </button>
            <button ref={bookButton} type="button" className="sh-tool" onClick={() => book(true)}>
              <Icon d={ICONS.book} />
              <span>{t.book}</span>
            </button>
            <button type="button" className="sh-tool" onClick={toggleSound}>
              <Icon d={state.muted ? ICONS.mute : ICONS.sound} />
              <span>{state.muted ? t.unmute : t.mute}</span>
            </button>
            <button
              type="button"
              className="sh-tool sh-tool-text"
              lang={lang === "ar" ? "en" : "ar"}
              aria-label={t.otherLabel}
              onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            >
              {lang === "ar" ? "EN" : "ع"}
            </button>
            <a className="sh-tool" href={`/${lang}`}>
              <Icon d={ICONS.exit} />
              <span>{t.exit}</span>
            </a>
          </div>

          <dl className="sh-counts" hidden={phase === "map"}>
            <div>
              <dt>{t.shops}</dt>
              <dd>
                {num(lang, progress.counts.shop)}
                <i> / {num(lang, data.shops.length)}</i>
              </dd>
            </div>
            <div>
              <dt>{t.commits}</dt>
              <dd>
                {num(lang, progress.counts.commit)}
                <i> / {num(lang, state.commitTotal)}</i>
              </dd>
            </div>
            <div>
              <dt>{t.cats}</dt>
              <dd>
                {num(lang, progress.counts.cat)}
                <i> / {num(lang, data.hobbies.length)}</i>
              </dd>
            </div>
          </dl>

          {phase === "play" && hint && !panel && !state.touch && (
            <dl className="sh-keys">
              {(
                [
                  ["W A S D", t.keysMove],
                  ["Shift", t.keysRun],
                  ["Space", t.keysJump],
                  ["E", t.keysUse],
                  ["M", t.keysMap],
                  ["J", t.keysBook],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <dt dir="ltr">{key}</dt>
                  <dd>{label}</dd>
                </div>
              ))}
            </dl>
          )}

          {phase === "play" && state.touch && (
            <Touch
              engine={engine}
              text={t}
              use={focus !== null}
              onMove={() => setHint(false)}
            />
          )}
        </div>
      )}

      {/* The prompt over whatever is in reach. The engine moves it. */}
      <button
        ref={prompt}
        type="button"
        className="sh-prompt"
        data-on={prompting || undefined}
        aria-hidden={!prompting}
        tabIndex={prompting ? 0 : -1}
        onPointerUp={release}
        onClick={() => engine.current?.act()}
      >
        <span>
          <strong>{focus?.title[lang]}</strong>
          <em>
            {!state.touch && <kbd>E</kbd>}
            {focus?.verb[lang]}
          </em>
        </span>
      </button>

      {/* -------------------------------------------------------------- map */}
      <div className="sh-map" hidden={!showCity || phase !== "map"}>
        <div className="sh-map-head">
          <h2>{t.mapTitle}</h2>
          <p>{t.mapHint}</p>
        </div>
        {(["downtown", ...HILLS.map((h) => h.id)] as const).map((id) => {
          const info = id === "downtown" ? null : hillById[id];
          const opened = info
            ? info.shops.filter((s) => progress.seen.includes(`shop:${s}`)).length
            : 0;
          return (
            <button
              key={id}
              type="button"
              className="sh-stop"
              ref={(el) => {
                if (el) labels.current.set(id, el);
                else labels.current.delete(id);
              }}
              onClick={() => engine.current?.travel(id)}
            >
              <span
                className="sh-sign"
                data-lit={(info && isDone(info, progress)) || undefined}
                style={{ "--sign": info?.color ?? "#123f6d" } as CSSProperties}
              >
                <strong>{(info ?? DOWNTOWN).name[lang]}</strong>
                {info && (
                  <small>
                    {t.shops} {num(lang, opened)} {t.of} {num(lang, info.shops.length)}
                  </small>
                )}
              </span>
            </button>
          );
        })}
        <button type="button" className="sh-btn sh-btn-main sh-map-back" onClick={toggleMap}>
          {t.mapBack}
        </button>
      </div>

      {/* ------------------------------------------------------------ cards */}
      <div aria-live="polite">
        {showCity && panel && (
          <PanelCard
            key={panelKey(panel)}
            data={data}
            lang={lang}
            panel={panel}
            progress={progress}
            onClose={() => engine.current?.closePanel()}
          />
        )}
      </div>
      <div className="sh-toasts" role="status">
        {showCity && toast && phase === "play" && (
          <p key={toast.id} className="sh-toast" data-tone={toast.tone}>
            <strong>{toast.title[lang]}</strong>
            {toast.body && <span>{toast.body[lang]}</span>}
          </p>
        )}
      </div>

      <Journal
        data={data}
        lang={lang}
        open={journal}
        only={phase === "failed"}
        progress={progress}
        onClose={() => book(false)}
        onReset={() => {
          clearProgress();
          location.reload();
        }}
      />
    </>
  );
}

/** Thumb controls: a stick that appears where the thumb lands, and two buttons. */
function Touch({
  engine,
  text,
  use,
  onMove,
}: {
  engine: { current: Engine | null };
  text: (typeof TEXT)["en"];
  use: boolean;
  onMove: () => void;
}) {
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLElement>(null);
  const finger = useRef<number | null>(null);
  const REACH = 46;

  const steer = (e: ReactPointerEvent) => {
    if (finger.current !== e.pointerId) return;
    const r = base.current!.getBoundingClientRect();
    let x = (e.clientX - r.left - r.width / 2) / REACH;
    let y = (e.clientY - r.top - r.height / 2) / REACH;
    const d = Math.hypot(x, y);
    if (d > 1) {
      x /= d;
      y /= d;
    }
    knob.current!.style.transform = `translate(${x * REACH}px, ${y * REACH}px)`;
    const input = engine.current?.input;
    if (!input) return;
    const dead = Math.hypot(x, y) < 0.16;
    input.stickX = dead ? 0 : x;
    input.stickY = dead ? 0 : y;
    input.run = d > 1.35;
  };
  const stop = () => {
    finger.current = null;
    knob.current!.style.transform = "";
    const input = engine.current?.input;
    if (input) {
      input.stickX = input.stickY = 0;
      input.run = false;
    }
  };

  return (
    <div className="sh-touch" dir="ltr">
      <div
        ref={base}
        className="sh-stick"
        role="application"
        aria-label={text.stick}
        onPointerDown={(e) => {
          finger.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          onMove();
          steer(e);
        }}
        onPointerMove={steer}
        onPointerUp={stop}
        onPointerCancel={stop}
      >
        <i ref={knob} />
      </div>
      <div className="sh-pads">
        <button type="button" onPointerDown={() => engine.current?.jump()}>
          {text.jump}
        </button>
        <button type="button" data-ready={use || undefined} onClick={() => engine.current?.act()}>
          {text.use}
        </button>
      </div>
    </div>
  );
}
