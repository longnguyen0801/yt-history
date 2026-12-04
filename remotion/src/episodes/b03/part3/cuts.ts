// b03 Part 3 cut list (seconds on the part clock). Filled from episodes/b03-geneva-1954/shots-p3.md.
import type { BedKind } from "./sound";
import { P3_SHOTS } from "./shots";
export type Cut = { id: string; at: number; bed?: BedKind; ticks?: number[]; fadeIn?: number };
export type CutSeg = { id: string; from: number; dur: number; bed?: BedKind; ticks?: number[]; fadeIn?: number; overlap?: number };
export const END_S = 250.23 + 0.8;
export const TOTAL_P3 = Math.ceil(END_S * 30);
export const CUTS: Cut[] = [
  { id: "countdown", at: 0, ticks: [0.75, 1.25, 1.4, 1.55, 1.7, 1.85] },
  { id: "datedNight", at: 2.95 },
  { id: "datedNight2", at: 7.5 },
  { id: "signedNight", at: 11.75 },
  { id: "buu", at: 16.85 },
  { id: "sigBlocks", at: 22.6 },
  { id: "dmz", at: 28.85 },
  { id: "page1", at: 37.6 },
  { id: "civilians", at: 43.5 },
  { id: "icc", at: 47.05 },
  { id: "finalLine", at: 52.6 },
  { id: "art1Page", at: 54.8 },
  { id: "finalLineClose", at: 59.4 },
  { id: "finalSession", at: 68.6 },
  { id: "provisional", at: 72.6 },
  { id: "july1956", at: 80.1 },
  { id: "nine", at: 84.95 },
  { id: "usCard", at: 90.05 },
  { id: "usQuote", at: 95.4 },
  { id: "sovCard", at: 101.25 },
  { id: "ic50", at: 106.45 },
  { id: "ic50Quote", at: 111.9 },
  { id: "dongCard", at: 117.25 },
  { id: "south", at: 122.6 },
  { id: "dongQuote", at: 128.35 },
  { id: "northShips", at: 133.35 },
  { id: "boardNorth", at: 138.2 },
  { id: "giapCount", at: 142.5 },
  { id: "southShips", at: 149.3 },
  { id: "navyCount", at: 152.6 },
  { id: "boardSouth", at: 156.3 },
  { id: "algol", at: 160.6 },
  { id: "clock300", at: 163.15, ticks: [0.3, 0.6, 0.9, 1.2, 1.5, 1.8, 2.1, 2.4] },
  { id: "riverIn", at: 167.85 },
  { id: "bridgePhoto", at: 175.25 },
  { id: "riverHero", at: 178.25 },
  { id: "threeWash", at: 182.0 },
  { id: "dullesQuote", at: 186.95 },
  { id: "threeSaigon", at: 192.0 },
  { id: "notSign", at: 196.95 },
  { id: "notSign2", at: 201.5 },
  { id: "threeHanoi", at: 206.1 },
  { id: "dongElections", at: 210.4 },
  { id: "neverHeld", at: 214.15 },
  { id: "allLines", at: 217.2 },
  { id: "riverDusk", at: 222.8 },
  { id: "mfaVn", at: 225.85 },
  { id: "france", at: 231.0 },
  { id: "china", at: 235.95 },
  { id: "saigonNever", at: 239.25 },
  { id: "washNote", at: 241.85 },
  { id: "riverOnly", at: 245.1 },
];
export const layoutP3 = (fps: number): CutSeg[] =>
  CUTS.map((c, i) => {
    const from = Math.round(c.at * fps);
    const to = i + 1 < CUTS.length ? Math.round(CUTS[i + 1].at * fps) : TOTAL_P3;
    return { id: c.id, from, dur: to - from, bed: c.bed ?? P3_SHOTS[c.id]?.bed, ticks: c.ticks, fadeIn: c.fadeIn, overlap: c.fadeIn ? 0 : 0 };
  });
