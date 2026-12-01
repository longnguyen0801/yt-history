// Composite a pre-rendered VFX plate (Blender PNG sequence with alpha, see tools/blender/) over a 3D shot.
// The plate's ground point is pinned to the projected world impact point; its size follows the distance.
import React from "react";
import * as THREE from "three";
import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { CamKeys, camPose, V3 } from "./Stage";

export type PlateInfo = {
  dir: string;
  frames: number;
  fps: number;
  width: number;
  height: number;
  pattern: string; // e.g. frame_%04d.png
  firstFrame: number;
  groundPx: number[];
  plumeHeightPx: number;
  worldHeightMeters: number;
};

const fileAt = (p: PlateInfo, i: number) => `${p.dir}/${p.pattern.replace(/%0(\d)d/, (_, n) => String(p.firstFrame + i).padStart(Number(n), "0"))}`;

export const Plate: React.FC<{
  plate: PlateInfo;
  at: V3; // world impact point
  startFrame: number; // shot frame at which the plate's first frame plays
  cam: CamKeys;
  dur: number;
  near?: number;
  far?: number;
  scale?: number;
  opacity?: number;
}> = ({ plate, at, startFrame, cam, dur, near = 0.1, far = 4000, scale = 1, opacity = 1 }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const i = Math.floor(((frame - startFrame) / fps) * plate.fps);
  if (i < 0 || i >= plate.frames) return null;
  const pose = camPose(cam, frame, dur, fps);
  const c = new THREE.PerspectiveCamera(pose.fov, width / height, near, far);
  c.position.copy(pose.pos);
  c.lookAt(pose.look);
  c.updateMatrixWorld();
  const v = new THREE.Vector3(...at).project(c);
  if (v.z > 1) return null;
  const x = ((v.x + 1) / 2) * width, y = ((1 - v.y) / 2) * height;
  const depth = pose.pos.distanceTo(new THREE.Vector3(...at));
  const pxPerMeter = height / 2 / Math.tan((pose.fov * Math.PI) / 360) / depth;
  const k = ((plate.worldHeightMeters * pxPerMeter) / plate.plumeHeightPx) * scale;
  const w = plate.width * k, h = plate.height * k;
  return (
    <Img
      src={staticFile(fileAt(plate, i))}
      style={{ position: "absolute", left: x - plate.groundPx[0] * k, top: y - plate.groundPx[1] * k, width: w, height: h, opacity, pointerEvents: "none", filter: "saturate(0.85) sepia(0.08)" }}
    />
  );
};

// Plates rendered by tools/blender/explosion_vfx.py (values from public/battle3d/vfx/README.json)
export const PLATES: Record<"bomb" | "shell", PlateInfo> = {
  "bomb": {
    "dir": "battle3d/vfx/bomb_blast",
    "frames": 120,
    "fps": 30,
    "width": 1280,
    "height": 720,
    "pattern": "frame_%04d.png",
    "firstFrame": 1,
    "groundPx": [640, 625],
    "plumeHeightPx": 430,
    "worldHeightMeters": 27.5
  },
  "shell": {
    "dir": "battle3d/vfx/shell_burst",
    "frames": 90,
    "fps": 30,
    "width": 1280,
    "height": 720,
    "pattern": "frame_%04d.png",
    "firstFrame": 1,
    "groundPx": [640, 625],
    "plumeHeightPx": 135,
    "worldHeightMeters": 2.3
  }
};
