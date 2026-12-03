// Camera helpers for the b02 air scenes. Stage's own camera (CamKeys) glides on a straight line between two poses; air
// shots need cameras tied to moving aircraft. Two ways to use these helpers:
//  1. `toCamKeys(a, b)` → CamKeys for Stage when a straight glide is enough (e.g. sample a chase pose at the shot start/end
//     while the aircraft flies straight and level);
//  2. `<PoseCam pose={(t) => chaseCam(...)} />` placed INSIDE <Stage>: overrides the camera every frame (runs after Stage's
//     Rig, before its render pipeline), with roll. Note: Stage.camPose() (2D overlays) does not know about PoseCam; project
//     with `poseToCamera` instead.
import React from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { CamKeys, V3, portraitFov } from "../Stage";
import { FlightPath, flightPose } from "./flight";

export type CamPose = { pos: THREE.Vector3; look: THREE.Vector3; fov: number; roll?: number };

const smooth = (p: FlightPath, t: number, win: number) => {
  // average a few samples: damped camera (no jitter from path curvature)
  const o = new THREE.Vector3();
  const n = 5;
  for (let i = 0; i < n; i++) o.add(p(t - win * (i / (n - 1))));
  return o.divideScalar(n);
};

/** Chase camera. `offset` is in the aircraft's heading frame (x = to the aircraft's LEFT, y up, z forward; so [-60, 15, -120]
 *  = behind, above and to its right), levelled to the horizon (camera does not bank with the aircraft unless `bankFollow`>0).
 *  `lag` (s) damps the camera behind sharp turns. Looks at the aircraft plus `lookAhead` metres along its track. */
export const chaseCam = (
  path: FlightPath,
  t: number,
  offset: V3 = [-40, 18, -110],
  o: { fov?: number; lookAhead?: number; lag?: number; bankFollow?: number; lookOffset?: V3 } = {},
): CamPose => {
  const pose = flightPose(path, t);
  const lagT = o.lag ?? 0.6;
  const vel = smooth(path, t + 0.05, lagT).sub(smooth(path, t - 0.05, lagT));
  const head = new THREE.Vector3(vel.x, 0, vel.z);
  if (head.lengthSq() < 1e-8) head.set(0, 0, 1);
  head.normalize();
  const left = new THREE.Vector3(0, 1, 0).cross(head); // +Y × fwd = aircraft's left (x+ for nose +Z)
  const pos = pose.pos.clone().addScaledVector(left, offset[0]).addScaledVector(new THREE.Vector3(0, 1, 0), offset[1]).addScaledVector(head, offset[2]);
  const look = pose.pos.clone().addScaledVector(pose.vel.clone().normalize(), o.lookAhead ?? 30);
  if (o.lookOffset) look.add(new THREE.Vector3(...o.lookOffset));
  return { pos, look, fov: o.fov ?? 38, roll: -(pose.bank * (o.bankFollow ?? 0)) };
};

/** Orbit around a point (or a moving target path): radius, height above the target, start angle (deg, from north
 *  clockwise), angular speed (deg/s). */
export const orbitCam = (
  center: V3 | FlightPath,
  t: number,
  o: { radius?: number; height?: number; angle0?: number; speed?: number; fov?: number } = {},
): CamPose => {
  const c = typeof center === "function" ? center(t) : new THREE.Vector3(...center);
  const a = THREE.MathUtils.degToRad((o.angle0 ?? 200) + (o.speed ?? 4) * t);
  const r = o.radius ?? 300;
  const pos = new THREE.Vector3(c.x + Math.sin(a) * r, c.y + (o.height ?? 60), c.z - Math.cos(a) * r);
  return { pos, look: c.clone(), fov: o.fov ?? 40 };
};

/** Fixed camera on the ground (rooftop) tracking a path. `lead` (s) aims a little ahead; `track` 0..1 = how much the camera
 *  follows (0 = locked on the start pose). `look` overrides the target (e.g. a fixed piece of sky). */
export const fromGroundLookingAt = (
  eye: V3,
  path: FlightPath | null,
  t: number,
  o: { lead?: number; track?: number; fov?: number; t0?: number; look?: V3; drift?: V3 } = {},
): CamPose => {
  const pos = new THREE.Vector3(...eye);
  if (o.drift) pos.addScaledVector(new THREE.Vector3(...o.drift), t);
  let look: THREE.Vector3;
  if (path) {
    const now = path(t + (o.lead ?? 0));
    const k = o.track ?? 1;
    const start = path((o.t0 ?? 0) + (o.lead ?? 0));
    look = start.clone().lerp(now, k);
  } else look = new THREE.Vector3(...(o.look ?? [eye[0], eye[1] + 1000, eye[2] - 1500]));
  return { pos, look, fov: o.fov ?? 55 };
};

/** Two poses → CamKeys (straight glide, Stage interpolates). */
export const toCamKeys = (a: CamPose, b: CamPose = a, extra: Partial<CamKeys> = {}): CamKeys => ({
  from: a.pos.toArray() as V3,
  to: b.pos.toArray() as V3,
  lookFrom: a.look.toArray() as V3,
  lookTo: b.look.toArray() as V3,
  fov: a.fov,
  fovTo: b.fov,
  ease: "linear",
  sway: 0,
  ...extra,
});

/** Apply a pose to a camera (also usable off-canvas to project points for 2D overlays). */
export const poseToCamera = (p: CamPose, cam: THREE.PerspectiveCamera) => {
  cam.position.copy(p.pos);
  cam.up.set(0, 1, 0);
  cam.lookAt(p.look);
  if (p.roll) cam.rotateZ(p.roll);
  cam.fov = portraitFov(p.fov, cam.aspect);
  cam.updateProjectionMatrix();
  cam.updateMatrixWorld();
  return cam;
};

/** Per-frame camera override inside <Stage>. `pose(t)` gets seconds (frame / fps + t0). Optional hand-held shake
 *  (`shake` metres of look jitter, smooth, low frequency). */
export const PoseCam: React.FC<{ pose: (t: number) => CamPose; t0?: number; shake?: number }> = ({ pose, t0 = 0, shake = 0 }) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(() => {
    const t = frame / fps + t0;
    const p = pose(t);
    if (shake > 0) {
      const d = p.pos.distanceTo(p.look);
      const k = shake * d * 0.001;
      p.look.add(new THREE.Vector3(Math.sin(t * 1.7) * k + Math.sin(t * 4.1 + 1) * k * 0.3, Math.sin(t * 1.3 + 2) * k * 0.8, Math.sin(t * 2.3 + 3) * k * 0.5));
    }
    poseToCamera(p, camera as THREE.PerspectiveCamera);
  }, 0);
  return null;
};
