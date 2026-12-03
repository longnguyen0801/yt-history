// AirDemo shots on the ground and inside: Hà Nội rooftops, the SAM site, the radar cabin, the city from above under bombs,
// a B-52 cockpit (generic crew from behind), and the MiG-21 shots (the fighter builder's lab staging, reused as is).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { CamKeys, Look, Stage, V3 } from "../../../components/battle3d/Stage";
import { SpriteLightContext } from "../../../components/battle3d/sprites";
import { nightSkyTex } from "../../../components/battle3d/weather";
import { flightPose, linePath } from "../../../components/battle3d/air/flight";
import { B52, B52Contrails } from "../../../components/battle3d/air/b52";
import { AAAGun, CloudDeck, Glow, Glows, LightEvent, NightSkyAir, lightLevel } from "../../../components/battle3d/air/sky";
import { GroundView, HanoiNight, ROOFTOP_EYE, fireEvents } from "../../../components/battle3d/air/hanoi";
import { AAATracerStreams, samAAAGuns, RadarScope, SamGround, SamHorizonGlow, SamLaunch, SamSite, samLayout, samTrajectory, FlakBarrage } from "../../../components/battle3d/air/sam";
import { PoseCam, CamPose, fromGroundLookingAt } from "../../../components/battle3d/air/camera";
import { LabSam } from "../lab/LabSam";
import { LabFighters } from "../lab/LabFighters";
import { ALT, DUMMY, MOON, MoonLights, SPEED, airLook, rel, smooth, useT } from "./kit";
import { FIRES } from "./shotsAir";
import { useQuality } from "../../../components/battle3d/quality";

const NIGHT_SMOKE = "#3C4558";
const lookGroundNight = (o: Partial<Look> = {}): Look => ({
  sky: nightSkyTex(),
  bg: "#0B1018",
  fog: "#0E1420",
  fogDensity: 0.00009,
  near: 0.5,
  far: 40000,
  sun: { pos: [60, 90, -20], color: "#8EA4C8", intensity: 0.32, shadow: 120, target: [0, 0, 0] },
  hemi: { sky: "#3A4C6A", ground: "#0C1018", intensity: 0.32 },
  ambient: 0.04,
  exposure: 1.25,
  focus: 150,
  aperture: 0.03,
  ink: 0.15,
  inkFade: [40, 400],
  ao: 0.25,
  vignette: 0.6,
  saturation: 0.75,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.7,
  bloomThreshold: 1.2,
  godRays: 0,
  ...o,
});
const qName = (q: { name: string }) => (q.name === "high" ? "high" : "standard") as "high" | "standard";

// =================================================================================================================
// Hà Nội rooftops (no searchlights: not sourced yet, visual-spec §"Đèn pha"). Distant flashes on the cloud base, a few
// streams of AA tracer far off.
const ROOF_AT: [number, number] = [150, -700];
const ROOF_BASE = 2400;
const AAA = (cx: number, cz: number, n: number, seed: number, el = 62): AAAGun[] =>
  Array.from({ length: n }, (_, i) => ({
    at: [cx + Math.sin(i * 2.4 + seed) * 900, 5, cz + Math.cos(i * 1.7 + seed) * 900] as V3,
    az: (i * 67 + seed * 31) % 360,
    el: el + ((i * 13) % 20),
    rate: 2 + (i % 3),
    burst: 2.5,
    pause: 1.5 + (i % 4),
    seed: i + seed,
    color: i % 4 === 0 ? "#FFB060" : "#FF8A48",
  }));

export const ShotRooftop: React.FC<{ dur: number; variant?: "siren" | "rumble" | "street" }> = ({ dur, variant = "siren" }) => {
  const t = useT(variant === "siren" ? 0 : 30);
  const eye: V3 = [ROOF_AT[0] + 3, ROOFTOP_EYE, ROOF_AT[1] + 1];
  const flashes: LightEvent[] =
    variant === "siren"
      ? [{ pos: [3500, 200, -6200], t: 2.2, intensity: 0.2, color: "#FFDDB0", dur: 1.5, radius: 2400 }]
      : [
          // the stick lands beyond the rooftops: a ripple of flashes under the cloud base, low on the horizon
          ...[0, 0.42, 0.8, 1.25, 1.7, 2.2].map((d, i) => ({ pos: [-2600 + i * 420, 120, -5200 - i * 150] as V3, t: 31.0 + d, intensity: 0.25, color: "#FFD2A0", dur: 1.6, radius: 2200 })),
          { pos: [-1200, 120, -6000] as V3, t: 34.2, intensity: 0.3, color: "#FFC890", dur: 2.4, radius: 2600 },
        ];
  const ev = [...flashes, ...fireEvents(FIRES, 0.03)];
  const guns = AAA(ROOF_AT[0], -2600, variant === "siren" ? 3 : 5, 3, 58);
  const cam =
    variant === "street"
      ? (tt: number): CamPose => fromGroundLookingAt([ROOF_AT[0] - 28 + 1.2, 1.7, ROOF_AT[1] + 70 - 1.2 * tt], null, tt, { look: [ROOF_AT[0] - 28, 5 + 0.4 * tt, ROOF_AT[1] - 160], fov: 50 })
      : variant === "siren"
      ? (tt: number): CamPose => fromGroundLookingAt(eye, null, tt, { look: [700 + tt * 14, 1500 + tt * 22, -3600], fov: 58 })
      : (tt: number): CamPose => fromGroundLookingAt([eye[0] + 2, eye[1] + 3.5, eye[2] - 2], null, tt, { look: [-1800 + (tt - 30) * 30, 500 + (tt - 30) * 8, -5200], fov: 54 });
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={{ ...airLook({ near: 0.5, far: 120000, exposure: 1.3 }), fog: "#0A0D14", fogDensity: 0.00035 }} cam={DUMMY} dur={dur} shake={variant === "rumble" ? (f) => { const a = f / 30 - 1.4; return a > 0 ? 0.04 * Math.exp(-a * 0.8) : 0; } : undefined}>
        <PoseCam pose={cam} t0={variant === "siren" ? 0 : 30} shake={0.35} />
        <NightSkyAir moon={MOON} stars={0.5} cityGlow={variant === "rumble" ? 0.3 : 0.15} />
        <CloudDeck base={ROOF_BASE} thick={1500} coverage={0.72} t={t} lights={ev} moon={MOON} underK={0.0006} seed={3} />
        <HanoiNight t={t} moon={MOON} lights={0.15} fires={FIRES} events={flashes} />
        <GroundView at={ROOF_AT} events={ev} t={t} windows={0.04} />
        <AAATracerStreams guns={[...guns, ...samAAAGuns({ area: [-2500, 2500, -4200, -1800], n: variant === "siren" ? 10 : 22, aimAz: 10, aimEl: 58, seed: variant === "siren" ? 2 : 5 })]} t={t} brightness={5} />
      </Stage>
    </AbsoluteFill>
  );
};

// =================================================================================================================
// The SAM site: launcher slewing and raising its rail (crew already under cover)
const LAYOUT = samLayout({ az: 0.05, elev: 0.55 });
/** R3 (QA 2/12, median luma ≥ 60): brighter moonlit look for the top, long-lens and rail views. The moon is put on the
 *  camera's side so the launcher is lit, not a silhouette. v0/v2 unchanged; v5/v6 passed QA and stay as they were. */
const SLEW_LIFT: Record<number, Partial<Look>> = {
  1: { exposure: 2.4, sun: { pos: [-40, 90, 30], color: "#9CB0D2", intensity: 0.9, shadow: 120, target: [0, 0, 0] }, hemi: { sky: "#5A6E92", ground: "#2A3040", intensity: 0.7 }, vignette: 0.45 },
  3: { exposure: 2.2, sun: { pos: [90, 60, 30], color: "#9CB0D2", intensity: 0.8, shadow: 160, target: [0, 0, 0] }, hemi: { sky: "#5A6E92", ground: "#262C3A", intensity: 0.6 }, fogDensity: 0.00005 },
  4: { exposure: 2.5, sun: { pos: [-70, 60, 60], color: "#9CB0D2", intensity: 0.9, shadow: 120, target: [0, 0, 0] }, hemi: { sky: "#5A6E92", ground: "#262C3A", intensity: 0.6 }, vignette: 0.45 },
};
/** Launcher camera variants (R15): 0 medium from behind the berm, 1 top-down drone, 2 low through the revetment opening
 *  looking up, 3 side long lens from the paddies, 4 rail close-up (missile nose and rail head). */
export const ShotSamSlew: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT(0);
  const k = v === 6 ? 1 : smooth(0.3, 3.4, t); // v6: the rail is already up (the lift is line 19's moment)
  const L0 = LAYOUT.launchers[0];
  const lay = { ...LAYOUT, launchers: LAYOUT.launchers.map((l, i) => (i === 0 ? { ...l, az: l.az - 0.9 * (1 - k), elev: 0.12 + (l.elev - 0.12) * k } : l)) };
  const P = L0.pos, R = LAYOUT.radar;
  const cams: CamKeys[] = [
    { from: [P[0] - 24, 5.2, P[2] - 13], to: [P[0] - 22, 4.6, P[2] - 9], lookFrom: [P[0], 2.4, P[2] + 3], lookTo: [P[0], 3.6, P[2] + 5], fov: 40, ease: "inout", sway: 0.3, focus: 24, aperture: 0.04 },
    { from: [P[0] + 2, 46, P[2] - 6], to: [P[0] + 1, 42, P[2] - 3], lookFrom: [P[0], 0, P[2] + 1], lookTo: [P[0], 0, P[2] + 2], fov: 38, ease: "inout", sway: 0.2, focus: 44, aperture: 0.02 },
    { from: [P[0] + 2.6, 0.8, P[2] - 3.2], to: [P[0] + 2.4, 0.8, P[2] - 3.0], lookFrom: [P[0], 4.5, P[2] + 4], lookTo: [P[0], 5.2, P[2] + 5], fov: 60, ease: "inout", sway: 0.25, focus: 9, aperture: 0.05 },
    // 3 (QA 2/12: launcher ~10% wide, dark dike slab in the foreground): tighter lens so the launcher fills ~40% of the
    // width, framed a little higher so the near dikes fall below the frame
    { from: [P[0] + 140, 2.4, P[2] + 30], to: [P[0] + 140, 2.4, P[2] + 26], lookFrom: [P[0], 3.6, P[2] + 2], lookTo: [P[0], 4.0, P[2] + 3], fov: 6, ease: "inout", sway: 0.4, focus: 140, aperture: 0.006 },
    // 4 (QA 2/12: a huge black rail silhouette): further back and higher, the whole rail + missile nose side-on, moon behind the lens
    { from: [P[0] - 9.5, 4.6, P[2] + 9.5], to: [P[0] - 9.0, 4.9, P[2] + 9.8], lookFrom: [P[0], 3.4, P[2] + 2.5], lookTo: [P[0], 4.2, P[2] + 3.2], fov: 40, ease: "inout", sway: 0.15, focus: 11, aperture: 0.04 },
    // 5: the Fan Song guidance radar, low beside the trailer looking up at the scanners against the sky (line 16 "the radar sweeps")
    { from: [R[0] - 13, 3.0, R[2] - 10], to: [R[0] - 11.5, 2.8, R[2] - 11], lookFrom: [R[0], 4.4, R[2]], lookTo: [R[0], 4.8, R[2] + 0.4], fov: 40, ease: "inout", sway: 0.2, focus: 16, aperture: 0.03 },
    // 6: launcher from in front and below, the missile nose pointing past the lens into the sky (line 16 "radio commands")
    { from: [P[0] + 8, 4.2, P[2] + 15], to: [P[0] + 7.2, 4.3, P[2] + 13.6], lookFrom: [P[0], 4.0, P[2] + 1], lookTo: [P[0], 4.6, P[2] + 1.5], fov: 40, ease: "inout", sway: 0.2, focus: 15, aperture: 0.03 },
  ];
  // 9:16 Short (b02/shorts): v0 is the cold-open frame; closer and lower so the launcher fills the narrow frame
  const { width: vw, height: vh } = useVideoConfig();
  const cam: CamKeys =
    vh > vw && v === 0
      ? { from: [P[0] - 14, 7.5, P[2] - 9], to: [P[0] - 12.5, 6.8, P[2] - 7], lookFrom: [P[0], 2.2, P[2] + 3], lookTo: [P[0], 3.2, P[2] + 5], fov: 40, ease: "inout", sway: 0.3, focus: 16, aperture: 0.04 }
      : cams[v % cams.length];
  // v5 sweeps the radar head (it searches, then holds on the cell); the other views keep the slow scan
  const scan = v === 5 ? -0.6 + 0.9 * smooth(0.2, 2.6, t) : 0.05 + t * 0.03;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={lookGroundNight({ focus: cam.focus ?? 24, exposure: 1.6, ...(SLEW_LIFT[v] ?? {}) })} cam={cam} dur={dur}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} />
          <SamSite layout={lay} scan={scan} />
          <SamHorizonGlow center={[0, 0, 0]} az={-0.9} strength={0.5} />
        </SpriteLightContext.Provider>
      </Stage>
    </AbsoluteFill>
  );
};


// trail-up restaged from LabSam (same launches), camera moved off the revetment berm (QA: black wedge at the right edge)
const TU_BOMBER = (s: number) => new THREE.Vector3(1400, 10200, 11500 - 230 * s);
const TU_LAUNCHES = [[0, -9, 1], [5, -5.5, 2], [1, -2.0, 3], [2, 4.5, 4]].map(([i, tL, seed]) => {
  const l = LAYOUT.launchers[i];
  return { tL, seed, tr: samTrajectory({ pos: l.pos, az: l.az, elev: l.elev, target: (tm) => TU_BOMBER(tm + tL), miss: [30, -20, 0], seed }) };
});
export const ShotTrailUp: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const L3 = LAYOUT.launchers[3].pos;
  const c: V3 = [L3[0] + 3.0, 1.6, L3[2] + 1.5];
  const cam: CamKeys = { from: c, to: [c[0] - 0.3, c[1] + 0.15, c[2]], lookFrom: [L3[0] - 420, 420, L3[2] + 1500], lookTo: [L3[0] - 320, 760, L3[2] + 1500], fov: 60, ease: "inout", sway: 0.4, focus: 600, aperture: 0.06 };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={lookGroundNight({ fogDensity: 0.00007, sky: undefined, bg: "#03050A", near: 0.2 })} cam={cam} dur={dur}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <NightSkyAir stars={0.5} cityGlow={0.25} />
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0, 5, 1, 2]} scan={0.05} />
          {TU_LAUNCHES.map((L, i) => (
            <SamLaunch key={i} traj={L.tr} t={t - L.tL} smokeLight={NIGHT_SMOKE} ceiling={3000} seed={L.seed} />
          ))}
          <CloudDeck base={3000} thick={900} coverage={0.6} t={t} underK={0.004} />
          <SamHorizonGlow center={[0, 0, 0]} az={-0.25} dist={9000} width={12000} height={1800} strength={0.85} />
          <FlakBarrage t={t} box={[-2500, 2500, 1200, 2300, 2500, 6000]} rate={2.5} caliber={57} seed={4} />
        </SpriteLightContext.Provider>
      </Stage>
    </AbsoluteFill>
  );
};

// the builder's own launch / trail-up / radar-room staging (LabSam), quality from the demo
export const ShotSamLab: React.FC<{ dur: number; shot: "launch" | "trail-up" | "radar-room" }> = ({ shot }) => {
  const q = useQuality();
  return <LabSam shot={shot} quality={qName(q)} />;
};
export const ShotFighterLab: React.FC<{ dur: number; shot: "mig-takeoff" | "afterburner" | "mig-sees-cell" }> = ({ shot }) => {
  const q = useQuality();
  return <LabFighters shot={shot} quality={qName(q)} />;
};

// the scope close-up: barrage jamming, then three returns come through
/** Scope camera variants (R15: every return of the scope is a new angle/lens): 0 front dolly-in, 1 extreme close-up on the
 *  returns (macro), 2 oblique from the left past the knobs, 3 low under the bezel looking up, 4 high, tilted down, slow drift. */
const SCOPE_CAMS: CamKeys[] = [
  { from: [0.05, 0.06, 0.62], to: [0.02, 0.03, 0.48], lookFrom: [0, 0, 0], lookTo: [-0.03, 0.05, 0], fov: 38, ease: "inout", sway: 0.15, focus: 0.55, aperture: 0.25 },
  // 1 macro: framed ON the three returns (scope face coords ≈ SCOPE_DOTS × r), not on the rim (QA 2/12: rim + noise only)
  { from: [-0.004, 0.038, 0.2], to: [-0.01, 0.042, 0.15], lookFrom: [-0.008, 0.046, 0], lookTo: [-0.012, 0.048, 0], fov: 30, ease: "inout", sway: 0.05, focus: 0.175, aperture: 0.2 },
  { from: [-0.5, 0.02, 0.32], to: [-0.44, 0.04, 0.3], lookFrom: [0.02, 0.02, 0], lookTo: [0, 0.03, 0], fov: 34, ease: "inout", sway: 0.12, focus: 0.55, aperture: 0.3 },
  { from: [0.12, -0.32, 0.36], to: [0.1, -0.3, 0.33], lookFrom: [0, 0.04, 0], lookTo: [0, 0.05, 0], fov: 40, ease: "inout", sway: 0.12, focus: 0.48, aperture: 0.3 },
  { from: [0.18, 0.42, 0.3], to: [0.1, 0.4, 0.3], lookFrom: [0, 0, 0], lookTo: [-0.04, 0.02, 0], fov: 36, ease: "inout", sway: 0.1, focus: 0.5, aperture: 0.3 },
];
export const ShotScope: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const t = useT(0);
  const jam = 1.15 - 0.75 * smooth(0.8, 2.6, t);
  const on = t > 1.7;
  // line 11 "three tiny points of light": three small separate returns, ~0.16 apart on the face (never merging into one blob)
  const dots: [number, number][] = on
    ? [[-0.24 + t * 0.01, 0.31 - t * 0.012], [-0.07 + t * 0.01, 0.2 - t * 0.012], [0.09 + t * 0.01, 0.33 - t * 0.012]]
    : [[5, 5], [5, 5], [5, 5]];
  const cam = SCOPE_CAMS[v % SCOPE_CAMS.length];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage
        look={{ bg: "#000", near: 0.02, far: 20, sun: { pos: [0, 10, 0], color: "#000000", intensity: 0, shadow: 2 }, hemi: { sky: "#1C2420", ground: "#0A0B0A", intensity: 0.1 }, ambient: 0.02, exposure: 1.4, ink: 0.1, inkFade: [1, 4], ao: 0, vignette: 0.75, saturation: 0.85, bloom: 0.6, bloomThreshold: 1.0, godRays: 0, focus: 0.55, aperture: 0.25 }}
        cam={cam}
        dur={dur}
      >
        <mesh position={[0, 0, -0.03]}>
          <boxGeometry args={[0.9, 0.7, 0.04]} />
          <meshStandardMaterial color="#1E221F" roughness={0.75} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0, -0.005]}>
          <ringGeometry args={[0.19, 0.225, 48]} />
          <meshStandardMaterial color="#1A1C1A" roughness={0.6} metalness={0.4} />
        </mesh>
        {[-0.3, 0.3].map((x) => (
          <mesh key={x} position={[x, -0.2, 0.0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.03, 16]} />
            <meshStandardMaterial color="#141514" roughness={0.6} />
          </mesh>
        ))}
        <RadarScope r={0.19} t={t} dots={dots} jam={jam} />
        <pointLight position={[0.05, 0.05, 0.25]} intensity={0.4} distance={1.5} decay={2} color="#6CFF96" />
      </Stage>
    </AbsoluteFill>
  );
};

// the trail climbing out of the cloud deck, seen from above (a missile from the site below, toward the cell)
const PUNCH = (() => {
  const l = LAYOUT.launchers[2];
  const target = linePath([1400, ALT, 9000], [0, 0, -1], SPEED);
  const tr = samTrajectory({ pos: l.pos, az: l.az, elev: l.elev, target: (tm) => target(tm), miss: [200, 150, 600], fuze: false, seed: 7 });
  // time the missile passes the deck top
  let tTop = 0;
  for (let s = 0; s < 30; s += 0.05) if (tr.pos(s).y > 3900) { tTop = s; break; }
  return { tr, tTop };
})();
export const ShotDeckPunch: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(PUNCH.tTop - 1.6);
  const pTop = PUNCH.tr.pos(PUNCH.tTop);
  const d = PUNCH.tr.dir(PUNCH.tTop);
  const side = new THREE.Vector3(-d.z, 0, d.x).normalize();
  const cam = (tt: number): CamPose => {
    const pos = pTop.clone().addScaledVector(side, 650).add(new THREE.Vector3(0, 380 + 25 * (tt - PUNCH.tTop), 0)).addScaledVector(d.clone().setY(0).normalize(), -250);
    return { pos, look: pTop.clone().add(new THREE.Vector3(0, 260 + 70 * Math.max(0, tt - PUNCH.tTop), 0)), fov: 52 };
  };
  const lights: LightEvent[] = [];
  for (let k = 0; k < 16; k++) {
    const s = PUNCH.tTop - 2 + k * 0.15;
    const p = PUNCH.tr.pos(s);
    lights.push({ pos: [p.x, Math.min(p.y, 3850), p.z], t: s, intensity: 0.8, color: "#FFDDB0", dur: 0.35, radius: 450 });
  }
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={airLook({ exposure: 1.3, near: 2 })} cam={DUMMY} dur={dur}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color("#566078") }}>
          <PoseCam pose={cam} t0={PUNCH.tTop - 1.6} shake={0.2} />
          <NightSkyAir moon={MOON} stars={0.7} />
          <HanoiNight t={t} moon={MOON} lights={0.2} fires={FIRES} />
          <CloudDeck base={3000} thick={900} coverage={0.82} t={t} lights={lights} moon={MOON} seed={5} />
          <SamLaunch traj={PUNCH.tr} t={t} smokeLight="#566078" seed={7} light={0.6} />
        </SpriteLightContext.Provider>
      </Stage>
    </AbsoluteFill>
  );
};

// =================================================================================================================
// The city from above, right after the release: the stick's flashes walk under the broken cloud
export const ShotCityFlashes: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const flashes: LightEvent[] = useMemo(
    () => [
      ...Array.from({ length: 9 }, (_, i) => ({ pos: [-2200 + i * 380, 100, -1500 + i * 210] as V3, t: 0.8 + i * 0.34, intensity: 0.5, color: "#FFDCB0", dur: 1.4, radius: 1300 })),
      { pos: [-800, 100, -900] as V3, t: 3.2, intensity: 0.32, color: "#FF9A50", dur: 3, radius: 1800 },
    ],
    [],
  );
  const glows: Glow[] = flashes.map((e) => ({ p: e.pos, size: 90, color: new THREE.Color(e.color ?? "#FFD8A0"), intensity: 3 * lightLevel(e, t), minPx: 3, core: 0.6 }));
  const cam = (tt: number): CamPose => ({ pos: new THREE.Vector3(-3600 + 60 * tt, 7400 - 20 * tt, 5200 - 90 * tt), look: new THREE.Vector3(-700, 0, -900), fov: 44 });
  const ev = [...flashes, ...fireEvents(FIRES, 0.12)];
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={airLook({ exposure: 1.25 })} cam={DUMMY} dur={dur}>
        <PoseCam pose={cam} />
        <NightSkyAir moon={MOON} stars={0.8} />
        <HanoiNight t={t} moon={MOON} lights={0.3} lightK={1.2} fires={FIRES} events={flashes} />
        <CloudDeck base={2000} thick={1400} coverage={0.5} t={t} lights={ev} moon={MOON} seed={2} />
        <Glows items={glows} max={12} />
      </Stage>
    </AbsoluteFill>
  );
};

// =================================================================================================================
// B-52 cockpit, over the shoulders of the two pilots (generic figures from behind; no faces): the instrument glow,
// the windscreen frame, the lead's contrails ahead over the moonlit cloud sea.
const CP = linePath([0, ALT, 0], [0, 0, 1], SPEED);
const CP_LEAD = linePath([70, ALT + 60, 1300], [0, 0, 1], SPEED);
const Cockpit: React.FC<{ t: number }> = ({ t }) => {
  const p = flightPose(CP, t);
  const mats = useMemo(
    () => ({
      shell: new THREE.MeshStandardMaterial({ color: "#1A1C1E", roughness: 0.9 }),
      panel: new THREE.MeshStandardMaterial({ color: "#202326", roughness: 0.8 }),
      frame: new THREE.MeshStandardMaterial({ color: "#121314", roughness: 0.7 }),
      suit: new THREE.MeshStandardMaterial({ color: "#3A3D34", roughness: 0.95 }),
      helmet: new THREE.MeshStandardMaterial({ color: "#4A4C48", roughness: 0.55 }),
      seat: new THREE.MeshStandardMaterial({ color: "#26282A", roughness: 0.85 }),
      gauge: new THREE.MeshBasicMaterial({ color: new THREE.Color("#FFB868").multiplyScalar(1.1), toneMapped: false }),
      gaugeDim: new THREE.MeshBasicMaterial({ color: new THREE.Color("#E0A060").multiplyScalar(0.45), toneMapped: false }),
    }),
    [],
  );
  const gauges = useMemo(() => {
    const out: { x: number; y: number; r: number; dim: boolean }[] = [];
    let s = 7;
    const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let row = 0; row < 3; row++)
      for (let c = 0; c < 14; c++) {
        if (rnd() < 0.2) continue;
        out.push({ x: -1.05 + c * 0.16 + (rnd() - 0.5) * 0.02, y: 0.12 + row * 0.13, r: 0.035 + rnd() * 0.02, dim: rnd() < 0.45 });
      }
    return out;
  }, []);
  // local frame: x left, y up, z forward; panel at z=1.2, seats at z=0, camera behind at z=-1.3
  return (
    <group position={p.pos} quaternion={p.quat}>
      {/* glareshield + panel */}
      <mesh material={mats.panel} position={[0, 0.6, 1.25]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[2.5, 0.55, 0.08]} />
      </mesh>
      <mesh material={mats.shell} position={[0, 0.9, 1.1]}>
        <boxGeometry args={[2.5, 0.06, 0.4]} />
      </mesh>
      {gauges.map((g, i) => (
        <mesh key={i} material={g.dim ? mats.gaugeDim : mats.gauge} position={[g.x, g.y + 0.35, 1.205 - g.y * 0.25]} rotation={[-0.25, 0, 0]}>
          <circleGeometry args={[g.r, 18]} />
        </mesh>
      ))}
      {/* windscreen frame posts and roof */}
      {[-1.15, -0.4, 0.4, 1.15].map((x) => (
        <mesh key={x} material={mats.frame} position={[x, 0.95, 1.25]} rotation={[0.35, 0, x * 0.25]}>
          <boxGeometry args={[0.07, 0.85, 0.07]} />
        </mesh>
      ))}
      <mesh material={mats.shell} position={[0, 1.42, 0.6]} rotation={[0.08, 0, 0]}>
        <boxGeometry args={[2.8, 0.08, 1.6]} />
      </mesh>
      <mesh material={mats.shell} position={[1.35, 0.6, 0.2]}>
        <boxGeometry args={[0.1, 1.8, 2.6]} />
      </mesh>
      <mesh material={mats.shell} position={[-1.35, 0.6, 0.2]}>
        <boxGeometry args={[0.1, 1.8, 2.6]} />
      </mesh>
      {/* two pilots from behind: seat backs, shoulders, helmets */}
      {[0.55, -0.55].map((x, i) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh material={mats.seat} position={[0, 0.25, -0.25]}>
            <boxGeometry args={[0.6, 0.9, 0.12]} />
          </mesh>
          <mesh material={mats.suit} position={[0, 0.52, -0.08]} scale={[1, 0.62, 0.62]}>
            <sphereGeometry args={[0.3, 18, 12]} />
          </mesh>
          <mesh material={mats.helmet} position={[0.0 + (i ? 0.02 : -0.02), 0.86 + 0.01 * Math.sin(t * 0.7 + i), -0.04]} rotation={[0, (i ? -0.12 : 0.1) + 0.05 * Math.sin(t * 0.4 + i * 2), 0]} scale={[0.85, 1.0, 0.95]}>
            <sphereGeometry args={[0.12, 24, 16]} />
          </mesh>
          {/* visor housing on top of the helmet, oxygen hose down to the chest */}
          <mesh material={mats.frame} position={[0, 0.97, 0.02]} scale={[0.85, 0.35, 0.9]}>
            <sphereGeometry args={[0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh material={mats.frame} position={[i ? 0.08 : -0.08, 0.68, 0.06]} rotation={[0.3, 0, i ? -0.4 : 0.4]}>
            <cylinderGeometry args={[0.018, 0.018, 0.32, 8]} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 0.55, 0.95]} intensity={2.2} distance={3} decay={2} color="#FFB060" />
    </group>
  );
};
export const ShotCockpit: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useT(0);
  const cam = (tt: number): CamPose => {
    const k = tt / (dur / 30);
    const p = flightPose(CP, tt);
    const pos = new THREE.Vector3(0.05 - 0.1 * k, 1.42, -1.05 + 0.12 * k).applyQuaternion(p.quat).add(p.pos);
    const look = new THREE.Vector3(-0.05, 0.55, 3).applyQuaternion(p.quat).add(p.pos);
    return { pos, look, fov: 58, roll: 0.01 * Math.sin(tt * 0.9) };
  };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={airLook({ near: 0.1, exposure: 1.4, bloom: 0.4, focus: 3, aperture: 0.05 })} cam={DUMMY} dur={dur}>
        <PoseCam pose={cam} shake={0.12} />
        <NightSkyAir moon={MOON} stars={0.6} />
        <CloudDeck base={6000} thick={1600} coverage={0.74} t={t} moon={MOON} seed={8} />
        <HanoiNight t={t} moon={MOON} lights={0.2} fires={FIRES} />
        <MoonLights at={CP_LEAD(t)} keyI={1.0} rim={0.4} />
        <B52 path={CP_LEAD} t={t} engineGlow={0.25} />
        <B52Contrails path={CP_LEAD} t={t} opacity={0.4} />
        <Cockpit t={t} />
      </Stage>
    </AbsoluteFill>
  );
};

export { FlakBarrage, rel, ALT, smooth };
