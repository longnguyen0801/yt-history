// Builder C sets for b03 Part 1 (the 56-day siege inserts). 1 unit = 1 m. Reuses the b01 prototype pieces (assault slope
// `assaultH`, `tracerClear`/`lineBlocked`, FrenchHQSet, the Copernicus DEM) with new layouts, light and moments.
// Sources (episodes/b01-dien-bien-phu/sources.md): T1 Him Lam 13/3, W1 flares, T3 Bản Kéo (two accounts), G3, T5 east hills
// 30/3, U1/U2/U5/U9 dress and rifles, T13 trenches across the airstrip from the west (April), W2 rain, G7 PSP strip,
// T9 mine under A1 6/5 (hour and charge disputed: not shown), G5 A1 = Éliane 2, T10 command post 7/5, I1–I5 interior.
// Nobody is hit. No flags, no moon, no stars, no digging tools (no U row), no trucks.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { Look, V3 } from "../../../../components/battle3d/Stage";
import { fbm, rng, smooth, pspTex, shade } from "../../../../components/battle3d/tex";
import { SpriteCloud, SpriteLightContext, Particle } from "../../../../components/battle3d/sprites";
import { FlareOpts, flareLevel, flarePos, flaresLevel, RainRipples } from "../../../../components/battle3d/weather";
import { Blaze, SmokeColumn, Tracer } from "../../../../components/battle3d/fx";
import { InstancedGlb, DemTerrain } from "../../../../components/battle3d/dem";
import { SplatGround } from "../../../../components/battle3d/ground";
import { Trooper, gaitTime, shotTimes, trooperGun } from "../../../../components/battle3d/troops";
import { Sandbags, ring, Wire, Dugout } from "../../../../components/battle3d/kit";
import { PbrMat, useTexSet } from "../../../../components/battle3d/assets";
import { useQuality } from "../../../../components/battle3d/quality";
import { assaultH, lineBlocked, tracerClear } from "../../../b01/demo/sets3d3";
import { TEX, M } from "../../../b01/demo/sets3d";
import { DemValley, FLOOR, useDbpDem } from "../../../b01/demo/DemValley";
import { kneelT } from "../../../b01/demo/sets3d2";

export const LAYER_FX = 2;
// (render-memory rule, INBOX 4/12 18:05) every array/object prop that a child memoises on is a module constant
const GTEX = { grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock };
const SF_SIZE: [number, number] = [280, 280], SF_CENTER: [number, number] = [0, -40];
const SF_SEGS_H: [number, number] = [220, 220], SF_SEGS_S: [number, number] = [130, 130];
const HL_RING1 = ring(0, 0, 4.5, 16, 0), HL_RING2 = ring(-9, -4, 3.2, 12, 0);
const HL_RING1_SEG = HL_RING1.slice(0, -1).map((p, i) => [p, HL_RING1[i + 1]] as [[number, number], [number, number]]);
export const EAST_WALL_Z = -21.2;
const EAST_WALL: { a: [number, number]; b: [number, number] }[] = [
  { a: [-7.5, EAST_WALL_Z], b: [-3.4, EAST_WALL_Z] },
  { a: [-3.6, EAST_WALL_Z], b: [0.9, EAST_WALL_Z] },
  { a: [0.7, EAST_WALL_Z], b: [5.5, EAST_WALL_Z] },
];
const NO_MIST: number[] = [];
// (QA r2) no tracer rounds in any shot: tracer ammunition for the MAS-36 has no source row (R9); muzzle flashes stay
const NO_ROUNDS: unknown[] = [];
const KN_G = { size: [240, 240] as [number, number], c: [0, 0] as [number, number], segH: [300, 300] as [number, number], segS: [220, 220] as [number, number] };
const sm = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
/** a round passes the lens: within 3.5 m of it, unless it starts beside the lens and flies away from it (the shooter
 *  in an over-the-shoulder shot: his rounds leave the frame centre, never cross the lens) */
const lensHit = (a: V3, b: V3, c: V3) => {
  if (segDist(a, b, c) >= 3.5) return false;
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e = [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
  const away = d[0] * e[0] + d[1] * e[1] + d[2] * e[2] > 0;
  const startD = Math.hypot(e[0], e[1], e[2]);
  return !(away && startD > 1.5);
};
const segDist = (a: V3, b: V3, p: V3) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), P = new THREE.Vector3(...p);
  const d = B.clone().sub(A), u = Math.min(1, Math.max(0, P.clone().sub(A).dot(d) / d.lengthSq()));
  return A.addScaledVector(d, u).distanceTo(P);
};

// =============================================================================================
// Looks
/** Night with parachute flares (no moon, no stars: b01 rule). A weak cold fill only so the slope reads between flares. */
/** weather.tsx nightSkyTex with the cloud bands wrapped across the panorama seam (the engine one drew a straight vertical
 *  seam where an ellipse crossed u = 0/1). No moon, no stars. */
let nightSkyC: THREE.Texture | null = null;
export const nightSkyTexC = () => {
  if (nightSkyC) return nightSkyC;
  const W = 2048, H = 1024, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  // darker than the engine's sky: the night shots run at a high exposure so the ground reads (R3), the sky must not
  grd.addColorStop(0, "#04060B");
  grd.addColorStop(0.36, "#080D16");
  grd.addColorStop(0.5, "#111826");
  grd.addColorStop(1, "#0B0F16");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = rng(808);
  for (let k = 0; k < 40; k++) {
    const cx = r() * W, cy = 260 + r() * 230, sc = 0.6 + r() * 1.6;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = r() < 0.5 ? "#05080C" : "#151B28";
      g.globalAlpha = 0.1 + r() * 0.14;
      const ex = cx + (r() - 0.5) * 260 * sc, ey = cy + (r() - 0.5) * 24 * sc, rx = (60 + r() * 140) * sc, ry = (10 + r() * 16) * sc;
      for (const off of [-W, 0, W]) {
        g.beginPath();
        g.ellipse(ex + off, ey, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  nightSkyC = t;
  return t;
};
/** tex.ts skyTex with its cloud ellipses wrapped across the panorama seam (the engine one shows a vertical seam) */
const skyCache = new Map<string, THREE.Texture>();
export const skyTexC = (top: string, mid: string, horizon: string, cloud = "#F4EEE0", n = 26) => {
  const key = [top, mid, horizon, cloud, n].join();
  const hit = skyCache.get(key);
  if (hit) return hit;
  const W = 2048, H = 1024, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, top);
  grd.addColorStop(0.38, mid);
  grd.addColorStop(0.5, horizon);
  grd.addColorStop(1, horizon);
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = rng(91);
  for (let k = 0; k < n; k++) {
    const cx = r() * W, cy = 330 + r() * 150, sc = 0.6 + r() * 1.4;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = cloud;
      g.globalAlpha = 0.18 + r() * 0.25;
      const ex = cx + (r() - 0.5) * 260 * sc, ey = cy + (r() - 0.5) * 20 * sc, rx = (60 + r() * 120) * sc, ry = (8 + r() * 14) * sc;
      for (const off of [-W, 0, W]) {
        g.beginPath();
        g.ellipse(ex + off, ey, rx, ry, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  skyCache.set(key, t);
  return t;
};
export const lookNightC = (o: Partial<Look> = {}): Look => ({
  sky: nightSkyTexC(),
  bg: "#0B1018",
  fog: "#0E1420",
  fogDensity: 0.005,
  near: 0.1,
  far: 1200,
  sun: { pos: [70, 90, 30], color: "#8EA4C8", intensity: 0.5, shadow: 70, target: [0, 10, -15] },
  hemi: { sky: "#3A4C6A", ground: "#0C1018", intensity: 0.5 },
  ambient: 0.05,
  exposure: 1.5,
  focus: 30,
  aperture: 0.12,
  ink: 0.2,
  inkFade: [20, 200],
  ao: 0.3,
  vignette: 0.55,
  saturation: 0.72,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.8,
  bloomThreshold: 1.2,
  godRays: 0,
  ...o,
});
/** Dusk, 30 March (attack from 18:00): low warm sun, cool sky; daytime limits (godRays 0, bloom ≤ 0.2, fog ≤ 0.0015). */
export const lookDuskC = (o: Partial<Look> = {}): Look => ({
  sky: skyTexC("#4E6684", "#C9A988", "#E8C49A", "#F0D8B8"),
  hdri: "battle3d/hdri/kloofendal_misty_morning_puresky_2k.hdr",
  envIntensity: 0.4,
  fog: "#C8AC90",
  fogDensity: 0.0014,
  near: 0.1,
  far: 3000,
  sun: { pos: [-150, 30, -60], color: "#FFB27A", intensity: 2.3, shadow: 70, target: [0, 8, -10] },
  hemi: { sky: "#C8B8A8", ground: "#4A4E58", intensity: 0.75 },
  exposure: 1.05,
  focus: 25,
  aperture: 0.12,
  ink: 0.22,
  inkFade: [25, 250],
  ao: 0.45,
  vignette: 0.5,
  saturation: 0.85,
  bloom: 0.2,
  godRays: 0,
  ...o,
});

// =============================================================================================
// 1. Assault slope (prototype ground `assaultH`), parametric: night (Him Lam) or dusk (eastern hill).
export type Rusher = { x: number; z: number; i: number; v: number; ry?: number };
export type Defender = { x: number; z: number; seed: number; every: number; kit?: boolean; pitch?: number };
const TOP: V3 = [0, 0, -32];
export const TOP_Y = assaultH(TOP[0], TOP[2]);
/** a defender's feet: on the strongpoint top (Him Lam) or on the brow behind the east parapet */
const defY = (d: { x: number; z: number }) => (d.z > -24 ? assaultH(d.x, d.z) + 0.15 : TOP_Y + 0.15);

/** an earth bank in front of a low camera: a ridge of height h along a line through (x, z) */
export type Bank = { x: number; z: number; len: number; rot: number; h: number };
export const bankBump = (b: Bank | undefined, x: number, z: number) => {
  if (!b) return 0;
  const dx = x - b.x, dz = z - b.z, c = Math.cos(b.rot), s = Math.sin(b.rot);
  const along = dx * c + dz * s, across = -dx * s + dz * c;
  const w = 1 - smooth(b.len * 0.35, b.len * 0.5, Math.abs(along));
  return b.h * Math.exp(-((across / 0.9) ** 2)) * w * (0.85 + 0.3 * fbm(x * 0.6, z * 0.6, 5));
};

export const SlopeFight: React.FC<{
  t: number;
  variant: "himlam" | "east";
  night?: boolean;
  flares?: (FlareOpts & { t0: number })[];
  rushers: (t: number) => Rusher[];
  defenders: Defender[];
  firers?: { x: number; z: number; seed: number }[];
  blasts?: { at: number; x: number; z: number; size: number }[];
  /** lens positions: no tracer within 3.5 m, no grass within 2.5 m */
  cams: V3[];
  bank?: Bank;
  /** seconds window over which defenders' rounds are computed */
  span: [number, number];
  /** tracer width/length (m): wider for far cameras so the rounds read */
  tracer?: [number, number];
  /** grass clumps close to the lens (soft foreground crossing the frame), swaying */
  fg?: V3[];
  /** flare glow scale (smaller, softer halos on high-exposure night shots) */
  flareGlow?: number;
  /** scale of the flares' light (night pools rather than flat daylight) */
  flarePower?: number;
}> = ({ t, variant, night, flares = [], rushers, defenders, firers = [], blasts = [], cams, bank, span, tracer = [0.07, 7], fg = [], flareGlow = 1, flarePower = 1 }) => {
  const q = useQuality();
  const lvl = flaresLevel(flares, t);
  const smoke = new THREE.Color(0.09, 0.1, 0.14).add(new THREE.Color(0.1, 0.085, 0.06).multiplyScalar(Math.min(1.5, lvl)));
  const hfn = useMemo(() => (x: number, z: number) => assaultH(x, z) + bankBump(bank, x, z), [bank]);
  const tint = useMemo(
    () => (x: number, z: number) => new THREE.Color().setHSL(variant === "east" ? 0.11 : 0.13, 0.2, (night ? 0.08 : 0.36) + fbm(x * 0.03, z * 0.03, 3) * 0.1),
    [variant, night],
  );
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const scar = Math.max(1 - smooth(5, 14, Math.hypot(x - TOP[0], z - TOP[2])), fbm(x * 0.08, z * 0.08, variant === "east" ? 9 : 3) > 0.6 ? 0.85 : 0);
      const b = bank ? Math.min(1, bankBump(bank, x, z) / (bank.h * 0.5)) : 0;
      const rock = smooth(0.3, 0.5, slope) * (1 - scar);
      const dirt = Math.max(scar, b * 0.7);
      return [Math.max(0, 1 - dirt - rock), dirt, rock];
    },
    [bank, variant],
  );
  const veg = useMemo(() => {
    const r = rng(variant === "east" ? 41 : 17);
    const trees: { x: number; y: number; z: number; s: number }[] = [];
    while (trees.length < Math.round(150 * q.trees)) {
      const x = (r() - 0.5) * 260, z = -150 + r() * 210;
      if (Math.abs(x) < 28 && z > -62) continue;
      if (cams.some((c) => Math.hypot(c[0] - x, c[2] - z) < 9)) continue;
      trees.push({ x, y: assaultH(x, z) - 0.2, z, s: 0.7 + r() * 0.5 });
    }
    const grass = Array.from({ length: Math.round(900 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * 70, z = -40 + r() * 75;
        return { x, y: hfn(x, z), z, s: 0.7 + r() * 0.6 };
      })
      .filter((p) => cams.every((c) => Math.hypot(p.x - c[0], p.z - c[2]) > 2.5));
    return { treesA: trees.filter((_, i) => i % 3 !== 2), treesB: trees.filter((_, i) => i % 3 === 2).map((p) => ({ ...p, s: p.s * 0.8 })), grass };
  }, [q.trees, variant, cams, hfn]);
  const ru = rushers(t);
  const fgPts = useMemo(() => fg.map((g) => [{ x: 0, y: 0, z: 0, s: g[1] }]), [fg]);
  // rounds: one tracer per shot actually fired (the muzzle flash and the round match), aimed down the slope beside the
  // attackers, never through anyone (tracerClear 1.8 m), never past a lens (3.5 m)
  const rounds = useMemo(() => {
    const out: { a: V3; b: V3; t0: number; c: string }[] = [];
    const r = rng(variant === "east" ? 91 : 23);
    for (const d of defenders) {
      const kind = trooperGun("french", d.seed);
      for (const ts of shotTimes(kind, d.every, d.seed, span[0], span[1])) {
        const a: V3 = [d.x - 0.03, defY(d) + 1.38, d.z + 1.05];
        const tg = rushers(ts);
        const aim = tg[Math.floor(r() * tg.length)];
        if (!aim) continue;
        // a miss that falls SHORT: the round strikes the slope 3–6 m uphill of the man and 1–3 m to his side, so its path
        // never reaches him or anyone behind him
        const side = r() < 0.5 ? -1 : 1;
        const bx = aim.x + side * (1 + r() * 2), bz = aim.z - (3 + r() * 3);
        const ext: V3 = [bx, assaultH(bx, bz) + 0.05, bz];
        const men: V3[] = tg.map((p): V3 => [p.x, assaultH(p.x, p.z), p.z]);
        if (!tracerClear(a, ext, men)) continue;
        if (cams.some((c) => lensHit(a, ext, c))) continue;
        out.push({ a, b: ext, t0: ts, c: "#FFB870" });
      }
    }
    for (const f of firers) {
      const kind = trooperGun("pavn", f.seed);
      for (const ts of shotTimes(kind, 1.3, f.seed, span[0], span[1])) {
        if (lineBlocked(f, rushers(ts))) continue;
        const a: V3 = [f.x, assaultH(f.x, f.z) + 1.4, f.z - 0.9];
        const b: V3 = [(r() - 0.5) * 12, TOP_Y + 1.4 + r() * 2.5, TOP[2] + 3 + (r() - 0.5) * 3];
        const men: V3[] = [...rushers(ts).map((p): V3 => [p.x, assaultH(p.x, p.z), p.z]), ...defenders.map((d): V3 => [d.x, defY(d), d.z])];
        if (!tracerClear(a, b, men)) continue;
        if (cams.some((c) => lensHit(a, b, c))) continue;
        out.push({ a, b, t0: ts, c: "#FFE6A8" });
      }
    }
    return out;
  }, [defenders, firers, rushers, span, cams, variant]);
  // muzzle flashes must not appear while a comrade is in front (the Trooper flash follows shootEvery)
  const inner = (
    <>
      <SplatGround fn={hfn} size={SF_SIZE} center={SF_CENTER} segs={q.name === "high" ? SF_SEGS_H : SF_SEGS_S} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      <InstancedGlb tint="#4E8A4A" file={M("tree_broadleaf_a")} points={veg.treesA} />
      <InstancedGlb tint="#2E8A3E" file={M("tree_broadleaf_a")} points={veg.treesB} />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <group position={[TOP[0], TOP_Y, TOP[2]]}>
        {variant === "himlam" ? (
          <>
            {/* (QA r2) pillow bags in the ring the close cut looks at (box bags read as cardboard, error #33) */}
            {HL_RING1_SEG.map((g, i) => (
              <BagWall key={"hr" + i} a={g[0]} b={g[1]} courses={6} seed={61 + i} color="#B4A27A" />
            ))}
            <Sandbags path={HL_RING2} courses={4} seed={62} />
            <Dugout pos={[0, 0, -2]} seed={63} />
            <Dugout pos={[-9, 0, -5]} seed={64} rotY={0.6} />
          </>
        ) : (
          <>
            {/* a parapet across the crest, pillow bags (bug 33), shoulder-low so the riflemen fire over it (bug 46) */}

            <Dugout pos={[-2.5, 0, -2.5]} seed={165} w={5} />
            <Dugout pos={[4.5, 0, -4]} seed={166} rotY={-0.4} />
          </>
        )}
      </group>
      {/* east hill (round 1): the riflemen's parapet stands on the BROW (z −21.2), where the slope starts to fall, so a
          camera behind it can see down the slope (from the flat top the brow hid the attackers); pillow bags in short
          straight runs, each set on its own ground height */}
      {variant === "east"
        ? EAST_WALL.map((w, i) => (
            <group key={"ew" + i} position={[0, assaultH((w.a[0] + w.b[0]) / 2, w.a[1]) - 0.12, 0]}>
              <BagWall a={w.a} b={w.b} courses={5} seed={161 + i} color="#B4A07A" />
            </group>
          ))
        : null}
      {(variant === "himlam" ? [-20, -14] : []).map((z, k) => (
        <group key={z} position={[0, assaultH(0, z), 0]}>
          <Wire a={[-22 + k * 3, z]} b={[22 - k * 2, z]} />
        </group>
      ))}
      {defenders.map((d, k) => (
        d.pitch ? (
          // (QA r2) aiming DOWN the slope: the figure is pitched forward about the hips so the rifle's sight line meets the
          // attackers below (the engine "aim" pose holds the rifle level in the body frame); feet stay behind the parapet
          <group key={"d" + k} position={[d.x, defY(d) + 0.95 - 0.03, d.z]} rotation={[d.pitch, 0, 0]}>
            <Trooper side="french" pos={[0, -0.95, 0]} rotY={0} clip="Idle_Loop" t={t} seed={d.seed} pose="aim" shootEvery={d.every} kit={d.kit ?? true} />
          </group>
        ) : (
          <Trooper key={"d" + k} side="french" pos={[d.x, defY(d), d.z]} rotY={0} clip="Idle_Loop" t={t} seed={d.seed} pose="aim" shootEvery={d.every} kit={d.kit ?? true} />
        )
      ))}
      {/* rifles across the chest while rushing (pose "port"), never empty-handed (bug 44) */}
      {ru.map((p) => (
        <Trooper key={"r" + p.i} side="pavn" pos={[p.x, assaultH(p.x, p.z), p.z]} rotY={p.ry ?? Math.PI} clip="Crouch_Fwd_Loop" t={gaitTime("Crouch_Fwd_Loop", t * p.v) + p.i * 0.3} seed={80 + p.i} pose="port" />
      ))}
      {firers.map((f) => (
        <Trooper key={"f" + f.seed} side="pavn" pos={[f.x, assaultH(f.x, f.z), f.z]} rotY={Math.PI} clip="Idle_Loop" t={t} seed={f.seed} pose="aim" shootEvery={lineBlocked(f, ru) ? undefined : 1.3} />
      ))}
      {(NO_ROUNDS as typeof rounds).map((tr, i) => (
        <Tracer key={i} a={tr.a} b={tr.b} t={t - tr.t0} color={tr.c} width={tracer[0]} len={tracer[1]} speed={200} />
      ))}
      <SmokeColumn at={[-60, assaultH(-60, -80), -80]} t={t} height={45} width={16} seed={4} />
      <SmokeColumn at={[45, assaultH(45, -95), -95]} t={t} height={38} width={13} seed={5} dark={0.7} />
      {blasts.map((b, i) => (
        <BlastSoft key={i} at={[b.x, assaultH(b.x, b.z), b.z]} t={t - b.at} size={b.size * 1.3} seed={100 + i} dirt="#7A6448" light={night ? 0.25 : 0.6} />
      ))}
      {flares.map((f, i) => (
        <FlareC key={i} {...f} t={t - f.t0} power={(i === 2 ? 2300 : 1900) * flarePower} shadow={i === 0} glowK={flareGlow} />
      ))}
      {night ? <Blaze at={[-9, TOP_Y + 0.6, -37]} t={t} size={1.1} seed={1} light={1.2} /> : null}
      {fg.map((g, i) => (
        <group key={"fg" + i} position={[g[0], hfn(g[0], g[2]) - 0.05, g[2]]} rotation={[Math.sin(t * 1.9 + i) * 0.07, i * 1.3, Math.sin(t * 2.3 + i * 2) * 0.1]}>
          <InstancedGlb file={M("grass_tuft")} points={fgPts[i]} tint={night ? "#6E7458" : "#9EA474"} />
        </group>
      ))}
    </>
  );
  return night ? <SpriteLightContext.Provider value={{ smoke }}>{inner}</SpriteLightContext.Provider> : <group>{inner}</group>;
};

/** sandbag wall from a to b: soft pillow-shaped hessian bags (copy of sets3d4 BagWall, not exported there) */
export const BagWall: React.FC<{ a: [number, number]; b: [number, number]; courses: number; seed: number; color?: string; y0?: number; plain?: boolean }> = ({ a, b, courses, seed, color = "#B09C74", y0 = 0, plain = false }) => {
  const hes = useTexSet({ map: "battle3d/tex/hessian_230/diff_1k.jpg", normal: "battle3d/tex/hessian_230/nor_gl_1k.jpg" }, 1);
  const mesh = useMemo(() => {
    const r = rng(seed);
    const g = new THREE.SphereGeometry(1, 18, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = Math.max(-0.72, Math.min(0.72, p.getY(i)));
      p.setXYZ(i, Math.sign(p.getX(i)) * Math.pow(Math.abs(p.getX(i)), 0.6) * 0.31, y * 0.135, Math.sign(p.getZ(i)) * Math.pow(Math.abs(p.getZ(i)), 0.7) * 0.18);
    }
    g.computeVertexNormals();
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const n = Math.max(1, Math.round(len / 0.55));
    const mats: THREE.Matrix4[] = [], cols: THREE.Color[] = [];
    const o = new THREE.Object3D();
    for (let c = 0; c < courses; c++)
      for (let i = 0; i <= n; i++) {
        const t = (i + (c % 2) * 0.5) / n;
        if (t > 1.0001) continue;
        o.position.set(a[0] + (b[0] - a[0]) * t + (r() - 0.5) * 0.03, y0 + 0.1 + c * 0.19 + (r() - 0.5) * 0.015, a[1] + (b[1] - a[1]) * t + (r() - 0.5) * 0.03);
        o.rotation.set((r() - 0.5) * 0.08, -ang + (r() - 0.5) * 0.1, (r() - 0.5) * 0.08);
        o.scale.set(0.95 + r() * 0.1, 0.9 + r() * 0.2, 0.95 + r() * 0.1);
        o.updateMatrix();
        mats.push(o.matrix.clone());
        cols.push(shade(color, plain ? 0.9 + r() * 0.15 : 0.8 + r() * 0.3));
      }
    // white material: the instance colour carries the hue (setColorAt multiplies)
    // plain: no hessian weave map (read as 'woven cheese wheels' in close-ups, QA r2), only the normal map, faint
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial(plain ? { normalMap: hes.normal ?? null, normalScale: new THREE.Vector2(0.35, 0.35), roughness: 1 } : { map: hes.map, normalMap: hes.normal ?? null, roughness: 1 }), mats.length);
    mats.forEach((mx, i) => {
      m.setMatrixAt(i, mx);
      m.setColorAt(i, cols[i]);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [a, b, courses, seed, color, y0, hes, plain]);
  return <primitive object={mesh} />;
};

// =============================================================================================
// 2. A Việt Minh communication trench cut across the PSP airstrip from the west (T13, G7), April rain (W2).
// Local frame: strip runs north–south along z (x ∈ [-15, 15], west = -x); the trench runs along x at z = 0 from the
// west up to the sap head at x = SAP_HEAD. Floor at -1.45 m, rainwater in the bottom.
export const SAP_HEAD = 6.5;
export const SAP_FLOOR = -1.6;
const SAP_W = 0.5; // half width
const SAP_LIP = SAP_W + 0.02;
const SAP_G = {
  size: [600, 300] as [number, number], cN: [0, 150 + SAP_LIP] as [number, number], cS: [0, -150 - SAP_LIP] as [number, number],
  segH: [160, 90] as [number, number], segS: [100, 60] as [number, number],
  sizeE: [300 - 6.5, SAP_LIP * 2 + 0.02] as [number, number], cE: [6.5 + (300 - 6.5) / 2, 0] as [number, number], segE: [60, 2] as [number, number],
  sizeW: [240, SAP_LIP * 2 + 0.02] as [number, number], cW: [-180, 0] as [number, number], segW: [40, 2] as [number, number],
};
const SAP_RIPPLES = [{ x0: -26, x1: 6.5 - 0.3, z0: -0.35, z1: 0.35, y: -1.6 + 0.04 }];
const SAP_RING = ring(0, 0, 5, 16, 0);
const SAP_RAIN_BOX: V3 = [22, 12, 22], SAP_RAIN_VEL: V3 = [1.2, -9, 0.4];
const SAP_POOLS: [number, number, number, number, number][] = (() => {
  const r = rng(61);
  return Array.from({ length: 26 }).map(() => [-28 + r() * 33, (r() - 0.5) * 0.4, 0.4 + r() * 0.9, 0.18 + r() * 0.2, (r() - 0.5) * 0.4] as [number, number, number, number, number]);
})();
const SAP_CLODS = (() => {
  const r = rng(62);
  return Array.from({ length: 60 }).map(() => {
    const side = r() < 0.5 ? -1 : 1;
    return { p: [-30 + r() * 35, -1.6 + 0.04, side * (0.36 + r() * 0.1)] as V3, r: [r() * 3, r() * 3, r() * 3] as V3, s: [0.09 + r() * 0.12, 0.05 + r() * 0.07, 0.08 + r() * 0.1] as V3 };
  });
})();
// the plate being passed down into the trench: from the kneeling man on the north lip to the man standing in the trench
const SAP_PLATE_A: V3 = [-4.35, 0.46, 1.62], SAP_PLATE_B: V3 = [-1.85, -0.62, 0.05];
const plateFrame = (() => {
  const a = new THREE.Vector3(...SAP_PLATE_A), b = new THREE.Vector3(...SAP_PLATE_B);
  const z = b.clone().sub(a).normalize();
  const x = new THREE.Vector3(0, 1, 0).cross(z).normalize();
  const y = z.clone().cross(x).normalize();
  const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const at = (u: number, w: number) => mid.clone().addScaledVector(z, u).addScaledVector(x, w).addScaledVector(y, 0.012).toArray() as V3;
  // palms on the top face: 0.25 m in from each end, either side of the centre line
  return { q, mid: mid.toArray() as V3, aL: at(-1.3, 0.13), aR: at(-1.3, -0.13), bL: at(1.25, -0.13), bR: at(1.25, 0.13) };
})();
/** earth wall of the trench: a strip of quads from the lip down to the floor, roughened */
/** a plane whose UVs are in units of `m` metres (texture repeat = 1 then tiles every m metres) */
const metricPlane = (w: number, h: number, m: number) => {
  const g = new THREE.PlaneGeometry(w, h, 1, 1);
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / m, (uv.getY(i) * h) / m);
  return g;
};
const TrenchWall: React.FC<{ x0: number; x1: number; z: number; face: 1 | -1; seed: number }> = ({ x0, x1, z, face, seed }) => {
  const geo = useMemo(() => {
    const nx = Math.max(4, Math.round((x1 - x0) * 6)), ny = 8;
    const g = new THREE.PlaneGeometry(x1 - x0, -SAP_FLOOR, nx, ny);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + (x0 + x1) / 2, y = p.getY(i) + SAP_FLOOR / 2;
      // slight batter (wider at the top) and lumps of cut earth
      const k = (y - SAP_FLOOR) / -SAP_FLOOR;
      // (QA r2) rough cut earth: big lumps and slumps, fine clods
      const lump = (fbm(x * 0.6, y * 1.1, seed + 9) - 0.5) * 0.28 + (fbm(x * 1.7, y * 2.3, seed) - 0.5) * 0.16 + (fbm(x * 5, y * 6, seed + 3) - 0.5) * 0.05;
      p.setXYZ(i, x, y, (0.06 * k + lump) * -face);
    }
    // planar UVs in metres: the mud texture repeats every 2 m (was stretched over the 66 m wall)
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / 2, p.getY(i) / 2);
    // the north wall (face -1) looks toward -z: reverse the triangles' winding instead of turning it (keeps x in place)
    if (face === -1 && g.index) {
      const ix = g.index.array as Uint16Array | Uint32Array;
      for (let i = 0; i < ix.length; i += 3) {
        const tmp = ix[i + 1];
        ix[i + 1] = ix[i + 2];
        ix[i + 2] = tmp;
      }
      g.index.needsUpdate = true;
    }
    g.computeVertexNormals();
    return g;
  }, [x0, x1, face, seed]);
  return (
    <mesh geometry={geo} position={[0, 0, z]} receiveShadow castShadow>
      <PbrMat set={TEX.mud} repeat={1} color="#E8D2B0" />
    </mesh>
  );
};
/** one pierced steel plate (PSP, Marston mat ~3.05 × 0.38 m) */
const pspMat = (() => {
  let m: THREE.MeshStandardMaterial | null = null;
  return () => {
    if (m) return m;
    const tx = pspTex([1, 1]).clone();
    tx.needsUpdate = true;
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set(0.4, 3.4);
    m = new THREE.MeshStandardMaterial({ map: tx, color: "#C8C6BC", roughness: 0.75, metalness: 0.08 });
    return m;
  };
})();
const Plate: React.FC<{ pos: V3; rot: V3 }> = ({ pos, rot }) => (
  <mesh position={pos} rotation={rot} castShadow receiveShadow material={pspMat()}>
    <boxGeometry args={[0.38, 0.02, 3.05]} />
  </mesh>
);

export const SapSet: React.FC<{ t: number; cams: V3[] }> = ({ t, cams }) => {
  const q = useQuality();
  // ground with the trench cut out: two patches (north and south of the trench) and one east of the sap head
  // spoil thrown up along the north lip of the cut (a low ridge west of the strip), otherwise flat valley floor
  const gfn = useMemo(
    () => (x: number, z: number) =>
      (fbm(x * 0.02, z * 0.02, 4) - 0.5) * 0.5 * smooth(18, 40, Math.abs(x)) + (x < -15.5 ? 0.35 * Math.exp(-(((z - 1.5) / 0.7) ** 2)) * (0.7 + 0.6 * fbm(x * 0.5, z, 6)) * smooth(-15.5, -17.5, x) : 0),
    [],
  );
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.1, 0.2, 0.3 + fbm(x * 0.05, z * 0.05, 3) * 0.1), []);
  const splat = useMemo(
    () => (x: number, z: number): [number, number, number] => {
      // spoil thrown up along both lips and bare churned earth where the plates were lifted
      const lip = 1 - smooth(1.2, 3.0, Math.abs(z));
      const strip = 1 - smooth(14.5, 16, Math.abs(x));
      const d = Math.max(lip, strip * 0.6, fbm(x * 0.07, z * 0.07, 2) > 0.62 ? 0.7 : 0);
      return [1 - d, d, 0];
    },
    [],
  );
  const psp = useMemo(() => {
    const tx = pspTex([5, 60]).clone();
    tx.needsUpdate = true;
    return tx;
  }, []);
  const grass = useMemo(() => {
    const r = rng(55);
    return Array.from({ length: Math.round(500 * q.trees) })
      .map(() => {
        const x = -60 + r() * 120, z = (r() - 0.5) * 80;
        return { x, y: gfn(x, z), z, s: 0.6 + r() * 0.5 };
      })
      .filter((p) => Math.abs(p.x) > 16.5 && Math.abs(p.z) > 1.4 && cams.every((c) => Math.hypot(p.x - c[0], p.z - c[2]) > 3));
  }, [q.trees, gfn, cams]);
  const lip = SAP_W + 0.02;
  const floorGeo = useMemo(() => metricPlane(SAP_HEAD + 60, (SAP_W + 0.02) * 2, 2), []);
  // the plates prised up from the cut, stacked and leaning on the north lip; one being lifted at the edge of the cut
  const stack = useMemo(() => {
    const r = rng(9);
    // a pile of plates prised up from the cut, on the spoil by the north lip, and three leaning on it (faces to the trench)
    const pile = Array.from({ length: 7 }).map((_, i) => ({ pos: [-9.6 + (r() - 0.5) * 0.25, 0.08 + i * 0.026, 1.55 + (r() - 0.5) * 0.12] as V3, rot: [0, Math.PI / 2 + (r() - 0.5) * 0.12, 0] as V3 }));
    const lean = [0, 1, 2].map((i) => ({ pos: [-7.4 + i * 0.5, 0.2, 1.32 + i * 0.03] as V3, rot: [-0.62 + i * 0.08, Math.PI / 2 + (r() - 0.5) * 0.06, 0] as V3 }));
    return [...pile, ...lean];
  }, []);
  // men (bộ đội): one at the sap head on his knees, two moving down the trench (one crouched, toward the lens), one kneeling
  // on the strip at the edge of the cut with both hands on a plate he has prised up (hands on the plate, no tool: no source)
  const pA = useMemo(() => ({ l: React.createRef<THREE.Group>(), r: React.createRef<THREE.Group>() }), []);
  const pB = useMemo(() => ({ l: React.createRef<THREE.Group>(), r: React.createRef<THREE.Group>() }), []);
  const reachA = pA, reachB = pB;
  return (
    <group>
      <SplatGround fn={gfn} size={SAP_G.size} center={SAP_G.cN} segs={q.name === "high" ? SAP_G.segH : SAP_G.segS} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      <SplatGround fn={gfn} size={SAP_G.size} center={SAP_G.cS} segs={q.name === "high" ? SAP_G.segH : SAP_G.segS} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      {/* east of the sap head the ground is still whole */}
      <SplatGround fn={gfn} size={SAP_G.sizeE} center={SAP_G.cE} segs={SAP_G.segE} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      <SplatGround fn={gfn} size={SAP_G.sizeW} center={SAP_G.cW} segs={SAP_G.segW} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      {/* the strip: pierced steel plate, lifted for ~1.2 m either side of the cut */}
      {[1, -1].map((s) => (
        <mesh key={s} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, s * (1.6 + 200)]} receiveShadow>
          <planeGeometry args={[30, 400]} />
          <meshStandardMaterial map={psp} color="#8E8C82" roughness={0.6} metalness={0.35} polygonOffset polygonOffsetFactor={-1} />
        </mesh>
      ))}
      {stack.map((p, i) => (
        <Plate key={i} pos={p.pos} rot={p.rot} />
      ))}
      {/* the trench (west end at x = -60) */}
      <TrenchWall x0={-60} x1={SAP_HEAD} z={lip} face={-1} seed={3} />
      <TrenchWall x0={-60} x1={SAP_HEAD} z={-lip} face={1} seed={7} />
      <mesh position={[SAP_HEAD, SAP_FLOOR / 2, 0]} rotation={[0, -Math.PI / 2, 0]} receiveShadow>
        <planeGeometry args={[lip * 2, -SAP_FLOOR, 4, 4]} />
        <PbrMat set={TEX.mud} repeat={1} color="#6E5844" />
      </mesh>
      <mesh position={[(SAP_HEAD - 60) / 2, SAP_FLOOR, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <primitive object={floorGeo} attach="geometry" />
        <PbrMat set={TEX.mud} repeat={1} color="#7E6650" />
      </mesh>
      {/* rain water standing in the bottom: matte dark sheet (A33: no glare), ripples */}
      {/* (QA r2) muddy floor: broken patches of standing water, not a continuous mirror; spoil clods along the foot of the walls */}
      {SAP_POOLS.map((w, i) => (
        <mesh key={"pool" + i} position={[w[0], SAP_FLOOR + 0.025, w[1]]} rotation={[-Math.PI / 2, 0, w[4]]} scale={[w[2], w[3], 1]}>
          <circleGeometry args={[1, 18]} />
          <meshStandardMaterial color="#2A2622" roughness={0.9} metalness={0} envMapIntensity={0} transparent opacity={0.75} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {SAP_CLODS.map((c, i) => (
        <mesh key={"cl" + i} position={c.p} rotation={c.r} scale={c.s} castShadow receiveShadow>
          <dodecahedronGeometry args={[1, 1]} />
          <PbrMat set={TEX.mud} repeat={0.3} color="#8A7258" />
        </mesh>
      ))}
      <RainRipples t={t} areas={SAP_RIPPLES} n={150} seed={3} size={0.7} />
      {/* French wire and a sandbag position far across the strip, half lost in the rain */}
      <Wire a={[24, -60]} b={[24, 60]} />
      <group position={[60, 0, 8]}>
        <Sandbags path={SAP_RING} courses={4} seed={77} />
      </group>
      <InstancedGlb file={M("grass_tuft")} points={grass} tint="#8E9468" />
      {/* the man at the sap head, on his knees at the face of the cut */}
      <Trooper side="pavn" pos={[SAP_HEAD - 0.85, SAP_FLOOR, 0.05]} rotY={Math.PI / 2} clip="Fixing_Kneeling" t={kneelT(t, 0.15)} seed={21} />
      {/* (QA r2) the walker is gone: he stood in the line of sight in front of the plate being passed (the action) */}
      {/* a second one crouched against the wall further back, waiting (the walker stops short of him: bug 47) */}
      <Trooper side="pavn" pos={[1.2, SAP_FLOOR, -0.22]} rotY={Math.PI / 2 - 0.3} clip="Crouch_Idle_Loop" t={t + 0.8} seed={23} />
      {/* (QA r2) the action: kneeling on the lip, he passes a lifted plate down into the trench to the next man; both men's
          palms are IK-pinned on the plate's top face (R1) */}
      <Anchor ref={pA.l} pos={plateFrame.aL} />
      <Anchor ref={pA.r} pos={plateFrame.aR} />
      <Anchor ref={pB.l} pos={plateFrame.bL} />
      <Anchor ref={pB.r} pos={plateFrame.bR} />
      <mesh position={plateFrame.mid} quaternion={plateFrame.q} castShadow receiveShadow material={pspMat()}>
        <boxGeometry args={[0.38, 0.02, 3.05]} />
      </mesh>
      <Trooper side="pavn" pos={[-4.5, 0.06, 2.25]} rotY={Math.PI - 0.35} clip="Crouch_Idle_Loop" t={t * 0.5} seed={24} pose="table" reach={reachA} lean={0.35} kit={false} />
      <Trooper side="pavn" pos={[-1.15, SAP_FLOOR, -0.02]} rotY={-Math.PI / 2 - 0.25} clip="Idle_Loop" t={t * 0.5 + 0.7} seed={25} pose="table" reach={reachB} lean={0.3} kit={false} />
      <RainC t={t} clear={2.2} count={30000} box={SAP_RAIN_BOX} vel={SAP_RAIN_VEL} len={0.22} width={0.005} opacity={0.13} color="#C8CED4" />
    </group>
  );
};

// =============================================================================================
// 3. An empty hill position at dawn (Bản Kéo / Anne-Marie side, north-west): trench, parapets, nobody.
export const knollH = (x: number, z: number) => {
  const r = Math.hypot(x * 0.9, z);
  let y = 26 * Math.exp(-((r / 46) ** 2)) + (fbm(x * 0.03, z * 0.03, 11) - 0.5) * 3 + (fbm(x * 0.15, z * 0.15, 12) - 0.5) * 0.5;
  // flat-ish crest where the position is dug
  const k = 1 - smooth(9, 15, r);
  y = y * (1 - k) + 25.2 * k;
  // the trench: a ring 10 m out, 1.1 m deep, 0.9 m wide (zigzag)
  const a = Math.atan2(z, x);
  const tr = 10 + Math.sin(a * 9) * 0.7;
  const d = Math.abs(r - tr);
  y -= 1.1 * (1 - smooth(0.35, 0.6, d));
  return y;
};
/** a small bird: body and two wings; flap 0..1 */
const Bird: React.FC<{ p: V3; yaw: number; flap: number; s: number }> = ({ p, yaw, flap, s }) => {
  const a = 0.9 * Math.sin(flap * Math.PI * 2);
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={s}>
      <mesh>
        <capsuleGeometry args={[0.035, 0.12, 3, 6]} />
        <meshStandardMaterial color="#2A2724" roughness={1} />
      </mesh>
      {[1, -1].map((sd) => (
        <group key={sd} rotation={[0, 0, sd * a]}>
          <mesh position={[sd * 0.12, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.24, 0.09]} />
            <meshStandardMaterial color="#2E2A26" roughness={1} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
export const BIRD_T0 = 1.6;
export const EmptyKnoll: React.FC<{ t: number; cams: V3[]; birdsFrom: V3 }> = ({ t, cams, birdsFrom }) => {
  const q = useQuality();
  const dem = useDbpDem();
  const [ax, az] = useMemo(() => dem.toLocal(102.995, 21.402), [dem]);
  const flat = useMemo(() => (x: number, z: number, e: number) => (Math.hypot(x - ax, z - az) < 260 ? Math.min(e, FLOOR) : e), [ax, az]);
  const tint = useMemo(() => (x: number, z: number, _y: number, slope: number) => new THREE.Color().setHSL(0.2, 0.22, 0.34 + fbm(x * 0.04, z * 0.04, 3) * 0.1 - slope * 0.05), []);
  const splat = useMemo(
    () => (x: number, z: number, y: number): [number, number, number] => {
      const r = Math.hypot(x * 0.9, z);
      const scar = Math.max(1 - smooth(13, 17, r), 1 - smooth(0.5, 1.2, Math.abs(r - 10 - Math.sin(Math.atan2(z, x) * 9) * 0.7)));
      void y;
      return [1 - scar, scar, 0];
    },
    [],
  );
  const clump = useMemo(() => [0, 1, 2].map((i) => ({ x: birdsFrom[0] + Math.cos(i * 2.1) * 2.2, y: knollH(birdsFrom[0] + Math.cos(i * 2.1) * 2.2, birdsFrom[2] + Math.sin(i * 2.1) * 2.2) - 0.2, z: birdsFrom[2] + Math.sin(i * 2.1) * 2.2, s: 0.7 + (i % 2) * 0.15 })), [birdsFrom]);
  const veg = useMemo(() => {
    const r = rng(303);
    const grass = Array.from({ length: Math.round(1200 * q.trees) })
      .map(() => {
        const a = r() * Math.PI * 2, rr = 14 + r() * 40;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        return { x, y: knollH(x, z), z, s: 0.7 + r() * 0.6 };
      })
      .filter((p) => cams.every((c) => Math.hypot(p.x - c[0], p.z - c[2]) > 3));
    const trees = Array.from({ length: Math.round(70 * q.trees) })
      .map(() => {
        const a = r() * Math.PI * 2, rr = 45 + r() * 70;
        const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
        return { x, y: knollH(x, z) - 0.2, z, s: 0.8 + r() * 0.4 };
      })
      .filter((p) => cams.every((c) => Math.hypot(p.x - c[0], p.z - c[2]) > 10));
    return { grass, trees };
  }, [q.trees, cams]);
  // trench line as sandbag parapet segments on the outer lip (a gap where the communication trench runs out)
  const para = useMemo(() => {
    const pts: [number, number][] = [];
    for (let i = 0; i <= 44; i++) {
      const a = (i / 44) * Math.PI * 2;
      if (a > 4.3 && a < 4.75) continue;
      const rr = (10 + Math.sin(a * 9) * 0.7 + 0.85) / 1;
      pts.push([(Math.cos(a) * rr) / 0.9, Math.sin(a) * rr]);
    }
    return pts;
  }, []);
  const birds = useMemo(() => {
    const r = rng(12);
    return Array.from({ length: 12 }).map(() => ({ d: [(r() - 0.5) * 2.4, 0.4 + r() * 1.2, (r() - 0.5) * 1.6] as V3, v: [3.5 + r() * 1.5, 1.6 + r() * 1.2, -1.2 + r() * 1.4] as V3, ph: r(), dt: r() * 0.6, s: 1.8 + r() * 0.5, fr: 6 + r() * 2 }));
  }, []);
  // low mist banks: soft sprites drifting slowly across the slope (alpha low, fog ≤ 0.15 per the rule)
  const mist = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: 70 }).map(() => ({ x: -80 + r() * 160, z: -60 + r() * 110, y: 4 + r() * 10, s: 14 + r() * 16, rot: r() * 6, v: Math.floor(r() * 4), a: 0.05 + r() * 0.06 }));
  }, []);
  // the gaps in the parapet's outer lip where the grass grows (camera side), each with its own gust phase
  const sway = useMemo(() => {
    const r = rng(515);
    return Array.from({ length: 16 }).map((_, i) => {
      const a = 2.0 + (i / 16) * 1.9 + (r() - 0.5) * 0.1, rr = 12.2 + r() * 1.6;
      return { x: (Math.cos(a) * rr) / 0.9, z: Math.sin(a) * rr, ph: r() * 6 };
    });
  }, []);
  // a low bank of mist rolling across the slope in front of the position (wind from the left), faster than the high haze
  const bank = Array.from({ length: 30 }).map((_, i): Particle => {
    const x = ((i * 9.7 + t * 2.6 + 140) % 140) - 70;
    const z = 6 + Math.sin(i * 2.3) * 10;
    return { p: [x, knollH(x, z) + 1.2 + (i % 3) * 0.6, z], size: 9 + (i % 4) * 2, rot: i, alpha: 0.07 * Math.min(1, (70 - Math.abs(x)) / 15), variant: i % 4, col: new THREE.Color("#E6EAEC") };
  });
  const mistItems: Particle[] = [...bank, ...mist.map((m) => {
    const x = ((m.x + t * 1.1 + 100) % 200) - 100;
    return { p: [x, knollH(x, m.z) * 0.55 + m.y, m.z] as V3, size: m.s, rot: m.rot + t * 0.01, alpha: m.a, variant: m.v, col: new THREE.Color("#DDE2E6") };
  })];
  return (
    <group>
      <group position={[-ax, -2.5, -az]}>
        <DemValley dem={dem} mist={NO_MIST} trees={24000} modElev={flat} />
      </group>
      <SplatGround fn={knollH} size={KN_G.size} center={KN_G.c} segs={q.name === "high" ? KN_G.segH : KN_G.segS} tint={tint} splat={splat} tex={GTEX} texScale={1 / 3} />
      <group position={[0, 25.2, 0]}>
        <Sandbags path={para} courses={3} y={-0.15} seed={401} color="#9C8C6A" />
        <Dugout pos={[-2, -0.1, -1]} seed={402} w={4.5} />
        <Dugout pos={[3.5, -0.1, 3.5]} seed={403} rotY={0.7} w={3.5} />
      </group>
      {[16.5, 20].map((rr, k) => (
        <group key={rr}>
          {Array.from({ length: 5 }).map((_, i) => {
            const a0 = -0.4 + i * 0.42 + k * 0.2, a1 = a0 + 0.42;
            const p0: [number, number] = [Math.cos(a0) * rr, Math.sin(a0) * rr], p1: [number, number] = [Math.cos(a1) * rr, Math.sin(a1) * rr];
            return (
              <group key={i} position={[0, knollH((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2) - 0.1, 0]}>
                <Wire a={p0} b={p1} />
              </group>
            );
          })}
        </group>
      ))}
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B4B48C" />
      <InstancedGlb tint="#1F9A3A" file={M("tree_broadleaf_a")} points={veg.trees} />
      {/* the clump of trees the birds leave (December–March foliage: model A, low-red tint) */}
      <InstancedGlb tint="#1F9A3A" file={M("tree_broadleaf_a")} points={clump} />
      {birds.map((b, i) => {
        const tt = t - BIRD_T0 - b.dt;
        const p0: V3 = [birdsFrom[0] + b.d[0], knollH(birdsFrom[0], birdsFrom[2]) + 6 + b.d[1], birdsFrom[2] + b.d[2]];
        if (tt < 0) return null;
        const p: V3 = [p0[0] + b.v[0] * tt, p0[1] + b.v[1] * tt + 0.4 * Math.sin(tt * 3 + b.ph * 6), p0[2] + b.v[2] * tt];
        return <Bird key={i} p={p} yaw={Math.atan2(b.v[0], b.v[2]) - Math.PI / 2} flap={tt * b.fr + b.ph} s={b.s} />;
      })}
      {LOOSE.map((l, i) =>
        l.plank ? (
          <mesh key={"lp" + i} position={[l.x, knollH(l.x, l.z) + 0.05, l.z]} rotation={[l.tilt, l.ang, 0.08]} castShadow receiveShadow>
            <boxGeometry args={[l.len, 0.05, 0.22]} />
            <meshStandardMaterial color="#5E4C38" roughness={1} />
          </mesh>
        ) : (
          <group key={"lb" + i} position={[0, knollH(l.x, l.z) - 0.08, 0]}>
            <Sandbags path={l.path} courses={1} seed={900 + i} color="#9C8C6A" />
          </group>
        ),
      )}
      {/* tall grass in the wind along the empty parapet: the clumps sway (gusts), nothing else moves on the position */}
      {sway.map((c, i) => (
        <group key={"sw" + i} position={[c.x, knollH(c.x, c.z) - 0.05, c.z]} rotation={[Math.sin(t * 1.7 + c.ph) * 0.09 * (0.6 + 0.4 * Math.sin(t * 0.6 + i)), 0, Math.sin(t * 2.1 + c.ph * 1.3) * 0.12 * (0.6 + 0.4 * Math.sin(t * 0.5 + i))]}>
          <InstancedGlb file={M("grass_tuft")} points={SWAY_PT} tint="#A8AE84" />
        </group>
      ))}
      <SpriteCloud items={mistItems} kind="smoke" max={110} />
    </group>
  );
};
const SWAY_PT = [{ x: 0, y: 0, z: 0, s: 1.9 }];
// loose sandbags and broken planks spilled down the camera-side slope (module constants: render-memory rule)
const LOOSE = (() => {
  const r = rng(808);
  return Array.from({ length: 14 }).map((_, i) => {
    const a = 2.1 + r() * 1.6, rr = 13 + r() * 10;
    const x = (Math.cos(a) * rr) / 0.9, z = Math.sin(a) * rr, ang = r() * Math.PI;
    const path: [number, number][] = [[x, z], [x + Math.cos(ang) * (0.6 + r() * 0.7), z + Math.sin(ang) * (0.6 + r() * 0.7)]];
    return { plank: i % 3 === 0, x, z, ang, path, len: 1.6 + r() * 1.4, tilt: (r() - 0.5) * 0.3 };
  });
})();

// =============================================================================================
// 4. Hill A1 (Éliane 2) on the real DEM, night of 6 May: a dying flare, the mine, the earth column, fires on the crest.
export const A1_LONLAT: [number, number] = [103.0176, 21.3831];
export const MINE_AT = 2.88; // seconds into #40 (165.18 s "set off")
/** smoothed DEM (73 m cells) around A1 + small-scale relief, metres above the valley floor; blends back to the raw DEM
 *  at the patch edge so the patch meets the (sunk) DEM terrain without a step */
export const A1_PATCH = 1600;
const A1_G = { size: [A1_PATCH, A1_PATCH] as [number, number], segH: [420, 420] as [number, number], segS: [300, 300] as [number, number] };
export const useA1Ground = () => {
  const dem = useDbpDem();
  const [ax, az] = useMemo(() => dem.toLocal(...A1_LONLAT), [dem]);
  const h = useMemo(() => {
    return (x: number, z: number) => {
      let s = 0, w = 0;
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const k = i === 0 && j === 0 ? 2 : 1;
          s += dem.elev(ax + x + i * 25, az + z + j * 25) * k;
          w += k;
        }
      const sm0 = s / w - FLOOR + (fbm(x * 0.02, z * 0.02, 21) - 0.5) * 4 + (fbm(x * 0.09, z * 0.09, 22) - 0.5) * 0.8;
      const e = smooth(A1_PATCH / 2 - 160, A1_PATCH / 2 - 10, Math.max(Math.abs(x), Math.abs(z)));
      return sm0 * (1 - e) + (dem.elev(ax + x, az + z) - FLOOR + 0.4) * e;
    };
  }, [dem, ax, az]);
  // the hilltop: highest point of the smoothed ground within 120 m of the OSM point
  const top = useMemo(() => {
    let best: V3 = [0, h(0, 0), 0];
    for (let x = -120; x <= 120; x += 10)
      for (let z = -120; z <= 120; z += 10) {
        const y = h(x, z);
        if (y > best[1] && Math.hypot(x, z) < 120) best = [x, y, z];
      }
    return best;
  }, [h]);
  return { dem, ax, az, h, top };
};

/** A1 as a readable local hill: the smoothed DEM relief (≈25 m above the floor, ~200 m across) exaggerated ×1.4 within
 *  ~300 m of the top (coordinator round 1: exaggeration ≤ 1.5), with small-scale relief on the slopes. */
export const useA1Hill = () => {
  const g = useA1Ground();
  const H = useMemo(
    () => (x: number, z: number) => {
      const r = Math.hypot(x - g.top[0], z - g.top[2]);
      const k = 1 - smooth(260, 420, r);
      return g.h(x, z) * (1 + 0.4 * k) + (fbm(x * 0.22, z * 0.22, 31) - 0.5) * 0.5 * k;
    },
    // (render-memory rule) depend on the memoised pieces, never on the hook's fresh return object
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [g.h, g.top],
  );
  const top = useMemo((): V3 => [g.top[0], H(g.top[0], g.top[2]), g.top[2]], [H, g.top]);
  return { ...g, H, top };
};

export const A1Terrain: React.FC = () => {
  const q = useQuality();
  const { dem, ax, az, H, top } = useA1Hill();
  const around = A1_PATCH;
  const sunk = useMemo(() => (x: number, z: number, e: number) => (Math.abs(x - ax) < around / 2 - 140 && Math.abs(z - az) < around / 2 - 140 ? e - 8 : e), [ax, az, around]);
  const tint = useMemo(() => (x: number, z: number, _y: number, slope: number) => new THREE.Color().setHSL(0.08, 0.18, 0.12 + fbm(x * 0.02, z * 0.02, 3) * 0.05 - slope * 0.03), []);
  const splat = useMemo(() => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
    // the shelled hill: mostly bare churned earth near the top, scrub lower down
    const r = Math.hypot(x - top[0], z - top[2]);
    const scar = Math.max(1 - smooth(120, 220, r), fbm(x * 0.05, z * 0.05, 8) > 0.6 ? 0.7 : 0.1);
    const rock = smooth(0.4, 0.65, slope) * 0.5;
    return [Math.max(0, 1 - scar - rock), scar, rock];
  }, [top]);
  const trees = useMemo(() => {
    const r = rng(5);
    return Array.from({ length: Math.round(900 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * around, z = (r() - 0.5) * around;
        return { x, y: H(x, z) - 0.3, z, s: 0.8 + r() * 0.5 };
      })
      .filter((p) => p.y < 6 && Math.hypot(p.x - top[0], p.z - top[2]) > 460);
  }, [q.trees, H, top, around]);
  return (
    <group>
      <group position={[-ax, 0, -az]}>
        <DemTerrain dem={dem} base={FLOOR} floorElev={FLOOR + 10} modElev={sunk} segs={q.name === "high" ? 512 : 384} />
      </group>
      <SplatGround fn={H} size={A1_G.size} segs={q.name === "high" ? A1_G.segH : A1_G.segS} tint={tint} splat={splat} tex={GTEX} texScale={1 / 5} />
      <InstancedGlb tint="#3E6A3A" file={M("tree_broadleaf_a")} points={trees} />
      <A1Detail />
    </group>
  );
};

/** near-field detail on A1: trench lines with spoil, sandbag rings on the crest, splintered tree stumps, shell craters.
 *  Positions schematic (the French works on Éliane 2 are not mapped to the metre in our sources). */
const ribbonGeo = (pts: V3[], w: number, closed = true) => {
  const P: number[] = [], I: number[] = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1;
    const nx = (-dz / l) * w * 0.5, nz = (dx / l) * w * 0.5;
    P.push(pts[i][0] + nx, pts[i][1], pts[i][2] + nz, pts[i][0] - nx, pts[i][1], pts[i][2] - nz);
    if (i < n - 1 || closed) {
      const j = (i + 1) % n;
      I.push(i * 2, j * 2, i * 2 + 1, i * 2 + 1, j * 2, j * 2 + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
};
export const A1Detail: React.FC = () => {
  const { H, top } = useA1Hill();
  const D = useMemo(() => {
    const ring = (R: number, ex: number, zig: number, lift: number, out = 0) =>
      Array.from({ length: 220 }).map((_, i): V3 => {
        const a = (i / 220) * Math.PI * 2;
        const rr = R + Math.sin(a * 14) * zig + out;
        const x = top[0] + Math.cos(a) * rr * ex, z = top[2] + Math.sin(a) * rr;
        return [x, H(x, z) + lift, z];
      });
    const trenches = [ring(48, 1.25, 2.2, 0.55), ring(92, 1.2, 3, 0.55)];
    const spoil = [ring(48, 1.25, 2.2, 0.5, 1.6), ring(92, 1.2, 3, 0.5, 2.0)];
    const r = rng(77);
    const stumps = Array.from({ length: 46 }).map(() => {
      const a = r() * Math.PI * 2, rr = 15 + r() * 130;
      const x = top[0] + Math.cos(a) * rr * 1.2, z = top[2] + Math.sin(a) * rr;
      return { p: [x, H(x, z) - 0.3, z] as V3, h: 2 + r() * 7, rad: 0.14 + r() * 0.22, tx: (r() - 0.5) * 0.6, tz: (r() - 0.5) * 0.6, br: r() < 0.45, ba: r() * 6 };
    });
    const craters = Array.from({ length: 90 }).map(() => {
      const a = r() * Math.PI * 2, rr = r() * 170;
      const x = top[0] + Math.cos(a) * rr * 1.2, z = top[2] + Math.sin(a) * rr;
      return { p: [x, H(x, z) + 0.45, z] as V3, s: 2 + r() * 5 };
    });
    const bags = [0, 1, 2, 3].map((k): [number, number][] =>
      Array.from({ length: 9 }).map((_, i) => {
        const a = k * 1.6 + i * 0.09;
        return [top[0] + Math.cos(a) * 20, top[2] + Math.sin(a) * 16];
      }),
    );
    return { trenches: trenches.map((t) => ribbonGeo(t, 1.6)), spoil: spoil.map((t) => ribbonGeo(t, 1.4)), stumps, craters, bags };
  }, [H, top]);
  return (
    <group>
      {D.trenches.map((g, i) => (
        <mesh key={"t" + i} geometry={g}>
          <meshStandardMaterial color="#120F0C" roughness={1} polygonOffset polygonOffsetFactor={-3} />
        </mesh>
      ))}
      {D.spoil.map((g, i) => (
        <mesh key={"s" + i} geometry={g}>
          <meshStandardMaterial color="#5E4E3C" roughness={1} polygonOffset polygonOffsetFactor={-2} />
        </mesh>
      ))}
      {D.bags.map((path, k) => (
        <group key={"b" + k} position={[0, H(path[4][0], path[4][1]) - 0.1, 0]}>
          <Sandbags path={path} courses={3} seed={500 + k} color="#9C8C6A" />
        </group>
      ))}
      {D.stumps.map((st, i) => (
        <group key={"st" + i} position={st.p} rotation={[st.tx, 0, st.tz]}>
          <mesh position={[0, st.h / 2, 0]} castShadow>
            <cylinderGeometry args={[st.rad * 0.55, st.rad, st.h, 6]} />
            <meshStandardMaterial color="#2C2520" roughness={1} />
          </mesh>
          {st.br ? (
            <mesh position={[0.3, st.h * 0.7, 0]} rotation={[0, st.ba, 0.9]}>
              <cylinderGeometry args={[st.rad * 0.2, st.rad * 0.35, st.h * 0.4, 5]} />
              <meshStandardMaterial color="#2C2520" roughness={1} />
            </mesh>
          ) : null}
        </group>
      ))}
      {D.craters.map((c, i) => (
        <mesh key={"c" + i} position={c.p} rotation={[-Math.PI / 2, 0, i]} scale={c.s}>
          <circleGeometry args={[1, 14]} />
          <meshBasicMaterial color="#14100C" transparent opacity={0.55} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
        </mesh>
      ))}
    </group>
  );
};

/**
 * The mine going off under the crest (round 1): a SHORT soft flash, then a tall dark-brown EARTH column of many small soil
 * particles and clods thrown up on drag-limited ballistic paths (visible rise and fall), body dust around them, dust
 * rolling out at the base, and soil raining back down over 2–3 s. No fireball. t = seconds since the charge fired.
 */
export const MineColumn: React.FC<{ at: V3; t: number; wind?: V3; light?: number }> = ({ at, t, wind = [2.4, 0, 0.9], light = 1 }) => {
  const P = useMemo(() => {
    const r = rng(606);
    const soil = Array.from({ length: 1500 }).map((_, i) => {
      const a = r() * Math.PI * 2, vy = 26 + r() * 50, hs = vy * (0.03 + r() * r() * 0.3);
      const clod = false; // (QA r2, error #16) no round clods: the column is soft soil dust only
      return { vx: Math.cos(a) * hs, vz: Math.sin(a) * hs, vy, k: clod ? 0.32 + r() * 0.1 : 0.45 + r() * 0.3, s: clod ? 1.8 + r() * 2.0 : 0.6 + r() * 1.3, d: r() * 0.18, v: Math.floor(r() * 4), sh: 0.6 + r() * 0.6, rot: r() * 6, clod };
    });
    const body = Array.from({ length: 560 }).map(() => {
      const a = r() * Math.PI * 2, vy = 20 + r() * 52;
      return { vx: Math.cos(a) * vy * 0.06, vz: Math.sin(a) * vy * 0.06, vy, s: 5 + r() * 7, d: 0.05 + r() * 0.3, v: Math.floor(r() * 4), rot: r() * 6, sh: 0.7 + r() * 0.5 };
    });
    const base = Array.from({ length: 60 }).map(() => ({ a: r() * Math.PI * 2, sp: 8 + r() * 16, s: 7 + r() * 8, d: 0.15 + r() * 0.5, v: Math.floor(r() * 4), rot: r() * 6 }));
    return { soil, body, base };
  }, []);
  if (t < -0.01) return null;
  const tt = Math.max(0, t);
  const G = 9.8;
  const flash = tt < 0.06 ? sm(tt / 0.06) : Math.exp(-(tt - 0.06) / 0.16);
  const ember = Math.exp(-tt / 0.9) * 0.6;
  const pos = (vx: number, vy: number, vz: number, k: number, st: number): V3 => {
    const e = 1 - Math.exp(-k * st);
    return [at[0] + (vx / k) * e + wind[0] * st * 0.6, at[1] + ((vy + G / k) / k) * e - (G / k) * st, at[2] + (vz / k) * e + wind[2] * st * 0.6];
  };
  const soilItems: Particle[] = [];
  for (const q of P.soil) {
    const st = tt - q.d;
    if (st <= 0) continue;
    const p = pos(q.vx, q.vy, q.vz, q.k, st);
    if (p[1] < at[1] - 6 && st > 0.5) continue;
    const lit = Math.min(1, ember * Math.exp(-Math.max(0, p[1] - at[1]) / 30));
    const c = new THREE.Color(q.clod ? "#1E1812" : "#2E241B").multiplyScalar(q.sh * light).lerp(new THREE.Color("#B8642A"), lit * 0.2);
    // fine soil fades out as it rises above the dense body of the column (no ring of dots round the top)
    const hi = smooth(at[1] + 45, at[1] + 85, p[1]);
    soilItems.push({ p, size: q.s * 0.7, rot: q.rot + st * 2, alpha: Math.min(1, st * 12) * 0.6 * (1 - 0.85 * hi), variant: q.v, col: c });
  }
  const bodyItems: Particle[] = [];
  for (const q of P.body) {
    const st = tt - q.d;
    if (st <= 0) continue;
    const p = pos(q.vx, q.vy, q.vz, 0.55, st);
    if (p[1] < at[1] - 4 && st > 0.6) continue;
    const u = Math.min(1, st / 8);
    // lit warm from below only during the flash (the flash is this light, not a sprite)
    const fl = flash * Math.exp(-Math.max(0, p[1] - at[1]) / 25);
    const c = new THREE.Color("#33281F").multiplyScalar(q.sh * light).lerp(new THREE.Color("#C88A50"), Math.min(0.7, fl * 0.9));
    bodyItems.push({ p: [p[0], Math.max(at[1] + 1, p[1]), p[2]], size: q.s * (1 + st * 0.3), rot: q.rot + st * 0.05, alpha: Math.min(1, st * 5) * (1 - u) * 0.8, variant: q.v, col: c });
  }
  for (const q of P.base) {
    const st = tt - q.d;
    if (st <= 0) continue;
    const rr = q.sp * (1 - Math.exp(-st * 0.9));
    const u = Math.min(1, st / 6);
    bodyItems.push({ p: [at[0] + Math.cos(q.a) * rr + wind[0] * st, at[1] + 1.5 + st * 0.8, at[2] + Math.sin(q.a) * rr + wind[2] * st], size: q.s * (1 + st * 0.3), rot: q.rot, alpha: Math.min(1, st * 3) * (1 - u) * 0.3, variant: q.v, col: new THREE.Color("#2E251E").multiplyScalar(light) });
  }
  return (
    <group>
      {flash > 0.02 ? <pointLight position={[at[0], at[1] + 3, at[2]]} intensity={9e3 * flash} distance={120} decay={2} color="#FFB878" /> : null}
      <SpriteCloud items={bodyItems} kind="smoke" max={620} selfLit />
      <SpriteCloud items={soilItems} kind="smoke" max={1500} selfLit />
    </group>
  );
};

/** Hide the bodies of unsourced props found under this group (sources I5b: the hanging lamps are [CHƯA KIỂM CHỨNG]):
 *  every group holding a shadow-casting point light keeps the light (an unseen source) and loses its visible meshes. */
export const HideLampBodies: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ref = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.traverse((o) => {
      if ((o as THREE.PointLight).isPointLight && (o as THREE.PointLight).castShadow) {
        const root = o.parent?.parent;
        root?.traverse((m) => {
          if ((m as THREE.Mesh).isMesh) m.visible = false;
        });
      }
    });
  }, -3);
  return <group ref={ref}>{children}</group>;
};


// ---------------------------------------------------------------------------------------------
// Soft round glow (radial gradient, additive). The engine's large fire sprites show a hard straight edge: the flame cell of
// the sprite atlas (sprites.tsx) is offset upward and still opaque at the cell's top border (seen on the flare halo, 10 m).
let glowT: THREE.Texture | null = null;
const glowTex = () => {
  if (glowT) return glowT;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const grd = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
  grd.addColorStop(0, "rgba(255,255,255,1)");
  grd.addColorStop(0.18, "rgba(255,255,255,0.55)");
  grd.addColorStop(0.45, "rgba(255,255,255,0.14)");
  grd.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  glowT = new THREE.CanvasTexture(c);
  return glowT;
};
export const Glow: React.FC<{ p: V3; size: number; color: string; k: number }> = ({ p, size, color, k }) => {
  const mat = useMemo(() => new THREE.SpriteMaterial({ map: glowTex(), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), []);
  mat.color.set(color).multiplyScalar(k);
  return <sprite position={p} scale={[size, size, 1]} material={mat} layers={LAYER_FX} renderOrder={9} />;
};

/** The engine Flare (weather.tsx) with its 10 m fire-sprite halo replaced by round glows (no square edge). Same motion,
 *  light level curve, trail and point light. */
export const FlareC: React.FC<FlareOpts & { t: number; power?: number; shadow?: boolean; trail?: number; glowK?: number; canopy?: boolean }> = ({ t, power = 2600, shadow = false, trail = 14, glowK = 1, canopy = true, ...o }) => {
  const k = flareLevel(o, t);
  const p = flarePos(o, t);
  const seed = o.seed ?? 1;
  const smoke: Particle[] = [];
  if (t > 0 && trail > 0) {
    const r = rng(seed * 17 + 3);
    const burn = o.burn ?? 30;
    for (let a = 0.15; a < trail; a += 0.25) {
      const te = t - a;
      const jx = r() - 0.5, jz = r() - 0.5, rv = Math.floor(r() * 4), rr = r() * 6;
      if (te < 0 || te > burn) continue;
      const e = flarePos(o, te);
      const d = o.drift ?? [1.2, 0, 0.4];
      const u = a / trail;
      const lit = Math.exp(-a * 0.55) * flareLevel(o, t);
      smoke.push({
        p: [e[0] + d[0] * a * 0.6 + jx * a * 0.25, e[1] + 0.9 + a * 0.35, e[2] + d[2] * a * 0.6 + jz * a * 0.25],
        size: 0.5 + a * 0.45,
        rot: rr + a * 0.1,
        alpha: (1 - u) * 0.38 * Math.min(1, a * 3),
        variant: rv,
        col: new THREE.Color("#2A2F38").lerp(new THREE.Color("#FFF0D0"), Math.min(1, lit * 0.9)).multiplyScalar(1 + lit * 1.6),
      });
    }
  }
  return (
    <group>
      {k > 0 ? (
        <>
          <group position={[p[0], p[1] + 2.2, p[2]]} visible={canopy}>
            <mesh scale={[1, 0.5, 1]}>
              <sphereGeometry args={[0.8, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <meshStandardMaterial color="#8A8676" roughness={1} side={THREE.DoubleSide} />
            </mesh>
            <mesh position={[0, -1.1, 0]}>
              <cylinderGeometry args={[0.01, 0.01, 2.1, 3]} />
              <meshBasicMaterial color="#2A2824" />
            </mesh>
          </group>
          <Glow p={p} size={1.4 * Math.min(1, 0.4 + glowK * 0.6)} color="#FFF8E6" k={9 * k * glowK} />
          <Glow p={p} size={5 * Math.min(1, 0.5 + glowK * 0.5)} color="#FFE2A6" k={0.9 * k * glowK} />
          <Glow p={p} size={16 * Math.min(1, 0.5 + glowK * 0.5)} color="#FFD08A" k={0.22 * k * glowK} />
          <pointLight position={p} intensity={power * k} distance={0} decay={2} color="#FFE9C4" castShadow={shadow} shadow-mapSize={[1024, 1024]} shadow-bias={-0.002} shadow-camera-near={1} shadow-camera-far={400} />
        </>
      ) : null}
      {smoke.length ? <SpriteCloud items={smoke} kind="smoke" max={64} selfLit /> : null}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Rain (copy of weather.tsx Rain, QA round 2: thinner, softer streaks and NONE within `clear` m of the lens)
const rainVertC = /* glsl */ `
attribute vec4 iOff; // xyz in [0,1), w random
uniform vec3 uCam, uBox, uVel; uniform float uTime, uLen, uWidth, uClear;
varying float vA; varying vec2 vQ;
void main(){
  vec3 vel = uVel * (0.85 + 0.3 * iOff.w);
  vec3 p = iOff.xyz * uBox + vel * uTime;
  vec3 rel = mod(p - uCam + uBox * 0.5, uBox) - uBox * 0.5;
  vec3 head = uCam + rel;
  vec3 dir = normalize(vel);
  vec3 wp = head - dir * uLen * (0.7 + 0.6 * iOff.w) * position.y;
  vec3 toCam = normalize(uCam - wp);
  vec3 side = normalize(cross(dir, toCam));
  wp += side * position.x * uWidth;
  float d = length(rel);
  // fade out right at the lens (no giant streaks) and towards the edge of the box (no visible box)
  vA = smoothstep(uClear, uClear + 1.0, d) * (1.0 - smoothstep(0.32, 0.5, d / uBox.x));
  vQ = position.xy;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;
const rainFragC = /* glsl */ `
uniform vec3 uColor; uniform float uOpacity;
varying float vA; varying vec2 vQ;
void main(){
  float across = 1.0 - pow(abs(vQ.x) * 2.0, 2.0);
  float along = (1.0 - vQ.y) * smoothstep(0.0, 0.15, vQ.y) + 0.25;
  float a = uOpacity * vA * across * along;
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColor, a);
}`;

export const RainC: React.FC<{
  /** no streak nearer than this to the lens (m); fades in over the next metre */
  clear?: number;
  t: number;
  /** number of streaks in the box (density) */
  count?: number;
  /** box size around the camera, m */
  box?: V3;
  /** fall velocity, m/s (wind tilts it) */
  vel?: V3;
  /** streak length (motion blur), m */
  len?: number;
  width?: number;
  color?: string;
  opacity?: number;
}> = ({ clear = 2.0, t, count = 9000, box = [26, 16, 26], vel = [1.2, -9, 0.6], len = 0.75, width = 0.012, color = "#B9C4CC", opacity = 0.32 }) => {
  const { camera } = useThree();
  const mesh = useMemo(() => {
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1);
    base.translate(0, 0.5, 0); // y in [0,1]: 0 = head, 1 = tail
    g.index = base.index;
    g.setAttribute("position", base.attributes.position);
    const r = rng(4242);
    const off = new Float32Array(count * 4);
    for (let i = 0; i < count * 4; i++) off[i] = r();
    g.setAttribute("iOff", new THREE.InstancedBufferAttribute(off, 4));
    g.instanceCount = count;
    const m = new THREE.ShaderMaterial({
      vertexShader: rainVertC,
      fragmentShader: rainFragC,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide, // the streak quad faces the camera only up to sign: never cull it
      uniforms: {
        uCam: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3() },
        uVel: { value: new THREE.Vector3() },
        uTime: { value: 0 },
        uLen: { value: 0.75 },
        uWidth: { value: 0.012 },
        uColor: { value: new THREE.Color() },
        uOpacity: { value: 0.3 },
        uClear: { value: 2.0 },
      },
    });
    const o = new THREE.Mesh(g, m);
    o.frustumCulled = false;
    o.layers.set(LAYER_FX);
    o.renderOrder = 9;
    return o;
  }, [count]);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uBox.value.set(...box);
  u.uVel.value.set(...vel);
  u.uTime.value = t;
  u.uLen.value = len;
  u.uWidth.value = width;
  (u.uColor.value as THREE.Color).set(color);
  u.uOpacity.value = opacity;
  u.uClear.value = clear;
  // the camera is placed by the Stage rig (priority -1); read it after that, before the pipeline renders (priority 1)
  useFrame(() => {
    u.uCam.value.copy(camera.position);
  }, 0);
  return <primitive object={mesh} />;
};

// =============================================================================================
// #45 (QA r2): the entrance of an abandoned French Union dugout at dusk on 7 May, nobody there. Sandbag face with a timber
// door frame (I1, I3), a bare iron table in the dark empty interior (I4; the radios were destroyed, FRUS d853: none shown), thin
// smoke drifting past the doorway, the daylight fading. No people, no flag, no lamp (I5b unverified).
const DG_FACE_L: [number, number] = [-3.2, 0], DG_FACE_L2: [number, number] = [-0.62, 0];
const DG_FACE_R: [number, number] = [0.62, 0], DG_FACE_R2: [number, number] = [3.2, 0];
const DG_TOP_A: [number, number] = [-0.7, 0], DG_TOP_B: [number, number] = [0.7, 0];
const DG_SIDE_L: [number, number] = [-0.62, -0.05], DG_SIDE_L2: [number, number] = [-0.62, -3.4];
const DG_SIDE_R: [number, number] = [0.62, -0.05], DG_SIDE_R2: [number, number] = [0.62, -3.4];
const DG_GROUND_SIZE: [number, number] = [60, 60], DG_GROUND_C: [number, number] = [0, 15], DG_GROUND_SEG: [number, number] = [90, 90];
const dgH = (x: number, z: number) => (fbm(x * 0.15, z * 0.15, 41) - 0.5) * 0.25 + (z < 0.4 && !(Math.abs(x) < 0.8 && z > -3.6) ? 2.2 * smooth(0.4, -1.2, z) * smooth(4.5, 2.6, Math.abs(x)) : 0);
const DG_LOOSE = (() => {
  const r = rng(4242);
  return Array.from({ length: 9 }).map(() => {
    const x = (r() - 0.5) * 7, z = 1.2 + r() * 4, a = r() * Math.PI;
    return [[x, z], [x + Math.cos(a) * 0.6, z + Math.sin(a) * 0.6]] as [number, number][];
  });
})();
export const AbandonedDugout: React.FC<{ t: number; dur: number }> = ({ t, dur }) => {
  const q = useQuality();
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.09, 0.2, 0.3 + fbm(x * 0.1, z * 0.1, 3) * 0.08), []);
  const splat = useMemo(() => (_x: number, z: number): [number, number, number] => [z > 3 ? 0.4 : 0.1, z > 3 ? 0.6 : 0.9, 0], []);
  const grass = useMemo(() => {
    const r = rng(17);
    return Array.from({ length: Math.round(220 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * 30, z = 3 + r() * 25;
        return { x, y: dgH(x, z), z, s: 0.6 + r() * 0.5 };
      })
      .filter((p) => Math.abs(p.x) > 1.8 || p.z > 9);
  }, [q.trees]);
  // smoke drifting from the right across the doorway, emitted evenly (no beads)
  const smoke: Particle[] = Array.from({ length: 64 }).map((_, i) => {
    const ph = i / 64;
    const age = ((t / 6 + ph) % 1) * 6;
    const x = 7 - age * 2.4, y = 0.9 + age * 0.3 + Math.sin(i * 3.1) * 0.35, z = 1.3 + Math.sin(i * 1.7) * 0.9;
    return { p: [x, y, z] as V3, size: 1.3 + age * 0.45, rot: i + age * 0.1, alpha: Math.min(1, age * 1.5) * Math.max(0, 1 - age / 6) * 0.32, variant: i % 4, col: new THREE.Color("#7E776C") };
  });
  // fine ash and dust falling slowly past the doorway (small sharp flakes, error #34: no cotton wool)
  const ash: Particle[] = Array.from({ length: 70 }).map((_, i) => {
    const ph = (i * 0.6180339) % 1;
    const age = ((t / 5 + ph) % 1) * 5;
    const x = -2.2 + ((i * 37) % 44) * 0.1 + Math.sin(age * 1.3 + i) * 0.25 - age * 0.25, z = 0.6 + ((i * 53) % 30) * 0.1;
    return { p: [x, 2.6 - age * 0.5, z] as V3, size: 0.025 + (i % 3) * 0.012, rot: i + age * 2, alpha: Math.min(1, age * 3) * Math.max(0, 1 - age / 5) * 0.8, variant: i % 4, col: new THREE.Color("#5E5850") };
  });
  void dur;
  return (
    <group>
      <SplatGround fn={dgH} size={DG_GROUND_SIZE} center={DG_GROUND_C} segs={DG_GROUND_SEG} tint={tint} splat={splat} tex={GTEX} texScale={1 / 2} />
      {/* the sandbag face, the door gap, sandbags over the lintel */}
      <BagWall a={DG_FACE_L} b={DG_FACE_L2} courses={10} seed={31} color="#5A4E3C" plain />
      <BagWall a={DG_FACE_R} b={DG_FACE_R2} courses={10} seed={32} color="#5A4E3C" plain />
      <BagWall a={DG_TOP_A} b={DG_TOP_B} courses={2} seed={33} y0={1.82} color="#5A4E3C" plain />
      <BagWall a={DG_SIDE_L} b={DG_SIDE_L2} courses={10} seed={34} color="#463C2E" plain />
      <BagWall a={DG_SIDE_R} b={DG_SIDE_R2} courses={10} seed={35} color="#463C2E" plain />
      {/* timber frame and lintel */}
      {[-0.58, 0.58].map((x) => (
        <mesh key={x} position={[x, 0.92, 0.12]} castShadow>
          <boxGeometry args={[0.14, 1.84, 0.14]} />
          <meshStandardMaterial color="#5A4632" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 1.84, 0.12]} castShadow>
        <boxGeometry args={[1.5, 0.16, 0.16]} />
        <meshStandardMaterial color="#54412E" roughness={1} />
      </mesh>
      {/* roof of the passage and the room: dark, so the inside is a cave of shade */}
      <mesh position={[0, 2.0, -1.8]}>
        <boxGeometry args={[1.6, 0.2, 3.6]} />
        <meshStandardMaterial color="#2A231C" roughness={1} />
      </mesh>
      <mesh position={[0, 1.0, -3.6]}>
        <boxGeometry args={[3, 2.2, 0.2]} />
        <meshStandardMaterial color="#3A3026" roughness={1} />
      </mesh>
      <mesh position={[0, 0.01, -1.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[1.3, 3.6]} />
        <meshStandardMaterial color="#4A3E30" roughness={1} />
      </mesh>
      {/* the bare iron table inside (QA r2: the radios were destroyed per the source, and paper is unsourced: neither is drawn, R9) */}
      <group position={[0.1, 0, -2.6]}>
        <mesh position={[0, 0.74, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.0, 0.035, 0.6]} />
          <meshStandardMaterial color="#4A4E44" roughness={0.6} />
        </mesh>
        {[-1, 1].map((sx) => [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.45, 0.37, sz * 0.26]}>
            <cylinderGeometry args={[0.02, 0.02, 0.74, 8]} />
            <meshStandardMaterial color="#3A3D36" roughness={0.6} />
          </mesh>
        )))}
      </group>
      {DG_LOOSE.map((path, i) => (
        <group key={"dl" + i} position={[0, dgH(path[0][0], path[0][1]) - 0.08, 0]}>
          <BagWall a={path[0]} b={path[1]} courses={1} seed={70 + i} color="#5A4E3C" plain />
        </group>
      ))}
      <InstancedGlb file={M("grass_tuft")} points={grass} tint="#8E8E66" />
      <SpriteCloud items={smoke} kind="smoke" max={64} />
      <SpriteCloud items={ash} kind="smoke" max={70} />
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// (QA r2, R5) a shell burst without the engine's hard faceted debris chunks and its square-edged fire sprites: a short soft
// glow + light, brown earth thrown up as small soft dust particles that rise and fall, then smoke and dust drifting.
export const BlastSoft: React.FC<{ at: V3; t: number; size?: number; seed?: number; dirt?: string; light?: number }> = ({ at, t, size = 1, seed = 1, dirt = "#6E5A40", light = 1 }) => {
  const P = useMemo(() => {
    const r = rng(seed * 13 + 5);
    const earth = Array.from({ length: 90 }).map(() => {
      const a = r() * Math.PI * 2, up = 0.55 + r() * 0.45, sp = (7 + r() * 10) * Math.sqrt(size);
      return { v: [Math.cos(a) * sp * (1 - up), sp * up, Math.sin(a) * sp * (1 - up)] as V3, s: (0.25 + r() * 0.45) * size, rot: r() * 6, var: Math.floor(r() * 4), sh: 0.6 + r() * 0.5 };
    });
    const smoke = Array.from({ length: 50 }).map(() => ({ d: [(r() - 0.5) * 2.6, r() * 1.0, (r() - 0.5) * 2.6] as V3, s: 1.1 + r() * 1.6, delay: r() * 0.6, rot: r() * 6, v: Math.floor(r() * 4), sh: 0.6 + r() * 0.5 }));
    return { earth, smoke };
  }, [seed, size]);
  if (t < -0.01) return null;
  const tt = Math.max(0, t);
  const flash = tt < 0.04 ? tt / 0.04 : Math.exp(-(tt - 0.04) / 0.09);
  const items: Particle[] = [];
  for (const e of P.earth) {
    const y = e.v[1] * tt - 4.9 * tt * tt;
    if (y < -0.3 && tt > 0.3) continue;
    items.push({ p: [at[0] + e.v[0] * tt, at[1] + Math.max(0, y), at[2] + e.v[2] * tt], size: e.s, rot: e.rot + tt, alpha: 0.85 * Math.max(0, 1 - tt / 2.5), variant: e.var, col: new THREE.Color(dirt).multiplyScalar(e.sh) });
  }
  for (const m of P.smoke) {
    const st = tt - m.delay;
    if (st <= 0 || st > 9) continue;
    const sc = m.s * size * (0.7 + 2.2 * (1 - Math.exp(-st * 0.6)));
    items.push({ p: [at[0] + m.d[0] * size * (1 + st * 0.3), at[1] + m.d[1] * size + 6 * size * (1 - Math.exp(-st * 0.7)), at[2] + m.d[2] * size * (1 + st * 0.3)], size: sc, rot: m.rot + st * 0.05, alpha: Math.min(1, st * 4) * 0.7 * (1 - st / 9), variant: m.v, col: new THREE.Color("#6B655B").lerp(new THREE.Color(dirt), 0.4).multiplyScalar(m.sh * 1.3) });
  }
  return (
    <group>
      {flash > 0.02 ? <pointLight position={[at[0], at[1] + 1.5 * size, at[2]]} intensity={4000 * flash * size * light} distance={60 * size} decay={2} color="#FFD7A0" /> : null}
      {flash > 0.02 ? <Glow p={[at[0], at[1] + 0.8 * size, at[2]]} size={3.5 * size} color="#FFE6C0" k={2.2 * flash} /> : null}
      <SpriteCloud items={items} kind="smoke" max={140} />
    </group>
  );
};

/** a group whose world position a hand reaches for (IK anchor) */
const Anchor = React.forwardRef<THREE.Group, { pos: V3 }>(({ pos }, ref) => <group ref={ref} position={pos} />);
Anchor.displayName = "AnchorC";
