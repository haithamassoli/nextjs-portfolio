/* --------------------------------------------------------------------------
   Today's prayer times in Amman, from the position of the sun. The page uses
   them as its clock: dawn in the first world is this morning's Fajr.
   Angles follow Jordan's Ministry of Awqaf: 18 degrees for Fajr and Isha.
   -------------------------------------------------------------------------- */

const LAT = 31.9539;
const LON = 35.9106;
/** Jordan has stayed on UTC+3 all year since October 2022. */
const ZONE = 3;

const rad = Math.PI / 180;
const sin = (d: number) => Math.sin(d * rad);
const cos = (d: number) => Math.cos(d * rad);
const tan = (d: number) => Math.tan(d * rad);
const mod = (a: number, n: number) => ((a % n) + n) % n;

/** Declination and the equation of time (USNO low-precision formulas). */
function sun(jd: number) {
  const d = jd - 2451545;
  const g = mod(357.529 + 0.98560028 * d, 360);
  const q = mod(280.459 + 0.98564736 * d, 360);
  const l = mod(q + 1.915 * sin(g) + 0.02 * sin(2 * g), 360);
  const e = 23.439 - 0.00000036 * d;
  const ra = mod(Math.atan2(cos(e) * sin(l), cos(l)) / rad, 360) / 15;
  return {
    decl: Math.asin(sin(e) * sin(l)) / rad,
    eqt: mod(q / 15 - ra + 12, 24) - 12,
  };
}

export type PrayerTimes = Record<
  "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha",
  /** Hours after midnight in Amman, e.g. 5.07. */
  number
>;

/** `date` is any moment of the day wanted; the day is read in Amman. */
export function prayerTimes(date: Date): PrayerTimes {
  const local = new Date(date.getTime() + ZONE * 3_600_000);
  const day =
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()) / 86_400_000 +
    2440587.5;
  /** Refine each time once with the sun's position at that very time. */
  const solve = (guess: number, f: (s: ReturnType<typeof sun>, noon: number) => number) => {
    let h = guess;
    for (let i = 0; i < 2; i++) {
      const s = sun(day + (h - ZONE) / 24);
      h = f(s, 12 + ZONE - LON / 15 - s.eqt);
    }
    return h;
  };
  /** Hours between noon and the sun standing `a` degrees below the horizon. */
  const arc = (a: number, decl: number) =>
    Math.acos((-sin(a) - sin(LAT) * sin(decl)) / (cos(LAT) * cos(decl))) / rad / 15;
  return {
    fajr: solve(5, (s, noon) => noon - arc(18, s.decl)),
    sunrise: solve(6, (s, noon) => noon - arc(0.833, s.decl)),
    dhuhr: solve(12, (_, noon) => noon),
    asr: solve(15, (s, noon) => {
      const shadow = -Math.atan(1 / (1 + tan(Math.abs(LAT - s.decl)))) / rad;
      return noon + arc(shadow, s.decl);
    }),
    // The ministry calls Maghrib five minutes after the sun is gone.
    maghrib: solve(18, (s, noon) => noon + arc(0.833, s.decl)) + 5 / 60,
    isha: solve(19, (s, noon) => noon + arc(18, s.decl)),
  };
}

/** 5.07 → "5:04". Twelve-hour, the way times are said. */
export function clock(hours: number) {
  const m = Math.round(mod(hours, 24) * 60) % 1440;
  const h = Math.floor(m / 60) % 12 || 12;
  return `${h}:${String(m % 60).padStart(2, "0")}`;
}
