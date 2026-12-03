// Night / weather shots (illumination flares, rain, flak). Owned by the night-and-weather work.
// Sources for what is shown: episodes/b01-dien-bien-phu/sources-pending-night.md (flares "lucioles" over the camp at night,
// rains from April, Việt Minh 37 mm and 12.7 mm anti-aircraft fire against supply aircraft). No one is hit.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { ShotDef } from "./ShotsInterior";
import { Stage, CamKeys, Look, V3 } from "../../../components/battle3d/Stage";
import { skyTex } from "../../../components/battle3d/tex";
import { SpriteLightContext } from "../../../components/battle3d/sprites";
import { Flare, FlareOpts, flaresLevel, nightSkyTex, Rain, RainRipples, Puddle, WetFilm } from "../../../components/battle3d/weather";
import { Blast, Blaze, FlakBurst, SmokeColumn, Tracer } from "../../../components/battle3d/fx";
import { fbm, rng, smooth } from "../../../components/battle3d/tex";
import { InstancedGlb } from "../../../components/battle3d/dem";
import { SplatGround } from "../../../components/battle3d/ground";
import { Trooper, gaitTime } from "../../../components/battle3d/troops";
import { Sandbags, ring, Wire, Dugout } from "../../../components/battle3d/kit";
import { useQuality } from "../../../components/battle3d/quality";
import { assaultH, lineBlocked, rusherAt, tracerClear } from "./sets3d3";
import { TEX, M } from "./sets3d";
import { BaseSet2, PLANE, TRENCH_HITS } from "./sets3d2";

const HDRI_OVERCAST = "battle3d/hdri/kloofendal_overcast_puresky_1k.hdr";

// ---------------------------------------------------------------------------------------------
// a. Night assault on the hill strongpoint (13 March 1954 began 17:05 and went on into the night), lit by flares.

const lookNight = (o: Partial<Look> = {}): Look => ({
  sky: nightSkyTex(),
  bg: "#0B1018",
  fog: "#0E1420",
  fogDensity: 0.006,
  near: 0.1,
  far: 900,
  // moonless is not sourced either way: a weak cold key light so the slope still reads between flares
  sun: { pos: [-60, 90, 40], color: "#8EA4C8", intensity: 0.42, shadow: 70, target: [0, 10, -15] },
  hemi: { sky: "#3A4C6A", ground: "#0C1018", intensity: 0.38 },
  ambient: 0.04,
  exposure: 1.3,
  focus: 30,
  aperture: 0.14,
  ink: 0.2,
  inkFade: [20, 200],
  ao: 0.35,
  vignette: 0.6,
  saturation: 0.72,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.85,
  bloomThreshold: 1.2,
  godRays: 0,
  ...o,
});

const TOP: V3 = [0, 0, -32];
const TOP_Y = assaultH(0, -32);
// flares dropped over the slope: one already burning when the shot opens, two more ignite during it
const NIGHT_FLARES: (FlareOpts & { t0: number })[] = [
  { at: [-16, 72, -62], t0: -6, seed: 1, drift: [1.4, 0, 0.5] },
  { at: [20, 64, -44], t0: 1.4, seed: 2, drift: [1.2, 0, 0.4] },
  { at: [-6, 62, -26], t0: 4.2, seed: 3, drift: [1.3, 0, 0.3] },
];
// camera height from the terrain under it (never underground)
const onSlope = (x: number, z: number, up: number): V3 => [x, assaultH(x, z) + up, z];

// shells at night: none near the close camera while it is in use (cut at 150 → shells only behind the strongpoint)
export const NIGHT_BLASTS: { at: number; x: number; z: number; size: number }[] = [
  { at: 0.8, x: -8, z: -30, size: 1.1 },
  { at: 1.9, x: 9, z: -38, size: 1.0 },
  { at: 2.9, x: -12, z: -18, size: 0.9 },
  { at: 3.9, x: 7, z: -41, size: 1.1 },
  { at: 4.4, x: 15, z: -8, size: 0.8 },
  { at: 5.5, x: -6, z: -52, size: 0.8 },
  { at: 6.4, x: 12, z: -50, size: 0.75 },
];
const CLOSE_AT = 150;
const CLOSE_CAM: CamKeys = {
  from: [-4.6, TOP_Y + 1.4, -23.2],
  to: [-4.0, TOP_Y + 1.35, -23.8],
  lookFrom: [0.3, TOP_Y + 1.35, -29],
  lookTo: [0.6, TOP_Y + 1.35, -29],
  fov: 40,
  sway: 0.3,
  focus: 7,
  aperture: 0.3,
};
const segDist = (a: V3, b: V3, p: V3) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), P = new THREE.Vector3(...p);
  const d = B.clone().sub(A), u = Math.min(1, Math.max(0, P.clone().sub(A).dot(d) / d.lengthSq()));
  return A.addScaledVector(d, u).distanceTo(P);
};

/** The assault set of sets3d3 (same ground, strongpoint, figures), rebuilt for night: shells timed away from the close
 *  camera with a dimmer flash light (flash safety on a dark frame), tracers that never pass through the lens. */
const NightSet: React.FC = () => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = frame / 30;
  const lvl = flaresLevel(NIGHT_FLARES, t);
  // unlit smoke (blasts, smoke columns) would glow grey at night: dim it to the moonlight, lift it while flares burn
  const smoke = new THREE.Color(0.09, 0.1, 0.14).add(new THREE.Color(0.1, 0.085, 0.06).multiplyScalar(Math.min(1.5, lvl)));
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.13, 0.2, 0.36 + fbm(x * 0.03, z * 0.03, 3) * 0.1), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const scar = Math.max(1 - smooth(5, 14, Math.hypot(x - TOP[0], z - TOP[2])), fbm(x * 0.08, z * 0.08, 3) > 0.62 ? 0.8 : 0);
      const rock = smooth(0.3, 0.5, slope) * (1 - scar);
      return [Math.max(0, 1 - scar - rock), scar, rock];
    },
    [],
  );
  const veg = useMemo(() => {
    const r = rng(17);
    const trees: { x: number; y: number; z: number; s: number }[] = [];
    while (trees.length < Math.round(140 * q.trees)) {
      const x = (r() - 0.5) * 240, z = -140 + r() * 200;
      if (Math.abs(x) < 26 && z > -60) continue;
      trees.push({ x, y: assaultH(x, z) - 0.2, z, s: 0.7 + r() * 0.5 });
    }
    // grass, kept clear of every camera position (no blades at the lens)
    const cams: [number, number][] = [[17, 30], [15, 25], [2.5, -3], [3, -5], [-4.6, -23.2], [-4, -23.8]];
    const grass = Array.from({ length: Math.round(700 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * 60, z = -40 + r() * 70;
        return { x, y: assaultH(x, z), z, s: 0.7 + r() * 0.6 };
      })
      .filter((p) => cams.every(([cx, cz]) => Math.hypot(p.x - cx, p.z - cz) > 2.5));
    return { trees, grass };
  }, [q.trees]);
  const defenders = [-2.4, 0, 2.4].map((x, i) => ({ x, z: TOP[2] + 3.2, i }));
  const n = Math.round(10 * q.crowd);
  const rushers = Array.from({ length: n }).map((_, i) => rusherAt(i, n, t));
  const firers = [-8, -3, 4, 9].map((x, i) => ({ x, z: 6 + (i % 2), i }));
  const tracers = useMemo(() => {
    const r = rng(23);
    const out: { a: V3; b: V3; t0: number; c: string }[] = [];
    for (let k = 0; k < 90; k++) {
      const fromTop = r() < 0.55;
      const t0 = r() * 7;
      let tr: { a: V3; b: V3; t0: number; c: string };
      let sx: number, sz: number; // the man firing it
      if (fromTop) {
        const d = defenders[Math.floor(r() * defenders.length)];
        [sx, sz] = [d.x, d.z];
        tr = { a: [d.x, TOP_Y + 1.4, d.z + 0.6], b: [(r() - 0.5) * 40, assaultH(0, 10) - 1 + r() * 2, 10 + r() * 25], t0, c: "#FFB870" };
      } else {
        const f = firers[Math.floor(r() * firers.length)];
        // he holds his fire while his own men are in front of him
        if (lineBlocked(f, Array.from({ length: n }).map((_, i) => rusherAt(i, n, t0)))) continue;
        [sx, sz] = [f.x, f.z];
        tr = { a: [f.x, assaultH(f.x, f.z) + 1.4, f.z - 0.6], b: [(r() - 0.5) * 16, TOP_Y + 0.5 + r() * 3, TOP[2] + (r() - 0.5) * 8], t0, c: "#FFE6A8" };
      }
      // never through the lens of the camera in use when it flies (≥ 3.5 m clear)
      const camAt = tr.t0 * 30 >= CLOSE_AT - 10 ? CLOSE_CAM.from : tr.t0 * 30 >= 65 ? onSlope(2.5, -3, 1.4) : onSlope(17, 30, 3.2);
      if (segDist(tr.a, tr.b, camAt) < 3.5) continue;
      // no one is hit: never through a man (night 190: a round from below ended in a defender's back)
      const men: V3[] = [
        ...defenders.map((d): V3 => [d.x, TOP_Y + 0.15, d.z]),
        ...firers.map((f): V3 => [f.x, assaultH(f.x, f.z), f.z]),
        ...Array.from({ length: n }).map((_, i): V3 => { const p = rusherAt(i, n, tr.t0); return [p.x, assaultH(p.x, p.z), p.z]; }),
      ];
      if (!tracerClear(tr.a, tr.b, men.filter((m) => !(m[0] === sx && m[2] === sz)))) continue;
      out.push(tr);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);
  return (
    <SpriteLightContext.Provider value={{ smoke }}>
      <SplatGround fn={assaultH} size={[260, 260]} center={[0, -40]} segs={q.name === "high" ? [180, 180] : [90, 90]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_a")} points={veg.trees.filter((_, i) => i % 2 === 0)} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_b")} points={veg.trees.filter((_, i) => i % 2 === 1)} />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <group position={[TOP[0], TOP_Y, TOP[2]]}>
        <Sandbags path={ring(0, 0, 4.5, 16, 0)} courses={5} seed={61} />
        <Sandbags path={ring(-9, -4, 3.2, 12, 0)} courses={4} seed={62} />
        <Dugout pos={[0, 0, -2]} seed={63} />
        <Dugout pos={[-9, 0, -5]} seed={64} rotY={0.6} />
      </group>
      {[-20, -14].map((z, k) => (
        <group key={z} position={[0, assaultH(0, z), 0]}>
          <Wire a={[-22 + k * 3, z]} b={[22 - k * 2, z]} />
        </group>
      ))}
      {defenders.map((d) => (
        <Trooper key={"d" + d.i} side="french" pos={[d.x, TOP_Y + 0.15, d.z]} rotY={0} clip="Idle_Loop" t={t + d.i} seed={70 + d.i} pose="aim" shootEvery={0.45 + d.i * 0.1} />
      ))}
      {/* rifles carried across the chest while rushing (pose "port"), not slung (review 4, item 24) */}
      {rushers.map((p) => (
        <Trooper key={"r" + p.i} side="pavn" pos={[p.x, assaultH(p.x, p.z), p.z]} rotY={Math.PI} clip="Crouch_Fwd_Loop" t={gaitTime("Crouch_Fwd_Loop", t * p.v) + p.i * 0.3} seed={80 + p.i} pose="port" />
      ))}
      {firers.map((f) => (
        <Trooper key={"f" + f.i} side="pavn" pos={[f.x, assaultH(f.x, f.z), f.z]} rotY={Math.PI} clip="Idle_Loop" t={t + f.i} seed={90 + f.i} pose="aim" shootEvery={lineBlocked(f, rushers) ? undefined : 0.5 + f.i * 0.07} />
      ))}
      {tracers.map((tr, i) => (
        <Tracer key={i} a={tr.a} b={tr.b} t={t - tr.t0} color={tr.c} />
      ))}
      <SmokeColumn at={[-60, assaultH(-60, -80), -80]} t={t} height={45} width={16} seed={4} />
      <SmokeColumn at={[45, assaultH(45, -95), -95]} t={t} height={38} width={13} seed={5} dark={0.7} />
      {NIGHT_BLASTS.map((b, i) => (
        <Blast key={i} at={[b.x, assaultH(b.x, b.z), b.z]} t={t - b.at} size={b.size * 1.3} seed={100 + i} dirt="#7A6448" light={0.25} />
      ))}
      {NIGHT_FLARES.map((f, i) => (
        <Flare key={i} {...f} t={t - f.t0} power={2600} shadow={i === 1} />
      ))}
      {/* a dugout roof and brush burning after the shelling: fire and embers only */}
      <Blaze at={[-9, TOP_Y + 0.6, -37]} t={t} size={1.1} seed={1} light={1.2} />
      <Blaze at={[7, assaultH(7, -17), -17]} t={t} size={0.7} seed={2} />
    </SpriteLightContext.Provider>
  );
};

const ShotNightAssault: React.FC<{ dur: number }> = ({ dur }) => {
  const shake = (f: number) => NIGHT_BLASTS.reduce((k, b) => (f / 30 >= b.at ? Math.max(k, 0.1 * b.size * Math.exp(-(f / 30 - b.at) * 5)) : k), 0);
  const cam: CamKeys = {
    // wide: low behind the attackers' start line, the slope and the strongpoint under the flares
    from: onSlope(17, 30, 3.2),
    to: onSlope(15, 25, 3.0),
    lookFrom: [0, 30, -30],
    lookTo: [-1, 28, -32],
    fov: 50,
    sway: 0.5,
    focus: 45,
    aperture: 0.08,
    cuts: [
      // medium: from up the slope, the attackers come towards the camera (faces lit from above by the flares)
      { at: 75, cam: { from: onSlope(2.5, -3, 1.4), to: onSlope(3, -5, 1.45), lookFrom: onSlope(-3, 10, 0.9), lookTo: onSlope(-3, 8, 0.9), fov: 44, sway: 0.4, focus: 10, aperture: 0.22 } },
      // close: the defenders firing over the parapet, low and in front, off to the side of the fire lanes
      { at: CLOSE_AT, cam: CLOSE_CAM },
    ],
  };
  return (
    <AbsoluteFill>
      <Stage look={lookNight()} cam={cam} dur={dur} shake={shake}>
        <NightSet />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------
// b. April rains in a French trench: rain, puddles with ripples, wet duckboards; the men keep working.

const lookRain = (o: Partial<Look> = {}): Look => ({
  sky: skyTex("#5E676E", "#80878A", "#979A98"),
  hdri: HDRI_OVERCAST,
  envIntensity: 0.5,
  bg: "#8A9092",
  fog: "#8A9092",
  fogDensity: 0.0045,
  near: 0.15,
  far: 30000,
  sun: { pos: [-30, 60, 20], color: "#C8CED2", intensity: 0.75, shadow: 30, target: [50, 0, -89] },
  hemi: { sky: "#B8C0C6", ground: "#3A4048", intensity: 0.75 },
  ambient: 0.08,
  exposure: 0.95,
  focus: 7,
  aperture: 0.3,
  ink: 0.25,
  inkFade: [10, 60],
  ao: 0.5,
  vignette: 0.55,
  saturation: 0.6,
  bloom: 0.35,
  godRays: 0,
  ...o,
});

const FLOOR_Y = -1.3;
const PUDDLES: { x: number; w: number; seed: number }[] = [
  { x: 40.4, w: 3.0, seed: 3 },
  { x: 45.8, w: 2.6, seed: 4 },
  { x: 52.6, w: 3.6, seed: 5 },
  { x: 58.3, w: 2.8, seed: 6 },
];

const RainSet: React.FC = () => {
  const t = useCurrentFrame() / 30;
  const areas = useMemo(() => PUDDLES.map((p) => ({ x0: p.x - p.w * 0.35, x1: p.x + p.w * 0.35, z0: -89.45, z1: -88.75, y: FLOOR_Y + 0.02 })), []);
  return (
    <SpriteLightContext.Provider value={{ smoke: new THREE.Color(0.78, 0.8, 0.82) }}>
      <BaseSet2 t0={9} trench />
      {PUDDLES.map((p, i) => (
        <Puddle key={i} pos={[p.x, FLOOR_Y + 0.012, -89.1]} size={[p.w, 1.3]} seed={p.seed} env={0.25} />
      ))}
      {/* wet sheen on the duckboards (24 boards, 1 m apart, top at -1.215) and on the floor between them */}
      {Array.from({ length: 24 }).map((_, i) => (
        <WetFilm key={i} pos={[38.6 + i * 1.0, -1.2135, -89.1]} size={[0.16, 1.0]} opacity={0.55} />
      ))}
      <RainRipples t={t} areas={areas} n={140} seed={2} />
      <Rain t={t} count={42000} box={[22, 12, 22]} vel={[1.0, -9, 0.5]} len={0.45} width={0.009} opacity={0.26} color="#C4CCD2" />
    </SpriteLightContext.Provider>
  );
};

const ShotRain: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = {
    // along the trench at a man's eye height (the floor is at -1.3)
    from: [38.6, -0.15, -89.15],
    to: [40.6, -0.13, -89.05],
    lookFrom: [56, -0.5, -89.0],
    lookTo: [57, -0.4, -89.0],
    fov: 46,
    sway: 0.3,
    focus: 8,
    aperture: 0.28,
    cuts: [
      // close and low over the duckboards: ripples in the puddles, rain bouncing
      { at: 80, cam: { from: [43.6, -0.75, -89.35], to: [44.1, -0.78, -89.3], lookFrom: [46.6, -1.25, -88.95], lookTo: [47.0, -1.25, -88.95], fov: 38, sway: 0.2, focus: 3.2, aperture: 0.4 } },
      // inside the trench at shoulder height, looking back down it: the man at the ammunition box and the talker under the
      // rain (owner 2/12/2026, 2:28: the old view from above the parapet showed only a helmet poking out of the ground)
      { at: 145, cam: { from: [55.4, -0.25, -89.25], to: [55.0, -0.27, -89.2], lookFrom: [50.0, -0.75, -89.0], lookTo: [50.2, -0.75, -89.0], fov: 44, sway: 0.3, focus: 4.5, aperture: 0.28 } },
    ],
  };
  return (
    <AbsoluteFill>
      <Stage look={lookRain()} cam={cam} dur={dur} shake={(f) => TRENCH_HITS.reduce((k, h) => (f / 30 >= h ? Math.max(k, 0.1 * Math.exp(-(f / 30 - h) * 4)) : k), 0)}>
        <RainSet />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------
// c. A supply drop through anti-aircraft fire: flak puffs around the C-47, tracers rising from the hills.

const lookSky = (o: Partial<Look> = {}): Look => ({
  sky: skyTex("#7C8A96", "#B2B4AC", "#CBC7BA"),
  hdri: HDRI_OVERCAST,
  envIntensity: 0.55,
  fog: "#C2C0B6",
  fogDensity: 0.00022,
  near: 0.5,
  far: 30000,
  sun: { pos: [120, 140, 60], color: "#F0E2C8", intensity: 2.0, shadow: 120, target: [40, 0, -40] },
  hemi: { sky: "#E2DED0", ground: "#4A5E70", intensity: 0.6 },
  exposure: 1.0,
  focus: 80,
  aperture: 0.1,
  ink: 0.25,
  inkFade: [30, 400],
  ao: 0.4,
  vignette: 0.5,
  saturation: 0.78,
  bloom: 0.6,
  ...o,
});

const planeX = (t: number) => PLANE.x0 + PLANE.v * t;
export const FLAK = (() => {
  const r = rng(301);
  const out: { at: V3; tb: number; size: number; seed: number }[] = [];
  for (let tb = -2.5; tb < 7; tb += 0.28 + r() * 0.2) {
    // bursts beside, above or below the aircraft's track, never on it: the aircraft must not fly through a puff later
    // (puffs hang ~10 s). Far side (z < track) mostly, so they do not block the air-to-air camera on the near side.
    const kind = r();
    const dx = -30 + r() * 110;
    let dy: number, dz: number;
    if (kind < 0.55) {
      dy = -15 + r() * 35;
      dz = -40 - r() * 45;
    } else if (kind < 0.8) {
      dy = 22 + r() * 18;
      dz = -25 + r() * 35;
    } else {
      dy = -22 - r() * 12;
      dz = -20 + r() * 30;
    }
    out.push({ at: [planeX(tb) + dx, PLANE.y + dy, PLANE.z + dz], tb, size: 1.8 + r() * 0.9, seed: out.length + 1 });
  }
  return out;
})();
// gun sites on the valley floor and hill feet (positions approximate, schematic)
const GUNS: V3[] = [
  [-420, 0, -520],
  [-160, 0, -560],
  [240, 0, -520],
  [430, 0, -300],
  [-520, 0, -230],
];
const FLAK_TRACERS = (() => {
  const r = rng(302);
  const out: { a: V3; b: V3; t0: number }[] = [];
  for (let k = 0; k < 26; k++) {
    const g = GUNS[k % GUNS.length];
    const t0 = r() * 7;
    // aimed at a point near the aircraft's track a moment later, missing by 18–50 m
    const tt = t0 + 1.2;
    const aim: V3 = [planeX(tt) + 18 + r() * 40, PLANE.y + (r() - 0.3) * 30, PLANE.z + (r() - 0.5) * 50];
    // extend past the aim point: rounds keep climbing
    const b: V3 = [g[0] + (aim[0] - g[0]) * 1.5, g[1] + (aim[1] - g[1]) * 1.5, g[2] + (aim[2] - g[2]) * 1.5];
    for (let j = 0; j < 4; j++) out.push({ a: [g[0] + j * 0.2, g[1] + 1, g[2]], b, t0: t0 + j * 0.14 });
  }
  return out;
})();

const FlakSet: React.FC = () => {
  const t = useCurrentFrame() / 30;
  return (
    <group>
      <BaseSet2 t0={0} />
      {FLAK.map((f, i) => (
        <FlakBurst key={i} at={f.at} t={t - f.tb} size={f.size} seed={f.seed} />
      ))}
      {FLAK_TRACERS.map((tr, i) => (
        <Tracer key={i} a={tr.a} b={tr.b} t={t - tr.t0} speed={520} color="#FF9A50" width={0.3} len={16} />
      ))}
    </group>
  );
};

const ShotFlak: React.FC<{ dur: number }> = ({ dur }) => {
  const f0 = 100, t0 = f0 / 30, t1 = (dur - 1) / 30;
  const off: V3 = [-24, 7, 28];
  const cam: CamKeys = {
    // from the ground behind two men watching the drop: the aircraft crossing, puffs bursting around it
    from: [47.5, 1.55, 34.0],
    to: [46.8, 1.5, 33.3],
    lookFrom: [planeX(0.9), PLANE.y + 2, PLANE.z],
    lookTo: [planeX(t0 - 0.2), PLANE.y + 4, PLANE.z],
    fov: 36,
    sway: 0.3,
    focus: 120,
    aperture: 0.06,
    cuts: [
      // alongside the aircraft at its speed (air-to-air): the flak passes, the canopies open behind
      {
        at: f0,
        cam: {
          from: [planeX(t0) + off[0], PLANE.y + off[1], PLANE.z + off[2]],
          to: [planeX(t1) + off[0], PLANE.y + off[1], PLANE.z + off[2]],
          lookFrom: [planeX(t0) + 4, PLANE.y - 1, PLANE.z],
          lookTo: [planeX(t1) + 4, PLANE.y - 1, PLANE.z],
          ease: "linear",
          sway: 0.15,
          fov: 48,
          focus: 38,
          aperture: 0.08,
        },
      },
    ],
  };
  return (
    <AbsoluteFill>
      <Stage look={lookSky()} cam={cam} dur={dur}>
        <FlakSet />
      </Stage>
    </AbsoluteFill>
  );
};

export const NIGHT_SHOTS: Record<string, ShotDef> = {
  night: { C: ShotNightAssault, dur: 210 },
  rain: { C: ShotRain, dur: 210 },
  flak: { C: ShotFlak, dur: 210 },
};
