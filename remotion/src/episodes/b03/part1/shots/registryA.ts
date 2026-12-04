// Builder A registry: shot id → component (React.FC<{ dur: number }>, dur in frames at 30 fps; clock starts at 0 on the
// shot's first frame). Only builder A edits this file. Ids match episodes/b03-geneva-1954/shots-p1.md.
import type React from "react";
import {
  ShotGunBreech, ShotHimLamTele, ShotCrewFace, ShotFlakFar, ShotRingFlashes, ShotFrTrenchDuck, ShotGunSide,
  ShotDakotaFinal, ShotWheelPSP, ShotTrenchChutes, ShotMay7Rise,
} from "./shotsA";
export const SHOTS_A: Record<string, { C: React.FC<{ dur: number }>; recon?: boolean }> = {
  "p1-gunBreech": { C: ShotGunBreech }, // 0.00–2.55, 77 f, fires frame 12
  "p1-himLamTele": { C: ShotHimLamTele }, // 2.55–4.70, 65 f
  "p1-crewFace": { C: ShotCrewFace }, // 4.70–6.69, 60 f, fires frame 27 (5.60 s)
  "p1-flakFar": { C: ShotFlakFar }, // 6.69–9.60, 87 f
  "p1-ringFlashes": { C: ShotRingFlashes }, // 9.60–12.55, 89 f
  "p1-frTrenchDuck": { C: ShotFrTrenchDuck }, // 12.55–15.50, 88 f
  "p1-gunSide": { C: ShotGunSide }, // 15.50–17.40, 57 f, fires frame 17 (16.06 s)
  "p1-dakotaFinal": { C: ShotDakotaFinal }, // 17.40–20.20, 84 f
  "p1-wheelPSP": { C: ShotWheelPSP }, // 20.20–22.25, 62 f, touchdown frame 4 (20.32 s)
  "p1-trenchChutes": { C: ShotTrenchChutes }, // 22.25–25.90, 110 f
  "p1-may7Rise": { C: ShotMay7Rise }, // 25.90–30.45, 137 f, ends on VALLEY_CAM
};
