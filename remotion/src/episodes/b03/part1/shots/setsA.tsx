// b03 Part 1 · builder A sets: the cold open (13 March 1954, 17:05) and the airfield (28 March / April / 7 May).
// Local wrappers only (no engine edits). Sources (episodes/b01-dien-bien-phu/sources.md unless "b03"):
//   T1 (17:05, 13/3), F6 (Việt Minh 105 mm howitzers: presence only), F2 (guns in an arc round the basin, schematic),
//   b01-W3 (Việt Minh 37 mm AA guns fired at supply transports), T4 (last landing, a Dakota, morning 28/3), G7 (strip
//   1,150 × 30 m, PSP), T12 (after 28/3 supply only by parachute), b01-W2 (rain/grey from mid-April), T10 (7/5), G1, G8,
//   U1 (French paratroopers), U2 (bộ đội).
// Casemates: F1 has NO row for log-and-sandbag casemates, so the guns sit in EARTH emplacements: a dug pit, a horseshoe
// earth berm, cut brush and a leaf screen overhead (brief 4/12/2026). Shovels, flags, trucks, tracers: OFF (R9).
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { V3, LAYER_FX } from "../../../../components/battle3d/Stage";
import { PbrMat, useTexSet } from "../../../../components/battle3d/assets";
import { InstancedGlb } from "../../../../components/battle3d/dem";
import { SplatGround } from "../../../../components/battle3d/ground";
import { Trooper } from "../../../../components/battle3d/troops";
import { C47, Parachute, SmokeBurst, Cyl, Dugout, Sandbags } from "../../../../components/battle3d/kit";
import { SpriteCloud, Particle } from "../../../../components/battle3d/sprites";
import { Mist } from "../../../../components/battle3d/terrain";
import { useQuality } from "../../../../components/battle3d/quality";
import { fbm, rng, smooth } from "../../../../components/battle3d/tex";
import { DemValley, FLOOR, TOWN, useDbpDem } from "../../../b01/demo/DemValley";
import { ValleyFeatures } from "../../../b01/demo/valleyFeatures";
import { TEX, M } from "../../../b01/demo/sets3d";
import { hillH, kneelT } from "../../../b01/demo/sets3d2";

export const sm = (x: number) => {
  const k = Math.min(1, Math.max(0, x));
  return k * k * (3 - 2 * k);
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// =============================================================================================================
// Hero object (Pearl Harbor A6): a 105 mm field howitzer on pneumatic tyres, built in more detail than kit `Howitzer`.
// Local frame: barrel along +x, origin on the ground under the axle. Generic split-trail 105 mm form (F6 sources only
// "105 mm"; no markings, no unit numbers).
const OD = "#4F5442";
const OD_D = "#3D4134";
const STEEL = "#2E302B";
const RUBBER = "#1B1B19";

const useOdMat = (color = OD, rough = 0.62) => {
  const t = useTexSet(TEX.metal, 2);
  return useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.25, bumpMap: t.map, bumpScale: 0.35 });
    return m;
  }, [t.map, color, rough]);
};

const Tyre: React.FC<{ pos: V3; spin?: number; r?: number; tube?: number; mats: { rub: THREE.Material; od: THREE.Material; steel: THREE.Material } }> = ({ pos, spin = 0, r = 0.42, tube = 0.135, mats }) => {
  const R = r + tube;
  return (
    <group position={pos} rotation={[0, 0, spin]}>
      <mesh material={mats.rub} castShadow receiveShadow>
        <torusGeometry args={[r, tube, 18, 48]} />
      </mesh>
      {/* tread lugs: chevrons round the tyre */}
      {Array.from({ length: 44 }).map((_, i) => {
        const a = (i / 44) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, 0, a]}>
            {[-1, 1].map((s) => (
              <mesh key={s} material={mats.rub} position={[R - 0.012, 0, s * 0.05]} rotation={[0, s * 0.5, 0]} castShadow>
                <boxGeometry args={[0.022, 0.035, 0.09]} />
              </mesh>
            ))}
          </group>
        );
      })}
      {/* steel disc wheel, hub, lug nuts */}
      <mesh material={mats.od} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r - 0.03, r - 0.03, 0.2, 32]} />
      </mesh>
      <mesh material={mats.steel} position={[0, 0, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.13, 0.15, 0.08, 20]} />
      </mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return (
          <mesh key={i} material={mats.steel} position={[Math.cos(a) * 0.2, Math.sin(a) * 0.2, 0.105]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.035, 6]} />
          </mesh>
        );
      })}
      <mesh material={mats.od} position={[0, 0, 0.101]}>
        <torusGeometry args={[0.3, 0.012, 6, 32]} />
      </mesh>
    </group>
  );
};

export const BARREL_FRONT = 2.62; // cradle-frame x of the muzzle
export const TRUNNION: V3 = [0.05, 1.08, 0];
/** world point of the muzzle (for flashes and smoke) */
export const muzzleAt = (pos: V3, rotY: number, elev: number, recoil = 0, ahead = 0): V3 => {
  const l = BARREL_FRONT - recoil * 0.95 + ahead;
  const lx = TRUNNION[0] + Math.cos(elev) * l, ly = TRUNNION[1] + Math.sin(elev) * l;
  return [pos[0] + Math.cos(rotY) * lx, pos[1] + ly, pos[2] - Math.sin(rotY) * lx];
};
export const barrelDir = (rotY: number, elev: number): V3 => [Math.cos(rotY) * Math.cos(elev), Math.sin(elev), -Math.sin(rotY) * Math.cos(elev)];

export const HeroHowitzer: React.FC<{ pos: V3; rotY?: number; elev?: number; recoil?: number }> = ({ pos, rotY = 0, elev = 0.1, recoil = 0 }) => {
  const od = useOdMat();
  const odD = useOdMat(OD_D, 0.7);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.45, metalness: 0.55 }), []);
  const rub = useMemo(() => new THREE.MeshStandardMaterial({ color: RUBBER, roughness: 0.92, metalness: 0 }), []);
  const bore = useMemo(() => new THREE.MeshBasicMaterial({ color: "#050505" }), []);
  const mats = { rub, od, steel };
  const trail = (s: number) => {
    // box-section trail from the axle to a spade, opened ~30° each side
    const len = 3.35, ang = s * 0.28;
    return (
      <group position={[-0.15, 0.5, s * 0.22]} rotation={[0, ang, 0]}>
        <group rotation={[0, 0, -0.13]}>
          <mesh material={od} position={[-len / 2, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[len, 0.2, 0.16]} />
          </mesh>
          <mesh material={odD} position={[-len / 2, 0.105, 0]}>
            <boxGeometry args={[len * 0.98, 0.012, 0.2]} />
          </mesh>
          {/* rivet rows along the trail */}
          {Array.from({ length: 12 }).map((_, i) => (
            <mesh key={i} material={steel} position={[-0.2 - i * 0.26, 0.0, 0.082 * (s > 0 ? 1 : -1)]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.01, 6]} />
            </mesh>
          ))}
          {/* spade at the end, dug in */}
          <mesh material={odD} position={[-len + 0.05, -0.28, 0]} rotation={[0, 0, 0.25]} castShadow>
            <boxGeometry args={[0.06, 0.55, 0.55]} />
          </mesh>
          {/* handspike bracket */}
          <mesh material={steel} position={[-len + 0.35, 0.16, 0]} rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[0.07, 0.014, 6, 14, Math.PI]} />
          </mesh>
        </group>
      </group>
    );
  };
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* wheels on pneumatic tyres */}
      <Tyre pos={[0, 0.555, 1.02]} mats={mats} />
      <group rotation={[0, Math.PI, 0]}>
        <Tyre pos={[0, 0.555, 1.02]} mats={mats} />
      </group>
      {/* axle and bottom carriage */}
      <mesh material={steel} position={[0, 0.555, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 1.95, 12]} />
      </mesh>
      <mesh material={od} position={[0, 0.66, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.28, 1.2]} />
      </mesh>
      {trail(1)}
      {trail(-1)}
      {/* shield: two plates with a gap for the barrel, bolted, slight backward rake; apron below */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.42, 1.0, s * 0.55]} rotation={[0, 0, 0.08]}>
          <mesh material={od} castShadow receiveShadow>
            <boxGeometry args={[0.035, 0.8, 0.78]} />
          </mesh>
          {/* top edge folded back, stiffening lip down the outer edge */}
          <mesh material={od} position={[-0.07, 0.46, 0]} rotation={[0, 0, 0.75]} castShadow>
            <boxGeometry args={[0.03, 0.2, 0.78]} />
          </mesh>
          <mesh material={odD} position={[-0.04, 0, s * 0.38]} castShadow>
            <boxGeometry args={[0.09, 0.8, 0.025]} />
          </mesh>
          {Array.from({ length: 6 }).map((_, i) => (
            <mesh key={i} material={steel} position={[0.02, -0.33 + (i % 3) * 0.33, (i < 3 ? -1 : 1) * 0.34]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.016, 0.016, 0.02, 6]} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh material={od} position={[0.4, 0.7, 0]} castShadow>
        <boxGeometry args={[0.035, 0.22, 1.85]} />
      </mesh>
      {/* sight aperture box on the left plate */}
      <mesh material={odD} position={[0.36, 1.2, -0.34]}>
        <boxGeometry args={[0.12, 0.12, 0.12]} />
      </mesh>
      {/* cradle and barrel, elevated about the trunnions */}
      <group position={TRUNNION} rotation={[0, 0, elev]}>
        {/* trunnion bearings */}
        {[-1, 1].map((s) => (
          <mesh key={s} material={odD} position={[0, 0, s * 0.24]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.12, 16]} />
          </mesh>
        ))}
        {/* sleigh with the two recoil cylinders under the tube */}
        <mesh material={od} position={[0.25, -0.17, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 0.2, 0.36]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh material={od} position={[0.4, -0.31, s * 0.095]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 1.75, 18]} />
            </mesh>
            <mesh material={steel} position={[1.29, -0.31, s * 0.095]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.06, 0.07, 0.05, 18]} />
            </mesh>
          </group>
        ))}
        {/* equilibrator springs either side */}
        {[-1, 1].map((s) => (
          <mesh key={"eq" + s} material={odD} position={[-0.1, -0.42, s * 0.3]} rotation={[0, 0, 1.2]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 0.6, 12]} />
          </mesh>
        ))}
        {/* elevating handwheel (left, -z) and traversing handwheel */}
        {[[-0.35, -0.2, -0.46], [-0.6, -0.42, -0.42]].map((p, i) => (
          <group key={"hw" + i} position={p as V3}>
            <mesh material={steel}>
              <torusGeometry args={[0.12, 0.013, 8, 24]} />
            </mesh>
            {[0, 1, 2].map((k) => (
              <mesh key={k} material={steel} rotation={[0, 0, (k * Math.PI) / 3]}>
                <boxGeometry args={[0.24, 0.012, 0.012]} />
              </mesh>
            ))}
            <mesh material={steel} position={[0.1, 0, -0.02]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.09, 6]} />
            </mesh>
          </group>
        ))}
        {/* panoramic sight on its bracket, left of the breech */}
        <mesh material={odD} position={[-0.1, 0.12, -0.3]}>
          <boxGeometry args={[0.14, 0.18, 0.08]} />
        </mesh>
        <mesh material={steel} position={[-0.1, 0.27, -0.3]}>
          <cylinderGeometry args={[0.035, 0.035, 0.16, 12]} />
        </mesh>
        {/* recoiling parts: tube, muzzle, breech ring and block */}
        <group position={[-recoil * 0.95, 0, 0]}>
          <mesh material={od} position={[1.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow receiveShadow>
            <cylinderGeometry args={[0.083, 0.106, 2.55, 28]} />
          </mesh>
          <mesh material={od} position={[BARREL_FRONT - 0.05, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.098, 0.095, 0.12, 28]} />
          </mesh>
          <mesh material={bore} position={[BARREL_FRONT + 0.012, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.053, 0.053, 0.01, 20]} />
          </mesh>
          {/* clamp band where the tube meets the sleigh */}
          <mesh material={steel} position={[0.25, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <cylinderGeometry args={[0.118, 0.118, 0.07, 28]} />
          </mesh>
          <mesh material={od} position={[-0.08, 0, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.34, 0.29, 0.29]} />
          </mesh>
          <mesh material={steel} position={[-0.26, -0.015, 0]} castShadow>
            <boxGeometry args={[0.03, 0.22, 0.22]} />
          </mesh>
          {/* breech operating lever */}
          <mesh material={steel} position={[-0.29, 0.05, 0.13]} rotation={[0, 0, 0.6]}>
            <cylinderGeometry args={[0.016, 0.016, 0.3, 8]} />
          </mesh>
          <mesh material={steel} position={[-0.38, 0.18, 0.13]}>
            <sphereGeometry args={[0.028, 10, 8]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};

/** Big soft muzzle flash for the hero gun: hot core, a star of flame petals along and across the bore, strong light. */
export const HeroFlash: React.FC<{ pos: V3; dir: V3; k: number; seed?: number }> = ({ pos, dir, k, seed = 1 }) => {
  if (k <= 0.01) return null;
  const d = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
  const up = d.clone().cross(side).normalize();
  const at = (a: number, s: number, u: number): V3 => [pos[0] + d.x * a + side.x * s + up.x * u, pos[1] + d.y * a + side.y * s + up.y * u, pos[2] + d.z * a + side.z * s + up.z * u];
  const g = Math.sqrt(k);
  const items: Particle[] = [
    { p: at(0.3, 0, 0), size: 2.6 * g, rot: seed, alpha: k, variant: 0, col: new THREE.Color("#FFF2D0").multiplyScalar(5) },
    { p: at(1.1, 0, 0), size: 2.2 * g, rot: seed + 1, alpha: k * 0.9, variant: 1, col: new THREE.Color("#FFC878").multiplyScalar(4) },
    { p: at(2.0, 0, 0.05), size: 1.7 * g, rot: seed + 2, alpha: k * 0.8, variant: 2, col: new THREE.Color("#FFAA55").multiplyScalar(3.5) },
    { p: at(2.8, 0, 0.1), size: 1.2 * g, rot: seed + 3, alpha: k * 0.6, variant: 3, col: new THREE.Color("#FF9A48").multiplyScalar(3) },
    { p: at(0.35, 0.75, 0), size: 1.1 * g, rot: seed + 4, alpha: k * 0.7, variant: 1, col: new THREE.Color("#FFBE70").multiplyScalar(3.5) },
    { p: at(0.35, -0.75, 0), size: 1.1 * g, rot: seed + 5, alpha: k * 0.7, variant: 2, col: new THREE.Color("#FFBE70").multiplyScalar(3.5) },
    { p: at(0.35, 0, 0.6), size: 0.9 * g, rot: seed + 6, alpha: k * 0.6, variant: 3, col: new THREE.Color("#FFBE70").multiplyScalar(3) },
  ];
  return (
    <group>
      <SpriteCloud items={items} kind="fire" max={8} />
      <pointLight position={at(0.8, 0, 0.4)} intensity={1300 * k} distance={28} decay={2} color="#FFC98E" />
    </group>
  );
};

// =============================================================================================================
// Earth emplacement (local frame: the gun points +z, pit floor y = 0): horseshoe berm, cut brush, leaf screen overhead.
const bermGeo = (R: number, W: number, H: number, a0: number, a1: number, seed: number) => {
  const nu = 72, nv = 14;
  const g = new THREE.PlaneGeometry(1, 1, nu, nv);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const a = a0 + (a1 - a0) * u, s = v * 2 - 1;
    const end = sm(u / 0.12) * sm((1 - u) / 0.12);
    const n = fbm(Math.cos(a) * 2 + seed, Math.sin(a) * 2 + s, 3);
    const r = R + s * (W / 2) * (1 + 0.15 * (n - 0.5));
    const h = H * Math.pow(Math.max(0, 1 - s * s), 0.75) * (0.8 + 0.4 * n) * (0.35 + 0.65 * end) - 0.06;
    p.setXYZ(i, Math.sin(a) * r, h, Math.cos(a) * r);
    uv.setXY(i, (a * R) / 2.5, s * 0.8);
  }
  g.computeVertexNormals();
  return g;
};

const dustFall = (t: number, fires: number[], origin: V3, spread: [number, number], seed: number): Particle[] => {
  const out: Particle[] = [];
  const r = rng(seed);
  const pts = Array.from({ length: 60 }).map(() => ({ x: (r() - 0.5) * spread[0], z: (r() - 0.5) * spread[1], d: r() * 0.25, s: 0.012 + r() * 0.03, v: Math.floor(r() * 4), c: 0.7 + r() * 0.5 }));
  for (const f of fires) {
    const tf = t - f / 30;
    if (tf < 0 || tf > 2.4) continue;
    for (const q of pts) {
      const u = tf - q.d;
      if (u < 0) continue;
      const y = origin[1] - 4.9 * u * u;
      if (y < 0.02) continue;
      out.push({ p: [origin[0] + q.x, y, origin[2] + q.z], size: q.s, rot: q.v, alpha: Math.min(1, u * 10) * 0.9, variant: q.v, col: new THREE.Color("#7E6A4E").multiplyScalar(q.c * 1.4) });
    }
  }
  return out;
};

export type CrewDef = { pos: V3; rotY: number; clip: string; seed: number; ears?: boolean; kneel?: number };
/** 0..1: hands over the ears from ~0.55 s before a round to ~0.8 s after it */
export const earsK = (frame: number, fires: number[]) => Math.max(0, ...fires.map((f) => sm((frame - (f - 16.5)) / 10.5) * (1 - sm((frame - (f + 24)) / 12))));

export const Emplacement: React.FC<{ pos: V3; rotY?: number; fires: number[]; frame: number; seed?: number; crew?: CrewDef[]; elev?: number; net?: boolean }> = ({ pos, rotY = 0, fires, frame, seed = 1, crew = [], elev = 0.1, net = true }) => {
  const last = [...fires].filter((f) => frame >= f).pop();
  const df = last === undefined ? -1 : frame - last;
  const recoil = df < 0 ? 0 : df < 2 ? df / 2 : Math.exp(-(df - 2) / 12);
  const flash = df < 0 ? 0 : Math.exp(-df / 1.9);
  const t = frame / 30;
  const geo = useMemo(() => bermGeo(3.5, 2.6, 1.45, 0.75, Math.PI * 2 - 0.75, seed), [seed]);
  const r = rng(seed * 3 + 1);
  const brush = useMemo(() => {
    const rr = rng(seed * 5 + 2);
    return Array.from({ length: 22 }).map(() => {
      const a = 0.9 + rr() * (Math.PI * 2 - 1.8), rad = 3.3 + (rr() - 0.5) * 1.2;
      return { x: Math.sin(a) * rad, y: 0.9 + rr() * 0.3, z: 0.6 + Math.cos(a) * rad, s: 0.7 + rr() * 0.5 };
    });
  }, [seed]);
  const netPts = useMemo(() => {
    const rr = rng(seed * 7 + 9);
    const out: { x: number; y: number; z: number; s: number }[] = [];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 6; j++) {
      if (rr() < 0.08) continue;
      out.push({ x: -2.7 + i * 0.77 + (rr() - 0.5) * 0.4, y: 2.2 + rr() * 0.2, z: -1.8 + j * 0.8 + (rr() - 0.5) * 0.35, s: 0.8 + rr() * 0.35 });
    }
    return out;
  }, [seed]);
  const grass = useMemo(() => {
    const rr = rng(seed * 11 + 4);
    return Array.from({ length: 70 }).map(() => {
      const a = 0.8 + rr() * (Math.PI * 2 - 1.6), rad = 3.5 + (rr() - 0.5) * 2.2;
      const s = (rad - 3.5) / 1.3;
      return { x: Math.sin(a) * rad, y: 1.4 * Math.pow(Math.max(0, 1 - s * s), 0.75) * 0.8 - 0.1, z: 0.6 + Math.cos(a) * rad, s: 0.6 + rr() * 0.5 };
    });
  }, [seed]);
  const shakeK = df < 0 ? 0 : Math.exp(-df / 6);
  const gunPos: V3 = [0, 0, 1.6];
  // muzzle in emplacement-local coordinates (gun rotY -π/2: its +x is the emplacement's +z)
  const mz = muzzleAt(gunPos, -Math.PI / 2, elev, recoil);
  const dir = barrelDir(-Math.PI / 2, elev);
  void r;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <HeroHowitzer pos={gunPos} rotY={-Math.PI / 2} elev={elev} recoil={recoil} />
      <mesh geometry={geo} position={[0, 0, 0.6]} castShadow receiveShadow>
        <PbrMat set={TEX.mud} repeat={1} color="#A89273" />
      </mesh>
      {/* trampled pit floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, 0.6]} receiveShadow>
        <circleGeometry args={[3.2, 40]} />
        <PbrMat set={TEX.mud} repeat={2} color="#8E7A5E" />
      </mesh>
      <InstancedGlb file={M("bush")} points={brush} tint="#8FA078" seed={seed} />
      <InstancedGlb file={M("grass_tuft")} points={grass} tint="#B8B590" seed={seed + 1} />
      {net ? (
        <group position={[Math.sin(frame * 2.1) * 0.03 * shakeK, Math.sin(frame * 3.3) * 0.04 * shakeK, 0]}>
          {/* leaf screen on a cord net over the pit, four thin poles (generic) */}
          {[[-2.6, -1.8], [2.6, -1.8], [-2.6, 2.4], [2.6, 2.4]].map(([x, z], i) => (
            <Cyl key={i} r={0.045} h={2.4} pos={[x, 1.15, z]} color="#5E4A32" seg={7} />
          ))}
          <InstancedGlb file={M("bush")} points={netPts} tint="#7E9068" seed={seed + 2} />
        </group>
      ) : null}
      {crew.map((c, i) => (
        <group key={i}>
          <Trooper side="pavn" pos={c.pos} rotY={c.rotY} clip={c.clip} t={c.clip === "Fixing_Kneeling" ? kneelT(t, c.kneel ?? 0.4) : t * 0.6 + i} seed={c.seed} pose={c.ears ? "ears" : undefined} poseK={c.ears ? earsK(frame, fires) : undefined} />
        </group>
      ))}
      <HeroFlash pos={muzzleAt(gunPos, -Math.PI / 2, elev, 0, 0.1)} dir={dir} k={flash} seed={seed} />
      {last !== undefined ? (
        <>
          <SmokeBurst origin={[mz[0], mz[1], mz[2] + 0.4]} dir={[0, 0.22, 1]} t={df / 30} seed={seed + 30} />
          <SmokeBurst origin={[0, 0.25, 4.2]} dir={[0, 0.4, 0.6]} t={df / 30} n={18} seed={seed + 40} color="#B09A76" scale={0.8} />
        </>
      ) : null}
      {net ? <SpriteCloud kind="smoke" max={120} items={dustFall(t, fires, [0, 2.15, 0.4], [4.6, 3.6], seed + 50)} /> : null}
    </group>
  );
};

// =============================================================================================================
// The eastern hillside gun site (GunSet2's ground and DEM backdrop, with earth emplacements instead of log casemates).
// Frame: +z = west (towards the basin), -x = north, +x = south. Pads flattened for the gun pits and the AA pit.
export const GUN_Y = 0.8;
export const AA_PAD: [number, number] = [34, -26];
export const siteH = (x: number, z: number) => {
  let y = hillH(x, z);
  const k = 1 - smooth(4, 9, Math.hypot(x - AA_PAD[0], z - AA_PAD[1]));
  return y * (1 - k) + hillH(AA_PAD[0], AA_PAD[1]) * k;
};
export const AA_Y = hillH(AA_PAD[0], AA_PAD[1]);

// SplatGround's useMemo deps include size/center/segs: pass module constants (render memory leak rule, 4/12)
const SITE_SIZE: [number, number] = [320, 520];
const SITE_CENTER: [number, number] = [0, 160];
const SITE_SEGS_HI: [number, number] = [160, 260];
const SITE_SEGS_STD: [number, number] = [96, 156];
const FIELD_SIZE: [number, number] = [700, 1500];
const FIELD_CENTER: [number, number] = [0, -200];
const FIELD_SEGS_HI: [number, number] = [140, 300];
const FIELD_SEGS_STD: [number, number] = [90, 190];
const SITE_TEX = { grass: TEX.forest, dirt: TEX.mud, rock: TEX.rock };
const FIELD_TEX = { grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock };
const MIST_30 = [30];
const MIST_18 = [18];
export const GunSiteA: React.FC<{ fires: number[]; fires2?: number[]; crew?: CrewDef[]; keepOut?: [number, number, number][]; aa?: React.ReactNode; elev?: number; extra?: React.ReactNode }> = ({ fires, fires2 = [], crew = [], keepOut = [], aa, elev = 0.14, extra }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  const ko = (x: number, z: number) => keepOut.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr);
  const veg = useMemo(() => {
    const r = rng(5);
    const pts: { x: number; y: number; z: number; s: number }[] = [];
    let n = 0;
    while (pts.length < Math.round(520 * q.trees) && n < 20000) {
      n++;
      const x = (r() - 0.5) * 300, z = -100 + r() * 260;
      if (Math.hypot(x, z) < 14 || Math.hypot(x + 24, z - 9) < 13 || Math.hypot(x - AA_PAD[0], z - AA_PAD[1]) < 11) continue;
      if (fbm(x * 0.05, z * 0.05, 9) < 0.42) continue;
      if (z > 4 && Math.abs(x) < 70 && r() < 0.85) continue;
      if (ko(x, z)) continue;
      pts.push({ x, y: siteH(x, z) - 0.2, z, s: 0.7 + r() * 0.5 });
    }
    return pts;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.trees, JSON.stringify(keepOut)]);
  const grass = useMemo(() => {
    const r = rng(6);
    return Array.from({ length: Math.round(1800 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * 90, z = -40 + r() * 70;
        return { x, y: siteH(x, z), z, s: 0.8 + r() * 0.7 };
      })
      .filter((p) => Math.hypot(p.x, p.z - 0.6) > 5.2 && Math.hypot(p.x + 24, p.z - 9) > 5.2 && Math.hypot(p.x - AA_PAD[0], p.z - AA_PAD[1]) > 4.2 && !ko(p.x, p.z));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q.trees, JSON.stringify(keepOut)]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color("#6E6A50").multiplyScalar(0.92 + fbm(x * 0.05, z * 0.05, 3) * 0.2), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const dirt = Math.max(1 - smooth(3, 7, Math.hypot(x, z - 0.6)), 1 - smooth(3, 7, Math.hypot(x + 24, z - 9)), 1 - smooth(2.5, 5.5, Math.hypot(x - AA_PAD[0], z - AA_PAD[1])));
      const rock = smooth(0.35, 0.55, slope) * (1 - dirt);
      return [Math.max(0, 1 - dirt - rock), dirt, rock];
    },
    [],
  );
  const ox = 2600;
  const flatEast = useMemo(() => (x: number, _z: number, e: number) => (x - tx > 1400 ? FLOOR + (e - FLOOR) * Math.max(0, 1 - (x - tx - 1400) / 400) : e), [tx]);
  return (
    <group>
      <SplatGround fn={siteH} size={SITE_SIZE} center={SITE_CENTER} segs={q.name === "high" ? SITE_SEGS_HI : SITE_SEGS_STD} tint={tint} splat={splat} tex={SITE_TEX} texScale={1 / 3} />
      <InstancedGlb tint="#1F9A3A" file={M("tree_broadleaf_a")} points={veg.filter((_, i) => i % 2 === 0)} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.filter((_, i) => i % 2 === 1).map((p) => ({ ...p, s: Math.min(1.1, p.s) }))} />
      <InstancedGlb file={M("grass_tuft")} points={grass} tint="#B8B590" />
      <group position={[0, -97, ox]} rotation={[0, Math.PI / 2, 0]}>
        <group position={[-tx, 0, -tz]}>
          <DemValley dem={dem} mist={MIST_30} mistOpacity={0.03} trees={30000} modElev={flatEast} />
        </group>
      </group>
      <Emplacement pos={[0, GUN_Y, 0]} fires={fires} frame={frame} seed={1} crew={crew} elev={elev} />
      <Emplacement pos={[-24, GUN_Y - 1.2, 9]} rotY={0.15} fires={fires2} frame={frame} seed={2} elev={elev + 0.02} />
      {aa}
      {extra}
      <Mist y={-70} size={2000} opacity={0.05} rep={4} />
    </group>
  );
};

// =============================================================================================================
// 37 mm anti-aircraft gun (b01-W3: Việt Minh 37 mm AA regiment 367). Generic form of the period's towed 37 mm automatic
// gun: four-wheel platform with outriggers, pedestal, cradle, long barrel with flash hider, 5-round clip on the breech.
// No shield, no markings (not sourced). Local: barrel points along +z at traverse 0; elevation lifts it.
export const AA37: React.FC<{ pos: V3; traverse: number; elev: number; recoil?: number; clip?: number }> = ({ pos, traverse, elev, recoil = 0, clip = 5 }) => {
  const od = useOdMat("#4A5040", 0.6);
  const odD = useOdMat("#383C31", 0.7);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: STEEL, roughness: 0.45, metalness: 0.55 }), []);
  const brass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#A88A4A", roughness: 0.4, metalness: 0.7 }), []);
  const rub = useMemo(() => new THREE.MeshStandardMaterial({ color: RUBBER, roughness: 0.92 }), []);
  return (
    <group position={pos}>
      {/* platform with four outriggers on jacks, wheels lifted */}
      <mesh material={od} position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 0.16, 2.6]} />
      </mesh>
      {[0, 1, 2, 3].map((k) => {
        const a = (k * Math.PI) / 2 + Math.PI / 4;
        return (
          <group key={k} rotation={[0, a, 0]}>
            <mesh material={odD} position={[0, 0.32, 1.5]} castShadow>
              <boxGeometry args={[0.18, 0.14, 1.6]} />
            </mesh>
            <mesh material={steel} position={[0, 0.12, 2.25]}>
              <cylinderGeometry args={[0.04, 0.04, 0.36, 8]} />
            </mesh>
            <mesh material={odD} position={[0, 0.02, 2.25]}>
              <cylinderGeometry args={[0.16, 0.18, 0.04, 14]} />
            </mesh>
          </group>
        );
      })}
      {[[-0.85, 0.9], [0.85, 0.9], [-0.85, -0.9], [0.85, -0.9]].map(([x, z], i) => (
        <group key={"w" + i} position={[x, 0.42, z]} rotation={[0, Math.PI / 2, 0]}>
          <mesh material={rub} castShadow>
            <torusGeometry args={[0.28, 0.11, 12, 28]} />
          </mesh>
          <mesh material={od} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.24, 0.24, 0.16, 20]} />
          </mesh>
        </group>
      ))}
      {/* traversing top carriage */}
      <group position={[0, 0.5, 0]} rotation={[0, traverse, 0]}>
        <mesh material={od} position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.55, 0.6, 0.18, 24]} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh material={od} position={[s * 0.32, 0.6, -0.05]} castShadow receiveShadow>
              <boxGeometry args={[0.07, 0.95, 0.9]} />
            </mesh>
            {/* layers' seats and handwheels */}
            <mesh material={odD} position={[s * 0.82, 0.55, -0.45]} castShadow>
              <boxGeometry args={[0.36, 0.06, 0.32]} />
            </mesh>
            <mesh material={steel} position={[s * 0.82, 0.3, -0.45]}>
              <cylinderGeometry args={[0.03, 0.03, 0.5, 8]} />
            </mesh>
            <mesh material={steel} position={[s * 0.5, 0.85, -0.15]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.13, 0.013, 8, 22]} />
            </mesh>
          </group>
        ))}
        {/* cradle, elevated about the trunnions at 1.05 m */}
        <group position={[0, 1.05, 0]} rotation={[-elev, 0, 0]}>
          <mesh material={od} position={[0, 0, 0.1]} castShadow receiveShadow>
            <boxGeometry args={[0.36, 0.34, 1.5]} />
          </mesh>
          <group position={[0, 0, -recoil * 0.18]}>
            {/* receiver and 5-round clip on top */}
            <mesh material={odD} position={[0, 0.1, -0.35]} castShadow>
              <boxGeometry args={[0.26, 0.3, 0.8]} />
            </mesh>
            {Array.from({ length: Math.max(0, clip) }).map((_, i) => (
              <group key={i} position={[0, 0.34 + i * 0.035, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
                <mesh material={brass}>
                  <cylinderGeometry args={[0.022, 0.022, 0.25, 10]} />
                </mesh>
                <mesh material={odD} position={[0, -0.17, 0]}>
                  <cylinderGeometry args={[0.004, 0.019, 0.1, 10]} />
                </mesh>
              </group>
            ))}
            <mesh material={steel} position={[0, 0.34, -0.32]}>
              <boxGeometry args={[0.07, 0.06, 0.3]} />
            </mesh>
            {/* recoil-spring jacket and barrel */}
            <mesh material={od} position={[0, 0.02, 0.9]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.075, 0.075, 1.0, 18]} />
            </mesh>
            <mesh material={od} position={[0, 0.02, 2.15]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.038, 0.045, 1.6, 14]} />
            </mesh>
            {/* slotted flash hider */}
            <mesh material={steel} position={[0, 0.02, 3.05]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <cylinderGeometry args={[0.05, 0.058, 0.26, 14]} />
            </mesh>
            {[0, 1, 2, 3].map((k) => (
              <mesh key={k} material={odD} position={[Math.cos(k * 1.57) * 0.056, 0.02 + Math.sin(k * 1.57) * 0.056, 3.05]}>
                <boxGeometry args={[0.012, 0.012, 0.2]} />
              </mesh>
            ))}
          </group>
          {/* ring sight frame (generic) */}
          <mesh material={steel} position={[-0.28, 0.32, 0.55]}>
            <torusGeometry args={[0.13, 0.008, 6, 24]} />
          </mesh>
        </group>
      </group>
    </group>
  );
};
export const aaMuzzle = (pos: V3, traverse: number, elev: number): V3 => {
  const L = 3.2, h = 1.55;
  return [pos[0] + Math.sin(traverse) * Math.cos(elev) * L, pos[1] + h + Math.sin(elev) * L, pos[2] + Math.cos(traverse) * Math.cos(elev) * L];
};

// =============================================================================================================
// A C-47 Dakota with its main gear down (kit C47 has none): oleo legs from the nacelles, tyres that roll with distance.
// Local C47 frame: nose +x, wings along z. Wheel radius 0.62 m; wheel bottom 2.62 m below the fuselage axis.
export const WHEEL_R = 0.62;
export const WHEEL_DROP = 2.62;
export const MAIN_X = 2.9;
export const GearDakota: React.FC<{ pos: V3; heading: number; pitch?: number; roll?: number; prop: number; wheelSpin?: number; gear?: boolean }> = ({ pos, heading, pitch = 0, roll = 0, prop, wheelSpin = 0, gear = true }) => {
  const od = useMemo(() => new THREE.MeshStandardMaterial({ color: "#5C5F50", roughness: 0.6, metalness: 0.3 }), []);
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#8A8C86", roughness: 0.3, metalness: 0.8 }), []);
  const rub = useMemo(() => new THREE.MeshStandardMaterial({ color: RUBBER, roughness: 0.9 }), []);
  return (
    <group position={pos} rotation={[0, heading, 0]}>
      <group rotation={[roll, 0, pitch]}>
        <C47 pos={[0, 0, 0]} prop={prop} />
        {gear
          ? [-5.4, 5.4].map((z) => (
              <group key={z} position={[MAIN_X, 0, z]}>
                {/* twin oleo legs either side of the wheel, drag brace to the nacelle */}
                {[-0.3, 0.3].map((dz) => (
                  <group key={dz}>
                    <mesh material={od} position={[0.05, -1.25, dz]} castShadow>
                      <cylinderGeometry args={[0.075, 0.075, 0.9, 12]} />
                    </mesh>
                    <mesh material={steel} position={[0.05, -1.75, dz]} castShadow>
                      <cylinderGeometry args={[0.055, 0.055, 0.55, 12]} />
                    </mesh>
                  </group>
                ))}
                <mesh material={od} position={[-0.45, -1.35, 0]} rotation={[0, 0, -0.75]} castShadow>
                  <cylinderGeometry args={[0.045, 0.045, 1.3, 8]} />
                </mesh>
                <mesh material={od} position={[0.05, -2.0, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.05, 0.05, 0.66, 10]} />
                </mesh>
                <group position={[0.05, -WHEEL_DROP + WHEEL_R, 0]} rotation={[0, 0, wheelSpin]}>
                  <mesh material={rub} castShadow receiveShadow>
                    <torusGeometry args={[0.42, 0.2, 18, 44]} />
                  </mesh>
                  {/* tread ribs and sidewall bead marks (so the spin reads) */}
                  {Array.from({ length: 36 }).map((_, i) => (
                    <mesh key={"t" + i} material={rub} rotation={[0, 0, (i / 36) * Math.PI * 2]} position={[0, 0, 0]}>
                      <boxGeometry args={[0.022, 1.238, 0.13]} />
                    </mesh>
                  ))}
                  {[-1, 1].map((sd) =>
                    Array.from({ length: 8 }).map((_, i) => (
                      <mesh key={sd + "m" + i} material={od} position={[Math.cos((i * Math.PI) / 4) * 0.47, Math.sin((i * Math.PI) / 4) * 0.47, sd * 0.19]} rotation={[0, 0, (i * Math.PI) / 4]}>
                        <boxGeometry args={[0.07, 0.025, 0.012]} />
                      </mesh>
                    )),
                  )}
                  <mesh material={od} rotation={[Math.PI / 2, 0, 0]}>
                    <cylinderGeometry args={[0.3, 0.3, 0.3, 28]} />
                  </mesh>
                  {[-1, 1].map((sd) => (
                    <group key={"h" + sd}>
                      <mesh material={steel} position={[0, 0, sd * 0.16]} rotation={[Math.PI / 2, 0, 0]}>
                        <cylinderGeometry args={[0.09, 0.11, 0.05, 16]} />
                      </mesh>
                      {Array.from({ length: 6 }).map((_, i) => (
                        <mesh key={i} material={rub} position={[Math.cos((i * Math.PI) / 3) * 0.2, Math.sin((i * Math.PI) / 3) * 0.2, sd * 0.152]} rotation={[Math.PI / 2, 0, 0]}>
                          <cylinderGeometry args={[0.04, 0.04, 0.01, 12]} />
                        </mesh>
                      ))}
                      {Array.from({ length: 10 }).map((_, i) => (
                        <mesh key={"b" + i} material={steel} position={[Math.cos((i * Math.PI) / 5) * 0.27, Math.sin((i * Math.PI) / 5) * 0.27, sd * 0.155]} rotation={[Math.PI / 2, 0, 0]}>
                          <cylinderGeometry args={[0.012, 0.012, 0.015, 6]} />
                        </mesh>
                      ))}
                    </group>
                  ))}
                </group>
              </group>
            ))
          : null}
      </group>
    </group>
  );
};

// =============================================================================================================
// Perforated steel plate (PSP, G7) close-up texture: planks 3.05 × 0.381 m laid across the strip, staggered, three rows
// of round lipped holes, hook-joint seams, mud in the holes, tyre marks. One tile = 1 plank long × 4 planks (1.524 m).
const pspCache: { tex?: THREE.CanvasTexture; bump?: THREE.CanvasTexture } = {};
export const pspFine = () => {
  if (pspCache.tex) return pspCache as { tex: THREE.CanvasTexture; bump: THREE.CanvasTexture };
  const W = 2048, H = 1024; // x: 3.05 m, z: 1.524 m
  const mk = () => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    return c;
  };
  const cc = mk(), cb = mk();
  const g = cc.getContext("2d")!, b = cb.getContext("2d")!;
  const r = rng(404);
  g.fillStyle = "#6E6A5E";
  g.fillRect(0, 0, W, H);
  b.fillStyle = "#808080";
  b.fillRect(0, 0, W, H);
  // wear and rust blotches
  for (let i = 0; i < 900; i++) {
    const x = r() * W, y = r() * H, s = 8 + r() * 60;
    g.fillStyle = r() < 0.5 ? `rgba(110,74,46,${0.05 + 0.1 * r()})` : `rgba(160,154,140,${0.05 + 0.08 * r()})`;
    g.beginPath();
    g.ellipse(x, y, s, s * (0.3 + r() * 0.5), r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  const plankH = H / 4;
  for (let row = 0; row < 4; row++) {
    const y0 = row * plankH, off = row % 2 ? W / 2 : 0;
    // hook-joint seam along the plank edge
    g.fillStyle = "rgba(24,22,18,0.8)";
    g.fillRect(0, y0, W, 6);
    b.fillStyle = "#202020";
    b.fillRect(0, y0, W, 6);
    g.fillStyle = "rgba(190,184,170,0.35)";
    g.fillRect(0, y0 + 6, W, 3);
    // butt joint (plank ends), staggered
    for (const xj of [off % W]) {
      g.fillStyle = "rgba(24,22,18,0.85)";
      g.fillRect(xj - 3, y0, 6, plankH);
      b.fillStyle = "#202020";
      b.fillRect(xj - 3, y0, 6, plankH);
    }
    // two stiffening channels between the hole rows
    for (const k of [1 / 3, 2 / 3]) {
      const yc = y0 + plankH * k;
      g.fillStyle = "rgba(40,37,32,0.35)";
      g.fillRect(0, yc - 5, W, 10);
      b.fillStyle = "#5A5A5A";
      b.fillRect(0, yc - 5, W, 10);
    }
    // three rows of 29 lipped holes (87 per plank)
    for (const k of [1 / 6, 1 / 2, 5 / 6]) {
      const yc = y0 + plankH * k;
      for (let i = 0; i < 29; i++) {
        const xc = (off + (i + 0.5) * (W / 29)) % W;
        const rad = 15;
        const lip = g.createRadialGradient(xc, yc, rad * 0.8, xc, yc, rad * 1.7);
        lip.addColorStop(0, "rgba(205,198,182,0.55)");
        lip.addColorStop(1, "rgba(205,198,182,0)");
        g.fillStyle = lip;
        g.beginPath();
        g.arc(xc, yc, rad * 1.7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = r() < 0.3 ? "#4A3C2C" : "#2A241C";
        g.beginPath();
        g.arc(xc, yc, rad, 0, Math.PI * 2);
        g.fill();
        const bl = b.createRadialGradient(xc, yc, rad * 0.9, xc, yc, rad * 1.8);
        bl.addColorStop(0, "#C8C8C8");
        bl.addColorStop(1, "#808080");
        b.fillStyle = bl;
        b.beginPath();
        b.arc(xc, yc, rad * 1.8, 0, Math.PI * 2);
        b.fill();
        b.fillStyle = "#101010";
        b.beginPath();
        b.arc(xc, yc, rad, 0, Math.PI * 2);
        b.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(cc);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const bump = new THREE.CanvasTexture(cb);
  bump.wrapS = bump.wrapT = THREE.RepeatWrapping;
  bump.anisotropy = 8;
  pspCache.tex = tex;
  pspCache.bump = bump;
  return { tex, bump };
};

/** The strip: 30 m × 1,150 m of PSP along z (G7), centre at z = -275 (south end z = +300). */
export const STRIP = { w: 30, z0: 300, z1: -850 };
export const PspStrip: React.FC<{ tyreMark?: { z0: number; z1: number; x: number }[] }> = ({ tyreMark = [] }) => {
  const { tex, bump } = useMemo(() => pspFine(), []);
  const len = STRIP.z0 - STRIP.z1;
  const t = useMemo(() => {
    const a = tex.clone(), bb = bump.clone();
    for (const x of [a, bb]) {
      x.repeat.set(STRIP.w / 3.05, len / 1.524);
      x.needsUpdate = true;
    }
    return { a, bb };
  }, [tex, bump, len]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.1, (STRIP.z0 + STRIP.z1) / 2]} receiveShadow>
        <planeGeometry args={[STRIP.w, len]} />
        <meshStandardMaterial map={t.a} bumpMap={t.bb} bumpScale={1.2} roughness={0.7} metalness={0.35} polygonOffset polygonOffsetFactor={-2} />
      </mesh>
      {tyreMark.map((m, i) =>
        m.z0 - m.z1 > 0.05 ? (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[m.x, 0.115, (m.z0 + m.z1) / 2]} scale={[0.34, m.z0 - m.z1, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#141210" transparent opacity={0.4} depthWrite={false} polygonOffset polygonOffsetFactor={-4} />
          </mesh>
        ) : null,
      )}
    </group>
  );
};

const fieldH = (x: number, z: number) => (fbm(x * 0.012, z * 0.012, 4) - 0.5) * 1.4 * smooth(25, 70, Math.abs(x));

/** Airfield set for the landing (T4, G7): strip, grass verges, sandbag revetments and dugouts set back, DEM hills behind. */
export const AirfieldA: React.FC<{ children?: React.ReactNode; tyreMark?: { z0: number; z1: number; x: number }[] }> = ({ children, tyreMark }) => {
  const q = useQuality();
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.17, 0.25, 0.36 + fbm(x * 0.02, z * 0.02, 3) * 0.12), []);
  const splat = useMemo(
    () => (x: number, z: number): [number, number, number] => {
      const dirt = clamp01(1 - smooth(16, 24, Math.abs(x))) * 0.85 + clamp01(fbm(x * 0.05, z * 0.05, 3) - 0.55) * 0.6;
      return [1 - clamp01(dirt), clamp01(dirt), 0];
    },
    [],
  );
  const tufts = useMemo(() => {
    const r = rng(12);
    const out: { x: number; y: number; z: number; s: number }[] = [];
    while (out.length < Math.round(2600 * q.trees)) {
      const x = (r() < 0.5 ? -1 : 1) * (17 + r() * 60), z = -150 + r() * 470;
      out.push({ x, y: fieldH(x, z), z, s: 0.8 + r() * 0.8 });
    }
    return out;
  }, [q.trees]);
  const flatBase = useMemo(() => (x: number, z: number, e: number) => (Math.hypot(x - tx, (z - tz) * 0.8) < 700 ? Math.min(e, FLOOR) : e), [tx, tz]);
  return (
    <group>
      <SplatGround fn={fieldH} size={FIELD_SIZE} center={FIELD_CENTER} segs={q.name === "high" ? FIELD_SEGS_HI : FIELD_SEGS_STD} tint={tint} splat={splat} tex={FIELD_TEX} texScale={1 / 3} />
      <group position={[-tx, -2.5, -tz]}>
        <DemValley dem={dem} mist={MIST_18} mistOpacity={0.07} trees={30000} modElev={flatBase} />
      </group>
      <PspStrip tyreMark={tyreMark} />
      <InstancedGlb file={M("grass_tuft")} points={tufts} tint="#B8B590" />
      {/* revetments and dugouts set back from the strip (no people near the landing) */}
      {[[-55, 120, 0.3], [-62, 40, -0.2], [58, 170, 0.1], [64, 60, 0.5], [-70, -60, 0.2], [70, -90, -0.4]].map(([x, z, a], i) => (
        <group key={i}>
          <Dugout pos={[x, fieldH(x, z), z]} rotY={a} seed={i + 3} />
          <Sandbags path={[[x - 4, z + 4], [x + 4, z + 4]]} courses={3} y={fieldH(x, z + 4)} seed={i + 20} />
        </group>
      ))}
      {children}
    </group>
  );
};

// =============================================================================================================
// The basin on the real DEM (town at the origin), with its river, strip and paddies; skirt under the crop edges.
const NO_MIST: number[] = [];
export const ValleyA: React.FC<{ children?: React.ReactNode; mist?: number[]; trees?: number; cleared?: (x: number, z: number) => number }> = ({ children, mist = NO_MIST, trees = 40000, cleared }) => {
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  return (
    <group>
      <group position={[-tx, 0, -tz]}>
        <DemValley dem={dem} mist={mist} mistOpacity={0.05} trees={trees} cleared={cleared} />
        <ValleyFeatures dem={dem} pins={0} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[tx, -220, tz]}>
          <planeGeometry args={[200000, 200000]} />
          <meshStandardMaterial color="#6F7866" roughness={1} />
        </mesh>
      </group>
      {children}
    </group>
  );
};
/** world point (town origin) on the DEM surface + `up` metres */
export const useValleyPt = () => {
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  return useMemo(
    () => (lon: number, lat: number, up = 0): V3 => {
      const [x, z] = dem.toLocal(lon, lat);
      return [x - tx, dem.elev(x, z) - FLOOR + up, z - tz];
    },
    [dem, tx, tz],
  );
};

/** Thin smoke drifting with the wind: evenly spaced phases (i/N), ≥ 150 particles, size ≥ 3× spacing, low alpha (R5). */
export const ThinSmokeA: React.FC<{ at: V3; t: number; n?: number; life?: number; rise?: number; s0?: number; s1?: number; wind?: V3; alpha?: number; col?: string; seed?: number }> = ({
  at, t, n = 160, life = 40, rise = 120, s0 = 20, s1 = 140, wind = [4, 0, 1.5], alpha = 0.16, col = "#8E8A82", seed = 1,
}) => {
  const P = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }).map((_, i) => ({ ph: i / n, rot: r() * 6, v: Math.floor(r() * 4), sh: 0.9 + r() * 0.2 }));
  }, [n, seed]);
  const base = new THREE.Color(col);
  const items: Particle[] = P.map((p) => {
    const age = (((t + 1000) / life + p.ph) % 1) * life;
    const u = age / life;
    const meander = Math.sin(age * 0.11 + p.ph * 6) * s0 * 0.4;
    return {
      p: [at[0] + wind[0] * age + meander, at[1] + rise * Math.sqrt(u), at[2] + wind[2] * age + meander * 0.6],
      size: s0 + (s1 - s0) * Math.sqrt(u),
      rot: p.rot + age * 0.02,
      alpha: alpha * Math.min(1, u * 10) * (1 - u),
      variant: p.v,
      col: base.clone().multiplyScalar(p.sh),
    };
  });
  return <SpriteCloud items={items} kind="smoke" max={n} />;
};

/** A supply chute falling from a door with the aircraft's velocity: drag, canopy opening, sway (as chuteAt in sets3d2). */
export const chuteFrom = (door: V3, vel: V3, dt: number, i: number) => {
  if (dt < 0) return null;
  const k = 1.5;
  const drift = (1 - Math.exp(-k * dt)) / k;
  const fall = dt < 0.9 ? 4.9 * dt * dt : 4.9 * 0.81 + 7 * (dt - 0.9);
  return {
    pos: [door[0] + vel[0] * drift, door[1] - fall, door[2] + vel[2] * drift] as V3,
    open: smooth(0.6, 1.4, dt),
    swing: Math.sin(dt * 1.7 + i) * 0.12 * smooth(0.6, 1.4, dt),
  };
};
export { Parachute, LAYER_FX };

/** Supply canopy in more detail than kit `Parachute` for closer views: 16 gores bulging between the rigging lines,
 *  a flared skirt, a vent, 16 lines gathered to the riser over a strapped load. open 0..1. */
export const GoreChute: React.FC<{ pos: V3; open: number; swing?: number; color?: string; R?: number }> = ({ pos, open, swing = 0, color = "#D8CFB6", R = 3.4 }) => {
  const geo = useMemo(() => {
    const nu = 64, nv = 12, G = 16;
    const g = new THREE.SphereGeometry(1, nu, nv, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const a = Math.atan2(z, x);
      const bulge = 1 + 0.06 * Math.abs(Math.sin((a * G) / 2));
      const skirt = y < 0.25 ? 1 + (0.25 - y) * 0.35 : 1;
      p.setXYZ(i, x * bulge * skirt, y * 0.72, z * bulge * skirt);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  const k = 0.25 + 0.75 * open;
  const H = 5.6;
  const lines = useMemo(
    () =>
      Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const top = new THREE.Vector3(Math.cos(a) * R * 1.05, H + R * 0.05, Math.sin(a) * R * 1.05);
        const bot = new THREE.Vector3(0, 0.9, 0);
        const mid = top.clone().add(bot).multiplyScalar(0.5);
        const len = top.distanceTo(bot);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(bot).normalize());
        return { mid, len, q };
      }),
    [R],
  );
  return (
    <group position={pos} rotation={[swing * 0.5, 0, swing]}>
      <group scale={[k, 1, k]}>
        <mesh geometry={geo} position={[0, H, 0]} scale={[R, R * (0.75 + 0.25 * (1 - open)), R]} castShadow>
          <meshStandardMaterial color={color} roughness={0.95} side={THREE.DoubleSide} />
        </mesh>
        {lines.map((l, i) => (
          <mesh key={i} position={l.mid} quaternion={l.q}>
            <cylinderGeometry args={[0.012, 0.012, l.len, 3]} />
            <meshBasicMaterial color="#4A4436" />
          </mesh>
        ))}
      </group>
      <mesh position={[0, 0.45, 0]} castShadow>
        <boxGeometry args={[0.9, 0.75, 0.75]} />
        <meshStandardMaterial color="#6A5C40" roughness={1} />
      </mesh>
      {[-0.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 0.45, 0]}>
          <boxGeometry args={[0.05, 0.77, 0.77]} />
          <meshStandardMaterial color="#3A342A" roughness={1} />
        </mesh>
      ))}
    </group>
  );
};
