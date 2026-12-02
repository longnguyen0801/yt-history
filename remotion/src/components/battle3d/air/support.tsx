// Support aircraft for b02 part 2 (night 1, 18/12/1972): EB-66 Destroyer (jammer), F-105G Wild Weasel (anti-radar),
// plus the jamming visualisation (an illustration, not a physical effect: radio jamming is invisible).
// Shapes and colours: episodes/b02-hanoi-1972/visual-spec.md §3.2 (shape only, details [CHƯA KIỂM CHỨNG]) and §3.1 (SEA scheme).
// Conventions as flight.ts / fighters.tsx: metres, nose +Z, up +Y, pilot's right wing along -X. Procedural, nothing downloaded.
// Markings are FICTIONAL (serials, tail codes); no unit badges.
import React, { useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../Stage";
import { Afterburner, AIRKIT, FIGHTER_SPEC, MissileBody, Planform, Sec, DecalDef, TipStreaks, Ribbon, RibbonPt } from "./fighters";
import { B52Cell } from "./b52";

const { loft, secAt, arcPts, wingGeo, withApos, skinMat, glassMat, darkMat, textTex, usInsigniaTex, makeDecal, decalMat, Pilot } = AIRKIT;

export const SUPPORT_SPEC = {
  camo: FIGHTER_SPEC.f4.camo, // USAF SEA scheme (T.O. 1-1-4), visual-spec §3.1
  eb66: { serial: "AF 55\n0391", stencil: "#1E1B18" }, // fictional
  f105: { tailCode: "XW", serial: "AF 63\n8277", stencil: "#1E1B18" }, // fictional
  jam: "#9FB4D8",
};

const camoMats = (seed: number, heatZ: number) => ({
  fus: skinMat({ mode: "camo", c0: SUPPORT_SPEC.camo.tan, c1: SUPPORT_SPEC.camo.green, c2: SUPPORT_SPEC.camo.dark, c3: SUPPORT_SPEC.camo.under, panel: [0.75, 1.3], seed, cyl: true, heatZ, variation: 0.07, line: 0.005 }),
  part: skinMat({ mode: "camo", c0: SUPPORT_SPEC.camo.tan, c1: SUPPORT_SPEC.camo.green, c2: SUPPORT_SPEC.camo.dark, c3: SUPPORT_SPEC.camo.under, panel: [0.9, 1.1], seed, heatZ, variation: 0.07, line: 0.005 }),
  grey: skinMat({ mode: "plain", c0: SUPPORT_SPEC.camo.under, rough: 0.6, panel: [0.6, 0.9] }),
  radome: skinMat({ mode: "plain", c0: "#34372F", rough: 0.55, panel: [9, 9] }),
  nozzle: skinMat({ mode: "metal", c0: "#4F4842", c1: "#3A3430", panel: [0.14, 9], rough: 0.5, metal: 0.7 }),
  glass: glassMat(),
  dark: darkMat("#0C0D0E", 0.95),
  tub: darkMat("#1D2022", 0.9),
  frame: new THREE.MeshStandardMaterial({ color: "#3E443A", roughness: 0.6, metalness: 0.2 }),
});
type Mats = ReturnType<typeof camoMats>;
const frameTubes = (secs: Sec[], zs: number[]) =>
  zs.map((z) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts(secAt(secs, z), 24, 0, 0.012)), 40, 0.035, 8, false));

// =====================================================================================================================
// EB-66 Destroyer: fat fuselage, shoulder-mounted swept wing, two podded engines on pylons, conventional tail,
// ECM antenna blisters under the fuselage, ECM tail cone (EB-66C/E).
// =====================================================================================================================
const EB_FUS: Sec[] = [
  { z: 11.6, w: 0.06, ht: 0.06, y: -0.15 },
  { z: 11.0, w: 0.55, ht: 0.5, y: -0.08, n: 2.1 },
  { z: 9.8, w: 0.95, ht: 0.9, hb: 0.95, n: 2.1 },
  { z: 8.2, w: 1.15, ht: 1.1, hb: 1.15, n: 2.15 },
  { z: 5.5, w: 1.22, ht: 1.17, hb: 1.2, n: 2.15 },
  { z: 1.5, w: 1.22, ht: 1.17, hb: 1.2, n: 2.15 },
  { z: -3.0, w: 1.15, ht: 1.1, hb: 1.1, n: 2.1 },
  { z: -6.5, w: 0.95, ht: 0.92, hb: 0.82, y: 0.12, n: 2.1 },
  { z: -9.2, w: 0.58, ht: 0.58, hb: 0.48, y: 0.28 },
  { z: -11.4, w: 0.1, ht: 0.1, hb: 0.08, y: 0.38 },
];
const EB_CANOPY: Sec[] = [
  { z: 9.6, w: 0.45, ht: 0.04, y: 0.78 },
  { z: 9.1, w: 0.62, ht: 0.32, y: 0.8 },
  { z: 8.2, w: 0.7, ht: 0.48, y: 0.85 },
  { z: 7.2, w: 0.66, ht: 0.42, y: 0.9 },
  { z: 6.4, w: 0.5, ht: 0.22, y: 0.95 },
];
const ebWing = (sgn: number): Planform => ({ rLE: [1.0 * sgn, 0.95, 2.7], rChord: 5.3, tLE: [11.05 * sgn, 0.8, -4.6], tChord: 2.0, t: 0.1, tTip: 0.09, up: [0, 1, 0] });
const ebTail = (sgn: number): Planform => ({ rLE: [0.5 * sgn, 1.15, -7.8], rChord: 3.0, tLE: [5.0 * sgn, 1.6, -10.0], tChord: 1.3, t: 0.08, up: [0, 1, 0] });
const EB_FIN: Planform = { rLE: [0, 1.0, -6.0], rChord: 4.6, tLE: [0, 5.6, -10.0], tChord: 1.9, t: 0.09, up: [1, 0, 0] };
export const EB66_ENGINES: V3[] = [
  [4.3, -0.5, -3.75],
  [-4.3, -0.5, -3.75],
];
/** Points the jamming ripples come from (antenna blisters under the fuselage, tail cone). */
export const EB66_EMITTERS: V3[] = [
  [0, -1.35, 3.5],
  [0, -1.35, -1.5],
  [0, 0.38, -11.4],
];
const ebCache = new Map<string, Record<string, THREE.BufferGeometry>>();
const buildEB = () => {
  const hit = ebCache.get("eb");
  if (hit) return hit;
  const g: Record<string, THREE.BufferGeometry> = {};
  g.fus = loft(EB_FUS, 200, 64);
  g.canopy = loft(EB_CANOPY, 30, 28, { top: true });
  g.tub = loft([{ z: 9.4, w: 0.5, ht: 0.05, y: 0.78 }, { z: 8.0, w: 0.66, ht: 0.06, y: 0.82 }, { z: 6.6, w: 0.48, ht: 0.05, y: 0.9 }], 16, 16);
  g.radome = loft(EB_FUS.slice(0, 3).map((s, i, a) => ({ ...s, w: s.w + 0.006, ht: s.ht + 0.006, hb: (s.hb ?? s.ht) + 0.006, z: i === a.length - 1 ? 10.2 : s.z })), 30, 48);
  for (const sgn of [1, -1]) {
    const k = sgn > 0 ? "L" : "R";
    g["wing" + k] = wingGeo(ebWing(sgn), {}, 18, 22);
    g["tail" + k] = wingGeo(ebTail(sgn), {}, 10, 16);
    const x = 4.3 * sgn;
    g["nac" + k] = loft(
      [
        { z: 2.3, w: 0.52, ht: 0.52, y: -0.5 },
        { z: 1.7, w: 0.64, ht: 0.64, y: -0.5 },
        { z: -1.2, w: 0.64, ht: 0.64, y: -0.5 },
        { z: -3.0, w: 0.52, ht: 0.52, y: -0.5 },
        { z: -3.75, w: 0.42, ht: 0.42, y: -0.5 },
      ],
      60,
      40,
      { x },
    );
    const py = new THREE.BoxGeometry(0.16, 0.75, 3.4);
    py.translate(x, 0.35, -0.3);
    g["pylon" + k] = withApos(py);
    const lip = new THREE.TorusGeometry(0.5, 0.035, 10, 40);
    lip.translate(x, -0.5, 2.3);
    g["lip" + k] = withApos(lip);
  }
  g.fin = wingGeo(EB_FIN, {}, 14, 20);
  // ECM antenna blisters and blades under the fuselage
  [
    [3.5, 0, 1.3],
    [-1.5, 0, 1.6],
    [1.0, 0.65, 0.9],
    [1.0, -0.65, 0.9],
    [-4.5, 0, 1.1],
  ].forEach(([z, x, len], i) => {
    g["blister" + i] = loft(
      [
        { z: z + len / 2, w: 0.03, ht: 0.03, y: -1.12 },
        { z: z + len * 0.3, w: 0.26, ht: 0.2, y: -1.12 },
        { z: z - len * 0.3, w: 0.26, ht: 0.2, y: -1.12 },
        { z: z - len / 2, w: 0.03, ht: 0.03, y: -1.12 },
      ],
      16,
      16,
      { x },
    );
  });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.BoxGeometry(0.02, 0.35, 0.4);
    b.translate(i % 2 ? 0.4 : -0.4, -1.3, 6 - i * 2.6);
    g["blade" + i] = withApos(b);
  }
  ebCache.set("eb", g);
  return g;
};
let ebDecals: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null = null;
const getEBDecals = (g: Record<string, THREE.BufferGeometry>) => {
  if (ebDecals) return ebDecals;
  const S = SUPPORT_SPEC.eb66;
  const list: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  const add = (target: THREE.BufferGeometry, d: DecalDef) => list.push({ geo: makeDecal(target, d), mat: decalMat(d.tex, 0.7) });
  const ins = usInsigniaTex();
  const ser = textTex("eb-ser" + S.serial, S.serial.split("\n"), S.stencil, "bold 84px Arial, sans-serif");
  for (const sgn of [1, -1]) {
    const rot: V3 = [0, (sgn * Math.PI) / 2, 0];
    add(g.fus, { tex: ins, pos: [1.1 * sgn, 0.1, -4.2], rot, size: [2.0, 1.0] });
    add(g.fin, { tex: ser, pos: [0, 2.6, -8.2], rot, size: [1.4, 0.7], depth: 0.4 });
  }
  ebDecals = list;
  return list;
};
export const EB66_TIPS: V3[] = [
  [11.05, 0.8, -5.6],
  [-11.05, 0.8, -5.6],
];
export const EB66: React.FC<{ t?: number; pilots?: boolean; navLights?: boolean; engineGlow?: number; airflow?: boolean; speed?: number; g?: number }> = ({ t = 0, pilots = true, engineGlow = 0.25, airflow = true, speed = 210, g: gLoad = 0 }) => {
  const g = buildEB();
  const M: Mats = useMemo(() => camoMats(5.3, -99), []);
  const decals = useMemo(() => getEBDecals(g), [g]);
  const frames = useMemo(() => frameTubes(EB_CANOPY, [9.1, 8.2, 7.2]), []);
  const sh = { castShadow: true, receiveShadow: true };
  return (
    <group>
      <mesh geometry={g.fus} material={M.fus} {...sh} />
      <mesh geometry={g.radome} material={M.radome} />
      <mesh geometry={g.tub} material={M.tub} />
      <mesh geometry={g.canopy} material={M.glass} renderOrder={5} />
      {frames.map((f, i) => (
        <mesh key={i} geometry={f} material={M.frame} />
      ))}
      {pilots ? (
        <group>
          <Pilot pos={[0.32, 1.0, 8.3]} helmet="#E2E0D8" suit="#5E6150" />
          <Pilot pos={[-0.32, 1.0, 7.6]} helmet="#E2E0D8" suit="#5E6150" />
        </group>
      ) : null}
      {(["L", "R"] as const).map((k) => (
        <group key={k}>
          <mesh geometry={g["wing" + k]} material={M.part} {...sh} />
          <mesh geometry={g["tail" + k]} material={M.part} {...sh} />
          <mesh geometry={g["nac" + k]} material={M.part} {...sh} />
          <mesh geometry={g["pylon" + k]} material={M.part} {...sh} />
          <mesh geometry={g["lip" + k]} material={M.grey} />
        </group>
      ))}
      {EB66_ENGINES.map((e, i) => (
        <group key={i}>
          <mesh position={[e[0], e[1], 2.25]}>
            <circleGeometry args={[0.5, 28]} />
            <meshStandardMaterial color="#0A0A0B" side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[e[0], e[1], e[2] + 0.05]}>
            <circleGeometry args={[0.38, 28]} />
            <meshBasicMaterial color={new THREE.Color("#B4502A").multiplyScalar(0.05 + engineGlow * 1.6)} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      <mesh geometry={g.fin} material={M.part} {...sh} />
      {Object.keys(g)
        .filter((n) => n.startsWith("blister") || n.startsWith("blade"))
        .map((n) => (
          <mesh key={n} geometry={g[n]} material={M.grey} castShadow />
        ))}
      {decals.map((d, i) => (
        <mesh key={i} geometry={d.geo} material={d.mat} renderOrder={2} />
      ))}
      {airflow ? <TipStreaks tips={EB66_TIPS} t={t} speed={speed} g={gLoad} /> : null}
    </group>
  );
};

// =====================================================================================================================
// F-105G Wild Weasel: long area-ruled fuselage, tandem two-seat canopy, mid swept wing with forward-swept intakes at the
// roots, tall fin, low all-moving stabilator, ventral fin; AGM-45 Shrike on the outboard pylons.
// =====================================================================================================================
const F105_FUS: Sec[] = [
  { z: 11.0, w: 0.04, ht: 0.04, y: -0.05 },
  { z: 10.3, w: 0.27, ht: 0.27, y: -0.04 },
  { z: 9.0, w: 0.49, ht: 0.5, y: -0.02 },
  { z: 7.4, w: 0.63, ht: 0.62, hb: 0.66, n: 2.1 },
  { z: 5.8, w: 0.7, ht: 0.66, hb: 0.74, n: 2.2 },
  { z: 3.8, w: 0.76, ht: 0.68, hb: 0.8, n: 2.3, spine: 0.08, spineW: 0.32 },
  { z: 1.8, w: 0.8, ht: 0.68, hb: 0.84, n: 2.4, spine: 0.2, spineW: 0.32 },
  { z: -0.2, w: 0.76, ht: 0.66, hb: 0.82, n: 2.4, spine: 0.2, spineW: 0.3 }, // area-rule waist
  { z: -2.6, w: 0.72, ht: 0.66, hb: 0.78, n: 2.3, spine: 0.16, spineW: 0.28 },
  { z: -5.0, w: 0.78, ht: 0.7, hb: 0.76, n: 2.3, spine: 0.1, spineW: 0.26 },
  { z: -7.6, w: 0.7, ht: 0.66, hb: 0.64, n: 2.2 },
  { z: -9.4, w: 0.6, ht: 0.58, hb: 0.56 },
  { z: -10.0, w: 0.56, ht: 0.55, hb: 0.54 },
];
const F105_CANOPY: Sec[] = [
  { z: 7.3, w: 0.26, ht: 0.03, y: 0.5 },
  { z: 6.8, w: 0.42, ht: 0.32, y: 0.5 },
  { z: 6.0, w: 0.48, ht: 0.45, y: 0.5 },
  { z: 5.0, w: 0.5, ht: 0.48, y: 0.5 },
  { z: 4.1, w: 0.48, ht: 0.46, y: 0.52 },
  { z: 3.3, w: 0.4, ht: 0.34, y: 0.54 },
];
const f105Wing = (sgn: number): Planform => ({ rLE: [0.8 * sgn, -0.12, 1.0], rChord: 4.5, tLE: [5.32 * sgn, -0.28, -3.5], tChord: 1.4, t: 0.05, tTip: 0.045, up: [0, 1, 0] });
const f105Stab = (sgn: number): Planform => ({ rLE: [0.6 * sgn, -0.35, -7.2], rChord: 2.4, tLE: [3.0 * sgn, -0.45, -9.1], tChord: 0.9, t: 0.05, up: [0, 1, 0] });
const F105_FIN: Planform = { rLE: [0, 0.72, -4.0], rChord: 5.0, tLE: [0, 4.35, -8.3], tChord: 1.7, t: 0.05, up: [1, 0, 0] };
const F105_VENTRAL: Planform = { rLE: [0, -0.7, -6.8], rChord: 1.8, tLE: [0, -1.3, -7.7], tChord: 1.0, t: 0.05, up: [1, 0, 0] };
export const F105_NOZZLE = { pos: [0, 0, -10.0] as V3, r: 0.5 };
/** Weapon stations: 0/1 = outboard pylons (Shrike), left / right. */
export const F105_STATIONS: { pos: V3; kind: "agm45" }[] = [
  { pos: [3.3, -0.85, -1.3], kind: "agm45" },
  { pos: [-3.3, -0.85, -1.3], kind: "agm45" },
];
export const F105_TIPS: V3[] = [
  [5.32, -0.28, -4.2],
  [-5.32, -0.28, -4.2],
];
const f105Cache = new Map<string, Record<string, THREE.BufferGeometry>>();
const buildF105 = () => {
  const hit = f105Cache.get("f");
  if (hit) return hit;
  const g: Record<string, THREE.BufferGeometry> = {};
  g.fus = loft(F105_FUS, 220, 64);
  g.radome = loft(F105_FUS.slice(0, 4).map((s, i, a) => ({ ...s, w: s.w + 0.005, ht: s.ht + 0.005, hb: (s.hb ?? s.ht) + 0.005, z: i === a.length - 1 ? 8.4 : s.z })), 40, 48);
  g.canopy = loft(F105_CANOPY, 40, 30, { top: true });
  g.tub = loft([{ z: 7.1, w: 0.32, ht: 0.05, y: 0.5 }, { z: 5.2, w: 0.46, ht: 0.07, y: 0.52 }, { z: 3.5, w: 0.36, ht: 0.05, y: 0.56 }], 16, 16);
  for (const sgn of [1, -1]) {
    const k = sgn > 0 ? "L" : "R";
    g["wing" + k] = wingGeo(f105Wing(sgn), {}, 14, 20);
    g["stab" + k] = wingGeo(f105Stab(sgn), {}, 10, 14);
    // root intake: forward-swept lip (outer edge further forward), duct fairing blending aft into the fuselage
    g["intake" + k] = loft(
      [
        { z: 2.15, w: 0.3, ht: 0.42, hb: 0.42, y: -0.08, n: 3.2 },
        { z: 1.2, w: 0.34, ht: 0.44, hb: 0.46, y: -0.08, n: 3.2 },
        { z: -0.6, w: 0.26, ht: 0.38, hb: 0.42, y: -0.06, n: 3 },
        { z: -1.8, w: 0.06, ht: 0.26, hb: 0.3, y: -0.04, n: 2.6 },
      ],
      40,
      28,
      { x: 0.98 * sgn },
    );
    const mouth = new THREE.PlaneGeometry(0.52, 0.8);
    mouth.rotateY(sgn * 0.55); // raked forward toward the wingtip
    mouth.translate(1.02 * sgn, -0.08, 2.18);
    g["mouth" + k] = mouth;
    const py = new THREE.BoxGeometry(0.1, 0.36, 2.0);
    py.translate(3.3 * sgn, -0.48, -1.0);
    g["pylon" + k] = withApos(py);
    const rail = new THREE.BoxGeometry(0.1, 0.08, 2.4);
    rail.translate(3.3 * sgn, -0.7, -1.2);
    g["rail" + k] = withApos(rail);
  }
  g.fin = wingGeo(F105_FIN, {}, 14, 20);
  g.ventral = wingGeo(F105_VENTRAL, {}, 6, 12);
  const noz = new THREE.LatheGeometry([[0.58, 0.5], [0.57, 0.1], [0.52, 0.0], [0.47, -0.04], [0.45, 0.4]].map(([x, y]) => new THREE.Vector2(x, y)), 48);
  noz.rotateX(-Math.PI / 2);
  noz.translate(0, 0, -10.0);
  g.nozzle = withApos(noz);
  // centreline tank (650 gal)
  g.tank = loft(
    [
      { z: 2.6, w: 0.03, ht: 0.03, y: -1.35 },
      { z: 1.4, w: 0.36, ht: 0.36, y: -1.35 },
      { z: -1.5, w: 0.4, ht: 0.4, y: -1.35 },
      { z: -3.7, w: 0.3, ht: 0.3, y: -1.35 },
      { z: -4.6, w: 0.05, ht: 0.05, y: -1.35 },
    ],
    40,
    28,
  );
  const tp = new THREE.BoxGeometry(0.1, 0.4, 1.8);
  tp.translate(0, -0.85, -0.6);
  g.tankPylon = withApos(tp);
  f105Cache.set("f", g);
  return g;
};
let f105Decals: { geo: THREE.BufferGeometry; mat: THREE.Material }[] | null = null;
const getF105Decals = (g: Record<string, THREE.BufferGeometry>) => {
  if (f105Decals) return f105Decals;
  const S = SUPPORT_SPEC.f105;
  const list: { geo: THREE.BufferGeometry; mat: THREE.Material }[] = [];
  const add = (target: THREE.BufferGeometry, d: DecalDef) => list.push({ geo: makeDecal(target, d), mat: decalMat(d.tex, 0.7) });
  const ins = usInsigniaTex();
  const code = textTex("f105tail" + S.tailCode, [S.tailCode], S.stencil, "bold 200px 'Arial Black', Arial, sans-serif");
  const ser = textTex("f105ser" + S.serial, S.serial.split("\n"), S.stencil, "bold 84px Arial, sans-serif");
  for (const sgn of [1, -1]) {
    const rot: V3 = [0, (sgn * Math.PI) / 2, 0];
    add(g.fus, { tex: ins, pos: [0.75 * sgn, 0.0, -5.6], rot, size: [1.4, 0.7] });
    add(g.fin, { tex: code, pos: [0, 2.55, -6.4], rot, size: [1.7, 0.85], depth: 0.3 });
    add(g.fin, { tex: ser, pos: [0, 1.6, -6.2], rot, size: [1.0, 0.5], depth: 0.3 });
  }
  f105Decals = list;
  return list;
};
export const F105G: React.FC<{ t?: number; ab?: number; pilots?: boolean; fired?: number[]; tank?: boolean; airflow?: boolean; speed?: number; g?: number }> = ({ t = 0, ab = 0, pilots = true, fired = [], tank = true, airflow = true, speed = 240, g: gLoad = 0 }) => {
  const g = buildF105();
  const M: Mats = useMemo(() => camoMats(8.1, -8.6), []);
  const decals = useMemo(() => getF105Decals(g), [g]);
  const frames = useMemo(() => frameTubes(F105_CANOPY, [6.8, 5.05, 3.35]), []);
  const sh = { castShadow: true, receiveShadow: true };
  return (
    <group>
      <mesh geometry={g.fus} material={M.fus} {...sh} />
      <mesh geometry={g.radome} material={M.radome} />
      <mesh geometry={g.tub} material={M.tub} />
      <mesh geometry={g.canopy} material={M.glass} renderOrder={5} />
      {frames.map((f, i) => (
        <mesh key={i} geometry={f} material={M.frame} />
      ))}
      {pilots ? (
        <group>
          <Pilot pos={[0, 0.7, 6.0]} helmet="#E2E0D8" suit="#5E6150" />
          <Pilot pos={[0, 0.74, 4.3]} helmet="#E2E0D8" suit="#5E6150" />
        </group>
      ) : null}
      {(["L", "R"] as const).map((k) => (
        <group key={k}>
          <mesh geometry={g["wing" + k]} material={M.part} {...sh} />
          <mesh geometry={g["stab" + k]} material={M.part} {...sh} />
          <mesh geometry={g["intake" + k]} material={M.part} {...sh} />
          <mesh geometry={g["mouth" + k]} material={M.dark} />
          <mesh geometry={g["pylon" + k]} material={M.grey} castShadow />
          <mesh geometry={g["rail" + k]} material={M.grey} castShadow />
        </group>
      ))}
      <mesh geometry={g.fin} material={M.part} {...sh} />
      <mesh geometry={g.ventral} material={M.part} {...sh} />
      <mesh geometry={g.nozzle} material={M.nozzle} />
      <mesh position={[0, 0, -9.6]}>
        <circleGeometry args={[0.46, 32]} />
        <meshStandardMaterial color="#0B0B0C" side={THREE.DoubleSide} />
      </mesh>
      {tank ? (
        <group>
          <mesh geometry={g.tank} material={M.grey} {...sh} />
          <mesh geometry={g.tankPylon} material={M.grey} />
        </group>
      ) : null}
      {decals.map((d, i) => (
        <mesh key={i} geometry={d.geo} material={d.mat} renderOrder={2} />
      ))}
      {F105_STATIONS.map((st, i) =>
        fired.includes(i) ? null : (
          <group key={i} position={st.pos}>
            <MissileBody kind={st.kind} />
          </group>
        ),
      )}
      <group position={F105_NOZZLE.pos}>
        <Afterburner k={ab} r={0.46} t={t} len={5.2} seed={4} light={0.6} />
      </group>
      {airflow ? <TipStreaks tips={F105_TIPS} t={t} speed={speed} g={gLoad} /> : null}
    </group>
  );
};

// =====================================================================================================================
// Jamming, visualised: faint expanding, broken-up ripples (like heat haze) from the antennas. An ILLUSTRATION of an
// invisible radio effect: kept subtle, cool grey-blue, no beams, no flashing (each ripple fades in and out smoothly).
// =====================================================================================================================
export const JamRipples: React.FC<{ pose: (t: number) => { pos: THREE.Vector3; quat: THREE.Quaternion }; t: number; emitters?: V3[]; every?: number; life?: number; maxR?: number; strength?: number; color?: string; camPos?: THREE.Vector3 }> = ({
  pose,
  t,
  camPos,
  emitters = EB66_EMITTERS,
  every = 0.55,
  life = 3.2,
  maxR = 140,
  strength = 0.5,
  color = SUPPORT_SPEC.jam,
}) => {
  // Each ripple is a soft, broken ring (camera-facing ribbon, noise along its length) around the flight axis, centred on an
  // antenna, expanding and fading. Drawn with Ribbon (same soft-trail shader as vortices/smoke).
  const SLOTS = Math.ceil(life / every) + 1;
  const SEG = 64;
  const col = new THREE.Color(color);
  const rings: RibbonPt[][] = [];
  const kTop = Math.floor(t / every);
  for (let k = kTop; k > kTop - SLOTS; k--) {
    const te = k * every;
    const age = t - te;
    if (age < 0 || age > life) {
      rings.push([]);
      continue;
    }
    const e = emitters[((k % emitters.length) + emitters.length) % emitters.length];
    // centred on the aircraft NOW (radio ripples travel with the emitter; anchoring them at the emission point left them
    // hundreds of metres behind at 200 m/s, out of frame)
    const ps = pose(t);
    const c = new THREE.Vector3(...e).applyQuaternion(ps.quat).add(ps.pos);
    // rings face the camera when its position is given (ribbon tangent never runs along the view: no spikes)
    let right = new THREE.Vector3(1, 0, 0).applyQuaternion(ps.quat), up = new THREE.Vector3(0, 1, 0).applyQuaternion(ps.quat);
    if (camPos) {
      const nrm = camPos.clone().sub(c).normalize();
      right = new THREE.Vector3().crossVectors(nrm, new THREE.Vector3(0, 1, 0)).normalize();
      up = new THREE.Vector3().crossVectors(right, nrm).normalize();
    }
    const u = age / life;
    const rad = Math.max(0.5, maxR * (1 - Math.pow(1 - u, 2)));
    const a = strength * Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 1.5) * (1 - u);
    const pts: RibbonPt[] = [];
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2;
      const wob = 1 + 0.035 * Math.sin(th * 3 + k * 1.7) + 0.02 * Math.sin(th * 7 + k);
      const p = c.clone().addScaledVector(right, Math.cos(th) * rad * wob).addScaledVector(up, Math.sin(th) * rad * wob);
      pts.push({ p, w: 0.3 + rad * 0.07, a, c: col, u: (i / SEG) * 3 + k * 0.73 });
    }
    rings.push(pts);
  }
  return (
    <group>
      {rings.map((pts, i) => (pts.length ? <Ribbon key={i} pts={pts} max={SEG + 1} additive noise={0.35} /> : null))}
    </group>
  );
};

/** A B-52 cell with contrails ON by default (owner 3/12/2026: aircraft always show airflow). Thin wrapper over b52.tsx
 *  `B52Cell`; pass contrails={false} only for shots where contrails are wrong (e.g. below the contrail level). */
export const B52CellTrails: React.FC<React.ComponentProps<typeof B52Cell>> = ({ contrails = true, ...p }) => <B52Cell {...p} contrails={contrails} />;

/** Jamming, toned down (Part 2 review): a barely visible heat-haze wake spreading behind and below the EB-66 from its
 *  antenna blisters. Soft, wide, very low alpha, no rings or edges. An illustration of an invisible effect. */
export const JamHaze: React.FC<{ pose: (t: number) => { pos: THREE.Vector3; quat: THREE.Quaternion }; t: number; emitters?: V3[]; life?: number; strength?: number; color?: string }> = ({
  pose,
  t,
  emitters = EB66_EMITTERS.slice(0, 2),
  life = 3,
  strength = 0.05,
  color = SUPPORT_SPEC.jam,
}) => {
  const N = 48;
  const col = new THREE.Color(color);
  return (
    <group>
      {emitters.map((e, j) => (
        <Ribbon
          key={j}
          max={N}
          noise={1}
          pts={Array.from({ length: N }).map((_, i) => {
            const age = ((N - 1 - i) / (N - 1)) * life;
            const te = t - age;
            const ps = pose(te);
            const p = new THREE.Vector3(...e).applyQuaternion(ps.quat).add(ps.pos).add(new THREE.Vector3(0, -3.5 * age, 0)); // sinks as it spreads
            const u = age / life;
            return { p, w: 2 + 26 * Math.sqrt(u), a: strength * Math.sin(Math.PI * Math.min(1, u * 1.4 + 0.05)) * (1 - u), c: col, u: te * 0.9 + j * 0.41 } as RibbonPt;
          })}
        />
      ))}
    </group>
  );
};
