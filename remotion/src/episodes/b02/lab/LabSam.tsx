import { ClipDurContext, useClipDur } from "../../../components/battle3d/quality";
// Lab scene for the b02 SA-2 assets (owner: SAM builder). Props: shot (string), quality.
// Shots: site (dusk drone overview), launch (night, one launch from ~150 m), salvo (night, 3 launches, wide),
// trail-up (low camera in a revetment looking up as trails climb into cloud, city glow on the horizon),
// burst (high altitude: one missile misses and flies on, a second bursts beside a placeholder bomber).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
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
  samMiss,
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
import { B52, B52Cell } from "../../../components/battle3d/air/b52";
import { linePath } from "../../../components/battle3d/air/flight";
import { PoseCam, CamPose } from "../../../components/battle3d/air/camera";
import { explainSkyTex, RadarFan, PathMissile, ExplainLabels, SmallTag, makeProjector, polyline, interceptTime, guidedPos, GuidanceOpts, EXPLAIN } from "../../../components/battle3d/air/samExplainer";

const FPS = 30;
const DUMMY_CAM: CamKeys = { from: [0, 10, 0], to: [0, 10, 0], lookFrom: [0, 10, 100], sway: 0 };
const smooth01 = (a: number, b: number, x: number) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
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

const Shot: React.FC<{ shot: string; quality: "high" | "standard"; cues?: BeamCues }> = ({ shot, quality, cues }) => {
  const frame = useCurrentFrame();
  const dur = useClipDur();
  const s = frame / FPS;
  const q = QUALITY[quality];
  const L0 = LAYOUT.launchers[0].pos;

  const data = useMemo(() => {
    if (shot === "launch") return { launches: [mkLaunch(0, 1.5, 1)] };
    if (shot === "launch-near") return { launches: [mkLaunch(0, 1.0, 1)] };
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
    // QA 2/12 (Part 2 enters this at 4.5 s, i.e. 3 s after ignition): the camera used to sit EAST of the launcher looking
    // west, so the missile (flying north, +Z) crossed the frame leftward, almost flat, then ~5 s of empty sky.
    // Now: out in the paddies SOUTH-WEST of launcher 0 (outside the ring, clear line past launcher 5 and the vans), so the
    // climb goes up and to the RIGHT and away, as in "launch-near" (camera on the same side); the long lens tracks the
    // missile with the fresh trail behind it (missile in the upper right third), narrowing as it climbs, and the pitch-up
    // into the guidance climb (~6–10 s after ignition) happens in frame, ending at the cloud base.
    const tr = data.launches[0].tr;
    const tL = data.launches[0].tL;
    const cp = new THREE.Vector3(L0[0] - 152.5, 2.2, L0[2] - 126.2);
    const home = new THREE.Vector3(L0[0], 3.5, L0[2]);
    const pose = (tt: number): CamPose => {
      const tm = tt - tL;
      const k = smooth01(0.2, 2.6, tm);
      // the lag shrinks as the missile recedes, so the lens tightens and the missile + trail stay big (no thin line on empty sky)
      const lag = tr.pos(Math.max(0, tm - 0.9 + 0.62 * smooth01(4, 8, tm)));
      const look = home.clone().lerp(lag, k);
      const m = tr.pos(Math.max(0, tm));
      const a = look.clone().sub(cp).normalize(), b = m.clone().sub(cp).normalize();
      const th = (Math.acos(Math.min(1, a.dot(b))) * 180) / Math.PI;
      // the missile sits ~60% of the half-height off centre; never wider than 34°, never tighter than 6°
      const fov = Math.min(34, Math.max(6, (2 * th) / 0.6));
      const sh = tm > 0 ? 0.25 * Math.exp(-tm * 1.5) * Math.min(1, tm * 8) : 0;
      look.y += Math.sin(tt * 37) * sh + Math.sin(tt * 23 + 1) * sh * 0.5;
      return { pos: cp, look, fov: tm < 0 ? 24 : 24 + (fov - 24) * k };
    };
    return (
      <Stage look={lookNight({ focus: 600, aperture: 0.0 })} cam={DUMMY_CAM} dur={dur} quality={q}>
        <PoseCam pose={pose} shake={0.25} />
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0]} scan={0.05} />
          {data.launches.map((L, i) => (
            <SamLaunch key={i} traj={L.tr} t={s - L.tL} smokeLight={NIGHT_SMOKE} ceiling={3300} seed={L.seed} trailWidth={1.8} glowMinPx={7} body={L.tr.pos(Math.max(0, s - L.tL)).distanceTo(cp) < 1500} />
          ))}
          <CloudDeck base={3300} thick={900} coverage={0.58} t={s} underK={0.004} />
          <SamHorizonGlow center={[0, 0, 0]} az={0.6} dist={9000} width={12000} height={1800} strength={0.7} />
        </SpriteLightContext.Provider>
      </Stage>
    );
  }
  if (shot === "launch-near") {
    // the same single launch from inside the site: 48 m from launcher 0 towards the radar, low, the blast and dust rolling
    // towards the lens (script-p2 line 21: ONE missile, the first of the night; no other trails in the sky)
    const toC = new THREE.Vector3(-L0[0], 0, -L0[2]).normalize();
    const c: V3 = [L0[0] + toC.x * 48 + toC.z * 14, 2.4, L0[2] + toC.z * 48 - toC.x * 14];
    // QA 2/12: at 50° the launcher was a ~3% speck; a 26° lens makes it read as 48 m off (launcher + missile ~25% wide),
    // then the frame tilts up after the climb so the trail leaves the top right, not the edge of a wide frame
    const cam: CamKeys = { from: c, to: [c[0], c[1] + 0.3, c[2]], lookFrom: [L0[0], 3.8, L0[2]], lookTo: [L0[0] + 2, 13, L0[2] + 6], fov: 26, ease: "inout", sway: 0.4, focus: 48, aperture: 0.02 };
    const shake = (f: number) => {
      const t = f / FPS - 1.0;
      return t > 0 ? 0.45 * Math.exp(-t * 1.6) * Math.min(1, t * 8) : 0;
    };
    return (
      <Stage look={lookNight({ focus: 48, aperture: 0.02 })} cam={cam} dur={dur} quality={q} shake={shake}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} />
          <SamSite layout={LAYOUT} empty={[0]} scan={0.05} />
          {/* light 0.45: at the tighter lens the lit dust filled the frame near-white for ~1 s (luma 200, flash risk) */}
          <Launches list={data.launches} s={s} light={0.45} />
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
  if (shot === "miss-real" || shot === "miss-real-side") return <MissShot side={shot === "miss-real-side"} s={s} dur={dur} q={q} />;
  if (shot.startsWith("explain-")) return <ExplainShot shot={shot} s={s} frame={frame} dur={dur} q={q} cues={cues} />;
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
    // R2 (no source yet for 1972 radar-crew dress): low light, from behind / over the shoulder; then a close-up of the hands
    // gripping the wheels with the scope beyond (R1 check from the scene's own camera)
    const hands: CamKeys = { from: [-0.42, 1.3, 0.62], to: [-0.38, 1.28, 0.55], lookFrom: [0.4, 1.0, -0.05], lookTo: [0.42, 1.02, -0.05], fov: 40, ease: "inout", sway: 0.15, focus: 0.95, aperture: 0.25 };
    // (the back-wall rack spans x −1.13…−0.69, z 0.6…2.2: keep the camera out of it)
    const cam: CamKeys = { from: [-0.5, 1.6, 2.45], to: [-0.48, 1.56, 2.3], lookFrom: [0.55, 1.1, -0.7], lookTo: [0.55, 1.12, -0.75], fov: 52, ease: "inout", sway: 0.2, focus: 2.6, aperture: 0.15, cuts: [{ at: 150, cam: hands }] };
    return (
      <Stage
        look={{ bg: "#000", near: 0.03, far: 40, sun: { pos: [0, 10, 0], color: "#000000", intensity: 0, shadow: 4 }, hemi: { sky: "#2A3430", ground: "#101210", intensity: 0.35 }, ambient: 0.05, exposure: 2.2, ink: 0.15, inkFade: [3, 12], ao: 0.4, vignette: 0.7, saturation: 0.8, bloom: 0.6, bloomThreshold: 1.0, godRays: 0, focus: 1.3, aperture: 0.2 }}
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


// ---------------------------------------------------------------------------------------------
// SA-2 explainers (script-p2 rows 14–17). Simplified diagrams: distances and time compressed, labelled on screen.

const lookExplain = (o: Partial<Look> = {}): Look =>
  lookNight({ sky: explainSkyTex(), bg: "#1A2638", fog: "#2A3648", fogDensity: 0.00005, exposure: 2.4, near: 1, far: 60000, focus: 400, aperture: 0.0, saturation: 0.8,
    sun: { pos: [-50, 70, 60], color: "#B8C8E2", intensity: 2.2, shadow: 160, target: [0, 0, 0] }, hemi: { sky: "#7A8CAA", ground: "#2A3240", intensity: 1.5 }, ambient: 0.15, ao: 0, ink: 0.12, vignette: 0.35, ...o });

const EX_K = 2; // simulated seconds per shot second (schematic shots 3 and 4)
const EX_T = (st: number) => new THREE.Vector3(3600 - 260 * st, 3000, 4200);
const EX_RADAR: V3 = [0, 6, 0];
const EX_G: GuidanceOpts = { radar: EX_RADAR, target: EX_T };
const EX_TI = interceptTime(EX_G);
const EX_CELL_PATH = linePath([3600, 3000, 4200], [-1, 0, 0], 260);
const exFade = (s: number, a: number, b = 0.5) => Math.min(1, Math.max(0, (s - a) / b));

const BEAM_CELL = linePath([1100, 1700, 2300], [-1, 0, 0], 160);
const BEAM_TL = 0.6;
const BEAM_TRAJ = (() => {
  const l = LAYOUT.launchers[0];
  return samTrajectory({ pos: l.pos, az: l.az, elev: l.elev, target: (tm) => BEAM_CELL(tm + BEAM_TL), seed: 3 });
})();

/** explain-beams cue times (s from the shot start): light the side-to-side fan, the up-and-down fan, the command link */
export type BeamCues = { hAt?: number; vAt?: number; linkAt?: number };
const ExplainShot: React.FC<{ shot: string; s: number; frame: number; dur: number; q: (typeof QUALITY)["high"]; cues?: BeamCues }> = ({ shot, s, frame, dur, q, cues = {} }) => {
  const R = new THREE.Vector3(...EX_RADAR);
  if (shot === "explain-site") {
    const cam: CamKeys = { from: [-215, 150, -190], to: [-160, 140, -235], lookFrom: [8, 0, 12], lookTo: [10, 0, 4], fov: 46, ease: "inout", sway: 0.2 };
    const P = makeProjector(cam, frame, dur, FPS);
    const ring = Array.from({ length: 97 }).map((_, i) => P([Math.sin((i / 96) * Math.PI * 2) * 104, 0.5, Math.cos((i / 96) * Math.PI * 2) * 104]));
    const ringK = exFade(s, 0.6, 0.8);
    const L = LAYOUT.launchers[3].pos;
    return (
      <>
        <Stage look={lookExplain({ focus: 260, exposure: 3.2, hemi: { sky: "#8A9CBA", ground: "#3A4250", intensity: 1.8 } })} cam={cam} dur={dur} quality={q}>
          <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
            <SamGround layout={LAYOUT} />
            <SamSite layout={LAYOUT} scan={0.05 + s * 0.05} />
          </SpriteLightContext.Provider>
        </Stage>
        <AbsoluteFill>
          <svg viewBox="0 0 1920 1080" width="100%" height="100%">
            <polyline points={polyline(ring)} fill="none" stroke={EXPLAIN.line} strokeWidth={2.2} strokeDasharray="10 9" opacity={0.85 * ringK} />
            <SmallTag at={[P([0, 8, 0])[0], P([0, 8, 0])[1]]} text="guidance radar" opacity={exFade(s, 1.4)} />
            <SmallTag at={[P([L[0], 6, L[2]])[0], P([L[0], 6, L[2]])[1]]} text="launcher" opacity={exFade(s, 1.8)} />
            <ExplainLabels title="SA-2 site (simplified)" note="3D reconstruction · not to scale" opacity={exFade(s, 0.3)} />
          </svg>
        </AbsoluteFill>
      </>
    );
  }
  if (shot === "explain-beams") {
    const cellC = BEAM_CELL(s);
    const apex = new THREE.Vector3(LAYOUT.radar[0], 5.4, LAYOUT.radar[2] + 1.6);
    const d0 = cellC.clone().sub(apex).normalize();
    const az = Math.atan2(d0.x, d0.z), el = Math.asin(d0.y);
    const dirAt = (a: number, e: number) => new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
    const dH = dirAt(az + 0.07 * Math.sin((s * Math.PI * 2) / 1.7), el);
    const dV = dirAt(az, el + 0.07 * Math.sin((s * Math.PI * 2) / 1.3 + 1));
    // beside and above the beam axis, at ~40° to both fan planes: the horizontal fan reads as a flat wedge, the vertical one
    // as an upright wedge, crossing on the bomber cell
    const dm = BEAM_CELL(2.5).sub(apex).normalize();
    const rt = new THREE.Vector3().crossVectors(dm, new THREE.Vector3(0, 1, 0)).normalize();
    const bu = new THREE.Vector3().crossVectors(rt, dm).normalize();
    const mid = apex.clone().addScaledVector(dm, 1250);
    // (an oblique view from above showed the ground's edge and merged the fans) low behind the radar, looking along the
    // beams: the side-to-side fan spreads horizontally, the up-and-down fan vertically, crossing on the cell
    void bu;
    const c0 = apex.clone().addScaledVector(dm, -240).addScaledVector(rt, 55);
    const c1 = apex.clone().addScaledVector(dm, -210).addScaledVector(rt, 48);
    c0.y = LAYOUT.radar[1] + 26;
    c1.y = LAYOUT.radar[1] + 30;
    const cam: CamKeys = { from: c0.toArray() as V3, to: c1.toArray() as V3, lookFrom: mid.clone().addScaledVector(dm, 200).toArray() as V3, lookTo: mid.clone().addScaledVector(dm, 250).toArray() as V3, fov: 60, ease: "inout", sway: 0.25 };
    const P = makeProjector(cam, frame, dur, FPS);
    // narration: "one side to side, one up and down": highlight the horizontal fan, then the vertical one, then both
    const hAt = cues.hAt ?? 0.4, vAt = cues.vAt ?? 2.4, linkAt = cues.linkAt ?? BEAM_TL + 0.8;
    const both = Math.max(hAt, vAt) + 1.9;
    const hiH = exFade(s, hAt, 0.4) * (1 - exFade(s, Math.min(vAt, both) - 0.2, 0.4)), hiV = exFade(s, vAt, 0.4) * (1 - exFade(s, both - 0.1, 0.4));
    const hK = 0.35 + 0.75 * hiH + 0.3 * exFade(s, both, 0.5), vK = 0.35 + 0.75 * hiV + 0.3 * exFade(s, both, 0.5);
    const linkK = exFade(s, linkAt, 0.4);
    const tm = s - BEAM_TL;
    const mh = BEAM_TRAJ.pos(Math.max(0, tm));
    const tagH = apex.clone().add(dH.clone().multiplyScalar(1700)).add(new THREE.Vector3().crossVectors(dH, new THREE.Vector3(0, 1, 0)).normalize().multiplyScalar(-260));
    const tagV = apex.clone().add(dV.clone().multiplyScalar(1500)).add(new THREE.Vector3(0, 230, 0));
    const pH = P(tagH), pV = P(tagV);
    const a = P(apex), m = P(mh), c = P(cellC);
    return (
      <>
        <Stage look={lookExplain({ focus: 800 })} cam={cam} dur={dur} quality={q}>
          <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
            <SamGround layout={LAYOUT} />
            <SamSite layout={LAYOUT} empty={[0]} scan={az - LAYOUT.radarRot} />
            <RadarFan apex={apex.toArray() as V3} dir={dH} span={0.42} range={3200} k={hK} />
            <RadarFan apex={apex.toArray() as V3} dir={dV} span={0.42} range={3200} vertical k={vK} />
            <B52Cell path={BEAM_CELL} t={s} lateral={90} trail={150} contrails={false} />
            <SamLaunch traj={BEAM_TRAJ} t={tm} smokeLight={NIGHT_SMOKE} burst={false} seed={3} />
          </SpriteLightContext.Provider>
        </Stage>
        <AbsoluteFill>
          <svg viewBox="0 0 1920 1080" width="100%" height="100%">
            {tm > 0.2 && linkK > 0 && a[2] && m[2] ? (
              <line x1={a[0]} y1={a[1]} x2={m[0]} y2={m[1]} stroke={EXPLAIN.line} strokeWidth={2.4} strokeDasharray="14 12" strokeDashoffset={-s * 60} opacity={0.9 * linkK} />
            ) : null}
            {tm > 0.2 && linkK > 0 && m[2] ? <SmallTag at={[(a[0] + m[0]) / 2, (a[1] + m[1]) / 2]} text="radio commands" dx={16} dy={30} opacity={linkK} /> : null}
            {pH[2] ? <SmallTag at={[pH[0], pH[1]]} text="side to side" dx={0} dy={0} anchor="middle" opacity={hiH} /> : null}
            {pV[2] ? <SmallTag at={[pV[0], pV[1]]} text="up and down" dx={36} dy={58} anchor="start" opacity={hiV} /> : null}
            {c[2] ? <SmallTag at={[c[0], c[1]]} text="bomber cell" dx={-30} dy={-34} anchor="end" opacity={exFade(s, 0.8)} /> : null}
            <ExplainLabels title="Guidance radar: two scanning beams" note="3D reconstruction · not to scale" opacity={exFade(s, 0.3)} />
          </svg>
        </AbsoluteFill>
      </>
    );
  }
  // schematic: three-point and half-angle
  const half = shot === "explain-halfangle";
  // half-angle: the intercept lands ~0.8 s before the shot (clip span) ends and holds (QA 3/12 r2: it fell after the cut)
  const kHalf = EX_TI / Math.max(1, dur / FPS - 0.8);
  const st = half ? Math.min(s * kHalf, EX_TI) : Math.min(s * EX_K, EX_TI - 0.25);
  const hitAge = half ? s - EX_TI / kHalf : -1; // shot seconds since the intercept (< 0 before)
  const cam: CamKeys = { from: [2300, 650, -3600], to: [2150, 700, -3450], lookFrom: [1600, 1550, 2100], lookTo: [1550, 1600, 2100], fov: 50, ease: "inout", sway: 0.2 };
  const P = makeProjector(cam, frame, dur, FPS);
  const T = EX_T(st);
  const path3 = (x: number) => guidedPos(x, EX_G, "three", EX_TI);
  const pathH = (x: number) => guidedPos(x, EX_G, "half", EX_TI);
  const mPath = half ? pathH : path3;
  const M = mPath(st);
  const r = P(R), t = P(T), m = P(M);
  const samples = (f: (x: number) => THREE.Vector3, to: number) => Array.from({ length: 80 }).map((_, i) => P(f((i / 79) * to)));
  // labels must not pile up as target, missile and the X converge: fade "target"/"missile" as they close in
  const gap = Math.hypot(t[0] - m[0], t[1] - m[1]);
  const nearK = half ? Math.min(1, Math.max(0, (gap - 140) / 80)) : 1;
  return (
    <>
      <Stage look={lookExplain({ focus: 6000 })} cam={cam} dur={dur} quality={q}>
        <SpriteLightContext.Provider value={{ smoke: new THREE.Color(NIGHT_SMOKE) }}>
          <SamGround layout={LAYOUT} trees={false} />
          <SamSite layout={LAYOUT} nets={false} />
          <B52Cell path={EX_CELL_PATH} t={st} lateral={150} trail={260} contrails={false} />
          <PathMissile path={mPath} st={st} scale={2.2} />
        </SpriteLightContext.Provider>
      </Stage>
      <AbsoluteFill>
        <svg viewBox="0 0 1920 1080" width="100%" height="100%">
          {half ? (
            <>
              <polyline points={polyline(Array.from({ length: 20 }).map((_, i) => P(EX_T((i / 19) * (EX_TI + 2)))))} fill="none" stroke={EXPLAIN.line} strokeWidth={1.4} strokeDasharray="3 9" opacity={0.45} />
              <polyline points={polyline(samples(pathH, EX_TI - 0.25))} fill="none" stroke={EXPLAIN.missile} strokeWidth={2} strokeDasharray="10 8" opacity={0.55 * exFade(s, 0.6)} />
              {(() => {
                const ip = P(EX_T(EX_TI));
                return (
                  <g opacity={exFade(s, 0.6)}>
                    <line x1={ip[0] - 11} y1={ip[1] - 11} x2={ip[0] + 11} y2={ip[1] + 11} stroke={EXPLAIN.line} strokeWidth={3} />
                    <line x1={ip[0] - 11} y1={ip[1] + 11} x2={ip[0] + 11} y2={ip[1] - 11} stroke={EXPLAIN.line} strokeWidth={3} />
                    <SmallTag at={[ip[0], ip[1]]} text="predicted intercept" dx={18} dy={34} />
                  </g>
                );
              })()}
              <polyline points={polyline(samples(path3, EX_TI - 0.25))} fill="none" stroke={EXPLAIN.line} strokeWidth={2} strokeDasharray="6 10" opacity={0.45 * exFade(s, 0.4)} />
              <polyline points={polyline(samples(pathH, st))} fill="none" stroke={EXPLAIN.missile} strokeWidth={3} opacity={0.9} />
              <line x1={r[0]} y1={r[1]} x2={t[0]} y2={t[1]} stroke={EXPLAIN.line} strokeWidth={1.6} strokeDasharray="6 10" opacity={0.5} />
              <line x1={r[0]} y1={r[1]} x2={m[0]} y2={m[1]} stroke={EXPLAIN.line} strokeWidth={2} opacity={0.75} />
            </>
          ) : (
            <line x1={r[0]} y1={r[1]} x2={t[0]} y2={t[1]} stroke={EXPLAIN.line} strokeWidth={3} opacity={0.9 * exFade(s, 0.2)} />
          )}
          <circle cx={r[0]} cy={r[1]} r={9} fill={EXPLAIN.text} />
          <circle cx={m[0]} cy={m[1]} r={8} fill={EXPLAIN.missile} />
          <circle cx={t[0]} cy={t[1]} r={26} fill="none" stroke={EXPLAIN.red} strokeWidth={3.5} />
          <SmallTag at={[r[0], r[1]]} text="radar" dx={18} dy={34} />
          {hitAge > 0 ? (
            <g opacity={Math.max(0, 1 - hitAge / 1.2)}>
              <circle cx={t[0]} cy={t[1]} r={14 + 70 * Math.min(1, hitAge / 0.5)} fill="none" stroke={EXPLAIN.missile} strokeWidth={4} />
              <circle cx={t[0]} cy={t[1]} r={12} fill={EXPLAIN.missile} opacity={Math.max(0, 1 - hitAge / 0.4)} />
            </g>
          ) : null}
          <SmallTag at={[m[0], m[1]]} text="missile" dx={-18} dy={-12} anchor="end" opacity={exFade(st, 1.2, 0.6) * nearK} />
          <SmallTag at={[t[0], t[1]]} text="target" dx={34} dy={8} opacity={nearK} />
          <ExplainLabels title={half ? "Half-angle lead" : "Three-point method"} note="Simplified diagram · not to scale" opacity={exFade(s, 0.2)} />
        </svg>
      </AbsoluteFill>
    </>
  );
};


// ---------------------------------------------------------------------------------------------
// "miss-real" / "miss-real-side": a near miss. The missile climbs with small command corrections, leads the bomber, closes,
// bursts short of it and beside it (samMiss "short"); the bomber flies on past the smoke with a small jolt, no damage.

const MISS_TB = 3.6; // shot second of the burst
const missBomber = (s: number) => new THREE.Vector3(1200, 9500, 9200 - 230 * s);
const MISS = (() => {
  const l = LAYOUT.launchers[0];
  const base = { pos: l.pos, az: l.az, elev: l.elev, seed: 5 };
  let tL = MISS_TB - 18;
  let tr = samTrajectory({ ...base, ...samMiss((tm: number) => missBomber(tm + tL), { passDist: 42, side: "right", fuze: "short", shortDist: 170 }) });
  for (let k = 0; k < 6; k++) {
    tL = MISS_TB - tr.tEnd;
    const L0 = tL;
    tr = samTrajectory({ ...base, ...samMiss((tm: number) => missBomber(tm + L0), { passDist: 42, side: "right", fuze: "short", shortDist: 170 }) });
  }
  return { tr, tL, tb: tL + tr.tEnd };
})();
// the bomber's small jolt as the blast wave passes (no damage): a dip and a brief roll, settling in ~2 s
const missBump = (s: number) => (s > MISS.tb ? 2.2 * (1 - Math.exp(-(s - MISS.tb) * 4)) * Math.exp(-(s - MISS.tb) * 0.9) : 0);
const missRoll = (s: number) => (s > MISS.tb ? 0.06 * Math.exp(-(s - MISS.tb) * 1.3) * Math.sin((s - MISS.tb) * 4.5) : 0);
const missPath = (s: number) => missBomber(s).add(new THREE.Vector3(0, -missBump(s), 0));

const MissShot: React.FC<{ side: boolean; s: number; dur: number; q: (typeof QUALITY)["high"] }> = ({ side, s, dur, q }) => {
  const off = new THREE.Vector3(-26, 14, 120);
  const lk = new THREE.Vector3(18, -16, -220);
  const chase: CamKeys = {
    from: missBomber(0).add(off).toArray() as V3,
    to: missBomber(dur / FPS).add(off).toArray() as V3,
    lookFrom: missBomber(0).add(lk).toArray() as V3,
    lookTo: missBomber(dur / FPS).add(lk).toArray() as V3,
    fov: 50,
    ease: "linear",
    sway: 0.25,
  };
  const C0 = missBomber(MISS.tb);
  const wide: CamKeys = { from: C0.clone().add(new THREE.Vector3(720, -120, 40)).toArray() as V3, to: C0.clone().add(new THREE.Vector3(700, -110, 10)).toArray() as V3, lookFrom: C0.clone().add(new THREE.Vector3(0, -60, 0)).toArray() as V3, lookTo: C0.clone().add(new THREE.Vector3(0, -50, -80)).toArray() as V3, fov: 46, ease: "inout", sway: 0.2 };
  const shake = (f: number) => {
    const ts = f / FPS - MISS.tb - 0.25; // the blast wave reaches the chase camera a moment later
    return !side && ts > 0 ? 0.35 * Math.exp(-ts * 2.5) * Math.min(1, ts * 10) : 0;
  };
  return (
    <Stage look={lookNight({ sky: undefined, bg: "#03050A", fogDensity: 0.00002, exposure: 1.7, near: 1, far: 60000, focus: side ? 1100 : 260, aperture: 0.02, sun: { pos: [-50, 60, 40], color: "#A9B8D4", intensity: 0.9, shadow: 120, target: C0.toArray() as V3 }, hemi: { sky: "#3A4C6A", ground: "#0C1018", intensity: 0.5 } })} cam={side ? wide : chase} dur={dur} quality={q} shake={shake}>
      <SpriteLightContext.Provider value={{ smoke: new THREE.Color("#6A7488") }}>
        <NightSkyAir stars={0.6} cityGlow={0.25} />
        <B52 path={missPath} t={s} poseOpts={{ extraRoll: missRoll(s) }} smokeLight={0.4} contrails={false} />
        <SamLaunch traj={MISS.tr} t={s - MISS.tL} smokeLight="#A4AEC2" wind={[2, 0.1, 0.8]} seed={5} />
      </SpriteLightContext.Provider>
    </Stage>
  );
};

/** `hAt`, `vAt`, `linkAt` (s from the shot start): explain-beams cues for the side-to-side fan, the up-and-down fan and
 *  the dashed command link, so they light on the spoken words. */
export const LabSam: React.FC<{ shot?: string; quality?: "high" | "standard"; /** clip length (frames); pass it inside a part */ dur?: number } & BeamCues> = ({ shot = "site", quality = "standard", hAt, vAt, linkAt, dur }) => (
  <ClipDurContext.Provider value={dur ?? null}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Shot shot={shot} quality={quality} cues={{ hAt, vAt, linkAt }} />
    </AbsoluteFill>
  </ClipDurContext.Provider>
);

// keep the spec reachable from the lab for quick colour checks
export const LAB_SAM_SPEC = SAM_SPEC;
