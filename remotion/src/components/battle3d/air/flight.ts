// Shared flight helpers for the b02 air scenes (Hà Nội, December 1972).
// Conventions for every aircraft / missile model in battle3d/air/:
//   - units are metres, origin at the aircraft's centre of gravity (roughly mid-fuselage at wing root height)
//   - nose points along +Z, up is +Y, right wing (pilot's right) along -X  (Object3D.lookAt convention)
//   - place a model with <group position={pose.pos} quaternion={pose.quat}>
import * as THREE from "three";

export type FlightPath = (t: number) => THREE.Vector3; // t in seconds

export type FlightPose = { pos: THREE.Vector3; quat: THREE.Quaternion; vel: THREE.Vector3; speed: number; bank: number };

const G = 9.81;

/** Position + orientation on a path at time t. Bank is computed from the turn (coordinated turn: tan(bank) = v^2 k / g),
 * clamped to maxBank; extraRoll (radians) is added on top (barrel rolls, evasive jinks). */
export const flightPose = (
  path: FlightPath,
  t: number,
  opts: { dt?: number; maxBank?: number; bankGain?: number; extraRoll?: number } = {},
): FlightPose => {
  const dt = opts.dt ?? 0.05;
  const p0 = path(t - dt);
  const p1 = path(t);
  const p2 = path(t + dt);
  const v = p2.clone().sub(p0).divideScalar(2 * dt);
  const a = p2.clone().sub(p1.clone().multiplyScalar(2)).add(p0).divideScalar(dt * dt);
  const speed = Math.max(v.length(), 1e-6);
  const fwd = v.clone().divideScalar(speed);
  // lateral acceleration (horizontal component perpendicular to forward)
  const worldUp = new THREE.Vector3(0, 1, 0);
  let right = new THREE.Vector3().crossVectors(worldUp, fwd); // points to pilot's LEFT with +Z nose; we take sign below
  if (right.lengthSq() < 1e-8) right = new THREE.Vector3(1, 0, 0);
  right.normalize();
  const lat = a.dot(right); // + = turning toward +right (pilot's left)
  const maxBank = opts.maxBank ?? 1.2;
  let bank = Math.atan2(lat * (opts.bankGain ?? 1), G);
  bank = Math.max(-maxBank, Math.min(maxBank, bank)) + (opts.extraRoll ?? 0);
  // base orientation: +Z -> fwd, +Y as close to world up as possible
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), fwd.clone().negate(), worldUp);
  // Matrix4.lookAt(eye, target, up) makes -Z face target; we passed -fwd so +Z faces fwd
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  // roll around the forward axis: turning toward pilot's left (+lat) means left wing down = positive roll about +Z? use -bank
  const roll = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -bank);
  q.multiply(roll);
  return { pos: p1, quat: q, vel: v, speed, bank };
};

/** Straight line at constant speed. */
export const linePath = (from: [number, number, number], dir: [number, number, number], speed: number): FlightPath => {
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(speed);
  const o = new THREE.Vector3(...from);
  return (t) => o.clone().addScaledVector(d, t);
};

/** Catmull-Rom path through keypoints, parametrised by time (keys: [t, [x,y,z]]). */
export const keyPath = (keys: [number, [number, number, number]][]): FlightPath => {
  const ts = keys.map((k) => k[0]);
  const curve = new THREE.CatmullRomCurve3(keys.map((k) => new THREE.Vector3(...k[1])), false, "centripetal");
  return (t) => {
    const n = ts.length - 1;
    if (t <= ts[0]) return curve.getPoint(0);
    if (t >= ts[n]) return curve.getPoint(1);
    let i = 0;
    while (i < n - 1 && t > ts[i + 1]) i++;
    const u = (i + (t - ts[i]) / (ts[i + 1] - ts[i])) / n;
    return curve.getPoint(u);
  };
};

/** Knots / feet helpers. */
export const KT = 0.514444; // m/s per knot
export const FT = 0.3048; // m per foot
