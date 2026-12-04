// Builder B registry: shot id → component (React.FC<{ dur: number }>, dur in frames at 30 fps; clock starts at 0 on the
// shot's first frame). Only builder B edits this file. Ids match episodes/b03-geneva-1954/shots-p1.md.
import type React from "react";
import { ShotVmColumn, ShotGunRoadDusk, ShotTrackTopDown, ShotRoadWiden, ShotPortersFront, ShotHaulCrest, ShotDawnColumn, LabBikeHand } from "./shotsB2";
import { ShotCastorFleet, ShotCastorCanopies, ShotCastorLand, ShotPspLay, ShotDigIn, LabJumper } from "./shotsB1";
export const SHOTS_B: Record<string, { C: React.FC<{ dur: number }>; recon?: boolean }> = {
  "p1-castorFleet": { C: ShotCastorFleet },
  "p1-castorCanopies": { C: ShotCastorCanopies },
  "p1-castorLand": { C: ShotCastorLand },
  "p1-pspLay": { C: ShotPspLay },
  "p1-digIn": { C: ShotDigIn },
  "p1-vmColumn": { C: ShotVmColumn },
  "p1-gunRoadDusk": { C: ShotGunRoadDusk },
  "p1-trackTopDown": { C: ShotTrackTopDown },
  "p1-roadWiden": { C: ShotRoadWiden },
  "p1-portersFront": { C: ShotPortersFront },
  "p1-haulCrest": { C: ShotHaulCrest },
  "p1-dawnColumn": { C: ShotDawnColumn },
  // lab ids (not in the plan): close-up checks
  "labB-jumper": { C: LabJumper },
  "labB-bikehand": { C: LabBikeHand },
};
