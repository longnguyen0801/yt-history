// Low-poly terrain: flat-shaded height meshes with per-face colour, instanced trees, drifting mist.
// The Điện Biên Phủ basin below is PROCEDURAL (approximate shape, not survey data):
// an oval valley about 16 km north-south, hills all round, vertical scale exaggerated.
// Swap valleyH for a real DEM (SRTM / Copernicus) once the data is approved and downloaded.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { LAYER_FX, V3 } from "./Stage";
import { fbm, mistTex, rng, shade, smooth } from "./tex";

export type HeightFn = (x: number, z: number) => number;
export type ColorFn = (x: number, z: number, y: number, slope: number, r: () => number) => THREE.Color;

/** Flat-shaded grid mesh: one colour per triangle, so facets read clearly. */
export const HeightMesh: React.FC<{
  fn: HeightFn;
  color: ColorFn;
  size: [number, number];
  center?: [number, number];
  segs: [number, number];
  seed?: number;
  shadows?: boolean;
}> = ({ fn, color, size, center = [0, 0], segs, seed = 1, shadows = true }) => {
  const geo = useMemo(() => {
    const [W, D] = size, [nx, nz] = segs;
    const r = rng(seed);
    const P: number[] = [], C: number[] = [];
    const vx = (i: number) => center[0] - W / 2 + (i / nx) * W;
    const vz = (j: number) => center[1] - D / 2 + (j / nz) * D;
    // jitter grid points a little so it does not look like a grid
    const jit = (i: number, j: number): [number, number] => {
      if (i === 0 || j === 0 || i === nx || j === nz) return [vx(i), vz(j)];
      const a = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453, b = Math.sin(i * 39.346 + j * 11.135) * 24634.6345;
      return [vx(i) + (a - Math.floor(a) - 0.5) * (W / nx) * 0.5, vz(j) + (b - Math.floor(b) - 0.5) * (D / nz) * 0.5];
    };
    const pts: [number, number, number][][] = [];
    for (let i = 0; i <= nx; i++) {
      pts[i] = [];
      for (let j = 0; j <= nz; j++) {
        const [x, z] = jit(i, j);
        pts[i][j] = [x, fn(x, z), z];
      }
    }
    const tri = (a: V3, b: V3, c: V3) => {
      P.push(...a, ...b, ...c);
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
      const wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      const ny = uz * wx - ux * wz;
      const nl = Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx) || 1;
      const slope = 1 - Math.abs(ny / nl);
      const col = color((a[0] + b[0] + c[0]) / 3, (a[2] + b[2] + c[2]) / 3, (a[1] + b[1] + c[1]) / 3, slope, r);
      for (let k = 0; k < 3; k++) C.push(col.r, col.g, col.b);
    };
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const a = pts[i][j], b = pts[i + 1][j], c = pts[i][j + 1], d = pts[i + 1][j + 1];
        if ((i + j) % 2) {
          tri(a, c, b);
          tri(b, c, d);
        } else {
          tri(a, c, d);
          tri(a, d, b);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
    g.computeVertexNormals();
    return g;
  }, [fn, color, size, center, segs, seed]);
  return (
    <mesh geometry={geo} receiveShadow={shadows} castShadow={shadows}>
      <meshStandardMaterial vertexColors flatShading roughness={1} metalness={0} />
    </mesh>
  );
};

/** Instanced low-poly trees (cones on a short trunk), coloured with small variation. */
export const Trees: React.FC<{ points: { x: number; y: number; z: number; s: number }[]; colors?: string[]; seed?: number; shadows?: boolean }> = ({
  points,
  colors = ["#3E5540", "#33493A", "#4A5E43", "#2F4A3A"],
  seed = 3,
  shadows = true,
}) => {
  const mesh = useMemo(() => {
    const geo = new THREE.ConeGeometry(0.42, 1.25, 5, 1);
    geo.translate(0, 0.62, 0);
    const mat = new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 });
    const m = new THREE.InstancedMesh(geo, mat, points.length);
    const r = rng(seed);
    const o = new THREE.Object3D();
    points.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set((r() - 0.5) * 0.15, r() * Math.PI, (r() - 0.5) * 0.15);
      o.scale.set(p.s * (0.8 + r() * 0.5), p.s * (0.8 + r() * 0.6), p.s * (0.8 + r() * 0.5));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, shade(colors[Math.floor(r() * colors.length)], 0.85 + r() * 0.3));
    });
    m.castShadow = shadows;
    m.receiveShadow = shadows;
    return m;
  }, [points, colors, seed, shadows]);
  return <primitive object={mesh} />;
};

/** Drifting mist layer (no ink lines). */
export const Mist: React.FC<{ y: number; size: number; opacity?: number; speed?: number; rep?: number; color?: string; center?: [number, number] }> = ({
  y,
  size,
  opacity = 0.35,
  speed = 0.0006,
  rep = 2,
  color = "#F2ECDD",
  center = [0, 0],
}) => {
  const frame = useCurrentFrame();
  const tex = useMemo(() => {
    const t = mistTex().clone();
    t.needsUpdate = true;
    t.repeat.set(rep, rep);
    return t;
  }, [rep]);
  tex.offset.set(frame * speed + y * 0.13, frame * speed * 0.4 + y * 0.29);
  return (
    <mesh layers={LAYER_FX} position={[center[0], y, center[1]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} fog />
    </mesh>
  );
};

// ---------------------------------------------------------------------------------------------
// Điện Biên Phủ basin, procedural. 1 unit ≈ 200 m horizontally. North = -z, east = +x.
// Positions of the strongpoints are APPROXIMATE (schematic, from published maps), for layout only.
export const DBP = {
  airstrip: { x: -1.5, z0: -6, z1: -0.5 },
  points: {
    Gabrielle: [1, -24],
    Béatrice: [8.5, -11],
    "Anne-Marie": [-6.5, -9],
    Huguette: [-4.5, -2.5],
    Dominique: [5.5, 0],
    Éliane: [6, 5],
    Claudine: [-3.5, 4.5],
    Isabelle: [-1, 27],
  } as Record<string, [number, number]>,
  hq: [0.3, 2] as [number, number],
};
export const riverX = (z: number) => 1.6 + 1.1 * Math.sin(z * 0.11) + 0.5 * Math.sin(z * 0.31 + 1);

const KNOLLS: { x: number; z: number; h: number; r: number }[] = [
  { x: 8.5, z: -11, h: 2.6, r: 2.4 }, // Béatrice (Him Lam)
  { x: 1, z: -24, h: 2.4, r: 2.2 }, // Gabrielle (Độc Lập)
  { x: 5.8, z: 0, h: 1.6, r: 2.0 }, // Dominique
  { x: 6.6, z: 5.2, h: 2.0, r: 2.0 }, // Éliane
  { x: -6.5, z: -9, h: 0.5, r: 1.6 }, // Anne-Marie
];

export type ValleyOpts = { floorNoise?: number; openEast?: number };

export const valleyH = (x: number, z: number, o: ValleyOpts = {}) => {
  const ex = (x + 1) / 13, ez = z / 40;
  const d = Math.hypot(ex, ez) + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 0.45;
  let rise = smooth(0.82, 1.45, d);
  if (o.openEast) rise *= 1 - smooth(o.openEast, o.openEast + 10, x);
  let h = rise * (3 + fbm(x * 0.05, z * 0.05, 7) * 7) + rise * rise * (fbm(x * 0.16, z * 0.16, 11) - 0.3) * 3.5;
  h += (fbm(x * 0.3, z * 0.3, 5) - 0.5) * 0.3 * (o.floorNoise ?? 1);
  for (const k of KNOLLS) h += k.h * Math.exp(-((x - k.x) ** 2 + (z - k.z) ** 2) / (k.r * k.r));
  const dr = Math.abs(x - riverX(z));
  h -= 0.25 * (1 - smooth(0, 0.9, dr)) * (1 - rise);
  return h;
};

const nearBase = (x: number, z: number) => {
  let m = 0;
  for (const p of Object.values(DBP.points)) m = Math.max(m, 1 - smooth(0.8, 2.0, Math.hypot(x - p[0], z - p[1])));
  if (Math.abs(x - DBP.airstrip.x) < 1.4 && z > DBP.airstrip.z0 - 1 && z < DBP.airstrip.z1 + 1) m = 1;
  m = Math.max(m, 1 - smooth(1.2, 3.2, Math.hypot(x - DBP.hq[0], z - DBP.hq[1])));
  return m;
};

export const valleyColor = (o: ValleyOpts = {}): ColorFn => (x, z, y, slope, r) => {
  const ex = (x + 1) / 13, ez = z / 40;
  const d = Math.hypot(ex, ez) + (fbm(x * 0.06, z * 0.06, 3) - 0.5) * 0.45;
  let rise = smooth(0.82, 1.45, d);
  if (o.openEast) rise *= 1 - smooth(o.openEast, o.openEast + 10, x);
  const j = 0.93 + r() * 0.12;
  const fieldA = new THREE.Color("#A8A06E"), fieldB = new THREE.Color("#8F9463"), fieldC = new THREE.Color("#B3A879");
  const cell = Math.floor((x + 300) / 1.4) * 7 + Math.floor((z + 300) / 1.1) * 13;
  const pick = (cell * 2654435761) >>> 0;
  const c = [fieldA, fieldB, fieldC][pick % 3].clone();
  const earth = new THREE.Color("#A2865E");
  c.lerp(earth, nearBase(x, z) * 0.9);
  const dr = Math.abs(x - riverX(z));
  c.lerp(new THREE.Color("#6E7A55"), (1 - smooth(0.2, 1.4, dr)) * 0.6);
  const hill = new THREE.Color(y < 3 ? "#6C7550" : y < 6.5 ? "#4B5C42" : "#3C4C3C");
  c.lerp(hill, Math.min(1, smooth(0.1, 0.45, rise) + smooth(1.2, 3.5, y) * 0.3 * (1 - nearBase(x, z))));
  c.multiplyScalar(j * (1 - slope * 0.35));
  return c;
};

export const valleyTrees = (o: ValleyOpts & { count?: number; seed?: number } = {}) => {
  const r = rng(o.seed ?? 9);
  const pts: { x: number; y: number; z: number; s: number }[] = [];
  let tries = 0;
  while (pts.length < (o.count ?? 5000) && tries < 200000) {
    tries++;
    const x = (r() - 0.5) * 200, z = (r() - 0.5) * 200;
    const y = valleyH(x, z, o);
    if (y < 1.2 || nearBase(x, z) > 0.2) continue;
    if (fbm(x * 0.12, z * 0.12, 21) < 0.36) continue; // clearings
    pts.push({ x, y: y - 0.05, z, s: 0.35 + r() * 0.4 });
  }
  return pts;
};

/** Small earthworks for the wide view: airstrip, dugouts and trench rings at each strongpoint. */
const MiniBase: React.FC<{ o: ValleyOpts }> = ({ o }) => {
  const parts = useMemo(() => {
    const r = rng(42);
    const out: { p: V3; s: V3; c: string; ry: number }[] = [];
    const a = DBP.airstrip;
    const len = a.z1 - a.z0;
    out.push({ p: [a.x, valleyH(a.x, (a.z0 + a.z1) / 2, o) + 0.03, (a.z0 + a.z1) / 2], s: [0.32, 0.06, len], c: "#8A857A", ry: 0 });
    const cluster = (cx: number, cz: number, n: number, rad: number) => {
      for (let i = 0; i < n; i++) {
        const ang = r() * Math.PI * 2, rr = Math.sqrt(r()) * rad;
        const x = cx + Math.cos(ang) * rr, z = cz + Math.sin(ang) * rr;
        const s = 0.07 + r() * 0.1;
        out.push({ p: [x, valleyH(x, z, o) + s * 0.3, z], s: [s * (1 + r()), s * 0.6, s], c: r() < 0.5 ? "#6E6650" : "#857A5C", ry: r() * Math.PI });
      }
      // trench ring
      for (let i = 0; i < 22; i++) {
        const ang = (i / 22) * Math.PI * 2;
        const x = cx + Math.cos(ang) * rad * 1.15, z = cz + Math.sin(ang) * rad * 1.15;
        out.push({ p: [x, valleyH(x, z, o) + 0.02, z], s: [0.06, 0.04, rad * 0.32], c: "#6A5A42", ry: -ang });
      }
    };
    for (const p of Object.values(DBP.points)) cluster(p[0], p[1], 12, 0.5);
    cluster(DBP.hq[0], DBP.hq[1], 30, 1.1);
    return out;
  }, [o]);
  return (
    <group>
      {parts.map((q, i) => (
        <mesh key={i} position={q.p} rotation={[0, q.ry, 0]} castShadow receiveShadow>
          <boxGeometry args={q.s} />
          <meshStandardMaterial color={q.c} roughness={1} flatShading />
        </mesh>
      ))}
    </group>
  );
};

export const River: React.FC<{ o?: ValleyOpts; z0?: number; z1?: number; w?: number }> = ({ o = {}, z0 = -60, z1 = 60, w = 0.35 }) => {
  const geo = useMemo(() => {
    const P: number[] = [];
    const n = 240;
    for (let i = 0; i < n; i++) {
      const za = z0 + ((z1 - z0) * i) / n, zb = z0 + ((z1 - z0) * (i + 1)) / n;
      const xa = riverX(za), xb = riverX(zb);
      const ya = valleyH(xa, za, o) + 0.06, yb = valleyH(xb, zb, o) + 0.06;
      P.push(xa - w, ya, za, xa + w, ya, za, xb - w, yb, zb, xa + w, ya, za, xb + w, yb, zb, xb - w, yb, zb);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.computeVertexNormals();
    return g;
  }, [o, z0, z1, w]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color="#5F7A8C" roughness={0.6} side={THREE.DoubleSide} flatShading />
    </mesh>
  );
};

/** The whole basin. scale: world units per valley unit (1 => 1 unit = 200 m). */
export const Valley: React.FC<{
  scale?: number;
  pos?: V3;
  rotY?: number;
  base?: boolean;
  opts?: ValleyOpts;
  trees?: number;
  mist?: number[];
  mistOpacity?: number;
  segs?: number;
}> = ({ scale = 1, pos = [0, 0, 0], rotY = 0, base = true, opts, trees = 9000, mist = [0.6, 1.3], mistOpacity = 0.14, segs = 170 }) => {
  const o = useMemo(() => opts ?? {}, [opts]);
  const fn = useMemo(() => (x: number, z: number) => valleyH(x, z, o), [o]);
  const col = useMemo(() => valleyColor(o), [o]);
  const pts = useMemo(() => valleyTrees({ ...o, count: trees }), [o, trees]);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      <HeightMesh fn={fn} color={col} size={[220, 220]} segs={[segs, segs]} />
      <River o={o} />
      {trees > 0 ? <Trees points={pts} /> : null}
      {base ? <MiniBase o={o} /> : null}
      {mist.map((y, i) => (
        <Mist key={i} y={y} size={240} opacity={mistOpacity * (1 - i * 0.2)} speed={0.0004 + i * 0.0002} rep={2 + i} />
      ))}
    </group>
  );
};
