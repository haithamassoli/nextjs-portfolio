import type { PrayerTimes } from "./prayer";
import type { CopyKey } from "./copy";

/** The stops of the day, in the order the page and the worlds use. */
export const places = [
  { id: "amman", name: "place.amman", when: "time.fajr", at: (t) => t.fajr },
  { id: "stairs", name: "place.stairs", when: "time.duha", at: (t) => t.sunrise + 2 },
  { id: "pitch", name: "place.pitch", when: "time.dhuhr", at: (t) => t.dhuhr },
  { id: "riwaq", name: "place.riwaq", when: "time.noon", at: (t) => (t.dhuhr + t.asr) / 2 },
  { id: "siq", name: "place.siq", when: "time.asr", at: (t) => t.asr },
  { id: "sea", name: "place.sea", when: "time.maghrib", at: (t) => t.maghrib },
  { id: "rum", name: "place.rum", when: "time.dusk", at: (t) => t.maghrib + 0.6 },
  { id: "city", name: "place.city", when: "time.isha", at: (t) => t.isha },
] as const satisfies readonly {
  id: string;
  name: CopyKey;
  when: CopyKey;
  at: (t: PrayerTimes) => number;
}[];

export type PlaceId = (typeof places)[number]["id"];
