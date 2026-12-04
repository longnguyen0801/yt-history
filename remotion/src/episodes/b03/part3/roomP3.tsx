// b03 Part 3 · two NEW night angles of Part 2's GenevaRoom set (camera defs of our own, R15): seg 58, "dated twenty-four hundred
// hours … signed during that night". Generic room, no people, no clock (the stopped-clock anecdote is dropped), no flags.
// Label: "3D illustration · generic room · not the real conference room" (Part 2's RoomTag).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, CamKeys, Look } from "../../../components/battle3d/Stage";
import { GenevaRoom, roomLook, SEATS, seatPoint, LAMP, DELEGATE_SEATS } from "../part2/sets/genevaRoom";
import { RoomTag } from "../part2/shotsRoom";
import { fonts } from "../../../components/brand/theme";

type Def = { look: Partial<Look>; cam: CamKeys; lamp: number; squared?: boolean; /** generic delegates (Part 2 sets/delegates.tsx, 68dbe71): seat fill 0..1 */ people?: number; seed?: number; /** leave seats within this many metres of the camera path empty (no sharp figure near the lens, checker r5 B2/F5) */ clearNear?: number; /** close-up with no figure in frame: room label without "generic figures" */ noFigInFrame?: boolean };
/** owner 4/12: no empty sets — a room shot with figures carries the "generic figures" wording */
const PeopleTag: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const end = Math.min(120, dur - 6);
  const k = Math.max(0, Math.min(1, (f - 4) / 10, (end - f) / 20));
  return k <= 0 ? null : <div style={{ position: "absolute", right: 40, bottom: 30, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>3D illustration · generic figures · not the real conference room</div>;
};
const nearSeats = (d: Def): number[] => {
  if (!d.clearNear) return [];
  const pts = [d.cam.from, d.cam.to];
  return DELEGATE_SEATS.filter((s) => pts.some((p) => Math.hypot(s.x - p[0], s.z - p[2]) < d.clearNear!)).map((s) => s.i);
};
const delegatesOf = (d: Def) => (d.people ? { fill: d.people, seed: d.seed ?? 1, emptySeats: nearSeats(d), actions: true } : undefined);
const NightShot: React.FC<{ dur: number; def: Def }> = ({ dur, def }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = Math.min(1, frame / Math.max(1, dur - 1));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={roomLook("night", k, def.look)} cam={def.cam} dur={dur}>
        <GenevaRoom preset="night" t={frame / fps} k={k} opts={{ lamp: def.lamp, squared: def.squared, delegates: delegatesOf(def) }} />
      </Stage>
      {def.people && !def.noFigInFrame ? <PeopleTag dur={dur} /> : <RoomTag dur={dur} />}
    </AbsoluteFill>
  );
};
// N1: inside the U, table-top height, slow lateral slide down the empty table of the table toward the one lamp (light action: the lamp is the only source)
const N1: Def = {
  look: { focus: 5.5, aperture: 0.08, exposure: 8.5 },
  cam: { from: [-4.3, 1.05, 0.7], to: [-3.1, 1.02, 0.45], lookFrom: [LAMP.x, 0.9, LAMP.z], lookTo: [LAMP.x, 0.9, LAMP.z + 0.15], fov: 42, ease: "inout", sway: 0.12 },
  lamp: 1,
  people: 0.25,
  seed: 3,
};
// N2: low close past an empty place, papers left on the table, the camera sinks to the paper edge (the set's pages carry unreadable line texture only, no real words: R9)
const P = seatPoint(SEATS[5], -0.3, 0.32);
const N2: Def = {
  look: { focus: 0.9, aperture: 0.3, exposure: 9.5, near: 0.02 },
  cam: { from: [P[0] + 0.55, 1.12, P[2] + 0.7], to: [P[0] + 0.42, 0.9, P[2] + 0.55], lookFrom: [P[0], 0.78, P[2]], lookTo: [P[0] - 0.02, 0.77, P[2] - 0.05], fov: 30, ease: "inout", sway: 0.06 },
  lamp: 1,
  people: 0.3,
  seed: 5,
  noFigInFrame: true,
};
export const RoomNightP3a: React.FC<{ dur: number }> = ({ dur }) => <NightShot dur={dur} def={N1} />;
export const RoomNightP3b: React.FC<{ dur: number }> = ({ dur }) => <NightShot dur={dur} def={N2} />;

// ---- more angles (own camera defs, R15) for the source-card stretch (segs 67–70) and the ending (seg 83)
type DayDef = Def & { preset: "afternoon" | "night" | "morning" | "evening" };
const DayShot: React.FC<{ dur: number; def: DayDef }> = ({ dur, def }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = Math.min(1, frame / Math.max(1, dur - 1));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={roomLook(def.preset, k, def.look)} cam={def.cam} dur={dur}>
        <GenevaRoom preset={def.preset} t={frame / fps} k={k} opts={{ lamp: def.lamp, squared: def.squared, delegates: delegatesOf(def) }} />
      </Stage>
      {def.people && !def.noFigInFrame ? <PeopleTag dur={dur} /> : <RoomTag dur={dur} />}
    </AbsoluteFill>
  );
};
// afternoon, high wide from the desk end looking back down the U to the base table (papers squared: after the last session)
const AFT_A: DayDef = { preset: "afternoon", look: { focus: 7, aperture: 0.03, exposure: 1.8 }, cam: { from: [5.6, 2.7, 0.3], to: [4.9, 2.45, -0.3], lookFrom: [-6.0, 0.8, 0.0], lookTo: [-6.0, 0.8, 0.2], fov: 50, ease: "inout", sway: 0.15 }, lamp: 0, squared: true , people: 0.8, seed: 7 };
// afternoon, close top-down on papers at an empty place, slow turn (sun patch on the sheets)
const PB = seatPoint(SEATS[8], -0.3, 0.32);
const AFT_B: DayDef = { preset: "afternoon", look: { focus: 0.85, aperture: 0.12, exposure: 1.9, near: 0.02 }, cam: { from: [PB[0] + 0.1, 1.55, PB[2] + 0.35], to: [PB[0] - 0.05, 1.5, PB[2] + 0.3], lookFrom: [PB[0], 0.77, PB[2]], lookTo: [PB[0] - 0.02, 0.77, PB[2] - 0.02], fov: 34, ease: "inout", sway: 0.05 }, lamp: 0 , people: 0.6, seed: 9, clearNear: 2.0, noFigInFrame: true };
// night, low behind the base table, chair backs in the foreground, down the U toward the lamp
const NIGHT_C: DayDef = { preset: "night", look: { focus: 1.1, aperture: 0.25, exposure: 12 }, cam: { from: [LAMP.x + 1.3, 1.05, LAMP.z + 0.9], to: [LAMP.x + 1.1, 0.98, LAMP.z + 0.7], lookFrom: [LAMP.x - 0.4, 0.8, LAMP.z], lookTo: [LAMP.x - 0.45, 0.79, LAMP.z - 0.05], fov: 36, ease: "inout", sway: 0.08 }, lamp: 1 , people: 0.2, seed: 13, clearNear: 6.5 };
// (night close at the desk lamp from the desk side: a NEW angle; the old down-the-U angle repeated datedNight, R15)
// night, side view across the table at the lamp pool, slow truck
const NIGHT_D: DayDef = { preset: "night", look: { focus: 2.6, aperture: 0.2, exposure: 9.5 }, cam: { from: [3.4, 1.2, 4.9], to: [2.6, 1.15, 4.7], lookFrom: [LAMP.x - 0.3, 0.85, LAMP.z], lookTo: [LAMP.x - 0.3, 0.85, LAMP.z], fov: 34, ease: "inout", sway: 0.1 }, lamp: 1 , people: 0.25, seed: 15 };
export const RoomAftA: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={AFT_A} />;
export const RoomAftB: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={AFT_B} />;
export const RoomNightC: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={NIGHT_C} />;
export const RoomNightD: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={NIGHT_D} />;
// afternoon, low along the window wall, sun shafts across empty chairs (seg 68, the U.S. declaration)
const AFT_C: DayDef = { preset: "afternoon", look: { focus: 4, aperture: 0.06, exposure: 1.7 }, cam: { from: [-1.2, 1.15, -5.3], to: [0.2, 1.12, -5.3], lookFrom: [4.0, 0.8, -2.0], lookTo: [4.4, 0.8, -1.6], fov: 44, ease: "inout", sway: 0.12 }, lamp: 0 , people: 0.8, seed: 11 };
// afternoon, the base table seen square-on from inside the U, one empty place in the middle (seg 83, "Saigon said it had never signed")
const AFT_D: DayDef = { preset: "afternoon", look: { focus: 3.2, aperture: 0.08, exposure: 2.7 }, cam: { from: [-2.4, 1.3, 0.25], to: [-3.0, 1.25, 0.15], lookFrom: [-6.0, 0.8, 0.0], lookTo: [-6.0, 0.8, 0.0], fov: 38, ease: "inout", sway: 0.1 }, lamp: 0, squared: true };
export const RoomAftC: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={AFT_C} />;
export const RoomAftD: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={AFT_D} />;
// morning, high over the base end looking down the U to the window light (seg 78, WASHINGTON card plate)
const MORN_E: DayDef = { preset: "morning", look: { focus: 6, aperture: 0.05, exposure: 1.7 }, cam: { from: [-8.4, 3.2, -0.6], to: [-8.1, 3.0, 0.3], lookFrom: [3.0, 0.6, -2.5], lookTo: [3.0, 0.6, -2.2], fov: 52, ease: "inout", sway: 0.12 }, lamp: 0, squared: true };
export const RoomMornE: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={MORN_E} />;
// evening (flat light, no sun), mid-room low between the arms looking toward the windows (seg 83, foreign-ministry history card)
const EVE_F: DayDef = { preset: "evening", look: { focus: 4.5, aperture: 0.05, exposure: 2.8 }, cam: { from: [0.6, 1.0, 1.2], to: [0.0, 1.0, 0.9], lookFrom: [-2.5, 1.6, -6.0], lookTo: [-2.8, 1.6, -6.0], fov: 46, ease: "inout", sway: 0.1 }, lamp: 0 , people: 0.7, seed: 19 };
export const RoomEveF: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={EVE_F} />;
// afternoon, from the window wall across the arm of the table toward the base table, sun shafts (seg 65, final session card)
const AFT_G: DayDef = { preset: "afternoon", look: { focus: 5, aperture: 0.05, exposure: 1.9 }, cam: { from: [2.2, 1.6, -5.2], to: [1.2, 1.55, -5.0], lookFrom: [-6.0, 0.9, 1.2], lookTo: [-6.0, 0.9, 0.8], fov: 50, ease: "inout", sway: 0.12 }, lamp: 0 , people: 0.85, seed: 17 };
export const RoomAftG: React.FC<{ dur: number }> = ({ dur }) => <DayShot dur={dur} def={AFT_G} />;
