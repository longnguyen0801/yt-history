// Lab scene for the b02 SA-2 assets (owner: SAM builder). Props: shot (string), quality.
// Shots: site (dusk drone overview), launch (night, one launch from ~150 m), salvo (night, 3 launches, wide),
// trail-up (low camera in a revetment looking up as trails climb into cloud, city glow on the horizon),
// burst (high altitude: one missile misses and flies on, a second bursts beside a placeholder bomber).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, CamKeys, Look, V3 } from "../../../components/battle3d/Stage";
import { QUALITY } from "../../../components/battle3d/quality";
import { SpriteLightContext } from "../../../components/battle3d/sprites";
import { skyTex } from "../../../components/battle3d/tex";
import { nightSkyTex } from "../../../components/battle3d/weather";
import {
  SamSite,
  SamGround,
  SamLaunch,
  samLayout,
  samTrajectory,
  SamTraj,
  SamShotOpts,
  SamHorizonGlow,
  FlakBarrage,
  SAM_SPEC,
  RadarCabin,
  AAATracerStreams,
  samAAAGuns,
} from "../../../components/battle3d/air/sam";
import { CloudDeck, NightSkyAir } from "../../../components/battle3d/air/sky";

const FPS = 30;
const FLAK_GUNS = samAAAGuns({ area: [-1500, 1500, -700, 1200], y: 0, n: 30, aimAz: 10, aimEl: 60, seed: 3 });

const lookNight = (o: Partial<Look> = {}): Look => ({
  sky: nightSkyTex(),
  bg: "#0B1018",
  fog: "#0E1420",
  fogDensity: 0.00009,
  near: 0.5,
  far: 40000,
  sun: { pos: [-60, 90, 40], color: "#8EA4C8", intensity: 0.32, shadow: 120, target: [0, 0, 0] },
  hemi: { sky: "#3A4C6A", ground: "#0C1018", intensity: 0.32 },
  ambient: 0.04,
  exposure: 1.25,
  focus: 150,
  aperture: 0.05,
  ink: 0.15,
  inkFade: [40, 400],
  ao: 0.25,
  vignette: 0.6,
  saturation: 0.75,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.75,
  bloomThreshold: 1.2,
  godRays: 0,
  ...o,
});
const NIGHT_SMOKE = "#3C4558";

const lookDusk = (o: Partial<Look> = {}): Look => ({
  sky: skyTex("#3F5068", "#A89482", "#D9B28C"),
  bg: "#A89482",
  fog: "#9A8C80",
  fogDensity: 0.00045,
  near: 0.5,
  far: 12000,
  sun: { pos: [-200, 70, 120], color: "#F0C090", intensity: 2.0, shadow: 160, target: [0, 0, 0] },
  hemi: { sky: "#C8C2B4", ground: "#4E5A48", intensity: 0.95 },
  ambient: 0.06,
  exposure: 1.0,
  focus: 220,
  aperture: 0.04,
  ink: 0.3,
  inkFade: [60, 600],
  ao: 0,
  vignette: 0.5,
  saturation: 0.8,
  bloom: 0.2,
  godRays: 0,
  ...o,
});

// One battalion site at the origin, launchers aimed north (+Z) where the bombers come from.
const LAYOUT = samLayout({ az: 0.05, elev: 0.55 });
// Bombers at ~10 km (spec 1.5: 30,000–38,000 ft); shot time s, flying south toward the site at ~230 m/s.
// (close enough that the flight time stays inside the ~20 s sustainer burn: after burnout the missile coasts dark)
const bomber = (s: number) => new THREE.Vector3(1400, 10200, 11500 - 230 * s);

/** Launch time (shot seconds) so that the missile bursts (or passes closest) at shot time `want`. */
const solveLaunch = (o: Omit<SamShotOpts, "target">, want: number, path: (s: number) => THREE.Vector3) => {
  let tL = want - 25;
  for (let k = 0; k < 6; k++) {
    const tr = samTrajectory({ ...o, fuze: true, target: (tm) => path(tm + tL) });
    tL = want - tr.tEnd;
  }
  return tL;
};

type Launch = { tr: SamTraj; tL: number; seed: number };
const mkLaunch = (i: number, tL: number, seed: number, extra: Partial<SamShotOpts> = {}): Launch => {
  const l = LAYOUT.launchers[i];
  return { tL, seed, tr: samTrajectory({ pos: l.pos, az: l.az, elev: l.elev, target: (tm) => bomber(tm + tL), miss: [30, -20, 0], seed, ...extra }) };
};

const Launches: React.FC<{ list: Launch[]; s: number; ceiling?: number; light?: number }> = ({ list, s, ceiling, light }) => (
  <>
    {list.map((L, i) => (
      <SamLaunch key={i} traj={L.tr} t={s - L.tL} smokeLight={NIGHT_SMOKE} ceiling={ceiling} light={light} seed={L.seed} />
    ))}
  </>
);

const Bomber: React.FC<{ s: number }> = ({ s }) => {
  // placeholder only (the B-52 builder supplies the real model): 48 m long, 56 m span, dark
  const p = bomber(s);
  return (
    <group position={p} rotation={[0, Math.PI, 0]}>
      <mesh castShadow>
        <boxGeometry args={[3.2, 3.4, 48]} />
        <meshStandardMaterial color="#2A2C2E" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 1.2, 2]} rotation={[0, 0, 0]}>
        <boxGeometry args={[56, 0.5, 7]} />
        <meshStandardMaterial color="#2A2C2E" roughness={0.4} metalness={0.3} />
      </mesh>
      <mesh position={[0, 7, -21]}>
        <boxGeometry args={[0.5, 11, 6]} />
        <meshStandardMaterial color="#2A2C2E" roughness={0.4} metalness={0.3} />
      </mesh>
    </group>
  );
};

const Shot: React.FC<{ shot: string; quality: "high" | "standard" }> = ({ shot, quality }) => {
  const frame = useCurrentFrame();
  const { durationInFrames: dur } = useVideoConfig();
  const s = frame / FPS;
  const q = QUALITY[quality];
  const L0 = LAYOUT.launchers[0].pos;

  const data = useMemo(() => {
    if (shot === "launch") return { launches: [mkLaunch(0, 1.5, 1)] };
    if (shot === "salvo") return { launches: [mkLaunch(0, 1.0, 1), mkLaunch(5, 4.0, 2), mkLaunch(1, 7.0, 3)] };
    if (shot === "trail-up") return { launches: [mkLaunch(0, -9, 1), mkLaunch(5, -5.5, 2), mkLaunch(1, -2.0, 3), mkLaunch(2, 4.5, 4)] };
    if (shot === "burst") {
      const l0 = LAYOUT.launchers[0], l1 = LAYOUT.launchers[1];
      const base0 = { pos: l0.pos, az: l0.az, elev: l0.elev, miss: [32, -22, -10] as V3, seed: 1 };
      const base1 = { pos: l1.pos, az: l1.az, elev: l1.elev, miss: [-150, 70, -60] as V3, seed: 2, wobble: 0.08 };
      const tHit = solveLaunch(base0, 6.6, bomber);
      const tMiss = solveLaunch(base1, 3.2, bomber);
      return {
        launches: [
          { tL: tMiss, seed: 2, tr: samTrajectory({ ...base1, fuze: false, target: (tm) => bomber(tm + tMiss) }) },
          { tL: tHit, seed: 1, tr: samTrajectory({ ...base0, target: (tm) => bomber(tm + tHit) }) },
        ],
      };
    }
    return { launches: [] as Launch[] };
  }, [shot]);

  if (shot === "launch") {
    // outside the ring, east of launcher 0, so no other revetment hides it
    // out in the paddies (dikes and standing water in the foreground), outside the ring, east of launcher 0
    const cam0: V3 = [L0[0] + 185, 2.2, L0[2] + 30];
    const look0: V3 = [L0[0], 1.5, L0[2] + 8];
    const cam: CamKeys = {
      from: cam0,
      to: cam0,
      lookFrom: look0,
      fov: 24,
      cuts: [{ at: 74, cam: { from: cam0, to: cam0, lookFrom: look0, lookTo: [L0[0] - 20, 170, L0[2] + 520], fov: 24, fovTo: 60, glide: 110, ease: "inout", sway: 0.6 } }],
      sway: 0.5,
    };
    const shake = (f: number) => {
      const t = f / FPS - 1.5;
      return t > 0 ? 0.25 * Math.exp(-t * 1.5) * Math.min(1, t * 8) : 0;
    };
    return (
      <Stage look={lookNight({ focus: 185, aperture: 0.015 })} cam={cam} dur={dur} quality={q} shake={shake}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0]} scan={0.05} />
          <Launches list={data.launches} s={s} />
          <SamHorizonGlow center={[0, 0, 0]} az={-0.9} strength={0.5} />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "salvo") {
    const cam: CamKeys = { from: [-175, 22, -150], to: [-165, 24, -135], lookFrom: [25, 70, 110], lookTo: [25, 140, 160], fov: 58, sway: 0.4 };
    return (
      <Stage look={lookNight({ focus: 400 })} cam={cam} dur={dur} quality={q}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0, 5, 1]} scan={0.05} />
          <Launches list={data.launches} s={s} />
          <SamHorizonGlow center={[0, 0, 0]} az={-0.6} strength={0.6} />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "trail-up") {
    // camera low inside launcher 3's revetment (south side), looking north over the berm
    const L3 = LAYOUT.launchers[3].pos;
    const c: V3 = [L3[0] + 5.5, 1.3, L3[2] + 3.5];
    const cam: CamKeys = { from: c, to: [c[0] + 0.3, c[1] + 0.15, c[2]], lookFrom: [L3[0] - 300, 420, L3[2] + 1500], lookTo: [L3[0] - 200, 760, L3[2] + 1500], fov: 64, ease: "inout", sway: 0.4, focus: 600, aperture: 0.06 };
    return (
      <Stage look={lookNight({ fogDensity: 0.00007, sky: undefined, bg: "#03050A" })} cam={cam} dur={dur} quality={q}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <NightSkyAir stars={0.5} cityGlow={0.25} />
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0, 5, 1, 2]} scan={0.05} />
          <Launches list={data.launches} s={s} ceiling={3000} />
          <CloudDeck base={3000} thick={900} coverage={0.6} t={s} underK={0.004} />
          <SamHorizonGlow center={[0, 0, 0]} az={-0.25} dist={9000} width={12000} height={1800} strength={0.85} />
          <FlakBarrage t={s} box={[-2500, 2500, 1200, 2300, 2500, 6000]} rate={2.5} caliber={57} seed={4} />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "burst") {
    // to the side of the bomber, so the climbing trails are seen side-on (end-on they vanish)
    const off = new THREE.Vector3(-380, 30, 80);
    // the camera rides with the bomber until the burst, then stops: the bomber flies on, the smoke stays where it burst
    const G = 196;
    const b0 = bomber(0).add(off), b1 = bomber(G / FPS).add(off);
    const l0 = bomber(0).add(new THREE.Vector3(0, -70, -110)), l1 = bomber(G / FPS).add(new THREE.Vector3(0, -70, -110));
    const cam: CamKeys = { from: b0.toArray() as V3, to: b1.toArray() as V3, lookFrom: l0.toArray() as V3, lookTo: l1.toArray() as V3, glide: G, fov: 52, ease: "linear", sway: 0.3, focus: 300, aperture: 0.03 };
    return (
      <Stage look={lookNight({ fogDensity: 0.00003, focus: 300, near: 1, far: 60000 })} cam={cam} dur={dur} quality={q}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <Bomber s={s} />
          {data.launches.map((L, i) => (
            <SamLaunch key={i} traj={L.tr} t={s - L.tL} smokeLight="#5A6478" seed={L.seed} />
          ))}
          <FlakBarrage t={s} box={[-500, 3000, 9300, 10600, 11000, 18000]} rate={1.2} caliber={100} seed={7} />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "flak") {
    // ground camera on a rooftop-height point looking north-east: tracer streams rising, 57/100 mm bursts above
    const cam: CamKeys = { from: [0, 12, -900], to: [0, 12, -890], lookFrom: [0, 700, 2600], lookTo: [80, 760, 2600], fov: 62, sway: 0.3 };
    return (
      <Stage look={lookNight({ sky: undefined, bg: "#03050A", fogDensity: 0.00006 })} cam={cam} dur={dur} quality={q}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <NightSkyAir stars={0.5} cityGlow={0.25} />
          <CloudDeck base={3200} thick={900} coverage={0.55} t={s} underK={0.004} />
          <AAATracerStreams guns={FLAK_GUNS} t={s + 6} />
          <SamGround layout={LAYOUT} trees={false} />
          <FlakBarrage t={s} box={[-500, 500, 500, 1100, -300, 500]} rate={3} caliber={57} seed={4} night />
          <FlakBarrage t={s} box={[-1200, 1200, 1500, 2600, 500, 2500]} rate={1.5} caliber={100} seed={9} night />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "radar-room") {
    // 3/4 front of the operators lit by their scopes, then a cut over the shoulder onto the scope
    const over: CamKeys = { from: [-0.75, 1.45, 0.75], to: [-0.6, 1.42, 0.62], lookFrom: [0.62, 1.15, -0.15], lookTo: [0.62, 1.18, -0.05], fov: 46, ease: "inout", sway: 0.2, focus: 1.4, aperture: 0.2 };
    const cam: CamKeys = { from: [0.45, 1.45, 1.6], to: [0.42, 1.42, 1.45], lookFrom: [-0.05, 1.1, -0.45], lookTo: [-0.05, 1.08, -0.5], fov: 50, ease: "inout", sway: 0.25, focus: 1.7, aperture: 0.2, cuts: [{ at: 150, cam: over }] };
    return (
      <Stage
        look={{ bg: "#000", near: 0.03, far: 40, sun: { pos: [0, 10, 0], color: "#000000", intensity: 0, shadow: 4 }, hemi: { sky: "#1C2420", ground: "#0A0B0A", intensity: 0.12 }, ambient: 0.02, exposure: 1.5, ink: 0.15, inkFade: [3, 12], ao: 0.4, vignette: 0.7, saturation: 0.8, bloom: 0.6, bloomThreshold: 1.0, godRays: 0, focus: 1.3, aperture: 0.2 }}
        cam={cam}
        dur={dur}
        quality={q}
      >
        <RadarCabin t={s} />
      </Stage>
    );
  }
  if (shot === "detail-launcher" || shot === "detail-radar") {
    const P = shot === "detail-radar" ? LAYOUT.radar : L0;
    const cam: CamKeys = { from: [P[0] - 14, 5, P[2] - 11], to: [P[0] - 15, 5, P[2] - 9], lookFrom: [P[0], 3, P[2] + 2], fov: 45, focus: 18, aperture: 0.05 };
    return (
      <Stage look={lookDusk({ sun: { pos: [-120, 90, -60], color: "#F6DCB4", intensity: 2.2, shadow: 40, target: P }, fogDensity: 0.0002 })} cam={cam} dur={dur} quality={q}>
        <SamGround layout={LAYOUT} />
        <SamSite layout={LAYOUT} scan={0.3} />
      </Stage>
    );
  }
  // site: dusk drone overview
  const cam: CamKeys = { from: [-120, 62, -105], to: [-95, 55, -125], lookFrom: [10, 0, 15], lookTo: [15, 0, 5], fov: 46, ease: "inout", sway: 0.3, focus: 140 };
  return (
    <Stage look={lookDusk()} cam={cam} dur={dur} quality={q}>
      <SamGround layout={LAYOUT} />
      <SamSite layout={LAYOUT} scan={0.05 + s * 0.02} />
    </Stage>
  );
};

export const LabSam: React.FC<{ shot?: string; quality?: "high" | "standard" }> = ({ shot = "site", quality = "standard" }) => (
  <AbsoluteFill style={{ background: "#000" }}>
    <Shot shot={shot} quality={quality} />
  </AbsoluteFill>
);

// keep the spec reachable from the lab for quick colour checks
export const LAB_SAM_SPEC = SAM_SPEC;
