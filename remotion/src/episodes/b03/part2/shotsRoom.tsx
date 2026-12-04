// b03 Part 2 · GenevaRoom shots (generic 1950s conference room, atmosphere only; no people). One component per camera,
// each a full <Stage> shot: React.FC<{ dur: number; label?: boolean }> (dur in frames at 30 fps, 1920x1080).
// Every shot = a slow camera action + a light action (R18: no people, so the light carries the action):
//   RoomA  S10  wide, low eye level, slow dolly · afternoon, sun shafts creeping across the table
//   RoomB  S11  50 mm close: empty chair + paper stack · the sun patch creeps over the papers
//   RoomA2 S13  high corner, defocused PLATE (behind a cream card) · afternoon, shafts drifting
//   RoomC  S14  from the far end of the table, low truck · evening flat light fading (no sun disc, no sunset colour)
//   RoomD  S16  top-down on the secretariat desk: blank aged Indochina sheet + pencil, slow rotation · lamp pool warming
//   RoomG  S24  advisers' rows, low dolly, defocused PLATE · morning window light rising
//   RoomH  S12  two empty chairs pulled back from the table, side angle · afternoon patch creeping onto them
//   RoomE  S38/S49  night, the empty U table and one lamp, slow push, PLATE
//   RoomF  S40–S46  night, deep defocus, neutral, slow pan, PLATE for cards
//   RoomI  S48  dawn, papers squared on the table, slow push · window light rising
// Label (first 3–4 s): "3D illustration · generic room · not the real conference room"; plates take label={false}.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { Stage, CamKeys, Look, V3 } from "../../../components/battle3d/Stage";
import { fonts } from "../../../components/brand/theme";
import { GenevaRoom, roomLook, Preset, RoomOpts, SEATS, seatPoint, DESK, LAMP, useSheetData, GJ } from "./sets/genevaRoom";
import { DelegateOpts } from "./sets/delegates";

export type RoomShotProps = { dur: number; label?: boolean };

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

/** small label bottom-right, frames 4–14 in, holds, gone by ~4 s (or before the shot ends) */
export const RoomTag: React.FC<{ dur: number; people?: boolean }> = ({ dur, people }) => {
  const f = useCurrentFrame();
  const end = Math.min(120, dur - 6);
  const k = interpolate(f, [4, 14, end - 20, end], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return k <= 0 ? null : (
    <div style={{ position: "absolute", right: 40, bottom: 30, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      {people ? "3D illustration · generic figures · not the real conference room" : "3D illustration · generic room · not the real conference room"}
    </div>
  );
};

type Def = {
  preset: Preset;
  look: (k: number) => Partial<Look>;
  cam: (frame: number, dur: number) => CamKeys;
  opts?: (k: number) => RoomOpts;
  shafts?: (k: number) => number | undefined;
  /** sun creep value (default = shot progress k); lets a short shot move the sun patch over its subject */
  sunK?: (k: number) => number;
  /** seated anonymous delegates (opt-in, sets/delegates.tsx) */
  people?: DelegateOpts;
  /** CSS filter on the shot wrapper (luma lift, SKILL Part 1 lesson) */
  filter?: string;
};

const RoomShot: React.FC<RoomShotProps & { def: Def; defLabel: boolean; sheetData?: GJ[] | null }> = ({ dur, label, def, defLabel, sheetData }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const k = clamp01(frame / Math.max(1, dur - 1));
  const sk = def.sunK ? def.sunK(k) : k;
  const look = roomLook(def.preset, sk, def.look(k));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ filter: def.filter }}>
        <Stage look={look} cam={def.cam(frame, dur)} dur={dur}>
          <GenevaRoom preset={def.preset} t={t} k={sk} opts={{ ...(def.opts ? def.opts(k) : {}), sheetData, delegates: def.people }} shafts={def.shafts ? def.shafts(k) : undefined} />
        </Stage>
      </AbsoluteFill>
      {label ?? defLabel ? <RoomTag dur={dur} people={!!def.people} /> : null}
    </AbsoluteFill>
  );
};

const ease = (k: number) => Easing.inOut(Easing.sin)(clamp01(k));
const lerp3 = (a: V3, b: V3, e: number): V3 => [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e];

// ---------------------------------------------------------------- A: wide, low eye level, from the open end's far corner
const DEF_A: Def = {
  people: { fill: 0.8, seed: 1 },
  preset: "afternoon",
  look: () => ({ focus: 7, aperture: 0.035, exposure: 1.9 }),
  cam: () => ({ from: [6.7, 1.3, 4.75], to: [5.55, 1.24, 4.05], lookFrom: [-5.6, 0.9, -1.0], lookTo: [-5.6, 0.88, -0.6], fov: 50, ease: "inout", sway: 0.25 }),
};
export const RoomA: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_A} defLabel />;

// ---------------------------------------------------------------- B: 50 mm close, empty chair + paper stack, backlit
const B_SEAT = SEATS[3]; // near (window) arm
const B_STACK = seatPoint(B_SEAT, -0.36, 0.3);
const DEF_B: Def = {
  people: { fill: 0.9, seed: 2 },
  preset: "afternoon",
  look: () => ({ focus: 1.25, aperture: 0.32, exposure: 2.05, near: 0.02 }),
  cam: () => ({
    // framed at chest height: hands, pencils and papers in focus, faces out of the top of the frame (no face close-ups)
    from: [B_STACK[0] + 0.55, 0.97, B_STACK[2] + 1.05],
    to: [B_STACK[0] + 0.42, 0.95, B_STACK[2] + 0.95],
    lookFrom: [B_STACK[0] - 0.05, 0.76, B_STACK[2] - 0.35],
    lookTo: [B_STACK[0] - 0.06, 0.755, B_STACK[2] - 0.35],
    fov: 27,
    ease: "inout",
    sway: 0.08,
  }),
  // the sun swings faster than real time over this short shot so the patch visibly creeps onto the papers
  shafts: () => 0.14,
  // the patch's left edge creeps from beside the stack across it (sun azimuth +0.09 rad over the shot)
  sunK: (k) => 1.2 + 1.6 * k,
};
export const RoomB: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_B} defLabel />;

// ---------------------------------------------------------------- A2: high corner, defocused plate
const DEF_A2: Def = {
  people: { fill: 0.78, seed: 3 },
  preset: "afternoon",
  look: () => ({ focus: 1.5, aperture: 0.55, exposure: 1.3, vignette: 0.5 }),
  cam: () => ({ from: [-8.35, 4.7, 5.35], to: [-8.0, 4.5, 5.0], lookFrom: [0.8, 0.5, -1.2], lookTo: [0.6, 0.5, -1.0], fov: 56, ease: "inout", sway: 0.2 }),
};
export const RoomA2: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_A2} defLabel />;

// ---------------------------------------------------------------- C: far end of the table, low truck, evening flat light
const DEF_C: Def = {
  people: { fill: 0.75, seed: 4 },
  preset: "evening",
  look: () => ({ focus: 6, aperture: 0.05, exposure: 2.8 }),
  cam: () => ({ from: [-8.35, 1.12, 1.05], to: [-8.25, 1.12, -0.35], lookFrom: [4.5, 0.85, 0.6], lookTo: [4.5, 0.85, -0.3], fov: 40, ease: "inout", sway: 0.15 }),
};
export const RoomC: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_C} defLabel />;

// ---------------------------------------------------------------- D: top-down on the sheet, slow rotation, lamp pool
const SHEET_C: V3 = [DESK.x - 0.12, DESK.h, DESK.z + 0.04];
const DEF_D: Def = {
  preset: "evening",
  look: (k) => ({ focus: 0.95, aperture: 0.05, exposure: 0.72 + 0.06 * k, hemi: { sky: "#8E96A0", ground: "#5A5046", intensity: 0.75 }, bloom: 0.25, near: 0.05 }),
  cam: (frame, dur) => {
    const e = ease(frame / Math.max(1, dur - 1));
    const a = -0.35 + e * 0.42; // image rotates ~24° over the shot
    const r = 0.035, hgt = 0.98 - 0.06 * e; // a slight push down as it turns
    const pos: V3 = [SHEET_C[0] + Math.sin(a) * r, SHEET_C[1] + hgt, SHEET_C[2] + Math.cos(a) * r];
    return { from: pos, to: pos, lookFrom: SHEET_C, lookTo: SHEET_C, fov: 40, sway: 0 };
  },
  opts: (k) => ({ sheet: true, lamp: 0.85 + 0.15 * k }),
};
export const RoomD: React.FC<RoomShotProps> = (p) => {
  const data = useSheetData();
  return data ? <RoomShot {...p} def={DEF_D} defLabel sheetData={data} /> : null;
};

// ---------------------------------------------------------------- G: advisers' rows by the windows, morning, defocused plate
const DEF_G: Def = {
  preset: "morning",
  look: (k) => ({ focus: 2.2, aperture: 0.3, exposure: 1.6 + 0.15 * k }),
  cam: () => ({ from: [6.1, 0.95, -4.85], to: [5.35, 0.98, -4.7], lookFrom: [-3.5, 0.75, -3.6], lookTo: [-3.5, 0.75, -3.75], fov: 34, ease: "inout", sway: 0.15 }),
  // light action: the morning light builds (sun 0.6 -> 1)
  shafts: (k) => 0.018 + 0.018 * k,
};
export const RoomG: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_G} defLabel />;

// ---------------------------------------------------------------- H: two chairs pulled back from the table, side angle
const H_PULLED = [10, 11];
const DEF_H: Def = {
  people: { fill: 1, emptySeats: H_PULLED, seed: 5 },
  preset: "afternoon",
  look: () => ({ focus: 2.8, aperture: 0.14, exposure: 1.45 }),
  cam: () => ({ from: [6.35, 1.0, -3.98], to: [5.95, 0.97, -3.88], lookFrom: [3.2, 0.56, -3.45], lookTo: [3.15, 0.56, -3.45], fov: 38, ease: "inout", sway: 0.12 }),
  opts: () => ({ pulled: H_PULLED }),
};
export const RoomH: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_H} defLabel />;

// ---------------------------------------------------------------- E: night, the empty table, one lamp (plate)
const DEF_E: Def = {
  preset: "night",
  look: () => ({ focus: 8.5, aperture: 0.06, exposure: 9 }),
  cam: () => ({ from: [-7.7, 1.75, -1.7], to: [-6.9, 1.68, -1.35], lookFrom: [2.6, 0.8, 0.0], lookTo: [2.6, 0.8, 0.05], fov: 44, ease: "inout", sway: 0.15 }),
};
export const RoomE: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_E} defLabel />;

// ---------------------------------------------------------------- F: night, deep defocus, neutral (plate for cards)
const DEF_F: Def = {
  preset: "night",
  look: () => ({ focus: 0.6, aperture: 0.9, saturation: 0.45, vignette: 0.5, exposure: 5.0 }),
  cam: (frame, dur) => {
    const e = ease(frame / Math.max(1, dur - 1));
    const look = lerp3([LAMP.x, 1.0, LAMP.z], [LAMP.x - 1.2, 0.95, LAMP.z - 0.4], e);
    return { from: [0.2, 0.93, 2.35], to: [0.2, 0.93, 2.35], lookFrom: look, lookTo: look, fov: 36, sway: 0.1 };
  },
};
export const RoomF: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_F} defLabel />;

// ---------------------------------------------------------------- I: dawn, papers squared on the base table, slow push
const DEF_I: Def = {
  preset: "dawn",
  look: (k) => ({ focus: 1.7, aperture: 0.2, exposure: 2.9 + 0.25 * k }),
  cam: () => ({ from: [-3.75, 1.45, 1.35], to: [-4.35, 1.33, 1.0], lookFrom: [-5.95, 0.76, 0.35], lookTo: [-5.95, 0.76, 0.35], fov: 36, ease: "inout", sway: 0.1 }),
  opts: () => ({ squared: true }),
};
export const RoomI: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_I} defLabel />;

// ---------------------------------------------------------------- lab only: side view of seated delegates (R1 hand check)
const DEF_CHECK: Def = {
  preset: "afternoon",
  people: { fill: 1, seed: 2, emptySeats: [4, 5, 6] },
  look: () => ({ focus: 1.6, aperture: 0.02, exposure: 2.0, near: 0.02 }),
  // frames 0-99: front view from inside the U; 100-199: side view from the aisle at seat 3; 200+: top view of the hands
  cam: () => ({
    from: [SEATS[3].x, 1.15, -0.9], to: [SEATS[3].x, 1.15, -0.9], lookFrom: [SEATS[3].x, 0.95, -3.0], fov: 40, sway: 0,
    cuts: [
      { at: 100, cam: { from: [SEATS[3].x + 1.5, 1.0, -3.15], to: [SEATS[3].x + 1.5, 1.0, -3.15], lookFrom: [SEATS[3].x, 0.85, -3.0], fov: 38, sway: 0 } },
      { at: 200, cam: { from: [SEATS[3].x, 1.9, -2.3], to: [SEATS[3].x, 1.9, -2.3], lookFrom: [SEATS[3].x, 0.77, -2.75], fov: 40, sway: 0 } },
    ],
  }),
};
const RoomCheck: React.FC<RoomShotProps> = (p) => <RoomShot {...p} def={DEF_CHECK} defLabel={false} />;

export const ROOM_SHOTS: Record<string, React.FC<RoomShotProps>> = { RoomA, RoomB, RoomA2, RoomC, RoomD, RoomG, RoomH, RoomE, RoomF, RoomI, RoomCheck };
