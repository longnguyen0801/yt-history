// b03 Part 3 shot registry (id → component). Filled from episodes/b03-geneva-1954/shots-p3.md.
import React from "react";
import { RiverDescent } from "./river3d";
import { ShotFinalLine } from "./maps";

export type ShotDef = { C: React.FC<{ dur: number }>; tag?: "scale" | "terrain" | null; flat?: boolean };
export const P3_SHOTS: Record<string, ShotDef> = {
  river: { C: (p) => <RiverDescent {...p} />, tag: "terrain" },
  finalLine: { C: ShotFinalLine, flat: true },
  river2: { C: (p) => <RiverDescent {...p} v={1} />, tag: "terrain" },
};
