import { profile, projects, type Project } from "@/content";
import { newProjects, newerLinks, newerText } from "@/content/new-projects";

/* --------------------------------------------------------------------------
   Which project stands in which world. Texts stay in `content/`; this file
   only merges the older and newer lists and hands out places.
   -------------------------------------------------------------------------- */

/** `islamic-game` is a plan without code yet, so it has no house here. */
const HIDDEN = new Set(["islamic-game"]);

/** The strongest work first; everything else follows in its own order. */
const FIRST = [
  "malabji",
  "quran",
  "naqi",
  "aoun",
  "kashaf-alkulify",
  "alharameen-store",
  "azkari",
  "pastehtml",
  "sitr",
  "majalis",
  "rooh-al-jouf",
  "eecommittee",
  "gift",
  "simpilot",
  "teaching-children-islam",
  "tafrigh",
];
const rank = (p: Project) => (FIRST.indexOf(p.slug) + 1 || FIRST.length + 1) - 1;

export const work: Project[] = [...projects, ...newProjects]
  .filter((p) => !HIDDEN.has(p.slug))
  .map((p) => {
    const now = { ...p, ...newerText[p.slug], links: { ...p.links, ...newerLinks[p.slug] } };
    // Its Google Play page answers 404, so do not send anyone there.
    if (p.slug === "discover-ajloun") {
      delete now.links.playGoogle;
      now.status = "delisted";
    }
    return now;
  })
  .sort((a, b) => rank(a) - rank(b));

export const findWork = (slug: string) => work.find((p) => p.slug === slug);

const pick = (slugs: readonly string[]) =>
  slugs.map((s) => {
    const p = findWork(s);
    if (!p) throw new Error(`journey: no project called "${s}"`);
    return p;
  });

/** 4-3-3, goalkeeper first. The slugs match `LINEUP` in the pitch world. */
export const team = {
  gk: pick(["eecommittee"]),
  df: pick(["marafiq-plus", "sawt", "discover-ajloun", "rooh-al-jouf"]),
  mf: pick(["tawsilah-abshir", "majalis", "khatwa"]),
  fw: pick(["recruiter-connector", "malabji", "kheir"]),
};

export const riwaq = pick([
  "quran",
  "kashaf-alkulify",
  "azkari",
  "islam-game",
  "teaching-children-islam",
]);

export const siq = pick([
  "naqi",
  "sitr",
  "tafrigh",
  "halal-camera",
  "halal-ai-models",
  "mubah",
  "nomusic",
  "cohere-transcribe",
  "ghadd",
]);

export const sea = pick([
  "aoun",
  "pastehtml",
  "gift",
  "telestream",
  "alharameen-store",
  "irtajil",
  "wens",
]);

const job = (company: string) => {
  const found = profile.experience.find((e) => e.company.en === company);
  if (!found) throw new Error(`journey: no job at "${company}"`);
  return found;
};

/** The landings of the staircase, painted with the same years. */
export const landings = [
  { year: "2018", jobs: [job("EECommittee")] },
  { year: "2021", jobs: [job("Orange Jordan")] },
  { year: "2022", jobs: [job("Freelance"), job("Repzo")] },
  { year: "2025", jobs: [job("Malabji"), job("Bionl.Ai")] },
  { year: "2026", jobs: [job("GoldenTik")] },
];

export const toolGroups = [
  "languages",
  "frontend",
  "mobile",
  "backend",
  "data",
  "ai",
  "infra",
  "craft",
] as const;
