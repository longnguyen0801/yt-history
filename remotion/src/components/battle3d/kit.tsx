// Low-poly kit for battle sets (1 unit = 1 m). Chunky shapes, flat shading, muted channel colours.
// People are GENERIC soldiers only: no faces, no names, no insignia. Never model a real person.
import React, { useMemo } from "react";
import * as THREE from "three";
import { LAYER_FX, V3 } from "./Stage";
import { rng, shade } from "./tex";

export const C = {
  khaki: "#A8956B",
  sand: "#B8A47A",
  olive: "#5E6248",
  oliveDark: "#474B38",
  pavn: "#7C7A56",
  leaf: "#5E7044",
  wood: "#6B5236",
  steel: "#56584F",
  canvas: "#D9CFB6",
  skin: "#B89474",
  smoke: "#D8D2C4",
};

type M = { color?: string; map?: THREE.Texture; emissive?: string; emissiveIntensity?: number; rough?: number };
const Mat: React.FC<M> = ({ color = "#ffffff", map, emissive, emissiveIntensity = 1, rough = 0.95 }) => (
  <meshStandardMaterial
    color={map ? "#ffffff" : color}
    map={map}
    roughness={rough}
    metalness={0}
    flatShading
    emissive={emissive ?? "#000000"}
    emissiveIntensity={emissive ? emissiveIntensity : 0}
  />
);

export const Box: React.FC<M & { size: V3; pos?: V3; rot?: V3; shadow?: boolean }> = ({ size, pos = [0, 0, 0], rot = [0, 0, 0], shadow = true, ...m }) => (
  <mesh position={pos} rotation={rot} castShadow={shadow} receiveShadow>
    <boxGeometry args={size} />
    <Mat {...m} />
  </mesh>
);

export const Cyl: React.FC<M & { r: number; r2?: number; h: number; pos?: V3; rot?: V3; seg?: number }> = ({ r, r2, h, pos = [0, 0, 0], rot = [0, 0, 0], seg = 8, ...m }) => (
  <mesh position={pos} rotation={rot} castShadow receiveShadow>
    <cylinderGeometry args={[r2 ?? r, r, h, seg]} />
    <Mat {...m} />
  </mesh>
);

// ---------- sandbags: instanced, laid along a polyline in courses ----------
export const Sandbags: React.FC<{ path: [number, number][]; courses?: number; y?: number; closed?: boolean; seed?: number; color?: string }> = ({
  path,
  courses = 3,
  y = 0,
  closed = false,
  seed = 1,
  color = C.khaki,
}) => {
  const mesh = useMemo(() => {
    const r = rng(seed);
    const items: THREE.Matrix4[] = [];
    const cols: THREE.Color[] = [];
    const o = new THREE.Object3D();
    const pts = closed ? [...path, path[0]] : path;
    for (let s = 0; s < pts.length - 1; s++) {
      const [x0, z0] = pts[s], [x1, z1] = pts[s + 1];
      const len = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0);
      const n = Math.max(1, Math.round(len / 0.62));
      for (let c = 0; c < courses; c++)
        for (let i = 0; i < n; i++) {
          const t = (i + 0.5 + (c % 2) * 0.5) / n;
          if (t > 1) continue;
          o.position.set(x0 + (x1 - x0) * t + (r() - 0.5) * 0.04, y + 0.13 + c * 0.22, z0 + (z1 - z0) * t + (r() - 0.5) * 0.04);
          o.rotation.set((r() - 0.5) * 0.1, -ang + (r() - 0.5) * 0.12, (r() - 0.5) * 0.1);
          o.scale.set(1, 1, 1);
          o.updateMatrix();
          items.push(o.matrix.clone());
          cols.push(shade(color, 0.82 + r() * 0.3));
        }
    }
    const geo = new THREE.BoxGeometry(0.6, 0.24, 0.36, 1, 1, 1);
    // round the bag a little: pull top corners in
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const yy = p.getY(i);
      p.setX(i, p.getX(i) * (yy > 0 ? 0.88 : 1));
      p.setZ(i, p.getZ(i) * (yy > 0 ? 0.8 : 1));
    }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ flatShading: true, roughness: 1 }), items.length);
    items.forEach((mx, i) => {
      m.setMatrixAt(i, mx);
      m.setColorAt(i, cols[i]);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [path, courses, y, closed, seed, color]);
  return <primitive object={mesh} />;
};

export const ring = (cx: number, cz: number, rad: number, n = 10, gap = 0): [number, number][] => {
  const out: [number, number][] = [];
  for (let i = 0; i <= n - gap; i++) {
    const a = (i / n) * Math.PI * 2;
    out.push([cx + Math.cos(a) * rad, cz + Math.sin(a) * rad]);
  }
  return out;
};

/** Pyramid tent */
export const Tent: React.FC<{ pos: V3; s?: number; rotY?: number; color?: string }> = ({ pos, s = 1, rotY = 0, color = C.olive }) => (
  <group position={pos} rotation={[0, rotY + Math.PI / 4, 0]} scale={s}>
    <mesh position={[0, 1.4, 0]} castShadow receiveShadow>
      <coneGeometry args={[2.6, 2.8, 4, 1]} />
      <Mat color={color} />
    </mesh>
    <Box size={[0.9, 1.1, 0.05]} pos={[0, 0.55, 1.65]} rot={[0, Math.PI / 4, 0]} color="#2A2620" shadow={false} />
  </group>
);

/** Dugout: dark pit, log roof covered in earth and sandbags. */
export const Dugout: React.FC<{ pos: V3; rotY?: number; w?: number; d?: number; seed?: number }> = ({ pos, rotY = 0, w = 4, d = 3, seed = 2 }) => {
  const r = rng(seed);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <Box size={[w, 0.6, d]} pos={[0, 0.3, 0]} color="#6F5E44" />
      <Box size={[w * 0.92, 0.25, d * 0.92]} pos={[0, 0.72, 0]} color="#8B7653" />
      {Array.from({ length: Math.round(w / 0.35) }).map((_, i) => (
        <Cyl key={i} r={0.13} h={d + 0.4} pos={[-w / 2 + 0.2 + i * 0.35, 0.65, 0]} rot={[Math.PI / 2, 0, 0]} color={shade(C.wood, 0.85 + r() * 0.3).getStyle()} />
      ))}
      <Box size={[1.0, 0.75, 0.2]} pos={[0, 0.3, d / 2 + 0.02]} color="#1E1B18" shadow={false} />
      <Sandbags path={[[-w / 2, d / 2 + 0.3], [-0.6, d / 2 + 0.3]]} courses={2} seed={seed + 1} />
      <Sandbags path={[[0.6, d / 2 + 0.3], [w / 2, d / 2 + 0.3]]} courses={2} seed={seed + 2} />
      <Sandbags path={[[-w / 2 + 0.2, -d / 2 + 0.4], [w / 2 - 0.2, -d / 2 + 0.4]]} courses={1} y={0.85} seed={seed + 3} />
      <Sandbags path={[[-w / 2 + 0.2, d / 2 - 0.4], [w / 2 - 0.2, d / 2 - 0.4]]} courses={1} y={0.85} seed={seed + 4} />
    </group>
  );
};

export const Crate: React.FC<{ pos: V3; s?: number; rotY?: number }> = ({ pos, s = 1, rotY = 0 }) => (
  <group position={pos} rotation={[0, rotY, 0]} scale={s}>
    <Box size={[1, 0.7, 0.7]} pos={[0, 0.35, 0]} color="#7D6A48" />
    <Box size={[1.02, 0.08, 0.72]} pos={[0, 0.5, 0]} color="#5A4A30" shadow={false} />
  </group>
);

export const Drum: React.FC<{ pos: V3; tip?: boolean }> = ({ pos, tip }) => (
  <Cyl r={0.29} h={0.88} pos={[pos[0], tip ? 0.29 : 0.44, pos[2]]} rot={tip ? [Math.PI / 2, 0, 0.4] : [0, 0, 0]} color="#4E5444" seg={10} />
);

/** Barbed-wire fence: posts and three strands. */
export const Wire: React.FC<{ a: [number, number]; b: [number, number] }> = ({ a, b }) => {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const n = Math.max(2, Math.round(len / 3));
  return (
    <group position={[a[0], 0, a[1]]} rotation={[0, -ang, 0]}>
      {Array.from({ length: n + 1 }).map((_, i) => (
        <Cyl key={i} r={0.05} h={1.2} pos={[(i / n) * len, 0.6, 0]} color={C.wood} seg={5} />
      ))}
      {[0.35, 0.7, 1.05].map((y) => (
        <Box key={y} size={[len, 0.025, 0.025]} pos={[len / 2, y, 0]} color="#3A3832" shadow={false} />
      ))}
    </group>
  );
};

// ---------- generic soldier (no face, no insignia) ----------
export type Kit = "french" | "pavn";
export const Soldier: React.FC<{ pos: V3; rotY?: number; kit?: Kit; look?: number; arm?: number; crouch?: number; seed?: number }> = ({
  pos,
  rotY = 0,
  kit = "french",
  look = 0,
  arm = 0,
  crouch = 0,
  seed = 1,
}) => {
  const r = rng(seed);
  const cloth = kit === "french" ? shade(C.olive, 0.9 + r() * 0.2).getStyle() : shade(C.pavn, 0.9 + r() * 0.2).getStyle();
  const dark = shade(cloth, 0.75).getStyle();
  const hip = 0.92 - crouch * 0.35;
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* legs */}
      <Box size={[0.17, hip, 0.2]} pos={[-0.11, hip / 2, crouch * 0.15]} rot={[-crouch * 0.6, 0, 0]} color={dark} />
      <Box size={[0.17, hip, 0.2]} pos={[0.11, hip / 2, -crouch * 0.1]} rot={[crouch * 0.3, 0, 0]} color={dark} />
      {/* torso */}
      <Box size={[0.46, 0.62, 0.26]} pos={[0, hip + 0.3, 0]} rot={[crouch * 0.25, 0, 0]} color={cloth} />
      {/* arms */}
      <group position={[-0.29, hip + 0.55, 0]} rotation={[-arm, 0, 0.08]}>
        <Box size={[0.13, 0.58, 0.14]} pos={[0, -0.27, 0]} color={cloth} />
      </group>
      <group position={[0.29, hip + 0.55, 0]} rotation={[-arm * 0.7, 0, -0.08]}>
        <Box size={[0.13, 0.58, 0.14]} pos={[0, -0.27, 0]} color={cloth} />
      </group>
      {/* head: plain, no face */}
      <group position={[0, hip + 0.74, 0]} rotation={[-look, 0, 0]}>
        <mesh position={[0, 0.12, 0]} castShadow>
          <icosahedronGeometry args={[0.13, 0]} />
          <Mat color={C.skin} />
        </mesh>
        {kit === "french" ? (
          <mesh position={[0, 0.2, 0]} castShadow>
            <sphereGeometry args={[0.17, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <Mat color={C.oliveDark} />
          </mesh>
        ) : (
          <group position={[0, 0.19, 0]}>
            {/* leaf-covered field helmet */}
            <mesh castShadow scale={[1, 0.55, 1]}>
              <sphereGeometry args={[0.22, 7, 4, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Mat color="#8E8A5E" />
            </mesh>
            {[0, 1, 2, 3, 4].map((i) => (
              <mesh key={i} position={[Math.cos(i * 1.3) * 0.12, 0.1, Math.sin(i * 1.3) * 0.12]} rotation={[r(), r() * 3, r()]} castShadow>
                <tetrahedronGeometry args={[0.09, 0]} />
                <Mat color={C.leaf} />
              </mesh>
            ))}
          </group>
        )}
      </group>
    </group>
  );
};

// ---------- aircraft: generic twin-engine transport in the shape of a C-47 (no markings) ----------
const planform = (pts: [number, number][], thick: number) => {
  const s = new THREE.Shape();
  s.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: false });
  g.translate(0, 0, -thick / 2);
  return g;
};

export const C47: React.FC<{ pos: V3; rotY?: number; bank?: number; prop?: number }> = ({ pos, rotY = 0, bank = 0, prop = 0 }) => {
  const wing = useMemo(() => {
    return planform([[-1.6, -14.5], [0.4, -14.5], [2.2, 0], [0.4, 14.5], [-1.6, 14.5], [-2.0, 0]], 0.35);
  }, []);
  const tailH = useMemo(() => planform([[-1.4, -4.3], [0, -4.3], [1.4, 0], [0, 4.3], [-1.4, 4.3], [-1.6, 0]], 0.2), []);
  const fin = useMemo(() => planform([[0, 0], [2.6, 0], [1.2, 4.2], [0.3, 4.2]], 0.22), []);
  const body = "#6A6B57", under = "#8D8E84";
  return (
    <group position={pos} rotation={[0, rotY, bank]}>
      {/* fuselage along +x (nose) */}
      <Cyl r={1.25} h={8} pos={[1.5, 0, 0]} rot={[0, 0, Math.PI / 2]} color={body} seg={10} />
      <Cyl r={1.25} r2={0.42} h={9} pos={[-7, 0.35, 0]} rot={[0, 0, Math.PI / 2]} color={body} seg={10} />
      <mesh position={[5.5, -0.05, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
        <sphereGeometry args={[1.25, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <Mat color={body} />
      </mesh>
      {/* cockpit glazing */}
      <Box size={[0.9, 0.35, 1.7]} pos={[5.3, 0.75, 0]} rot={[0, 0, -0.5]} color="#2B3036" rough={0.4} shadow={false} />
      {/* cargo door, left rear */}
      <Box size={[1.6, 1.5, 0.06]} pos={[-4.5, 0.2, -1.12]} color="#1E1B18" shadow={false} />
      {/* wings: low wing */}
      <mesh geometry={wing} position={[1.4, -0.75, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
        <Mat color={under} />
      </mesh>
      {/* engines */}
      {[-5.3, 5.3].map((z) => (
        <group key={z} position={[3.2, -0.45, z]}>
          <Cyl r={0.75} r2={0.6} h={3.4} pos={[0, 0, 0]} rot={[0, 0, Math.PI / 2]} color={body} seg={9} />
          <mesh position={[1.85, 0, 0]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}>
            <cylinderGeometry args={[1.75, 1.75, 0.04, 20]} />
            <meshBasicMaterial color="#2A2A26" transparent opacity={0.22} depthWrite={false} />
          </mesh>
          <Box size={[0.08, 3.3, 0.16]} pos={[1.85, 0, 0]} rot={[prop * 7, 0, 0]} color="#22221E" shadow={false} />
        </group>
      ))}
      {/* tail */}
      <mesh geometry={tailH} position={[-10.4, 0.55, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <Mat color={under} />
      </mesh>
      <mesh geometry={fin} position={[-11.6, 0.6, 0]} castShadow>
        <Mat color={body} />
      </mesh>
    </group>
  );
};

/** Supply parachute: low-poly canopy, rigging lines, a crate. open: 0..1 */
export const Parachute: React.FC<{ pos: V3; open: number; swing?: number; color?: string }> = ({ pos, open, swing = 0, color = C.canvas }) => {
  const R = 3.2 * (0.25 + 0.75 * open);
  const H = 5.2;
  return (
    <group position={pos} rotation={[swing * 0.5, 0, swing]}>
      <mesh position={[0, H, 0]} scale={[1, 0.55 + 0.25 * (1 - open), 1]} castShadow>
        <sphereGeometry args={[R, 9, 3, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color={color} flatShading roughness={1} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: 6 }).map((_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const tx = Math.cos(a) * R * 0.95, tz = Math.sin(a) * R * 0.95;
        const mid = new THREE.Vector3(tx / 2, H / 2 + 0.3, tz / 2);
        const len = Math.hypot(tx, H - 0.6, tz);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(tx, H - 0.6, tz).normalize());
        return (
          <mesh key={i} position={mid} quaternion={q}>
            <cylinderGeometry args={[0.02, 0.02, len, 3]} />
            <meshBasicMaterial color="#3A362E" />
          </mesh>
        );
      })}
      <Box size={[1.0, 0.8, 0.8]} pos={[0, 0, 0]} color="#6E6044" />
    </group>
  );
};

// ---------- artillery: generic 105 mm field howitzer ----------
export const Howitzer: React.FC<{ pos: V3; rotY?: number; elev?: number; recoil?: number }> = ({ pos, rotY = 0, elev = 0.12, recoil = 0 }) => {
  const g = "#4C5240";
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {/* wheels */}
      {[-0.95, 0.95].map((z) => (
        <Cyl key={z} r={0.5} h={0.22} pos={[0, 0.5, z]} rot={[Math.PI / 2, 0, 0]} color="#2C2C27" seg={10} />
      ))}
      <Box size={[0.4, 0.3, 1.9]} pos={[0, 0.55, 0]} color={g} />
      {/* split trails */}
      <Box size={[2.6, 0.18, 0.18]} pos={[-1.4, 0.35, 0.45]} rot={[0, -0.25, -0.12]} color={g} />
      <Box size={[2.6, 0.18, 0.18]} pos={[-1.4, 0.35, -0.45]} rot={[0, 0.25, -0.12]} color={g} />
      {/* shield */}
      <Box size={[0.06, 0.9, 1.7]} pos={[0.35, 1.0, 0]} color={shade(g, 1.1).getStyle()} />
      {/* cradle + barrel, elevated, recoils along its axis */}
      <group position={[0.1, 0.95, 0]} rotation={[0, 0, elev]}>
        <Box size={[1.6, 0.26, 0.3]} pos={[0.1, -0.12, 0]} color={g} />
        <group position={[-recoil * 0.7, 0, 0]}>
          <Cyl r={0.085} r2={0.075} h={2.6} pos={[1.4, 0.05, 0]} rot={[0, 0, Math.PI / 2]} color="#3C4034" seg={8} />
          <Cyl r={0.11} h={0.3} pos={[2.65, 0.05, 0]} rot={[0, 0, Math.PI / 2]} color="#3C4034" seg={8} />
        </group>
      </group>
    </group>
  );
};

/** Gun smoke and dust: low-poly puffs that grow, rise, drift and fade. t = seconds since the shot. */
export const SmokeBurst: React.FC<{ origin: V3; dir: V3; t: number; n?: number; seed?: number; scale?: number; color?: string }> = ({
  origin,
  dir,
  t,
  n = 26,
  seed = 7,
  scale = 1,
  color = C.smoke,
}) => {
  const puffs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }).map(() => ({
      v: [dir[0] * (2 + r() * 7) + (r() - 0.5) * 2.5, dir[1] * 3 + r() * 1.4, dir[2] * (2 + r() * 7) + (r() - 0.5) * 2.5] as V3,
      s: 0.35 + r() * 0.6,
      delay: r() * 0.25,
      shade: 0.85 + r() * 0.2,
      rot: r() * 6,
    }));
  }, [n, seed, dir]);
  if (t < 0) return null;
  return (
    <group position={origin} scale={scale}>
      {puffs.map((p, i) => {
        const tt = t - p.delay;
        if (tt <= 0) return null;
        const k = 1 - Math.exp(-tt * 2.2); // fast out, slow drift
        const x = p.v[0] * k + tt * 0.6, y = p.v[1] * k + tt * 0.5, z = p.v[2] * k;
        const s = p.s * (0.5 + 1.9 * (1 - Math.exp(-tt * 1.0)));
        const a = Math.max(0, 0.6 * (1 - tt / 6));
        return (
          <mesh key={i} position={[x, y, z]} scale={s} rotation={[p.rot, p.rot * 0.7, 0]} layers={LAYER_FX} renderOrder={6}>
            <icosahedronGeometry args={[1, 0]} />
            <meshStandardMaterial color={shade(color, p.shade)} flatShading roughness={1} transparent opacity={a} depthWrite={false} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Muzzle flash: a short bright cone + light. k = 0..1 strength. */
export const Flash: React.FC<{ pos: V3; dir?: V3; k: number }> = ({ pos, k }) => {
  if (k <= 0.01) return null;
  return (
    <group position={pos}>
      <mesh layers={LAYER_FX} scale={0.5 + k * 1.3}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color="#FFE9B8" transparent opacity={k} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh layers={LAYER_FX} scale={1.2 + k * 2.5}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color="#F2B562" transparent opacity={k * 0.35} depthWrite={false} toneMapped={false} />
      </mesh>
      <pointLight intensity={600 * k} distance={40} decay={2} color="#FFD49A" />
    </group>
  );
};

/** Camouflage: clusters of low-poly leaves. */
export const Bush: React.FC<{ pos: V3; s?: number; seed?: number; color?: string }> = ({ pos, s = 1, seed = 1, color = C.leaf }) => {
  const r = rng(seed);
  return (
    <group position={pos} scale={s}>
      {Array.from({ length: 6 }).map((_, i) => (
        <mesh key={i} position={[(r() - 0.5) * 1.2, 0.3 + r() * 0.5, (r() - 0.5) * 1.2]} rotation={[r() * 3, r() * 3, 0]} castShadow receiveShadow>
          <icosahedronGeometry args={[0.35 + r() * 0.3, 0]} />
          <Mat color={shade(color, 0.8 + r() * 0.4).getStyle()} />
        </mesh>
      ))}
    </group>
  );
};
