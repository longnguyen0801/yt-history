// Low-poly kit for battle sets (1 unit = 1 m). Chunky shapes, flat shading, muted channel colours.
// People are GENERIC soldiers only: no faces, no names, no insignia. Never model a real person.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { LAYER_FX, V3 } from "./Stage";
import { rng, shade } from "./tex";
import { useTexSet } from "./assets";
import { SpriteCloud, Particle } from "./sprites";

const HESSIAN = { map: "battle3d/tex/hessian_230/diff_1k.jpg", normal: "battle3d/tex/hessian_230/nor_gl_1k.jpg", rough: "battle3d/tex/hessian_230/rough_1k.jpg" };
const METAL = { map: "battle3d/tex/green_metal_rust/diff_1k.jpg", normal: "battle3d/tex/green_metal_rust/nor_gl_1k.jpg", rough: "battle3d/tex/green_metal_rust/rough_1k.jpg" };
export const BARK = { map: "battle3d/tex/bark_brown_02/diff_1k.jpg", normal: "battle3d/tex/bark_brown_02/nor_gl_1k.jpg", rough: "battle3d/tex/bark_brown_02/rough_1k.jpg" };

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
    color={color}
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
  const hes = useTexSet(HESSIAN, 1.5);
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
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, map: hes.map, normalMap: hes.normal ?? null }), items.length);
    items.forEach((mx, i) => {
      m.setMatrixAt(i, mx);
      m.setColorAt(i, cols[i]);
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [path, courses, y, closed, seed, color, hes]);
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

/** Douglas C-47 / DC-3 shaped transport (approximate proportions: 19.4 m long, 29 m span), no markings. Nose = +x. */
export const C47: React.FC<{ pos: V3; rotY?: number; bank?: number; prop?: number }> = ({ pos, rotY = 0, bank = 0, prop = 0 }) => {
  const met = useTexSet(METAL, 3);
  const parts = useMemo(() => {
    const top = new THREE.Color("#7A7E62"), belly = new THREE.Color("#9A9C92");
    const paint = (g: THREE.BufferGeometry) => {
      g.computeVertexNormals();
      const n = g.attributes.normal, p = g.attributes.position;
      const col = new Float32Array(p.count * 3), c = new THREE.Color();
      for (let i = 0; i < p.count; i++) {
        c.copy(belly).lerp(top, Math.min(1, Math.max(0, (n.getY(i) + 0.25) * 1.6)));
        col.set([c.r, c.g, c.b], i * 3);
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      return g;
    };
    // fuselage: lathe profile from tail (x = -9.7) to nose (x = +9.7)
    const prof: [number, number][] = [[0.0, 9.7], [0.55, 9.45], [0.95, 9.0], [1.2, 8.3], [1.32, 7.2], [1.34, 2], [1.3, -1.5], [1.12, -4], [0.82, -6.5], [0.5, -8.4], [0.25, -9.5], [0.0, -9.7]];
    const fus = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 32);
    fus.rotateZ(-Math.PI / 2);
    fus.scale(1, 1, 0.94);
    // wing half: tapered, thin aerofoil-ish box
    const wingHalf = (sgn: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(1.6, 0);
      sh.lineTo(-2.4, 0);
      sh.lineTo(-1.3, sgn * 14.2);
      sh.quadraticCurveTo(-0.5, sgn * 14.7, 0.4, sgn * 14.2);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 3 });
      g.rotateX(Math.PI / 2);
      g.rotateX(sgn * 0.09); // dihedral
      return paint(g);
    };
    const stab = (sgn: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(0.6, 0);
      sh.lineTo(-1.8, 0);
      sh.lineTo(-1.3, sgn * 4.3);
      sh.lineTo(-0.2, sgn * 4.3);
      sh.closePath();
      const g = new THREE.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 1 });
      g.rotateX(Math.PI / 2);
      return paint(g);
    };
    const finS = new THREE.Shape();
    finS.moveTo(1.2, 0);
    finS.lineTo(-2.2, 0);
    finS.lineTo(-2.2, 3.4);
    finS.quadraticCurveTo(-1.8, 4.2, -0.9, 3.9);
    finS.closePath();
    const fin = new THREE.ExtrudeGeometry(finS, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 });
    fin.translate(0, 0, -0.08);
    return { fus: paint(fus), wl: wingHalf(-1), wr: wingHalf(1), sl: stab(-1), sr: stab(1), fin: paint(fin) };
  }, []);
  const mat = <meshStandardMaterial vertexColors roughness={0.75} metalness={0} bumpMap={met.map} bumpScale={0.6} />;
  return (
    <group position={pos} rotation={[0, rotY, bank]}>
      <mesh geometry={parts.fus} castShadow receiveShadow>
        {mat}
      </mesh>
      {/* cockpit glazing and cabin windows */}
      {[-1, 1].map((sz) => (
        <mesh key={"ws" + sz} position={[7.55, 0.82, sz * 0.42]} rotation={[sz * 0.5, 0, -0.65]}>
          <boxGeometry args={[0.9, 0.42, 0.04]} />
          <meshStandardMaterial color="#1B2026" roughness={0.15} metalness={0.4} />
        </mesh>
      ))}
      {[-1.27, 1.27].map((z) =>
        [-4.4, -3.3, -2.2, -1.1, 0, 1.1, 2.2].map((x) => (
          <mesh key={z + "w" + x} position={[x, 0.42, z * (x < -3 ? 0.95 : 1)]}>
            <boxGeometry args={[0.5, 0.42, 0.04]} />
            <meshStandardMaterial color="#1E2329" roughness={0.2} metalness={0.3} />
          </mesh>
        )),
      )}
      {/* cargo door, left rear */}
      <Box size={[1.7, 1.6, 0.05]} pos={[-4.2, 0.1, -1.2]} color="#1E1B18" shadow={false} />
      {/* wings (low), with dihedral */}
      <mesh geometry={parts.wl} position={[1.6, -0.85, -0.6]} castShadow receiveShadow>
        {mat}
      </mesh>
      <mesh geometry={parts.wr} position={[1.6, -0.85, 0.6]} castShadow receiveShadow>
        {mat}
      </mesh>
      {/* engines: nacelle, cowling ring, spinner, blades / prop disc, exhaust */}
      {[-5.4, 5.4].map((z) => (
        <group key={z} position={[3.6, -0.55 + Math.abs(z) * 0.09 * 0.5, z]}>
          <mesh rotation={[0, 0, -Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.72, 0.5, 4.2, 20]} />
            <meshStandardMaterial color="#7A7E62" roughness={0.75} />
          </mesh>
          <mesh position={[2.1, 0, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
            <torusGeometry args={[0.7, 0.1, 10, 28]} />
            <meshStandardMaterial color="#3B3E33" roughness={0.5} metalness={0.3} />
          </mesh>
          <mesh position={[2.35, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <coneGeometry args={[0.28, 0.5, 14]} />
            <meshStandardMaterial color="#2C2D28" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[2.25, 0, 0]} rotation={[0, 0, Math.PI / 2]} layers={LAYER_FX}>
            <cylinderGeometry args={[1.75, 1.75, 0.03, 32]} />
            <meshBasicMaterial color="#2A2A26" transparent opacity={0.18} depthWrite={false} />
          </mesh>
          {[0, 1, 2].map((k) => (
            <Box key={k} size={[0.05, 1.7, 0.2]} pos={[2.25, 0, 0]} rot={[prop * 7 + (k * Math.PI * 2) / 3, 0, 0]} color="#22221E" shadow={false} />
          ))}
          <Cyl r={0.08} h={0.9} pos={[-1.0, -0.62, 0.32]} rot={[0, 0, Math.PI / 2]} color="#2B2620" />
        </group>
      ))}
      {/* tail */}
      <mesh geometry={parts.sl} position={[-8.6, 0.25, -0.2]} castShadow>
        {mat}
      </mesh>
      <mesh geometry={parts.sr} position={[-8.6, 0.25, 0.2]} castShadow>
        {mat}
      </mesh>
      <mesh geometry={parts.fin} position={[-8.2, 0.45, 0]} castShadow>
        {mat}
      </mesh>
      {/* aerial mast, tail wheel */}
      <Box size={[0.06, 0.8, 0.06]} pos={[4.4, 1.6, 0]} rot={[0, 0, -0.3]} color="#2A2A26" />
      <Cyl r={0.22} h={0.14} pos={[-8.8, -0.45, 0]} rot={[Math.PI / 2, 0, 0]} color="#1E1E1B" />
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

/** Gun smoke and dust: soft sprites that billow out, rise, drift and fade. t = seconds since the shot. */
export const SmokeBurst: React.FC<{ origin: V3; dir: V3; t: number; n?: number; seed?: number; scale?: number; color?: string }> = ({
  origin,
  dir,
  t,
  n = 40,
  seed = 7,
  scale = 1,
  color = C.smoke,
}) => {
  const puffs = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }).map(() => ({
      v: [dir[0] * (2 + r() * 8) + (r() - 0.5) * 2.5, dir[1] * 3 + r() * 1.6, dir[2] * (2 + r() * 8) + (r() - 0.5) * 2.5] as V3,
      s: 0.6 + r() * 0.9,
      delay: r() * 0.25,
      shade: 0.85 + r() * 0.25,
      rot: r() * 6,
      v4: Math.floor(r() * 4),
    }));
  }, [n, seed, dir]);
  if (t < 0) return null;
  const items: Particle[] = [];
  for (const p of puffs) {
    const tt = t - p.delay;
    if (tt <= 0 || tt > 7) continue;
    const k = 1 - Math.exp(-tt * 2.2);
    items.push({
      p: [origin[0] + (p.v[0] * k + tt * 0.6) * scale, origin[1] + (p.v[1] * k + tt * 0.5) * scale, origin[2] + p.v[2] * k * scale],
      size: p.s * scale * (0.8 + 2.4 * (1 - Math.exp(-tt * 1.0))),
      rot: p.rot + tt * 0.2,
      alpha: Math.min(1, tt * 8) * Math.max(0, 0.8 * (1 - tt / 7)),
      variant: p.v4,
      col: new THREE.Color(color).multiplyScalar(p.shade * 1.5),
    });
  }
  return <SpriteCloud items={items} kind="smoke" max={n} />;
};

/** Muzzle flash: a short bright cone + light. k = 0..1 strength. */
export const Flash: React.FC<{ pos: V3; dir?: V3; k: number }> = ({ pos, k, dir = [0, 0, 1] }) => {
  if (k <= 0.01) return null;
  // soft sprite flash: a hot core and a few smaller flame puffs pushed out along the barrel (no hard-edged polygon)
  const d = new THREE.Vector3(...dir).normalize();
  const items: Particle[] = [0, 0.35, 0.7, 1.05].map((u, i) => ({
    p: [pos[0] + d.x * u, pos[1] + d.y * u, pos[2] + d.z * u],
    size: (i === 0 ? 1.1 : 0.8 - i * 0.12) * (0.6 + 0.8 * k),
    rot: i * 1.7,
    alpha: k * (i === 0 ? 1 : 0.8),
    variant: i % 4,
    col: new THREE.Color(i === 0 ? "#FFF0C8" : "#FFB866").multiplyScalar(i === 0 ? 4 : 3),
  }));
  return (
    <group>
      <SpriteCloud items={items} kind="fire" max={4} />
      <pointLight position={pos} intensity={600 * k} distance={40} decay={2} color="#FFD49A" />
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

// ---------- command-post props (2/12/2026, interiors). Draw only what episodes/<ep>/sources*.md supports. ----------
const mapTexCache = new Map<string, THREE.Texture>();
/**
 * A GENERIC schematic map sheet drawn in code (not a real document): paper, grid, contour rings, a river, pencil marks.
 * `ink` colours the pencil marks (keep it non-red: the red is reserved for one thing per frame).
 */
export const mapSheetTex = (seed = 1, ink = "#2F3B4A") => {
  const key = seed + ink;
  const hit = mapTexCache.get(key);
  if (hit) return hit;
  const W = 1024, H = 740;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const r = rng(seed * 97 + 11);
  g.fillStyle = "#E9DFC6";
  g.fillRect(0, 0, W, H);
  // paper stains
  for (let i = 0; i < 40; i++) {
    g.fillStyle = `rgba(150,120,80,${0.02 + r() * 0.04})`;
    g.beginPath();
    g.arc(r() * W, r() * H, 20 + r() * 90, 0, Math.PI * 2);
    g.fill();
  }
  // contour rings of a valley between two lines of hills
  g.strokeStyle = "rgba(120,92,60,0.55)";
  g.lineWidth = 1.4;
  for (let k = 0; k < 9; k++) {
    for (const side of [-1, 1]) {
      g.beginPath();
      for (let y = -20; y <= H + 20; y += 12) {
        const x = W / 2 + side * (170 + k * 34 + Math.sin(y * 0.012 + k + seed) * 28 + Math.sin(y * 0.031 + side) * 12);
        if (y === -20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  // grid
  g.strokeStyle = "rgba(60,70,80,0.25)";
  g.lineWidth = 1;
  for (let x = 0; x < W; x += 128) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  for (let y = 0; y < H; y += 128) {
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(W, y);
    g.stroke();
  }
  // river down the valley
  g.strokeStyle = "rgba(70,100,125,0.85)";
  g.lineWidth = 5;
  g.beginPath();
  for (let y = 0; y <= H; y += 10) {
    const x = W / 2 + Math.sin(y * 0.018 + seed) * 40 + Math.sin(y * 0.05) * 10;
    if (y === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.stroke();
  // pencil rings (unnamed positions) and hatching
  g.strokeStyle = ink;
  g.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = W / 2 + (r() - 0.5) * 420, y = 80 + r() * (H - 160), rr = 16 + r() * 18;
    g.beginPath();
    g.arc(x, y, rr, 0, Math.PI * 2);
    g.stroke();
    for (let k = -2; k <= 2; k++) {
      g.beginPath();
      g.moveTo(x - rr * 0.6, y + k * 5);
      g.lineTo(x + rr * 0.6, y + k * 5 - 6);
      g.stroke();
    }
  }
  // two pencil arrows
  for (let i = 0; i < 2; i++) {
    const x0 = i ? 120 : W - 120, y0 = 120 + r() * 200, x1 = W / 2 + (i ? -80 : 80), y1 = y0 + 160 + r() * 120;
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, y0 - 40, x1, y1);
    g.stroke();
    const a = Math.atan2(y1 - y0 - 40, x1 - (x0 + x1) / 2);
    g.beginPath();
    g.moveTo(x1, y1);
    g.lineTo(x1 - 22 * Math.cos(a - 0.4), y1 - 22 * Math.sin(a - 0.4));
    g.moveTo(x1, y1);
    g.lineTo(x1 - 22 * Math.cos(a + 0.4), y1 - 22 * Math.sin(a + 0.4));
    g.stroke();
  }
  // folds
  g.strokeStyle = "rgba(90,70,50,0.25)";
  g.lineWidth = 2;
  for (const x of [W / 3, (2 * W) / 3]) {
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
  }
  g.beginPath();
  g.moveTo(0, H / 2);
  g.lineTo(W, H / 2);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  mapTexCache.set(key, t);
  return t;
};

/** A map sheet lying on a table (slightly curled at the corners by its folds). */
export const MapSheet: React.FC<{ pos: V3; w?: number; d?: number; rotY?: number; seed?: number; ink?: string }> = ({ pos, w = 0.9, d = 0.65, rotY = 0, seed = 1, ink }) => {
  const geo = useMemo(() => {
    const gg = new THREE.PlaneGeometry(w, d, 16, 12);
    gg.rotateX(-Math.PI / 2);
    const p = gg.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / (w / 2), z = p.getZ(i) / (d / 2);
      p.setY(i, Math.pow(Math.max(Math.abs(x), Math.abs(z)), 6) * 0.012 + Math.abs(Math.sin(x * Math.PI * 1.5)) * 0.002);
    }
    gg.computeVertexNormals();
    return gg;
  }, [w, d]);
  return (
    <mesh geometry={geo} position={pos} rotation={[0, rotY, 0]} receiveShadow>
      <meshStandardMaterial map={mapSheetTex(seed, ink)} color="#C9C0AA" roughness={0.9} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Field telephone: a wooden case with a magneto crank on the side and a cradle on top (handset off the cradle when `inUse`). */
export const FieldPhone: React.FC<{ pos: V3; rotY?: number; inUse?: boolean; crank?: number; cordRef?: React.RefObject<THREE.Object3D | null> }> = ({ pos, rotY = 0, inUse = false, crank = 0, cordRef }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <Box size={[0.26, 0.17, 0.2]} pos={[0, 0.085, 0]} color="#5B4027" rough={0.7} />
    <Box size={[0.27, 0.02, 0.21]} pos={[0, 0.17, 0]} color="#3E2C1B" rough={0.7} />
    {/* cradle forks */}
    {[-0.07, 0.07].map((x) => (
      <Box key={x} size={[0.018, 0.05, 0.03]} pos={[x, 0.2, 0]} color="#1A1917" rough={0.4} />
    ))}
    {!inUse ? (
      <group position={[0, 0.235, 0]}>
        <Cyl r={0.016} h={0.18} rot={[0, 0, Math.PI / 2]} color="#1A1917" rough={0.4} seg={10} />
        {[-0.095, 0.095].map((x) => (
          <Cyl key={x} r={0.028} h={0.035} pos={[x, -0.015, 0]} color="#1A1917" rough={0.4} seg={12} />
        ))}
      </group>
    ) : null}
    {/* magneto crank */}
    <group position={[0.14, 0.1, 0]} rotation={[crank, 0, 0]}>
      <Cyl r={0.02} h={0.02} rot={[0, 0, Math.PI / 2]} color="#2A2925" seg={10} />
      <Box size={[0.012, 0.09, 0.012]} pos={[0.012, 0.04, 0]} color="#2A2925" />
      <Cyl r={0.009} h={0.04} pos={[0.03, 0.08, 0]} rot={[0, 0, Math.PI / 2]} color="#3A2A1A" seg={8} />
    </group>
    {/* binding posts for the line, and the cord's start */}
    {[-0.05, 0.05].map((x) => (
      <Cyl key={x} r={0.008} h={0.02} pos={[x, 0.18, -0.09]} color="#8A7A55" rough={0.4} seg={8} />
    ))}
    <group ref={cordRef} position={[-0.12, 0.06, 0.08]} />
  </group>
);

/** A cord (telephone, radio handset) from a fixed anchor to a moving object, sagging under its own weight. */
export const Cord: React.FC<{ from: React.RefObject<THREE.Object3D | null>; to: React.RefObject<THREE.Object3D | null>; toOffset?: V3; sag?: number; r?: number; color?: string }> = ({ from, to, toOffset = [0, -0.1, 0], sag = 0.25, r = 0.005, color = "#1A1917" }) => {
  const mesh = React.useRef<THREE.Mesh>(null);
  useFrame(() => {
    const a = from.current, b = to.current, m = mesh.current;
    if (!a || !b || !m) return;
    a.updateWorldMatrix(true, false);
    b.updateWorldMatrix(true, false);
    const pa = a.getWorldPosition(new THREE.Vector3()), pb = b.localToWorld(new THREE.Vector3(...toOffset));
    const mid = pa.clone().add(pb).multiplyScalar(0.5);
    mid.y = Math.min(pa.y, pb.y) - sag;
    const curve = new THREE.QuadraticBezierCurve3(pa, mid, pb);
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(curve, 24, r, 5, false);
  }, -1);
  return (
    <mesh ref={mesh} castShadow>
      <bufferGeometry />
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
};

/** Field radio set: steel case with a front panel, tuning dial, knobs, a handset hook and an aerial lead. */
export const RadioSet: React.FC<{ pos: V3; rotY?: number; cordRef?: React.RefObject<THREE.Object3D | null>; handsetOn?: boolean; dial?: number }> = ({ pos, rotY = 0, cordRef, handsetOn = false, dial = 0 }) => {
  const metal = useTexSet(METAL, 0.5);
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.17, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.46, 0.34, 0.3]} />
        <meshStandardMaterial map={metal.map} normalMap={metal.normal} roughness={0.75} metalness={0.2} color="#7E8466" />
      </mesh>
      <Box size={[0.42, 0.28, 0.01]} pos={[0, 0.18, 0.151]} color="#3F4535" rough={0.6} />
      {/* tuning dial: a pale scale with a needle */}
      <Cyl r={0.055} h={0.01} pos={[-0.1, 0.22, 0.158]} rot={[Math.PI / 2, 0, 0]} color="#D9CFB2" rough={0.5} seg={20} />
      <Box size={[0.004, 0.05, 0.004]} pos={[-0.1, 0.22, 0.165]} rot={[0, 0, dial]} color="#1A1917" />
      {[0.05, 0.12, 0.18].map((x, i) => (
        <Cyl key={x} r={0.018} h={0.025} pos={[x, i === 2 ? 0.1 : 0.23, 0.165]} rot={[Math.PI / 2, 0, 0]} color="#1A1917" rough={0.4} seg={12} />
      ))}
      {[0.05, 0.12].map((x) => (
        <Cyl key={x} r={0.012} h={0.012} pos={[x, 0.1, 0.16]} rot={[Math.PI / 2, 0, 0]} color="#9A8E6A" rough={0.4} seg={8} />
      ))}
      {/* carrying handles */}
      {[-0.24, 0.24].map((x) => (
        <Box key={x} size={[0.015, 0.03, 0.18]} pos={[x, 0.3, 0]} color="#2E3128" />
      ))}
      {/* aerial lead going up out of shot */}
      <Cyl r={0.006} h={1.6} pos={[0.2, 1.14, -0.1]} color="#1A1917" seg={6} />
      {handsetOn ? (
        <group position={[-0.25, 0.24, 0.05]} rotation={[0, 0, Math.PI / 2]}>
          <Cyl r={0.016} h={0.17} color="#1A1917" rough={0.4} seg={10} />
        </group>
      ) : null}
      <group ref={cordRef} position={[-0.2, 0.08, 0.15]} />
    </group>
  );
};

/**
 * Hanging lamp: "pressure" = paraffin pressure lantern (glass globe round a glowing mantle, đèn măng sông / sô lếch);
 * "hurricane" = wick storm lantern. The glow is far above the bloom threshold; a warm point light with shadows lights the room.
 * `swing` (rad) tilts it about the hook (after a nearby hit).
 */
export const HangingLamp: React.FC<{ pos: V3; kind?: "pressure" | "hurricane"; swing?: number; swingZ?: number; on?: number; cable?: number; shadowMap?: number; power?: number }> = ({
  pos,
  kind = "pressure",
  swing = 0,
  swingZ = 0,
  on = 1,
  cable = 0.35,
  shadowMap = 1024,
  power = 1,
}) => {
  const glow = useMemo(() => new THREE.Color(kind === "pressure" ? "#FFF1D0" : "#FFC878").multiplyScalar(kind === "pressure" ? 9 : 6), [kind]);
  const glass = useMemo(() => new THREE.Color("#FFE2AA").multiplyScalar(1.4), []);
  const tin = "#5A5345";
  return (
    <group position={pos} rotation={[swing, 0, swingZ]}>
      {/* hook and wire */}
      <Cyl r={0.003} h={cable} pos={[0, -cable / 2, 0]} color="#2A2622" seg={5} />
      <group position={[0, -cable, 0]}>
        <Cyl r={0.012} h={0.06} pos={[0, -0.03, 0]} color={tin} seg={8} />
        {/* cap */}
        <mesh position={[0, -0.08, 0]} castShadow>
          <coneGeometry args={[0.09, 0.07, 16, 1, true]} />
          <meshStandardMaterial color={tin} roughness={0.5} metalness={0.4} side={THREE.DoubleSide} />
        </mesh>
        {/* glass globe */}
        <mesh position={[0, -0.18, 0]} layers={LAYER_FX}>
          <cylinderGeometry args={[0.062, 0.07, 0.13, 18, 1, true]} />
          <meshBasicMaterial color={glass} transparent opacity={0.28 * on + 0.08} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
        {/* mantle / flame */}
        <mesh position={[0, -0.18, 0]} layers={LAYER_FX}>
          {kind === "pressure" ? <sphereGeometry args={[0.026, 14, 10]} /> : <coneGeometry args={[0.012, 0.045, 10]} />}
          <meshBasicMaterial color={glow.clone().multiplyScalar(Math.max(0.05, on))} toneMapped={false} />
        </mesh>
        {/* guard wires */}
        {[0, 1, 2, 3].map((i) => (
          <Cyl key={i} r={0.0025} h={0.14} pos={[Math.cos((i * Math.PI) / 2) * 0.075, -0.18, Math.sin((i * Math.PI) / 2) * 0.075]} color={tin} seg={4} />
        ))}
        {/* fuel tank / base */}
        {/* the tank does not cast the lamp's shadow (it would black out the table right under it) */}
        <mesh position={[0, kind === "pressure" ? -0.3 : -0.28, 0]}>
          <cylinderGeometry args={[0.06, 0.075, kind === "pressure" ? 0.1 : 0.06, 18]} />
          <meshStandardMaterial color={kind === "pressure" ? "#8C7A4E" : "#4E5A48"} roughness={0.45} metalness={0.3} />
        </mesh>
        {kind === "pressure" ? <Cyl r={0.008} h={0.05} pos={[0.07, -0.3, 0]} rot={[0, 0, Math.PI / 2]} color="#2A2622" seg={6} /> : null}
        <pointLight
          position={[0, -0.18, 0]}
          intensity={(kind === "pressure" ? 9 : 5) * on * power}
          distance={0}
          decay={2}
          color={kind === "pressure" ? "#FFEBD2" : "#FFC27A"}
          castShadow
          shadow-mapSize={[shadowMap, shadowMap]}
          shadow-bias={-0.002}
          shadow-radius={4}
          shadow-camera-near={0.12}
        />
      </group>
    </group>
  );
};
