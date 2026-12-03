import { ClipDurContext } from "../../../components/battle3d/quality";
// Lab scene for the b02 air environment (sky, clouds, Hà Nội, contrails, cameras). Props: shot, quality.
// Shots: "deck" (3-ship cell at 10.5 km over a sea of night cloud, city glow through gaps), "city" (looking down through
// broken cloud at Hà Nội: lights, fires, flashes under the clouds), "ground" (rooftop looking up), "contrails" (crossing
// trails, chase cam). Aircraft here are PLACEHOLDER boxes; the real B-52 lives in air/b52.tsx.
import React from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, CamKeys, V3 } from "../../../components/battle3d/Stage";
import { QUALITY } from "../../../components/battle3d/quality";
import { FlightPath, flightPose, linePath, keyPath, KT } from "../../../components/battle3d/air/flight";
import {
  AIR_LOOK, NightSkyAir, CloudDeck, Contrail, Streaks, aaaStreaks, AAAGun, Searchlight, SearchlightOpts, searchlightSpots, LightEvent, Glows, Glow,
  lightLevel, MOON_1972, CloudWisps, CirrusLayer,
} from "../../../components/battle3d/air/sky";
import { HanoiNight, GroundView, HANOI_PTS, Fire, fireEvents, ROOFTOP_EYE } from "../../../components/battle3d/air/hanoi";
import { RailYard, Airfield, BombImpacts, bombString, impactEvents, impactShake, NightBombPlates, YardForeground } from "../../../components/battle3d/air/targets";
import { PhuLoFields, dikeX, DIKE_H, GLOW_AT, Craters, Stubble, GroundMist } from "../../../components/battle3d/air/fields";
import { PoseCam, chaseCam, fromGroundLookingAt, CamPose } from "../../../components/battle3d/air/camera";

const ALT = 10500; // ~34,500 ft (visual-spec §1.5)
const TAS = 450 * KT; // placeholder cruise speed, m/s
const DUMMY: CamKeys = { from: [0, ALT, 0], to: [0, ALT, 0], lookFrom: [0, ALT, -100], sway: 0 };

/** Placeholder aircraft: dark box fuselage + swept wing + tail, B-52-sized (48 m long, 56 m span). */
const BoxPlane: React.FC<{ path: FlightPath; t: number }> = ({ path, t }) => {
  const p = flightPose(path, t);
  return (
    <group position={p.pos} quaternion={p.quat}>
      <mesh>
        <boxGeometry args={[3, 3.5, 48]} />
        <meshStandardMaterial color="#3A3C40" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.2, 2]} rotation-y={0}>
        <boxGeometry args={[56, 0.6, 7]} />
        <meshStandardMaterial color="#3A3C40" roughness={0.7} />
      </mesh>
      <mesh position={[0, 5, -21]}>
        <boxGeometry args={[0.6, 8, 6]} />
        <meshStandardMaterial color="#2E3034" roughness={0.7} />
      </mesh>
    </group>
  );
};
// engine pods (4 pairs) in the aircraft frame, trails start ~25 m behind the wing
const B52_TRAILS: V3[] = [-19, -10, 10, 19].map((x) => [x, 0.2, -22] as V3);

// a 3-ship cell: lead, #2 and #3 offset ~1 nm behind and stepped up (placeholder spacing; TODO from visual-spec §1.5)
const cell = (heading: number, start: V3): FlightPath[] => {
  const h = THREE.MathUtils.degToRad(heading);
  const dir: V3 = [Math.sin(h), 0, -Math.cos(h)];
  const off = (back: number, side: number, up: number): V3 => [start[0] - dir[0] * back + Math.cos(h) * side, start[1] + up, start[2] - dir[2] * back + Math.sin(h) * side];
  return [linePath(start, dir, TAS), linePath(off(1800, -500, 150), dir, TAS), linePath(off(3600, 300, 300), dir, TAS)];
};

const FIRES: Fire[] = [
  { at: [HANOI_PTS.giaLam[0] + 200, HANOI_PTS.giaLam[1] - 300], size: 1.4, t0: -30, seed: 1 },
  { at: [HANOI_PTS.bachMai[0] + 600, HANOI_PTS.bachMai[1] + 400], size: 1, t0: -60, seed: 2 },
  { at: [-1200, 3800], size: 0.8, t0: -10, seed: 3 },
  { at: [5200, -5600], size: 1.6, t0: -40, seed: 4 },
];
// launch flashes / bursts under the deck (lab demo only: positions and times are not sourced)
const FLASHES: LightEvent[] = [
  { pos: [2500, 300, 6000], t: 1.2, intensity: 0.6, color: "#FFE0B0", dur: 1.6, radius: 2000 },
  { pos: [-4200, 200, 2000], t: 4.0, intensity: 0.45, color: "#FFD8A0", dur: 1.4, radius: 1800 },
  { pos: [6000, 500, -2500], t: 6.3, intensity: 0.7, color: "#FFE6C0", dur: 1.8, radius: 2200 },
  { pos: [-800, 400, -6000], t: 8.1, intensity: 0.5, color: "#FFD0A0", dur: 1.2, radius: 1800 },
  // a burst INSIDE the deck (missile punching through): lights only a local volume
  { pos: [1500, 2900, 1500], t: 2.6, intensity: 1.2, color: "#FFE2B8", dur: 1.0, radius: 600 },
];
const flashGlows = (evs: LightEvent[], t: number): Glow[] =>
  evs.map((e) => ({ p: e.pos, size: 120, color: new THREE.Color(e.color ?? "#FFD8A0"), intensity: 6 * lightLevel(e, t), minPx: 4, core: 0.7 }));

const AAA_GUNS = (cx: number, cz: number, n: number, seed: number, el = 62): AAAGun[] =>
  Array.from({ length: n }, (_, i) => ({
    at: [cx + Math.sin(i * 2.4 + seed) * 900, 5, cz + Math.cos(i * 1.7 + seed) * 900] as V3,
    az: (i * 67 + seed * 31) % 360,
    el: el + ((i * 13) % 20),
    rate: 2 + (i % 3),
    burst: 2.5,
    pause: 1.5 + (i % 4),
    seed: i + seed,
    color: i % 4 === 0 ? "#FFB060" : "#FF7A3A",
  }));

const LIGHTS_SEARCH = (base: number): SearchlightOpts[] => [
  { at: [-600, 6, 900], az: (t) => 20 + 25 * Math.sin(t * 0.21), el: (t) => 58 + 10 * Math.sin(t * 0.17 + 1), power: 0.7, cut: base },
  { at: [700, 6, -1200], az: (t) => 330 + 30 * Math.sin(t * 0.18 + 2), el: (t) => 64 + 8 * Math.sin(t * 0.23), power: 0.6, cut: base },
  { at: [-2200, 6, -400], az: (t) => 60 + 20 * Math.sin(t * 0.15 + 4), el: (t) => 52 + 12 * Math.sin(t * 0.2 + 3), power: 0.5, cut: base },
];

export const LabSky: React.FC<{ shot?: string; quality?: "high" | "standard"; /** clip length (frames); pass it inside a part */ dur?: number }> = ({ dur, ...p }) => (
  <ClipDurContext.Provider value={dur ?? null}>
    <LabSkyInner {...p} />
  </ClipDurContext.Provider>
);
const LabSkyInner: React.FC<{ shot?: string; quality?: "high" | "standard" }> = ({ shot = "deck", quality = "standard" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const q = QUALITY[quality];
  const moon = MOON_1972;

  if (shot === "roofs") {
    // (3/12 coordinator, Part 3 QA r2 #4 roofsFar2) view from above the roofline across the GroundView set, tanks /
    // terrace / streaks / lamp OFF: nothing may float over the roofs (jars only on the front blocks' flat roofs)
    const cam = (tt: number): CamPose => fromGroundLookingAt([150 - 20, 22, -700 + 30], null, tt, { look: [150 + 60, 6, -700 - 90], fov: 48 });
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={{ ...AIR_LOOK({ moon, near: 0.5, far: 120000, exposure: 3.2 }), fog: "#0A0D14", fogDensity: 0.0006, hemi: { sky: "#3A4866", ground: "#14130F", intensity: 1.2 } }} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} shake={0} />
          <NightSkyAir moon={moon} stars={0.5} cityGlow={0.2} />
          <GroundView at={[150, -700]} t={t} tanks={false} terrace={false} streaks={false} lamp={false} />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "ground" || shot === "groundset") {
    const base = 2200;
    const eye: V3 = [150 + 3, ROOFTOP_EYE, -700 + 1];
    const sl = LIGHTS_SEARCH(base).slice(0, 2).map((s) => ({ ...s, at: [s.at[0] + 150, s.at[1], s.at[2] - 700] as V3 }));
    const flashes: LightEvent[] = [
      { pos: [2500, 200, -5200], t: 1.0, intensity: 0.5, color: "#FFDDB0", dur: 1.5, radius: 2000 },
      { pos: [-3000, 300, -3800], t: 4.2, intensity: 0.4, color: "#FFD8A8", dur: 1.4, radius: 1800 },
      { pos: [1000, 5600, -6500], t: 6.5, intensity: 0.6, color: "#FFE8C8", dur: 1.0, radius: 2200 }, // burst above the deck
    ];
    const ev = [...flashes, ...searchlightSpots(sl, t, base, 0.12), ...fireEvents(FIRES, 0.1)];
    const guns: AAAGun[] = AAA_GUNS(150, -2200, 5, 3, 58);
    const cam =
      shot === "ground"
        ? (tt: number): CamPose => fromGroundLookingAt(eye, null, tt, { look: [600 + tt * 8, 1700 + tt * 10, -3600], fov: 62 })
        : (tt: number): CamPose => fromGroundLookingAt([150 - 6, ROOFTOP_EYE + 0.2, -700 + 3.5], null, tt, { look: [150 + 40, 40, -700 - 120], fov: 60 });
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={{ ...AIR_LOOK({ moon, near: 0.5, far: 120000, exposure: 1.25 }), fog: "#0A0D14", fogDensity: 0.00045 }} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} shake={0.4} />
          <NightSkyAir moon={moon} stars={0.5} cityGlow={0.2} />
          <CloudDeck base={base} thick={1500} coverage={0.72} t={t} lights={ev} moon={moon} underK={0.003} seed={3} />
          <HanoiNight t={t} moon={moon} lights={0.2} fires={FIRES} events={flashes} />
          <GroundView at={[150, -700]} events={ev} t={t} />
          {sl.map((s, i) => (
            <Searchlight key={i} {...s} t={t} />
          ))}
          <Streaks items={aaaStreaks(guns, t, { width: 0.35, minPx: 1.6, brightness: 7, tail: 0.05 })} max={800} />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "map") {
    // debug: Hà Nội from 9 km with no cloud (check geography, lights, fires)
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={AIR_LOOK({ moon })} cam={{ from: [2500, 9000, 9000], to: [2500, 9000, 9000], lookFrom: [-300, 0, -800], fov: 50, sway: 0 }} dur={300} quality={q}>
          <NightSkyAir moon={moon} stars={0.8} />
          <HanoiNight t={t} moon={moon} lights={0.3} fires={FIRES} events={FLASHES} bridge />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "city") {
    const base = 2000;
    const paths = cell(30, [-6000, ALT, 9000]);
    const ev = [...FLASHES, ...fireEvents(FIRES, 0.12)];
    const guns = AAA_GUNS(-500, 500, 8, 1, 65);
    const cam = (tt: number): CamPose => {
      const p = paths[0](tt);
      return { pos: new THREE.Vector3(p.x + 400, p.y + 200, p.z + 600), look: new THREE.Vector3(300, 0, -600), fov: 46 };
    };
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={AIR_LOOK({ moon })} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} />
          <NightSkyAir moon={moon} stars={0.8} />
          <HanoiNight t={t} moon={moon} lights={0.3} lightK={1.2} fires={FIRES} events={FLASHES} />
          <CloudDeck base={base} thick={1500} coverage={0.5} t={t} lights={ev} moon={moon} seed={2} />
          <Glows items={flashGlows(FLASHES, t)} max={8} />
          <Streaks items={aaaStreaks(guns, t, { width: 0.5, minPx: 1.3, brightness: 5 })} max={800} />
          {LIGHTS_SEARCH(base).map((s, i) => (
            <Searchlight key={i} {...s} t={t} power={0.35} />
          ))}
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "contrails") {
    const paths: FlightPath[] = [
      ...cell(20, [-3000, ALT, 4000]),
      keyPath([[-10, [5000, ALT + 600, -2000]], [10, [1000, ALT + 500, 500]], [30, [-6000, ALT + 400, 2000]]]),
      linePath([-8000, ALT - 400, -6000], [1, 0, 0.35], TAS * 1.05),
    ];
    const cam = (tt: number) => chaseCam(paths[0], tt + 6, [-90, 35, -260], { fov: 40, lookAhead: 200 });
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={AIR_LOOK({ moon })} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} />
          <NightSkyAir moon={moon} stars={0.8} />
          <HanoiNight t={t + 6} moon={moon} lights={0.25} fires={FIRES} />
          <CloudDeck base={2000} thick={1800} coverage={0.82} t={t + 6} lights={fireEvents(FIRES, 0.12)} moon={moon} seed={4} />
          {paths.map((p, i) => (
            <React.Fragment key={i}>
              <BoxPlane path={p} t={t + 6} />
              <Contrail path={p} t={t + 6} from={-120} offsets={B52_TRAILS} life={110} seed={i + 1} opacity={0.42} />
            </React.Fragment>
          ))}
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "yard-impact" || shot === "impact-wide" || shot === "airfield-impact") {
    // after the bombs fall (R17): a B-52 string walking across a rail yard / an airfield at night. No people, no markings.
    const air = shot === "airfield-impact";
    const imps = air
      ? bombString({ from: [-520, -260], dir: [0.55, 1], n: 34, step: 22, t0: 1.0, dt: 0.09, size: 1, fireRate: 0.15, seed: 4 })
      : bombString({ from: [-200, -30], dir: [500, 45], n: 28, step: 18, t0: shot === "yard-impact" ? 2.0 /* yard: 2 s of quiet wagons first */ : 1.0, dt: 0.1, size: 1, fireRate: 0.35, seed: 2 });
    // impact-wide (QA 2/12 item 12: was a 30 m-high view 2.9 km off, black ground and a few-pixel fire on the horizon):
    // now ~1.1 km off and 330 m up (~17° down), so the yard, the fields and villages round it and the whole string read
    const wide = shot === "impact-wide";
    // airfield-impact (QA 2/12 item 13): 150 m up instead of 70, looking further down, so runway, taxiway, revetments and the
    // string crossing them read in one frame
    const camPos: V3 = wide ? [-560, 330, 830] : air ? [-930, 150, 360] : [120, 45, 280];
    const look: V3 = wide ? [40, 0, -40] : air ? [-260, 0, -120] : [-20, -4, -20];
    const cam: CamKeys = { from: camPos, to: wide ? [camPos[0] + 40, camPos[1] - 6, camPos[2] - 10] : [camPos[0] - 3, camPos[1], camPos[2] - 1], lookFrom: look, lookTo: [look[0] + 20, look[1], look[2]], fov: wide ? 32 : shot === "yard-impact" ? 22 : 36, ease: "linear", sway: 0.5 };
    const ev = impactEvents(imps, 0.5);
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={{ ...AIR_LOOK({ moon, near: 0.5, far: 80000, exposure: shot === "yard-impact" ? 3.8 : wide ? 5.4 : 4.6 }), fog: "#0C0F15", fogDensity: wide ? 0.00008 : 0.00035, hemi: { sky: "#3A4866", ground: "#14130F", intensity: 0.9 } }} cam={cam} dur={300} quality={q} shake={impactShake(imps, camPos, 30, shot === "impact-wide" ? 0.01 : 0.05)}>
          <NightSkyAir moon={moon} stars={0.3} cityGlow={0.03} />
          <CloudDeck base={2400} thick={1400} coverage={0.8} t={t} lights={ev} moon={moon} seed={5} belowK={0.4} />
          {air ? <Airfield /> : <RailYard impacts={imps} t={t} />}
          {shot === "yard-impact" ? <YardForeground at={[camPos[0], camPos[2]]} ahead={135} /> : null}
          <BombImpacts impacts={imps} t={t} dirt={air ? "#5A5246" : "#4E473D"} scale={shot === "impact-wide" ? 1.2 : 1} />
        </Stage>
        <NightBombPlates impacts={imps} cam={cam} dur={300} near={0.5} far={80000} />
      </AbsoluteFill>
    );
  }

  if (shot === "phulo-fields" || shot === "phulo-low") {
    // Phù Lỗ fields north of Hà Nội (script-p2 line 40): empty night fields, slow push along a dike at eye height, faint
    // glow far on the horizon (no people, no wreck: balance review)
    // the raid goes on over the city on the horizon (ahead = towards Hà Nội): flashes under the cloud base and distant AA tracers
    // (generic: anti-aircraft fire over Hà Nội that night is general background, no gun site or type is named)
    const flashes: LightEvent[] = [
      { pos: [-2400, 300, -5200], t: 2.0, intensity: 0.35, color: "#E8EEFF", dur: 1.4, radius: 2600 },
      { pos: [3000, 300, -6000], t: 6.4, intensity: 0.3, color: "#E8EEFF", dur: 1.6, radius: 2600 },
      { pos: [600, 300, -7000], t: 10.5, intensity: 0.35, color: "#FFE6C8", dur: 1.4, radius: 2800 },
      { pos: [-1500, 300, -6500], t: 14.2, intensity: 0.3, color: "#E8EEFF", dur: 1.5, radius: 2600 },
      { pos: [2200, 300, -7500], t: 17.6, intensity: 0.32, color: "#FFE6C8", dur: 1.4, radius: 2800 },
      { pos: [-300, 300, -6200], t: 21.0, intensity: 0.3, color: "#E8EEFF", dur: 1.6, radius: 2600 },
    ];
    const farGuns = AAA_GUNS(0, -7200, 12, 7, 58);
    const z0 = 4, z1 = -2;
    const low = shot === "phulo-low";
    // phulo-low (owner 2/12, 5:56 "bland"): down in the stubble 0.6 m up, 25 m off the dike, slow slide sideways; mist and the
    // distant raid over the city on the horizon. The ("phulo-high" crane was tried and dropped: the paddies read as a grid from above.)
    const cam: CamKeys = low ? {
      from: [dikeX(-40) + 26, 1.15, -40],
      to: [dikeX(-40) + 30, 1.2, -41],
      lookFrom: [200, 30, -2400],
      lookTo: [260, 34, -2400],
      fov: 38,
      ease: "inout",
      sway: 0.3,
    } : {
      from: [dikeX(z0) + 0.4, DIKE_H + 1.6, z0],
      to: [dikeX(z1) + 0.4, DIKE_H + 1.6, z1],
      lookFrom: [GLOW_AT[0] * 0.08, DIKE_H + 2.2, -220],
      lookTo: [GLOW_AT[0] * 0.08, DIKE_H + 2.2, -230],
      fov: 50,
      ease: "linear",
      sway: 0.6,
      glide: 120, // ~4 s slow push, then hold
    };
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        {/* QA 2/12 late (blocker): NO fire point or smoke column — a burning spot in the Phù Lỗ fields would answer the disputed,
            unmatched claim the narration describes. Empty night fields only; exposure down from 2.9 (it read as dusk). */}
        <Stage look={{ ...AIR_LOOK({ moon, near: 0.2, far: 60000, exposure: 2.2 }), fog: "#0C0E13", fogDensity: 0.0006, hemi: { sky: "#2C3448", ground: "#14120F", intensity: 0.5 } }} cam={cam} dur={300} quality={q}>
          <NightSkyAir moon={moon} stars={0.3} cityGlow={0.12} />
          <CloudDeck base={900} thick={700} coverage={0.78} t={t} lights={flashes} moon={moon} seed={11} belowK={0.6} moonK={0.8} />
          <PhuLoFields t={t} glow={0} />
          <Stubble z0={20} z1={-200} />
          <GroundMist t={t} />
          <Streaks items={aaaStreaks(farGuns, t, { width: 0.6, minPx: 1.2, brightness: 4, tail: 0.05 })} max={600} />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "uyno-morning") {
    // Uy Nỗ the next morning (script-p2 line 36): grey overcast daylight over the paddies, strings of water-filled craters
    // running towards a bamboo-ringed village, low mist, no people, no smoke (nothing sourced for fires that morning).
    // Slow pan from the dike along the nearest string. Weather of 19 Dec 1972 morning is not sourced: flat, neutral overcast.
    const z0 = 6, z1 = 2;
    const cam: CamKeys = {
      // a slow rising crane off the dike (6 → 22 m) so the strings read as lines across the paddies
      from: [dikeX(z0) - 4, 6, z0 + 10],
      to: [dikeX(z1) - 2, 22, z1 + 8],
      lookFrom: [40, 0, -70],
      lookTo: [60, 0, -110],
      fov: 50,
      ease: "inout",
      sway: 0.4,
    };
    return (
      <AbsoluteFill style={{ background: "#9EA4A8" }}>
        <Stage
          look={{ bg: "#A3A9AD", fog: "#A7ACAF", fogDensity: 0.0013, near: 0.3, far: 4000, exposure: 1.7, ink: 0, ao: 0.25, aperture: 0, focus: 100, bloom: 0.08, bloomThreshold: 1.2, godRays: 0, vignette: 0.35, saturation: 0.78,
            sun: { pos: [-40, 70, -60], color: "#E2E4E6", intensity: 0.9, shadow: 160, target: [20, 0, -120] }, hemi: { sky: "#CDD2D6", ground: "#6E6858", intensity: 2.2 }, ambient: 0.1 }}
          cam={cam} dur={300} quality={q}>
          <PhuLoFields t={t} glow={0} moon={0} seed={9} />
          <Craters />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "fast") {
    // speed test: chase a placeholder bomber skimming ~150 m over billowing tops; wisps rush past, cirrus above
    const base = 8500, thick = 1900;
    const bomber = linePath([0, ALT, 6000], [Math.sin(0.26), 0, -Math.cos(0.26)], TAS);
    const cam = (tt: number): CamPose => chaseCam(bomber, tt, [-28, 9, -95], { fov: 52, lookAhead: 120, lag: 0.3 });
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={AIR_LOOK({ moon, near: 1 })} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} shake={0.3} />
          <NightSkyAir moon={moon} stars={0.7} />
          <CirrusLayer t={t} height={12800} />
          <HanoiNight t={t} moon={moon} lights={0.2} fires={FIRES} />
          <CloudDeck base={base} thick={thick} coverage={0.66} t={t} lights={fireEvents(FIRES, 0.05)} moon={moon} seed={7} />
          <CloudWisps path={bomber} t={t} spread={160} rate={14} ahead={6} maxY={ALT + 60} seed={3} near={{ camPath: (tt) => cam(tt).pos }} />
          <BoxPlane path={bomber} t={t} />
          <Contrail path={bomber} t={t} from={-60} offsets={B52_TRAILS} life={90} opacity={0.35} />
        </Stage>
      </AbsoluteFill>
    );
  }

  if (shot === "deck-low") {
    // camera skimming just above the cloud tops, fast, a 3-ship cell ahead. NOTE: the deck is raised to ~8–9.6 km here so the
    // bombers can fly at their real altitude (~10.5 km) right above it; the real cloud tops for each night are not sourced.
    const base = 8300, thick = 1900;
    const paths = cell(15, [0, ALT, 6000]);
    const camPath = linePath([500, base + thick + 60, 8600], [Math.sin(0.26), 0.012, -Math.cos(0.26)], TAS * 1.18);
    const cam = (tt: number): CamPose => {
      const p = camPath(tt);
      const tgt = paths[1](tt);
      return { pos: p, look: new THREE.Vector3(tgt.x + Math.sin(0.26) * 2500, tgt.y - 420, tgt.z - Math.cos(0.26) * 2500), fov: 50, roll: 0.03 * Math.sin(tt * 0.6) };
    };
    return (
      <AbsoluteFill style={{ background: "#000" }}>
        <Stage look={AIR_LOOK({ moon, near: 2 })} cam={DUMMY} dur={300} quality={q}>
          <PoseCam pose={cam} shake={0.25} />
          <NightSkyAir moon={moon} stars={0.7} />
          <HanoiNight t={t} moon={moon} lights={0.25} fires={FIRES} />
          <CloudDeck base={base} thick={thick} coverage={0.62} t={t} lights={fireEvents(FIRES, 0.05)} moon={moon} seed={6} />
          {paths.map((p, i) => (
            <React.Fragment key={i}>
              <BoxPlane path={p} t={t} />
              <Contrail path={p} t={t} from={-200} offsets={B52_TRAILS} life={150} seed={i + 1} opacity={0.35} />
            </React.Fragment>
          ))}
        </Stage>
      </AbsoluteFill>
    );
  }

  // "deck": small 3-ship cell over a sea of cloud, city glow through gaps
  const paths = cell(15, [0, ALT, 6000]);
  const ev = [...FLASHES, ...fireEvents(FIRES, 0.12)];
  const cam = (tt: number): CamPose => {
    const c = chaseCam(paths[1], tt + 8, [-1400, 420, -2600], { fov: 34, lookAhead: 600 });
    c.look.y -= 900; // tilt down: cloud sea fills the lower frame, cell small in the upper third
    return c;
  };
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={AIR_LOOK({ moon })} cam={DUMMY} dur={300} quality={q}>
        <PoseCam pose={cam} />
        <NightSkyAir moon={moon} stars={0.8} />
        <HanoiNight t={t + 8} moon={moon} lights={0.25} fires={FIRES} events={FLASHES} />
        <CloudDeck base={2200} thick={1800} coverage={0.78} t={t + 8} lights={ev} moon={moon} seed={1} />
        <Glows items={flashGlows(FLASHES, t + 8)} max={8} />
        {paths.map((p, i) => (
          <React.Fragment key={i}>
            <BoxPlane path={p} t={t + 8} />
            <Contrail path={p} t={t + 8} from={-200} offsets={B52_TRAILS} life={150} seed={i + 1} opacity={0.4} />
          </React.Fragment>
        ))}
      </Stage>
    </AbsoluteFill>
  );
};
