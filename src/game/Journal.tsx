"use client";

import { useEffect, useRef, useState } from "react";

import type { Locale } from "@/libs/i18n";
import { HILLS } from "./hills";
import { ContactBody, ShopLinks, StatsBody } from "./Panel";
import { STATUS, TEXT, num } from "./text";
import type { GameData, Progress } from "./types";

type Props = {
  data: GameData;
  lang: Locale;
  open: boolean;
  progress: Progress;
  /** The city can't run here, so the list is the page. */
  only: boolean;
  onClose: () => void;
  onReset: () => void;
};

/**
 * The whole portfolio as a document. It is in the server's HTML, so it is also
 * what search engines, screen readers and browsers without WebGL get.
 */
export function Journal({ data, lang, open, progress, only, onClose, onReset }: Props) {
  const t = TEXT[lang];
  const ref = useRef<HTMLElement>(null);
  const [asking, setAsking] = useState(false);
  const seen = new Set(progress.seen);

  useEffect(() => {
    if (open) ref.current?.focus();
  }, [open]);

  const sections: [string, string][] = [
    ["about", t.about],
    ...HILLS.map((h): [string, string] => [h.id, h.name[lang]]),
    ["work", t.work],
    ["education", t.education],
    ["skills", t.skills],
    ["numbers", t.numbers],
    ["contact", t.contact],
  ];

  return (
    <main
      ref={ref}
      className="sh-book"
      hidden={!open}
      tabIndex={-1}
      aria-label={t.bookTitle}
    >
      <div className="sh-book-in">
        <header className="sh-book-top">
          <div>
            <h1>{data.name[lang]}</h1>
            <p>{only ? t.failed : t.bookLede}</p>
          </div>
          {!only && (
            <button type="button" className="sh-btn sh-btn-main" onClick={onClose}>
              {t.bookBack}
            </button>
          )}
        </header>
        <nav aria-label={t.bookTitle}>
          {sections.map(([id, name]) => (
            <a key={id} href={`#${id}`}>
              {name}
            </a>
          ))}
        </nav>

        <section id="about">
          <h2>{t.about}</h2>
          <p className="sh-lead">{data.title[lang]}</p>
          {data.about[lang].map((p) => (
            <p key={p}>{p}</p>
          ))}
        </section>

        {HILLS.map((hill) => (
          <section key={hill.id} id={hill.id}>
            <h2 style={{ borderColor: hill.color }}>
              {hill.name[lang]}
              <small>{hill.theme[lang]}</small>
            </h2>
            <ul className="sh-shops">
              {data.shops
                .filter((s) => s.hill === hill.id)
                .map((shop) => (
                  <li key={shop.slug}>
                    <h3>
                      <span className="sh-plate" style={{ background: hill.color }}>
                        {num(lang, shop.no)}
                      </span>
                      {shop.title[lang]}
                      {seen.has(`shop:${shop.slug}`) && (
                        <em className="sh-open">{t.opened}</em>
                      )}
                    </h3>
                    <p>{shop.summary[lang]}</p>
                    <p className="sh-quiet">
                      {STATUS[lang][shop.status]}, {shop.year[lang]}.{" "}
                      <bdi dir="ltr">{shop.stack.join(", ")}</bdi>
                    </p>
                    <ShopLinks shop={shop} lang={lang} />
                  </li>
                ))}
            </ul>
          </section>
        ))}

        <section id="work">
          <h2>{t.work}</h2>
          {data.jobs.map((job) => (
            <article key={job.company.en}>
              <h3>
                {job.role[lang]}
                <small>
                  {job.company[lang]}, {job.period[lang]}
                </small>
              </h3>
              <ul className="sh-points">
                {job.highlights[lang].map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        <section id="education">
          <h2>{t.education}</h2>
          {data.schools.map((school) => (
            <article key={school.school.en}>
              <h3>
                {school.degree[lang]}
                <small>
                  {school.school[lang]}, {school.period[lang]}
                </small>
              </h3>
              {school.note && <p>{school.note[lang]}</p>}
            </article>
          ))}
          <h2>{t.certificates}</h2>
          {data.certs.map((cert) => (
            <article key={cert.name.en}>
              <h3>
                {cert.name[lang]}
                <small>
                  {cert.issuer[lang]}, {cert.date[lang]}
                </small>
              </h3>
              <p>{cert.description[lang]}</p>
            </article>
          ))}
        </section>

        <section id="skills">
          <h2>{t.skills}</h2>
          <dl className="sh-facts">
            {data.skills.map((group) => (
              <div key={group.id}>
                <dt>{group.name[lang]}</dt>
                <dd>
                  <bdi dir="ltr">{group.items.join(", ")}</bdi>
                </dd>
              </div>
            ))}
            <div>
              <dt>{lang === "ar" ? "بعيدًا عن البرمجة" : "Away from the keyboard"}</dt>
              <dd>
                {data.hobbies
                  .map((h) => h.name[lang])
                  .join(lang === "ar" ? "، " : ", ")}
              </dd>
            </div>
          </dl>
        </section>

        <section id="numbers">
          <h2>{t.numbers}</h2>
          <StatsBody data={data} lang={lang} />
        </section>

        <section id="contact">
          <h2>{t.contact}</h2>
          <ContactBody data={data} lang={lang} />
        </section>

        <footer>
          {!only && <p className="sh-quiet">{t.silent}</p>}
          {!only && progress.seen.length > 0 && (
            <div className="sh-reset">
              {asking ? (
                <>
                  <p>{t.resetAsk}</p>
                  <button type="button" className="sh-btn" onClick={onReset}>
                    {t.resetYes}
                  </button>
                  <button type="button" className="sh-btn sh-btn-main" onClick={() => setAsking(false)}>
                    {t.resetNo}
                  </button>
                </>
              ) : (
                <button type="button" className="sh-btn" onClick={() => setAsking(true)}>
                  {t.reset}
                </button>
              )}
            </div>
          )}
        </footer>
      </div>
    </main>
  );
}
