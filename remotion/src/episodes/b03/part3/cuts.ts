// b03 Part 3 cut list (seconds on the part clock). Filled from episodes/b03-geneva-1954/shots-p3.md.
import type { BedKind } from "./sound";
export type Cut = { id: string; at: number; bed?: BedKind; ticks?: number[]; fadeIn?: number };
export type CutSeg = { id: string; from: number; dur: number; bed?: BedKind; ticks?: number[]; fadeIn?: number; overlap?: number };
export const END_S = 250.23 + 0.8;
export const TOTAL_P3 = Math.ceil(END_S * 30);
export const CUTS: Cut[] = [
  { id: "finalLine", at: 0 },
];
export const layoutP3 = (fps: number): CutSeg[] =>
  CUTS.map((c, i) => {
    const from = Math.round(c.at * fps);
    const to = i + 1 < CUTS.length ? Math.round(CUTS[i + 1].at * fps) : TOTAL_P3;
    return { id: c.id, from, dur: to - from, bed: c.bed, ticks: c.ticks, fadeIn: c.fadeIn, overlap: c.fadeIn ? 0 : 0 };
  });
