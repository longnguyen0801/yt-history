// Fighter maneuvers for b02 (built on flight.ts conventions: metres, nose +Z, up +Y, pilot's right wing along -X).
//
// flightPose() infers bank from the path's curvature, which is right for bombers in coordinated turns but cannot show
// how fighters really move: they ROLL first (up to ~180°/s) and THEN pull g. Here a maneuver is a pilot program of steps
// (roll angle per step, load factor n, longitudinal acceleration) integrated in body axes at 240 Hz: lift n·g acts along
// the body "up" axis, gravity pulls down, so turns, loops, zooms and split-S come out physically consistent. The result
// is sampled into a pose table (deterministic, pure function of time) and exposed three ways:
//   - pose(t): exact position / orientation / velocity / load factor / roll rate (use this for aircraft and cameras)
//   - path(t): a FlightPath (positions only) for things that take a path (vortices, missiles, flightPose users)
//   - extraRoll(t): roll to add on top of flightPose(path, t, { maxBank: MAN_MAXBANK }) so flightPose users match pose(t)
import * as THREE from "three";
import type { V3 } from "../Stage";
import { FlightPath, flightPose } from "./flight";

const G = 9.81;
export const MAN_MAXBANK = 1.2; // the flightPose maxBank that extraRoll is computed against

export type ManStep = {
  /** seconds */
  dur: number;
  /** body roll over the step, radians (+ = roll right, right wing down). Spread with a smooth rate profile. */
  roll?: number;
  /** load factor target (g). A number, or [start, end] to ramp. Onset is rate-limited (~9 g/s) like a real pull. */
  n?: number | [number, number];
  /** longitudinal acceleration from thrust minus drag, m/s² (gravity along the path is added automatically) */
  acc?: number;
};
export type ManPose = { pos: THREE.Vector3; quat: THREE.Quaternion; vel: THREE.Vector3; speed: number; n: number; rollRate: number };
export type Maneuver = {
  t0: number;
  t1: number;
  pose: (t: number) => ManPose;
  path: FlightPath;
  extraRoll: (t: number) => number;
  /** control-surface inputs matching the maneuver (for MiG21/F4 `controls`) */
  controls: (t: number) => { roll: number; pitch: number; yaw: number };
  /** wingtip vortex / vapor strength 0..1 from the load factor */
  load: (t: number, from?: number, to?: number) => number;
};
export type ManStart = { pos: V3; /** heading, radians: 0 = +Z, +π/2 = +X */ heading?: number; /** climb angle, radians */ climb?: number; speed: number; /** initial bank, radians (+ right wing down) */ bank?: number; t0?: number };

const smoothRate = (u: number) => 6 * u * (1 - u); // derivative of smoothstep (integrates to 1 over 0..1)

/** Integrate a maneuver program. Steps run back to back from start.t0; after the last step the aircraft flies on at 1 g. */
export const maneuver = (start: ManStart, steps: ManStep[], tail = 3): Maneuver => {
  const dt = 1 / 240;
  const t0 = start.t0 ?? 0;
  const total = steps.reduce((a, s) => a + s.dur, 0) + tail;
  const N = Math.ceil(total / dt) + 1;
  const hd = start.heading ?? 0, cl = start.climb ?? 0;
  const fwd0 = new THREE.Vector3(Math.sin(hd) * Math.cos(cl), Math.sin(cl), Math.cos(hd) * Math.cos(cl));
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), fwd0.clone().negate(), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), start.bank ?? 0));
  const p = new THREE.Vector3(...start.pos);
  let v = start.speed;
  let n = 1;
  const P: THREE.Vector3[] = [], Q: THREE.Quaternion[] = [], S: number[] = [], NN: number[] = [], RR: number[] = [];
  const Z = new THREE.Vector3(0, 0, 1), Yb = new THREE.Vector3(0, 1, 0);
  let si = 0, sT = 0; // step index, time into the step
  for (let k = 0; k < N; k++) {
    const st: ManStep | undefined = steps[si];
    const u = st ? Math.min(1, sT / st.dur) : 1;
    const nT = st ? (Array.isArray(st.n) ? st.n[0] + (st.n[1] - st.n[0]) * u : st.n ?? 1) : 1;
    const rr = st && st.roll ? (st.roll / st.dur) * smoothRate(u) : 0;
    P.push(p.clone());
    Q.push(q.clone());
    S.push(v);
    NN.push(n);
    RR.push(rr);
    // load factor onset limit (~9 g/s)
    n += Math.max(-9 * dt, Math.min(9 * dt, nT - n));
    // roll about the body nose axis
    if (rr) q.multiply(new THREE.Quaternion().setFromAxisAngle(Z, rr * dt));
    // turn the velocity (= body nose, no sideslip / AoA drawn) by lift + gravity perpendicular to it
    const f = Z.clone().applyQuaternion(q);
    const up = Yb.clone().applyQuaternion(q);
    const a = up.multiplyScalar(n * G).add(new THREE.Vector3(0, -G, 0));
    const along = a.dot(f);
    const perp = a.clone().addScaledVector(f, -along);
    const w = perp.length() / Math.max(v, 30);
    if (w > 1e-6) {
      const axis = new THREE.Vector3().crossVectors(f, perp).normalize();
      q.premultiply(new THREE.Quaternion().setFromAxisAngle(axis, w * dt));
    }
    v = Math.max(80, v + ((st?.acc ?? 0) + along) * dt);
    p.addScaledVector(Z.clone().applyQuaternion(q), v * dt);
    q.normalize();
    sT += dt;
    if (st && sT >= st.dur) {
      sT -= st.dur;
      si++;
    }
  }
  const idx = (t: number) => {
    const f = Math.max(0, Math.min(N - 1.001, (t - t0) / dt));
    const i = Math.floor(f);
    return { i, u: f - i };
  };
  const pose = (t: number): ManPose => {
    const { i, u } = idx(t);
    const pos = P[i].clone().lerp(P[i + 1], u);
    // extrapolate straight before t0 so cameras can look back in time
    if (t < t0) pos.addScaledVector(Z.clone().applyQuaternion(Q[0]), (t - t0) * S[0]);
    const quat = Q[i].clone().slerp(Q[i + 1], u);
    const speed = S[i] + (S[i + 1] - S[i]) * u;
    const vel = Z.clone().applyQuaternion(quat).multiplyScalar(speed);
    return { pos, quat, vel, speed, n: NN[i] + (NN[i + 1] - NN[i]) * u, rollRate: RR[i] + (RR[i + 1] - RR[i]) * u };
  };
  const path: FlightPath = (t) => pose(t).pos;
  // roll to add to flightPose so that a flightPose user sees the same attitude
  const extraRoll = (t: number) => {
    const fp = flightPose(path, t, { maxBank: MAN_MAXBANK });
    const qs = pose(t).quat;
    const upS = Yb.clone().applyQuaternion(qs), upF = Yb.clone().applyQuaternion(fp.quat), fw = Z.clone().applyQuaternion(fp.quat);
    // signed angle from flightPose's up to ours about the nose; flightPose applies roll as -extra about +Z
    const ang = Math.atan2(new THREE.Vector3().crossVectors(upF, upS).dot(fw), upF.dot(upS));
    return -ang;
  };
  const controls = (t: number) => {
    const ps = pose(t);
    return { roll: Math.max(-1, Math.min(1, ps.rollRate / 3)), pitch: Math.max(-0.3, Math.min(1, (ps.n - 1) / 6)), yaw: 0 };
  };
  const load = (t: number, from = 2.5, to = 6) => Math.max(0, Math.min(1, (pose(t).n - from) / (to - from)));
  return { t0, t1: t0 + total, pose, path, extraRoll, controls, load };
};

// ---------------------------------------------------------------------------------------------------------------------
// Maneuver building blocks (dir: +1 = to the pilot's right, -1 = left). Chain them: [...level(1), ...breakTurn(-1)].
export const level = (dur: number, acc = 0): ManStep[] => [{ dur, n: 1, acc }];
/** Break turn: snap roll to ~81° bank (0.45 s), pull ~6.5 g for `dur` s (~90° of heading in 3 s at 250 m/s), roll out. */
export const breakTurn = (dir: 1 | -1, g = 6.5, dur = 3, rollOut = true): ManStep[] => [
  { dur: 0.45, roll: dir * 1.42, n: 1.3 },
  { dur, n: g, acc: -12 },
  ...(rollOut ? [{ dur: 0.45, roll: -dir * 1.42, n: 1 }] : []),
];
/** Barrel roll: ease the nose up, then a full roll while keeping ~3 g on. */
export const barrelRoll = (dir: 1 | -1, dur = 2.6): ManStep[] => [
  { dur: 0.5, n: 2.5 },
  { dur, roll: dir * Math.PI * 2, n: 3 },
  { dur: 0.4, n: 1 },
];
/** Split-S: half roll to inverted, pull through the bottom of a half loop (dive), level out heading the other way. */
export const splitS = (dir: 1 | -1 = 1, g = 5.5, pullDur = 3.2): ManStep[] => [
  { dur: 0.8, roll: dir * Math.PI, n: 0.8 },
  { dur: pullDur, n: g, acc: 10 },
  { dur: 0.5, n: 1 },
];
/** High yo-yo: from a turn, pull up out of the plane of the turn, roll over the top, come back down behind. */
export const highYoYo = (dir: 1 | -1): ManStep[] => [
  { dur: 0.4, roll: dir * 0.8, n: 2 },
  { dur: 1.6, n: 4.5, acc: -15 },
  { dur: 0.6, roll: dir * 1.4, n: 2 },
  { dur: 1.5, n: 4, acc: 10 },
  { dur: 0.5, roll: -dir * 2.2, n: 1.5 },
];
/** Flat scissors: repeated hard reversals (roll ~160° through wings level, pull 5 g). */
export const scissors = (dir: 1 | -1, reversals = 3, pull = 1.4): ManStep[] => {
  const out: ManStep[] = [{ dur: 0.4, roll: dir * 1.35, n: 2 }, { dur: pull, n: 5, acc: -20 }];
  for (let k = 0; k < reversals; k++) {
    const d = (k % 2 === 0 ? -dir : dir) as 1 | -1;
    out.push({ dur: 0.75, roll: d * 2.7, n: 1.5 }, { dur: pull, n: 5, acc: -20 });
  }
  out.push({ dur: 0.45, roll: (reversals % 2 === 0 ? -dir : dir) * 1.35, n: 1 });
  return out;
};
/** Jinks / evasive S-turns: short hard pulls with snap reversals, unpredictable spacing. */
export const jink = (dir: 1 | -1, count = 4, g = 5, seed = 1): ManStep[] => {
  const out: ManStep[] = [{ dur: 0.35, roll: dir * 1.25, n: 1.5 }];
  let d = dir;
  for (let k = 0; k < count; k++) {
    const len = 0.7 + (((Math.imul(seed + k * 7919, 2654435761) >>> 0) % 1000) / 1000) * 0.6;
    out.push({ dur: len, n: g });
    d = (d * -1) as 1 | -1;
    out.push({ dur: 0.6, roll: d * 2.5, n: 1.2 });
  }
  out.push({ dur: 0.35, roll: -d * 1.25, n: 1 });
  return out;
};
/** Climbing afterburner zoom: pull to a steep climb and hold it, accelerating in reheat. */
export const zoom = (climbG = 4, hold = 3): ManStep[] => [
  { dur: 1.4, n: climbG, acc: 25 },
  { dur: hold, n: 0.5, acc: 15 },
];
