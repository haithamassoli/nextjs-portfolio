/* Which slip is closest to what was typed. Three-letter pieces forgive spelling;
   Arabic letters that people type interchangeably are made the same first. */

const STOP = new Set(
  "a an the is are was were do does did you your u me my i we of to in on for and or it its this that what whats who how why when where which can could would have has had with about tell from there any at be ما ماذا من هل كيف لماذا ليش متى اين وين في على الى عن مع هو هي انت انا هذا هذه ذلك او و يا شو ايش كم لك عندك".split(" "),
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
export type Entry = { id: string; words: Set<string>[]; exact: Set<string> };
export const entry = (id: string, text: string): Entry => {
  const list = [...new Set(split(text))];
  return { id, words: list.map(pieces), exact: new Set(list) };
};

/** The best entry, or nothing if none is close. */
export function closest(query: string, entries: Entry[]): string | undefined {
  const all = split(query);
  const kept = all.filter((w) => !STOP.has(w));
  const asked = (kept.length ? kept : all).map((w) => [w, pieces(w)] as const);
  if (!asked.length) return;
  // A word found on few slips says more than one found on many.
  const weight = asked.map(([w]) => 1 / Math.sqrt(1 + entries.filter((e) => e.exact.has(w)).length));
  const total = weight.reduce((a, b) => a + b, 0);
  let best: string | undefined;
  let most = 0.34;
  for (const e of entries) {
    let sum = 0;
    let strong = false;
    asked.forEach(([w, p], i) => {
      let top = e.exact.has(w) ? 1 : 0;
      if (!top) for (const q of e.words) top = Math.max(top, alike(p, q) * 0.9);
      if (top > 0.6) strong = true;
      sum += (top < 0.42 ? 0 : top) * weight[i];
    });
    // One word has to be surely the same, however the rest is spelled.
    if (strong && sum / total > most) [best, most] = [e.id, sum / total];
  }
  return best;
}
