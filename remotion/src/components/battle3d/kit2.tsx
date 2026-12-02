// More kit for the battle series (1 unit = 1 m): loaded porter bicycle, rope, dirt road ribbon, paths.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { V3 } from "./Stage";
import { rng, shade } from "./tex";

const M: React.FC<{ color: string; rough?: number }> = ({ color, rough = 0.9 }) => <meshStandardMaterial color={color} roughness={rough} metalness={0} />;

/** Bicycle converted for hauling (xe đạp thồ): wheels, frame, a pole on the handlebar, sacks on the frame. Faces +x. */
export const PorterBike: React.FC<{ pos?: V3; rotY?: number; spin?: number; seed?: number }> = ({ pos = [0, 0, 0], rotY = 0, spin = 0, seed = 1 }) => {
  const r = rng(seed);
  const sack = shade("#B7A47C", 0.85 + r() * 0.25).getStyle();
  const sack2 = shade("#8E7F5E", 0.85 + r() * 0.25).getStyle();
  const wheel = (x: number) => (
    <group position={[x, 0.34, 0]} rotation={[0, 0, -spin]}>
      <mesh castShadow>
        <torusGeometry args={[0.34, 0.025, 6, 20]} />
        <M color="#26241F" />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
          <boxGeometry args={[0.66, 0.012, 0.012]} />
          <M color="#55524A" />
        </mesh>
      ))}
    </group>
  );
  const bar = (a: V3, b: V3, rad = 0.018, col = "#3B3A33") => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return (
      <mesh position={mid} quaternion={q} castShadow>
        <cylinderGeometry args={[rad, rad, va.distanceTo(vb), 6]} />
        <M color={col} />
      </mesh>
    );
  };
  return (
    <group position={pos} rotation={[0, rotY, 0]}>
      {wheel(0.52)}
      {wheel(-0.52)}
      {bar([-0.52, 0.34, 0], [0.0, 0.8, 0])}
      {bar([0.52, 0.34, 0], [0.42, 0.9, 0])}
      {bar([0.0, 0.8, 0], [0.42, 0.9, 0])}
      {bar([-0.52, 0.34, 0], [0.1, 0.36, 0])}
      {bar([0.1, 0.36, 0], [0.0, 0.8, 0])}
      {/* bamboo pole lashed to the handlebar, for steering from the side */}
      {bar([0.42, 0.95, 0], [0.55, 1.25, 0.35], 0.02, "#9C8A5A")}
      {bar([0.3, 1.0, -0.3], [0.5, 1.0, 0.3], 0.015)}
      {/* load: sacks hung both sides + on top */}
      <mesh position={[-0.05, 0.72, 0.28]} castShadow rotation={[0.1, 0, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.3]} />
        <M color={sack} />
      </mesh>
      <mesh position={[-0.05, 0.72, -0.28]} castShadow rotation={[-0.1, 0, 0]}>
        <boxGeometry args={[0.9, 0.5, 0.3]} />
        <M color={sack2} />
      </mesh>
      <mesh position={[-0.1, 1.08, 0]} castShadow>
        <boxGeometry args={[0.8, 0.28, 0.45]} />
        <M color={sack} />
      </mesh>
    </group>
  );
};

/** Smooth path through points (x,z), with height from fn. Returns position + heading at distance s. */
export const makePath = (pts: [number, number][], h: (x: number, z: number) => number) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal");
  const len = curve.getLength();
  const at = (s: number) => {
    const u = Math.min(1, Math.max(0, s / len));
    const p = curve.getPointAt(u), t = curve.getTangentAt(u);
    return { pos: [p.x, h(p.x, p.z), p.z] as V3, heading: Math.atan2(-t.z, t.x) };
  };
  return { curve, len, at };
};

/** Dirt road ribbon draped on the ground along a path. */
export const Road: React.FC<{ path: ReturnType<typeof makePath>; width?: number; color?: string; map?: THREE.Texture }> = ({ path, width = 3, color = "#8A7352", map }) => {
  const geo = useMemo(() => {
    const n = Math.max(20, Math.round(path.len / 1.5));
    const P: number[] = [], U: number[] = [], I: number[] = [];
    for (let i = 0; i <= n; i++) {
      const s = (i / n) * path.len;
      const { pos, heading } = path.at(s);
      const nx = Math.sin(heading), nz = Math.cos(heading);
      for (const side of [-1, 1]) {
        const x = pos[0] + nx * side * width * 0.5, z = pos[2] + nz * side * width * 0.5;
        P.push(x, pos[1] + 0.06, z);
        U.push(side < 0 ? 0 : 1, s / 4);
      }
      if (i < n) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2));
    g.setIndex(I);
    g.computeVertexNormals();
    return g;
  }, [path, width]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial color={map ? "#B09A78" : color} map={map ?? null} roughness={1} polygonOffset polygonOffsetFactor={-2} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** Rope between two points with a little sag. */
export const Rope: React.FC<{ a: V3; b: V3; sag?: number; r?: number }> = ({ a, b, sag = 0.3, r = 0.025 }) => {
  const geo = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    mid.y -= sag;
    const c = new THREE.QuadraticBezierCurve3(va, mid, vb);
    return new THREE.TubeGeometry(c, 16, r, 5, false);
  }, [a, b, sag, r]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#8C7B55" roughness={1} />
    </mesh>
  );
};

/** Rope through a list of points (smooth curve), rebuilt when the points move. */
export const RopePath: React.FC<{ pts: V3[]; r?: number }> = ({ pts, r = 0.022 }) => {
  const key = pts.map((p) => p.map((v) => v.toFixed(3)).join(",")).join(";");
  const geo = useMemo(() => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal", 0.3);
    return new THREE.TubeGeometry(c, pts.length * 10, r, 5, false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color="#8C7B55" roughness={1} />
    </mesh>
  );
};

/** Loaded hauling bicycle (xe đạp thồ), facing +z, black frame, wheels that turn with distance travelled. */
export const HaulBike: React.FC<{
  dist: number;
  seed?: number;
  sack?: React.ReactNode;
  /** anchors for a walker's hands: the left-side handlebar grip, and a point on top of the near-side sack */
  gripRef?: React.Ref<THREE.Object3D>;
  sackRef?: React.Ref<THREE.Object3D>;
}> = ({ dist, seed = 1, sack, gripRef, sackRef }) => {
  const R = 0.34;
  const spin = dist / R;
  void seed;
  const black = "#1E1C1A", steel = "#3A3935";
  const tube = (a: V3, b: V3, rad = 0.016, col = black, key?: string) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const mid = va.clone().add(vb).multiplyScalar(0.5);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return (
      <mesh key={key} position={mid} quaternion={q} castShadow>
        <cylinderGeometry args={[rad, rad, va.distanceTo(vb), 8]} />
        <meshStandardMaterial color={col} roughness={0.5} metalness={0.4} />
      </mesh>
    );
  };
  const wheel = (z: number) => (
    <group position={[0, R, z]}>
      <group rotation={[spin, 0, 0]}>
        <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
          <torusGeometry args={[R, 0.022, 8, 32]} />
          <meshStandardMaterial color="#141312" roughness={0.9} />
        </mesh>
        <mesh rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[R - 0.025, 0.008, 6, 32]} />
          <meshStandardMaterial color={steel} roughness={0.4} metalness={0.6} />
        </mesh>
        {Array.from({ length: 12 }).map((_, k) => (
          <mesh key={k} rotation={[(k * Math.PI) / 6, 0, 0]}>
            <boxGeometry args={[0.004, R * 2 - 0.05, 0.004]} />
            <meshStandardMaterial color="#77736B" metalness={0.6} roughness={0.4} />
          </mesh>
        ))}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.03, 0.03, 0.1, 10]} />
          <meshStandardMaterial color={steel} metalness={0.5} roughness={0.4} />
        </mesh>
      </group>
    </group>
  );
  return (
    <group>
      {wheel(0.56)}
      {wheel(-0.56)}
      {/* diamond frame */}
      {tube([0, R, -0.56], [0, 0.42, -0.02])}
      {tube([0, 0.42, -0.02], [0, 0.86, -0.14], 0.018)}
      {tube([0, 0.86, -0.14], [0, 0.84, 0.36], 0.018)}
      {tube([0, 0.42, -0.02], [0, 0.8, 0.38], 0.02)}
      {tube([0, R, -0.56], [0, 0.86, -0.14])}
      {tube([0, R, 0.56], [0, 0.86, 0.4], 0.016)}
      {tube([0, 0.84, 0.38], [0, 1.0, 0.44], 0.016)}
      {/* handlebar with grips */}
      {tube([-0.3, 1.0, 0.46], [0.3, 1.0, 0.46], 0.012, steel)}
      {tube([-0.3, 1.0, 0.46], [-0.4, 1.0, 0.43], 0.02, "#2E2620")}
      {tube([0.3, 1.0, 0.46], [0.4, 1.0, 0.43], 0.02, "#2E2620")}
      {/* saddle and rear rack */}
      <mesh position={[0, 0.92, -0.2]} castShadow>
        <boxGeometry args={[0.14, 0.05, 0.26]} />
        <meshStandardMaterial color="#2A221C" roughness={0.8} />
      </mesh>
      {tube([0, 0.78, -0.75], [0, 0.78, -0.25], 0.012, steel)}
      {tube([-0.12, 0.78, -0.75], [0.12, 0.78, -0.75], 0.012, steel)}
      {sack}
      <object3D ref={gripRef} position={[0.37, 1.0, 0.44]} />
      <object3D ref={sackRef} position={[0.26, 0.99, 0.0]} />
    </group>
  );
};

/** Fist centre of a posed character: the HOLE of the closed fist (review 4, G3), i.e. between the knuckle (middle_01)
 *  and the curled finger's middle joint (middle_03), which in a fist lies against the palm. The old point (between
 *  middle_01 and middle_02) sat ON the first finger segment, so the rope ran along the finger edge. */
export const fistCentre = (root: THREE.Object3D | null | undefined, side: "l" | "r"): THREE.Vector3 | null => {
  if (!root) return null;
  const a = root.getObjectByName(`middle_01_${side}`), b = root.getObjectByName(`middle_03_${side}`), h = root.getObjectByName(`hand_${side}`);
  if (!a || !b || !h) return null;
  a.updateWorldMatrix(true, false);
  const pa = a.getWorldPosition(new THREE.Vector3()), pb = b.getWorldPosition(new THREE.Vector3()), ph = h.getWorldPosition(new THREE.Vector3());
  // the hole is a little back from the knuckles towards the wrist too
  return pa.multiplyScalar(0.4).add(pb.multiplyScalar(0.45)).add(ph.multiplyScalar(0.15));
};

/** Top of a posed character's shoulder (where a rope over the shoulder rests), following the bent spine. */
export const shoulderTop = (root: THREE.Object3D | null | undefined, side: "l" | "r", up = 0.085): THREE.Vector3 | null => {
  if (!root) return null;
  const u = root.getObjectByName(`upperarm_${side}`), c = root.getObjectByName(`clavicle_${side}`), s2 = root.getObjectByName("spine_02"), n = root.getObjectByName("neck_01");
  if (!u || !c || !s2 || !n) return null;
  u.updateWorldMatrix(true, false);
  const pu = u.getWorldPosition(new THREE.Vector3()), pc = c.getWorldPosition(new THREE.Vector3());
  const dir = n.getWorldPosition(new THREE.Vector3()).sub(s2.getWorldPosition(new THREE.Vector3())).normalize();
  // between the clavicle root and the arm joint, lifted along the spine onto the cloth
  return pu.multiplyScalar(0.85).add(pc.multiplyScalar(0.15)).addScaledVector(dir, up);
};

/** A rope rebuilt every frame AFTER the characters are posed (useFrame priority -1 > pose at -2), so it always runs
 *  through the actual fists instead of hoping the IK lands on it (owner: hands holding air / beside the rope). */
export const LiveRope: React.FC<{ nodes: (V3 | (() => THREE.Vector3 | null))[]; r?: number }> = ({ nodes, r = 0.022 }) => {
  const mesh = React.useRef<THREE.Mesh>(null);
  const parent = React.useRef<THREE.Group>(null);
  useFrame(() => {
    const m = mesh.current, g = parent.current;
    if (!m || !g) return;
    g.updateWorldMatrix(true, false);
    const inv = g.matrixWorld.clone().invert();
    const pts: THREE.Vector3[] = [];
    for (const n of nodes) {
      if (typeof n === "function") {
        const v = n();
        if (v) pts.push(v.applyMatrix4(inv));
      } else pts.push(new THREE.Vector3(...n));
    }
    if (pts.length < 2) return;
    const c = new THREE.CatmullRomCurve3(pts, false, "centripetal", 0.3);
    const old = m.geometry;
    m.geometry = new THREE.TubeGeometry(c, pts.length * 10, r, 6, false);
    old.dispose();
  }, -1);
  return (
    <group ref={parent}>
      <mesh ref={mesh} castShadow>
        <bufferGeometry />
        <meshStandardMaterial color="#8C7B55" roughness={1} />
      </mesh>
    </group>
  );
};
