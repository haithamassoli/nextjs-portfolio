import Image from "next/image";

import type { Project } from "@/content";
import type { Locale } from "@/libs/i18n";
import { usePeriod, useT } from "@/libs/ui";
import { useCopy } from "../copy";

const LINKS = [
  ["live", "project.live"],
  ["appStore", "project.apple"],
  ["playGoogle", "project.play"],
  ["vscode", "project.vscode"],
  ["github", "project.github"],
] as const;

/** One project in full. The same markup fills the sheet and the page. */
export default function ProjectDetail({
  project: p,
  lang,
  heading: H = "h1",
}: {
  project: Project;
  lang: Locale;
  heading?: "h1" | "h2";
}) {
  const t = useT(lang);
  const c = useCopy(lang);
  const period = usePeriod(lang);
  const links = LINKS.filter(([k]) => p.links[k]);
  const Sub = H === "h1" ? "h2" : "h3";
  const Item = H === "h1" ? "h3" : "h4";

  return (
    <article className="detail">
      <header>
        <H id="detail-title">{p.title[lang]}</H>
        <p className="detail-tag">{p.tagline[lang]}</p>
        {links.length > 0 && (
          <ul className="detail-links">
            {links.map(([k, label], i) => (
              <li key={k}>
                <a
                  className={i === 0 ? "btn" : "btn btn-line"}
                  href={p.links[k]}
                  target="_blank"
                  rel="noreferrer"
                >
                  {t(label)}
                </a>
              </li>
            ))}
          </ul>
        )}
      </header>

      {p.gallery.length > 0 && (
        <ul
          className="shots"
          data-many={p.gallery.length > 1 || undefined}
          tabIndex={p.gallery.length > 1 ? 0 : undefined}
          aria-label={c("sheet.shots", { title: p.title[lang] })}
        >
          {p.gallery.map((src, i) => (
            <li key={src}>
              <Image
                src={src}
                alt=""
                width={1280}
                height={800}
                sizes="(min-width: 900px) 760px, 90vw"
                loading={i === 0 ? "eager" : "lazy"}
              />
            </li>
          ))}
        </ul>
      )}

      <p className="detail-lede">{p.summary[lang]}</p>

      <dl className="facts">
        <div>
          <dt>{t("project.role")}</dt>
          <dd>{p.role[lang]}</dd>
        </div>
        <div>
          <dt>{t("project.year")}</dt>
          <dd>{period(p.year)}</dd>
        </div>
        <div>
          <dt>{t("project.status")}</dt>
          <dd>{t(`status.${p.status}`)}</dd>
        </div>
      </dl>

      <Sub>{t("project.overview")}</Sub>
      {p.overview[lang].map((x) => (
        <p key={x}>{x}</p>
      ))}

      {p.challenges.length > 0 && (
        <>
          <Sub>{t("project.challenges")}</Sub>
          {p.challenges.map((ch) => (
            <section key={ch.title.en} className="challenge">
              <Item>{ch.title[lang]}</Item>
              <p>
                <strong>{t("project.problem")}: </strong>
                {ch.problem[lang]}
              </p>
              <p>
                <strong>{t("project.solution")}: </strong>
                {ch.solution[lang]}
              </p>
            </section>
          ))}
        </>
      )}

      {p.outcomes[lang].length > 0 && (
        <>
          <Sub>{t("project.outcomes")}</Sub>
          <ul className="ticks">
            {p.outcomes[lang].map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </>
      )}

      <Sub>{t("project.stack")}</Sub>
      <ul className="tags" dir="ltr">
        {p.stack.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </article>
  );
}
