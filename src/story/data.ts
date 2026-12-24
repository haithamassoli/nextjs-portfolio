import { profile, projects, type Project } from "@/content";
import { newProjects, newerLinks, newerText } from "@/content/new-projects";
import { pennywise } from "@/content/pennywise";
import { getDevStats } from "@/data/dev-stats";
import { href, type Locale } from "@/libs/i18n";
import { usePeriod } from "@/libs/ui";
import { CHAPTER_IDS, chapters } from "./chapters";
import { ui } from "./copy";
import type { StoryData, Work } from "./types";

/** A plan without code yet, so there is nothing to show. */
const HIDDEN = new Set(["islamic-game"]);

const all: Project[] = [
  ...projects,
  pennywise,
  ...newProjects.filter((p) => !HIDDEN.has(p.slug)),
].map((p) => {
  const now = { ...p, ...newerText[p.slug], links: { ...p.links, ...newerLinks[p.slug] } };
  // Its Google Play page answers 404, so do not send anyone there.
  if (p.slug === "discover-ajloun") {
    delete now.links.playGoogle;
    now.status = "delisted";
  }
  return now;
});

/** The ones the chapters name come first in the index. */
const NAMED = CHAPTER_IDS.flatMap((id) => chapters[id].works);
for (const slug of NAMED) {
  if (!all.some((p) => p.slug === slug)) throw new Error(`story: no project called "${slug}"`);
}
const rank = (p: Project) => (NAMED.indexOf(p.slug) + 1 || NAMED.length + 1) - 1;
all.sort((a, b) => rank(a) - rank(b));

const classic = new Set(projects.map((p) => p.slug));

export async function storyData(lang: Locale): Promise<StoryData> {
  const period = usePeriod(lang);
  const stats = await getDevStats();

  const works: Work[] = all.map((p) => ({
    slug: p.slug,
    title: p.title[lang],
    tagline: p.tagline[lang],
    summary: p.summary[lang],
    role: p.role[lang],
    year: period(p.year),
    category: p.category,
    status: p.status,
    stack: p.stack,
    outcomes: p.outcomes[lang].slice(0, 3),
    cover: p.cover,
    links: p.links,
    study: classic.has(p.slug) ? href(lang, `projects/${p.slug}`) : undefined,
  }));

  return {
    lang,
    name: profile.name[lang],
    chapters: CHAPTER_IDS.map((id) => {
      const c = chapters[id];
      return { id, when: c.when[lang], title: c.title[lang], body: c.body[lang], works: c.works };
    }),
    works,
    jobs: profile.experience.map((j) => ({
      company: j.company[lang],
      role: j.role[lang],
      period: period(j.period),
      points: j.highlights[lang],
    })),
    schools: profile.education.map((e) => ({
      school: e.school[lang],
      degree: e.degree[lang],
      period: period(e.period),
      note: e.note[lang],
    })),
    certs: profile.certifications.map((c) => ({
      name: c.name[lang],
      issuer: c.issuer[lang],
      date: period(c.date),
    })),
    tools: (Object.keys(profile.skills) as (keyof typeof profile.skills)[]).map((key) => ({
      key,
      label: ui[lang][`tools.${key}`],
      items: profile.skills[key],
    })),
    interests: profile.interests.map((i) => i[lang]),
    hours: stats.totalHours,
    activeDays: stats.activeDays,
  };
}
