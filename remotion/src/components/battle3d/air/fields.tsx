// Night rice fields north of Hà Nội (Đông Anh / Phù Lỗ area), December 1972: drained stubble paddies cut by low bunds, a
// raised earth dike with a footpath, a bamboo-fringed village line, low cloud, a distant orange glow of burning wreckage on
// the horizon (light and smoke only: no wreck detail, no people near it), and a small group of generic figures walking
// along the dike with hand torches (figures OFF by default, see `people`). Local metres, own origin (NOT the hanoi.tsx map origin): the dike runs along z,
// people walk towards -z (north), the glow is far ahead.
//
// Sourcing (CLAUDE.md R2/R9): 1972 militia/civilian dress is not sourced yet → figures stay small, dark, plain shirts
// (side "porter" body with dark cloth, conical hat or bare head; no 1954 helmet badge, no packs, no rifles). Hand torches
// (đuốc) come from the shot list ("ánh đuốc") → prop `torches`, can be set to 0 until a source is recorded.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { V3 } from "../Stage";
import { rng } from "../tex";
import { useGltf } from "../assets";
import { SpriteCloud, Particle } from "../sprites";
import { Trooper, gaitTime } from "../troops";
import { Glow, Glows, LightEvent, MOON_1972, moonDir } from "./sky";

// ---------------------------------------------------------------------------------------------------------------
// textures drawn in code (nothing to license)

let paddyC: THREE.CanvasTexture | null = null;
/** 240 m tile of drained paddies: irregular plots, lighter bunds, stubble rows, darker damp hollows and a few puddles. */
export const paddyTex = () => {
  if (paddyC) return paddyC;
  const S = 2048, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(1972);
  g.fillStyle = "#3E392E";
  g.fillRect(0, 0, S, S);
  // plots: rows of uneven widths, each row split into uneven plots, each plot its own tone and stubble direction
  let y = 0;
  while (y < S) {
    const h = 120 + r() * 220;
    let x = 0;
    while (x < S) {
      const w = 160 + r() * 340;
      const k = 0.55 + r() * 0.7;
      g.fillStyle = `rgb(${Math.round(84 * k)},${Math.round(78 * k)},${Math.round(58 * k)})`;
      g.fillRect(x + 4, y + 4, w - 8, h - 8);
      // stubble rows (rice cut in the 10th-month harvest, short stalks in lines)
      g.strokeStyle = `rgba(${170 + r() * 40},${150 + r() * 30},${100 + r() * 20},0.3)`;
      g.lineWidth = 1.5;
      const vert = r() < 0.5;
      for (let s = 6; s < (vert ? w : h) - 6; s += 6 + r() * 2) {
        g.beginPath();
        if (vert) {
          g.moveTo(x + s, y + 6);
          g.lineTo(x + s + (r() - 0.5) * 4, y + h - 6);
        } else {
          g.moveTo(x + 6, y + s);
          g.lineTo(x + w - 6, y + s + (r() - 0.5) * 4);
        }
        g.stroke();
      }
      // damp hollows / standing water in some plots
      if (r() < 0.35) {
        g.fillStyle = `rgba(12,14,18,${0.45 + r() * 0.4})`;
        g.beginPath();
        g.ellipse(x + w * (0.3 + r() * 0.4), y + h * (0.3 + r() * 0.4), w * (0.15 + r() * 0.25), h * (0.1 + r() * 0.25), r() * 3, 0, Math.PI * 2);
        g.fill();
      }
      // bund (bờ): a lighter raised earth line around the plot
      g.strokeStyle = "rgba(160,146,112,0.95)";
      g.lineWidth = 5 + r() * 3;
      g.strokeRect(x + 2, y + 2, w - 4, h - 4);
      x += w;
    }
    y += h;
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  paddyC = t;
  return t;
};

let waterC: THREE.CanvasTexture | null = null;
/** standing-water patch: irregular soft edge (alpha), faint ripples and stubble breaking the surface */
const waterTex = () => {
  if (waterC) return waterC;
  const S = 256, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(404);
  for (let i = 0; i < 26; i++) {
    const x = S * (0.2 + r() * 0.6), y = S * (0.25 + r() * 0.5), rad = S * (0.12 + r() * 0.2);
    const grd = g.createRadialGradient(x, y, 0, x, y, rad);
    grd.addColorStop(0, "rgba(255,255,255,0.9)");
    grd.addColorStop(0.7, "rgba(255,255,255,0.6)");
    grd.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(x, y, rad * 1.6, rad, 0, 0, Math.PI * 2);
    g.fill();
  }
  // stubble tufts poking through: small dark dashes
  g.globalCompositeOperation = "destination-out";
  for (let i = 0; i < 500; i++) {
    g.fillStyle = `rgba(0,0,0,${0.4 + r() * 0.5})`;
    g.fillRect(r() * S, r() * S, 1 + r() * 2, 2 + r() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  waterC = t;
  return t;
};

let earthC: THREE.CanvasTexture | null = null;
const earthTex = () => {
  if (earthC) return earthC;
  const S = 512, c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const r = rng(61);
  g.fillStyle = "#6A604C";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const k = r();
    g.fillStyle = k < 0.45 ? "rgba(60,70,40,0.35)" : k < 0.8 ? "rgba(40,34,26,0.3)" : "rgba(160,150,120,0.25)";
    g.fillRect(r() * S, r() * S, 2 + r() * 8, 1 + r() * 4);
  }
  // footpath worn along the top (texture v axis = along the dike)
  const grd = g.createLinearGradient(0, 0, S, 0);
  grd.addColorStop(0.35, "rgba(150,135,105,0)");
  grd.addColorStop(0.5, "rgba(150,135,105,0.45)");
  grd.addColorStop(0.65, "rgba(150,135,105,0)");
  g.fillStyle = grd;
  g.fillRect(0, 0, S, S);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  earthC = t;
  return t;
};

// ---------------------------------------------------------------------------------------------------------------

/** Dike cross-section: top width, height, slope run. Top surface at DIKE_H. */
export const DIKE_H = 1.8;
const DIKE_TOP = 3.6, DIKE_RUN = 3.2;

const dikeGeo = (len: number) => {
  // trapezoid prism along z, from z = +len/2 to -len/2, with a slight wobble so it is not ruler-straight
  const prof: [number, number][] = [[-DIKE_TOP / 2 - DIKE_RUN, -0.2], [-DIKE_TOP / 2, DIKE_H], [DIKE_TOP / 2, DIKE_H], [DIKE_TOP / 2 + DIKE_RUN, -0.2]];
  const segs = 240;
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const z = len / 2 - (i / segs) * len;
    const wob = Math.sin(z * 0.004) * 6 + Math.sin(z * 0.017) * 1.2;
    prof.forEach(([x, y], j) => {
      pos.push(x + wob, y + (j === 1 || j === 2 ? Math.sin(z * 0.11) * 0.04 : 0), z);
      uv.push(j / 3, -z / 6);
    });
  }
  for (let i = 0; i < segs; i++)
    for (let j = 0; j < 3; j++) {
      const a = i * 4 + j, b = a + 4;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
/** x of the dike centre line at z (follows the same wobble as the geometry). */
export const dikeX = (z: number) => Math.sin(z * 0.004) * 6 + Math.sin(z * 0.017) * 1.2;

/** Instanced CC0 GLB keeping all materials (leaves alpha-tested). */
export const GlbInstances = (p: React.ComponentProps<typeof Glb>) => <Glb {...p} />;
const Glb: React.FC<{ file: string; points: { x: number; y: number; z: number; s: number; ry?: number; rx?: number; rz?: number; sv?: [number, number, number] }[]; tint?: string }> = ({ file, points, tint = "#6A7660" }) => {
  const gltf = useGltf(file);
  const meshes = useMemo(() => {
    const o = new THREE.Object3D();
    const mats = points.map((p) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, "YXZ");
      if (p.sv) o.scale.set(p.s * p.sv[0], p.s * p.sv[1], p.s * p.sv[2]);
      else o.scale.setScalar(p.s);
      o.updateMatrix();
      return o.matrix.clone();
    });
    const out: THREE.InstancedMesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const src = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mat = src.map((x) => {
        const c = (x as THREE.MeshStandardMaterial).clone();
        if (c.color) c.color.multiply(new THREE.Color(tint));
        c.roughness = 1;
        c.metalness = 0;
        if (c.transparent) {
          // BLEND leaf cards → alpha-tested, two-sided, mip-mapped with a very low cutoff: far away the mips average a
          // leaf cluster into a soft solid crown (a dense silhouette) instead of vanishing into bare branches
          c.transparent = false;
          c.alphaTest = 0.03;
          c.side = THREE.DoubleSide;
          c.depthWrite = true;
        }
        return c;
      });
      const im = new THREE.InstancedMesh(geo, mat.length === 1 ? mat[0] : mat, points.length);
      mats.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.instanceMatrix.needsUpdate = true;
      out.push(im);
    });
    return out;
  }, [gltf, points, tint]);
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// Hand torch carried in a figure's right hand: follows the hand bone every frame (after the walk clip has posed it),
// stays upright, flame sprites + glow + a small warm point light (smooth flicker, never a strobe).

const Torch: React.FC<{ figRef: React.RefObject<THREE.Group | null>; t: number; seed: number }> = ({ figRef, t, seed }) => {
  const grp = useRef<THREE.Group>(null);
  const light = useRef<THREE.PointLight>(null);
  const hand = useRef<THREE.Object3D | null>(null);
  const tmp = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    if (!figRef.current || !grp.current) return;
    if (!hand.current) hand.current = figRef.current.getObjectByName("hand_r") ?? null;
    const h = hand.current;
    if (!h) return;
    h.updateWorldMatrix(true, false);
    h.getWorldPosition(tmp);
    grp.current.position.copy(tmp); // the stick's grip point sits IN the fist
  }, 0);
  const fl = 1 + 0.08 * Math.sin(t * 9.1 + seed) + 0.05 * Math.sin(t * 14.3 + seed * 2) + 0.03 * Math.sin(t * 23.7 + seed * 3);
  const r = rng(seed * 11);
  const P = useMemo(() => Array.from({ length: 10 }).map(() => ({ ph: r(), x: (r() - 0.5) * 0.06, z: (r() - 0.5) * 0.06, v: Math.floor(r() * 4), rot: r() * 6 })), [r]);
  const fire: Particle[] = P.map((p) => {
    const u = ((t * 2.2 + p.ph) % 1 + 1) % 1;
    return { p: [p.x * (1 - u), 0.5 + u * 0.28, p.z * (1 - u)], size: 0.16 * (1.1 - 0.7 * u), rot: p.rot + u, alpha: Math.min(1, u * 5) * (1 - u), variant: p.v, col: new THREE.Color(u < 0.4 ? "#FFD08A" : "#FF7A2A").multiplyScalar(3) };
  });
  const smoke: Particle[] = P.slice(0, 6).map((p) => {
    const u = ((t * 0.5 + p.ph) % 1 + 1) % 1;
    return { p: [p.x * 3 + u * 0.5, 0.8 + u * 1.6, p.z * 3], size: 0.15 + u * 0.6, rot: p.rot, alpha: (1 - u) * 0.25, variant: p.v, col: new THREE.Color("#3A3632") };
  });
  const glow: Glow[] = [{ p: [0, 0.56, 0], size: 0.18, color: new THREE.Color("#FFB060"), intensity: 1.4 * fl, minPx: 2, core: 0.6 }];
  return (
    <group ref={grp}>
      {/* stick: grip at the hand (origin), burning head ~0.5 m up */}
      <mesh position={[0, 0.2, 0]}>
        <cylinderGeometry args={[0.018, 0.022, 0.62, 6]} />
        <meshStandardMaterial color="#3A2A1C" roughness={1} />
      </mesh>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.035, 0.03, 0.09, 8]} />
        <meshStandardMaterial color="#1A1410" emissive="#FF6A20" emissiveIntensity={0.6 * fl} roughness={1} />
      </mesh>
      <SpriteCloud items={fire} kind="fire" max={12} />
      <SpriteCloud items={smoke} kind="smoke" max={8} selfLit />
      <Glows items={glow} max={1} />
      <pointLight ref={light} position={[0, 0.65, 0]} color="#FF9A48" intensity={6 * fl} distance={18} decay={2} />
    </group>
  );
};

// ---------------------------------------------------------------------------------------------------------------

export type FieldWalker = { lane: number; start: number; seed: number; hat?: boolean; torch?: boolean; speed?: number };

export const PHULO_WALKERS: FieldWalker[] = [
  { lane: -0.5, start: -4.0, seed: 3, hat: true, torch: true },
  { lane: 0.45, start: -5.6, seed: 5, hat: true },
  { lane: -0.2, start: -7.4, seed: 9, hat: false },
  { lane: 0.5, start: -8.9, seed: 12, hat: true, torch: true },
  { lane: -0.45, start: -10.6, seed: 14, hat: true },
];

/** Where the burning wreck glow sits (far ahead, a little right of the dike line). */
export const GLOW_AT: V3 = [260, 0, -2600];

/** Light events for a CloudDeck over the fields: the steady orange glow of the fire under the cloud base. Distant cool-white
 *  flashes are passed in by the caller. */
export const fieldsGlowEvents = (k = 0.05): LightEvent[] => [{ pos: [GLOW_AT[0], 40, GLOW_AT[2]], t: -30, intensity: k, color: "#FFB060", radius: 600, kind: "steady" }];

const DimFigure: React.FC<{ w: FieldWalker; t: number; dressOpts: { jacket: string; trousers: string } }> = ({ w, t, dressOpts }) => {
  const ref = useRef<THREE.Group>(null);
  const v = w.speed ?? 1.05; // m/s, an unhurried walk on a dike at night
  const z = w.start - v * t;
  const x = dikeX(z) + w.lane;
  return (
    <>
      <group ref={ref}>
        {/* faces -z (rotY = π): steps go the way the figure faces */}
        <Trooper side="porter" pos={[x, DIKE_H, z]} rotY={Math.PI} clip="Walk_Loop" t={gaitTime("Walk_Loop", v * t) + w.seed * 0.37} seed={w.seed} hat={w.hat !== false} kit={false} dressOpts={dressOpts} />
      </group>
      {w.torch ? <Torch figRef={ref} t={t} seed={w.seed} /> : null}
    </>
  );
};

export type PhuLoFieldsProps = {
  t: number;
  /** figures on the dike (OFF by default: balance review 2/12/2026 — next to the crew-capture line they would read as a
   *  search party and tie the two events to one aircraft). Pass true only with a sourced, separate context. */
  people?: boolean;
  walkers?: FieldWalker[];
  /** draw the hand torches (unsourced until recorded: R9) */
  torches?: boolean;
  /** brightness of the horizon fire glow (0 = none) */
  glow?: number;
  seed?: number;
  /** moonlight on the fields (0 = overcast-dark); 18 Dec 1972 moon ~95 % (visual-spec "Trăng tháng 12/1972") */
  moon?: number;
  /** draw the field floor (tiled paddy ground, near bunds, water strips). false = the shot brings its own floor (default true) */
  floor?: boolean;
  /** December foliage: when set, every tree uses broadleaf model A with this tint (model B's leaves are orange = autumn).
   *  Default undefined keeps the old A/B mix. */
  leaf?: string;
  /** OPTIONAL (Part 3 QA1 fix, 3/12): cap on the bamboo culm scale. The clumps reach ~2.1× and read as walls of cylinders
   *  at eye level (INBOX 2/12 23:59: keep ≤ 1.2). Default undefined = old behaviour (no cap). */
  bambooMax?: number;
  /** OPTIONAL (Part 3 QA1 fix, 3/12): [x, z, r] — bamboo clumps (culms, plumes, undergrowth) whose root is within r of (x, z)
   *  are left out (a near clump at eye level reads as cylinders whatever its scale). Default undefined = old behaviour. */
  bambooClear?: [number, number, number];
};

/** The field set (ground, dike, bunds, village line, horizon glow and smoke, walkers). Put a CloudDeck + NightSkyAir with it. */
export const PhuLoFields: React.FC<PhuLoFieldsProps> = ({ t, people = false, walkers = PHULO_WALKERS, torches = false, glow = 1, seed = 4, moon = 1, floor = true, leaf, bambooMax, bambooClear }) => {
  const set = useMemo(() => {
    const r = rng(seed * 97 + 1);
    // village lines: bamboo clumps + broadleaf trees + low roofs, at 250–700 m either side and far ahead
    type P = { x: number; y: number; z: number; s: number; ry: number; rx?: number; rz?: number };
    const bambooAll: P[] = [], trees: P[] = [], bananas: P[] = [], bushesAll: P[] = [], plumesAll: (P & { sv: [number, number, number] })[] = [];
    const roofs: [number, number, number, number][] = [];
    // a bamboo clump (lũy tre): 7–12 culms from one root, leaning outwards, with undergrowth at the foot
    const clump = (cx: number, cz: number, k = 1) => {
      // the random sequence is consumed the same way when a clump is cleared, so nothing else moves
      const cut = bambooClear !== undefined && Math.hypot(cx - bambooClear[0], cz - bambooClear[1]) < bambooClear[2];
      const bamboo: P[] = cut ? [] : bambooAll, bushes: P[] = cut ? [] : bushesAll, plumes: (P & { sv: [number, number, number] })[] = cut ? [] : plumesAll;
      const n = 7 + Math.floor(r() * 6);
      for (let i = 0; i < n; i++) {
        const a = r() * Math.PI * 2, d = r() * 1.8 * k, lean = 0.08 + r() * 0.22;
        const sb = (0.9 + r() * 0.75) * k;
        bamboo.push({ x: cx + Math.cos(a) * d, y: 0, z: cz + Math.sin(a) * d, s: bambooMax === undefined ? sb : Math.min(bambooMax, sb), ry: r() * 6, rx: Math.sin(a) * lean, rz: -Math.cos(a) * lean });
      }
      for (let i = 0; i < 2; i++) bushes.push({ x: cx + (r() - 0.5) * 3, y: 0, z: cz + (r() - 0.5) * 3, s: 1.2 + r() * 1.3, ry: r() * 6 });
      // the culm model has almost no foliage: feathery leaf plumes (leaf-card bush model stretched tall and thin) hang along
      // the upper culms and arch outwards, giving the dense ragged silhouette of a bamboo hedge
      for (let i = 0; i < 4; i++) {
        const a = r() * Math.PI * 2, lean = 0.15 + r() * 0.35;
        const h = (3.5 + r() * 4.5) * k;
        plumes.push({ x: cx + Math.cos(a) * (0.8 + h * 0.15), y: h * 0.85, z: cz + Math.sin(a) * (0.8 + h * 0.15), s: (1.2 + r() * 0.5) * k, ry: r() * 6, rx: Math.sin(a) * lean, rz: -Math.cos(a) * lean, sv: [1.0, 2.2, 1.0] });
      }
    };
    // Red River delta villages: a dense bamboo hedge ring, bananas and a few broadleaf trees inside, low roofs
    const villages: [number, number, number][] = [[-320, -260, 240], [380, -520, 280], [-520, -1100, 380], [140, -1500, 340], [-160, -2100, 460], [620, -1900, 340], [-900, -600, 300], [900, -1100, 320]];
    for (const [cx, cz, rad] of villages) {
      const ring = Math.round(rad / 9);
      for (let i = 0; i < ring; i++) {
        const a = (i / ring) * Math.PI * 2 + r() * 0.2, d = rad * (0.85 + r() * 0.2);
        clump(cx + Math.cos(a) * d, cz + Math.sin(a) * d * 0.5, 1 + r() * 0.3);
      }
      for (let i = 0; i < 10; i++) clump(cx + (r() - 0.5) * rad, cz + (r() - 0.5) * rad * 0.5, 0.9);
      for (let i = 0; i < 14; i++) bananas.push({ x: cx + (r() - 0.5) * rad * 1.4, y: 0, z: cz + (r() - 0.5) * rad * 0.7, s: 0.8 + r() * 0.5, ry: r() * 6 });
      for (let i = 0; i < 7; i++) trees.push({ x: cx + (r() - 0.5) * rad * 1.2, y: 0, z: cz + (r() - 0.5) * rad * 0.55, s: 1.3 + r() * 0.9, ry: r() * 6 });
      for (let i = 0; i < 14; i++) roofs.push([cx + (r() - 0.5) * rad, cz + (r() - 0.5) * rad * 0.4, 6 + r() * 5, r() * 3]);
    }
    // a few bamboo clumps and trees along the dike (|x - dike| > 8 m: nothing on the camera path)
    for (let i = 0; i < 22; i++) {
      const z = -60 - r() * 900, side = r() < 0.5 ? -1 : 1;
      const x = dikeX(z) + side * (30 + r() * 40);
      if (r() < 0.7) clump(x, z, 0.9 + r() * 0.3);
      else trees.push({ x, y: 0, z, s: 1.1 + r() * 0.8, ry: r() * 6 });
    }
    // small bunds near the camera (raised 0.3 m) on a loose grid, so the paddies have relief at eye height
    const bundPts: [number, number, number, number][] = [];
    for (let z = 20; z > -260; z -= 18 + r() * 14) {
      for (const side of [-1, 1]) {
        let x = side * (DIKE_TOP / 2 + DIKE_RUN + 1);
        for (let k = 0; k < 6; k++) {
          const w = 16 + r() * 26;
          bundPts.push([x + side * w / 2, z, w, 0]); // across
          bundPts.push([x + side * w, z - 10, 20 + r() * 10, Math.PI / 2]); // along
          x += side * w;
        }
      }
    }
    // standing water left in some low plots: long strips that mirror the moonlit cloud (brighter than the soil)
    const water: [number, number, number, number, number][] = [];
    for (let i = 0; i < 60; i++) {
      const z = -25 - r() * 700, side = r() < 0.5 ? -1 : 1;
      water.push([dikeX(z) + side * (12 + r() * 160), z, 10 + r() * 34, 4 + r() * 12, r() * 0.3]);
    }
    return { bamboo: bambooAll, trees, bananas, bushes: bushesAll, plumes: plumesAll, roofs, bundPts, water };
  }, [seed, bambooMax, bambooClear]);

  const groundMat = useMemo(() => {
    const tx = paddyTex().clone();
    tx.needsUpdate = true;
    tx.repeat.set(4000 / 240, 4000 / 240);
    return new THREE.MeshStandardMaterial({ map: tx, color: "#A8A494", roughness: 0.9 });
  }, []);
  const dike = useMemo(() => {
    const tx = earthTex().clone();
    tx.needsUpdate = true;
    return new THREE.Mesh(dikeGeo(3000), new THREE.MeshStandardMaterial({ map: tx, color: "#B0A690", roughness: 1 }));
  }, []);
  const bunds = useMemo(() => {
    const geo = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ map: earthTex(), color: "#7A7262", roughness: 1 }), set.bundPts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    set.bundPts.forEach(([x, z, w, ry], i) => im.setMatrixAt(i, m.compose(p.set(x, -0.05, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), s.set(w, 0.32, 0.6))));
    im.instanceMatrix.needsUpdate = true;
    return im;
  }, [set]);
  const roofs = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const v = [-0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, 0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, -0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5];
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: "#3E3328", roughness: 1 }), set.roofs.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    set.roofs.forEach(([x, z, w, ry], i) => im.setMatrixAt(i, m.compose(p.set(x, 2.2, z), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), s.set(w, 2.6, w * 1.8))));
    im.instanceMatrix.needsUpdate = true;
    return im;
  }, [set]);
  const dressOpts = useMemo(() => ({ jacket: "#2F2D29", trousers: "#1F1E1C" }), []);

  // horizon fire: hot glow low on the horizon + a dark smoke plume lit orange from below (no wreck geometry)
  const gl = glow;
  const fl = 1 + 0.06 * Math.sin(t * 1.7) + 0.04 * Math.sin(t * 2.9 + 1);
  const fireGlows: Glow[] = gl > 0 ? [
    { p: [GLOW_AT[0], 6, GLOW_AT[2]], size: 14, color: new THREE.Color("#FFC27A"), intensity: 1.8 * gl * fl, minPx: 2, core: 0.6 },
    { p: [GLOW_AT[0] - 30, 4, GLOW_AT[2] + 10], size: 9, color: new THREE.Color("#FFAE5A"), intensity: 1.3 * gl * fl, minPx: 2, core: 0.6 },
    { p: [GLOW_AT[0], 15, GLOW_AT[2]], size: 110, color: new THREE.Color("#FFA24A"), intensity: 0.07 * gl * fl, minPx: 6, core: 0 },
  ] : [];
  const smoke: Particle[] = [];
  if (gl > 0) {
    const R = rng(77);
    for (let i = 0; i < 40; i++) {
      const ph = R(), life = 30;
      const u = (((t + 100) / life + ph) % 1 + 1) % 1;
      const h = u * 420;
      smoke.push({
        p: [GLOW_AT[0] + (R() - 0.5) * 30 + u * 140, 20 + h, GLOW_AT[2] + (R() - 0.5) * 20],
        size: 40 + u * 180,
        rot: R() * 6,
        alpha: Math.min(1, u * 5) * (1 - u) * 0.55,
        variant: Math.floor(R() * 4),
        col: new THREE.Color("#2A2522").lerp(new THREE.Color("#8A6236"), Math.max(0, 1 - u * 3) * 0.6 * gl),
      });
    }
  }
  return (
    <>
      {floor ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, -1200]} material={groundMat}>
          <planeGeometry args={[4000, 4000]} />
        </mesh>
      ) : null}
      <primitive object={dike} />
      {floor ? <primitive object={bunds} /> : null}
      <primitive object={roofs} />
      {floor && moon > 0 &&
        set.water.map(([x, z, w, d, ry], i) => (
          <mesh key={"w" + i} rotation={[-Math.PI / 2, 0, ry]} position={[x, 0.03, z]}>
            <planeGeometry args={[w, d]} />
            <meshBasicMaterial color={new THREE.Color("#5E6A84").multiplyScalar(0.42 * moon)} alphaMap={waterTex()} transparent depthWrite={false} />
          </mesh>
        ))}
      <Glb file="battle3d/models/bamboo.glb" points={set.bamboo} tint="#5E6C50" />
      <Glb file="battle3d/models/banana.glb" points={set.bananas} tint="#5E6A50" />
      <Glb file="battle3d/models/bush.glb" points={set.bushes} tint="#5A6650" />
      <Glb file="battle3d/models/bush.glb" points={set.plumes} tint="#64724F" />
      {leaf ? (
        <Glb file="battle3d/models/tree_broadleaf_a.glb" points={set.trees} tint={leaf} />
      ) : (
        <>
          <Glb file="battle3d/models/tree_broadleaf_a.glb" points={set.trees.filter((_, i) => i % 2 === 0)} />
          <Glb file="battle3d/models/tree_broadleaf_b.glb" points={set.trees.filter((_, i) => i % 2 === 1)} />
        </>
      )}
      {people && walkers.map((w, i) => (
        <DimFigure key={i} w={{ ...w, torch: torches && w.torch }} t={t} dressOpts={dressOpts} />
      ))}
      <Glows items={fireGlows} max={4} />
      <SpriteCloud items={smoke} kind="smoke" max={40} selfLit />
      {/* night light: cool skylight through the cloud, warm glow from the fire direction, both dim */}
      <hemisphereLight args={["#5A6A8C", "#1A1C22", 0.6 + 0.6 * moon]} />
      {/* near-full moon, high in the east: side-light from the right on the dike and bunds */}
      <directionalLight position={moonDir(MOON_1972).multiplyScalar(100).toArray() as V3} color="#B8C6E0" intensity={1.5 * moon} />
      <directionalLight position={[GLOW_AT[0] * 0.1, 30, GLOW_AT[2] * 0.1]} color="#FFB070" intensity={0.2 * gl} />
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// Bomb craters left in the paddies (script-p2 line 36: Uy Nỗ the next morning, "more than five thousand bomb craters" as
// recalled by a Nhân Dân reporter). Strings of craters, as a B-52 stick lands them: 20–34 craters per string, 12–20 m apart,
// rims of thrown-up earth and clods, rain/ground water standing in the bowls (paddy water table is shallow). Sizes are
// illustrative (≈ 8–13 m across); no people, no wreckage.
export type CraterString = { from: [number, number]; dir: number; n: number; step: number; seed: number };
export const UYNO_STRINGS: CraterString[] = [
  // the near string crosses the paddies right of the dike, 15–40 m from the camera, running away towards the village
  { from: [16, -6], dir: -0.32, n: 34, step: 14, seed: 1 },
  { from: [60, -20], dir: -0.5, n: 30, step: 16, seed: 2 },
  { from: [-40, -60], dir: -0.22, n: 28, step: 15, seed: 3 },
  { from: [130, -90], dir: -0.62, n: 26, step: 17, seed: 4 },
  { from: [-110, -180], dir: -0.4, n: 24, step: 16, seed: 5 },
  // more strings crossing at other angles further out (several cells' sticks overlapping)
  // "more than five thousand craters" (line 36): many overlapping sticks across the whole view (QA 2/12: ~6 visible read as too few)
  ...Array.from({ length: 26 }, (_, i) => {
    const R = rng(500 + i);
    return { from: [-260 + R() * 560, -60 - R() * 420] as [number, number], dir: -1.2 + R() * 2.4, n: 18 + Math.floor(R() * 14), step: 14 + R() * 5, seed: 10 + i };
  }),
];
export const craterPoints = (strings: CraterString[]) => {
  const pts: { x: number; z: number; r: number; ry: number }[] = [];
  for (const s of strings) {
    const R = rng(s.seed * 31 + 7);
    for (let i = 0; i < s.n; i++) {
      const d = i * s.step + (R() - 0.5) * 5, side = (R() - 0.5) * 9;
      const x = s.from[0] + Math.sin(s.dir) * d * -1 + Math.cos(s.dir) * side, z = s.from[1] - Math.cos(s.dir) * d + Math.sin(s.dir) * side;
      if (Math.abs(x - dikeX(z)) < DIKE_TOP / 2 + DIKE_RUN + 8) continue; // keep the dike itself whole
      pts.push({ x, z, r: 4 + R() * 2.4, ry: R() * 6 });
    }
  }
  return pts;
};
/** Craters: lathe rim (thrown-up earth), a water mirror in the bowl, clods scattered around. Instanced. */
export const Craters: React.FC<{ strings?: CraterString[]; water?: string }> = ({ strings = UYNO_STRINGS, water = "#4A5156" }) => {
  const pts = useMemo(() => craterPoints(strings), [strings]);
  const meshes = useMemo(() => {
    // rim profile (radius units of the crater radius): bowl wall up to the lip, then the ejecta apron sloping out
    const prof = [[1.55, 0.0], [1.3, 0.08], [1.05, 0.22], [0.92, 0.34], [0.8, 0.26], [0.62, -0.1], [0.5, -0.5]].map(([x, y]) => new THREE.Vector2(x, y)); // outside → in: faces point up/out
    const rimGeo = new THREE.LatheGeometry(prof, 28);
    // roughen the lip so the rims are not perfect rings
    const pos = rimGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i), y = pos.getY(i);
      const a = Math.atan2(z, x), n = 1 + 0.08 * Math.sin(a * 5 + 1) + 0.05 * Math.sin(a * 11);
      pos.setXYZ(i, x * n, y > 0 ? y * (0.8 + 0.4 * (0.5 + 0.5 * Math.sin(a * 3 + 2))) : y, z * n);
    }
    rimGeo.computeVertexNormals();
    const tx = earthTex().clone();
    tx.needsUpdate = true;
    tx.repeat.set(3, 1);
    const rim = new THREE.InstancedMesh(rimGeo, new THREE.MeshStandardMaterial({ map: tx, color: "#7E705A", roughness: 1 }), pts.length);
    const wat = new THREE.InstancedMesh(new THREE.CircleGeometry(0.66, 24).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: "#000000", emissive: water, emissiveIntensity: 1, roughness: 1 }), pts.length); // grey sky mirrored in still water
    const R = rng(909);
    const clodN = pts.length * 14;
    const clods = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: "#4A4235", roughness: 1 }), clodN);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    pts.forEach((c, i) => {
      rim.setMatrixAt(i, m.compose(p.set(c.x, 0, c.z), q.setFromEuler(e.set(0, c.ry, 0)), sc.set(c.r, c.r * 0.55, c.r)));
      wat.setMatrixAt(i, m.compose(p.set(c.x, 0.04, c.z), q.identity(), sc.set(c.r, 1, c.r)));
      for (let k = 0; k < 14; k++) {
        const a = R() * Math.PI * 2, d = c.r * (1.1 + R() * 1.6), s = 0.06 + R() * 0.16;
        clods.setMatrixAt(i * 14 + k, m.compose(p.set(c.x + Math.cos(a) * d, s * 0.2, c.z + Math.sin(a) * d), q.setFromEuler(e.set(R() * 3, R() * 3, R() * 3)), sc.set(s, s * 0.5, s)));
      }
    });
    rim.instanceMatrix.needsUpdate = wat.instanceMatrix.needsUpdate = clods.instanceMatrix.needsUpdate = true;
    return { rim, wat, clods };
  }, [pts, water]);
  return (
    <>
      <primitive object={meshes.rim} />
      <primitive object={meshes.wat} />
      <primitive object={meshes.clods} />
    </>
  );
};

// ---------------------------------------------------------------------------------------------------------------
// Near-field detail for eye-height shots (owner 2/12/2026 on Phù Lỗ at 5:56: "bland, nothing in it"):
// rice stubble (rạ) left in rows after the 10th-month harvest, and low ground mist drifting over the paddies at night.
/** Stubble tufts in rows over the paddies near the camera (|x - dike| > 6 m, z from z0 to z1). Instanced crossed cards. */
export const Stubble: React.FC<{ z0?: number; z1?: number; width?: number; seed?: number; color?: string }> = ({ z0 = 20, z1 = -160, width = 70, seed = 3, color = "#968A6C" }) => {
  const im = useMemo(() => {
    const r = rng(seed * 13 + 5);
    const pts: [number, number, number, number][] = [];
    for (let z = z0; z > z1; z -= 0.55 + r() * 0.1) {
      const dk = dikeX(z);
      for (let x = -width; x < width; x += 0.45 + r() * 0.15) {
        if (Math.abs(x) < DIKE_TOP / 2 + DIKE_RUN + 2) continue;
        if (r() < 0.18) continue; // gaps, trampled patches
        pts.push([dk + x + (r() - 0.5) * 0.12, z + (r() - 0.5) * 0.12, 0.16 + r() * 0.1, r() * 3]);
      }
    }
    // a tuft (khóm rạ): 9 thin cut stems from one root, fanning out a little (not a solid cone: read as stakes at eye height)
    const g = new THREE.BufferGeometry();
    const v: number[] = [];
    const rb = rng(seed + 77);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + rb() * 0.5, d = 0.02 + rb() * 0.03, lean = 0.12 + rb() * 0.25, w = 0.006;
      const bx = Math.cos(a) * d, bz = Math.sin(a) * d, tx = bx + Math.cos(a) * lean, tz = bz + Math.sin(a) * lean, h = 0.75 + rb() * 0.35;
      const px = -Math.sin(a) * w, pz = Math.cos(a) * w;
      v.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx + px, h, tz + pz, bx - px, 0, bz - pz, tx + px, h, tz + pz, tx - px, h, tz - pz);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
    g.computeVertexNormals();
    const mesh = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color, roughness: 1, side: THREE.DoubleSide }), pts.length);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), e = new THREE.Euler();
    pts.forEach(([x, z, h, ry], i) => mesh.setMatrixAt(i, m.compose(p.set(x, 0, z), q.setFromEuler(e.set((ry - 1.5) * 0.08, ry, 0)), sc.set(h, h, h))));
    mesh.instanceMatrix.needsUpdate = true;
    return mesh;
  }, [z0, z1, width, seed, color]);
  return <primitive object={im} />;
};

/** Low ground mist: soft pale sprites lying 1–6 m over the paddies, drifting slowly sideways (deterministic from t). */
export const GroundMist: React.FC<{ t: number; z0?: number; z1?: number; width?: number; n?: number; alpha?: number; color?: string; seed?: number }> = ({
  t, z0 = -30, z1 = -700, width = 500, n = 90, alpha = 0.16, color = "#8A96AE", seed = 6,
}) => {
  const R = rng(seed);
  const items: Particle[] = [];
  const col = new THREE.Color(color);
  for (let i = 0; i < n; i++) {
    const x0 = (R() - 0.5) * 2 * width, z = z0 + (z1 - z0) * R(), sz = 40 + R() * 70;
    const x = ((x0 + t * (0.8 + R() * 0.6) + width) % (2 * width)) - width;
    items.push({ p: [x, 2 + R() * 4, z], size: sz, rot: R() * 6, alpha: alpha * (0.5 + R() * 0.5), variant: Math.floor(R() * 4), col });
  }
  return <SpriteCloud items={items} kind="smoke" max={n} selfLit />;
};
