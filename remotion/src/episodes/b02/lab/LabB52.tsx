import { useClipDur } from "../../../components/battle3d/quality";
// Lab scene for the b02 B-52 (owned by the B-52 builder). Props: shot, quality.
// shots: "turntable" (studio, slow 360°, variant D; "turntable-g" for G), "view-<az>-<el>[-g]" (static studio angle in degrees),
//        "cell-night", "bombs", "hit", "chaff".
import React, { useMemo } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { CamKeys, LAYER_FX, Look, Stage, V3 } from "../../../components/battle3d/Stage";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { skyTex } from "../../../components/battle3d/tex";
import { nightSkyTex } from "../../../components/battle3d/weather";
import { B52, B52Cell, ChaffCloud, TailGunFire, cellPaths, postTargetTurn, B52Cockpit, cockpitShake } from "../../../components/battle3d/air/b52";
import { FlightPath, flightPose, keyPath, linePath, FT, KT } from "../../../components/battle3d/air/flight";

const ALT = 35000 * FT; // ~10.7 km (visual-spec §1.5)
const SPEED = 440 * KT; // ~226 m/s

/** Camera that follows a moving subject: overrides the Stage rig every frame (runs after it). */
const FollowCam: React.FC<{ at: (f: number) => { pos: THREE.Vector3; look: THREE.Vector3 } }> = ({ at }) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  useFrame(() => {
    const p = at(frame);
    camera.position.copy(p.pos);
    camera.lookAt(p.look);
  }, 0);
  return null;
};

/** Moon key light with a shadow box that follows the aircraft, plus a cool rim light from behind. */
const MoonLights: React.FC<{ at: THREE.Vector3; dir?: V3; rimDir?: V3; keyI?: number; rim?: number; color?: string; shadow?: number }> = ({
  at, dir = [-0.55, 0.7, 0.45], rimDir = [0.4, 0.35, -0.85], keyI = 1.7, rim = 1.1, color = "#AFC2E4", shadow = 2048,
}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.copy(at);
  const d = new THREE.Vector3(...dir).normalize().multiplyScalar(120).add(at);
  const r = new THREE.Vector3(...rimDir).normalize().multiplyScalar(120).add(at);
  return (
    <>
      <primitive object={tgt} />
      <directionalLight
        position={d}
        target={tgt}
        color={color}
        intensity={keyI}
        castShadow
        shadow-mapSize={[shadow, shadow]}
        shadow-bias={-0.0003}
        shadow-normalBias={0.05}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={36}
        shadow-camera-bottom={-36}
        shadow-camera-near={1}
        shadow-camera-far={260}
      />
      <directionalLight position={r} target={tgt} color="#8FA6D6" intensity={rim} />
    </>
  );
};

/** Moonlit cloud deck far below: two alpha planes of code-drawn cloud, unlit (no ink). */
let cloudTexC: THREE.Texture | null = null;
// periodic value noise (tiles seamlessly with period P cells)
const pHash = (i: number, j: number, s: number) => {
  let h = Math.imul(i * 374761393 + j * 668265263 + s * 2246822519, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const pNoise = (x: number, y: number, P: number, s: number) => {
  const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const w = (k: number) => ((k % P) + P) % P;
  const a = pHash(w(i), w(j), s), b = pHash(w(i + 1), w(j), s), c = pHash(w(i), w(j + 1), s), d = pHash(w(i + 1), w(j + 1), s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const pFbm = (x: number, y: number, P: number, s: number, oct = 5) => {
  let sum = 0, amp = 0.5, f = 1, n = 0;
  for (let o = 0; o < oct; o++) {
    sum += pNoise(x * f, y * f, P * f, s + o) * amp;
    n += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / n;
};
const cloudTex = () => {
  if (cloudTexC) return cloudTexC;
  const N = 512, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  const P = 6;
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = (x / N) * P, v = (y / N) * P;
      const n = pFbm(u, v, P, 3, 6);
      const a = THREE.MathUtils.smoothstep(n, 0.4, 0.68);
      const l = 120 + 120 * THREE.MathUtils.smoothstep(pFbm(u + 0.37, v + 0.21, P, 3, 6), 0.45, 0.8);
      const i = (y * N + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = l;
      img.data[i + 3] = a * 235;
    }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 9);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  cloudTexC = t;
  return t;
};
/** Cloud field fixed in the world: the plane follows `centre` in whole texture tiles (10 km), so the clouds never ride
 *  along with the aircraft. `drift` (m) slides the whole field along -Z (cockpit shots: the world moves, the deck is still). */
const CLOUD_TILE = 10000;
const CloudDeck: React.FC<{ y: number; centre: THREE.Vector3; tint?: string; drift?: number }> = ({ y, centre, tint = "#3C4A64", drift = 0 }) => (
  <>
    {[0, 1].map((k) => (
      <mesh key={k} position={[Math.round(centre.x / CLOUD_TILE) * CLOUD_TILE, y - k * 260, Math.round(centre.z / CLOUD_TILE) * CLOUD_TILE - (drift % CLOUD_TILE)]} rotation={[-Math.PI / 2, 0, (k * Math.PI) / 2]} layers={LAYER_FX} renderOrder={-5 + k}>
        <planeGeometry args={[90000, 90000]} />
        <meshBasicMaterial map={cloudTex()} color={new THREE.Color(tint).multiplyScalar(k ? 0.65 : 1)} transparent depthWrite={false} fog />
      </mesh>
    ))}
  </>
);

const lookNight = (o: Partial<Look> = {}): Look => ({
  sky: nightSkyTex(),
  bg: "#0A1220",
  fog: "#111B2C",
  fogDensity: 0.000045,
  near: 0.5,
  far: 70000,
  sun: { pos: [-40, 60, 30], color: "#9DB2D6", intensity: 0.0001, shadow: 10 },
  hemi: { sky: "#40557C", ground: "#0A0E16", intensity: 0.42 },
  ambient: 0.05,
  exposure: 1.45,
  focus: 120,
  aperture: 0.04,
  ink: 0.16,
  inkFade: [60, 900],
  ao: 0.25,
  vignette: 0.55,
  saturation: 0.78,
  cool: "#1E2E48",
  warm: "#F2E0C0",
  bloom: 0.7,
  bloomThreshold: 1.2,
  godRays: 0,
  ...o,
});

const lookStudio: Look = {
  sky: skyTex("#5E656E", "#868C92", "#A2A5A6"),
  bg: "#7A7F84",
  near: 0.5,
  far: 3000,
  sun: { pos: [-60, 80, 50], color: "#FFF1DC", intensity: 2.6, shadow: 40 },
  hemi: { sky: "#DDE3EA", ground: "#8A9098", intensity: 0.9 },
  ambient: 0.1,
  exposure: 1.05,
  focus: 120,
  aperture: 0.02,
  ink: 0.3,
  inkFade: [80, 400],
  ao: 0.45,
  vignette: 0.4,
  saturation: 0.9,
  bloom: 0.25,
  godRays: 0,
};

/** Point `off` (metres, in the aircraft's heading frame: x left, y up, z forward) relative to the pose at time s. */
const rel = (path: FlightPath, s: number, off: V3) => {
  const p = flightPose(path, s);
  const fwd = p.vel.clone().setY(0).normalize();
  const left = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fwd).normalize();
  return p.pos.clone().addScaledVector(left, off[0]).add(new THREE.Vector3(0, off[1], 0)).addScaledVector(fwd, off[2]);
};

const STATIC_CAM: CamKeys = { from: [0, 0, 100], to: [0, 0, 100], lookFrom: [0, 0, 0], fov: 30 };

const Studio: React.FC<{ az: number | null; el: number; variant: "D" | "G"; dur: number; dist?: number; at?: V3; bay?: number }> = ({ az, el, variant, dur, dist = 84, at = [0, 0.5, -1], bay }) => {
  const frame = useCurrentFrame();
  const rotY = az === null ? (frame / dur) * Math.PI * 2 : 0;
  const a = az === null ? 0.35 : (az * Math.PI) / 180, e = (el * Math.PI) / 180, R = dist;
  const o: V3 = [at[0] + Math.sin(a) * Math.cos(e) * R, at[1] + Math.sin(e) * R, at[2] + Math.cos(a) * Math.cos(e) * R];
  const cam: CamKeys = { from: o, to: o, lookFrom: at, fov: 32, sway: 0, focus: R };
  return (
    <Stage look={lookStudio} cam={cam} dur={dur}>
      <directionalLight position={[50, 30, -80]} color="#C8D6EA" intensity={1.2} />
      <B52 variant={variant} rotation={[0, rotY, 0]} t={frame / 30} bombBay={bay} navLights />
    </Stage>
  );
};

const CellNight: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => linePath([0, ALT, 0], [0.2, 0, 1], SPEED), []);
  const lead = flightPose(path, t).pos;
  const p3 = useMemo(() => cellPaths(path)[2], [path]);
  // first half: close on the lead from ahead-right, looking back past it; second half: above and behind #3, the cell ahead
  const at = (f: number) => {
    const s = f / fps;
    if (f < dur / 2) {
      const k = f / (dur / 2);
      return { pos: rel(path, s, [-52 + 6 * k, 16 - 2 * k, 58 - 14 * k]), look: rel(path, s, [8, -4, -30]) };
    }
    const k = (f - dur / 2) / (dur / 2);
    return { pos: rel(p3, s, [-70 + 15 * k, 22, -260 + 25 * k]), look: rel(p3, s, [420, 15, 900]) };
  };
  return (
    <Stage look={lookNight({ focus: frame < dur / 2 ? 70 : 130, aperture: 0.03 })} cam={STATIC_CAM} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={lead} />
      <CloudDeck y={ALT - 1800} centre={lead} />
      <B52Cell path={path} t={t} engineGlow={0.12} />
    </Stage>
  );
};

const Bombs: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps + 1.0;
  const path = useMemo(() => linePath([0, ALT, 0], [0, 0, 1], SPEED), []);
  const p = flightPose(path, t).pos;
  // chase from below-behind, bomber in the upper part of frame so the stick falls through the lower two thirds
  const at = (f: number) => {
    const s = f / fps + 1.0;
    const k = f / dur;
    return { pos: rel(path, s, [-18 + 5 * k, -26 - 4 * k, -84 + 6 * k]), look: rel(path, s, [0, -20, -4]) };
  };
  return (
    <Stage look={lookNight({ focus: 85, exposure: 1.6, hemi: { sky: "#4A6088", ground: "#0C1018", intensity: 0.5 } })} cam={{ ...STATIC_CAM, fov: 50 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} dir={[-0.4, -0.35, 0.6]} keyI={2.2} rim={0.9} />
      <MoonLights at={p} dir={[-0.5, 0.75, 0.4]} keyI={1.2} rim={0} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} bombRelease={{ t0: 2.2, count: 108, interval: 0.075 }} />
    </Stage>
  );
};

const Hit: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  // falling out of the cell: shallow descending left turn (generic, no specific aircraft)
  const path = useMemo<FlightPath>(
    () =>
      keyPath([
        [-4, [0, ALT + 140, -880]],
        [0, [0, ALT, 0]],
        [4, [40, ALT - 180, 860]],
        [8, [150, ALT - 420, 1700]],
        [12, [330, ALT - 720, 2500]],
        [16, [580, ALT - 1080, 3250]],
      ]),
    [],
  );
  const opts = { maxBank: 0.45, bankGain: 1, extraRoll: 0.05 };
  const p = flightPose(path, t, opts).pos;
  const at = (f: number) => {
    const s = f / fps;
    const k = f / dur;
    // slow chase from behind-right and slightly above; the bomber sits in the lower third
    return { pos: rel(path, s, [-120 + 25 * k, 34 - 4 * k, -150 + 20 * k]), look: rel(path, s, [10, 12, -10]) };
  };
  return (
    <Stage look={lookNight({ focus: 110, bloom: 0.8 })} cam={{ ...STATIC_CAM, fov: 42 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} poseOpts={opts} damage={{ fire: Math.min(1, 0.6 + t * 0.06), engine: 2 }} smokeLight={1} />
    </Stage>
  );
};

const Chaff: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => linePath([0, ALT, 0], [0, 0, 1], SPEED), []);
  const p = flightPose(path, t).pos;
  const at = (f: number) => {
    const s = f / fps;
    return { pos: rel(path, s, [120, 26, 60]), look: rel(path, s, [-15, -10, -110]) };
  };
  return (
    <Stage look={lookNight({ focus: 200 })} cam={{ ...STATIC_CAM, fov: 50 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} />
      <ChaffCloud path={path} t={t} t0={0.5} dur={6} count={4000} />
    </Stage>
  );
};

/** Point `off` in the aircraft's own frame (nose +Z, up +Y, left +X), including bank and pitch. */
const relQ = (path: FlightPath, s: number, off: V3) => {
  const p = flightPose(path, s);
  return new THREE.Vector3(...off).applyQuaternion(p.quat).add(p.pos);
};

/** Tail gunner's guns at night: camera above and behind the tail, looking aft past the turret; tracer bursts rearward. */
const TailGun: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => linePath([0, ALT, 0], [0, 0, 1], SPEED), []);
  const p = flightPose(path, t).pos;
  const bursts: [number, number][] = [[0.6, 1.3], [3.1, 1.1], [5.6, 1.8], [8.4, 1.0]];
  const aim = (s: number): V3 => [0.12 * Math.sin(s * 0.45 + 0.5), 0.07 + 0.04 * Math.sin(s * 0.7), -1];
  const at = (f: number) => {
    const s = f / fps;
    const k = f / dur;
    return { pos: relQ(path, s, [6.5 - 0.8 * k, 5.0 + 0.4 * k, -11.5 - 1.5 * k]), look: relQ(path, s, [-3, 1.5, -80]) };
  };
  return (
    <Stage look={lookNight({ focus: 16, aperture: 0.06, bloom: 0.8 })} cam={{ ...STATIC_CAM, fov: 52 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} dir={[-0.5, 0.7, -0.4]} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} />
      <TailGunFire path={path} t={t} bursts={bursts} aim={aim} />
    </Stage>
  );
};

/** Night close-up of the nose: the two pilots behind the glazing, lit by the instrument glow. */
const NoseNight: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => linePath([0, ALT, 0], [0, 0, 1], SPEED), []);
  const p = flightPose(path, t).pos;
  const at = (f: number) => {
    const s = f / fps, k = f / dur;
    return { pos: relQ(path, s, [4.5 - 1.5 * k, 2.6, 25 - 1.5 * k]), look: relQ(path, s, [0, 1.0, 18.6]) };
  };
  return (
    <Stage look={lookNight({ focus: 12, aperture: 0.08 })} cam={{ ...STATIC_CAM, fov: 34 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} />
    </Stage>
  );
};

/** Post-target turn: the cell rolls into a ~45° bank away from the target (lead seen from behind-outside). */
const PostTargetTurn: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => postTargetTurn(linePath([0, ALT, 0], [0, 0, 1], SPEED), 1.5, { bankDeg: 45, dir: "right", angle: 140 }), []);
  const p = flightPose(path, t).pos;
  const at = (f: number) => {
    const s = f / fps;
    return { pos: rel(path, s, [45, 22, -120]), look: rel(path, s, [-10, -4, 40]) };
  };
  return (
    <Stage look={lookNight({ focus: 120 })} cam={{ ...STATIC_CAM, fov: 45 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52Cell path={path} t={t} engineGlow={0.12} />
    </Stage>
  );
};

/** Distant B-52 seen from fighter altitude (~420 m above, behind): check trails stay soft at small size (R6). */
const FarCheck: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const path = useMemo(() => linePath([0, ALT, 0], [0, 0, 1], SPEED), []);
  const p = flightPose(path, t).pos;
  const at = (f: number) => ({ pos: rel(path, f / fps, [-120, 420, -650]), look: rel(path, f / fps, [0, 0, 200]) });
  return (
    <Stage look={lookNight({ focus: 700, exposure: 1.9 })} cam={{ ...STATIC_CAM, fov: 40 }} dur={dur}>
      <FollowCam at={at} />
      <MoonLights at={p} />
      <CloudDeck y={ALT - 1800} centre={p} />
      <B52 variant="D" path={path} t={t} engineGlow={0.3} />
    </Stage>
  );
};

/** Inside the flight deck at night (Part 2 lines 20, 37): the cockpit sits still at the origin and the world moves past
 *  (cloud deck drifts aft; the lead and #2 hold station ahead-left / abeam-left, their contrails streaming back past us).
 *  We are #3 (right-hand ship) of the cell: lead 1 mi ahead-left and 500 ft lower... (cellPaths geometry). */
const CockpitShot: React.FC<{ dur: number; view: "ots" | "c01" | "side" | "front" }> = ({ dur, view }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const others = useMemo(
    () => [
      // compressed (not to scale): the lead sits just above the glare shield so its contrails lead the eye ahead
      linePath([-160, -30, 1300], [0, 0, 1], 0.5),
      linePath([1100, -25, 150], [0, 0, 1], 0.5),
    ],
    [],
  );
  const trailWind: V3 = [3, 0, -SPEED];
  const cams = {
    // over the pilot's right shoulder: helmet and shoulder in the left foreground, yoke, panel, windscreen
    // close over the pilot's right shoulder: helmet and shoulder soft in the foreground, gloved hands on the yoke sharp
    ots: { pos: [0.25 - 0.02 * (frame / dur), 1.4, -0.44 + 0.03 * (frame / dur)] as V3, look: [0.6, 0.98, 0.95] as V3, fov: 46 },
    // centre, behind both seats: both pilots, the throttle quadrant, the whole windscreen
    c01: { pos: [0.0, 1.45, -0.95 + 0.08 * (frame / dur)] as V3, look: [0.05, 1.05, 1.4] as V3, fov: 60 },
    side: { pos: [3.2, 1.1, 0.2] as V3, look: [0.3, 0.85, 0.3] as V3, fov: 45 },
    front: { pos: [0.5, 1.3, 0.7] as V3, look: [0.5, 1.2, -0.2] as V3, fov: 50 },
  }[view];
  const at = (f: number) => {
    const s = cockpitShake(f / fps);
    return { pos: new THREE.Vector3(...cams.pos).applyQuaternion(s.quat).add(new THREE.Vector3(0, s.dy, 0)), look: new THREE.Vector3(...cams.look).applyQuaternion(s.quat).add(new THREE.Vector3(0, s.dy, 0)) };
  };
  return (
    <Stage
      look={lookNight({ near: 0.03, far: 70000, focus: view === "ots" ? 1.0 : 1.3, aperture: view === "ots" ? 0.22 : 0.08, exposure: view === "ots" ? 2.7 : 4.4, hemi: { sky: "#5A6E96", ground: "#1A2030", intensity: 0.85 }, ink: 0.12, inkFade: [2, 30], ao: 0.3, bloom: 0.55 })}
      cam={{ ...STATIC_CAM, fov: cams.fov }}
      dur={dur}
    >
      <FollowCam at={at} />
      <MoonLights at={new THREE.Vector3(0, 1, 0.5)} dir={[-0.35, 0.75, 0.55]} keyI={1.8} rim={0.35} />
      <CloudDeck y={-1800} centre={new THREE.Vector3(0, 0, 0)} drift={t * SPEED} />
      {others.map((p, i) => (
        <B52 key={i} variant="D" path={p} t={t} camoSeed={1 + i * 7} contrails={{ wind: trailWind, life: 60 }} />
      ))}
      <B52Cockpit t={t} cutaway={view === "side"} />
    </Stage>
  );
};

/** Aircrew kit check (shared garment kit + helmet): close views of the pilot round his head, neck and hands. light "soft" =
 *  the lab cockpit look; "strong" = the old Part 3 r2 settings that washed the kit out (exposure 4.4, hemi 3.5, cool crew
 *  flood, wrapper brightness 1.4). kit "p3" = Part 3's sourced colours. shot = crewkit-<view>-<light>[-p3]. */
const P3_KIT = { suit: "#5C6650", helmet: "#ACABA4", visor: "#3C463E" };
const CrewKit: React.FC<{ dur: number; view: string; light: string; p3: boolean }> = ({ dur, view, light, p3 }) => {
  const H: V3 = [0.52, 1.32, -0.1];
  const cams: Record<string, { pos: V3; look: V3; fov: number }> = {
    back: { pos: [0.5, 1.78, -0.78], look: H, fov: 40 },
    r34: { pos: [-0.02, 1.5, -0.88], look: H, fov: 40 },
    side: { pos: [-0.3, 1.36, -0.12], look: H, fov: 42 },
    front: { pos: [0.48, 1.36, 0.62], look: [0.52, 1.2, -0.1], fov: 46 },
    hands: { pos: [0.2, 1.3, -0.15], look: [0.55, 0.85, 0.45], fov: 44 },
    // (3/12 cockpit fix 2) pilot's shoulder; behind both seats at 3/4 rear; helmet close 3/4 rear (~1 m); yoke; side wall
    shoulder: { pos: [0.26, 1.42, -0.42], look: [0.62, 0.95, 0.7], fov: 50 },
    rear: { pos: [-0.45, 1.62, -1.2], look: [0.35, 1.0, 0.35], fov: 58 },
    helm: { pos: [0.02, 1.58, -0.92], look: H, fov: 32 },
    yoke: { pos: [0.18, 1.12, 0.02], look: [0.52, 0.8, 0.42], fov: 44 },
    wall: { pos: [-0.35, 1.35, -0.75], look: [1.1, 1.0, -0.2], fov: 60 },
  };
  const c = cams[view] ?? cams.back;
  const strong = light === "strong";
  const at = () => ({ pos: new THREE.Vector3(...c.pos), look: new THREE.Vector3(...c.look) });
  return (
    <AbsoluteFill style={{ filter: strong ? "brightness(1.4) contrast(0.9)" : undefined }}>
      <Stage
        look={lookNight({ near: 0.03, far: 70000, focus: 0.9, aperture: 0.02, exposure: strong ? 4.4 : 2.7, hemi: { sky: "#5A6E96", ground: "#1A2030", intensity: strong ? 3.5 : 0.85 }, ink: 0.12, inkFade: [2, 30], ao: 0.3, bloom: 0.55 })}
        cam={{ ...STATIC_CAM, fov: c.fov }}
        dur={dur}
      >
        <FollowCam at={at} />
        <MoonLights at={new THREE.Vector3(0, 1, 0.5)} dir={[-0.35, 0.75, 0.55]} keyI={1.8} rim={0.35} />
        {strong ? <pointLight position={[0, 1.45, -0.6]} intensity={0.55} distance={2.4} decay={2} color="#AFC0DA" /> : null}
        <B52Cockpit t={0} shake={0} kitColors={p3 ? P3_KIT : undefined} />
      </Stage>
    </AbsoluteFill>
  );
};

/** Bank-sign check: a level left turn (towards +X = pilot's left), seen from straight behind. Expect the LEFT wing
 *  (screen left) down. */
const BankCheck: React.FC<{ dur: number }> = ({ dur }) => {
  const R = 2000, w = SPEED / R;
  const path = useMemo<FlightPath>(() => (s: number) => new THREE.Vector3(R - R * Math.cos(w * s), 1000, R * Math.sin(w * s)), [w]);
  const at = () => ({ pos: rel(path, 0, [0, 6, -90]), look: rel(path, 0, [0, 0, 0]) });
  return (
    <Stage look={lookStudio} cam={STATIC_CAM} dur={dur}>
      <FollowCam at={at} />
      <B52 variant="D" path={path} t={0} />
    </Stage>
  );
};

export const LabB52: React.FC<{ shot?: string; quality?: "high" | "standard"; /** clip length (frames); pass it inside a part */ dur?: number }> = ({ shot = "turntable", quality = "standard", dur: durP }) => {
  const clipDur = useClipDur();
  const dur = durP ?? clipDur;
  let body: React.ReactNode;
  // view-<az>-<el>[-r<dist>][-z<lookAtZ>][-y<lookAtY>][-b(bay open)][-g]
  const m = /^view-(-?\d+)-(-?\d+)(?:-r(\d+))?(?:-z(-?\d+))?(?:-y(-?\d+))?(-b)?(-g)?$/.exec(shot);
  if (m) body = <Studio az={+m[1]} el={+m[2]} dist={m[3] ? +m[3] : 84} at={[0, m[5] ? +m[5] : 0.5, m[4] ? +m[4] : -1]} bay={m[6] ? 1 : 0} variant={m[7] ? "G" : "D"} dur={dur} />;
  else if (shot === "turntable-g") body = <Studio az={null} el={14} variant="G" dur={dur} />;
  else if (shot === "cell-night") body = <CellNight dur={dur} />;
  else if (shot === "bombs") body = <Bombs dur={dur} />;
  else if (shot === "hit") body = <Hit dur={dur} />;
  else if (shot === "chaff") body = <Chaff dur={dur} />;
  else if (shot === "nose-night") body = <NoseNight dur={dur} />;
  else if (shot === "ptt") body = <PostTargetTurn dur={dur} />;
  else if (shot === "farcheck") body = <FarCheck dur={dur} />;
  else if (shot === "cockpit-ots") body = <CockpitShot dur={Math.min(dur, 150)} view="ots" />;
  else if (shot === "cockpit-side") body = <CockpitShot dur={Math.min(dur, 150)} view="side" />;
  else if (shot === "cockpit-front") body = <CockpitShot dur={Math.min(dur, 150)} view="front" />;
  else if (shot === "cockpit-c01") body = <CockpitShot dur={Math.min(dur, 150)} view="c01" />;
  else if (shot.startsWith("crewkit-")) body = <CrewKit dur={dur} view={shot.split("-")[1]} light={shot.split("-")[2] ?? "soft"} p3={shot.endsWith("-p3")} />;
  else if (shot === "tailgun") body = <TailGun dur={dur} />;
  else if (shot === "bankcheck") body = <BankCheck dur={dur} />;
  else body = <Studio az={null} el={14} variant="D" dur={dur} />;
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#0A1220" }}>{body}</AbsoluteFill>
    </QualityContext.Provider>
  );
};
