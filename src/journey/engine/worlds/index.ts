import type { WorldLoader } from "../engine";
import type { SkyData } from "./dunes";

type Item = { slug: string; image: string };

export type WorldData = {
  dir: 1 | -1;
  coarse: boolean;
  /** Painted in the sky over the first city. */
  name: string;
  /** Pictures in the arcade, in order. */
  arcade: Item[];
  /** Pages on the water, in order. */
  sea: Item[];
  sky: SkyData;
  /** Every project; each one gets a house in the night city. */
  all: string[];
};

/** One loader per section of the page, in the same order. */
export const loaders = (d: WorldData): WorldLoader[] => [
  () => import("./amman").then((m) => m.amman(d.name)),
  () => import("./stairs").then((m) => m.stairs()),
  () => import("./pitch").then((m) => m.pitch()),
  () => import("./arcade").then((m) => m.arcade(d.dir, d.arcade)),
  () => import("./siq").then((m) => m.siq(d.dir)),
  () => import("./sea").then((m) => m.sea(d.dir, d.sea, d.coarse)),
  () => import("./dunes").then((m) => m.dunes(d.sky)),
  () => import("./night").then((m) => m.night(d.all, d.dir)),
];
