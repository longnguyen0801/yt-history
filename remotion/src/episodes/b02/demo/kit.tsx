// Shared pieces for the b02 air demo (AirDemo): looks, moonlight on aircraft, frame helpers, small props the asset
// builders do not provide (crew silhouettes, distant parachutes). Assets in components/battle3d/air/ are imported read-only.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import { CamKeys, LAYER_FX, Look, V3 } from "../../../components/battle3d/Stage";
import { FlightPath, flightPose, FT, KT } from "../../../components/battle3d/air/flight";
import { AIR_LOOK, MOON_1972, moonDir } from "../../../components/battle3d/air/sky";

export const FPS = 30;
export const ALT = 35000 * FT; // ~10.7 km (visual-spec §1.5)
export const SPEED = 440 * KT; // ~226 m/s
export const MOON = MOON_1972;
export const MOON_DIR = moonDir(MOON);
export const DUMMY: CamKeys = { from: [0, ALT, 0], to: [0, ALT, 0], lookFrom: [0, ALT, 100], sway: 0 };

/** Seconds since the start of the shot (Sequence-local). */
export const useT = (t0 = 0) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps + t0;
};

/** Air look (sky.tsx preset) with the demo's grade. */
export const airLook = (o: Partial<Look> & { exposure?: number; bloom?: number; near?: number; far?: number } = {}): Look => ({
  ...AIR_LOOK({ moon: MOON, near: o.near ?? 2, far: o.far ?? 120000, exposure: o.exposure ?? 1.25, bloom: o.bloom ?? 0.35 }),
  hemi: { sky: "#22304A", ground: "#07090D", intensity: 0.4 },
  ...o,
});

/** Point `off` (x left, y up, z forward) in the aircraft's levelled heading frame at time s. */
export const rel = (path: FlightPath, s: number, off: V3, poseOpts?: { maxBank?: number; bankGain?: number; extraRoll?: number }) => {
  const p = flightPose(path, s, poseOpts);
  const fwd = p.vel.clone().setY(0).normalize();
  const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fwd).normalize();
  return p.pos.clone().addScaledVector(left, off[0]).add(new THREE.Vector3(0, off[1], 0)).addScaledVector(fwd, off[2]);
};
/** Point in the aircraft's own frame (bank and pitch included). */
export const relQ = (path: FlightPath, s: number, off: V3, poseOpts?: { maxBank?: number; bankGain?: number; extraRoll?: number }) => {
  const p = flightPose(path, s, poseOpts);
  return new THREE.Vector3(...off).applyQuaternion(p.quat).add(p.pos);
};

/** Moon key light (from the moon's real direction) with a shadow box following `at`, plus a cool rim from behind. */
export const MoonLights: React.FC<{ at: THREE.Vector3; keyI?: number; rim?: number; rimDir?: V3; shadow?: number; box?: number }> = ({
  at, keyI = 1.6, rim = 0.9, rimDir = [-0.5, 0.3, 0.8], shadow = 2048, box = 40,
}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.copy(at);
  tgt.updateMatrixWorld();
  const d = MOON_DIR.clone().multiplyScalar(150).add(at);
  const r = new THREE.Vector3(...rimDir).normalize().multiplyScalar(150).add(at);
  return (
    <>
      <primitive object={tgt} />
      <directionalLight
        position={d}
        target={tgt}
        color="#B4C4E2"
        intensity={keyI}
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.05}
        shadow-camera-left={-box}
        shadow-camera-right={box}
        shadow-camera-top={box}
        shadow-camera-bottom={-box}
        shadow-camera-near={1}
        shadow-camera-far={320}
      />
      {rim > 0 ? <directionalLight position={r} target={tgt} color="#8FA6D6" intensity={rim} /> : null}
    </>
  );
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (a: number, b: number, x: number) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** Generic crew silhouettes behind the B-52 windscreen (no faces: helmet, visor, shoulders, dark against the instrument
 *  glow). Placed in the aircraft frame; positions measured on the B52 model's cockpit (nose +Z). */
export const CrewSilhouettes: React.FC<{ seats: V3[] }> = ({ seats }) => {
  const mats = useMemo(
    () => ({
      suit: new THREE.MeshStandardMaterial({ color: "#2C2F2A", roughness: 0.95 }),
      helmet: new THREE.MeshStandardMaterial({ color: "#3A3C3A", roughness: 0.6 }),
      visor: new THREE.MeshStandardMaterial({ color: "#0C0D10", roughness: 0.2, metalness: 0.4 }),
    }),
    [],
  );
  return (
    <>
      {seats.map((s, i) => (
        <group key={i} position={s}>
          <mesh material={mats.suit} position={[0, -0.32, -0.05]} scale={[1, 0.8, 0.7]}>
            <sphereGeometry args={[0.28, 16, 12]} />
          </mesh>
          <mesh material={mats.helmet} position={[0, 0.02, 0]}>
            <sphereGeometry args={[0.15, 18, 14]} />
          </mesh>
          <mesh material={mats.visor} position={[0, 0.0, 0.07]} scale={[1, 0.6, 0.6]}>
            <sphereGeometry args={[0.13, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
        </group>
      ))}
    </>
  );
};

/** Distant personnel parachute: round canopy (pale, moonlit), rigging lines, a small dark figure. `open` 0..1. */
export const Chute: React.FC<{ pos: THREE.Vector3; open: number; swing: number; scale?: number }> = ({ pos, open, swing, scale = 1 }) => {
  const mats = useMemo(
    () => ({
      canopy: new THREE.MeshStandardMaterial({ color: "#C9C2AE", roughness: 0.9, side: THREE.DoubleSide }),
      line: new THREE.LineBasicMaterial({ color: "#8A8678", transparent: true, opacity: 0.6 }),
      body: new THREE.MeshStandardMaterial({ color: "#2A2C28", roughness: 0.95 }),
    }),
    [],
  );
  const lines = useMemo(() => {
    const g = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      pts.push(Math.cos(a) * 3.4, 5.2, Math.sin(a) * 3.4, 0, 0.6, 0);
    }
    g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  const o = clamp01(open);
  return (
    <group position={pos} rotation={[swing, 0, swing * 0.6]} scale={scale}>
      <mesh material={mats.canopy} position={[0, 5.2 + 1.4 * o, 0]} scale={[0.3 + 0.7 * o, 0.5 + 0.5 * o, 0.3 + 0.7 * o]}>
        <sphereGeometry args={[3.6, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2.3]} />
      </mesh>
      {o > 0.5 ? <lineSegments geometry={lines} material={mats.line} /> : null}
      <mesh material={mats.body} position={[0, 0, 0]} scale={[0.35, 0.9, 0.3]}>
        <sphereGeometry args={[0.9, 10, 8]} />
      </mesh>
    </group>
  );
};

/** Soft glowing point drawn on the FX layer (no ink), e.g. a distant flash core. */
export const FxSprite: React.FC<{ pos: V3; size: number; color: string; k: number }> = ({ pos, size, color, k }) =>
  k <= 0.002 ? null : (
    <mesh position={pos} layers={LAYER_FX}>
      <sphereGeometry args={[size, 12, 8]} />
      <meshBasicMaterial color={new THREE.Color(color).multiplyScalar(k)} toneMapped={false} />
    </mesh>
  );

/** Environment map for the fighters' metal at night (a dim moonlit gradient), set on the scene. */
let nightEnvSrc: THREE.Texture | null = null;
export const NightEnv: React.FC<{ intensity?: number }> = ({ intensity = 0.9 }) => {
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    if (!nightEnvSrc) {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 256;
      const g = c.getContext("2d")!;
      const grd = g.createLinearGradient(0, 0, 0, 256);
      grd.addColorStop(0, "#04070D");
      grd.addColorStop(0.35, "#0C1424");
      grd.addColorStop(0.49, "#2A3550");
      grd.addColorStop(0.52, "#5A6680");
      grd.addColorStop(1, "#30384A");
      g.fillStyle = grd;
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = "#E8E4D8";
      g.beginPath();
      g.arc(512 * (80 / 360), 256 * 0.17, 5, 0, Math.PI * 2);
      g.fill();
      nightEnvSrc = new THREE.CanvasTexture(c);
      nightEnvSrc.colorSpace = THREE.SRGBColorSpace;
      nightEnvSrc.mapping = THREE.EquirectangularReflectionMapping;
    }
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(nightEnvSrc);
    pm.dispose();
    return rt.texture;
  }, [gl]);
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return null;
};
