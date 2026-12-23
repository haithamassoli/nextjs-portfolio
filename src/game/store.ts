import type { GameState, Kind, Progress } from "./types";

const SAVE = "seven-hills:v1";

const KINDS: Kind[] = [
  "shop", "cert", "step", "job", "phone", "goal", "note", "lantern", "cat", "commit", "finale",
];

export function countSeen(seen: string[]): Progress {
  const counts = Object.fromEntries(KINDS.map((k) => [k, 0])) as Progress["counts"];
  for (const id of seen) {
    // Schools, skills and the like are remembered but not counted.
    const kind = id.split(":")[0] as Kind;
    if (kind in counts) counts[kind]++;
  }
  return { seen, counts };
}

/** Private windows throw on storage access; the game then simply forgets. */
export function loadProgress(): Progress {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(SAVE) ?? "[]");
    if (!Array.isArray(raw)) return countSeen([]);
    const valid = raw.filter((id): id is string => typeof id === "string");
    return countSeen([...new Set(valid)]);
  } catch {
    return countSeen([]);
  }
}

/** Adds to what is saved, so two open tabs don't undo each other. */
export function saveProgress(progress: Progress) {
  try {
    const seen = new Set([...loadProgress().seen, ...progress.seen]);
    localStorage.setItem(SAVE, JSON.stringify([...seen]));
  } catch {}
}

export function clearProgress() {
  try {
    localStorage.removeItem(SAVE);
  } catch {}
}

export type Store = ReturnType<typeof createStore>;

/** The one channel between the 3D city and the React interface. */
export function createStore(initial: GameState) {
  let state = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => state,
    set(patch: Partial<GameState>) {
      state = { ...state, ...patch };
      listeners.forEach((fn) => fn());
    },
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => void listeners.delete(fn);
    },
  };
}
