// b03 Part 3 shot registry (id → component), from episodes/b03-geneva-1954/shots-p3.md (shotsP3.tsx).
import React from "react";
import { RiverDescent } from "./river3d";
import { P3 } from "./shotsP3";

export type ShotDef = { C: React.FC<{ dur: number }>; tag?: "scale" | "terrain"; bed?: "map" | "room" | "outdoor" | "sea" };
export const P3_SHOTS: Record<string, ShotDef> = {
  ...P3,
  river: { C: (p) => <RiverDescent {...p} />, tag: "terrain" },
};
