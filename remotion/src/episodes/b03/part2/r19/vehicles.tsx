// Route 19 column vehicles, procedural and GENERIC (U-R19-2: "trucks", "open jeep", towed 105 mm; no model is sourced, so no
// GMC/Dodge grille, no markings, numbers, insignia or flags; one neutral desaturated paint). Frame: +z forward, +y up, x left.
// Wheels turn with distance (angle = s / r); the body sits on its front and rear contact points on the graded road, so it
// yaws and pitches with the road (averaged over the wheelbase, not every bump). Drivers: generic seated figures in neutral dress
// (French Union dress unsourced, U-R19-14: kept in the cab shade), hands IK'd onto anchors ON the steering wheel rim (R1).
import React, { useCallback, useMemo, useRef } from "react";
import * as THREE from "three";
import { Trooper, ikArm, orientHand, curlFingers, DressOpts } from "../../../../components/battle3d/troops";
import { V3 } from "../../../../components/battle3d/Stage";
import { Road } from "./geo";

export const PAINT = "#5A5C4B", PAINT_D = "#4A4C3E", CANVAS = "#6C6A52", TYRE = "#1F1E1C", STEEL = "#3A3B35";
const mats = new Map<string, THREE.MeshStandardMaterial>();
const M = (c: string, rough = 0.85) => {
  const k = c + rough;
  let m = mats.get(k);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0.05 });
    mats.set(k, m);
  }
  return m;
};
const B: React.FC<{ s: V3; p: V3; c: string; r?: V3; rough?: number }> = ({ s, p, c, r = [0, 0, 0], rough }) => (
  <mesh position={p} rotation={r} material={M(c, rough)} castShadow receiveShadow>
    <boxGeometry args={s} />
  </mesh>
);
const tyreGeo = new Map<string, THREE.BufferGeometry>();
/** tyre with a tread pattern (lugs) so the rotation reads; axis along x */
const tyre = (r: number, w: number) => {
  const k = r + ":" + w;
  const hit = tyreGeo.get(k);
  if (hit) return hit;
  const pts: THREE.Vector2[] = [];
  const N = 6;
  for (let i = 0; i <= N; i++) {
    const a = -Math.PI / 2 + (i / N) * Math.PI;
    pts.push(new THREE.Vector2(r * 0.62 + Math.cos(a) * r * 0.38 * 1.0, (Math.sin(a) * w) / 2));
  }
  const g = new THREE.LatheGeometry(pts, 28);
  // lugs: push out every other quad column a little
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const a = Math.atan2(z, x);
    const rad = Math.hypot(x, z);
    if (rad > r * 0.93 && Math.abs(y) < w * 0.42) {
      const lug = Math.sin(a * 14 + (y > 0 ? 0.6 : -0.6)) > 0 ? 0.018 : 0;
      p.setX(i, (x / rad) * (rad + lug));
      p.setZ(i, (z / rad) * (rad + lug));
    }
  }
  g.rotateZ(Math.PI / 2);
  g.computeVertexNormals();
  tyreGeo.set(k, g);
  return g;
};
const Wheel: React.FC<{ p: V3; r: number; w: number; spin: number; side: 1 | -1 }> = ({ p, r, w, spin, side }) => (
  <group position={p} rotation={[spin, 0, 0]}>
    <mesh geometry={tyre(r, w)} material={M(TYRE, 0.95)} castShadow receiveShadow />
    {/* hub + 5 nuts on the outer face, so the turning reads */}
    <mesh position={[(side * w) / 2.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={M(PAINT_D)} castShadow>
      <cylinderGeometry args={[r * 0.55, r * 0.6, 0.06, 18]} />
    </mesh>
    <mesh position={[(side * w) / 2 + side * 0.02, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={M(STEEL, 0.6)}>
      <cylinderGeometry args={[r * 0.16, r * 0.2, 0.08, 10]} />
    </mesh>
    {[0, 1, 2, 3, 4].map((k) => (
      <mesh key={k} position={[(side * w) / 2 + side * 0.015, Math.cos((k / 5) * 6.283) * r * 0.32, Math.sin((k / 5) * 6.283) * r * 0.32]} rotation={[0, 0, Math.PI / 2]} material={M(STEEL, 0.6)}>
        <cylinderGeometry args={[0.022, 0.022, 0.05, 6]} />
      </mesh>
    ))}
  </group>
);

/** steering wheel: rim + 3 spokes + column. Grip anchors at 10 and 2 o'clock ON the rim centre line (R1). */
const Steering: React.FC<{ p: V3; tilt: number; r?: number; gripL: React.RefObject<THREE.Group | null>; gripR: React.RefObject<THREE.Group | null> }> = ({ p, tilt, r = 0.2, gripL, gripR }) => {
  const b = (32 * Math.PI) / 180;
  return (
    <group position={p} rotation={[tilt, 0, 0]}>
      {/* wheel lies in the local xy plane, facing the driver (-z) */}
      <mesh material={M("#1C1B19", 0.7)} castShadow>
        <torusGeometry args={[r, 0.016, 8, 32]} />
      </mesh>
      {[90, 210, 330].map((d) => (
        <mesh key={d} position={[(Math.cos((d * Math.PI) / 180) * r) / 2, (Math.sin((d * Math.PI) / 180) * r) / 2, 0]} rotation={[0, 0, (d * Math.PI) / 180]} material={M("#1C1B19", 0.7)}>
          <boxGeometry args={[r, 0.018, 0.012]} />
        </mesh>
      ))}
      <mesh position={[0, 0, 0.35]} rotation={[Math.PI / 2, 0, 0]} material={M(STEEL)}>
        <cylinderGeometry args={[0.025, 0.03, 0.7, 8]} />
      </mesh>
      {/* left hand at 10 o'clock = +x side (driver faces +z, his left is +x), right at 2 o'clock */}
      <group ref={gripL} position={[Math.cos(b) * r, Math.sin(b) * r, 0]} />
      <group ref={gripR} position={[-Math.cos(b) * r, Math.sin(b) * r, 0]} />
    </group>
  );
};

const DRIVER_DRESS: DressOpts = { kit: "civilian", jacket: "#4B4D40", trousers: "#46483B", collar: true };
/** a seated driver whose hands are pinned to the rim anchors; the head looks ahead down the road */
const Driver: React.FC<{ seat: V3; t: number; seed: number; gripL: React.RefObject<THREE.Group | null>; gripR: React.RefObject<THREE.Group | null> }> = ({ seat, t, seed, gripL, gripR }) => {
  const customPose = useCallback(
    (o: THREE.Object3D) => {
      const gl = gripL.current, gr = gripR.current;
      if (!gl || !gr) return;
      o.updateWorldMatrix(true, true);
      const toLocal = (g: THREE.Object3D) => o.worldToLocal(g.getWorldPosition(new THREE.Vector3()));
      const L = toLocal(gl), R = toLocal(gr);
      // wheel normal (towards the driver) in character space
      const wq = gl.parent!.getWorldQuaternion(new THREE.Quaternion());
      const oq = o.getWorldQuaternion(new THREE.Quaternion()).invert();
      const nrm = new THREE.Vector3(0, 0, -1).applyQuaternion(wq).applyQuaternion(oq).normalize();
      const centre = L.clone().add(R).multiplyScalar(0.5);
      for (const [side, g] of [["l", L], ["r", R]] as const) {
        // fingers wrap the rim from the outside: the hand's knuckles sit just outside the rim, the wrist ~7 cm back towards the
        // driver and a little below; fingers point across the rim towards the hub
        const outward = g.clone().sub(centre).normalize();
        const wrist = g.clone().addScaledVector(nrm, 0.06).addScaledVector(outward, 0.035).add(new THREE.Vector3(0, -0.03, 0));
        const pole = new THREE.Vector3(side === "l" ? 0.55 : -0.55, -0.5, -0.1);
        ikArm(o, side, wrist.toArray() as V3, pole.toArray() as V3, 0);
        const fingers = g.clone().sub(wrist).addScaledVector(outward, -0.04).normalize();
        orientHand(o, side, fingers, nrm.clone().negate().addScaledVector(outward, -0.4).normalize());
        curlFingers(o, side, 0.85);
      }
      o.updateWorldMatrix(true, true);
    },
    [gripL, gripR],
  );
  return <Trooper side="pavn" pos={seat} rotY={0} clip="Driving_Loop" t={t * 0.6 + seed} seed={seed} hat={false} kit={false} dressOpts={DRIVER_DRESS} customPose={customPose} />;
};

// ---------------------------------------------------------------------------------------------------------------
export const TRUCK = { a: 2.55, b: 1.65, r: 0.5, len: 7.0, pintle: -3.5 };
/** Generic military cargo truck, canvas-covered bed. `dist` = metres travelled (wheel spin). */
export const Truck: React.FC<{ dist: number; t: number; seed: number; driver?: boolean; burnt?: number }> = ({ dist, t, seed, driver = true, burnt = 0 }) => {
  const gl = useRef<THREE.Group>(null), gr = useRef<THREE.Group>(null);
  const spin = dist / TRUCK.r;
  const paint = burnt > 0 ? "#3A3832" : PAINT;
  return (
    <group>
      {/* chassis rails */}
      <B s={[0.12, 0.2, 6.6]} p={[0.48, 0.72, -0.2]} c={STEEL} />
      <B s={[0.12, 0.2, 6.6]} p={[-0.48, 0.72, -0.2]} c={STEEL} />
      {/* wheels: front single, rear tandem */}
      {[TRUCK.a, -1.05, -2.25].map((z) =>
        ([1, -1] as const).map((sd) => <Wheel key={z + ":" + sd} p={[sd * 0.86, TRUCK.r, z]} r={TRUCK.r} w={0.3} spin={spin} side={sd} />),
      )}
      {/* front fenders (flat-topped wings) and running boards */}
      {([1, -1] as const).map((sd) => (
        <group key={sd}>
          <B s={[0.42, 0.06, 1.25]} p={[sd * 0.88, 1.1, 2.55]} c={paint} />
          <B s={[0.42, 0.32, 0.06]} p={[sd * 0.88, 0.94, 3.15]} c={paint} r={[0.5, 0, 0]} />
          <B s={[0.3, 0.05, 1.1]} p={[sd * 0.95, 0.78, 1.35]} c={PAINT_D} />
        </group>
      ))}
      {/* hood + plain slatted radiator front (generic: no maker's grille), two headlamps on the wings */}
      <B s={[1.1, 0.55, 1.6]} p={[0, 1.33, 2.55]} c={paint} />
      <B s={[1.06, 0.06, 1.55]} p={[0, 1.62, 2.55]} c={paint} r={[0.02, 0, 0]} />
      <B s={[1.0, 0.75, 0.08]} p={[0, 1.18, 3.38]} c={PAINT_D} />
      {[0, 1, 2, 3, 4, 5].map((k) => (
        <B key={k} s={[0.92, 0.035, 0.05]} p={[0, 0.9 + k * 0.1, 3.43]} c={STEEL} />
      ))}
      <B s={[1.9, 0.12, 0.14]} p={[0, 0.72, 3.5]} c={STEEL} />
      {([1, -1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 0.72, 1.3, 3.08]} rotation={[Math.PI / 2, 0, 0]} material={M("#2A2B26", 0.55)}>
          <cylinderGeometry args={[0.11, 0.12, 0.14, 12]} />
        </mesh>
      ))}
      {/* cab: floor, half doors, back wall, windscreen frame + panes, canvas top (open sides above the doors) */}
      <B s={[2.0, 0.08, 1.45]} p={[0, 0.98, 1.05]} c={PAINT_D} />
      {([1, -1] as const).map((sd) => (
        <B key={sd} s={[0.06, 0.62, 1.2]} p={[sd * 1.0, 1.32, 1.05]} c={paint} />
      ))}
      <B s={[2.0, 1.35, 0.07]} p={[0, 1.65, 0.36]} c={paint} />
      <B s={[2.0, 0.08, 0.06]} p={[0, 1.66, 1.75]} c={paint} />
      <B s={[2.02, 0.06, 0.08]} p={[0, 2.48, 1.72]} c={paint} />
      {([1, 0, -1] as const).map((sd) => (
        <B key={sd} s={[0.06, 0.82, 0.06]} p={[sd * 0.98, 2.07, 1.73]} c={paint} />
      ))}
      {([1, -1] as const).map((sd) => (
        <mesh key={sd} position={[sd * 0.49, 2.07, 1.73]}>
          <boxGeometry args={[0.9, 0.76, 0.012]} />
          <meshStandardMaterial color="#6E7A80" roughness={0.12} metalness={0.2} transparent opacity={0.28} />
        </mesh>
      ))}
      <B s={[2.06, 0.06, 1.5]} p={[0, 2.52, 1.02]} c={CANVAS} rough={0.95} />
      {/* bench seat + driver (left-hand drive) */}
      <B s={[1.7, 0.14, 0.5]} p={[0, 1.38, 0.68]} c="#34352E" />
      <B s={[1.7, 0.55, 0.12]} p={[0, 1.7, 0.45]} c="#34352E" />
      <Steering p={[0.48, 1.84, 1.04]} tilt={0.95} gripL={gl} gripR={gr} />
      {driver ? <Driver seat={[0.48, 0.92, 0.86]} t={t} seed={seed} gripL={gl} gripR={gr} /> : null}
      {/* cargo bed: floor, slatted sides, tailboard */}
      <B s={[2.2, 0.1, 4.0]} p={[0, 1.18, -1.8]} c={PAINT_D} />
      {([1, -1] as const).map((sd) => (
        <group key={sd}>
          <B s={[0.06, 0.55, 4.0]} p={[sd * 1.1, 1.5, -1.8]} c={paint} />
          {[0, 1, 2, 3, 4, 5].map((k) => (
            <B key={k} s={[0.07, 0.5, 0.07]} p={[sd * 1.13, 1.5, -3.7 + k * 0.76]} c={PAINT_D} />
          ))}
        </group>
      ))}
      <B s={[2.2, 0.55, 0.06]} p={[0, 1.5, -3.8]} c={paint} />
      {/* canvas cover over bows: rounded top, sides down to the bed rails, rear flap closed (troops unseen, U-R19-14) */}
      <Canvas3 />
      {/* generic details: fuel tank and tool box under the bed, side mirrors on arms, spare wheel behind the cab, tow hooks,
          rear lamps (no maker-specific shapes, no markings) */}
      <mesh position={[-0.82, 0.86, 0.1]} rotation={[Math.PI / 2, 0, 0]} material={M(PAINT_D)} castShadow>
        <cylinderGeometry args={[0.22, 0.22, 0.95, 14]} />
      </mesh>
      <B s={[0.36, 0.38, 0.8]} p={[0.86, 0.86, -0.15]} c={PAINT_D} />
      {([1, -1] as const).map((sd) => (
        <group key={"m" + sd}>
          <B s={[0.32, 0.025, 0.025]} p={[sd * 1.15, 2.08, 1.74]} c={STEEL} />
          <B s={[0.04, 0.2, 0.14]} p={[sd * 1.32, 2.1, 1.74]} c="#2A2B26" />
          <B s={[0.08, 0.08, 0.2]} p={[sd * 0.7, 0.62, 3.56]} c={STEEL} />
          <B s={[0.12, 0.08, 0.04]} p={[sd * 0.95, 0.98, -3.84]} c="#3A3632" rough={0.6} />
        </group>
      ))}
      {/* pintle at the rear for a towed gun */}
      <B s={[0.12, 0.12, 0.3]} p={[0, 0.72, -3.55]} c={STEEL} />
    </group>
  );
};
const canvasGeo = (() => {
  let g: THREE.BufferGeometry | null = null;
  return () => {
    if (g) return g;
    // a lofted hood: cross-section = vertical sides + rounded top; slight sag between the bows
    const W = 1.12, H0 = 1.76, H1 = 2.72, L = 3.9, N = 24, S = 40;
    const sec: THREE.Vector2[] = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N;
      // from the left rail up the side, over the top, down the right side
      const a = Math.PI * u;
      const x = Math.cos(a) * W, y = H0 + (H1 - H0) * Math.pow(Math.sin(a), 0.35);
      sec.push(new THREE.Vector2(x, y));
    }
    const pos: number[] = [], idx: number[] = [];
    for (let j = 0; j <= S; j++) {
      const v = j / S, z = -L / 2 + v * L;
      const bow = Math.abs(Math.sin(v * Math.PI * 4)); // 4 bays
      for (let i = 0; i <= N; i++) {
        const top = Math.sin((Math.PI * i) / N);
        const sag = (1 - bow) * 0.05 * top;
        pos.push(sec[i].x * (1 - sag * 0.3), sec[i].y - sag, z);
      }
    }
    for (let j = 0; j < S; j++)
      for (let i = 0; i < N; i++) {
        const a = j * (N + 1) + i, b2 = a + N + 1;
        idx.push(a, b2, a + 1, a + 1, b2, b2 + 1);
      }
    // end caps (front closed against the cab, rear flap closed)
    for (const zEnd of [-L / 2, L / 2]) {
      const base = pos.length / 3;
      pos.push(0, H0, zEnd);
      for (let i = 0; i <= N; i++) pos.push(sec[i].x, sec[i].y, zEnd);
      for (let i = 0; i < N; i++) idx.push(base, base + 1 + i, base + 2 + i);
    }
    g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
})();
const canvasMat = (() => {
  let m: THREE.MeshStandardMaterial | null = null;
  return () => {
    if (m) return m;
    m = new THREE.MeshStandardMaterial({ color: CANVAS, roughness: 0.97, side: THREE.DoubleSide });
    return m;
  };
})();
const Canvas3: React.FC = () => <mesh geometry={canvasGeo()} material={canvasMat()} position={[0, 0, -1.8]} castShadow receiveShadow />;

// ---------------------------------------------------------------------------------------------------------------
export const JEEP = { a: 1.05, b: 1.05, r: 0.36, len: 3.4 };
/** Generic small open 4x4 (Luedeke: the group commander rode in an "open jeep"; the man is NOT depicted, generic driver only) */
export const Jeep: React.FC<{ dist: number; t: number; seed: number }> = ({ dist, t, seed }) => {
  const gl = useRef<THREE.Group>(null), gr = useRef<THREE.Group>(null);
  const spin = dist / JEEP.r;
  return (
    <group>
      {[JEEP.a, -JEEP.b].map((z) => ([1, -1] as const).map((sd) => <Wheel key={z + ":" + sd} p={[sd * 0.62, JEEP.r, z]} r={JEEP.r} w={0.2} spin={spin} side={sd} />))}
      {/* tub with cut-down sides, flat hood, flat fenders, folding windscreen upright */}
      <B s={[1.3, 0.5, 2.1]} p={[0, 0.78, -0.35]} c={PAINT} />
      <B s={[1.2, 0.04, 1.9]} p={[0, 0.56, -0.35]} c={PAINT_D} />
      <B s={[1.1, 0.36, 1.05]} p={[0, 0.86, 1.15]} c={PAINT} />
      {([1, -1] as const).map((sd) => (
        <B key={sd} s={[0.24, 0.05, 2.9]} p={[sd * 0.72, 0.7, 0.2]} c={PAINT} />
      ))}
      <B s={[1.2, 0.04, 0.05]} p={[0, 1.1, 0.64]} c={PAINT_D} />
      <B s={[1.22, 0.04, 0.05]} p={[0, 1.5, 0.66]} c={PAINT_D} />
      {([1, -1] as const).map((sd) => (
        <B key={sd} s={[0.04, 0.42, 0.04]} p={[sd * 0.6, 1.3, 0.65]} c={PAINT_D} />
      ))}
      <mesh position={[0, 1.3, 0.65]}>
        <boxGeometry args={[1.16, 0.38, 0.01]} />
        <meshStandardMaterial color="#6E7A80" roughness={0.12} transparent opacity={0.25} />
      </mesh>
      <B s={[0.08, 0.5, 0.5]} p={[0, 0.85, -1.45]} c={PAINT_D} />
      <mesh position={[0, 0.95, -1.62]} rotation={[0, 0, Math.PI / 2]} geometry={tyre(0.34, 0.18)} material={M(TYRE, 0.95)} castShadow />
      {/* seats */}
      {([1, -1] as const).map((sd) => (
        <group key={sd}>
          <B s={[0.45, 0.1, 0.45]} p={[sd * 0.32, 0.72, -0.05]} c="#34352E" />
          <B s={[0.45, 0.45, 0.08]} p={[sd * 0.32, 0.98, -0.3]} c="#34352E" />
        </group>
      ))}
      <Steering p={[0.32, 1.16, 0.31]} tilt={0.85} r={0.18} gripL={gl} gripR={gr} />
      <Driver seat={[0.32, 0.24, 0.13]} t={t} seed={seed} gripL={gl} gripR={gr} />
    </group>
  );
};

// ---------------------------------------------------------------------------------------------------------------
export const GUN = { r: 0.5, trail: 3.3 };
/** Generic 105 mm field howitzer in travel order: two road wheels, closed trail to the lunette on the truck's pintle, tube
 *  pointing back (U-R19-2: towed 105 mm, Fall p. 193, 199; model unsourced, so generic). Origin = axle on the ground. */
export const TowedGun: React.FC<{ dist: number }> = ({ dist }) => {
  const spin = dist / GUN.r;
  const g = "#4E5242";
  return (
    <group>
      {([1, -1] as const).map((sd) => (
        <Wheel key={sd} p={[sd * 0.95, GUN.r, 0]} r={GUN.r} w={0.26} spin={spin} side={sd} />
      ))}
      <B s={[1.7, 0.18, 0.22]} p={[0, GUN.r, 0]} c={g} />
      {/* closed trail running forward to the lunette */}
      <mesh position={[0, 0.62, GUN.trail / 2 - 0.1]} rotation={[-0.06, 0, 0]} material={M(g)} castShadow>
        <boxGeometry args={[0.34, 0.2, GUN.trail]} />
      </mesh>
      <mesh position={[0, 0.72, GUN.trail - 0.05]} rotation={[Math.PI / 2, 0, 0]} material={M(STEEL)}>
        <torusGeometry args={[0.07, 0.025, 6, 12]} />
      </mesh>
      {/* cradle, recuperator and tube, pointing back over the axle */}
      <B s={[0.36, 0.3, 1.5]} p={[0, 1.0, 0.1]} c={g} />
      <mesh position={[0, 1.07, -1.25]} rotation={[Math.PI / 2, 0, 0]} material={M("#3C4034", 0.6)} castShadow>
        <cylinderGeometry args={[0.07, 0.085, 2.5, 12]} />
      </mesh>
      <mesh position={[0, 0.88, -0.3]} rotation={[Math.PI / 2, 0, 0]} material={M("#3C4034", 0.6)} castShadow>
        <cylinderGeometry args={[0.09, 0.09, 1.3, 10]} />
      </mesh>
      {/* shield plates either side of the cradle */}
      {([1, -1] as const).map((sd) => (
        <B key={sd} s={[0.75, 0.85, 0.05]} p={[sd * 0.55, 1.05, 0.35]} c={g} r={[0, sd * 0.12, 0]} />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------------------------
/** world transform of a vehicle whose front contact is `a` ahead and rear contact `b` behind its origin at arc length s */
export const placeOnRoad = (road: Road, s: number, a: number, b: number) => {
  const F = road.at(s + a), Rr = road.at(s - b);
  const dx = F[0] - Rr[0], dz = F[2] - Rr[2], dy = F[1] - Rr[1];
  const L = Math.hypot(dx, dz);
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, L);
  const k = b / (a + b);
  const pos: V3 = [Rr[0] + dx * k, Rr[1] + dy * k, Rr[2] + dz * k];
  return { pos, yaw, pitch };
};
/** a vehicle group placed on the road (yaw then pitch about its own x axis) */
export const OnRoad: React.FC<{ road: Road; s: number; a: number; b: number; children: React.ReactNode }> = ({ road, s, a, b, children }) => {
  const P = useMemo(() => placeOnRoad(road, s, a, b), [road, s, a, b]);
  return (
    <group position={P.pos} rotation={[0, P.yaw, 0]}>
      <group rotation={[P.pitch, 0, 0]}>{children}</group>
    </group>
  );
};
