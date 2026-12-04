// b03 Part 3 shot registry (id → component), from episodes/b03-geneva-1954/shots-p3.md (shotsP3.tsx).
import React from "react";
import { RiverDescent } from "./river3d";
import { P3 } from "./shotsP3";
import { BoardSouth, BoardNorth } from "./boarding";
import { BankLife } from "./banklife";

export type ShotDef = { C: React.FC<{ dur: number }>; tag?: "scale" | "terrain" | "figures"; bed?: "map" | "room" | "outdoor" | "sea" };
export const P3_SHOTS: Record<string, ShotDef> = {
  ...P3,
  // people (owner 4/12: "phần 3 hơi thiếu cảnh người"): one mould both directions (balance), villagers on the Bến Hải
  boardNorth: { C: BoardNorth, tag: "figures", bed: "sea" },
  boardSouth: { C: BoardSouth, tag: "figures", bed: "sea" },
  river: { C: (p) => <RiverDescent {...p} />, tag: "terrain" },
  boardSouthLab: { C: BoardSouth },
  boardNorthLab: { C: BoardNorth },
  bankLifeLab: { C: BankLife, tag: "terrain" },
  bankLife1Lab: { C: (p) => <BankLife {...p} v={1} />, tag: "terrain" },
  bankLife2Lab: { C: (p) => <BankLife {...p} v={2} />, tag: "terrain" },
};
