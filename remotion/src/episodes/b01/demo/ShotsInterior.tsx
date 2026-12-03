// Interior shots (command posts of both sides) and the 3D sand table. Owned by the interiors work.
// Each entry: a shot component taking { dur } and its default length in frames. Rendered alone via the DevShots composition.
// Coverage inside each shot with hard cuts (CamKeys.cuts): wide → medium → close, one clock for the action.
// Sources for what is drawn: episodes/b01-dien-bien-phu/sources-pending-interiors.md.
import React from "react";
import { Stage, CamKeys } from "../../../components/battle3d/Stage";
import { FrenchHQSet, FR_HIT, VMHQSet, SandTableSet, lookInterior, lookSandTable, SAND_TOP } from "./sets3d4";

export type ShotDef = { C: React.FC<{ dur: number }>; dur: number };

// ---------- 1. French Union command post in the valley (dust shaken down by a nearby hit) ----------
const HQ_FR_CAM: CamKeys = {
  from: [1.78, 1.5, 2.15],
  to: [1.5, 1.45, 1.6],
  lookFrom: [-0.45, 1.05, -1.3],
  lookTo: [-0.3, 1.05, -1.3],
  fov: 56,
  sway: 0.4,
  focus: 3.2,
  aperture: 0.14,
  cuts: [
    // medium: the map, the pointing hand and the faces across the desk; the hit lands here
    { at: 64, cam: { from: [0.75, 1.38, 0.62], to: [0.68, 1.36, 0.5], lookFrom: [-0.25, 1.12, -1.15], fov: 44, sway: 0.3, focus: 1.9, aperture: 0.3 } },
    // close: the radio operator's face and the handset, looking up as dust falls
    { at: 128, cam: { from: [-0.72, 1.6, -0.75], to: [-0.78, 1.6, -0.85], lookFrom: [-1.38, 1.6, -1.72], fov: 38, sway: 0.25, focus: 1.05, aperture: 0.45 } },
  ],
};
const FrenchHQ: React.FC<{ dur: number }> = ({ dur }) => {
  const shake = (f: number) => {
    const s = (f - FR_HIT) / 30;
    return s > 0 && s < 1.2 ? 0.035 * Math.exp(-s * 4) : 0;
  };
  return (
    <Stage look={lookInterior({ exposure: 1.3 })} cam={HQ_FR_CAM} dur={dur} shake={shake}>
      <FrenchHQSet />
    </Stage>
  );
};

// ---------- 2. Việt Minh command-post hut at Mường Phăng ----------
const HQ_VM_CAM: CamKeys = {
  from: [1.9, 1.5, 2.1],
  to: [1.65, 1.46, 1.7],
  lookFrom: [-0.2, 1.0, -1.4],
  lookTo: [0.0, 1.0, -1.4],
  fov: 56,
  sway: 0.4,
  focus: 3.3,
  aperture: 0.14,
  cuts: [
    { at: 66, cam: { from: [0.45, 1.3, 0.75], to: [0.38, 1.28, 0.62], lookFrom: [0.2, 0.98, -0.75], fov: 44, sway: 0.3, focus: 1.45, aperture: 0.3 } },
    // close on the caller: camera moved +0.1 m in x with him (VM_CALLER), same framing
    { at: 130, cam: { from: [-0.3, 1.48, 0.55], to: [-0.35, 1.48, 0.45], lookFrom: [-1.05, 1.56, -0.2], fov: 38, sway: 0.25, focus: 1.1, aperture: 0.45 } },
  ],
};
const VMHQ: React.FC<{ dur: number }> = ({ dur }) => (
  <Stage look={lookInterior({ sun: { pos: [-8, 7, 3], color: "#F4E6CC", intensity: 2.2, shadow: 7, target: [0, 0, -0.5] }, hemi: { sky: "#8C9078", ground: "#2E2A24", intensity: 0.55 }, bg: "#A9B297" })} cam={HQ_VM_CAM} dur={dur}>
    <VMHQSet />
  </Stage>
);

// ---------- 3. Sand table: wide → hands → straight down onto the model, then tilt to a low view up the valley ----------
const SAND_CAM: CamKeys = {
  from: [2.05, 1.7, 2.3],
  to: [1.85, 1.65, 2.0],
  lookFrom: [0, 0.95, 0],
  fov: 50,
  sway: 0.4,
  focus: 3.4,
  aperture: 0.14,
  cuts: [
    { at: 66, cam: { from: [0.75, 1.3, 1.15], to: [0.7, 1.28, 1.0], lookFrom: [0.45, SAND_TOP + 0.05, 0.05], fov: 42, sway: 0.3, focus: 1.05, aperture: 0.18 } },
    // from the map view (north up) down into the valley: the bridge to the 3D valley shots
    { at: 120, cam: { from: [0, 2.95, 0.02], to: [0.02, SAND_TOP + 0.24, 0.62], lookFrom: [0, SAND_TOP, 0], lookTo: [0, SAND_TOP + 0.02, -0.25], fov: 54, fovTo: 52, ease: "inout", sway: 0.1, focus: 2.6, aperture: 0.08 } },
  ],
};
const SandTable: React.FC<{ dur: number }> = ({ dur }) => (
  <Stage look={lookSandTable()} cam={SAND_CAM} dur={dur}>
    <SandTableSet />
  </Stage>
);

export const INTERIOR_SHOTS: Record<string, ShotDef> = {
  hqFrench: { C: FrenchHQ, dur: 180 },
  hqVM: { C: VMHQ, dur: 186 },
  sandTable: { C: SandTable, dur: 210 },
};
