// Builder B sets for b03 Part 1 (Operation Castor 20 Nov 1953; Việt Minh march and supply). 1 unit = 1 m.
// New pieces: personnel parachute (round canopy + rigging + hanging figure, risers drawn through the real fists),
// elephant grass (instanced, swaying), PSP plates carried by pairs (hands IK'd on the plate edges), a forest road with
// a free route, a hillside road (fresh cut bank), and a gun-haul rig on any height function.
// Reuses: Trooper / gaitTime (troops), HaulBike via PorterBikeRig (b01 demo), LiveRope / fistCentre / shoulderTop (kit2),
// Howitzer (kit), TEX / M (b01 demo sets3d). No shared engine file is edited.
import React, { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { Trooper, faceZ, gaitTime, ikArm, orientHand, curlFingers, boneLocal, DressOpts } from "../../../../components/battle3d/troops";
import { LiveRope, fistCentre, shoulderTop, makePath, HaulBike } from "../../../../components/battle3d/kit2";
import { PbrMat } from "../../../../components/battle3d/assets";
import { Howitzer } from "../../../../components/battle3d/kit";
import { InstancedGlb, useDem, demTreePoints } from "../../../../components/battle3d/dem";
import { DemValley, FLOOR, TOWN, useDbpDem } from "../../../b01/demo/DemValley";
import { RIVER, AIRSTRIP } from "../../../b01/demo/valleyFeatures";
import { SplatGround } from "../../../../components/battle3d/ground";
import { Mist } from "../../../../components/battle3d/terrain";
import { SpriteCloud, Particle } from "../../../../components/battle3d/sprites";
import { useQuality } from "../../../../components/battle3d/quality";
import { fbm, rng, smooth } from "../../../../components/battle3d/tex";
import { V3 } from "../../../../components/battle3d/Stage";
import { TEX, M, PorterBikeRig } from "../../../b01/demo/sets3d";

export type Pt = { x: number; y: number; z: number; s: number };

/** SplatGround with its array props memoised BY VALUE (SKILL "Render memory leak": inline [a, b] props in useMemo deps
 *  rebuilt the ground mesh every frame). Use this instead of SplatGround in every builder-B set. */
export const StableSplat: React.FC<React.ComponentProps<typeof SplatGround>> = ({ size, center = [0, 0], segs, ...rest }) => {
  const sz = useMemo<[number, number]>(() => [size[0], size[1]], [size[0], size[1]]);
  const ce = useMemo<[number, number]>(() => [center[0], center[1]], [center[0], center[1]]);
  const sg = useMemo<[number, number]>(() => [segs[0], segs[1]], [segs[0], segs[1]]);
  return <SplatGround size={sz} center={ce} segs={sg} {...rest} />;
};
const NO_CLEAR: [number, number, number][] = [];
const GROUND_DEF: [number, number] = [220, 320];
const ORIGIN2: [number, number] = [0, 0];
const NO_MIST: number[] = [];
const CROWN_AREA_DEF: [number, number, number, number] = [-7000, -9000, 5000, 2600];
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * clamp01(k);
export const ease = (x: number) => {
  const t = clamp01(x);
  return t * t * (3 - 2 * t);
};
/** December Vietnam foliage (rules-sync P1 3/12): broadleaf model A with a low-red green tint; never the orange model B */
export const LEAF = "#1F9A3A";
/** bộ đội cloth under warm low sun (bug 36: the default tunic turns skin-coloured under warm light; same fix as the
 *  prototype's command-post figures: darker cloth + collar). Module constant (memoised dress). */
export const PAVN_WARM: DressOpts = { jacket: "#66633F", trousers: "#4A4831", collar: true };

export const scatter = (n: number, area: [number, number, number, number], h: (x: number, z: number) => number, ok: (x: number, z: number) => boolean, seed: number, s0 = 0.8, s1 = 1.3): Pt[] => {
  const r = rng(seed);
  const out: Pt[] = [];
  let k = 0;
  while (out.length < n && k < n * 30) {
    k++;
    const x = area[0] + r() * (area[2] - area[0]), z = area[1] + r() * (area[3] - area[1]);
    if (!ok(x, z)) continue;
    out.push({ x, y: h(x, z) - 0.05, z, s: s0 + r() * (s1 - s0) });
  }
  return out;
};

// =============================================================================================
// Personnel parachute (Castor, 20/11/1953; W1, W1+, U1). A round canopy (24 gores, vent, scalloped skirt), suspension
// lines to two confluence points, risers that run THROUGH the jumper's fists (LiveRope after posing, R1), generic
// French paratrooper hanging under it. The canopy colour is a neutral pale khaki (the canopy colour is not sourced: no
// markings, no colour claim). Not the cargo parachute model.
const GORES = 24;
const useCanopyGeo = () =>
  useMemo(() => {
    const S = GORES * 4, RINGS = 10;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const base = new THREE.Color("#C9BFA0");
    for (let j = 0; j <= RINGS; j++) {
      const u = j / RINGS;
      const a = 0.09 + u * (Math.PI / 2 - 0.09);
      for (let i = 0; i <= S; i++) {
        const th = (i / S) * Math.PI * 2;
        const g = (((th * GORES) / (Math.PI * 2)) % 1 + 1) % 1;
        const bulge = Math.sin(Math.PI * g);
        const r = Math.sin(a) * (1 + 0.05 * bulge * Math.sin(a));
        // skirt scallops: the cloth between two lines billows out and down a little
        const y = 0.62 * Math.cos(a) - 0.05 * bulge * u ** 5;
        pos.push(r * Math.cos(th), y, r * Math.sin(th));
        const seam = g < 0.05 || g > 0.95 ? 0.8 : 1;
        const alt = Math.floor((th * GORES) / (Math.PI * 2)) % 2 ? 1.03 : 0.97;
        const c = base.clone().multiplyScalar(seam * alt * (0.9 + 0.1 * u));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < RINGS; j++)
      for (let i = 0; i < S; i++) {
        const a = j * (S + 1) + i, b = a + S + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }, []);

/** canopy-local skirt attachment points (unit radius, y = skirt height of the unit dome) */
const SKIRT_Y = 0.62 * Math.cos(Math.PI / 2) - 0.05;
const LINE_TH = Array.from({ length: GORES }, (_, k) => (k / GORES) * Math.PI * 2);

/** arms up on the risers: fists on the riser line just above-in-front of each shoulder (character space, facing +z) */
const risersPose = (k: number) => (o: THREE.Object3D) => {
  if (k <= 0) return;
  o.updateWorldMatrix(true, true);
  const X = new THREE.Vector3(1, 0, 0), F = new THREE.Vector3(0, 0, 1);
  for (const s of ["r", "l"] as const) {
    const sg = s === "l" ? 1 : -1; // left = +x
    const sh = boneLocal(o, `upperarm_${s}`);
    const hand = boneLocal(o, `hand_${s}`);
    const fist = new THREE.Vector3(sg * 0.2, sh.y + 0.47, 0.07);
    // wrist behind the fist hole (fingers point across the body, palm towards the face)
    const inward = X.clone().multiplyScalar(-sg);
    const wrist = fist.clone().addScaledVector(inward, -0.075).addScaledVector(F, 0.03);
    const tgt = hand.clone().lerp(wrist, k);
    ikArm(o, s, tgt.toArray() as V3, sh.clone().add(new THREE.Vector3(sg * 0.55, -0.15, 0.15)).toArray() as V3, 0);
    if (k > 0.5) {
      orientHand(o, s, inward, F.clone().negate().add(new THREE.Vector3(0, -0.3, 0)).normalize());
      curlFingers(o, s, 1);
    }
  }
};

export const confluence = (side: 1 | -1): V3 => [side * 0.2, 2.55, 0.04];

/**
 * One paratrooper under a round canopy. Local frame: feet at the origin, figure faces +z, canopy above (+y).
 * `open` 0..1: streamer (long, narrow) → fully inflated. `dir` (world unit vector) = direction from the jumper to the canopy
 * (follows the relative wind while the canopy opens; straight up once open). `swing` small pendulum angles (rad).
 */
export const ParaJumper: React.FC<{
  pos: V3;
  open: number;
  dir?: V3;
  swing?: [number, number];
  rotY?: number;
  seed: number;
  t: number;
  /** 0..1 how far the hands are up on the risers */
  arms?: number;
  canopy?: string;
}> = ({ pos, open, dir = [0, 1, 0], swing = [0, 0], rotY = 0, seed, t, arms = 1, canopy }) => {
  const geo = useCanopyGeo();
  const body = useRef<THREE.Group>(null);
  const e = ease(open);
  const R = 3.6 * (0.08 + 0.92 * e);
  const domeH = lerp(6.5, 2.25, e) * (1 + 0.025 * Math.sin(t * 2.3 + seed) * e);
  const lineLen = 6.6;
  const skirtY = confluence(1)[1] + lineLen * (0.92 + 0.08 * e);
  const q = useMemo(() => {
    const d = new THREE.Vector3(...dir).normalize();
    const qa = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    const qs = new THREE.Quaternion().setFromEuler(new THREE.Euler(swing[0], 0, swing[1]));
    return qa.multiply(qs);
  }, [dir, swing]);
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(GORES * 2 * 3), 3));
    return g;
  }, []);
  const p = lines.attributes.position as THREE.BufferAttribute;
  LINE_TH.forEach((th, k) => {
    const x = Math.cos(th) * R, z = Math.sin(th) * R;
    const c = confluence(x >= 0 ? 1 : -1);
    p.setXYZ(k * 2, x, skirtY + SKIRT_Y * (domeH / 0.62), z);
    p.setXYZ(k * 2 + 1, c[0], c[1], c[2]);
  });
  p.needsUpdate = true;
  lines.computeBoundingSphere();
  const pose = useCallback(risersPose(arms), [arms]);
  const nodes = useMemo(
    () =>
      ([1, -1] as const).map((sd) => {
        const s = sd === 1 ? "l" : "r";
        return [confluence(sd), () => fistCentre(body.current, s), () => shoulderTop(body.current, s, 0.03)] as (V3 | (() => THREE.Vector3 | null))[];
      }),
    [],
  );
  return (
    <group position={pos} quaternion={q}>
      <group rotation={[0, rotY, 0]}>
        <mesh geometry={geo} position={[0, skirtY, 0]} scale={[R, domeH / 0.62, R]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors color={canopy ?? "#FFFFFF"} roughness={0.92} side={THREE.DoubleSide} />
        </mesh>
        <lineSegments geometry={lines}>
          <lineBasicMaterial color="#4A453A" transparent opacity={0.85} />
        </lineSegments>
        {arms > 0.5 ? nodes.map((n, i) => <LiveRope key={i} nodes={n} r={0.016} />) : null}
        <group ref={body}>
          <Trooper side="french" pos={[0, 0, 0]} clip="Idle_Loop" t={t * 0.6 + seed} seed={seed} customPose={pose} />
        </group>
      </group>
    </group>
  );
};

/** Descent of one static-line jumper after leaving the door at world point `exit` with aircraft velocity `v0` (m/s).
 *  Returns position, canopy opening and the canopy direction (relative wind). Static line: canopy streams at once and
 *  is fully open ~1.6 s after the exit, then ~5 m/s descent. Pure function of age (deterministic per frame). */
export const jumpState = (exit: V3, v0: V3, age: number, wind: V3 = [0.6, 0, 0.4]) => {
  if (age <= 0) return { pos: exit, open: 0, dir: [-v0[0], 0.4, -v0[2]] as V3, vis: false };
  const dt = 1 / 60;
  let x = exit[0], y = exit[1], z = exit[2], vx = v0[0], vy = 0, vz = v0[2];
  const n = Math.round(age / dt);
  for (let i = 0; i < n; i++) {
    const a = i * dt;
    const o = smooth(0.35, 1.6, a);
    const k = 1.1 + 2.5 * o; // horizontal drag
    vx += (wind[0] - vx) * k * dt;
    vz += (wind[2] - vz) * k * dt;
    const vyT = lerp(-15, -5, o);
    vy += (vyT - vy) * (o > 0.2 ? 3 : 1.4) * dt + (o < 0.2 ? -9.8 * dt * 0.6 : 0);
    x += vx * dt;
    y += vy * dt;
    z += vz * dt;
  }
  const open = smooth(0.3, 1.7, age);
  const rel = new THREE.Vector3(-(vx - wind[0]), -vy, -(vz - wind[2])).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const d = rel.lerp(up, smooth(1.2, 2.4, age)).normalize();
  return { pos: [x, y, z] as V3, open, dir: d.toArray() as V3, vis: true };
};

// =============================================================================================
// Elephant grass ("les hautes herbes à éléphants", Peccavet JM 20/11/1953, W1+): clumps of tall blades ~1.6–2.6 m,
// instanced; the whole clump bends with a travelling gust (matrices rewritten every frame from absolute values: no
// accumulation). Dry-season colours (green going straw). Not bamboo, not the grass_tuft GLB.
const useClumpGeo = (seed: number) =>
  useMemo(() => {
    const r = rng(seed);
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const BL = 18, SEG = 6;
    for (let b = 0; b < BL; b++) {
      const ang = r() * Math.PI * 2, lean = 0.08 + r() * 0.5, h = 0.72 + r() * 0.38, w0 = 0.006 + r() * 0.006;
      const ox = Math.cos(ang) * r() * 0.16, oz = Math.sin(ang) * r() * 0.16;
      const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx;
      const tw = (r() - 0.5) * 1.6;
      const straw = r() < 0.3 ? 0.6 + r() * 0.4 : r() * 0.3;
      const v0 = pos.length / 3;
      for (let s = 0; s <= SEG; s++) {
        const u = s / SEG;
        const bend = lean * u * u * h;
        const cx = ox + dx * bend, cz = oz + dz * bend, cy = h * u * (1 - 0.18 * lean * u);
        const w = w0 * (1 - u * 0.92);
        const ca = Math.cos(tw * u), sa = Math.sin(tw * u);
        const qx = px * ca + dx * sa * 0.3, qz = pz * ca + dz * sa * 0.3;
        pos.push(cx - qx * w, cy, cz - qz * w, cx + qx * w, cy, cz + qz * w);
        const g = new THREE.Color().setHSL(0.21 + 0.05 * (1 - straw) - 0.06 * u * straw, 0.42 + 0.1 * (1 - straw), 0.1 + 0.13 * u + 0.09 * straw);
        col.push(g.r, g.g, g.b, g.r, g.g, g.b);
      }
      for (let s = 0; s < SEG; s++) {
        const a = v0 + s * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }, [seed]);

export const ElephantGrass: React.FC<{ points: Pt[]; t: number; height?: number; gust?: number; seed?: number; tint?: string; shadows?: boolean }> = ({ points, t, height = 2.2, gust = 1, seed = 3, tint = "#FFFFFF", shadows = true }) => {
  const geo = useClumpGeo(seed);
  const mesh = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, color: tint, roughness: 0.9, side: THREE.DoubleSide });
    const m = new THREE.InstancedMesh(geo, mat, points.length);
    m.castShadow = shadows;
    m.receiveShadow = true;
    m.frustumCulled = false;
    return m;
  }, [geo, points.length, tint, shadows]);
  const base = useMemo(() => {
    const r = rng(seed + 11);
    return points.map((p) => ({ ...p, ry: r() * Math.PI * 2, ph: r() * 6.28 }));
  }, [points, seed]);
  const o = useMemo(() => new THREE.Object3D(), []);
  base.forEach((p, i) => {
    // travelling gust along +x/+z, plus a small own flutter; absolute each frame
    const g = Math.sin(t * 1.1 - p.x * 0.09 - p.z * 0.05) * 0.5 + 0.5;
    const a = gust * (0.05 + 0.08 * g * g) + Math.sin(t * 2.7 + p.ph) * 0.015 * gust;
    o.position.set(p.x, p.y, p.z);
    o.rotation.set(a * 0.55, p.ry, a);
    o.scale.set(p.s * height * 0.9, p.s * height, p.s * height * 0.9);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return <primitive object={mesh} />;
};

// =============================================================================================
// Perforated steel plate (PSP), ~3.05 × 0.38 m (G7: strip "couverte en PSP"). Procedural holes in an alpha map.
let pspPlateTex: THREE.CanvasTexture | null = null;
const plateTex = () => {
  if (pspPlateTex) return pspPlateTex;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 1024, 128);
  g.fillStyle = "#000";
  for (let i = 0; i < 29; i++)
    for (let j = 0; j < 3; j++) {
      g.beginPath();
      g.ellipse(22 + i * 34.5, 24 + j * 40, 11, 13, 0, 0, Math.PI * 2);
      g.fill();
    }
  pspPlateTex = new THREE.CanvasTexture(c);
  return pspPlateTex;
};
export const PspPlate: React.FC<{ pos?: V3; rotY?: number; tilt?: number; color?: string }> = ({ pos = [0, 0, 0], rotY = 0, tilt = 0, color = "#6F6C62" }) => {
  const tex = useMemo(() => plateTex(), []);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <group rotation={[tilt, 0, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <planeGeometry args={[3.05, 0.38]} />
          <meshStandardMaterial color={color} alphaMap={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.7} metalness={0.35} />
        </mesh>
        {/* raised ribs between the hole rows (read as pressed steel) */}
        {[-0.1, 0.1].map((z) => (
          <mesh key={z} position={[0, 0.008, z]} castShadow>
            <boxGeometry args={[3.0, 0.012, 0.018]} />
            <meshStandardMaterial color={color} roughness={0.65} metalness={0.35} />
          </mesh>
        ))}
      </group>
    </group>
  );
};

/** hand(s) pinned by IK to world anchors (refs), fingers curled round an edge (palm down, fingers pointing `fingers` in
 *  character space). k = weight 0..1 (0 = the clip's own arm). Anchors are converted into the character space each frame. */
export const gripPose = (
  refs: { l?: React.RefObject<THREE.Object3D | null>; r?: React.RefObject<THREE.Object3D | null> },
  k: number,
  fingers: { l?: V3; r?: V3 } = {},
  palm: V3 = [0, -1, 0],
) => (o: THREE.Object3D) => {
  if (k <= 0) return;
  o.updateWorldMatrix(true, true);
  for (const s of ["l", "r"] as const) {
    const a = refs[s]?.current;
    if (!a) continue;
    a.updateWorldMatrix(true, false);
    const A = o.worldToLocal(a.getWorldPosition(new THREE.Vector3()));
    const sg = s === "l" ? 1 : -1;
    const sh = boneLocal(o, `upperarm_${s}`);
    const fd = new THREE.Vector3(...(fingers[s] ?? [-sg * 0.4, -0.6, 0.6])).normalize();
    // wrist ~8 cm back from the grip point along the fingers, 3 cm up (palm on top of the edge)
    const wrist = A.clone().addScaledVector(fd, -0.075).add(new THREE.Vector3(0, 0.025, 0));
    const hand = boneLocal(o, `hand_${s}`);
    ikArm(o, s, hand.lerp(wrist, k).toArray() as V3, sh.clone().add(new THREE.Vector3(sg * 0.35, -0.45, -0.25)).toArray() as V3, 0);
    if (k > 0.5) {
      orientHand(o, s, fd, new THREE.Vector3(...palm));
      curlFingers(o, s, 0.85);
    }
  }
};

// =============================================================================================
// Forest road with a free route (used by the march, the top-down track and the porters' downhill bend).
export type RoadWorld = { h: (x: number, z: number) => number; path: ReturnType<typeof makePath>; dist: (x: number, z: number) => { d: number; by: number } };
export const useRoadWorld = (pts: [number, number][], base: (x: number, z: number) => number, width = 2.2): RoadWorld =>
  useMemo(() => {
    const flat = makePath(pts, () => 0);
    const N = Math.max(120, Math.round(flat.len * 1.2));
    const samples = Array.from({ length: N }, (_, i) => flat.at((i / (N - 1)) * flat.len).pos);
    const ys = samples.map((p) => base(p[0], p[2]));
    const dist = (x: number, z: number) => {
      let bi = 0, best = 1e9;
      for (let i = 0; i < samples.length; i++) {
        const d = (samples[i][0] - x) ** 2 + (samples[i][2] - z) ** 2;
        if (d < best) {
          best = d;
          bi = i;
        }
      }
      let bd = Math.sqrt(best), by = ys[bi];
      for (const j of [bi - 1, bi]) {
        if (j < 0 || j + 1 >= samples.length) continue;
        const a = samples[j], b = samples[j + 1];
        const ex = b[0] - a[0], ez = b[2] - a[2];
        const L2 = ex * ex + ez * ez || 1;
        const u = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[2]) * ez) / L2));
        const d = Math.hypot(x - a[0] - ex * u, z - a[2] - ez * u);
        if (d <= bd + 1e-6) {
          bd = d;
          by = ys[j] + (ys[j + 1] - ys[j]) * u;
        }
      }
      return { d: bd, by };
    };
    const h = (x: number, z: number) => {
      const { d, by } = dist(x, z);
      const k = smooth(width, width + 6.5, d);
      return by * (1 - k) + (base(x, z) + (fbm(x * 0.12, z * 0.12, 9) - 0.5) * 1.2) * k - (1 - smooth(0, width, d)) * 0.12;
    };
    const path = makePath(pts, h);
    return { h, path, dist };
  }, [pts, base, width]);

export const ForestRoadSet: React.FC<{
  w: RoadWorld;
  area: [number, number, number, number];
  density?: number;
  /** keep-out discs for vegetation (camera path) [x, z, r] */
  clear?: [number, number, number][];
  canopy?: boolean;
  ground?: [number, number];
  groundCenter?: [number, number];
  mist?: number;
  roadW?: number;
  /** bamboo clumps only farther than this from every `clear` centre (bamboo.glb reads as giant cylinders near the lens) */
  bambooAway?: number;
  leaf?: string;
  children?: React.ReactNode;
}> = ({ leaf = LEAF, w, area, density = 1, clear = NO_CLEAR, canopy = false, ground = GROUND_DEF, groundCenter = ORIGIN2, mist = 0.12, roadW = 1.6, bambooAway = 0, children }) => {
  const q = useQuality();
  const { h, dist } = w;
  const veg = useMemo(() => {
    const ok = (min: number) => (x: number, z: number) => dist(x, z).d > min && !clear.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);
    const A = area;
    const ar = ((A[2] - A[0]) * (A[3] - A[1])) / 54000;
    const n = (k: number) => Math.round(k * ar * density * q.trees);
    return {
      // canopy: the big broadleaf trees close in over the track (top-down view)
      trees: scatter(n(canopy ? 900 : 380), A, h, ok(canopy ? 2.6 : 6.5), 1, 0.75, 1.25),
      bamboo: scatter(n(110), A, h, (x, z) => ok(4.5)(x, z) && clear.every(([cx, cz]) => Math.hypot(x - cx, z - cz) > bambooAway), 3, 0.7, 1.1),
      banana: scatter(n(80), A, h, ok(4), 4, 0.7, 1.1),
      bush: scatter(n(700), A, h, ok(2.6), 5, 0.8, 1.8),
      grass: scatter(n(2000), A, h, ok(1.7), 6, 0.8, 1.6),
    };
  }, [q.trees, h, dist, area, density, clear, canopy, bambooAway]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.2, 0.2, 0.3 + fbm(x * 0.05, z * 0.05, 2) * 0.12), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const road = 1 - smooth(roadW, roadW * 2, dist(x, z).d);
      const rock = smooth(0.3, 0.5, slope) * (1 - road);
      return [Math.max(0, 1 - road - rock), road, rock];
    },
    [dist, roadW],
  );
  return (
    <group>
      <StableSplat fn={h} size={ground} center={groundCenter} segs={q.name === "high" ? [Math.round(ground[0]), Math.round(ground[1])] : [Math.round(ground[0] / 2), Math.round(ground[1] / 2)]} tint={tint} splat={splat} tex={{ grass: TEX.forest, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint={leaf} file={M("tree_broadleaf_a")} points={veg.trees} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.bamboo} />
      <InstancedGlb tint="#B4BCA0" file={M("banana")} points={veg.banana} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      {mist > 0 ? <Mist y={h(groundCenter[0], groundCenter[1]) + 7} size={500} opacity={mist} rep={3} /> : null}
      {children}
    </group>
  );
};

/** a file of walkers along a path (bộ đội or dân công), feet on the ground, step rate = speed (gaitTime) */
export const Walkers: React.FC<{
  w: RoadWorld;
  t: number;
  n: number;
  s0: number;
  gap: number;
  speed: number;
  /** +1 walk towards increasing s, -1 towards decreasing s */
  dirn?: 1 | -1;
  side?: "pavn" | "porter";
  seed?: number;
  lane?: number;
  dressOpts?: DressOpts;
}> = ({ w, t, n, s0, gap, speed, dirn = 1, side = "pavn", seed = 1, lane = 0, dressOpts }) => {
  const r = useMemo(() => rng(seed * 13 + 1), [seed]);
  const jit = useMemo(() => Array.from({ length: n }, () => [r() * 0.5, (r() - 0.5) * 0.35, r()]), [n, r]);
  return (
    <group>
      {jit.map(([dg, dl, ph], i) => {
        const s = s0 - dirn * (i * gap + dg) + dirn * t * speed;
        const p = w.path.at(Math.max(0, Math.min(w.path.len, s)));
        const head = p.heading + (dirn === 1 ? 0 : Math.PI);
        // lane offset to the walker's left
        const lx = Math.cos(head + Math.PI / 2) * (lane + dl), lz = -Math.sin(head + Math.PI / 2) * (lane + dl);
        const x = p.pos[0] + lx, z = p.pos[2] + lz;
        return <Trooper key={i} side={side} pos={[x, w.h(x, z), z]} rotY={faceZ(head)} clip="Walk_Loop" t={gaitTime("Walk_Loop", t * speed) + ph * 1.1} seed={seed * 10 + i} hat={side === "pavn" || i % 4 !== 3} dressOpts={side === "pavn" ? dressOpts : undefined} />;
      })}
    </group>
  );
};

/** porters pushing loaded bicycles along a path (HaulBike + porter on its left, hands on gripRef/sackRef) */
export const BikeFile: React.FC<{ w: RoadWorld; t: number; n: number; s0: number; gap: number; speed: number; dirn?: 1 | -1; seed?: number; lean?: number }> = ({ w, t, n, s0, gap, speed, dirn = -1, seed = 0, lean }) => (
  <group>
    {Array.from({ length: n }).map((_, i) => {
      const s = s0 - dirn * (i * gap + (i % 3) * 0.4) + dirn * t * speed;
      const c = w.path.at(Math.max(0.6, s)), front = w.path.at(Math.max(0, s + dirn * 1.6)), back = w.path.at(Math.max(0, s - dirn * 1.6));
      const rot = faceZ(c.heading + (dirn === 1 ? 0 : Math.PI));
      const pitch = Math.atan2(front.pos[1] - back.pos[1], 3.2);
      const travelled = t * speed + i * 3.1;
      const off = new THREE.Vector3(0.55, 0, 0.1).applyEuler(new THREE.Euler(0, rot, 0));
      const porterDy = w.h(c.pos[0] + off.x, c.pos[2] + off.z) - c.pos[1];
      return <PorterBikeRigLean key={i} i={i + seed} pos={c.pos} rot={rot} pitch={pitch} travelled={travelled} porterDy={porterDy} lean={lean} />;
    })}
  </group>
);
// PorterBikeRig leans the porter 0.34 (uphill push); `lean` is accepted for API symmetry but the rig's own lean is kept
// (it is tied to the hand anchors that were checked in the prototype close-ups).
const PorterBikeRigLean: React.FC<{ i: number; pos: V3; rot: number; pitch: number; travelled: number; porterDy: number; lean?: number }> = ({ lean: _l, pitch, ...p }) =>
  pitch < -0.03 ? <PorterBikeRigDown pitch={pitch} {...p} /> : <PorterBikeRig pitch={pitch} {...p} />;

/** Downhill variant of the prototype rig (fix round 1, #31 R1): going DOWN, the handlebar drops below the reach of the
 *  prototype's porter placement and the left fist hovered ~5 cm over the grip. Here the porter walks 8 cm closer to the
 *  bar (z +0.18) and stands upright-ish (lean 0.16: braking, not pushing uphill); hands on the same gripRef/sackRef. */
/** Same hand placement as the engine's "bike" pose (left fist round the handlebar grip from above, right palm flat on the
 *  sack), plus a closing step: after the IK the REAL fist centre is measured and the wrist target is shifted by the
 *  error, twice (the engine pose left the fist ~10 cm over the grip on a downhill pitch: lab `labB-bikehand`). */
export const BIKE_DBG: { g?: THREE.Vector3; f?: THREE.Vector3 } = {};
const bikeHands = (grip: React.RefObject<THREE.Object3D | null>, sack: React.RefObject<THREE.Object3D | null>) => (o: THREE.Object3D) => {
  const loc = (r: React.RefObject<THREE.Object3D | null>) => {
    const a = r.current;
    if (!a) return null;
    a.updateWorldMatrix(true, false);
    o.updateWorldMatrix(true, false);
    return o.worldToLocal(a.getWorldPosition(new THREE.Vector3()));
  };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const g = loc(grip), sk = loc(sack);
  if (g) {
    const D = V(0.12, -0.35, 1).normalize();
    const wrist = g.clone().add(V(0, 0.03, 0)).addScaledVector(V(0, 1, 0.2).normalize(), 0.02).addScaledVector(D, -0.065);
    for (let k = 0; k < 3; k++) {
      ikArm(o, "l", wrist.toArray() as V3, [0.45, 0.8, 0.2], 0);
      orientHand(o, "l", D, V(0, -1, -0.2));
      curlFingers(o, "l", 0.95);
      o.updateWorldMatrix(true, true);
      const fc = fistCentre(o, "l");
      if (!fc) break;
      BIKE_DBG.f = fc.clone();
      BIKE_DBG.g = grip.current ? grip.current.getWorldPosition(new THREE.Vector3()) : undefined;
      const err = g.clone().sub(o.worldToLocal(fc.clone()));
      if (err.length() < 0.008) break;
      wrist.add(err);
    }
  }
  if (sk) {
    const D = V(-0.15, -0.12, 1).normalize();
    const wrist = sk.clone().addScaledVector(D, -0.07).add(V(0, 0.03, 0));
    ikArm(o, "r", wrist.toArray() as V3, [0.05, 1.0, -0.3], 0);
    orientHand(o, "r", D, V(0, -1, 0));
    curlFingers(o, "r", 0.18);
  }
};

export const PorterBikeRigDown: React.FC<{ i: number; pos: V3; rot: number; pitch: number; travelled: number; porterDy: number }> = ({ i, pos, rot, pitch, travelled, porterDy }) => {
  const gripRef = useRef<THREE.Object3D>(null);
  const sackRef = useRef<THREE.Object3D>(null);
  const pose = useMemo(() => bikeHands(gripRef, sackRef), []);
  return (
    <group position={pos} rotation={[0, rot, 0]}>
      <group rotation={[-pitch, 0, 0]}>
        <HaulBike
          gripRef={gripRef}
          sackRef={sackRef}
          dist={travelled}
          seed={i}
          sack={
            <>
              {[0.24, -0.24].map((x, k) => (
                <mesh key={k} position={[x * 1.05, x > 0 ? 0.8 : 0.66, -0.1]} rotation={[Math.PI / 2, 0, x * 0.3]} scale={[0.8, 1, 1.1]} castShadow receiveShadow>
                  <capsuleGeometry args={[0.16, 0.48, 6, 12]} />
                  <PbrMat set={TEX.hessian} repeat={2} color={(i + k) % 2 ? "#E8D9B0" : "#CDBE96"} />
                </mesh>
              ))}
              <mesh position={[0, 0.98, -0.5]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1, 0.75]} castShadow receiveShadow>
                <capsuleGeometry args={[0.14, 0.36, 6, 12]} />
                <PbrMat set={TEX.hessian} repeat={2} color="#D9CBA4" />
              </mesh>
            </>
          }
        />
      </group>
      <Trooper side="porter" pos={[0.47, porterDy, 0.27]} rotY={0} clip="Walk_Loop" t={gaitTime("Walk_Loop", travelled)} seed={i} hat={i % 4 !== 3} customPose={pose} lean={0.3 + Math.sin(travelled * 4.6 + i) * 0.015} />
    </group>
  );
};

// =============================================================================================
// Gun-haul rig on any slope: a 105 mm howitzer on tyres (F6; review 1/12: tyres, not spoked wheels) creeping along -z,
// two rope teams ahead, ropes over the right shoulder, both fists stacked in front of the chest (pose "pull"; rope drawn
// through the real fists with LiveRope: R1, bugs 30, 40, 62–64), pushers behind. Same logic as the prototype HaulSet,
// parametrised (height function, start, speed, team size).
export const HaulRig: React.FC<{ h: (x: number, z: number) => number; t: number; z0: number; speed: number; pullers?: number; seed?: number; gap?: number; lean?: number; pushers?: boolean; dressOpts?: DressOpts; hiGun?: boolean }> = ({
  h,
  t,
  z0,
  speed,
  pullers = 6,
  seed = 40,
  gap = 1.35,
  lean: LEAN = 0.45,
  pushers = true,
  dressOpts,
  hiGun = false,
}) => {
  const bodies = useMemo(() => Array.from({ length: 32 }, () => React.createRef<THREE.Group>()), []);
  const gz = z0 - t * speed;
  const gy = h(0, gz);
  const pitch = Math.atan2(h(0, gz - 1.2) - h(0, gz + 1.2), 2.4);
  return (
    <group>
      <group position={[0, gy, gz]} rotation={[pitch, Math.PI, 0]}>
        {hiGun ? <Howitzer105 rotY={Math.PI / 2} elev={0.05} /> : <Howitzer pos={[0, 0, 0]} rotY={Math.PI / 2} elev={0.05} />}
      </group>
      {[-0.75, 0.75].map((side, k) => {
        const men = Array.from({ length: pullers }).map((_, i) => {
          const z = gz - 3.7 - i * gap, x = side * (0.75 + (i / pullers) * 0.55);
          return { x, z, y: h(x, z), i };
        });
        const ys = (m: { x: number; z: number }) => h(m.x, m.z);
        // rope made fast at the trail end (lunette, ~3 m ahead of the axle), running forward, rising to each man's right
        // shoulder, down through his stacked fists, and on to the next man; it never touches the ground (QA r1 #1)
        const nodes: (V3 | (() => THREE.Vector3 | null))[] = [[side * 0.2, h(0, gz - 3.0) + 0.5, gz - 3.0]];
        men.forEach((m, i) => {
          nodes.push(() => shoulderTop(bodies[k * 16 + i].current, "r"), () => fistCentre(bodies[k * 16 + i].current, "r"), () => fistCentre(bodies[k * 16 + i].current, "l"));
        });

        // the lead man's short free end hangs ~25 cm below his lower fist (no rope trailing on the ground ahead)
        const li = k * 16 + men.length - 1;
        nodes.push(() => {
          const f = fistCentre(bodies[li].current, "l");
          return f ? f.add(new THREE.Vector3(0.01, -0.26, -0.04)) : null;
        });
        void ys;
        return (
          <group key={k}>
            <LiveRope nodes={nodes} r={0.017} />
            {men.map((m, i) => {
              const ph = gaitTime("Walk_Loop", t * speed) + m.i * 0.29 + k * 0.6;
              return (
                <group key={m.i} ref={bodies[k * 16 + i]}>
                  <Trooper side="pavn" pos={[m.x, m.y, m.z]} rotY={Math.PI} clip="Walk_Loop" t={ph} seed={seed + m.i + k * 10} pose="pull" lean={LEAN + Math.sin(ph * 2 * Math.PI * 0.75) * 0.04} dressOpts={dressOpts} />
                </group>
              );
            })}
          </group>
        );
      })}
      {pushers
        ? [-0.6, 0.6].map((x, i) => <Trooper key={"p" + i} side="pavn" pos={[x, h(x, gz + 1.6), gz + 1.6]} rotY={Math.PI} clip="Push_Loop" t={gaitTime("Push_Loop", t * speed) + i} seed={seed + 20 + i} dressOpts={dressOpts} />)
        : null}
    </group>
  );
};

// =============================================================================================
// Thin smoke (evenly phased soft sprites, ≥ 150 particles: rules-sync P3 ThinSmoke lesson) for distant cooking smoke.
export const ThinWisp: React.FC<{ at: V3; t: number; height?: number; width?: number; seed?: number; col?: string; alpha?: number; wind?: V3; n?: number }> = ({
  at,
  t,
  height = 40,
  width = 4,
  seed = 1,
  col = "#BFB8AA",
  alpha = 0.16,
  wind = [3, 0, 0],
  n = 160,
}) => {
  const c = useMemo(() => new THREE.Color(col), [col]);
  const items: Particle[] = [];
  const life = 14;
  for (let i = 0; i < n; i++) {
    const a = (((t / life + i / n + seed * 0.13) % 1) + 1) % 1;
    const y = a * height;
    const wob = Math.sin(a * 9 + i * 1.7 + seed) * width * 0.15 * a;
    items.push({
      p: [at[0] + wind[0] * a * a * 6 + wob, at[1] + y, at[2] + wind[2] * a * a * 6],
      size: width * (0.5 + a * 2.2),
      rot: i * 2.39,
      alpha: alpha * smooth(0, 0.12, a) * (1 - smooth(0.55, 1, a)),
      variant: i % 4,
      col: c,
    });
  }
  return <SpriteCloud items={items} kind="smoke" max={n} />;
};

export const useFrameT = (t0 = 0) => t0 + useCurrentFrame() / 30;

// =============================================================================================
// Điện Biên Phủ basin at 30 m (Copernicus GLO-30 crop 102.93–103.09E, 21.355–21.50N, `dem/b03p1/castor_hi.*`, made from
// the tiles already on disk by scratchpad crop.py; same licence row as the prototype DEM). The prototype DEM loads 146 m
// cells at "standard" (soft "golf course" hills, rules-sync P4 lesson): this fine crop carries the near terrain, the coarse
// one is sunk 40 m under it and only fills the far distance. Forest = instanced crowns (cheap, read as canopy from 100 m+).
export const HI_DEM = "battle3d/dem/b03p1/castor_hi.json";
const HI_BBOX = [102.93, 21.355, 103.09, 21.5];

export const CrownTrees: React.FC<{ points: Pt[]; seed?: number }> = ({ points, seed = 7 }) => {
  const mesh = useMemo(() => {
    // smooth lumpy crown (indexed sphere, noise by position so shared vertices move together: no facets/cracks)
    const geo = new THREE.SphereGeometry(1, 14, 10);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const k = 0.82 + 0.36 * fbm(x * 1.7 + 3, z * 1.7 + y * 1.3, seed, 3);
      p.setXYZ(i, x * k, (y > 0 ? y * 0.8 : y * 0.35) * k + 0.35, z * k);
    }
    geo.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 1 });
    const m = new THREE.InstancedMesh(geo, mat, points.length);
    const r = rng(seed + 3);
    const o = new THREE.Object3D();
    const pal = ["#3A5A34", "#2F4D2E", "#4A653A", "#41603C", "#56703F", "#35532F"];
    points.forEach((q, i) => {
      o.position.set(q.x, q.y, q.z);
      o.rotation.set(0, r() * 6.28, 0);
      const s = q.s;
      o.scale.set(s * (0.9 + r() * 0.3), s * (0.8 + r() * 0.5), s * (0.9 + r() * 0.3));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(pal[Math.floor(r() * pal.length)]).multiplyScalar(0.9 + r() * 0.25));
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [points, seed]);
  return <primitive object={mesh} />;
};

/** The basin with the 30 m crop near and the prototype DEM beyond. Town at the origin (north −z, east +x).
 *  `flatAt` [x, z, r]: flatten the DEM to the valley floor round a near set (both crops, y slightly under 0). */
/** Painted ground for the 30 m crop (A32 lesson: no hash-coloured blocks): one canvas over the whole crop (~4 m/px).
 *  Slopes: forest/scrub tones from the DEM slope and height with noise; valley floor (below FLOOR + 9 m): dry-season
 *  paddies in narrow strips grouped in blocks at their own angles (stubble, straw, a few green plots), thin bunds,
 *  tracks; soft edges. November = after the harvest (dry season), so mostly straw/stubble tones. */
const useHiGroundTex = (dem: ReturnType<typeof useDem>) =>
  useMemo(() => {
    const S = 4096;
    const W = dem.w, H = dem.h;
    const c = document.createElement("canvas");
    c.width = c.height = S;
    const g = c.getContext("2d")!;
    const r = rng(17);
    const cw = S / W, ch = S / H;
    const at = (i: number, j: number) => dem.data[Math.min(H - 1, Math.max(0, j)) * W + Math.min(W - 1, Math.max(0, i))];
    // 1) slopes / hills
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const e = at(i, j);
        const sl = (Math.abs(at(i + 1, j) - at(i - 1, j)) + Math.abs(at(i, j + 1) - at(i, j - 1))) / 120;
        const n = fbm(i * 0.08, j * 0.08, 5);
        const hh = smooth(FLOOR + 6, FLOOR + 60, e);
        const col = new THREE.Color().setHSL(0.25 - 0.05 * n, 0.3 + 0.1 * hh, 0.19 + 0.07 * n - 0.03 * Math.min(1, sl) + 0.08 * (1 - hh));
        if (sl > 0.9) col.lerp(new THREE.Color("#7C6E58"), 0.3); // steep: bare earth/rock
        g.fillStyle = col.getStyle();
        g.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      }
    g.filter = "blur(3px)";
    g.drawImage(c, 0, 0);
    g.filter = "none";
    // 2) floor mask
    const m = document.createElement("canvas");
    m.width = m.height = S;
    const mg = m.getContext("2d")!;
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const e = at(i, j);
        const k = 1 - smooth(FLOOR + 5, FLOOR + 11, e);
        if (k <= 0) continue;
        mg.fillStyle = `rgba(255,255,255,${k})`;
        mg.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      }
    // 3) fields: blocks of narrow strips at their own angles
    const f = document.createElement("canvas");
    f.width = f.height = S;
    const fg = f.getContext("2d")!;
    fg.fillStyle = "#9E9064";
    fg.fillRect(0, 0, S, S);
    const tones = ["#AE9C6C", "#9C8B5C", "#B8A676", "#968A5A", "#A89A6C", "#86905A", "#7E8A52", "#B3A270", "#8F9A60", "#9A8456"];
    for (let b = 0; b < 120000; b++) {
      const bx = r() * S, by = r() * S, bw = 7 + r() * 14, bh = 6 + r() * 12, ang = (r() - 0.5) * 1.2 + Math.floor(r() * 2) * 1.5708;
      const base = new THREE.Color(tones[Math.floor(r() * tones.length)]);
      fg.save();
      fg.translate(bx, by);
      fg.rotate(ang);
      const strips = 2 + Math.floor(r() * 4);
      for (let k = 0; k < strips; k++) {
        const c2 = base.clone().multiplyScalar(0.94 + r() * 0.12);
        fg.fillStyle = c2.getStyle();
        fg.fillRect(-bw / 2, -bh / 2 + (k * bh) / strips, bw, bh / strips);
        fg.fillStyle = "rgba(92,82,56,0.55)"; // bund
        fg.fillRect(-bw / 2, -bh / 2 + (k * bh) / strips, bw, 0.9);
      }
      fg.strokeStyle = "rgba(92,82,56,0.6)";
      fg.lineWidth = 0.8;
      fg.strokeRect(-bw / 2, -bh / 2, bw, bh);
      fg.restore();
    }
    // tracks
    fg.strokeStyle = "rgba(170,150,110,0.8)";
    fg.lineWidth = 1.6;
    for (let k = 0; k < 40; k++) {
      fg.beginPath();
      let x = r() * S, y = r() * S;
      fg.moveTo(x, y);
      for (let q = 0; q < 14; q++) {
        x += (r() - 0.5) * 120;
        y += (r() - 0.5) * 120;
        fg.lineTo(x, y);
      }
      fg.stroke();
    }
    fg.globalCompositeOperation = "destination-in";
    fg.filter = "blur(2px)";
    fg.drawImage(m, 0, 0);
    fg.filter = "none";
    g.drawImage(f, 0, 0);
    // Nậm Rốm (today's course, OSM; ~35 m wide) and the 1945 Japanese strip before the French works ("avant aménagement",
    // W1+): a light earth/grass strip, ~1,150 × 30 m (G7), no PSP yet on 20/11
    const [lonW, latS, lonE, latN] = dem.info.bbox;
    const px = (lon: number, lat: number): [number, number] => [((lon - lonW) / (lonE - lonW)) * S, ((latN - lat) / (latN - latS)) * S];
    const mpp = dem.sizeX / S;
    g.lineCap = g.lineJoin = "round";
    const river = RIVER.map(([lo, la]) => px(lo, la));
    for (const [w, col] of [[48, "rgba(120,104,72,0.55)"], [34, "#4E6670"], [22, "#5B7682"]] as [number, string][]) {
      g.strokeStyle = col;
      g.lineWidth = w / mpp;
      g.beginPath();
      g.moveTo(...river[0]);
      for (let i = 1; i < river.length - 1; i++) {
        const m2 = [(river[i][0] + river[i + 1][0]) / 2, (river[i][1] + river[i + 1][1]) / 2];
        g.quadraticCurveTo(river[i][0], river[i][1], m2[0], m2[1]);
      }
      g.lineTo(...river[river.length - 1]);
      g.stroke();
    }
    const a = px(...AIRSTRIP.s), b = px(...AIRSTRIP.n);
    g.strokeStyle = "#B7A47A";
    g.lineWidth = 30 / mpp;
    g.lineCap = "butt";
    g.beginPath();
    g.moveTo(...a);
    g.lineTo(...b);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 16;
    return t;
  }, [dem]);

const HiTerrain: React.FC<{ dem: ReturnType<typeof useDem>; segs: number; modElev?: (x: number, z: number, e: number) => number }> = ({ dem, segs, modElev }) => {
  const tex = useHiGroundTex(dem);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(dem.sizeX, dem.sizeZ, segs, Math.round((segs * dem.sizeZ) / dem.sizeX));
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const e = dem.elev(x, z);
      p.setY(i, (modElev ? modElev(x, z, e) : e) - FLOOR);
    }
    g.computeVertexNormals();
    return g;
  }, [dem, segs, modElev]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial map={tex} roughness={1} metalness={0} />
    </mesh>
  );
};

export const ValleyHi: React.FC<{ crowns?: number; crownArea?: [number, number, number, number]; flatAt?: [number, number, number]; sink?: number; features?: boolean; mist?: number[] }> = ({
  crowns = 90000,
  crownArea = CROWN_AREA_DEF,
  flatAt,
  sink = 1.2,
  features = true,
  mist = NO_MIST,
}) => {
  const q = useQuality();
  const hi = useDem(HI_DEM, 512);
  const lo = useDbpDem();
  const [hx, hz] = hi.toLocal(TOWN.lon, TOWN.lat);
  const [lx, lz] = lo.toLocal(TOWN.lon, TOWN.lat);
  // coarse DEM sunk under the fine crop (in coarse-local coords)
  const [cx0, cz0] = lo.toLocal(HI_BBOX[0], HI_BBOX[3]);
  const [cx1, cz1] = lo.toLocal(HI_BBOX[2], HI_BBOX[1]);
  const sinkLo = useMemo(
    () => (x: number, z: number, e: number) => {
      const inside = x > cx0 + 150 && x < cx1 - 150 && z > cz0 + 150 && z < cz1 - 150;
      return inside ? e - 40 : e;
    },
    [cx0, cx1, cz0, cz1],
  );
  // deps BY VALUE (render memory leak rule): callers may pass inline arrays
  const fx = flatAt ? flatAt[0] : NaN, fz = flatAt ? flatAt[1] : NaN, fr = flatAt ? flatAt[2] : NaN;
  const [ax0, az0, ax1, az1] = crownArea;
  const flatHi = useMemo(
    () =>
      Number.isFinite(fr)
        ? (x: number, z: number, e: number) => {
            const d = Math.hypot(x - hx - fx, z - hz - fz);
            return d < fr ? Math.min(e, FLOOR + 1.5) : d < fr * 1.5 ? Math.min(e, FLOOR + 1.5 + (d - fr) * 0.2) : e;
          }
        : undefined,
    [fx, fz, fr, hx, hz],
  );
  const pts = useMemo(() => {
    const raw = demTreePoints(hi, { base: FLOOR, count: Math.round(crowns * (q.name === "high" ? 1 : 0.7)), floorElev: FLOOR + 6, area: [ax0 + hx, az0 + hz, ax1 + hx, az1 + hz], seed: 9 });
    return raw
      .filter((p) => !Number.isFinite(fr) || Math.hypot(p.x - hx - fx, p.z - hz - fz) > fr * 1.6)
      .map((p) => ({ ...p, y: (flatHi ? flatHi(p.x, p.z, p.y + FLOOR + 0.5) - FLOOR : p.y) - 1, s: 4.5 + p.s * 3.2 }));
  }, [hi, crowns, ax0, az0, ax1, az1, q.name, hx, hz, fx, fz, fr, flatHi]);
  const segs = q.name === "high" ? 575 : 430;
  return (
    <group position={[0, -sink, 0]}>
      <group position={[-hx, 0, -hz]}>
        <HiTerrain dem={hi} segs={segs} modElev={flatHi} />
        <CrownTrees points={pts} />
      </group>
      <group position={[-lx, 0, -lz]}>
        <DemValley dem={lo} mist={mist} mistOpacity={0.08} trees={0} modElev={sinkLo} />
        {features ? null : null}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[lx, -90, lz]}>
          <planeGeometry args={[200000, 200000]} />
          <meshStandardMaterial color="#7F8873" roughness={1} />
        </mesh>
      </group>
    </group>
  );
};

// =============================================================================================
// A more detailed generic 105 mm field howitzer on pneumatic tyres (review 1/12: tyres, not spoked wheels; F6 presence
// only, no model/markings claimed). Local copy so the shared kit `Howitzer` stays untouched: same frame (nose +x, axle
// along z at x = 0, trails to −x). Round tyres (40 segments), hubs with bolts, shield with a sloped top and sight gap,
// cradle with recuperator tubes, barrel with a muzzle band, split trails with spades.
export const Howitzer105: React.FC<{ rotY?: number; elev?: number; color?: string }> = ({ rotY = 0, elev = 0.05, color = "#5B6347" }) => {
  const g = color, dark = "#2A2A24", steel = "#3E4236";
  const M = (c: string, r = 0.75) => <meshStandardMaterial color={c} roughness={r} metalness={0.15} />;
  return (
    <group rotation={[0, rotY, 0]}>
      {[-0.98, 0.98].map((z) => (
        <group key={z} position={[0, 0.56, z]} rotation={[Math.PI / 2, 0, 0]}>
          {/* tyre */}
          <mesh castShadow receiveShadow>
            <torusGeometry args={[0.43, 0.13, 16, 40]} />
            {M("#1C1C1A", 0.95)}
          </mesh>
          <mesh scale={[1, 1.9, 1]} castShadow>
            <cylinderGeometry args={[0.36, 0.36, 0.13, 40]} />
            {M(g)}
          </mesh>
          {/* hub + bolts */}
          <mesh position={[0, z > 0 ? 0.14 : -0.14, 0]}>
            <cylinderGeometry args={[0.12, 0.15, 0.1, 24]} />
            {M(steel, 0.6)}
          </mesh>
          {Array.from({ length: 6 }).map((_, k) => (
            <mesh key={k} position={[Math.cos((k / 6) * Math.PI * 2) * 0.22, z > 0 ? 0.13 : -0.13, Math.sin((k / 6) * Math.PI * 2) * 0.22]}>
              <cylinderGeometry args={[0.02, 0.02, 0.05, 8]} />
              {M(dark, 0.5)}
            </mesh>
          ))}
        </group>
      ))}
      {/* axle + carriage */}
      <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 1.9, 16]} />
        {M(steel)}
      </mesh>
      <mesh position={[0, 0.72, 0]} castShadow>
        <boxGeometry args={[0.5, 0.26, 1.2]} />
        {M(g)}
      </mesh>
      {/* split trails with spades */}
      {[-1, 1].map((k) => (
        <group key={k} position={[-0.2, 0.62, k * 0.18]} rotation={[0, k * 0.26, -0.17]}>
          <mesh position={[-1.55, 0, 0]} castShadow>
            <boxGeometry args={[3.1, 0.2, 0.16]} />
            {M(g)}
          </mesh>
          <mesh position={[-3.05, -0.18, 0]} castShadow>
            <boxGeometry args={[0.12, 0.42, 0.4]} />
            {M(steel)}
          </mesh>
          <mesh position={[-2.6, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.08, 0.018, 6, 16]} />
            {M(dark)}
          </mesh>
        </group>
      ))}
      {/* shield: two plates, sloped top edge, sight gap */}
      {[-1, 1].map((k) => (
        <mesh key={k} position={[0.42, 1.08, k * 0.52]} rotation={[0, 0, 0.08]} castShadow>
          <boxGeometry args={[0.05, 0.95, 0.88]} />
          {M(g)}
        </mesh>
      ))}
      <mesh position={[0.43, 0.68, 0]} castShadow>
        <boxGeometry args={[0.05, 0.22, 1.92]} />
        {M(g)}
      </mesh>
      {/* cradle, recuperator, barrel */}
      <group position={[0.1, 1.02, 0]} rotation={[0, 0, elev]}>
        <mesh position={[0.25, -0.08, 0]} castShadow>
          <boxGeometry args={[1.7, 0.24, 0.3]} />
          {M(g)}
        </mesh>
        {[-0.09, 0.09].map((z) => (
          <mesh key={z} position={[0.7, -0.2, z]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.055, 0.055, 1.6, 16]} />
            {M(steel)}
          </mesh>
        ))}
        <mesh position={[1.55, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.075, 0.09, 2.7, 20]} />
          {M(steel, 0.55)}
        </mesh>
        <mesh position={[2.88, 0.05, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.1, 0.1, 0.14, 20]} />
          {M(steel, 0.55)}
        </mesh>
        {/* breech block */}
        <mesh position={[-0.5, 0.04, 0]} castShadow>
          <boxGeometry args={[0.34, 0.3, 0.3]} />
          {M(steel, 0.6)}
        </mesh>
      </group>
    </group>
  );
};
