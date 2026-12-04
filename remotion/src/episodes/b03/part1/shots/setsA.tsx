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
import { useFrame } from "@react-three/fiber";
import { V3, LAYER_FX } from "../../../../components/battle3d/Stage";
import { PbrMat, useTexSet } from "../../../../components/battle3d/assets";
import { InstancedGlb } from "../../../../components/battle3d/dem";
import { SplatGround } from "../../../../components/battle3d/ground";
import { Trooper, DressOpts } from "../../../../components/battle3d/troops";
import { C47, Parachute, Cyl, Dugout, Sandbags } from "../../../../components/battle3d/kit";
import { SpriteCloud, Particle } from "../../../../components/battle3d/sprites";
import { Mist } from "../../../../components/battle3d/terrain";
import { useQuality } from "../../../../components/battle3d/quality";
import { fbm, rng, smooth } from "../../../../components/battle3d/tex";
import { DemValley, FLOOR, TOWN, useDbpDem } from "../../../b01/demo/DemValley";
import { ValleyFeatures } from "../../../b01/demo/valleyFeatures";
import { TEX, M } from "../../../b01/demo/sets3d";
import { hillH, kneelT, AmmoBox, TRENCH_HITS } from "../../../b01/demo/sets3d2";
import { Model } from "../../../../components/battle3d/assets";
import { Box } from "../../../../components/battle3d/kit";
import { gaitTime } from "../../../../components/battle3d/troops";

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

/** worn olive-drab paint (canvas, made once): mottled olive, chipped to bare steel at random, rust pits, dust low down.
 *  Drawn in its own colours (material colour = a tint multiplier near white, A26). */
let _paint: THREE.CanvasTexture | null = null;
const paintTex = () => {
  if (_paint) return _paint;
  const N = 512, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const r = rng(515);
  g.fillStyle = "#59603F";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 700; i++) {
    const x = r() * N, y = r() * N, s = 6 + r() * 40;
    g.fillStyle = r() < 0.5 ? `rgba(70,78,48,${0.25 * r()})` : `rgba(110,112,80,${0.18 * r()})`;
    g.beginPath(); g.ellipse(x, y, s, s * (0.4 + r() * 0.6), r() * 3, 0, Math.PI * 2); g.fill();
  }
  // dust and grime gathering towards the bottom of each face
  const gr = g.createLinearGradient(0, 0, 0, N);
  gr.addColorStop(0, "rgba(140,124,92,0)");
  gr.addColorStop(0.7, "rgba(140,124,92,0.1)");
  gr.addColorStop(1, "rgba(120,100,70,0.35)");
  g.fillStyle = gr; g.fillRect(0, 0, N, N);
  // chips to bare steel, with a dark rim; rust spots; scratches
  for (let i = 0; i < 90; i++) {
    const x = r() * N, y = r() * N, s = 0.8 + r() * (r() < 0.9 ? 2.5 : 7);
    g.fillStyle = "rgba(40,40,32,0.6)"; g.beginPath(); g.arc(x + 0.8, y + 0.8, s * 1.15, 0, Math.PI * 2); g.fill();
    g.fillStyle = r() < 0.75 ? "#6C6C66" : "#6A4630"; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = "rgba(130,130,120,0.25)"; g.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const x = r() * N, y = r() * N; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 60, y + (r() - 0.5) * 20); g.stroke(); }
  // edge wear: a lighter worn band round every face border (box UVs map each face to the whole square)
  g.strokeStyle = "rgba(150,146,128,0.28)"; g.lineWidth = 6; g.strokeRect(3, 3, N - 6, N - 6);
  g.strokeStyle = "rgba(120,118,104,0.18)"; g.lineWidth = 4; g.strokeRect(10, 10, N - 20, N - 20);
  _paint = new THREE.CanvasTexture(c);
  _paint.colorSpace = THREE.SRGBColorSpace;
  _paint.anisotropy = 8;
  return _paint;
};
const useOdMat = (color = OD, rough = 0.62) => {
  const t = useTexSet(TEX.metal, 2);
  return useMemo(() => {
    // `color` sets how dark this part is relative to the standard paint (OD = 1.0)
    const k = new THREE.Color(color).getHSL({ h: 0, s: 0, l: 0 }).l / new THREE.Color(OD).getHSL({ h: 0, s: 0, l: 0 }).l;
    const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(Math.min(1.2, k)), map: paintTex(), roughness: rough, metalness: 0.2, bumpMap: t.map, bumpScale: 0.45 });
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
              <mesh key={s} material={mats.rub} position={[R - 0.012, 0, s * 0.04]} rotation={[0, s * 0.35, 0]} castShadow>
                <boxGeometry args={[0.02, 0.032, 0.06]} />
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

/** Big soft muzzle flash for the hero gun: hot core, a star of flame petals along and across the bore, an additive cone
 *  along the barrel, strong short light (all above the bloom threshold). */
export const HeroFlash: React.FC<{ pos: V3; dir: V3; k: number; seed?: number }> = ({ pos, dir, k, seed = 1 }) => {
  if (k <= 0.08) return null; // a 3–5 frame flash (no lingering glow ball, A31)
  const d = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
  const up = d.clone().cross(side).normalize();
  const at = (a: number, s: number, u: number): V3 => [pos[0] + d.x * a + side.x * s + up.x * u, pos[1] + d.y * a + side.y * s + up.y * u, pos[2] + d.z * a + side.z * s + up.z * u];
  const g = Math.sqrt(k);
  const items: Particle[] = [
    { p: at(0.4, 0, 0), size: 3.8 * g, rot: seed, alpha: k, variant: 0, col: new THREE.Color("#FFF4DA").multiplyScalar(7) },
    { p: at(1.4, 0, 0), size: 3.2 * g, rot: seed + 1, alpha: k * 0.95, variant: 1, col: new THREE.Color("#FFCF80").multiplyScalar(5) },
    { p: at(2.6, 0, 0.08), size: 2.6 * g, rot: seed + 2, alpha: k * 0.85, variant: 2, col: new THREE.Color("#FFAE58").multiplyScalar(4) },
    { p: at(3.8, 0, 0.15), size: 1.9 * g, rot: seed + 3, alpha: k * 0.7, variant: 3, col: new THREE.Color("#FF9A48").multiplyScalar(3.5) },
    { p: at(0.45, 1.0, 0), size: 1.6 * g, rot: seed + 4, alpha: k * 0.8, variant: 1, col: new THREE.Color("#FFC070").multiplyScalar(4) },
    { p: at(0.45, -1.0, 0), size: 1.6 * g, rot: seed + 5, alpha: k * 0.8, variant: 2, col: new THREE.Color("#FFC070").multiplyScalar(4) },
    { p: at(0.45, 0, 0.9), size: 1.3 * g, rot: seed + 6, alpha: k * 0.7, variant: 3, col: new THREE.Color("#FFC070").multiplyScalar(3.5) },
    { p: at(0.45, 0, -0.7), size: 1.1 * g, rot: seed + 7, alpha: k * 0.6, variant: 0, col: new THREE.Color("#FFC070").multiplyScalar(3) },
  ];
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().negate());
  return (
    <group>
      <SpriteCloud items={items} kind="fire" max={8} />
      <mesh position={at(1.5, 0, 0)} quaternion={q} layers={LAYER_FX}>
        <coneGeometry args={[0.75 * g, 3.0, 20, 1, true]} />
        <meshBasicMaterial color={new THREE.Color("#FFD08A").multiplyScalar(3.5)} transparent opacity={0.55 * k} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <pointLight position={at(0.8, 0, 0.4)} intensity={1600 * k} distance={30} decay={2} color="#FFC98E" />
    </group>
  );
};

const NO_DRIFT: V3 = [0, 0, 0];
/** Ground blast ring from a muzzle: a ring of dust pushed outward along the ground, leaves and twigs thrown off the brush. */
export const BlastRing: React.FC<{ at: V3; t: number; seed?: number; radius?: number; leavesFrom?: V3[]; alphaK?: number; drift?: V3 }> = ({ at, t, seed = 1, radius = 8, leavesFrom = [], alphaK = 1, drift = NO_DRIFT }) => {
  const P = useMemo(() => {
    const r = rng(seed * 31 + 7);
    return {
      dust: Array.from({ length: 56 }).map((_, i) => ({ a: (i / 56) * Math.PI * 2 + (r() - 0.5) * 0.1, k: 0.75 + r() * 0.5, s: 0.8 + r() * 0.8, v: Math.floor(r() * 4), sh: 0.85 + r() * 0.3 })),
      leaves: Array.from({ length: 40 }).map(() => ({ src: Math.floor(r() * 1000), v: [(r() - 0.5) * 5, 2.5 + r() * 4, 3 + r() * 6] as V3, s: 0.06 + r() * 0.08, c: r() < 0.6 ? "#4E6B37" : "#7A6A3C", rot: r() * 6 })),
    };
  }, [seed]);
  if (t < 0 || t > 6) return null;
  const dust: Particle[] = P.dust.map((p) => {
    const rad = radius * p.k * (1 - Math.exp(-t * 3.2));
    return {
      p: [at[0] + Math.sin(p.a) * rad + drift[0] * t, at[1] + 0.3 + 0.6 * t * p.k, at[2] + Math.cos(p.a) * rad + drift[2] * t],
      size: p.s * (1.0 + 2.2 * (1 - Math.exp(-t * 1.2))),
      rot: p.a * 3,
      alpha: Math.min(1, t * 12) * 0.26 * alphaK * Math.max(0, 1 - t / 5),
      variant: p.v,
      col: new THREE.Color("#8C7A5C").multiplyScalar(1.3 * p.sh),
    };
  });
  const leaves: Particle[] = [];
  if (leavesFrom.length)
    for (const l of P.leaves) {
      if (t > 3) break;
      const o = leavesFrom[l.src % leavesFrom.length];
      leaves.push({ p: [o[0] + l.v[0] * t, Math.max(at[1], o[1] + l.v[1] * t - 4.9 * t * t * 0.6), o[2] + l.v[2] * t], size: l.s, rot: l.rot + t * 6, alpha: Math.max(0, 1 - t / 3), variant: 0, col: new THREE.Color(l.c).multiplyScalar(1.4) });
    }
  return (
    <group>
      <SpriteCloud kind="smoke" items={dust} max={56} />
      {leaves.length ? <SpriteCloud kind="smoke" items={leaves} max={40} /> : null}
    </group>
  );
};

/** Gun smoke: brown-grey puffs thrown forward out of the muzzle, slowing, then rolling with the wind and thinning (R5). */
export const MuzzleSmoke: React.FC<{ at: V3; dir: V3; t: number; seed?: number; wind?: V3; scale?: number; tone?: number }> = ({ at, dir, t, seed = 1, wind = [1.8, 0.5, 1.2], scale = 1, tone = 1.35 }) => {
  const P = useMemo(() => {
    const r = rng(seed * 17 + 3);
    return Array.from({ length: 48 }).map((_, i) => ({ e: (i / 48) * 0.35, sp: 10 + r() * 14, sx: (r() - 0.5) * 0.35, sy: (r() - 0.5) * 0.25 + 0.05, s: 0.6 + r() * 0.7, v: Math.floor(r() * 4), sh: 0.8 + r() * 0.35, rot: r() * 6 }));
  }, [seed]);
  if (t < 0 || t > 9) return null;
  const d = new THREE.Vector3(...dir).normalize();
  const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
  const items: Particle[] = [];
  for (const p of P) {
    const u = t - p.e;
    if (u <= 0) continue;
    const go = (p.sp * (1 - Math.exp(-u * 2.6))) / 2.6;
    const dirP = d.clone().addScaledVector(side, p.sx).add(new THREE.Vector3(0, p.sy, 0)).normalize();
    const k = Math.min(1, u / 9);
    items.push({
      p: [at[0] + (dirP.x * go + wind[0] * u) * scale, at[1] + (dirP.y * go + wind[1] * u + 0.25 * u * u * 0.1) * scale, at[2] + (dirP.z * go + wind[2] * u) * scale],
      size: p.s * scale * (0.9 + 4.2 * Math.sqrt(k)),
      rot: p.rot + u * 0.15,
      alpha: Math.min(1, u * 10) * 0.42 * (1 - k),
      variant: p.v,
      col: new THREE.Color("#7C7264").multiplyScalar(tone * p.sh),
    });
  }
  return <SpriteCloud kind="smoke" items={items} max={48} />;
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

/** QA r2: closed lids (any colour) read as empty sockets at 1080p. The gun crews instead keep their eyes OPEN but
 *  SQUINTING the whole time (braced for the blast): after the pose (useFrame −1 > pose −2) the eyeball gets a copy of its
 *  own open-eye texture with the upper lid lowered over the top of the iris and the lower lid raised, skin tone, a dark lash
 *  line on the upper lid edge. Same canvas layout as faces.tsx eyeTexture (512 px, iris at the centre, flipY false).
 *  The engine's eyes-shut state is overridden too, so it never shows. */
const SKIN_T = ["#A77E5C", "#9A7352", "#B38966", "#8E6849"]; // = troops.tsx SKIN (seed % 4)
const squintCache = new Map<string, THREE.MeshStandardMaterial>();
const squintMat = (open: THREE.MeshStandardMaterial, seed: number) => {
  const key = open.uuid + ":" + (seed % 4);
  let m = squintCache.get(key);
  if (m) return m;
  const src = open.map?.image as HTMLCanvasElement | undefined;
  const S = 512;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  if (src) g.drawImage(src, 0, 0, S, S);
  const skin = new THREE.Color(SKIN_T[seed % 4]);
  const cy = S / 2 + S * 0.006, R = S * 0.078;
  const sk = "#" + skin.getHexString(), skD = "#" + skin.clone().multiplyScalar(0.78).getHexString();
  // upper lid down to just above the pupil, lower lid up over the bottom of the iris
  const up = cy - R * 0.45, lo = cy + R * 0.62;
  let gr = g.createLinearGradient(0, up - R * 0.6, 0, up);
  gr.addColorStop(0, sk);
  gr.addColorStop(1, skD);
  g.fillStyle = sk;
  g.fillRect(0, 0, S, up - R * 0.6);
  g.fillStyle = gr;
  g.fillRect(0, up - R * 0.6, S, R * 0.6);
  g.fillStyle = "#1E1612";
  g.fillRect(0, up - R * 0.05, S, R * 0.16);
  gr = g.createLinearGradient(0, lo, 0, lo + R * 0.5);
  gr.addColorStop(0, skD);
  gr.addColorStop(1, sk);
  g.fillStyle = gr;
  g.fillRect(0, lo, S, R * 0.5);
  g.fillStyle = sk;
  g.fillRect(0, lo + R * 0.5, S, S);
  g.fillStyle = "rgba(40,28,22,0.6)";
  g.fillRect(0, lo - R * 0.03, S, R * 0.06);
  const t = new THREE.CanvasTexture(c);
  t.flipY = false;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  m = open.clone();
  m.map = t;
  m.roughness = 0.5;
  squintCache.set(key, m);
  return m;
};
export const EyeLids: React.FC<{ seed: number; children: React.ReactNode }> = ({ seed, children }) => {
  const ref = React.useRef<THREE.Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.traverse((o) => {
      const e = o.userData.eyesMesh as THREE.Mesh | undefined;
      if (!e) return;
      const open = (e.userData.openMat ?? (e.userData.openMat = e.material)) as THREE.MeshStandardMaterial;
      e.material = squintMat(open, seed);
    });
  }, -1);
  return <group ref={ref}>{children}</group>;
};
export type CrewDef = { pos: V3; rotY: number; clip: string; seed: number; ears?: boolean; kneel?: number; dress?: DressOpts };
/** bug 36 / R2: the field-default bộ đội cloth washes to skin tone in warm low sun and shows the base body's muscles; a
 *  shade darker, collar, hue held, cloth smoothed and the body slimmed under it (module constant: memo-safe) */
export const PAVN_SUN: DressOpts = { jacket: "#5C5A3A", trousers: "#47452F", collar: true, hold: true, garment: { slim: 0.88, smooth: 24 } };
/** 0..1: hands over the ears from ~0.55 s before a round to ~0.8 s after it */
export const earsK = (frame: number, fires: number[]) => Math.max(0, ...fires.map((f) => sm((frame - (f - 16.5)) / 10.5) * (1 - sm((frame - (f + 24)) / 12))));

/** per-shot control of the firing effects (module constant): dust ring strength/size/drift, smoke wind (local frame) */
export type EmplFx = { ring?: number; ringR?: number; drift?: V3; wind?: V3 };
export const Emplacement: React.FC<{ pos: V3; rotY?: number; fires: number[]; frame: number; seed?: number; crew?: CrewDef[]; elev?: number; net?: boolean; smokeTone?: number; fx?: EmplFx }> = ({ pos, rotY = 0, fires, frame, seed = 1, crew = [], elev = 0.1, net = true, smokeTone, fx }) => {
  const last = [...fires].filter((f) => frame >= f).pop();
  const df = last === undefined ? -1 : frame - last;
  const recoil = df < 0 ? 0 : df < 2 ? df / 2 : Math.exp(-(df - 2) / 12);
  const flash = df < 0 ? 0 : Math.exp(-df / 1.5);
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
  // leaves thrown off the brush on the berm ends either side of the pit mouth
  const brushLeaves = useMemo(() => brush.filter((b) => b.z > 1.8).map((b): V3 => [b.x, b.y + 0.5, b.z]), [brush]);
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
        <EyeLids key={i} seed={c.seed}>
          <Trooper side="pavn" pos={c.pos} rotY={c.rotY} clip={c.clip} t={c.clip === "Fixing_Kneeling" ? kneelT(t, c.kneel ?? 0.4) : t * 0.6 + i} seed={c.seed} dressOpts={c.dress ?? PAVN_SUN} pose={c.ears ? "ears" : undefined} poseK={c.ears ? earsK(frame, fires) : undefined} />
        </EyeLids>
      ))}
      <HeroFlash pos={muzzleAt(gunPos, -Math.PI / 2, elev, 0, 0.1)} dir={dir} k={flash} seed={seed} />
      {last !== undefined ? (
        <>
          <MuzzleSmoke at={[mz[0], mz[1], mz[2] + 0.3]} dir={dir} t={df / 30} seed={seed + 30 + (last ?? 0)} tone={smokeTone} wind={fx?.wind} />
          <BlastRing at={[mz[0], 0.05, mz[2] + 1.2]} t={df / 30} seed={seed + 40} radius={fx?.ringR ?? 7} leavesFrom={brushLeaves} alphaK={fx?.ring ?? 1} drift={fx?.drift} />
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
export const GunSiteA: React.FC<{ fires: number[]; fires2?: number[]; crew?: CrewDef[]; keepOut?: [number, number, number][]; aa?: React.ReactNode; elev?: number; extra?: React.ReactNode; smokeTone?: number; fx?: EmplFx }> = ({ fires, fires2 = [], crew = [], keepOut = [], aa, elev = 0.14, extra, smokeTone, fx }) => {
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
      <Emplacement pos={[0, GUN_Y, 0]} fires={fires} frame={frame} seed={1} crew={crew} elev={elev} smokeTone={smokeTone} fx={fx} />
      <Emplacement pos={[-24, GUN_Y - 1.2, 9]} rotY={0.15} fires={fires2} frame={frame} seed={2} elev={elev + 0.02} smokeTone={smokeTone} fx={fx} />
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
        {/* lighter prop blur discs so the turning propellers read (the kit disc is a faint dark film) */}
        {[-5.4, 5.4].map((z) => (
          <mesh key={"pd" + z} position={[3.6 + 2.27, -0.55 + Math.abs(z) * 0.045, z]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}>
            <cylinderGeometry args={[1.75, 1.75, 0.02, 40]} />
            <meshBasicMaterial color="#8E9088" transparent opacity={0.32} depthWrite={false} />
          </mesh>
        ))}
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
export const GoreChute: React.FC<{ pos: V3; open: number; swing?: number; color?: string; R?: number; collapse?: number; rotY?: number }> = ({ pos, open, swing = 0, color = "#D8CFB6", R = 3.4, collapse = 0, rotY = 0 }) => {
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
    <group position={pos} rotation={[swing * 0.5, rotY, swing]}>
      {/* collapse (0..1, after landing): the canopy sinks, tips over downwind and flattens onto the ground beside the load */}
      <group position={[0, -H * 0.82 * collapse, -R * 0.9 * collapse]} rotation={[-1.25 * collapse, 0, 0]} scale={[1 + 0.25 * collapse, 1 - 0.8 * collapse, 1 + 0.1 * collapse]}>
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

// =============================================================================================================
// Local copy of BaseSet2's dug trench (sets3d2.tsx) for #6 / #10, without the base clutter, aircraft and drop, and with
// every SplatGround/DemValley prop a module constant: BaseSet2 passes inline size/center/segs arrays that SplatGround uses
// as useMemo deps, so it rebuilt its 1.4 km ground every frame (render memory leak rule, 4/12). Geometry and men as in
// BaseSet2 (same coordinates), so the trench is the same trench.
const baseH = (x: number, z: number) => (fbm(x * 0.01, z * 0.01, 4) - 0.5) * 1.2 * smooth(30, 80, Math.abs(x));
const TB_SIZE: [number, number] = [1400, 1400];
const TB_CENTER: [number, number] = [0, -200];
const TB_SEGS_HI: [number, number] = [180, 180];
const TB_SEGS_STD: [number, number] = [90, 90];
const TB_TEX = { grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock };
const TB_NO_MIST: number[] = [];
const tbTint = (x: number, z: number) => new THREE.Color().setHSL(0.1, 0.22, 0.42 + fbm(x * 0.02, z * 0.02, 3) * 0.12);
const tbSplat = (x: number, z: number): [number, number, number] => {
  const dirt = 1 - smooth(250, 450, Math.hypot(x * 0.8, (z + 150) * 0.5)) * 0.8;
  return [1 - dirt, dirt, 0];
};
export const TrenchSetA: React.FC<{ t0: number }> = ({ t0 }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = t0 + frame / 30;
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  const flatBase = useMemo(() => (x: number, z: number, e: number) => (Math.hypot(x - tx, (z - tz) * 0.8) < 700 ? Math.min(e, FLOOR) : e), [tx, tz]);
  const lt = t - t0;
  const duckK = Math.max(0, ...TRENCH_HITS.map((h) => sm((lt - h) / 0.35) * (1 - sm((lt - h - 1.1) / 0.45))));
  const duck = duckK > 0.5;
  const walked = Math.min(5.5, Math.max(0, lt - 0.3) * 1.1);
  const walking = walked < 5.5;
  const walkX = 57 - walked;
  return (
    <group>
      <SplatGround fn={baseH} size={TB_SIZE} center={TB_CENTER} segs={q.name === "high" ? TB_SEGS_HI : TB_SEGS_STD} tint={tbTint} splat={tbSplat} tex={TB_TEX} texScale={1 / 3} />
      <group position={[-tx, -2.5, -tz]}>
        <DemValley dem={dem} mist={TB_NO_MIST} trees={30000} modElev={flatBase} />
      </group>
      <mesh position={[50, -1.3, -89.1]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[25, 1.4]} />
        <PbrMat set={TEX.mud} repeat={4} color="#8C7860" />
      </mesh>
      {Array.from({ length: 24 }).map((_, i) => (
        <mesh key={"d" + i} position={[38.6 + i * 1.0, -1.24, -89.1]} receiveShadow castShadow>
          <boxGeometry args={[0.16, 0.05, 1.0]} />
          <meshStandardMaterial color="#6B5236" roughness={1} />
        </mesh>
      ))}
      {[-88.4, -89.8].map((z, k) => (
        <mesh key={"w" + k} position={[50, -0.65, z]} rotation={[0, k ? 0 : Math.PI, 0]} receiveShadow castShadow>
          <planeGeometry args={[25, 1.3]} />
          <PbrMat set={TEX.planks} repeat={3} color="#B5A486" />
        </mesh>
      ))}
      {Array.from({ length: 13 }).map((_, i) =>
        [-88.45, -89.75].map((z) => (
          <mesh key={"p" + i + z} position={[38 + i * 2, -0.6, z]} castShadow>
            <cylinderGeometry args={[0.06, 0.06, 1.5, 6]} />
            <meshStandardMaterial color="#4E3B27" roughness={1} />
          </mesh>
        )),
      )}
      {[37.5, 62.5].map((x) => (
        <mesh key={"e" + x} position={[x, -0.65, -89.1]} rotation={[0, x < 50 ? Math.PI / 2 : -Math.PI / 2, 0]}>
          <planeGeometry args={[1.4, 1.3]} />
          <PbrMat set={TEX.mud} repeat={1} color="#7A6852" />
        </mesh>
      ))}
      {Array.from({ length: 7 }).map((_, i) => (
        <group key={i}>
          {i !== 2 ? <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[39.5 + i * 3.6, 0, -88.1]} /> : null}
          <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[39.5 + i * 3.6, 0, -90.1]} rot={[0, Math.PI, 0]} />
        </group>
      ))}
      <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[44.22, 0, -88.07]} rot={[0, 0.015, 0]} />
      <Model tint="#C8B88E" file={M("sandbag_wall")} pos={[48.18, 0, -88.07]} rot={[0, -0.015, 0]} />
      <Sandbags path={TB_LOOP} courses={1} y={-0.02} seed={17} color="#B8A67C" />
      <Sandbags path={TB_END} courses={5} seed={41} color="#C8B88E" />
      <Box size={[1.0, 0.2, 0.5]} pos={[46.2, -1.2, -88.72]} color="#6E5A42" />
      <Box size={[1.02, 0.04, 0.52]} pos={[46.2, -1.11, -88.72]} color="#7C6A50" />
      <Box size={[1.02, 0.2, 0.03]} pos={[46.2, -1.2, -88.97]} color="#5E5040" />
      <Trooper side="french" pos={[walkX, -1.3, -89.35]} rotY={-Math.PI / 2} clip={walking ? "Walk_Loop" : "Idle_Loop"} clipB={walking ? "Crouch_Fwd_Loop" : "Crouch_Idle_Loop"} blend={duckK} t={walking ? gaitTime(duck ? "Crouch_Fwd_Loop" : "Walk_Loop", walked) : t} seed={6} />
      <Trooper side="french" pos={[46.2, -1.1, -88.75]} rotY={0} clip="Idle_Loop" clipB="Crouch_Idle_Loop" blend={duckK} t={t} seed={1} pose="aim" shootEvery={duckK < 0.05 ? 0.9 : undefined} />
      <Trooper side="french" pos={[49.85, -1.3, -89.1]} rotY={Math.PI * 0.5} clip="Fixing_Kneeling" t={kneelT(t, 0.3)} seed={2} />
      <AmmoBox pos={[50.3, -1.3, -89.1]} rotY={Math.PI / 2} len={0.62} H={0.15} />
      <Trooper side="french" pos={[53.5, -1.3, -88.72]} rotY={Math.PI * 1.05} clip="Idle_Talking_Loop" clipB="Crouch_Idle_Loop" blend={duckK} t={t + 1.3} seed={3} />
      {TRENCH_HITS.map((h, i) => (
        <SpriteCloud
          key={"dust" + i}
          kind="smoke"
          max={40}
          items={lt < h ? [] : Array.from({ length: 40 }).map((_, k) => {
            // fine falling earth, 2–5 cm grains (bug 34: no cotton wool)
            const u = lt - h - (k % 8) * 0.04;
            const x = 40 + ((k * 37) % 22), z = k % 2 ? -88.42 : -89.78;
            return { p: [x, Math.max(-1.3, -0.05 - 4.9 * u * u), z] as V3, size: 0.025 + (k % 3) * 0.012, rot: k, alpha: u < 0 ? 0 : Math.max(0, 0.9 - u * 0.5), variant: k % 4, col: new THREE.Color("#8C7658").multiplyScalar(1.2) };
          })}
        />
      ))}
    </group>
  );
};
const TB_LOOP: [number, number][] = [[45.78, -88.05], [46.62, -88.05]];
const TB_END: [number, number][] = [[63.0, -90.6], [63.0, -87.6]];

// =============================================================================================================
/** Valley floor overlay for the high views (A32): one canvas over the basin floor, masked by the DEM so it only covers
 *  ground below ~FLOOR + 14 m: blocks of narrow paddy/dry-field strips at their own angles in close dry-season tones,
 *  faint bunds, a low-frequency mottle across block edges. Lies 3 m above the DEM floor, under the river and strip. */
const VF_HALF = 7500, VF_N = 2048;
let _vf: { tex: THREE.CanvasTexture; key: string } | null = null;
const valleyFloorTex = (dem: { elev: (x: number, z: number) => number }, cx: number, cz: number) => {
  const key = cx.toFixed(1) + "," + cz.toFixed(1);
  if (_vf && _vf.key === key) return _vf.tex;
  const c = document.createElement("canvas");
  c.width = c.height = VF_N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(VF_N, VF_N);
  const m = (VF_HALF * 2) / VF_N;
  const hash = (a: number, b: number) => (((Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0) % 1000) / 1000;
  for (let j = 0; j < VF_N; j++) {
    for (let i = 0; i < VF_N; i++) {
      const x = cx - VF_HALF + (i + 0.5) * m, z = cz - VF_HALF + (j + 0.5) * m;
      const e = dem.elev(x, z);
      const mask = Math.min(1, Math.max(0, (FLOOR + 14 - e) / 8));
      const o = (j * VF_N + i) * 4;
      if (mask <= 0) { img.data[o + 3] = 0; continue; }
      const bx = Math.floor((x + 1e5) / 170), bz = Math.floor((z + 1e5) / 130);
      const hb = hash(bx, bz);
      const ang = (hb - 0.5) * 1.2;
      const u = x * Math.cos(ang) + z * Math.sin(ang);
      const strip = Math.floor((u + 1e5) / 11);
      const hs = hash(strip, bx * 7 + bz);
      const bund = ((u + 1e5) % 11) < 0.9 ? 0.86 : 1;
      const mott = 0.92 + 0.16 * fbm(x * 0.0012, z * 0.0012, 3);
      const wet = hb < 0.05 ? 1 : 0; // a few damp plots
      const base = wet ? [150, 150, 108] : hb < 0.55 ? [172, 162, 116] : hb < 0.85 ? [166, 160, 113] : [160, 157, 110];
      const k = (0.97 + hs * 0.06) * (bund < 1 ? 0.93 : 1) * mott;
      img.data[o] = Math.min(255, base[0] * k); img.data[o + 1] = Math.min(255, base[1] * k); img.data[o + 2] = Math.min(255, base[2] * k);
      img.data[o + 3] = Math.round(255 * mask);
    }
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  _vf = { tex, key };
  return tex;
};
export const ValleyFloor: React.FC = () => {
  const dem = useDbpDem();
  const [tx, tz] = dem.toLocal(TOWN.lon, TOWN.lat);
  const tex = useMemo(() => valleyFloorTex(dem, tx, tz), [dem, tx, tz]);
  // draped on the DEM, 4 m above it (the river/strip ribbons sit 14 m above, so they stay on top; a flat sheet cut them)
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(VF_HALF * 2, VF_HALF * 2, 220, 220);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, dem.elev(p.getX(i) + tx, p.getZ(i) + tz) - FLOOR + 4);
    g.computeVertexNormals();
    return g;
  }, [dem, tx, tz]);
  return (
    <mesh geometry={geo} receiveShadow renderOrder={1}>
      <meshStandardMaterial map={tex} transparent roughness={1} depthWrite={false} />
    </mesh>
  );
};

/** QA r1 #18 / R5: a 37 mm burst as a dark grey-black soft puff: a 2-frame white-yellow flash at the centre, then the
 *  puff expands fast and thins out within ~4 s (no brown clump, no lingering orange core). */
export const DarkFlak: React.FC<{ at: V3; t: number; size?: number; seed?: number; wind?: V3 }> = ({ at, t, size = 3, seed = 1, wind = FLAK_WIND }) => {
  const P = useMemo(() => {
    const r = rng(seed * 29 + 11);
    return Array.from({ length: 14 }).map(() => {
      const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1);
      return { d: [Math.sin(b) * Math.cos(a), Math.cos(b) * 0.7, Math.sin(b) * Math.sin(a)] as V3, k: 0.3 + r() * 0.8, s: 0.8 + r() * 0.5, v: Math.floor(r() * 4), sh: 0.85 + r() * 0.3, rot: r() * 6 };
    });
  }, [seed]);
  if (t < 0 || t > 5) return null;
  const grow = 1 - Math.exp(-t * 9);
  const items: Particle[] = P.map((p) => ({
    p: [at[0] + p.d[0] * size * 2.2 * p.k * grow + wind[0] * t, at[1] + p.d[1] * size * 2.2 * p.k * grow + wind[1] * t, at[2] + p.d[2] * size * 2.2 * p.k * grow + wind[2] * t],
    size: size * p.s * (1.2 + 3.4 * (1 - Math.exp(-t * 2.2))),
    rot: p.rot + t * 0.2,
    alpha: Math.min(1, t * 20) * 0.78 * Math.pow(Math.max(0, 1 - t / 5), 1.6),
    variant: p.v,
    col: new THREE.Color("#2C2D30").multiplyScalar(p.sh * 1.3),
  }));
  const fl = t < 0.07 ? 1 - t / 0.07 : 0;
  return (
    <group>
      <SpriteCloud items={items} kind="smoke" max={14} />
      {fl > 0 ? <SpriteCloud kind="fire" max={1} items={[{ p: at, size: size * 1.6, rot: seed, alpha: fl, variant: 0, col: new THREE.Color("#FFF2D0").multiplyScalar(5) }]} /> : null}
    </group>
  );
};
const FLAK_WIND: V3 = [2, 0.3, 0.6];
