/* Which slip is closest to what was typed. Three-letter pieces forgive spelling;
   Arabic letters that people type interchangeably are made the same first. */

const STOP = new Set(
  "a an the is are was were do does did you your u me my i we of to in on for and or it its this that what whats who how why when where which can could would have has had with about tell from there any at be know much time please ما ماذا من هل كيف لماذا ليش متى اين وين في على الى عن مع هو هي انت انا هذا هذه ذلك او و يا شو ايش كم لك عندك معك مين بقدر ممكن بدي بدك هلا هلق سلام عليكم لو سمحت".split(" "),
);

export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/[\u064b-\u0652\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^a-z0-9\u0620-\u064a.+#]+/g, " ")
    .trim();

const bare = (w: string) => (/[\u0620-\u064a]/.test(w) && w.length > 4 ? w.replace(/^(وال|بال|لل|ال)/, "") : w);
const pieces = (w: string) => {
  const s = `  ${w} `;
  return new Set(Array.from({ length: s.length - 2 }, (_, i) => s.slice(i, i + 3)));
};
/** 1 for the same word, 0 for nothing in common. */
function alike(a: Set<string>, b: Set<string>) {
  let n = 0;
  for (const x of a) if (b.has(x)) n++;
  return (2 * n) / (a.size + b.size);
}

const split = (s: string) => fold(s).split(" ").filter(Boolean).map(bare);
export type Entry = { id: string; words: [string, Set<string>][]; exact: Map<string, number>; whole: string };
/** `asks` is the question itself: its words count a little less than the ones chosen as hints. */
export const entry = (id: string, hints: string, asks = ""): Entry => {
  const exact = new Map([...split(asks).map((w) => [w, 0.9] as const), ...split(hints).map((w) => [w, 1] as const)]);
  return { id, words: [...exact.keys()].filter((w) => w.length > 4).map((w) => [w, pieces(w)]), exact, whole: fold(asks) };
};

/** The best entry, or nothing if none is close. */
export function closest(query: string, entries: Entry[]): string | undefined {
  const all = split(query);
  const same = all.length > 1 && entries.find((e) => e.whole.includes(fold(query)));
  if (same) return same.id;
  const kept = all.filter((w) => !STOP.has(w));
  const asked = (kept.length ? kept : all).map((w) => [w, pieces(w)] as const);
  if (!asked.length) return;
  // A word found on few slips says more than one found on many, and one the box has never seen says little.
  const weight = asked.map(([w]) => {
    const found = entries.filter((e) => e.exact.has(w)).length;
    return found ? 1 / Math.sqrt(1 + found) : 0.6;
  });
  const total = weight.reduce((a, b) => a + b, 0);
  let best: string | undefined;
  let most = 0.5;
  for (const e of entries) {
    // Small words alone ("who are you") name no project.
    if (!kept.length && e.id.startsWith("work:")) continue;
    let sum = 0;
    let strong = false;
    asked.forEach(([w, p], i) => {
      let top = e.exact.get(w) ?? 0;
      // Short words are too alike to be guessed at.
      if (!top && w.length > 4) for (const [, q] of e.words) top = Math.max(top, alike(p, q) * 0.9);
      if (top > 0.6) strong = true;
      sum += (top < 0.42 ? 0 : top) * weight[i];
    });
    // One word has to be surely the same, however the rest is spelled.
    const score = sum / total;
    if (!strong || score < most - 1e-6) continue;
    // Two slips as close as each other: better none than the wrong one. A project's own name settles it.
    if (score < most + 1e-6) best = best?.startsWith("work:") ? best : undefined;
    else best = e.id;
    most = score;
  }
  return best;
}
