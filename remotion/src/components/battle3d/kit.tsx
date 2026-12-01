// Low-poly kit for battle sets (1 unit = 1 m). Chunky shapes, flat shading, muted channel colours.
// People are GENERIC soldiers only: no faces, no names, no insignia. Never model a real person.
import React, { useMemo } from "react";
import * as THREE from "three";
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
export const Flash: React.FC<{ pos: V3; dir?: V3; k: number }> = ({ pos, k }) => {
  if (k <= 0.01) return null;
  return (
    <group position={pos}>
      <mesh layers={LAYER_FX} scale={0.5 + k * 1.3}>
        <icosahedronGeometry args={[1, 0]} />
        <meshBasicMaterial color={new THREE.Color("#FFE9B8").multiplyScalar(8)} transparent opacity={k} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh layers={LAYER_FX} scale={1.2 + k * 2.5}>
        <icosahedronGeometry args={[1, 1]} />
        <meshBasicMaterial color={new THREE.Color("#F2B562").multiplyScalar(4)} transparent opacity={k * 0.35} depthWrite={false} toneMapped={false} />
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
