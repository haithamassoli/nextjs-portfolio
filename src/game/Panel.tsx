"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";

import type { Locale } from "@/libs/i18n";
import { hillById } from "./hills";
import { STATUS, TEXT, fill, num } from "./text";
import type { GameData, Panel, Progress, Shop } from "./types";

type Props = {
  data: GameData;
  lang: Locale;
  panel: Panel;
  progress: Progress;
  onClose: () => void;
};

/** A link that keeps the game open behind it. */
export function Out({
  href,
  lang,
  main,
  children,
}: {
  href: string;
  lang: Locale;
  main?: boolean;
  children: ReactNode;
}) {
  const web = /^(https?:|\/)/.test(href);
  return (
    <a
      href={href}
      className={main ? "sh-btn sh-btn-main" : "sh-btn"}
      {...(web && { target: "_blank", rel: "noopener" })}
    >
      {children}
      {web && <span className="sh-sr"> ({TEXT[lang].newTab})</span>}
    </a>
  );
}

export function ShopLinks({ shop, lang }: { shop: Shop; lang: Locale }) {
  const t = TEXT[lang];
  const { live, appStore, playGoogle, vscode, github } = shop.links;
  const links: [string | undefined, string][] = [
    [live, t.visit],
    [appStore, t.appStore],
    [playGoogle, t.play],
    [vscode, t.vscode],
    [github, t.code],
    [shop.caseStudy ? `/${lang}/projects/${shop.slug}` : undefined, t.study],
  ];
  return (
    <div className="sh-links">
      {links
        .filter((l): l is [string, string] => l[0] !== undefined)
        .map(([href, label], i) => (
          <Out key={label} href={href} lang={lang} main={i === 0}>
            {label}
          </Out>
        ))}
    </div>
  );
}

const Tags = ({ items }: { items: string[] }) => (
  <ul className="sh-tags">
    {items.map((item) => (
      <li key={item} dir="ltr">
        {item}
      </li>
    ))}
  </ul>
);

export function StatsBody({ data, lang }: { data: GameData; lang: Locale }) {
  const t = TEXT[lang];
  const { stats } = data;
  const max = Math.max(...stats.languages.map((l) => l.hours));
  return (
    <>
      <p>
        {fill(t.contributions, {
          n: num(lang, stats.contributions),
          days: num(lang, stats.activeDays),
        })}{" "}
        {stats.currentStreak > 1 &&
          fill(t.streak, { n: num(lang, stats.currentStreak) })}{" "}
        {fill(t.hours, { n: num(lang, stats.totalHours) })}
      </p>
      <dl className="sh-bars">
        {stats.languages.map(({ name, hours }) => (
          <div key={name}>
            <dt dir={name === "Other" ? undefined : "ltr"}>{name === "Other" ? t.rest : name}</dt>
            <dd>
              <i style={{ width: `${Math.max(2, (hours / max) * 100)}%` }} />
              <span>{fill(t.hoursIn, { n: num(lang, hours) })}</span>
            </dd>
          </div>
        ))}
      </dl>
      {stats.stale && <p className="sh-quiet">{t.stale}</p>}
    </>
  );
}

export function ContactBody({ data, lang }: { data: GameData; lang: Locale }) {
  const t = TEXT[lang];
  return (
    <>
      <p>{t.contactLede}</p>
      <dl className="sh-facts">
        <div>
          <dt>{t.email}</dt>
          <dd>
            <a href={`mailto:${data.email}`} dir="ltr">
              {data.email}
            </a>
          </dd>
        </div>
        <div>
          <dt>{t.phone}</dt>
          <dd>
            <a href={`tel:${data.phone.replace(/\s/g, "")}`} dir="ltr">
              {data.phone}
            </a>
          </dd>
        </div>
      </dl>
      <div className="sh-links">
        <Out href={`/${lang}/hire-me`} lang={lang} main>
          {t.hire}
        </Out>
        <Out href={data.links.linkedin} lang={lang}>
          LinkedIn
        </Out>
        <Out href={data.links.github} lang={lang}>
          GitHub
        </Out>
        <Out href={data.links.resume} lang={lang}>
          {t.resume_}
        </Out>
      </div>
    </>
  );
}

/** What an opened door, a read column or a lit stall has to say. */
export function PanelCard({ data, lang, panel, progress, onClose }: Props) {
  const t = TEXT[lang];
  const other = lang === "ar" ? "en" : "ar";
  let color = "#123f6d";
  let title = "";
  let second: string | undefined;
  let plate: string | undefined;
  let body: ReactNode = null;

  if (panel.kind === "shop") {
    const shop = data.shops.find((s) => s.slug === panel.slug)!;
    color = hillById[shop.hill].color;
    title = shop.title[lang];
    if (shop.title[other] !== title) second = shop.title[other];
    plate = num(lang, shop.no);
    body = (
      <>
        {shop.cover && (
          <Image
            className="sh-cover"
            src={shop.cover}
            alt=""
            width={640}
            height={400}
            sizes="400px"
          />
        )}
        <p className="sh-lead">{shop.tagline[lang]}</p>
        <p>{shop.summary[lang]}</p>
        <p className="sh-quiet">
          {STATUS[lang][shop.status]}, {shop.year[lang]}
          {shop.role && (
            <>
              <br />
              {t.role}: {shop.role[lang]}
            </>
          )}
        </p>
        <Tags items={shop.stack} />
        <ShopLinks shop={shop} lang={lang} />
      </>
    );
  } else if (panel.kind === "job") {
    const job = data.jobs[panel.index];
    color = hillById.qalaa.color;
    title = job.company[lang];
    body = (
      <>
        <p className="sh-lead">{job.role[lang]}</p>
        <p className="sh-quiet">{job.period[lang]}</p>
        <ul className="sh-points">
          {job.highlights[lang].map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </>
    );
  } else if (panel.kind === "school") {
    const school = data.schools[panel.index];
    color = hillById.hussein.color;
    title = school.school[lang];
    body = (
      <>
        <p className="sh-lead">{school.degree[lang]}</p>
        <p className="sh-quiet">{school.period[lang]}</p>
        {school.note && <p>{school.note[lang]}</p>}
      </>
    );
  } else if (panel.kind === "skill") {
    const group = data.skills[panel.index];
    title = group.name[lang];
    second = group.name[other];
    body = <Tags items={group.items} />;
  } else if (panel.kind === "about") {
    title = data.name[lang];
    second = data.name[other];
    body = (
      <>
        <p className="sh-lead">
          {data.title[lang]}
          {lang === "ar" ? "، " : ", "}
          {data.location[lang]}
        </p>
        {data.about[lang].map((p) => (
          <p key={p}>{p}</p>
        ))}
        <div className="sh-links">
          <Out href={data.links.resume} lang={lang} main>
            {t.resume_}
          </Out>
          <Out href={`/${lang}`} lang={lang}>
            {t.exit}
          </Out>
        </div>
      </>
    );
  } else if (panel.kind === "contact") {
    color = "#b3262e";
    title = t.contact;
    body = <ContactBody data={data} lang={lang} />;
  } else if (panel.kind === "stats") {
    color = "#1b6e37";
    title = t.numbers;
    body = <StatsBody data={data} lang={lang} />;
  } else {
    const left = data.shops.length - progress.counts.shop;
    color = "#b98a2f";
    title = t.finaleTitle;
    body = (
      <>
        <p>{t.finaleBody}</p>
        <p className="sh-quiet">
          {left > 0
            ? fill(t.finaleRest, { n: num(lang, left) })
            : t.finaleAll}
        </p>
        <div className="sh-links">
          <Out href={`/${lang}/hire-me`} lang={lang} main>
            {t.hire}
          </Out>
          <Out href={`mailto:${data.email}`} lang={lang}>
            {t.contact}
          </Out>
        </div>
      </>
    );
  }

  return (
    <section
      className="sh-panel"
      aria-label={title}
      style={{ "--sign": color } as CSSProperties}
    >
      <header className="sh-sign">
        {plate && (
          <span className="sh-plate" aria-label={`${t.number} ${plate}`}>
            {plate}
          </span>
        )}
        <h2>
          {title}
          {second && <small lang={other}>{second}</small>}
        </h2>
        <button type="button" className="sh-x" onClick={onClose}>
          <span aria-hidden="true">×</span>
          <span className="sh-sr">{t.close}</span>
        </button>
      </header>
      <div className="sh-body" tabIndex={0}>
        {body}
      </div>
    </section>
  );
}
