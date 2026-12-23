import Link from "next/link";
import { notFound } from "next/navigation";

import { profile, type Project } from "@/content";
import { getDevStats } from "@/data/dev-stats";
import { useCopy } from "@/journey/copy";
import { landings, riwaq, sea, siq, team, toolGroups, work } from "@/journey/data";
import { places } from "@/journey/places";
import Archive from "@/journey/ui/Archive";
import Brief from "@/journey/ui/Brief";
import Stage from "@/journey/ui/Stage";
import { href, isLocale, type Locale } from "@/libs/i18n";
import { usePeriod, useT } from "@/libs/ui";

const number = new Intl.NumberFormat("en");
const image = (p: Project) => ({ slug: p.slug, image: `/new/sheets/${p.slug}.webp` });

/** A link that opens a project, and points at its place in the scene. */
function Open({
  p,
  lang,
  className,
  children,
}: {
  p: Project;
  lang: Locale;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href(lang, `new/work/${p.slug}`)}
      prefetch={false}
      scroll={false}
      className={className}
      data-focus={p.slug}
      data-open=""
    >
      {children}
    </Link>
  );
}

export default async function Journey({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const c = useCopy(lang);
  const t = useT(lang);
  const period = usePeriod(lang);
  const stats = await getDevStats();
  const other = lang === "ar" ? "en" : "ar";

  const more = (p: Project) => (
    <Open p={p} lang={lang} className="btn">
      {c("open")}
      <span className="sr"> {c("openAria", { title: p.title[lang] })}</span>
    </Open>
  );

  return (
    <>
      <a className="skip" href="#city">
        {c("hud.skip")}
      </a>
      <Stage
        lang={lang}
        places={places.map((p) => ({ id: p.id, name: c(p.name), when: c(p.when) }))}
        labels={{
          day: c("hud.day"),
          lang: c("hud.lang"),
          langAria: c("hud.langAria"),
          sound: c("hud.sound"),
          soundOn: c("hud.soundOn"),
          soundOff: c("hud.soundOff"),
          contact: c("hud.contact"),
          am: c("time.am"),
          pm: c("time.pm"),
        }}
        other={other}
        world={{
          name: profile.name[lang],
          arcade: riwaq.map(image),
          sea: sea.map(image),
          groups: toolGroups.map((g) => ({
            name: c(`sky.${g}`),
            items: profile.skills[g],
          })),
          days: stats.days.map((d) => d.level),
          all: work.map((p) => p.slug),
        }}
      />

      <main>
        <section id="amman" className="place p-amman">
          <div className="stop hero" data-stop>
            <h1>{profile.name[lang]}</h1>
            <div className="hero-say">
              <p className="lede">{c("hero.lede")}</p>
              <p>{c("hero.how")}</p>
              <div className="row">
                <a className="btn" href="#city">
                  {c("hero.work")}
                </a>
                <a className="btn btn-line" href="#contact">
                  {c("hero.hire")}
                </a>
              </div>
            </div>
          </div>
          <div className="stop" data-stop>
            <div className="plate">
              <h2>{c("name.title")}</h2>
              <p>{c("name.body")}</p>
              <p>{c("name.place")}</p>
            </div>
          </div>
        </section>

        <section id="stairs" className="place p-stairs">
          <div className="stop" data-stop>
            <div className="plate">
              <h2>{c("stairs.title")}</h2>
              <p>{c("stairs.lede")}</p>
            </div>
          </div>
          {landings.map(({ year, jobs }) => (
            <div className="stop" data-stop key={year}>
              <div className="plate">
                <h3 className="sr">{year}</h3>
                {jobs.map((j) => (
                  <article className="job" key={j.company.en}>
                    <h4>{j.role[lang]}</h4>
                    <p className="job-at">
                      <bdi>{j.company[lang]}</bdi>, {period(j.period)}
                    </p>
                    <p>{j.highlights[lang][0]}</p>
                    {j.highlights[lang].length > 1 && (
                      <details>
                        <summary>{c("stairs.more")}</summary>
                        <ul>
                          {j.highlights[lang].slice(1).map((h) => (
                            <li key={h}>{h}</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </article>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section id="pitch" className="place p-pitch">
          <div className="stop" data-stop>
            <div className="plate">
              <h2>{c("pitch.title")}</h2>
              <p>{c("pitch.lede")}</p>
            </div>
          </div>
          <div className="stop" data-stop>
            <div className="plate lineup">
              {(["fw", "mf", "df", "gk"] as const).map((line) => (
                <div key={line}>
                  <h3>{c(`pitch.${line}`)}</h3>
                  <ul>
                    {team[line].map((p) => (
                      <li key={p.slug}>
                        <Open p={p} lang={lang}>
                          <b>{p.title[lang]}</b>
                          {p.slug === "malabji" && (
                            <i className="armband">{c("pitch.captain")}</i>
                          )}
                          <span>{p.tagline[lang]}</span>
                        </Open>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          <div className="stop" data-stop>
            <div className="plate">
              <h3 className="h2">{c("captain.title")}</h3>
              <p>{c("captain.body")}</p>
              {more(team.fw[1])}
            </div>
          </div>
        </section>

        <section id="riwaq" className="place p-riwaq">
          <div className="stop" data-stop>
            <div className="plate">
              <h2>{c("riwaq.title")}</h2>
              <p>{c("riwaq.lede")}</p>
            </div>
          </div>
          {riwaq.map((p) => (
            <div className="stop low" data-stop key={p.slug}>
              <div className="plate">
                <h3>{p.title[lang]}</h3>
                <p>{p.tagline[lang]}</p>
                {more(p)}
              </div>
            </div>
          ))}
        </section>

        <section id="siq" className="place p-siq">
          <div className="stop" data-stop>
            <div className="say">
              <h2>{c("siq.title")}</h2>
              <p>{c("siq.lede")}</p>
            </div>
          </div>
          <div className="stop tall" data-stop>
            <div className="say">
              <h3 className="h2">{c("siq.layersTitle")}</h3>
              <p>{c("siq.layers")}</p>
              <ul className="stems">
                {(["voice", "drums", "bass", "other"] as const).map((s) => (
                  <li key={s} data-stem={s}>
                    {c(`siq.${s}`)}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="stop" data-stop>
            <div className="say">
              <h3 className="h2">{c("siq.listTitle")}</h3>
              <ul className="works">
                {siq.map((p) => (
                  <li key={p.slug}>
                    <Open p={p} lang={lang}>
                      <b>{p.title[lang]}</b>
                      <span>{p.tagline[lang]}</span>
                    </Open>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="sea" className="place p-sea">
          <div className="stop" data-stop>
            <div className="plate">
              <h2>{c("sea.title")}</h2>
              <p>{c("sea.lede")}</p>
            </div>
          </div>
          {sea.map((p) => (
            <div className="stop low" data-stop key={p.slug}>
              <div className="plate">
                <h3>{p.title[lang]}</h3>
                <p>{p.tagline[lang]}</p>
                {more(p)}
              </div>
            </div>
          ))}
        </section>

        <section id="rum" className="place p-rum">
          <div className="stop" data-stop>
            <div className="say">
              <h2>{c("rum.title")}</h2>
              <p>{c("rum.lede")}</p>
              {profile.about[lang].map((x) => (
                <p key={x}>{x}</p>
              ))}
            </div>
          </div>
          <div className="stop" data-stop>
            <div className="say wide">
              <div className="cols">
                <div>
                  <h3>{c("rum.study")}</h3>
                  <ul className="plain">
                    {profile.education.map((e) => (
                      <li key={e.school.en}>
                        <b>{e.degree[lang]}</b>
                        <span>
                          {e.school[lang]}, {period(e.period)}
                        </span>
                        {e.note && <span>{e.note[lang].replace(" · ", lang === "ar" ? "، " : ", ")}</span>}
                      </li>
                    ))}
                  </ul>
                  <h3>{c("rum.enjoy")}</h3>
                  <p>
                    {new Intl.ListFormat(lang, { type: "conjunction" }).format(
                      profile.interests.map((x) => x[lang]),
                    )}
                  </p>
                </div>
                <div>
                  <h3>{c("rum.courses")}</h3>
                  <ul className="plain">
                    {profile.certifications.map((x) => (
                      <li key={x.name.en}>
                        <b>{x.name[lang]}</b>
                        <span>
                          {x.issuer[lang]}, {period(x.date)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          </div>
          <div className="stop tall" data-stop>
            <div className="say">
              <h3 className="h2">{c("sky.title")}</h3>
              <p>{c("sky.lede")}</p>
              <ul className="groups">
                {toolGroups.map((g, i) => (
                  <li key={g}>
                    <button type="button" data-focus={`group:${i}`}>
                      <b>{c(`sky.${g}`)}</b> <bdi>{profile.skills[g].join(", ")}</bdi>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <div className="stop low" data-stop>
            <div className="say">
              <h3 className="h2">{c("year.title")}</h3>
              <p>
                {c(stats.stale ? "year.bodyStale" : "year.body", {
                  count: number.format(stats.contributions),
                  active: stats.activeDays,
                })}
              </p>
              <p>{c("year.hours", { hours: number.format(Math.round(stats.totalHours)) })}</p>
            </div>
          </div>
        </section>

        <section id="city" className="place p-city">
          <div className="stop" data-stop>
            <div className="say">
              <h2>{c("city.title", { count: work.length })}</h2>
              <p>{c("city.lede")}</p>
            </div>
          </div>
          <div className="stop" data-stop>
            <Archive
              lang={lang}
              label={c("city.filter")}
              found={c("city.found")}
              all={t("cat.all")}
              cats={(["web", "mobile", "ai", "desktop", "client", "extension"] as const).map(
                (id) => ({ id, name: t(`cat.${id}`) }),
              )}
              items={work.map((p) => ({
                slug: p.slug,
                title: p.title[lang],
                tagline: p.tagline[lang],
                category: p.category,
              }))}
            />
          </div>
          <div className="stop reveal" data-stop>
            <p>{c("end.name")}</p>
          </div>
          <div className="ending" id="contact">
            <div className="contact">
              <div>
                <h2>{c("end.title")}</h2>
                <p>{c("end.lede")}</p>
                <address>
                  <a href={`mailto:${profile.email}`}>{profile.email}</a>
                  <a href={`tel:${profile.phone.replaceAll(" ", "")}`} dir="ltr">
                    {profile.phone}
                  </a>
                </address>
              </div>
              <Brief
                email={profile.email}
                labels={{
                  name: t("hire.fullName"),
                  what: t("hire.summary"),
                  hint: t("hire.summaryPlaceholder"),
                  budget: c("end.budget"),
                  send: t("hire.submit"),
                  note: c("end.note"),
                  subject: t("hire.subject"),
                  sent: t("hire.sent"),
                }}
              />
            </div>
            <footer>
              <ul>
                <li>
                  <a href={profile.links.github}>GitHub</a>
                </li>
                <li>
                  <a href={profile.links.linkedin}>LinkedIn</a>
                </li>
                <li>
                  <a href={profile.links.playStore}>Google Play</a>
                </li>
                <li>
                  <a href={profile.links.resume}>{t("nav.cv")}</a>
                </li>
                <li>
                  <a href={href(lang)}>{c("end.classic")}</a>
                </li>
                <li>
                  <a href="#amman">{c("end.again")}</a>
                </li>
              </ul>
              <p>
                {profile.name[lang]}, {new Date().getFullYear()}. {c("end.rights")}.
              </p>
            </footer>
          </div>
        </section>
      </main>
    </>
  );
}
