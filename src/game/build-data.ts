import { profile, projects } from "@/content";
import { githubProjects } from "@/content/github-projects";
import { getDevStats } from "@/data/dev-stats";
import { usePeriod as periodIn } from "@/libs/ui";
import { HILLS, HOBBY_LINES, SKILL_NAMES } from "./hills";
import type { GameData, Shop } from "./types";

const period = (value: string) => ({
  en: periodIn("en")(value),
  ar: periodIn("ar")(value),
});

/** Every project gets a shop. A slug that is missing from HILLS fails the build. */
function buildShops(): Shop[] {
  const studies = new Map(projects.map((p) => [p.slug, p]));
  const repos = new Map(githubProjects.map((p) => [p.slug, p]));

  const shops = HILLS.flatMap((hill) =>
    hill.shops.map((slug): Shop => {
      const study = studies.get(slug);
      const project = study ?? repos.get(slug);
      if (!project) throw new Error(`/game: no project called "${slug}"`);
      return {
        slug,
        hill: hill.id,
        no: 0,
        title: project.title,
        tagline: project.tagline,
        summary: project.summary,
        role: study?.role,
        status: project.status,
        year: period(project.year),
        stack: project.stack,
        cover: project.cover,
        links: project.links,
        caseStudy: study !== undefined,
      };
    }),
  );

  const placed = new Set(shops.map((s) => s.slug));
  const missing = [...studies.keys(), ...repos.keys()].filter(
    (slug) => !placed.has(slug),
  );
  if (missing.length > 0)
    throw new Error(`/game: no hill for ${missing.join(", ")}`);

  return shops.map((shop, i) => ({ ...shop, no: i + 1 }));
}

/** Two hills are finished by finding every job and every certificate. */
function checkTargets() {
  const found = { job: profile.experience.length, cert: profile.certifications.length };
  for (const { id, kind, target } of HILLS)
    if ((kind === "job" || kind === "cert") && found[kind] !== target)
      throw new Error(`/game: ${id} asks for ${target}, the profile has ${found[kind]}`);
}

export async function buildGameData(): Promise<GameData> {
  checkTargets();
  const stats = await getDevStats();
  return {
    name: profile.name,
    title: profile.title,
    location: profile.location,
    about: profile.about,
    email: profile.email,
    phone: profile.phone,
    links: {
      github: profile.links.github,
      linkedin: profile.links.linkedin,
      resume: profile.links.resume,
    },
    shops: buildShops(),
    jobs: profile.experience.map((job) => ({
      company: job.company,
      role: job.role,
      period: period(job.period),
      highlights: job.highlights,
    })),
    certs: profile.certifications.map((cert) => ({
      ...cert,
      date: period(cert.date),
    })),
    schools: profile.education.map((school) => ({
      ...school,
      period: period(school.period),
    })),
    skills: Object.entries(profile.skills).map(([id, items]) => ({
      id,
      name: SKILL_NAMES[id],
      items,
    })),
    hobbies: profile.interests.map(({ en, ar }) => ({
      name: { en, ar },
      line: HOBBY_LINES[en],
    })),
    stats: {
      levels: stats.days.map((day) => day.level),
      contributions: stats.contributions,
      currentStreak: stats.currentStreak,
      activeDays: stats.activeDays,
      totalHours: stats.totalHours,
      languages: stats.languages,
      stale: stats.stale,
    },
  };
}
