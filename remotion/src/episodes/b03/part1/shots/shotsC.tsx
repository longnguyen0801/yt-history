// Builder C shots for b03 Part 1: the 56-day siege inserts (#34, #36–#41, #45 in episodes/b03-geneva-1954/shots-p1.md).
// Each shot: React.FC<{ dur }> (frames at 30 fps, clock from 0). Every camera is NEW against the b01 prototype cameras
// (DbpDemo assault main/shoulder/defender, ShotsNight night wide/medium/close and rain, ShotsInterior hqFrench) — see the
// R15 notes per shot. Sources per shot in the comments; nobody is hit; no flags, no moon, no stars, no digging tools.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Stage, CamKeys, V3 } from "../../../../components/battle3d/Stage";
import { SpriteLightContext } from "../../../../components/battle3d/sprites";
import { Blaze } from "../../../../components/battle3d/fx";
import { FlareOpts, flareLevel } from "../../../../components/battle3d/weather";
import { assaultH } from "../../../b01/demo/sets3d3";
import { lookNightC, lookDuskC, SlopeFight, Rusher, Defender, Bank, bankBump, TOP_Y, SapSet, SAP_FLOOR, EmptyKnoll, A1Terrain, useA1Hill, MineColumn, MINE_AT, FlareC, skyTexC, AbandonedDugout } from "./setsC";

const FLOOR_C = 482;
const onSlope = (x: number, z: number, up: number, bank?: Bank): V3 => [x, assaultH(x, z) + bankBump(bank, x, z) + up, z];

// =============================================================================================
// #34 p1-himLamNight (134.50–137.70, 96 f). T1 (Him Lam taken the night of 13/3), W1 (flares over the slope), U1, U2.
// R15: prototype night cameras were (a) wide from (17, +3.2, 30) on the RIGHT of the slope at 3 m, fov 50, three flares,
// (b) up the slope looking down at the rushers, (c) close on the defenders. NEW: from the LEFT flank, lens 0.75 m above the
// ground behind an earth bank (foreground), longer lens (fov 34), looking UP the slope under two flares already hanging.
const HL_T0 = 2.0;
const HL_BANK: Bank = { x: -24.4, z: 14.6, len: 3.2, rot: 0.9, h: 0.45 };
const hlRushers = (t: number): Rusher[] =>
  Array.from({ length: 9 }).map((_, i) => {
    // round 1: the line runs closer to the lens (8–15 m) so the men read large
    const x = -21 + i * 1.25 + Math.sin(i * 7) * 0.5;
    const z0 = 11 + (i % 3) * 1.8 + (i % 2) * 0.7;
    const v = 1.3 + (i % 2) * 0.3;
    return { x, z: z0 - t * v, i, v };
  });
const HL_DEF: Defender[] = [
  { x: -2.4, z: -28.8, seed: 70, every: 1.3 },
  { x: 0, z: -28.8, seed: 72, every: 1.45 },
  { x: 2.4, z: -28.8, seed: 74, every: 1.25 },
];
const HL_FLARES: (FlareOpts & { t0: number })[] = [
  { at: [-6, 59.5, -27.4], t0: -8, seed: 4, drift: [1.3, 0, 0.4] },
  { at: [14.2, 47.6, -9], t0: -3.5, seed: 6, drift: [1.1, 0, 0.5] },
  // a third flare hanging behind the lens (out of frame, W1: flares over the slope): it lights the attackers' near sides
  // and faces so they read as people, not silhouettes (R3)
  { at: [-36, 30, 30], t0: -6, seed: 8, drift: [1.0, 0, 0.3] },
];
const HL_BLASTS = [
  { at: HL_T0 + 0.5, x: -8, z: -38, size: 1.0 },
  { at: HL_T0 + 1.6, x: 8, z: -40, size: 1.1 },
  { at: HL_T0 + 2.5, x: 12, z: -38, size: 0.9 },
];
const HL_CAM: CamKeys = {
  from: onSlope(-25.4, 15.2, 1.2, HL_BANK),
  to: onSlope(-24.9, 14.6, 1.25, HL_BANK),
  lookFrom: [-1.4, 11.9, -3.4],
  lookTo: [-0.9, 12.3, -4.0],
  fov: 50,
  sway: 0.35,
  focus: 22,
  aperture: 0.1,
  // (QA r2) cut at 1.8 s to the strongpoint seen from 10 m down the slope: sandbag ring and the riflemen firing over it,
  // silhouetted against the flare-lit sky (new: the prototype's close camera stood in front of a defender's face)
  cuts: [{ at: 54, cam: { from: onSlope(-4.2, -24.6, 0.6), to: onSlope(-4.0, -25.0, 0.62), lookFrom: [0.2, TOP_Y + 1.5, -29.5], lookTo: [0.1, TOP_Y + 1.6, -29.5], fov: 36, sway: 0.25, focus: 8, aperture: 0.14 } }],
};
const HL_CAMS: V3[] = [HL_CAM.from, HL_CAM.to, onSlope(-4.2, -24.6, 0.6), onSlope(-4.0, -25.0, 0.62)];
const HL_SPAN: [number, number] = [HL_T0 - 0.5, HL_T0 + 96 / 30 + 0.2];
const HL_TRACER: [number, number] = [0.17, 11];
// grass right at the lens, lower right ([x, scale, z])
const HL_FG: V3[] = [[-24.3, 1.7, 14.3]];
export const ShotHimLamNight: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const t = HL_T0 + f / 30;
  const shake = (fr: number) => HL_BLASTS.reduce((k, b) => (HL_T0 + fr / 30 >= b.at ? Math.max(k, 0.06 * b.size * Math.exp(-(HL_T0 + fr / 30 - b.at) * 5)) : k), 0);
  return (
    <AbsoluteFill>
      <Stage look={lookNightC({ focus: 14, exposure: 3.5, hemi: { sky: "#4A5A78", ground: "#101318", intensity: 0.45 } })} cam={HL_CAM} dur={dur} shake={shake}>
        <SlopeFight t={t} variant="himlam" night flares={HL_FLARES} rushers={hlRushers} defenders={HL_DEF} blasts={HL_BLASTS} cams={HL_CAMS} bank={HL_BANK} span={HL_SPAN} tracer={HL_TRACER} flareGlow={0.35} flarePower={0.45} fg={HL_FG} />
      </Stage>
    </AbsoluteFill>
  );
};

// =============================================================================================
// #36 p1-banKeoMist (147.30–153.55, 188 f). T3 (two accounts: abandoned / surrendered: the picture shows only an EMPTY
// position, neither), G3 (Anne-Marie / Bản Kéo, north-west). No people. Birds leave a bamboo clump. R15: no prototype shot
// of an empty position at dawn: new set, new light.
const KN_BIRDS: V3 = [9, 0, -16];
const KN_CAM: CamKeys = {
  from: [-33, 31.5, 20],
  to: [-24, 31.5, 29],
  lookFrom: [1, 24.5, -2],
  lookTo: [3, 24.5, 1],
  fov: 36,
  ease: "linear",
  sway: 0.2,
  focus: 55,
  aperture: 0.06,
};
const KN_CAMS: V3[] = [KN_CAM.from, KN_CAM.to, [-28.5, 0, 24.5]];
export const ShotBanKeoMist: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage
        look={lookDuskC({
          // cool dawn (blue hour just before sunrise): differs from the warm cold-open trench shots #6/#10
          sky: skyTexC("#6E84A0", "#B4C0CA", "#D0D6D8", "#E4E8EC"),
          fog: "#BAC4CC",
          fogDensity: 0.0009,
          far: 30000,
          sun: { pos: [300, 40, -120], color: "#D8E2EE", intensity: 1.25, shadow: 90, target: [0, 20, 0] },
          hemi: { sky: "#C6D2DE", ground: "#4E5A58", intensity: 1.05 },
          exposure: 0.8,
          saturation: 0.7,
          cool: "#3E5C76",
          focus: 55,
          aperture: 0.06,
          inkFade: [40, 400],
        })}
        cam={KN_CAM}
        dur={dur}
      >
        <EmptyKnoll t={f / 30} cams={KN_CAMS} birdsFrom={KN_BIRDS} />
      </Stage>
    </AbsoluteFill>
  );
};

// =============================================================================================
// #37 p1-eastAssault (153.55–156.10, 77 f) and #38 p1-eastReverse (156.10–158.20, 63 f): one clock across the cut.
// T5 (30/3 from 18:00, the eastern hills), U1, U2, U5 (MAS-36 single shots), U9. Dusk light (new vs the prototype's
// late-afternoon sun).
const EA_T0 = 2.333; // #38 starts at EA_T0 + 77/30 = 4.9 s: the hero defender's rounds fall at 5.3 s and 6.5 s
// round 1: the men climb diagonally (up and to the right, 40° off the fall line) toward the parapet, so #37 can look
// straight up the slope (level crest) and still see them cross left → right, and #38 sees them 17–20 m below
const EA_DIR: [number, number] = [0.64, -0.77];
const EA_RY = Math.atan2(EA_DIR[0], EA_DIR[1]);
const eaRushers = (t: number): Rusher[] =>
  Array.from({ length: 7 }).map((_, i) => {
    const x0 = -10 + i * 1.7 + Math.sin(i * 5) * 0.5;
    const z0 = -2 + (i % 3) * 1.0 + (i % 2) * 0.6;
    const v = 1.9 + (i % 3) * 0.12;
    return { x: x0 + EA_DIR[0] * v * t, z: z0 + EA_DIR[1] * v * t, i, v, ry: EA_RY };
  });
const EA_DEF: Defender[] = [
  { x: 4.8, z: -21.7, seed: 70, every: 1.2, kit: false, pitch: 0.36 },
  { x: -1.5, z: -21.7, seed: 74, every: 1.45 },
  { x: -5.5, z: -21.7, seed: 78, every: 1.3 },
];
// distant shells on the upper slope and the crest line, far from everyone (blasts away from people)
const EA_BLASTS = [
  // (QA r2) all on the hilltop behind the brow, ≥ 15 m from every man
  // and out at the frame edges, clear of the line of men in screen space too
  { at: EA_T0 + 0.3, x: 21, z: -30, size: 0.8 },
  { at: EA_T0 + 1.3, x: -22, z: -31, size: 0.9 },
  { at: EA_T0 + 2.1, x: 18, z: -36, size: 0.75 },
];
// #37 R15: prototype assault main = behind the attackers at (11, +1.7, 19) looking up; shoulder = over a firer's shoulder;
// defender = in front of a defender's face. NEW: low (0.9 m) on the attackers' RIGHT flank, profile/3/4 front, runners
// crossing left → right up the slope, dusk.
// round 1: low (0.7 m) just behind the line, looking straight UP the slope (crest level in frame), men 4–10 m away crossing
// left → right, grass at the lens
const EA_CAM: CamKeys = {
  from: onSlope(-1.5, 2.6, 0.7),
  to: onSlope(-1.2, 1.7, 0.72),
  lookFrom: [-2.5, 19.5, -32],
  lookTo: [-2.3, 19.7, -33],
  fov: 50,
  sway: 0.35,
  focus: 7,
  aperture: 0.18,
};
// #38 R15: the prototype's defender camera stood IN FRONT of a defender looking back at his face; NEW: behind and over the
// LEFT shoulder of a rifleman at a loophole, looking DOWN the slope at the attackers (target in frame, R16)


// round 1: raised and off to his left, 5 m back: his head, shoulder, rifle and hands small in the upper-right corner, the
// attackers 17–20 m below him in the lower half of the frame; no pack (kit off)
const RV_CAM: CamKeys = {
  // behind his LEFT side, past the end of the parapet (x > 5.5) so the line of sight down the slope clears the bags
  from: [6.8, assaultH(6.8, -25.0) + 1.7, -25.0],
  to: [6.75, assaultH(6.75, -24.8) + 1.7, -24.8],
  lookFrom: [3.2, assaultH(3.2, -12) + 1.8, -12],
  lookTo: [3.2, assaultH(3.2, -12.5) + 1.8, -12.5],
  fov: 40,
  sway: 0.15,
  focus: 30,
  aperture: 0.12,
};
const EA_CAMS: V3[] = [EA_CAM.from, EA_CAM.to, RV_CAM.from, RV_CAM.to];
const EA_SPAN: [number, number] = [EA_T0 - 0.5, EA_T0 + 140 / 30 + 0.3];
const EA_FG: V3[] = [[-2.9, 1.05, 1.5]];
const EastSet: React.FC<{ t: number }> = ({ t }) => (
  <SlopeFight t={t} variant="east" rushers={eaRushers} defenders={EA_DEF} blasts={EA_BLASTS} cams={EA_CAMS} span={EA_SPAN} fg={EA_FG} />
);
const eaShake = (t: number) => EA_BLASTS.reduce((k, b) => (t >= b.at ? Math.max(k, 0.05 * b.size * Math.exp(-(t - b.at) * 5)) : k), 0);
export const ShotEastAssault: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage look={lookDuskC({ focus: 7, exposure: 1.2 })} cam={EA_CAM} dur={dur} shake={(fr) => eaShake(EA_T0 + fr / 30)}>
        <EastSet t={EA_T0 + f / 30} />
      </Stage>
    </AbsoluteFill>
  );
};
export const ShotEastReverse: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const T = EA_T0 + 77 / 30;
  return (
    <AbsoluteFill>
      <Stage look={lookDuskC({ focus: 30, exposure: 1.12, sun: { pos: [-150, 30, 60], color: "#FFB27A", intensity: 2.3, shadow: 60, target: [2, 14, -8] } })} cam={RV_CAM} dur={dur} shake={(fr) => eaShake(T + fr / 30)}>
        <EastSet t={T + f / 30} />
      </Stage>
    </AbsoluteFill>
  );
};

// =============================================================================================
// #39 p1-airstripSap (158.20–162.30, 123 f). T13 (April: trenches across the strip from the WEST), G7 (PSP strip), W2 (rain
// from mid-April), U2. No digging tools (no U row): men move along the trench, one kneels at the sap face, one has his hands
// on a plate he has lifted at the edge of the cut. R15: the prototype rain shot was a FRENCH plank-revetted trench with
// duckboards; this is a bare-earth Việt Minh sap crossing the strip, lens below the lip (bug 27) looking east along it.
// round 1: crane. Eye level of a man standing in the trench (1.55 m above the floor), rising over ~2.2 s to 1.92 m above the
// floor (just over the lip) to reveal the PSP strip with the trench cut across it; then holds (glide 66 frames)
const SAP_CAM: CamKeys = {
  from: [-17.0, SAP_FLOOR + 1.55, -0.18],
  to: [-16.3, SAP_FLOOR + 1.92, -0.12],
  lookFrom: [3, -0.35, 1.3],
  lookTo: [1.5, -0.55, 1.5],
  glide: 66,
  ease: "inout",
  fov: 50,
  sway: 0.2,
  focus: 9,
  aperture: 0.2,
};
const SAP_CAMS: V3[] = [SAP_CAM.from, SAP_CAM.to];
export const ShotAirstripSap: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Stage
        look={{
          sky: skyTexC("#5E676E", "#80878A", "#979A98", "#A8ACAC", 14),
          hdri: "battle3d/hdri/kloofendal_overcast_puresky_1k.hdr",
          envIntensity: 0.45,
          bg: "#8A9092",
          fog: "#8A9092",
          fogDensity: 0.006,
          near: 0.08,
          far: 30000,
          sun: { pos: [-30, 60, 20], color: "#C8CED2", intensity: 0.8, shadow: 30, target: [0, 0, 0] },
          hemi: { sky: "#C8CED2", ground: "#6A6458", intensity: 1.4 },
          ambient: 0.08,
          exposure: 1.5,
          focus: 9,
          aperture: 0.22,
          ink: 0.22,
          inkFade: [10, 80],
          ao: 0.5,
          vignette: 0.5,
          saturation: 0.6,
          bloom: 0.2,
          godRays: 0,
        }}
        cam={SAP_CAM}
        dur={dur}
      >
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(0.78, 0.8, 0.82) }}>
          <SapSet t={f / 30} cams={SAP_CAMS} />
        </SpriteLightContext.Provider>
      </Stage>
    </AbsoluteFill>
  );
};

// =============================================================================================
// #40 p1-a1Far (162.30–166.00, 111 f) and #41 p1-a1Column (166.00–169.80, 114 f). T9 (the mine under A1 on 6 May; hour and
// charge differ between the sides: neither is shown), G5 (A1 = Éliane 2, OSM point), real DEM (Copernicus GLO-30). Nobody in
// frame. One soft flash, no strobe (flash_check). R15: no prototype shot of A1 or of a mine.
// Round 1: A1 is a local hill (smoothed DEM ×1.4, useA1Hill) seen low against a flare-lit night haze; the far mountains
// fade into the haze. The mine: a short soft flash, then a tall dark earth column (MineColumn), no fireball.
const nightA1 = lookNightC({
  sky: skyTexC("#060A12", "#18223A", "#3A4864", "#26304A", 14),
  fogDensity: 0.0003,
  fog: "#34405A",
  exposure: 3.4,
  far: 40000,
  near: 1,
  // cool skyglow key from behind the hill (rims the crest), soft cool fill
  sun: { pos: [3000, 1500, 400], color: "#9AACCC", intensity: 0.12, shadow: 0 },
  hemi: { sky: "#5A6A88", ground: "#141820", intensity: 0.22 },
  ao: 0,
  bloom: 0.6,
  inkFade: [300, 3000],
});
// crest fires left by the blast (dying): small, warm, never flashing (round 1: kept small; the column is earth, not fire)
const CREST_FIRES: [number, number, number][] = [
  [-26, 10, 1.6],
  [18, -12, 1.3],
  [34, 20, 1.1],
  [-10, -26, 1.2],
];
const A1Scene: React.FC<{ tm: number; flares: (FlareOpts & { t: number; power: number })[]; light?: number }> = ({ tm, flares, light = 1 }) => {
  const { H, top } = useA1Hill();
  const fireK = tm > 0.3 ? Math.max(0, 1 - (tm - 0.3) / 10) * Math.min(1, (tm - 0.3) * 2) : 0;
  const fl = flares.reduce((a, f) => a + flareLevel(f, f.t), 0);
  const smoke = new THREE.Color(0.1, 0.11, 0.14).add(new THREE.Color(0.1, 0.09, 0.08).multiplyScalar(fl));
  return (
    <SpriteLightContext.Provider value={{ smoke }}>
      <A1Terrain />
      {flares.map(({ t, power, ...o }, i) => (
        <FlareC key={i} {...o} t={t} power={power} trail={22} glowK={0.4} canopy={false} />
      ))}
      <MineColumn at={[top[0] + 6, top[1] - 1, top[2] + 4]} t={tm} light={light} />
      {fireK > 0
        ? CREST_FIRES.map(([dx, dz, s], i) => <Blaze key={i} at={[top[0] + dx, H(top[0] + dx, top[2] + dz) + 0.2, top[2] + dz]} t={tm + i} size={s * (0.5 + 0.5 * fireK)} light={14 * fireK} seed={i + 3} embers={false} />)
        : null}
    </SpriteLightContext.Provider>
  );
};
// #40: ~1.3 km west, lens 0.5 m... 3 m above the valley floor, vfov 11: the hill fills ~60% of the width; one flare beyond
// the hill dies out by 2.4 s, backlighting the haze; the charge at 2.88 s (165.18 "set off").
export const ShotA1Far: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { dem, ax, az, top } = useA1Hill();
  const cam = useMemo((): CamKeys => {
    const cx = top[0] - 1300, cz = top[2] - 180;
    const gy = dem.elev(ax + cx, az + cz) - FLOOR_C;
    return { from: [cx, gy + 4, cz], to: [cx + 5, gy + 4, cz + 3], lookFrom: [top[0], top[1] + 22, top[2]], lookTo: [top[0], top[1] + 24, top[2]], fov: 8.5, ease: "linear", sway: 0.05, focus: 1300, aperture: 0.02 };
  }, [dem, ax, az, top]);
  const t = f / 30;
  const flares = [{ at: [top[0] + 240, top[1] + 95, top[2] + 70] as V3, burn: 30, fall: 2.4, seed: 3, drift: [1.4, 0, 0.6] as V3, t: 27.6 + t, power: 60000 }];
  return (
    <AbsoluteFill>
      <Stage look={nightA1} cam={cam} dur={dur}>
        <A1Scene tm={t - MINE_AT} flares={flares} />
      </Stage>
    </AbsoluteFill>
  );
};
// #41: ~450 m west-south-west, low (2 m above the lower slope), vfov 30: the crest across ~50% of the width, two flares
// (one beyond the hill rimming the crest, one to the left lighting the near face), the column rising and soil raining back.
export const ShotA1Column: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { H, top } = useA1Hill();
  const cam = useMemo((): CamKeys => {
    const cx = top[0] - 290, cz = top[2] + 70;
    return { from: [cx, H(cx, cz) + 2.0, cz], to: [cx + 5, H(cx + 5, cz - 3) + 2.0, cz - 3], lookFrom: [top[0], top[1] + 34, top[2]], lookTo: [top[0], top[1] + 32, top[2]], fov: 32, sway: 0.12, focus: 290, aperture: 0.03 };
  }, [H, top]);
  const t = f / 30;
  const flares = [
    { at: [top[0] + 200, top[1] + 120, top[2] - 140] as V3, burn: 30, fall: 2.2, seed: 5, drift: [1.2, 0, 0.5] as V3, t: 8 + t, power: 60000 },
    { at: [top[0] - 170, top[1] + 110, top[2] + 210] as V3, burn: 30, fall: 2.2, seed: 7, drift: [1.0, 0, 0.4] as V3, t: 14 + t, power: 9000 },
  ];
  return (
    <AbsoluteFill style={{ filter: "brightness(1.18)" }}>
      <Stage look={{ ...nightA1, exposure: 4.2 }} cam={cam} dur={dur}>
        <A1Scene tm={166.0 - 165.18 + t} flares={flares} light={1.3} />
      </Stage>
    </AbsoluteFill>
  );
};

// =============================================================================================
// #45 p1-bunkerMay7 (187.10–191.70, 138 f). T10 (the command post's last afternoon, 7/5), I1–I5 (one bay of the GONO
// dugout, iron desk, radio). Generic figures, no names, no flag. The hanging lamps are unsourced (I5b): their bodies are
// hidden (HideLampBodies), the light stays as an unseen source. R15: prototype hqFrench = wide from the front-right corner,
// medium over the desk, close on the radio operator's face from his front-LEFT at 1.1 m, fov 38. NEW: from his RIGHT side
// along the sandbag wall (bags as foreground), lower, longer lens (fov 28), slow track; warmer, dimmer afternoon light.
// (QA r2) replaced: the 18:00-Paris line falls after the command post was taken, and an officer on the phone read as de
// Castries. Now: no people. Dusk of 7 May at the entrance of an abandoned French Union dugout, a bare iron table inside
// (no radio: destroyed per the source), thin smoke drifting past the doorway, the daylight fading over the shot. Slow push to the door.
const DG_CAM: CamKeys = { from: [0.9, 1.45, 6.2], to: [0.35, 1.3, 3.2], lookFrom: [0, 0.95, -2.2], lookTo: [0, 0.85, -2.5], fov: 38, sway: 0.15, focus: 4.5, aperture: 0.12 };
export const ShotBunkerMay7: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const fade = 1 - 0.35 * Math.min(1, f / dur);
  return (
    <AbsoluteFill>
      <Stage
        look={lookDuskC({
          sky: skyTexC("#3E4E68", "#B08A70", "#D4A27C", "#E0B894"),
          fog: "#9C8070",
          fogDensity: 0.004,
          sun: { pos: [-40, 9, 60], color: "#FF9E64", intensity: 1.8 * fade, shadow: 12, target: [0, 1, -1] },
          hemi: { sky: "#8C90A0", ground: "#3A3028", intensity: 0.8 * fade },
          exposure: 1.25,
          focus: 4.5,
          aperture: 0.12,
          inkFade: [8, 60],
        })}
        cam={DG_CAM}
        dur={dur}
      >
        <AbandonedDugout t={f / 30} dur={dur} />
      </Stage>
    </AbsoluteFill>
  );
};
