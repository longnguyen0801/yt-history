// Builder C registry: shot id → component (React.FC<{ dur: number }>, dur in frames at 30 fps; clock starts at 0 on the
// shot's first frame). Only builder C edits this file. Ids match episodes/b03-geneva-1954/shots-p1.md.
import type React from "react";
import { ShotHimLamNight, ShotBanKeoMist, ShotEastAssault, ShotEastReverse, ShotAirstripSap, ShotA1Far, ShotA1Column, ShotBunkerMay7 } from "./shotsC";
export const SHOTS_C: Record<string, { C: React.FC<{ dur: number }>; recon?: boolean }> = {
  "p1-himLamNight": { C: ShotHimLamNight },
  "p1-banKeoMist": { C: ShotBanKeoMist },
  "p1-eastAssault": { C: ShotEastAssault },
  "p1-eastReverse": { C: ShotEastReverse },
  "p1-airstripSap": { C: ShotAirstripSap },
  "p1-a1Far": { C: ShotA1Far },
  "p1-a1Column": { C: ShotA1Column },
  "p1-bunkerMay7": { C: ShotBunkerMay7 },
};
