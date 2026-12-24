import Image from "next/image";
import type { CSSProperties } from "react";

import { profile } from "@/content/profile";
import { href, type Locale } from "@/libs/i18n";
import { say } from "../copy";
import "../shell.css";
import { STORIES, type StoryId } from "../types";
import "./hub.css";

/** For each story: its paper, its ink, and how far along the picture the thing to see is. Two have words in them. */
const LOOK: Record<StoryId, { paper: string; ink: string; at: number | Record<Locale, number> }> = {
  wire: { paper: "#d6d6d3", ink: "#24302d", at: 50 },
  book: { paper: "#a2b6cb", ink: "#14223a", at: 45 },
  shadow: { paper: "#43100f", ink: "#ffd58a", at: 24 },
  notebook: { paper: "#dbe9db", ink: "#1d3766", at: { en: 77, ar: 25 } },
  teardown: { paper: "#eae9e3", ink: "#26352f", at: 50 },
  box: { paper: "#254b3b", ink: "#f0c974", at: { en: 73, ar: 19 } },
};

/** Six panels side by side. The one under the pointer makes room for itself. */
export default function Hub({ lang, fonts }: { lang: Locale; fonts: string }) {
  const t = say(lang);
  const other = lang === "ar" ? "en" : "ar";
  return (
    <main className={`story s-hub ${fonts}`}>
      <header>
        <nav aria-label={t("dock.label")}>
          <a href={href(lang)}>{profile.name[lang]}</a>
          <a href={href(other, "story")} hrefLang={other} lang={other} aria-label={t("hub.langAria")}>
            {t("dock.lang")}
          </a>
        </nav>
        <h1>{t("hub.title")}</h1>
        <p>{t("hub.lede")}</p>
      </header>
      <ul className="six">
        {STORIES.map((id, i) => {
          const { paper, ink, at } = LOOK[id];
          const [picture, x] = typeof at === "number" ? [id, at] : [`${id}-${lang}`, at[lang]];
          return (
            <li key={id} style={{ "--paper": paper, "--ink": ink, "--at": `${x}%`, "--i": i } as CSSProperties}>
              <a href={href(lang, `story/${id}`)}>
                <span className="six-view">
                  <Image src={`/story/hub/${picture}.webp`} alt="" fill preload={i < 2} sizes="(max-width: 640px) 100vw, 760px" />
                </span>
                <span className="six-words">
                  <strong>{t(`${id}.name`)}</strong>
                  <span>{t(`${id}.desc`)}</span>
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
