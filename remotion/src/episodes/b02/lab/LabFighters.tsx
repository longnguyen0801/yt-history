// Lab scene for the b02 fighters (MiG-21MF, F-4E, missiles, guns, afterburners). Props: shot, quality.
// shots: turntable-mig | turntable-f4 | dogfight | missile | afterburner
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Stage, Look, CamKeys, V3 } from "../../../components/battle3d/Stage";
import { QUALITY } from "../../../components/battle3d/quality";
import { SpriteCloud, Particle } from "../../../components/battle3d/sprites";
import { rng } from "../../../components/battle3d/tex";
import { FlightPath, flightPose, keyPath, linePath } from "../../../components/battle3d/air/flight";
import { B52, B52_SPEC } from "../../../components/battle3d/air/b52";
import { AIR_LOOK, NightSkyAir, CloudDeck as SkyCloudDeck, Glows, Glow, MOON_1972 } from "../../../components/battle3d/air/sky";
import {
  MiG21,
  F4,
  AirMissile,
  GunBurst,
  Vortices,
  simulateMissile,
  missileAt,
  muzzleOn,
  controlsFromPath,
  MIG21_STATIONS,
  MIG21_GUN,
  MIG21_TIPS,
  MIG21_GROUND_Y,
  F4_TIPS,
  FIGHTER_SPEC,
  FTR_HIDE,
  F4_FOLDS,
  SpeedField,
  ExhaustTrail,
  F4_NOZZLES,
  MIG21_NOZZLE,
} from "../../../components/battle3d/air/fighters";
import { maneuver, ManPose, level, breakTurn, jink, ManStep } from "../../../components/battle3d/air/maneuvers";

type P = { shot?: string; quality?: "high" | "standard" };
const Y = new THREE.Vector3(0, 1, 0);

// ---------- sky texture (equirect, also used as the environment map so the metal reflects the right sky) ----------
const skyCache = new Map<string, THREE.Texture>();
const labSky = (kind: "dusk" | "night" | "studio") => {
  const hit = skyCache.get(kind);
  if (hit) return hit;
  const W = 1024, H = 512, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  if (kind === "dusk") {
    grd.addColorStop(0, "#08101F");
    grd.addColorStop(0.3, "#14223C");
    grd.addColorStop(0.44, "#33405A");
    grd.addColorStop(0.49, "#6E6460");
    grd.addColorStop(0.505, "#3A3E4A");
    grd.addColorStop(1, "#10141C");
  } else if (kind === "night") {
    grd.addColorStop(0, "#04070D");
    grd.addColorStop(0.35, "#0A1220");
    grd.addColorStop(0.48, "#1A2640");
    grd.addColorStop(0.505, "#121A28");
    grd.addColorStop(1, "#080B12");
  } else {
    grd.addColorStop(0, "#5E6266");
    grd.addColorStop(0.3, "#C8C6BE");
    grd.addColorStop(0.5, "#8A8A86");
    grd.addColorStop(1, "#2A2A2A");
  }
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  if (kind === "studio") {
    // softboxes for crisp highlights on the metal
    g.fillStyle = "#FFFFFF";
    g.fillRect(180, 60, 160, 50);
    g.fillRect(620, 90, 220, 36);
  } else {
    const r = rng(kind === "dusk" ? 4 : 9);
    // faint high cloud streaks
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.05 + r() * 0.08;
      g.fillStyle = kind === "dusk" ? "#4A5470" : "#24304A";
      g.beginPath();
      g.ellipse(r() * W, 120 + r() * 110, 60 + r() * 140, 4 + r() * 8, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  skyCache.set(kind, t);
  return t;
};

/** Environment map from the lab sky (metal needs something to reflect). */
const SkyEnv: React.FC<{ kind: "dusk" | "night" | "studio"; intensity?: number }> = ({ kind, intensity = 1 }) => {
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    const src = labSky(kind).clone();
    src.mapping = THREE.EquirectangularReflectionMapping;
    src.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(src);
    pm.dispose();
    return rt.texture;
  }, [gl, kind]);
  scene.environment = env;
  scene.environmentIntensity = intensity;
  return null;
};

/** Camera driven by a function of time (runs after Stage's rig, before the render pipeline). */
type CamFn = (t: number) => { pos: THREE.Vector3; look: THREE.Vector3; up?: THREE.Vector3; fov?: number };
const CamCtl: React.FC<{ fn: CamFn }> = ({ fn }) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useFrame(() => {
    const c = fn(frame / fps);
    camera.position.copy(c.pos);
    camera.up.copy(c.up ?? Y);
    camera.lookAt(c.look);
    const pc = camera as THREE.PerspectiveCamera;
    if (c.fov) {
      pc.fov = c.fov;
      pc.updateProjectionMatrix();
    }
  }, 0);
  return null;
};

/** Moon/sky rim light: a cool directional light from behind the subject (relative to the camera), so a natural-metal
 *  aircraft keeps a bright edge against a dark dusk sky. */
const Rim: React.FC<{ fn: CamFn; t: number; color?: string; intensity?: number }> = ({ fn, t, color = "#9DB2D8", intensity = 1.6 }) => {
  const c = fn(t);
  const dir = c.look.clone().sub(c.pos).normalize();
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.copy(c.look);
  target.updateMatrixWorld();
  const pos = c.look.clone().addScaledVector(dir, 200).add(new THREE.Vector3(0, 120, 0));
  return (
    <>
      <primitive object={target} />
      <directionalLight position={pos} target={target} color={color} intensity={intensity} />
    </>
  );
};

/** Cloud deck below the fight (world-fixed sprites, so speed reads against it). */
const CloudDeck: React.FC<{ y: number; cx: number; cz: number; ext: number; n?: number; col: string; size?: number; seed?: number }> = ({ y, cx, cz, ext, n = 180, col, size = 380, seed = 2 }) => {
  const items = useMemo(() => {
    const r = rng(seed);
    const c = new THREE.Color(col);
    return Array.from({ length: n }).map(
      (): Particle => ({
        p: [cx + (r() - 0.5) * ext * 2, y + (r() - 0.5) * 60, cz + (r() - 0.5) * ext * 2],
        size: size * (0.6 + r() * 0.9),
        rot: r() * 6,
        alpha: 0.55 + r() * 0.35,
        variant: Math.floor(r() * 4),
        col: c.clone().multiplyScalar(0.8 + r() * 0.4),
      }),
    );
  }, [y, cx, cz, ext, n, col, size, seed]);
  return <SpriteCloud items={items} kind="smoke" max={n} selfLit />;
};

const lookAir = (kind: "dusk" | "night", o: Partial<Look> = {}): Look => ({
  sky: labSky(kind),
  bg: kind === "dusk" ? "#10141C" : "#06080D",
  near: 0.5,
  far: 40000,
  sun: { pos: [-60, 45, 80], color: kind === "dusk" ? "#C8B8A8" : "#9FB4D8", intensity: kind === "dusk" ? 2.0 : 1.4, shadow: 25 },
  hemi: { sky: kind === "dusk" ? "#3A4A6A" : "#22304C", ground: "#0A0C12", intensity: kind === "dusk" ? 0.55 : 0.35 },
  ambient: 0.03,
  exposure: kind === "dusk" ? 1.25 : 1.35,
  focus: 30,
  aperture: 0,
  ink: 0.12,
  inkFade: [30, 300],
  ao: 0,
  vignette: 0.55,
  saturation: 0.8,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.8,
  bloomThreshold: 1.15,
  godRays: 0,
  ...o,
});

// =====================================================================================================================
// Turntables (studio)
// =====================================================================================================================
const Turntable: React.FC<P & { which: "mig" | "f4" }> = ({ which, quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const ang = (frame / durationInFrames) * Math.PI * 2 + 0.6;
  const s = which === "f4" ? 1.32 : 1;
  const look: Look = {
    sky: labSky("studio"),
    bg: "#24262A",
    fog: "#24262A",
    fogNear: 30 * s,
    fogFar: 70 * s,
    near: 0.1,
    far: 300,
    sun: { pos: [12, 22, 9], color: "#FFF0DC", intensity: 2.6, shadow: 14 },
    hemi: { sky: "#D8D4CA", ground: "#2A2C30", intensity: 0.5 },
    ambient: 0.05,
    exposure: 1.1,
    focus: 15 * s,
    aperture: 0.04,
    ink: 0.3,
    inkFade: [30, 90],
    ao: 0.4,
    vignette: 0.5,
    saturation: 0.9,
    bloom: 0.3,
    godRays: 0,
  };
  const cam: CamKeys = { from: [11 * s, 3.4 * s, 12 * s], to: [10 * s, 4.4 * s, 12.6 * s], lookFrom: [0, 0.6, 0], fov: 34 };
  const ctl = { roll: Math.sin(t * 1.3) * 0.8, pitch: Math.sin(t * 0.9 + 1) * 0.6, yaw: Math.sin(t * 0.7) * 0.6 };
  return (
    <AbsoluteFill>
      <Stage look={look} cam={cam} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="studio" intensity={0.9} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -2.1, 0]} receiveShadow>
          <circleGeometry args={[80, 64]} />
          <meshStandardMaterial color="#3A3B3C" roughness={0.85} />
        </mesh>
        <group rotation={[0, ang, 0]} position={[0, 0.4, 0]}>
          {which === "mig" ? <MiG21 t={t} controls={ctl} ab={0} detail={quality === "standard" ? "standard" : "high"} /> : <F4 t={t} controls={ctl} detail={quality === "standard" ? "standard" : "high"} />}
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Dogfight at dusk: F-4 in a hard left turn, MiG-21 inside the turn behind it, short gun burst (misses behind)
// =====================================================================================================================
const DF = (() => {
  const H = 3000;
  const f4: FlightPath = (t) => {
    const th = 0.2 + 0.145 * t;
    const R = 1480 + 50 * Math.sin(0.7 * t);
    return new THREE.Vector3(R * Math.cos(th), H - 5 * t + 14 * Math.sin(0.9 * t), R * Math.sin(th));
  };
  const mig: FlightPath = (t) => {
    const th = 0.2 + 0.145 * t - 0.088 + 0.008 * Math.sin(0.5 * t);
    const R = 1400 + 30 * Math.sin(0.6 * t + 1);
    return new THREE.Vector3(R * Math.cos(th), H + 18 - 4 * t + 10 * Math.sin(0.8 * t + 0.5), R * Math.sin(th));
  };
  return { f4, mig, H, mb: 1.35 };
})();
const blendQ = (q: THREE.Quaternion, vel: THREE.Vector3, k: number) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), vel.clone().normalize().negate(), Y);
  const flat = new THREE.Quaternion().setFromRotationMatrix(m);
  return flat.slerp(q, k);
};
const gLoad = (path: FlightPath) => (t: number) => {
  const c = controlsFromPath(path, t, { maxBank: DF.mb });
  return clamp01(((c.pitch ?? 0) * 5 + 1 - 2) / 3);
};
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const Dogfight: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const camFn: CamFn = (tt) => {
    const pm = flightPose(DF.mig, tt, { maxBank: DF.mb });
    const pf = flightPose(DF.f4, tt, { maxBank: DF.mb });
    if (tt < 4.4) {
      // behind the MiG on the line F-4 → MiG, so the target sits beyond it; horizon follows half the bank
      const q = blendQ(pm.quat, pm.vel, 0.5);
      const back = pm.pos.clone().sub(pf.pos).normalize();
      const up = Y.clone().applyQuaternion(q);
      const right = new THREE.Vector3(-1, 0, 0).applyQuaternion(q);
      const pos = pm.pos.clone().addScaledVector(back, 20).addScaledVector(up, 5.5).addScaledVector(right, 8);
      return { pos, look: pm.pos.clone().lerp(pf.pos, 0.3), up, fov: 40 };
    }
    // inside the turn, a little above the F-4, sliding from its nose to its tail; the MiG follows in the background
    const u = tt - 4.4;
    const fwd = pf.vel.clone().normalize();
    const radial = new THREE.Vector3(pf.pos.x, 0, pf.pos.z).normalize();
    const pos = pf.pos.clone().addScaledVector(radial, -24).addScaledVector(Y, 11).addScaledVector(fwd, 16 - 9 * u);
    return { pos, look: pf.pos.clone().addScaledVector(fwd, -5 - 4 * u), up: Y, fov: 50 };
  };
  const det = quality === "standard" ? "standard" : "high";
  const gl = { f4: gLoad(DF.f4), mig: gLoad(DF.mig) };
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 25 })} cam={{ from: [0, DF.H, 0], to: [0, DF.H, 0], lookFrom: [0, DF.H, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        <CloudDeck y={DF.H - 1100} cx={900} cz={900} ext={2600} col="#3A4258" size={520} />
        <OnPathL path={DF.f4} t={t}>
          <F4 t={t} ab={0.85} controls={controlsFromPath(DF.f4, t, { maxBank: DF.mb })} detail={det} tanks={false} />
        </OnPathL>
        <OnPathL path={DF.mig} t={t}>
          <MiG21 t={t} ab={1} controls={controlsFromPath(DF.mig, t, { maxBank: DF.mb })} detail={det} />
        </OnPathL>
        <Vortices path={DF.f4} t={t} tips={F4_TIPS} strength={gl.f4} maxBank={DF.mb} life={0.55} />
        <Vortices path={DF.mig} t={t} tips={MIG21_TIPS} strength={gl.mig} maxBank={DF.mb} width={0.1} life={0.45} />
        <GunBurst muzzle={muzzleOn(DF.mig, MIG21_GUN, { maxBank: DF.mb })} t={t} t0={2.4} t1={3.3} color={FIGHTER_SPEC.tracer.soviet} />
      </Stage>
    </AbsoluteFill>
  );
};
const OnPathL: React.FC<{ path: FlightPath; t: number; children: React.ReactNode }> = ({ path, t, children }) => {
  const p = flightPose(path, t, { maxBank: DF.mb });
  return (
    <group position={p.pos} quaternion={p.quat}>
      {children}
    </group>
  );
};

// =====================================================================================================================
// Missile: MiG-21 fires an R-3S at an F-4 flying away; trail, near-miss proximity burst, the F-4 flies on
// =====================================================================================================================
const MS = (() => {
  const mig: FlightPath = (t) => new THREE.Vector3(0, 3000 + 4 * t, 240 * t);
  const d0 = 1200; // F-4 starts 1.2 km ahead: burn (2.5 s) on camera, then ~1.5 s of coast before the burst
  const f4 = keyPath([
    [-1, [40, 3035, d0 - 240]],
    [0, [55, 3040, d0]],
    [3, [120, 3050, d0 + 740]],
    [6, [290, 3062, d0 + 1450]],
    [11, [690, 3070, d0 + 2620]],
  ]);
  const tL = 1.0;
  const pl = flightPose(mig, tL);
  const st = MIG21_STATIONS[0].pos;
  const sim = simulateMissile({ t0: tL, pos: new THREE.Vector3(...st).applyQuaternion(pl.quat).add(pl.pos), vel: pl.vel, target: f4, kind: "r3s", miss: [17, 8, -4], fuse: 5, tMax: 9, boost: 200, burn: 2.5 });
  return { mig, f4, tL, sim, cut: [1.5, 3.9, Math.min(sim.burst + 1.6, 7.2)] };
})();
const MissileShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const pm = flightPose(MS.mig, tt);
    const pf = flightPose(MS.f4, tt);
    if (tt < MS.cut[0]) {
      // A: chase behind the MiG, the launch
      const pos = new THREE.Vector3(6, 2.4, -17).applyQuaternion(pm.quat).add(pm.pos);
      return { pos, look: pm.pos.clone().add(new THREE.Vector3(0, 0, 70)), fov: 40 };
    }
    if (tt < MS.cut[1]) {
      // B: flying alongside the missile while the motor burns (burnout at t0 + 2.5 s happens in this cut)
      const m = missileAt(MS.sim, tt);
      const fwd = m.v.clone().normalize();
      const side = new THREE.Vector3().crossVectors(Y, fwd).normalize();
      const u = tt - MS.cut[0];
      const pos = m.p.clone().addScaledVector(side, -20 - 3 * u).addScaledVector(Y, 4).addScaledVector(fwd, -10 - 6 * u);
      return { pos, look: m.p.clone().addScaledVector(fwd, 6), fov: 46 };
    }
    if (tt < MS.cut[2]) {
      // C: beside the F-4, the coasting missile (lit point + faint trail) comes in and bursts beside it
      const fwd = pf.vel.clone().normalize();
      const side = new THREE.Vector3().crossVectors(Y, fwd).normalize();
      const pos = pf.pos.clone().addScaledVector(side, -70).addScaledVector(Y, 16).addScaledVector(fwd, -10);
      const m = missileAt(MS.sim, Math.min(tt, MS.sim.burst)).p;
      const toM = m.clone().sub(pf.pos);
      const look = pf.pos.clone().addScaledVector(toM.normalize(), Math.min(m.distanceTo(pf.pos) * 0.5, 40));
      return { pos, look, fov: 52 };
    }
    // D: wide, side-on to the whole engagement
    const u = tt - MS.cut[2];
    return { pos: new THREE.Vector3(-650 + 25 * u, 3120, 1500 + 60 * u), look: new THREE.Vector3(150, 3040, 1700 + 70 * u), fov: 56 };
  };
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 40 })} cam={{ from: [0, 3000, 0], to: [0, 3000, 0], lookFrom: [0, 3000, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        <CloudDeck y={1900} cx={200} cz={2400} ext={3200} col="#3A4258" size={560} />
        <OnPathL path={MS.mig} t={t}>
          <MiG21 t={t} ab={0.3} fired={t >= MS.tL ? [0] : []} detail={det} />
        </OnPathL>
        <OnPathL path={MS.f4} t={t}>
          <F4 t={t} ab={1} controls={controlsFromPath(MS.f4, t)} detail={det} tanks={false} />
        </OnPathL>
        <AirMissile sim={MS.sim} t={t} />
      </Stage>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Afterburner close pass at night (camera flies along; the MiG, then the F-4, overtake it close by)
// =====================================================================================================================
const AB = {
  cam: (t: number) => new THREE.Vector3(0, 2500, 150 * t),
  mig: ((t: number) => new THREE.Vector3(9 + 0.3 * t, 2497 + 0.4 * t, 150 * t - 42 + 26 * t)) as FlightPath,
  f4: ((t: number) => new THREE.Vector3(-13, 2503 - 0.3 * t, 150 * t - 70 + 31 * (t - 4.2))) as FlightPath,
};
const AfterburnerShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const k = Math.max(0, Math.min(1, (tt - 4.0) / 1.2));
    const kk = k * k * (3 - 2 * k);
    // pan lag relative to the (moving) camera, not in world space
    const lag = new THREE.Vector3(0, 0, 150 * 0.12);
    const look = AB.mig(tt - 0.12).add(lag).lerp(AB.f4(tt - 0.12).add(lag), kk);
    return { pos: AB.cam(tt), look, fov: 52 };
  };
  return (
    <AbsoluteFill>
      <Stage look={lookAir("night", { focus: 14, exposure: 1.6, hemi: { sky: "#30406A", ground: "#0A0C12", intensity: 0.6 }, sun: { pos: [-40, 50, 70], color: "#A8BCE0", intensity: 2.2, shadow: 20 } })} cam={{ from: [0, 2500, 0], to: [0, 2500, 0], lookFrom: [0, 2500, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="night" intensity={0.9} />
        <CamCtl fn={camFn} />
        <CloudDeck y={1400} cx={0} cz={700} ext={2400} col="#1C2436" size={480} />
        <group>
          <OnPathL path={AB.mig} t={t}>
            <group rotation={[0, 0, Math.sin(t * 0.8) * 0.12]}>
              <MiG21 t={t} ab={1} detail={det} controls={{ roll: Math.cos(t * 0.8) * 0.3 }} />
            </group>
          </OnPathL>
          {t > 3.5 ? (
            <OnPathL path={AB.f4} t={t}>
              <F4 t={t} ab={1} detail={det} tanks={false} />
            </OnPathL>
          ) : null}
        </group>
      </Stage>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// MiG-21 night take-off from a dark, generic airfield: sparse runway edge lights, the afterburner lights the concrete
// =====================================================================================================================
let concreteT: THREE.Texture | null = null;
const concreteTex = () => {
  if (concreteT) return concreteT;
  const W = 512, H = 1024, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const r = rng(31);
  g.fillStyle = "#77746C";
  g.fillRect(0, 0, W, H);
  // slabs 7.5 m x 5 m (texture = 45 m x 90 m): each slab a slightly different tone, dark joints, tyre marks down the middle
  const cols = 6, rows = 18, sw = W / cols, sh = H / rows;
  for (let i = 0; i < cols; i++)
    for (let j = 0; j < rows; j++) {
      const k = 0.88 + r() * 0.2;
      g.fillStyle = `rgb(${Math.round(119 * k)},${Math.round(116 * k)},${Math.round(108 * k)})`;
      g.fillRect(i * sw, j * sh, sw, sh);
      for (let n = 0; n < 40; n++) {
        g.fillStyle = `rgba(40,38,34,${0.04 + r() * 0.08})`;
        g.fillRect(i * sw + r() * sw, j * sh + r() * sh, 1 + r() * 6, 1 + r() * 4);
      }
    }
  g.strokeStyle = "rgba(25,24,22,0.85)";
  g.lineWidth = 2;
  for (let i = 0; i <= cols; i++) {
    g.beginPath();
    g.moveTo(i * sw, 0);
    g.lineTo(i * sw, H);
    g.stroke();
  }
  for (let j = 0; j <= rows; j++) {
    g.beginPath();
    g.moveTo(0, j * sh);
    g.lineTo(W, j * sh);
    g.stroke();
  }
  for (let n = 0; n < 50; n++) {
    g.fillStyle = `rgba(20,20,18,${0.05 + r() * 0.08})`;
    const x = W / 2 + (r() - 0.5) * W * 0.35;
    g.fillRect(x, r() * H, 6 + r() * 10, 80 + r() * 300);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.repeat.set(1, 3200 / 90);
  concreteT = t;
  return t;
};
const TO = {
  z: (t: number) => 10 + 38 * t + 5.5 * t * t, // 38 → 93 m/s in 5 s (lift-off ~330 km/h)
  pitch: (t: number) => -0.16 * Math.max(0, Math.min(1, (t - 3.3) / 0.9)) ** 2 * (3 - 2 * Math.max(0, Math.min(1, (t - 3.3) / 0.9))),
  lift: (t: number) => (t > 4.2 ? 2.4 * (t - 4.2) ** 2 : 0),
};
const EDGE_LIGHTS: Glow[] = (() => {
  const out: Glow[] = [];
  const r = rng(12);
  for (let z = -300; z <= 3000; z += 60)
    for (const x of [-23.5, 23.5]) {
      if (r() < 0.12) continue; // a few lamps out: wartime field, sparse lights
      out.push({ p: [x, 0.35, z], size: 0.25, color: new THREE.Color("#FFD9A6"), intensity: 3.5 + r() * 1.2, minPx: 6, core: 0.55 });
    }
  return out;
})();
const TakeoffShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const gy = -MIG21_GROUND_Y;
  const camFn: CamFn = (tt) => {
    const zm = TO.z(tt);
    // low side chase on the left of the runway; the MiG slowly pulls ahead
    const zc = zm - 9 - 1.1 * tt * tt;
    return { pos: new THREE.Vector3(15, 1.2 + 0.2 * tt, zc), look: new THREE.Vector3(0, 1.4 + TO.lift(tt) * 0.8, zm + 3), fov: 44 };
  };
  const zm = TO.z(t);
  return (
    <AbsoluteFill>
      <Stage
        look={lookAir("night", { focus: 20, fog: "#0A0E16", fogDensity: 0.0009, exposure: 1.3, sun: { pos: [-40, 60, 30], color: "#9FB4D8", intensity: 0.6, shadow: 30, target: [0, 0, zm] }, hemi: { sky: "#22304C", ground: "#06070A", intensity: 0.35 }, bloom: 0.6 })}
        cam={{ from: [15, 1.2, 0], to: [15, 1.2, 0], lookFrom: [0, 1, 20] }}
        dur={durationInFrames}
        quality={QUALITY[quality ?? "high"]}
      >
        <SkyEnv kind="night" intensity={0.7} />
        <CamCtl fn={camFn} />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 1000]} receiveShadow>
          <planeGeometry args={[8000, 8000]} />
          <meshStandardMaterial color="#0D100D" roughness={1} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 1300]} receiveShadow>
          <planeGeometry args={[45, 3200]} />
          <meshStandardMaterial map={concreteTex()} roughness={0.82} metalness={0} />
        </mesh>
        <Glows items={EDGE_LIGHTS} max={160} />
        <group position={[0, gy + TO.lift(t), zm - 0.85]} rotation={[TO.pitch(t), 0, 0]}>
          <group position={[0, 0, 0.85]}>
            <MiG21 t={t} ab={1} gear detail={det} controls={{ pitch: Math.max(0, Math.min(1, (t - 3.2) * 1.5)) * 0.8 }} />
          </group>
        </group>
        {/* afterburner light on the concrete behind the MiG */}
        <pointLight position={[0, 0.8, zm - 9]} color="#FF9A50" intensity={260} distance={60} decay={2} />
      </Stage>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// MiG-21 at night, behind and below two B-52 cells: the bombers read as two rows of lights above the cloud deck
// =====================================================================================================================
const SC = (() => {
  const v = 225;
  // two rows of three B-52s, each row in trail ~1 km apart and stepped up: seen from below and behind, the rows of
  // navigation lights recede up the frame ("two rows of lights", the pilot's description)
  const cells: FlightPath[] = [];
  for (const [x, z0] of [
    [350, 2300],
    [-900, 2000],
  ] as const)
    for (let k = 0; k < 3; k++) cells.push(linePath([x + k * 25, 9900 + k * 90, z0 + k * 1050], [0, 0, 1], v));
  const mig: FlightPath = linePath([-250, 9300, 0], [0, 0.02, 1], 236);
  return { cells, mig };
})();
const desat = (h: string, k = 0.55) => {
  const c = new THREE.Color(h);
  const l = (c.r + c.g + c.b) / 3;
  return c.lerp(new THREE.Color(l, l, l), k);
};
const SeesCellShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const pm = flightPose(SC.mig, tt);
    const pos = pm.pos.clone().add(new THREE.Vector3(-3.2, 2.4, -19 + 0.3 * tt));
    return { pos, look: pm.pos.clone().add(new THREE.Vector3(-150, 700, 2600)), fov: 55 };
  };
  // the B-52s' own nav lights are sub-pixel at 2–4 km: overlay glow points at the light positions (never smaller than ~2 px)
  const lights: Glow[] = [];
  const Lc = B52_SPEC.lights;
  SC.cells.forEach((pp, i) => {
    const pose = flightPose(pp, t);
    const pts: [V3, string, number][] = [
      [[28.3, 1.6, -9], Lc.port, 1.4],
      [[-28.3, 1.6, -9], Lc.starboard, 1.4],
      [[0, 14.5, -26], Lc.tail, 1.6],
    ];
    const beaconOn = Math.sin((t + i * 0.37) * Math.PI * 2 * 0.75) > 0.55;
    if (beaconOn) pts.push([[0, 4.6, 6], Lc.beacon, 1.2]);
    for (const [lp, col, k] of pts)
      lights.push({ p: new THREE.Vector3(...lp).applyQuaternion(pose.quat).add(pose.pos).toArray() as V3, size: 0.6, color: desat(col), intensity: 4.5 * k, minPx: 6, core: 0.55 });
  });
  return (
    <AbsoluteFill>
      <Stage look={{ ...AIR_LOOK({ moon: MOON_1972, exposure: 1.3, bloom: 0.5 }), focus: 18 }} cam={{ from: [0, 9000, 0], to: [0, 9000, 0], lookFrom: [0, 9000, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <NightSkyAir moon={MOON_1972} altitude={9200} />
        <SkyEnv kind="night" intensity={0.9} />
        <CamCtl fn={camFn} />
        <SkyCloudDeck base={6200} thick={1100} coverage={0.72} t={t} moon={MOON_1972} />
        {SC.cells.map((pp, i) => (
          <B52 key={i} path={pp} t={t} navLights engineGlow={0.3} smokeLight={0.35} />
        ))}
        <Glows items={lights} max={64} />
        <OnPathL path={SC.mig} t={t}>
          <MiG21 t={t} ab={0} detail={det} />
        </OnPathL>
      </Stage>
    </AbsoluteFill>
  );
};

// =====================================================================================================================
// Maneuvering shots (maneuvers.ts): break turn, rolling chase, head-on pass, vapor
// =====================================================================================================================
const OnPose: React.FC<{ p: ManPose; children: React.ReactNode }> = ({ p, children }) => (
  <group position={p.pos} quaternion={p.quat}>
    {children}
  </group>
);
/** Camera shake ∝ speed and g: small smooth jitter of the look point (deterministic sums of sines). */
const shake = (t: number, k: number, dist: number) =>
  new THREE.Vector3(Math.sin(t * 23.1) + 0.6 * Math.sin(t * 41.7 + 1.3), Math.sin(t * 19.3 + 2.1) + 0.6 * Math.sin(t * 37.9), Math.sin(t * 29.7 + 0.7)).multiplyScalar(k * dist * 0.0025);
/** Chase camera in an aircraft's frame: `roll` 0..1 = how much the horizon follows the aircraft's bank. */
const chase = (p: ManPose, off: V3, roll: number, ahead = 30) => {
  const q = blendQ(p.quat, p.vel, roll);
  const up = Y.clone().applyQuaternion(q);
  const pos = new THREE.Vector3(...off).applyQuaternion(q).add(p.pos);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(p.quat);
  return { pos, look: p.pos.clone().addScaledVector(fwd, ahead), up };
};
const shakeK = (p: ManPose) => 0.25 * Math.max(0, p.speed - 150) / 150 + 0.18 * Math.max(0, p.n - 2);
const migNoz: V3[] = [MIG21_NOZZLE.pos];
const f4Noz: V3[] = F4_NOZZLES.map((n) => n.pos);

// ---- break: the F-4 breaks hard left as a fast MiG closes; the MiG cannot match the turn and overshoots
const BRK = (() => {
  const f4 = maneuver({ pos: [0, 1500, 0], speed: 235 }, [...level(1.3), ...breakTurn(-1, 7, 3.8, false), { dur: 0.6, roll: 1.42, n: 1 }]);
  const mig = maneuver({ pos: [10, 1515, -330], speed: 300 }, [...level(1.75), ...breakTurn(-1, 4.2, 3.5, false)]);
  return { f4, mig };
})();
const BreakShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    // ahead of the F-4, above the outside of its turn, looking back: the F-4 breaks toward us, the MiG overshoots behind it
    const pf = BRK.f4.pose(tt), pm = BRK.mig.pose(tt);
    const c = chase(pf, [-7, 4, 22], 0.85, 0);
    const toM = pm.pos.clone().sub(pf.pos);
    c.look = pf.pos.clone().addScaledVector(toM.normalize(), Math.min(40, pm.pos.distanceTo(pf.pos) * 0.3)).add(shake(tt, shakeK(pf), 30));
    return { ...c, fov: 50 };
  };
  const pf = BRK.f4.pose(t), pm = BRK.mig.pose(t);
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 25 })} cam={{ from: [0, 1500, 0], to: [0, 1500, 0], lookFrom: [0, 1500, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        <CloudDeck y={700} cx={-300} cz={900} ext={2600} col="#3A4258" size={480} n={200} />
        <SpeedField cam={(tt) => camFn(tt).pos} t={t} />
        <OnPose p={pf}>
          <F4 t={t} ab={1} controls={BRK.f4.controls(t)} detail={det} tanks={false} vapor={BRK.f4.load(t, 4.5, 6.8)} />
        </OnPose>
        <OnPose p={pm}>
          <MiG21 t={t} ab={1} controls={BRK.mig.controls(t)} detail={det} vapor={BRK.mig.load(t, 4, 6) * 0.6} />
        </OnPose>
        <Vortices pose={BRK.f4.pose} t={t} tips={[...F4_TIPS, ...F4_FOLDS]} strength={(x) => BRK.f4.load(x)} life={1.8} width={0.08} alpha={0.55} />
        <Vortices pose={BRK.mig.pose} t={t} tips={MIG21_TIPS} strength={(x) => BRK.mig.load(x)} life={1.4} width={0.07} alpha={0.5} />
        <ExhaustTrail pose={BRK.f4.pose} t={t} nozzles={f4Noz} k={0.5} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---- roll-chase: a MiG pursues a jinking F-4 over cloud tops; R-3S launched, the F-4 breaks hard, the missile misses
const RC = (() => {
  const H = 1250;
  const f4Steps: ManStep[] = [...level(0.8), ...jink(1, 3, 5, 3), ...level(0.5), ...breakTurn(-1, 6.8, 2.6)];
  const f4 = maneuver({ pos: [0, H, 0], speed: 245 }, f4Steps);
  // the MiG flies the same program 0.55 s later (lag pursuit), starting 420 m behind
  const mig = maneuver({ pos: [-12, H + 10, -420], speed: 255 }, [...level(0.55 + 0.8), ...jink(1, 3, 4.5, 3), ...level(1.6), ...breakTurn(-1, 5, 2)]);
  const tL = 3.3;
  const pl = mig.pose(tL);
  const st = MIG21_STATIONS[0].pos;
  const sim = simulateMissile({ t0: tL, pos: new THREE.Vector3(...st).applyQuaternion(pl.quat).add(pl.pos), vel: pl.vel, target: f4.path, kind: "r3s", miss: [26, 14, -6], maxG: 12, fuse: 6, tMax: 6, boost: 200, burn: 2.5 });
  return { H, f4, mig, tL, sim };
})();
const RollChaseShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const pm = RC.mig.pose(tt), pf = RC.f4.pose(tt);
    const c = chase(pm, [-8, 6.5, -25], 0.6, 0); // right side: the R-3S leaves from the left pylon, its smoke stays clear of the lens
    c.look = pm.pos.clone().lerp(pf.pos, 0.16).add(shake(tt, shakeK(pm), 40));
    return { ...c, fov: 42 };
  };
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 25 })} cam={{ from: [0, RC.H, 0], to: [0, RC.H, 0], lookFrom: [0, RC.H, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        {/* cloud tops just below the fight: parallax sells the speed */}
        <CloudDeck y={RC.H - 280} cx={0} cz={1100} ext={1700} col="#46506A" size={170} n={240} seed={5} />
        <CloudDeck y={RC.H - 700} cx={0} cz={1100} ext={3200} col="#343C52" size={520} n={140} seed={6} />
        <SpeedField cam={(tt) => camFn(tt).pos} t={t} />
        <OnPose p={RC.f4.pose(t)}>
          <F4 t={t} ab={1} controls={RC.f4.controls(t)} detail={det} tanks={false} vapor={RC.f4.load(t, 4.5, 6.8)} />
        </OnPose>
        <OnPose p={RC.mig.pose(t)}>
          <MiG21 t={t} ab={1} controls={RC.mig.controls(t)} detail={det} fired={t >= RC.tL ? [0] : []} vapor={RC.mig.load(t, 4.3, 6) * 0.6} />
        </OnPose>
        <Vortices pose={RC.f4.pose} t={t} tips={[...F4_TIPS, ...F4_FOLDS]} strength={(x) => RC.f4.load(x)} life={1.6} width={0.08} alpha={0.5} />
        <Vortices pose={RC.mig.pose} t={t} tips={MIG21_TIPS} strength={(x) => RC.mig.load(x)} life={1.3} width={0.07} alpha={0.45} />
        <ExhaustTrail pose={RC.f4.pose} t={t} nozzles={f4Noz} k={0.45} />
        <AirMissile sim={RC.sim} t={t} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---- head-on pass: MiG and F-4 meet at ~520 m/s closure; the camera rides behind the MiG and whips round after the F-4
const HO = (() => {
  const mig = maneuver({ pos: [0, 2000, -900], speed: 262 }, [...level(2.2), { dur: 0.5, roll: 1.1, n: 2 }, { dur: 2.5, n: 4 }]);
  const f4 = maneuver({ pos: [48, 2016, 420], heading: Math.PI, speed: 258 }, [...level(1.75), { dur: 0.35, roll: -1.2, n: 1.5 }, { dur: 0.9, n: 4.5 }, { dur: 0.4, roll: 1.2, n: 1 }, ...level(2)]);
  // pass time: closest approach
  let tp = 0, best = 1e9;
  for (let x = 0; x < 6; x += 0.01) {
    const d = mig.pose(x).pos.distanceTo(f4.pose(x).pos);
    if (d < best) {
      best = d;
      tp = x;
    }
  }
  return { mig, f4, tp };
})();
const HeadOnShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const pm = HO.mig.pose(tt);
    const c = chase(pm, [-5, 2.2, -15], 0.5, 0);
    // track the F-4 with a short lag: the pan whips round as it flashes past
    const target = HO.f4.pose(tt - 0.06).pos;
    const toF = target.clone().sub(c.pos);
    const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(pm.quat);
    // before the F-4 is close keep the MiG in frame too (look between them)
    const k = sstep01((toF.length() - 120) / 600);
    c.look = target.clone().lerp(pm.pos.clone().addScaledVector(fwd, 200), k * 0.5).add(shake(tt, shakeK(pm), 30));
    return { ...c, fov: 50 };
  };
  const coneK = Math.exp(-Math.pow((t - HO.tp) / 0.25, 2)) * 0.8;
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 30 })} cam={{ from: [0, 2000, 0], to: [0, 2000, 0], lookFrom: [0, 2000, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        <CloudDeck y={1300} cx={0} cz={0} ext={2600} col="#3A4258" size={480} n={200} />
        <SpeedField cam={(tt) => camFn(tt).pos} t={t} />
        <OnPose p={HO.mig.pose(t)}>
          <MiG21 t={t} ab={1} controls={HO.mig.controls(t)} detail={det} cone={coneK} />
        </OnPose>
        <OnPose p={HO.f4.pose(t)}>
          <F4 t={t} ab={1} controls={HO.f4.controls(t)} detail={det} tanks={false} cone={coneK} />
        </OnPose>
        <Vortices pose={HO.f4.pose} t={t} tips={[...F4_TIPS, ...F4_FOLDS]} strength={(x) => HO.f4.load(x, 2.5, 5)} life={1.2} width={0.08} />
        <ExhaustTrail pose={HO.f4.pose} t={t} nozzles={f4Noz} k={0.5} />
        <ExhaustTrail pose={HO.mig.pose} t={t} nozzles={migNoz} k={0.25} />
      </Stage>
    </AbsoluteFill>
  );
};
const sstep01 = (x: number) => {
  const u = Math.max(0, Math.min(1, x));
  return u * u * (3 - 2 * u);
};

// ---- vapor: low and humid, a MiG in a sustained 6.5 g turn; the camera flies formation, rolling with it
const VAP = (() => {
  const mig = maneuver({ pos: [0, 900, 0], speed: 250 }, [...level(0.6), ...breakTurn(1, 6.6, 5.2, false)]);
  return { mig };
})();
const VaporShot: React.FC<P> = ({ quality }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;
  const det = quality === "standard" ? "standard" : "high";
  const camFn: CamFn = (tt) => {
    const pm = VAP.mig.pose(tt);
    const u = Math.min(1, tt / 6);
    const off: V3 = [-9 + 3 * u, 5.5 - 1 * u, 7 - 17 * u]; // above the right wing, drifting from ahead to behind
    const c = chase(pm, off, 0.95, 0);
    c.look = pm.pos.clone().add(new THREE.Vector3(0, 0, 1.5 - 3 * u).applyQuaternion(pm.quat)).add(shake(tt, shakeK(pm), 12));
    return { ...c, fov: 48 };
  };
  const pm = VAP.mig.pose(t);
  return (
    <AbsoluteFill>
      <Stage look={lookAir("dusk", { focus: 12 })} cam={{ from: [0, 900, 0], to: [0, 900, 0], lookFrom: [0, 900, 100] }} dur={durationInFrames} quality={QUALITY[quality ?? "high"]}>
        <SkyEnv kind="dusk" intensity={1.2} />
        <CamCtl fn={camFn} />
        <Rim fn={camFn} t={t} />
        <CloudDeck y={400} cx={600} cz={600} ext={2200} col="#3E465E" size={420} n={200} />
        <SpeedField cam={(tt) => camFn(tt).pos} t={t} density={0.7} />
        <OnPose p={pm}>
          <MiG21 t={t} ab={1} controls={VAP.mig.controls(t)} detail={det} vapor={VAP.mig.load(t, 4.5, 6.4)} />
        </OnPose>
        <Vortices pose={VAP.mig.pose} t={t} tips={MIG21_TIPS} strength={(x) => VAP.mig.load(x)} life={1.6} width={0.07} alpha={0.6} />
      </Stage>
    </AbsoluteFill>
  );
};

export const LabFighters: React.FC<P> = ({ shot: shot0 = "turntable-mig", quality = "high" }) => {
  const [shot, opt] = shot0.split(":");
  FTR_HIDE.clear();
  if (opt?.startsWith("hide=")) opt.slice(5).split(",").forEach((x) => FTR_HIDE.add(x));
  if (shot === "turntable-f4") return <Turntable which="f4" quality={quality} />;
  if (shot === "dogfight") return <Dogfight quality={quality} />;
  if (shot === "missile") return <MissileShot quality={quality} />;
  if (shot === "afterburner") return <AfterburnerShot quality={quality} />;
  if (shot === "mig-takeoff") return <TakeoffShot quality={quality} />;
  if (shot === "break") return <BreakShot quality={quality} />;
  if (shot === "roll-chase") return <RollChaseShot quality={quality} />;
  if (shot === "head-on-pass") return <HeadOnShot quality={quality} />;
  if (shot === "vapor") return <VaporShot quality={quality} />;
  if (shot === "mig-sees-cell") return <SeesCellShot quality={quality} />;
  return <Turntable which="mig" quality={quality} />;
};
