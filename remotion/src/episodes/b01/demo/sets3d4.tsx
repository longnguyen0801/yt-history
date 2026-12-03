// Interior sets for the Điện Biên Phủ demo (1 unit = 1 m), added 2/12/2026:
//  - FrenchHQSet: one bay of the French Union command post in the valley (hầm Đờ Cát / GONO PC): half-buried, sandbag walls,
//    timber props, iron beams, arched steel-plate roof over sandbags, the iron desk, a radio set (sources-pending-interiors.md I1–I5)
//  - VMHQSet: a working hut of the Việt Minh campaign command post at Mường Phăng: bamboo and leaf thatch under forest,
//    built against the hillside with a tunnel mouth, split-bamboo table on sunk bamboo legs, split-bamboo bench,
//    pressure lamp, field telephone (I6–I10)
//  - SandTableSet: a sand table (sa bàn) of the valley modelled from the real DEM, studied by generic PAVN figures (I11)
// Every person is GENERIC (no likeness of de Castries, Giáp or anyone real). The maps on the tables are generic schematics.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { InstancedGlb, useDem } from "../../../components/battle3d/dem";
import { PbrMat, TexSet, useTexSet } from "../../../components/battle3d/assets";
import { Trooper, gaitTime } from "../../../components/battle3d/troops";
import { Box, Cyl, Crate, MapSheet, FieldPhone, RadioSet, HangingLamp, Cord } from "../../../components/battle3d/kit";
import { SpriteCloud, Particle } from "../../../components/battle3d/sprites";
import { useQuality } from "../../../components/battle3d/quality";
import { fbm, rng, shade, smooth, pspTex, skyTex } from "../../../components/battle3d/tex";
import { Look, V3 } from "../../../components/battle3d/Stage";
import { RIVER, AIRSTRIP, POINTS } from "./valleyFeatures";

const T = (k: string, res = "1k"): TexSet => ({ map: `battle3d/tex/${k}/diff_${res}.jpg`, normal: `battle3d/tex/${k}/nor_gl_${res}.jpg`, rough: `battle3d/tex/${k}/rough_${res}.jpg` });
const TX = {
  mud: T("brown_mud_02", "2k"),
  forest: T("forest_ground_04", "2k"),
  rock: T("rock_ground"),
  planks: T("old_planks_02"),
  bark: T("bark_brown_02"),
  metal: T("green_metal_rust"),
};
const MODEL = (k: string) => `battle3d/models/${k}.glb`;

/** Interior look: no sky, no fog, warm practical light does the work; daylight only through the door. */
export const lookInterior = (o: Partial<Look> = {}): Look => ({
  bg: "#BEB6A0",
  near: 0.05,
  far: 80,
  sun: { pos: [2, 6, -9], color: "#F4E6CC", intensity: 1.6, shadow: 7, target: [0, 0, -1] },
  hemi: { sky: "#7A7262", ground: "#2E2A24", intensity: 0.32 },
  ambient: 0.1,
  exposure: 1.15,
  focus: 2.5,
  aperture: 0.25,
  ink: 0.18,
  inkFade: [3, 14],
  ao: 0.55,
  bloom: 0.75,
  bloomThreshold: 1.1,
  godRays: 0,
  vignette: 0.6,
  saturation: 0.86,
  ...o,
});

// ---------- code-drawn textures (nothing downloaded) ----------
const texCache = new Map<string, THREE.Texture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, rep: [number, number]) => {
  const k = key + rep.join("x");
  const hit = texCache.get(k);
  if (hit) return hit;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  let seed = 0;
  for (const ch of key) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
  draw(g, rng(seed));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rep[0], rep[1]);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  texCache.set(k, t);
  return t;
};
/** woven split bamboo (nứa đan): a twill of pale strips */
const wovenTex = (rep: [number, number]) =>
  canvasTex("woven", 512, 512, (g, r) => {
    g.fillStyle = "#8E7A52";
    g.fillRect(0, 0, 512, 512);
    const S = 32;
    for (let j = 0; j < 512 / S; j++)
      for (let i = 0; i < 512 / S; i++) {
        const horiz = (i + j) % 4 < 2;
        const l = 0.82 + r() * 0.3;
        g.fillStyle = `rgb(${Math.round(196 * l)},${Math.round(170 * l)},${Math.round(112 * l)})`;
        if (horiz) g.fillRect(i * S + 1, j * S + 3, S - 2, S - 6);
        else g.fillRect(i * S + 3, j * S + 1, S - 6, S - 2);
        g.fillStyle = "rgba(60,45,25,0.35)";
        if (horiz) g.fillRect(i * S, j * S + S - 4, S, 2);
        else g.fillRect(i * S + S - 4, j * S, 2, S);
      }
  }, rep);
/** leaf thatch (lá): overlapping rows of long dry leaves */
const thatchTex = (rep: [number, number]) =>
  canvasTex("thatch", 512, 512, (g, r) => {
    g.fillStyle = "#4E4630";
    g.fillRect(0, 0, 512, 512);
    for (let row = 0; row < 16; row++)
      for (let k = 0; k < 90; k++) {
        const x = r() * 520 - 4, y = row * 32 + r() * 10;
        const l = 0.7 + r() * 0.5;
        g.strokeStyle = `rgba(${Math.round(150 * l)},${Math.round(128 * l)},${Math.round(80 * l)},0.9)`;
        g.lineWidth = 2 + r() * 3;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 8, y + 38 + r() * 10);
        g.stroke();
      }
  }, rep);

// ---------- shared pieces ----------
const Bamboo: React.FC<{ a: V3; b: V3; r?: number; color?: string }> = ({ a, b, r = 0.045, color = "#8C7A48" }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const nodes = Math.max(1, Math.floor(len / 0.35));
  return (
    <group position={mid} quaternion={q}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={[r, r, len, 10]} />
        <meshStandardMaterial color={color} roughness={0.6} />
      </mesh>
      {Array.from({ length: nodes }).map((_, i) => (
        <mesh key={i} position={[0, -len / 2 + ((i + 0.5) * len) / nodes, 0]}>
          <torusGeometry args={[r * 1.02, r * 0.12, 4, 12]} />
          <meshStandardMaterial color={shade(color, 0.7).getStyle()} roughness={0.7} />
        </mesh>
      ))}
    </group>
  );
};
const Timber: React.FC<{ size: V3; pos: V3; rot?: V3; color?: string }> = ({ size, pos, rot = [0, 0, 0], color = "#8A6E4C" }) => (
  <mesh position={pos} rotation={rot} castShadow receiveShadow>
    <boxGeometry args={size} />
    <PbrMat set={TX.bark} repeat={0.6} color={color} />
  </mesh>
);
/** a point given in a figure's own frame (facing +z, its left = +x) -> world; y is absolute */
const rel = (p: V3, rotY: number, v: V3): V3 => [p[0] + v[0] * Math.cos(rotY) + v[2] * Math.sin(rotY), v[1], p[2] - v[0] * Math.sin(rotY) + v[2] * Math.cos(rotY)];
/** a group whose world position the hands can reach for (IK anchor) */
const Anchor = React.forwardRef<THREE.Group, { pos: V3 }>(({ pos }, ref) => <group ref={ref} position={pos} />);
Anchor.displayName = "Anchor";

/** dust and grit shaken from the roof by a nearby hit: soft sprites falling and spreading */
const RoofDust: React.FC<{ t: number; at: number; area: [number, number, number, number]; roofY: number; n?: number; seed?: number }> = ({ t, at, area, roofY, n = 90, seed = 5 }) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }).map(() => ({ x: area[0] + r() * (area[2] - area[0]), z: area[1] + r() * (area[3] - area[1]), d: r() * 0.9, v: 0.4 + r() * 1.0, s: 0.008 + r() * 0.025, v2: Math.floor(r() * 4), sp: r() }));
  }, [n, seed, area]);
  const ps: Particle[] = [];
  for (const p of items) {
    const tt = t - at - p.d;
    if (tt < 0 || tt > 3.2) continue;
    const y = roofY - 0.05 - p.v * tt - 0.5 * tt * tt * 0.6;
    if (y < 0.05) continue;
    // grains fall as small soft specks; a few become a thin haze as they spread
    const grow = p.sp < 0.15 ? 3 + tt * 4 : 1 + tt * 0.3;
    const a = Math.min(1, tt * 6) * (1 - smooth(1.2, 3.2, tt)) * (p.sp < 0.15 ? 0.07 : 0.6);
    ps.push({ p: [p.x + Math.sin(tt * 2 + p.sp * 9) * 0.04 * tt, y, p.z], size: p.s * grow, rot: p.sp * 6, alpha: a, variant: p.v2, col: new THREE.Color("#9C8C6E") });
  }
  return <SpriteCloud items={ps} kind="smoke" max={n} />;
};

/** sandbag wall from a to b: soft pillow-shaped hessian bags, tightly stacked in staggered courses */
const BagWall: React.FC<{ a: [number, number]; b: [number, number]; courses: number; seed: number; color?: string; y0?: number }> = ({ a, b, courses, seed, color = "#B09C74", y0 = 0 }) => {
  const hes = useTexSet({ map: "battle3d/tex/hessian_230/diff_1k.jpg", normal: "battle3d/tex/hessian_230/nor_gl_1k.jpg" }, 1);
  const mesh = useMemo(() => {
    const r = rng(seed);
    const g = new THREE.SphereGeometry(1, 18, 10);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      // pillow: flat top and bottom, squared-off sides, stuffed middle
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
        cols.push(shade(color, 0.8 + r() * 0.3));
      }
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: hes.map, normalMap: hes.normal ?? null, roughness: 1 }), mats.length);
    mats.forEach((mx, i) => {
      m.setMatrixAt(i, mx);
      m.setColorAt(i, cols[i]);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [a, b, courses, seed, color, y0, hes]);
  return <primitive object={mesh} />;
};

// =============================================================================================
// French Union command post: one bay (4.5 m wide, ~6 m deep), the iron desk in the middle, radio on crates at the back left,
// the doorway to the covered trench at the back right.
export const FR_HIT = 82; // frame of the nearby hit (dust, lamp swing, faces turn up)
export const FrenchHQSet: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const W = 2.25, Z0 = -3.6, Z1 = 2.8, ROOF = 2.12;
  const since = (frame - FR_HIT) / 30;
  const hitK = since > 0 ? Math.exp(-since * 1.1) : 0;
  const swing = since > 0 ? 0.16 * Math.exp(-since * 0.8) * Math.sin(since * 7.5) : 0.01 * Math.sin(t * 0.9);
  // one smooth dip of the lamp when the shock hits (no fast flicker: photosensitivity rule, < 3 changes per second)
  const flick = since > 0 ? 1 - 0.3 * Math.exp(-since * 5) * Math.min(1, since * 12) : 1;
  const psp = useMemo(() => {
    const tx = pspTex([3, 5]).clone();
    tx.needsUpdate = true;
    return tx;
  }, []);
  // arched roof of steel plates
  const arch = useMemo(() => {
    const s = 0.42, c = W * 2 + 0.1, R = (c * c) / 4 / (2 * s) + s / 2, half = Math.asin(c / 2 / R);
    const g = new THREE.CylinderGeometry(R, R, Z1 - Z0, 48, 1, true, -half, half * 2);
    g.rotateX(-Math.PI / 2);
    g.translate(0, ROOF + s - R, (Z0 + Z1) / 2);
    return g;
  }, []);
  // hands' anchors
  const aL = useRef<THREE.Group>(null), aR = useRef<THREE.Group>(null);
  const bL = useRef<THREE.Group>(null), bR = useRef<THREE.Group>(null);
  const radioCord = useRef<THREE.Group>(null);
  const handset = useRef<THREE.Object3D | null>(null);
  const reachA = useMemo(() => ({ l: aL, r: aR }), []);
  const reachB = useMemo(() => ({ l: bL, r: bR }), []);
  const cL = useRef<THREE.Group>(null);
  const reachC = useMemo(() => ({ l: cL }), []);
  const DESK: V3 = [-0.05, 0.76, -0.55];
  // the pointing finger moves along a line on the map, pauses, then the hit
  const u = Math.min(1, Math.max(0, (t - 0.6) / 2.2));
  // figures stand 0.1–0.2 m from the desk edge and lean 0.55–0.65 so every palm reaches the desk (skill error 32);
  // after the hit they only straighten a little: the hands stay pinned on the desk while the heads turn up
  const PA: V3 = [-0.15, 0, -1.14], RA = 0.05, PB: V3 = [0.98, 0, -0.55], RB = -Math.PI / 2 + 0.12;
  const PC: V3 = [-1.35, 0, -1.75], RC = 0.55;
  const tip = rel(PA, RA, [-0.24 + 0.22 * u, DESK[1] + 0.015 + (since > 0 ? Math.min(0.02, since * 0.1) : 0), 0.4 - 0.03 * u]);
  const upLook: V3 = [0.2, 2.4, -0.6];
  const lookK = since > 0 ? Math.min(0.55, since * 3) * Math.max(0.2, 1 - Math.max(0, since - 1.6) * 0.5) : 0;
  // heads turn up SMOOTHLY (0.6 s) after the hit and back down after ~2 s: the look target is blended, never switched
  // (switching the target in one frame snapped the heads up; owner: "nhún nhún không biết làm gì")
  const ss = (x: number) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
  const upU = since > 0 ? ss(since / 0.6) * (1 - ss((since - 2.2) / 1.0)) : 0;
  void lookK;
  const mixV = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  return (
    <group>
      {/* floor of trodden earth */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, (Z0 + Z1) / 2]} receiveShadow>
        <planeGeometry args={[W * 2 + 1, Z1 - Z0 + 1]} />
        <PbrMat set={TX.mud} repeat={2} color="#8E7C62" />
      </mesh>
      {/* sandbag walls with timber props */}
      <BagWall a={[-W, Z0]} b={[-W, Z1]} courses={9} seed={301} color="#B4A27A" />
      <BagWall a={[W, Z0]} b={[W, Z1]} courses={9} seed={302} color="#B4A27A" />
      <BagWall a={[-W, Z0 - 0.05]} b={[0.45, Z0 - 0.05]} courses={9} seed={303} color="#AE9C74" />
      <BagWall a={[1.35, Z0 - 0.05]} b={[W, Z0 - 0.05]} courses={9} seed={304} color="#AE9C74" />
      <BagWall a={[-W, Z1]} b={[W, Z1]} courses={9} seed={305} color="#B4A27A" />
      {/* earth behind the bags (so no gaps show light) */}
      <Box size={[0.3, 2.8, Z1 - Z0 + 0.6]} pos={[-W - 0.35, 1.4, (Z0 + Z1) / 2]} color="#3A3026" />
      <Box size={[0.3, 2.8, Z1 - Z0 + 0.6]} pos={[W + 0.35, 1.4, (Z0 + Z1) / 2]} color="#3A3026" />
      <Box size={[W * 2 + 1, 2.8, 0.3]} pos={[0, 1.4, Z1 + 0.35]} color="#3A3026" />
      {/* back wall behind the bags, up into the arch, with the doorway left open */}
      <Box size={[W + 0.88, 2.8, 0.3]} pos={[(-W - 0.5 + 0.38) / 2, 1.4, Z0 - 0.35]} color="#3A3026" />
      <Box size={[W - 0.92, 2.8, 0.3]} pos={[(1.42 + W + 0.5) / 2, 1.4, Z0 - 0.35]} color="#3A3026" />
      <Box size={[1.1, 0.85, 0.3]} pos={[0.9, 2.3, Z0 - 0.35]} color="#3A3026" />
      {[-2.9, -1.45, 0, 1.45, 2.5].map((z) =>
        [-1, 1].map((sx) => <Timber key={`${z}${sx}`} size={[0.16, ROOF, 0.16]} pos={[sx * (W - 0.28), ROOF / 2, z]} color="#7E6448" />),
      )}
      {[-1, 1].map((sx) => (
        <Timber key={sx} size={[0.18, 0.2, Z1 - Z0]} pos={[sx * (W - 0.28), ROOF - 0.02, (Z0 + Z1) / 2]} color="#6E5640" />
      ))}
      {/* iron beams across, rusted */}
      {[-3.2, -2.2, -1.2, -0.2, 0.8, 1.8].map((z) => (
        <group key={z} position={[0, ROOF + 0.1, z]}>
          <mesh castShadow>
            <boxGeometry args={[W * 2 + 0.2, 0.012, 0.11]} />
            <PbrMat set={TX.metal} repeat={0.5} color="#8A6A52" />
          </mesh>
          <mesh position={[0, 0.07, 0]} castShadow>
            <boxGeometry args={[W * 2 + 0.2, 0.13, 0.012]} />
            <PbrMat set={TX.metal} repeat={0.5} color="#7E6250" />
          </mesh>
          <mesh position={[0, 0.14, 0]} castShadow>
            <boxGeometry args={[W * 2 + 0.2, 0.012, 0.11]} />
            <PbrMat set={TX.metal} repeat={0.5} color="#8A6A52" />
          </mesh>
        </group>
      ))}
      {/* arched steel plates (dark holes read as the pierced plate) with sandbag courses showing above at the ends */}
      <mesh geometry={arch} castShadow receiveShadow>
        <meshStandardMaterial map={psp} color="#9A8E78" roughness={0.6} metalness={0.35} side={THREE.DoubleSide} />
      </mesh>
      {/* the iron desk */}
      <group position={DESK}>
        <Box size={[1.7, 0.035, 0.9]} pos={[0, -0.018, 0]} color="#4A4E44" rough={0.5} />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => <Cyl key={`${sx}${sz}`} r={0.022} h={0.74} pos={[sx * 0.8, -0.4, sz * 0.4]} color="#3A3D36" rough={0.5} seg={10} />),
        )}
        <Box size={[1.6, 0.03, 0.03]} pos={[0, -0.6, 0.4]} color="#3A3D36" />
        <Box size={[1.6, 0.03, 0.03]} pos={[0, -0.6, -0.4]} color="#3A3D36" />
        {/* map a little right of centre so the officer at the right end can put a finger on it */}
        <MapSheet pos={[0.14, 0.002, 0.02]} w={1.0} d={0.72} rotY={0.04} seed={3} />
        {/* a folded second sheet, a notebook, a pencil */}
        <MapSheet pos={[-0.62, 0.004, 0.22]} w={0.34} d={0.26} rotY={-0.3} seed={8} />
        {/* notebook and pencil at the left end, clear of the right-hand officer's palm */}
        <Box size={[0.16, 0.012, 0.22]} pos={[-0.66, 0.006, -0.22]} rot={[0, 0.25, 0]} color="#3E4A5A" />
        <Cyl r={0.004} h={0.15} pos={[-0.5, 0.014, -0.3]} rot={[0, 0, Math.PI / 2]} color="#5B6B3A" seg={6} />
      </group>
      {/* radio set on ammunition crates, back left; its aerial lead runs up through the roof */}
      <Crate pos={[-1.62, 0, -2.75]} s={0.75} rotY={0.1} />
      <RadioSet pos={[-1.62, 0.53, -2.72]} rotY={0.25} cordRef={radioCord} dial={0.6 + Math.sin(t * 0.3) * 0.05} />
      <Crate pos={[1.55, 0, 1.9]} s={0.7} rotY={-0.2} />
      <Crate pos={[1.6, 0.49, 1.85]} s={0.55} rotY={0.3} />
      {/* doorway timber frame and the covered trench beyond (sandbags and boards) */}
      <Timber size={[0.14, 1.9, 0.14]} pos={[0.45, 0.95, Z0 - 0.05]} />
      <Timber size={[0.14, 1.9, 0.14]} pos={[1.35, 0.95, Z0 - 0.05]} />
      <Timber size={[1.1, 0.16, 0.16]} pos={[0.9, 1.92, Z0 - 0.05]} />
      <Box size={[0.95, 0.3, 0.3]} pos={[0.9, 2.1, Z0 - 0.05]} color="#3A3026" />
      <group position={[0.9, 0, Z0 - 2.2]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[1.2, 4.4]} />
          <PbrMat set={TX.mud} repeat={1} color="#9C8A6E" />
        </mesh>
        <BagWall a={[-0.62, 2.1]} b={[-0.62, -2.2]} courses={7} seed={311} />
        <BagWall a={[0.62, 2.1]} b={[0.62, -2.2]} courses={7} seed={312} />
        {/* the trench turns at its end: a lit sandbag face, not empty sky */}
        <BagWall a={[-0.7, -2.15]} b={[0.7, -2.15]} courses={9} seed={313} color="#BCA982" />
        <Box size={[1.6, 2.2, 0.3]} pos={[0, 1.1, -2.5]} color="#5A4A38" />
        {[1.6, 0.9, 0.2].map((z) => (
          <mesh key={z} position={[0, 1.66, z]} castShadow receiveShadow>
            <boxGeometry args={[1.6, 0.05, 0.6]} />
            <PbrMat set={TX.planks} repeat={0.5} color="#8F7A5E" />
          </mesh>
        ))}
      </group>
      {/* light: a hanging lantern over the desk (see I5: lantern type not sourced), daylight down the trench */}
      <HangingLamp pos={[0.15, ROOF + 0.02, -0.5]} kind="hurricane" swing={swing} swingZ={swing * 0.5} on={flick} cable={0.2} power={0.55} />
      <HangingLamp pos={[-0.75, ROOF + 0.02, -2.7]} kind="hurricane" swing={swing * 0.7} on={flick * 0.8} cable={0.3} power={0.45} shadowMap={512} />
      {/* officers (generic): one points at the map, one leans on the desk, one on the radio handset */}
      <Anchor ref={aL} pos={rel(PA, RA, [0.24, DESK[1], 0.32])} />
      <Anchor ref={aR} pos={tip} />
      <Anchor ref={bL} pos={rel(PB, RB, [0.2, DESK[1], 0.3])} />
      {/* his right shoulder rides 10 cm high in the idle clip: a flat palm cannot reach the desk, so he puts a finger on the map */}
      <Anchor ref={bR} pos={rel(PB, RB, [-0.16, DESK[1] + 0.015, 0.46])} />
      {/* the radio officer steadies himself with his free palm flat on a stack of ammunition boxes at his left */}
      <Crate pos={rel(PC, RC, [0.42, 0, 0.42])} s={0.75} rotY={RC + 0.15} />
      <Crate pos={rel(PC, RC, [0.42, 0.525, 0.44])} s={0.6} rotY={RC + 0.05} />
      <Anchor ref={cL} pos={rel(PC, RC, [0.27, 0.525 + 0.42, 0.3])} />
      <Trooper dressOpts={FR_IN} side="french" pos={PA} rotY={RA} clip="Idle_Loop" t={t * 0.5} seed={6} hat kit={false} pose="point" lean={0.62 - 0.03 * upU} reach={reachA} look={mixV([0.05, 0.75, -0.4], upLook, upU)} lookK={0.45 + 0.1 * upU} />
      <Trooper dressOpts={FR_IN} side="french" pos={PB} rotY={RB} clip="Idle_Loop" t={t * 0.5 + 1.3} seed={1} kit={false} pose="point" lean={0.72 - 0.03 * upU} reach={reachB} look={mixV([0.1, 0.8, -0.45], upLook, upU)} lookK={0.4 + 0.15 * upU} />
      <Trooper dressOpts={FR_IN} side="french" pos={PC} rotY={RC} clip="Idle_Talking_Loop" t={t + 0.6} seed={2} kit={false} pose="phone" holds="receiver" holdRef={handset} reach={reachC} look={upLook} lookK={0.45 * upU} />
      <Cord from={radioCord} to={handset} toOffset={[0, -0.09, 0]} sag={0.35} />
      <RoofDust t={t} at={FR_HIT / 30} area={[-1.6, -2.6, 1.6, 0.6]} roofY={ROOF + 0.05} n={150} />
      {/* fine grit settling in the lamp light */}
      {hitK > 0 ? <RoofDust t={t} at={FR_HIT / 30 + 0.15} area={[-0.4, -1.0, 0.7, 0.0]} roofY={ROOF} n={80} seed={9} /> : null}
    </group>
  );
};

// =============================================================================================
// Việt Minh command-post hut at Mường Phăng: bamboo frame, woven split-bamboo walls, leaf thatch, built against the hillside
// (back wall = cut earth with a timbered tunnel mouth), forest outside the window and door.
export const VM_ENTER = 60;
/** the caller on the field telephone (0.1 m closer to the table than before so his free palm reaches the phone; ShotsInterior's close-up follows) */
export const VM_CALLER: V3 = [-1.12, 0, -0.2];
/** PAVN cloth a shade darker than the field default (it washed out to skin tone under the lamp) + collar; French get a collar too */
const PAVN_IN = { jacket: "#6E6B45", trousers: "#4E4C34", collar: true };
const FR_IN = { collar: true }; // frames the messenger walks in from the tunnel
export const VMHQSet: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const q = useQuality();
  const W = 2.3, Z0 = -3.0, Z1 = 2.6, EAVE = 1.85, RIDGE = 2.75;
  const woven = useMemo(() => wovenTex([3, 1.5]), []);
  const wovenTop = useMemo(() => wovenTex([2, 1.2]), []);
  const thatch = useMemo(() => thatchTex([4, 3]), []);
  const TABLE: V3 = [0.0, 0.74, -0.45];
  const aL = useRef<THREE.Group>(null), aR = useRef<THREE.Group>(null);
  const bL = useRef<THREE.Group>(null), bR = useRef<THREE.Group>(null);
  const cL = useRef<THREE.Group>(null);
  const phoneCord = useRef<THREE.Group>(null);
  const receiver = useRef<THREE.Object3D | null>(null);
  const reachA = useMemo(() => ({ l: aL, r: aR }), []);
  const reachB = useMemo(() => ({ l: bL, r: bR }), []);
  const reachC = useMemo(() => ({ l: cL }), []);
  // writer's pencil moves in small strokes across the notebook
  // the writer sits close in on the bench and bends over the notebook (the seated clip leans back: hands fell short of the table)
  const PA: V3 = [0.08, SEAT_Y, -0.98], PB: V3 = [1.0, 0, -0.6], RB = -Math.PI / 2 + 0.2;
  const BENCH_Z = PA[2] + 0.04;
  const wx = PA[0] - 0.3 + ((t * 0.09) % 0.14) + Math.sin(t * 9) * 0.006, wz = -0.665 + Math.floor((t * 0.09) / 0.14) * 0.018;
  // the pointing officer stands at the right end of the table (0.2 m off the edge) and traces a line across the map
  const u = 0.5 + 0.5 * Math.sin(t * 0.7 - 1);
  // (with a pointer stick: a bare finger cannot reach the map from the table end, the figures' arms are short)
  const tip = rel(PB, RB, [-0.12 + 0.22 * u, TABLE[1] + 0.012, 0.68]);
  // messenger: out of the tunnel mouth, walks to the table
  // the messenger walks in, slows, and TURNS over 0.7 s while still stepping (owner: an instant snap read as
  // "spinning on the spot"); he keeps his pack on (it used to vanish at the same frame)
  const TURN = 21;
  const turnK = Math.min(1, Math.max(0, (frame - VM_ENTER) / TURN));
  const turnE = turnK * turnK * (3 - 2 * turnK);
  const walkD = Math.min(1, frame / VM_ENTER) * 1.15 + 0.12 * turnE;
  const walking = frame < VM_ENTER + TURN;
  const outside = useMemo(() => {
    const r = rng(41);
    const bam: { x: number; y: number; z: number; s: number }[] = [], ban: typeof bam = [];
    for (let i = 0; i < Math.round(40 * Math.max(0.5, q.trees)); i++) {
      const a = -Math.PI * 0.1 + r() * Math.PI * 1.2, rr = 3.6 + r() * 9;
      const p = { x: Math.cos(a) * rr * (a > Math.PI / 2 ? 1 : -1) * 0 + (r() - 0.5) * 18, y: 0, z: 3.4 + r() * 10, s: 0.8 + r() * 0.6 };
      (i % 3 ? bam : ban).push(p);
    }
    for (let i = 0; i < 14; i++) bam.push({ x: -3.6 - r() * 8, y: 0, z: -2.5 + r() * 6, s: 0.8 + r() * 0.5 });
    return { bam, ban };
  }, [q.trees]);
  return (
    <group>
      {/* trodden earth floor and the forest floor outside */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <PbrMat set={TX.forest} repeat={10} color="#9A8C70" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, (Z0 + Z1) / 2]} receiveShadow>
        <planeGeometry args={[W * 2, Z1 - Z0]} />
        <PbrMat set={TX.mud} repeat={2} color="#8C7658" />
      </mesh>
      {/* back: the hillside cut away, earth and rock, with the timbered tunnel mouth */}
      <mesh position={[0, 2, Z0 - 0.4]} receiveShadow castShadow>
        <boxGeometry args={[12, 4, 0.8]} />
        <PbrMat set={TX.rock} repeat={2} color="#8E7A60" />
      </mesh>
      <group position={[1.25, 0, Z0 + 0.02]}>
        <Box size={[0.95, 1.85, 0.05]} pos={[0, 0.92, -0.05]} color="#0E0C0A" shadow={false} />
        <Timber size={[0.13, 1.95, 0.13]} pos={[-0.52, 0.97, 0]} />
        <Timber size={[0.13, 1.95, 0.13]} pos={[0.52, 0.97, 0]} />
        <Timber size={[1.2, 0.15, 0.15]} pos={[0, 1.95, 0]} />
        {/* a faint lamp far down the tunnel */}
        <mesh position={[0.1, 1.2, -0.04]}>
          <sphereGeometry args={[0.03, 8, 6]} />
          <meshBasicMaterial color={new THREE.Color("#FFD9A0").multiplyScalar(2.2)} toneMapped={false} />
        </mesh>
      </group>
      {/* bamboo frame */}
      {[-1, 1].map((sx) =>
        [Z0 + 0.15, -1.0, 0.9, Z1 - 0.1].map((z) => <Bamboo key={`${sx}${z}`} a={[sx * (W - 0.05), 0, z]} b={[sx * (W - 0.05), EAVE + 0.05, z]} r={0.055} />),
      )}
      {[Z0 + 0.15, -1.0, 0.9, Z1 - 0.1].map((z) => (
        <Bamboo key={"ridge" + z} a={[0, 0, z]} b={[0, RIDGE, z]} r={0.05} />
      )).slice(0, 0)}
      <Bamboo a={[0, RIDGE, Z0 - 0.2]} b={[0, RIDGE, Z1 + 0.3]} r={0.06} />
      {[-1, 1].map((sx) => (
        <Bamboo key={"plate" + sx} a={[sx * (W - 0.05), EAVE, Z0 - 0.2]} b={[sx * (W - 0.05), EAVE, Z1 + 0.3]} r={0.05} />
      ))}
      {[Z0 + 0.2, -1.9, -0.9, 0.1, 1.1, 2.1].map((z) =>
        [-1, 1].map((sx) => <Bamboo key={`raf${z}${sx}`} a={[sx * (W + 0.35), EAVE - 0.2, z]} b={[0, RIDGE + 0.03, z]} r={0.035} color="#9A8650" />),
      )}
      {/* tie beams across, at eave height */}
      {[-1.0].map((z) => (
        <Bamboo key={"tie" + z} a={[-W, EAVE - 0.05, z]} b={[W, EAVE - 0.05, z]} r={0.045} />
      ))}
      {/* leaf thatch, both slopes */}
      {[-1, 1].map((sx) => {
        const run = W + 0.45, rise = RIDGE + 0.08 - (EAVE - 0.25);
        const len = Math.hypot(run, rise), ang = Math.atan2(rise, run);
        return (
          <mesh key={"th" + sx} position={[(sx * run) / 2, EAVE - 0.25 + rise / 2 + 0.06, (Z0 + Z1) / 2 + 0.05]} rotation={[0, 0, sx * ang]} castShadow receiveShadow>
            <boxGeometry args={[len, 0.08, Z1 - Z0 + 0.7]} />
            <meshStandardMaterial map={thatch} roughness={1} color="#C8BA94" />
          </mesh>
        );
      })}
      {/* woven split-bamboo walls; window in the left wall, door in the right */}
      {[
        { x: -W, z0: Z0 + 0.15, z1: -1.3, y0: 0, y1: EAVE },
        { x: -W, z0: -1.3, z1: 0.3, y0: 0, y1: 0.95 },
        { x: -W, z0: 0.3, z1: Z1 - 0.1, y0: 0, y1: EAVE },
        { x: W, z0: Z0 + 0.15, z1: 0.55, y0: 0, y1: EAVE },
        { x: W, z0: 1.5, z1: Z1 - 0.1, y0: 0, y1: EAVE },
        { x: W, z0: 0.55, z1: 1.5, y0: 1.75, y1: EAVE },
      ].map((p, i) => (
        <mesh key={"wall" + i} position={[p.x, (p.y0 + p.y1) / 2, (p.z0 + p.z1) / 2]} rotation={[0, Math.PI / 2, 0]} castShadow receiveShadow>
          <planeGeometry args={[p.z1 - p.z0, p.y1 - p.y0]} />
          <meshStandardMaterial map={woven} roughness={0.95} color="#B9A67E" side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, EAVE / 2, Z1 - 0.1]} castShadow receiveShadow>
        <planeGeometry args={[W * 2, EAVE]} />
        <meshStandardMaterial map={woven} roughness={0.95} color="#B9A67E" side={THREE.DoubleSide} />
      </mesh>
      {/* the table: bamboo legs sunk in the ground, top of woven split bamboo (I8) */}
      <group position={TABLE}>
        <mesh position={[0, -0.02, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.6, 0.03, 0.9]} />
          <meshStandardMaterial map={wovenTop} roughness={0.9} color="#D2BE90" />
        </mesh>
        {[-1, 1].map((sx) => (
          <Bamboo key={"edge" + sx} a={[-0.82, -0.03, sx * 0.46]} b={[0.82, -0.03, sx * 0.46]} r={0.03} />
        ))}
        {[-1, 1].map((sx) => [-1, 1].map((sz) => <Bamboo key={`leg${sx}${sz}`} a={[sx * 0.74, -0.04, sz * 0.4]} b={[sx * 0.74, -TABLE[1] - 0.05, sz * 0.4]} r={0.035} />))}
        <MapSheet pos={[0.06, 0.002, 0.03]} w={0.95} d={0.68} rotY={-0.05} seed={5} />
        {/* the writer's pad, long side towards him so his whole hand lies on it */}
        <Box size={[0.16, 0.012, 0.22]} pos={[-0.15, 0.008, -0.14]} rot={[0, -0.15, 0]} color="#A89E86" />
        {/* turned so the empty cradle forks run across the caller's reach: his left palm rests on the lid between them */}
        <FieldPhone pos={[-0.62, 0.0, 0.25]} rotY={Math.PI / 2} inUse cordRef={phoneCord} />
      </group>
      {/* phone line out through the wall */}
      <Cyl r={0.004} h={2.6} pos={[-1.6, 0.95, -0.2]} rot={[0, 0, Math.PI / 2 - 0.35]} color="#1A1917" seg={5} />
      {/* split-bamboo bench behind the table */}
      <group position={[0.05, 0, BENCH_Z]}>
        {[-0.06, 0, 0.06].map((dz) => (
          <Bamboo key={"slat" + dz} a={[-0.65, 0.43, dz]} b={[0.65, 0.43, dz]} r={0.03} color="#A8935C" />
        ))}
        {[-0.55, 0.55].map((x) => (
          <Bamboo key={"bl" + x} a={[x, 0.42, 0]} b={[x, 0, 0]} r={0.03} />
        ))}
      </group>
      {/* pressure lamp from the ridge (I9) */}
      <HangingLamp pos={[0.1, RIDGE - 0.02, -0.4]} kind="pressure" swing={0.012 * Math.sin(t * 1.1)} cable={0.95} power={0.75} />
      {/* forest outside */}
      <InstancedGlb file={MODEL("tree_broadleaf_a")} points={outside.bam} scale={0.8} seed={3} tint="#B8BC98" />
      <InstancedGlb file={MODEL("banana")} points={outside.ban} scale={0.7} seed={4} tint="#B8BC98" />
      {/* figures (generic PAVN officers and a messenger) */}
      <Anchor ref={aL} pos={rel(PA, 0, [0.22, TABLE[1], 0.32])} />
      <Anchor ref={aR} pos={[wx, TABLE[1] + 0.02, wz]} />
      <Anchor ref={bL} pos={rel(PB, RB, [0.2, TABLE[1], 0.36])} />
      <Anchor ref={bR} pos={tip} />
      <Anchor ref={cL} pos={[TABLE[0] - 0.69, TABLE[1] + 0.185, TABLE[2] + 0.25]} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={PA} rotY={0} clip="Sitting_Idle_Loop" t={t} seed={3} hat={false} kit={false} pose="write" holds="pencil" reach={reachA} look={[wx, TABLE[1], wz]} lookK={0.6} lean={0.46} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={PB} rotY={RB} clip="Idle_Talking_Loop" t={t + 0.7} seed={9} hat kit={false} pose="point" holds="pointer" reach={reachB} lean={0.5} look={tip} lookK={0.5} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={VM_CALLER} rotY={Math.PI / 2 - 0.55} clip="Idle_Talking_Loop" t={t + 0.2} seed={5} kit={false} pose="phone" holds="receiver" holdRef={receiver} reach={reachC} lean={0.12} />
      <Cord from={phoneCord} to={receiver} toOffset={[0, -0.09, 0]} sag={0.12} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={[1.3, 0, Z0 + 0.1 + walkD]} rotY={(-Math.PI / 2 - 0.6) * turnE} clip={walking ? "Walk_Loop" : "Idle_Loop"} t={walking ? gaitTime("Walk_Loop", walkD + 0.25 * turnE) : t} seed={11} kit />
    </group>
  );
};
/** pelvis offset for the seated clip on a 0.43 m bench (measured on stills) */
export const SEAT_Y = 0.0;

// =============================================================================================
// Sand table (sa bàn) of the Điện Biên Phủ valley, from the Copernicus DEM, under the forest canopy.
const DEM_INFO = "battle3d/dem/dbp_height.json";
const SAND_FLOOR = 482;
const SAND = { cx: -500, cz: 0, hx: 5480, hz: 6450, S: 6450, vx: 2.5 };
export const SAND_TOP = 0.86; // world height of the model's base (tray floor)
/** world position on the sand table of a lon/lat point */
export const useSandModel = () => {
  const dem = useDem(DEM_INFO, 512);
  return useMemo(() => {
    const toModel = (lon: number, lat: number): [number, number] => {
      const [x, z] = dem.toLocal(lon, lat);
      return [(x - SAND.cx) / SAND.S, (z - SAND.cz) / SAND.S];
    };
    const hAt = (mx: number, mz: number) => (Math.max(0, dem.elev(mx * SAND.S + SAND.cx, mz * SAND.S + SAND.cz) - SAND_FLOOR) * SAND.vx) / SAND.S + 0.012;
    return { dem, toModel, hAt };
  }, [dem]);
};
const SandModel: React.FC = () => {
  const { toModel, hAt } = useSandModel();
  const q = useQuality();
  const geo = useMemo(() => {
    const W = (SAND.hx * 2) / SAND.S, D = (SAND.hz * 2) / SAND.S;
    const nx = q.name === "high" ? 260 : 170, nz = Math.round((nx * D) / W);
    const g = new THREE.PlaneGeometry(W, D, nx, nz);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    const sand = new THREE.Color("#A99470"), clay = new THREE.Color("#86684A"), top = new THREE.Color("#6A543E"), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const ix = Math.round((x / W + 0.5) * nx), iz = Math.round((z / D + 0.5) * nz);
      const edge = ix === 0 || iz === 0 || ix === nx || iz === nz;
      const h = edge ? 0 : hAt(x, z);
      p.setY(i, h);
      const k = Math.min(1, Math.max(0, (h - 0.02) / 0.06)), k2 = Math.min(1, Math.max(0, (h - 0.1) / 0.12));
      c.copy(sand).lerp(clay, k).lerp(top, k2);
      const n = 0.9 + fbm(x * 40, z * 40, 3) * 0.2;
      col.set([c.r * n, c.g * n, c.b * n], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [hAt, q.name]);
  const river = useMemo(() => {
    const ctrl = RIVER.map(([lon, lat]) => {
      const [x, z] = toModel(lon, lat);
      return new THREE.Vector3(x, 0, z);
    });
    const hx = SAND.hx / SAND.S - 0.01, hz = SAND.hz / SAND.S - 0.01;
    const pts = new THREE.CatmullRomCurve3(ctrl, false, "centripetal")
      .getPoints(200)
      .filter((v) => Math.abs(v.x) < hx && Math.abs(v.z) < hz) // only the part of the river inside the model
      .map((v) => v.setY(hAt(v.x, v.z) + 0.002));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 300, 0.0035, 5, false);
  }, [toModel, hAt]);
  const strip = useMemo(() => {
    const [x0, z0] = toModel(...AIRSTRIP.s), [x1, z1] = toModel(...AIRSTRIP.n);
    return { pos: [(x0 + x1) / 2, hAt((x0 + x1) / 2, (z0 + z1) / 2) + 0.001, (z0 + z1) / 2] as V3, len: Math.hypot(x1 - x0, z1 - z0), rot: Math.atan2(x1 - x0, z1 - z0) };
  }, [toModel, hAt]);
  const pegs = useMemo(
    () =>
      POINTS.map((p) => {
        const [x, z] = toModel(p.lon, p.lat);
        return { x, z, y: hAt(x, z) };
      }),
    [toModel, hAt],
  );
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      <mesh geometry={river}>
        <meshStandardMaterial color="#4F6C82" roughness={0.6} />
      </mesh>
      <mesh position={strip.pos} rotation={[0, strip.rot, 0]} receiveShadow>
        <boxGeometry args={[0.014, 0.002, strip.len]} />
        <meshStandardMaterial color="#E4DCC6" roughness={0.9} />
      </mesh>
      {/* unnamed position markers: small pegs with blank paper tags */}
      {pegs.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]}>
          <Cyl r={0.0035} h={0.05} pos={[0, 0.025, 0]} color="#5A4630" seg={6} />
          <Box size={[0.022, 0.014, 0.002]} pos={[0.012, 0.043, 0]} color="#EFE6D0" rough={0.8} />
        </group>
      ))}
    </group>
  );
};
export const SandTableSet: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;
  const q = useQuality();
  const { toModel, hAt } = useSandModel();
  const TW = (SAND.hx * 2) / SAND.S + 0.1, TD = (SAND.hz * 2) / SAND.S + 0.1;
  // a broad wooden frame round the tray (10 cm): the planners rest their palms flat on it; figures stand 0.18 m off the board edge
  const RIM = 0.1, RIM_Y = SAND_TOP + 0.067, EDGE_X = TW / 2 + RIM + 0.02, EDGE_Z = TD / 2 + RIM + 0.02;
  const rimX = TW / 2 + RIM / 2, rimZ = TD / 2 + RIM / 2;
  /** palm anchor on the frame: lateral offset in the figure's own frame (left = +x), snapped onto the frame's centre line */
  const onRim = (p: V3, rotY: number, side: number, axis: "x" | "z", sign: number): V3 => {
    // palm centre 4 cm outside the frame's centre line: the fingers end at its inner edge, never in the relief
    const w = rel(p, rotY, [side, RIM_Y, 0.25]);
    return axis === "x" ? [sign * (rimX + 0.04), RIM_Y, w[2]] : [w[0], RIM_Y, sign * (rimZ + 0.04)];
  };
  const P13: V3 = [EDGE_X + 0.18, 0, -0.1], P15: V3 = [-EDGE_X - 0.18, 0, -0.35], P17: V3 = [0.35, 0, -EDGE_Z - 0.18], P19: V3 = [-0.55, 0, EDGE_Z + 0.18];
  const R17 = 0.1, R19 = Math.PI - 0.2;
  // the pointer tip traces from the hills in the east towards a peg in the valley
  const target = POINTS[1]; // the peg nearest the eastern hills (unnamed on screen)
  const [px, pz] = toModel(target.lon, target.lat);
  const u = Math.min(1, Math.max(0, (t - 0.8) / 2.6));
  const ex = px + 0.32 * (1 - u), ez = pz - 0.05 * (1 - u);
  const tip: V3 = [ex, SAND_TOP + hAt(ex, ez) + 0.01, ez];
  const aL = useRef<THREE.Group>(null), aR = useRef<THREE.Group>(null);
  const bL = useRef<THREE.Group>(null), bR = useRef<THREE.Group>(null);
  const reachA = useMemo(() => ({ l: aL, r: aR }), []);
  const reachB = useMemo(() => ({ l: bL, r: bR }), []);
  const cL = useRef<THREE.Group>(null), cR = useRef<THREE.Group>(null);
  const dL = useRef<THREE.Group>(null), dR = useRef<THREE.Group>(null);
  const reachC = useMemo(() => ({ l: cL, r: cR }), []);
  const reachD = useMemo(() => ({ l: dL, r: dR }), []);
  const trees = useMemo(() => {
    const r = rng(77);
    const out: { x: number; y: number; z: number; s: number }[] = [];
    while (out.length < Math.round(70 * Math.max(0.5, q.trees))) {
      const a = r() * Math.PI * 2, rr = 8 + r() * 26;
      out.push({ x: Math.cos(a) * rr, y: 0, z: Math.sin(a) * rr, s: 0.9 + r() * 0.5 });
    }
    return out;
  }, [q.trees]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[90, 90]} />
        <PbrMat set={TX.forest} repeat={22} color="#9C9072" />
      </mesh>
      <InstancedGlb file={MODEL("tree_broadleaf_a")} points={trees.filter((_, i) => i % 2 === 0)} tint="#AEB898" />
      <InstancedGlb file={MODEL("tree_broadleaf_b")} points={trees.filter((_, i) => i % 2 === 1)} tint="#AEB898" />
      {/* camouflage net overhead: leafy cover on bamboo poles (casts the dappled shade) */}
      {[-1, 1].map((sx) => [-1, 1].map((sz) => <Bamboo key={`p${sx}${sz}`} a={[sx * 2.9, 0, sz * 3.1]} b={[sx * 2.9, 3.1, sz * 3.1]} r={0.05} />))}
      <LeafCover y={3.15} w={6.6} d={7} />
      {/* the table: planks on trestles; the model sits in a shallow wooden tray */}
      <group position={[0, SAND_TOP, 0]}>
        <mesh position={[0, -0.03, 0]} castShadow receiveShadow>
          <boxGeometry args={[TW + 2 * RIM + 0.04, 0.05, TD + 2 * RIM + 0.04]} />
          <PbrMat set={TX.planks} repeat={1} color="#9C8466" />
        </mesh>
        {[-1, 1].map((sx) => [-1, 1].map((sz) => <Timber key={`l${sx}${sz}`} size={[0.08, SAND_TOP - 0.05, 0.08]} pos={[sx * (TW / 2 - 0.05), -(SAND_TOP - 0.05) / 2 - 0.05, sz * (TD / 2 - 0.05)]} />))}
        {[
          [0, -rimZ, TW, RIM],
          [0, rimZ, TW, RIM],
        ].map(([x, z, w, d], i) => (
          <mesh key={"rim" + i} position={[x, 0.025, z]} castShadow receiveShadow>
            <boxGeometry args={[w, 0.08, d]} />
            <PbrMat set={TX.planks} repeat={0.5} color="#8C7458" />
          </mesh>
        ))}
        {[-1, 1].map((sx) => (
          <mesh key={"rimx" + sx} position={[sx * rimX, 0.025, 0]} castShadow receiveShadow>
            <boxGeometry args={[RIM, 0.08, TD + 2 * RIM]} />
            <PbrMat set={TX.planks} repeat={0.5} color="#8C7458" />
          </mesh>
        ))}
        <SandModel />
      </group>
      {/* planners (generic PAVN figures): one traces an approach with a pointer, one leans in, two watch */}
      <Anchor ref={aL} pos={onRim(P13, -Math.PI / 2, 0.2, "x", 1)} />
      <Anchor ref={aR} pos={tip} />
      <Anchor ref={bL} pos={onRim(P15, Math.PI / 2, 0.2, "x", -1)} />
      <Anchor ref={bR} pos={onRim(P15, Math.PI / 2, -0.2, "x", -1)} />
      <Anchor ref={cL} pos={onRim(P17, R17, 0.2, "z", -1)} />
      <Anchor ref={cR} pos={onRim(P17, R17, -0.2, "z", -1)} />
      <Anchor ref={dL} pos={onRim(P19, R19, 0.2, "z", 1)} />
      <Anchor ref={dR} pos={onRim(P19, R19, -0.2, "z", 1)} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={P13} rotY={-Math.PI / 2} clip="Idle_Talking_Loop" t={t} seed={13} hat={false} kit={false} pose="point" holds="pointer" reach={reachA} lean={0.4} look={tip} lookK={0.55} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={P15} rotY={Math.PI / 2} clip="Idle_Loop" t={t + 0.9} seed={15} hat={false} kit={false} pose="table" reach={reachB} lean={0.45} look={tip} lookK={0.5} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={P17} rotY={R17} clip="Idle_Loop" t={t + 1.7} seed={17} kit={false} look={tip} lookK={0.4} pose="table" reach={reachC} lean={0.42} />
      <Trooper dressOpts={PAVN_IN} side="pavn" pos={P19} rotY={R19} clip="Idle_Loop" t={t + 2.3} seed={19} hat={false} kit={false} look={tip} lookK={0.45} pose="table" reach={reachD} lean={0.42} />
    </group>
  );
};

/** leafy camouflage cover: a sheet of leaf sprites (cast dappled shade) */
const LeafCover: React.FC<{ y: number; w: number; d: number }> = ({ y, w, d }) => {
  const mesh = useMemo(() => {
    const r = rng(91);
    const n = 3200;
    const g = new THREE.CircleGeometry(0.09, 6);
    g.scale(1.6, 0.8, 1);
    const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#5E6E42", roughness: 0.9, side: THREE.DoubleSide }), n);
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = (r() - 0.5) * w, z = (r() - 0.5) * d;
      // a thinner patch right over the table so the model reads in daylight
      const overTable = Math.abs(x) < 1.6 && Math.abs(z) < 1.7;
      if (fbm(x * 0.9, z * 0.9, 5) < (overTable ? 0.62 : 0.42)) {
        o.position.set(0, -100, 0);
      } else o.position.set(x, y + (r() - 0.5) * 0.12, z);
      o.rotation.set(-Math.PI / 2 + (r() - 0.5) * 0.6, r() * Math.PI * 2, (r() - 0.5) * 0.6);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, c.set("#5E6E42").multiplyScalar(0.75 + r() * 0.5));
    }
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [y, w, d]);
  return <primitive object={mesh} />;
};

/** outdoor look for the sand table (daylight under trees) */
export const lookSandTable = (o: Partial<Look> = {}): Look => ({
  sky: skyTex("#8A9DAD", "#CFCBBE", "#E6DECB"),
  hdri: "battle3d/hdri/kloofendal_misty_morning_puresky_2k.hdr",
  envIntensity: 0.45,
  fog: "#C9C6B4",
  fogDensity: 0.02,
  near: 0.05,
  far: 200,
  sun: { pos: [6, 14, 5], color: "#FFE2B8", intensity: 1.7, shadow: 6, target: [0, 0.8, 0] },
  hemi: { sky: "#E0DAC8", ground: "#4A5E50", intensity: 0.6 },
  exposure: 1.05,
  focus: 3,
  aperture: 0.25,
  ink: 0.2,
  inkFade: [4, 30],
  ao: 0.5,
  bloom: 0.5,
  godRays: 0.2,
  vignette: 0.55,
  saturation: 0.85,
  ...o,
});
