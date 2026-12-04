// b03 Part 2 · Route 19 ambush, 24 June 1954 (Đắk Pơ / "Mang Yang Pass"), five 3D shots on ONE event clock (geo.ts R19_WIN,
// monotonic windows). Sources: episodes/b03-geneva-1954/sources-pending-route19.md (U-R19-1…-15, its "Draw / do not draw" list
// is binding) and sources.md W7. Terrain: Copernicus GLO-30 (real DEM); road = modern QL19 alignment, approximate.
// Screen direction: the column drives WEST; shots 1–4 look from the north side, so it moves left → right.
import React, { useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Look, Stage, V3 } from "../../../components/battle3d/Stage";
import { fonts } from "../../../components/brand/theme";
import { R19Ground, R19Trees, R19Bushes, useR19, R19 } from "./r19/terrain";
import { Column } from "./r19/column";
import { placeOnRoad, TRUCK, JEEP } from "./r19/vehicles";
import { ColumnDust, DustBursts, Backblasts, Tracers, MG, Burst, Backblast } from "./r19/fx";
import { Grass, GrassTimeContext, Ring } from "./r19/grass";
import { ProneSoldier } from "./r19/people";
import { columnS, COLUMN, KNOLL, R19_WIN, SUN_DIR, T_FIRE } from "./r19/geo";

// ---------------------------------------------------------------------------------------------------------------
// look: harsh early-afternoon sun, high and slightly north (U-R19-5/-6); light highland haze; no god rays, bloom ≤ 0.2 (Fix round 6)
const r19Look = (o: Partial<Look> = {}): Look => ({
  bg: "#BCC8CF",
  fog: "#B4C2C9",
  fogDensity: 0.00011,
  near: 0.3,
  far: 120000,
  sun: { pos: [SUN_DIR[0] * 3000, SUN_DIR[1] * 3000, SUN_DIR[2] * 3000], color: "#FFF3E0", intensity: 3.6, shadow: 60 },
  hemi: { sky: "#BACBDA", ground: "#5C5A42", intensity: 0.62 },
  ambient: 0.05,
  exposure: 0.8,
  focus: 60,
  aperture: 0,
  ink: 0.08,
  inkFade: [30, 400],
  ao: 0,
  vignette: 0.28,
  saturation: 0.86,
  cool: "#30425A",
  warm: "#F4E6CC",
  bloom: 0.16,
  bloomThreshold: 1.35,
  godRays: 0,
  ...o,
});

/** gradient sky dome (b02 P4 day `SkyDome`): zenith blue → pale hazy horizon; radius ≤ 0.7 × far (INBOX 3/12) */
const SkyDome: React.FC = () => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: { zen: { value: new THREE.Color("#5E86B0") }, hor: { value: new THREE.Color("#CBD6DD") }, low: { value: new THREE.Color("#B2BDBF") } },
        vertexShader: "varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader:
          "uniform vec3 zen, hor, low; varying vec3 vD; void main(){ float y = vD.y; vec3 c = y > 0.0 ? mix(hor, zen, pow(clamp(y * 1.3, 0.0, 1.0), 0.9)) : mix(hor, low, clamp(-y * 6.0, 0.0, 1.0)); gl_FragColor = vec4(c * c, 1.0); }",
      }),
    [],
  );
  const { camera } = useThree();
  const ref = React.useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (ref.current) ref.current.position.copy(camera.position);
  }, -2);
  return (
    <mesh ref={ref} material={mat} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[80000, 96, 48]} />
    </mesh>
  );
};

/** our own camera (overrides Stage's Rig after it): pose from a function of the shot frame; set synchronously too (b02 P4: one
 *  wrong-camera frame at a Sequence's first frame otherwise) */
type CamPose = { pos: V3; look: V3; fov: number };
const ShotCam: React.FC<{ pose: (f: number) => CamPose }> = ({ pose }) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const apply = () => {
    const p = pose(frame);
    camera.position.set(...p.pos);
    camera.lookAt(new THREE.Vector3(...p.look));
    const pc = camera as THREE.PerspectiveCamera;
    pc.fov = p.fov;
    pc.updateProjectionMatrix();
  };
  useLayoutEffect(apply);
  useFrame(apply, -0.5);
  return null;
};

/** hold the Remotion frame until the suspended 3D content (DEM, GLBs) has mounted and drawn once (b02 P4 `ReadySignal`) */
const ReadySignal: React.FC<{ handle: number }> = ({ handle }) => {
  const { invalidate } = useThree();
  useLayoutEffect(() => {
    invalidate();
    let done = false;
    const finish = () => {
      if (!done) {
        done = true;
        continueRender(handle);
      }
    };
    const a = requestAnimationFrame(() => {
      invalidate();
      requestAnimationFrame(finish);
    });
    return () => {
      cancelAnimationFrame(a);
      finish();
    };
  }, [handle, invalidate]);
  return null;
};

/** "3D reconstruction · generic figures · not to scale" for the first 3–4 s of each 3D shot, then fades (SKILL "3D scene label") */
export const ReconTag: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, 14, 105, 125], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return k <= 0 ? null : (
    <div style={{ position: "absolute", right: 40, bottom: 30, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      3D reconstruction · generic figures · not to scale
    </div>
  );
};

const Day: React.FC<{ dur: number; look?: Partial<Look>; tag?: boolean; t: number; children: React.ReactNode }> = ({ dur, look, tag = true, t, children }) => {
  const [handle] = useState(() => delayRender("R19 shot: terrain and models", { timeoutInMilliseconds: 240000 }));
  return (
    <AbsoluteFill style={{ background: "#BCC8CF" }}>
      <Stage look={r19Look(look)} cam={{ from: [0, 900, 0], to: [0, 900, 0], lookFrom: [0, 900, 100], sway: 0 }} dur={dur}>
        <GrassTimeContext.Provider value={t}>
          <SkyDome />
          {children}
          <ReadySignal handle={handle} />
        </GrassTimeContext.Provider>
      </Stage>
      {tag ? <ReconTag /> : null}
    </AbsoluteFill>
  );
};
const useClock = (w0: number) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return w0 + f / fps;
};
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const ease = (x: number) => x * x * (3 - 2 * x);
/** a point `d` metres to the north side (+1) or south (−1) of the road at arc length s, at height h above the ground */
const roadSide = (r: R19, s: number, d: number, h: number): V3 => {
  const a = r.road.at(s - 2), b = r.road.at(s + 2);
  const tx = b[0] - a[0], tz = b[2] - a[2], L = Math.hypot(tx, tz);
  // north side of a westbound road: the left-hand normal of (tx, tz) rotated so z < 0 for the westward direction
  const nx = -tz / L, nz = tx / L; // (checked numerically: z < 0 = north for the westward tangent)
  const c = r.road.at(s);
  const x = c[0] + nx * d, z = c[2] + nz * d;
  return [x, r.ground(x, z) + h, z];
};

// =====================================================================================================================
// 1. R19Wide — high oblique over the valley from the north-east, the column moving west (left → right), dust trailing.
const WideSet: React.FC<{ dur: number }> = ({ dur }) => {
  const r = useR19();
  const t = useClock(R19_WIN.wide[0]);
  const pose = useMemo(() => {
    // from above the north slopes (where the fire will come from, U-R19-9): the knoll and slopes in the foreground falling to
    // the road, the column crossing the frame left → right
    const A: V3 = [-300, 0, -2660], Bp: V3 = [-390, 0, -2630];
    A[1] = r.ground(A[0], A[2]) + 78;
    Bp[1] = r.ground(Bp[0], Bp[2]) + 70;
    return (f: number): CamPose => {
      const k = ease(Math.min(1, f / (dur - 1)));
      const S = columnS(R19_WIN.wide[0] + f / 30);
      const mid = r.road.at((S[4] + S[16]) / 2);
      return { pos: lerp3(A, Bp, k), look: [mid[0] - 30, mid[1] - 4, mid[2] + 10], fov: 36 - 1.5 * k };
    };
  }, [r, dur]);
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-1450, -2350, -100, -1450]} cell={5} />
      <R19Trees r={r} area={[-2600, -3600, 900, -500]} count={1400} seed={5} />
      <R19Bushes r={r} area={[-2200, -3000, 400, -700]} count={4500} />
      <Column r={r} t={t} />
      <ColumnDust road={r.road} t={t} k={3.0} size={2.0} />
      {/* elephant-grass stands as 3D clumps out to ~500 m (texture with height and shadow, not a lawn) */}
      <Grass r={r} cam={WIDE_CAM} look={WIDE_LOOK} half={0.75} seed={12} rings={WIDE_RINGS} shadows={false} />
    </>
  );
};
const WIDE_CAM: [number, number] = [-345, -2645];
const WIDE_LOOK: [number, number] = [-720, -1790];
const WIDE_RINGS: Ring[] = [
  { r0: 25, r1: 170, density: 0.55, kind: "mid", scale: 1.25 },
  { r0: 170, r1: 560, density: 0.12, kind: "far", scale: 1.7 },
];
export const R19Wide: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useClock(R19_WIN.wide[0]);
  return (
    <Day dur={dur} t={t} look={{ sun: { pos: [SUN_DIR[0] * 3000, SUN_DIR[1] * 3000, SUN_DIR[2] * 3000], color: "#FFF3E0", intensity: 3.6, shadow: 700, target: [-650, 425, -1760] }, ink: 0.04 }}>
      <WideSet dur={dur} />
    </Day>
  );
};

// =====================================================================================================================
// 2. R19Side — low 3/4 from the north verge, in the elephant grass; the jeep, a truck and a truck towing a 105 mm pass left → right.
const SIDE_X: [number, number] = [-1011, -1647];
const SideSet: React.FC<{ dur: number }> = ({ dur }) => {
  const r = useR19();
  const t = useClock(R19_WIN.side[0]);
  const geo = useMemo(() => {
    const sc = r.road.sAt(SIDE_X[0], SIDE_X[1]);
    const cam = roadSide(r, sc, 12.5, 2.05);
    const lookA = r.road.at(sc - 15), lookB = r.road.at(sc - 4);
    return { sc, cam, lookA: [lookA[0], lookA[1] + 1.3, lookA[2]] as V3, lookB: [lookB[0], lookB[1] + 1.2, lookB[2]] as V3 };
  }, [r]);
  const pose = useMemo(() => (f: number): CamPose => {
    const k = ease(Math.min(1, f / (dur - 1)));
    const c = geo.cam;
    return { pos: [c[0] - 0.4 * k, c[1] - 0.05 * k, c[2]], look: lerp3(geo.lookA, geo.lookB, k), fov: 40 };
  }, [geo, dur]);
  const cam2: [number, number] = [geo.cam[0], geo.cam[2]];
  const look2: [number, number] = [geo.lookA[0], geo.lookA[2]];
  const exclude = useMemo(() => (x: number, z: number) => Math.hypot(x - cam2[0], z - cam2[1]) < 2.6, [cam2[0], cam2[1]]); // eslint-disable-line react-hooks/exhaustive-deps
  const heightK = useMemo(() => (x: number, z: number) => {
    // the strip between the lens and the road is a little lower (trodden verge), so the grass frames the bottom 15–25 % only
    const nr = r.road.near(x, z);
    return nr.side > 0 && nr.d < 13 ? 0.5 : 1;
  }, [r]);
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-1140, -1790, -880, -1520]} cell={1.25} />
      <R19Trees r={r} area={[-1500, -2300, -500, -1100]} count={260} seed={9} avoid={SIDE_AVOID} />
      <Grass r={r} cam={cam2} look={look2} half={1.3} seed={3} exclude={exclude} heightK={heightK} rings={SIDE_RINGS} />
      <Column r={r} t={t} drivers={[2, 3, 4, 5]} only={[0, 1, 2, 3, 4, 5, 6, 7, 8]} />
      <ColumnDust road={r.road} t={t} k={0.75} only={[0, 1, 2, 3, 4, 5, 6, 7, 8]} />
    </>
  );
};
const SIDE_AVOID: [number, number, number][] = [[-990, -1640, 260]];
const SIDE_RINGS: Ring[] = [
  { r0: 0, r1: 30, density: 3.0, kind: "full" },
  { r0: 30, r1: 80, density: 1.1, kind: "mid", scale: 1.05 },
  { r0: 80, r1: 260, density: 0.28, kind: "far", scale: 1.2 },
];
export const R19Side: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useClock(R19_WIN.side[0]);
  return (
    <Day dur={dur} t={t} look={{ focus: 13, aperture: 0.22, sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 38, target: [-1005, 418, -1650] } }}>
      <SideSet dur={dur} />
    </Day>
  );
};

// =====================================================================================================================
// 3. R19Slope — the north slope: generic Việt Minh soldiers prone in the grass, the column passing below (R16 target in frame).
const SLOPE_ROAD: V3 = [-455, 0, -1866];
const slopeLayout = (r: R19) => {
  const B: [number, number] = [KNOLL[0] + 8, KNOLL[1] + 62];
  const dx = SLOPE_ROAD[0] - B[0], dz = SLOPE_ROAD[2] - B[1], L = Math.hypot(dx, dz);
  const d: [number, number] = [dx / L, dz / L];
  const lat: [number, number] = [d[1], -d[0]]; // the soldiers' left (east) when facing the road
  // man 1 = MG gunner, man 2 = his assistant lying on his left; 0 and 3 riflemen (rifle type unsourced: kept out of sight)
  const rows: [number, number][] = [[-6.2, -0.6], [-2.2, 0.7], [-1.2, 0.3], [5.4, -1.1]];
  const men = rows.map(([a, b], i) => {
    const x = B[0] + lat[0] * a + d[0] * b, z = B[1] + lat[1] * a + d[1] * b;
    const rot = Math.atan2(d[0], d[1]) + (i - 1.5) * 0.05;
    const hx = x + Math.sin(rot) * 1.6, hz = z + Math.cos(rot) * 1.6;
    return { pos: [x, r.ground(x, z), z] as V3, rot, head: [hx, r.ground(hx, hz) + 0.42, hz] as V3, seed: 3 + i * 5 };
  });
  return { B, d, lat, men };
};
const SlopeSet: React.FC<{ dur: number }> = ({ dur }) => {
  const r = useR19();
  const t = useClock(R19_WIN.slope[0]);
  const L = useMemo(() => slopeLayout(r), [r]);
  const roadPt = useMemo(() => {
    const p = r.road.at(r.road.sAt(SLOPE_ROAD[0], SLOPE_ROAD[2]));
    return p;
  }, [r]);
  const CUT = 0; // QA r2: far angle dropped (empty-handed figures); the whole shot is the MG-team angle
  const pose = useMemo(() => {
    const [d, lat] = [L.d, L.lat];
    // A: behind and above the line, over their hats to the road and the passing column (R16: the target in frame), 2.7 s
    const aPos = (k: number): V3 => {
      // from behind and above the line (12 m): all four bodies across the lower frame, the road and column beyond
      // high behind the line (≈30° down onto them): prone bodies show their length, not soles (QA r1 "kneeling")
      const x = L.B[0] - d[0] * (10 - 1.0 * k) + lat[0] * (1.5 - 1.0 * k), z = L.B[1] - d[1] * (10 - 1.0 * k) + lat[1] * (1.5 - 1.0 * k);
      return [x, r.ground(x, z) + 6.2, z];
    };
    // B: low on the second man's RIGHT (west), looking east along the line: his face in profile (towards the road, frame right),
    // the others lying behind him; he turns his head towards the column head (west, towards the lens) over 0.9 s
    const m = L.men[1];
    // B: low, ahead and to the gunner's right, looking back at his face over the gun (he sights along it, face under the brim
    // readable from just below eye level); his assistant beside him makes the head turn
    const bPos: V3 = [m.head[0] - lat[0] * 1.05 + d[0] * 1.45, m.head[1] - 0.02, m.head[2] - lat[1] * 1.05 + d[1] * 1.45];
    return (f: number): CamPose => {
      if (f < CUT) {
        const k = ease(f / (CUT - 1));
        // pitched down ~14°: the men in the lower half, the road and column just under the horizon at the top (R16)
        const p = aPos(k);
        // aim between the line of men and the road beyond them
        const tx = L.B[0] + d[0] * 40 - p[0], tz = L.B[1] + d[1] * 40 - p[2], hl = Math.hypot(tx, tz);
        return { pos: p, look: [p[0] + tx / hl, p[1] - Math.tan((24 * Math.PI) / 180), p[2] + tz / hl], fov: 46 };
      }
      const k = ease((f - CUT) / Math.max(1, dur - CUT - 1));
      const lk: V3 = [m.head[0] + lat[0] * 0.35 - d[0] * 0.2, m.head[1] - 0.08, m.head[2] + lat[1] * 0.35 - d[1] * 0.2];
      return { pos: [bPos[0] + lat[0] * 0.08 * k, bPos[1], bPos[2] + lat[1] * 0.08 * k], look: lk, fov: 40 };
    };
  }, [r, L, roadPt, dur]);
  const camA: [number, number] = [L.B[0] - L.d[0] * 10 + L.lat[0] * 1.5, L.B[1] - L.d[1] * 10 + L.lat[1] * 1.5];
  const look2: [number, number] = [roadPt[0], roadPt[2]];
  const exclude = useMemo(
    () => (x: number, z: number) => {
      if (Math.hypot(x - camA[0], z - camA[1]) < 1.2) return true;
      for (const m of L.men) {
        // body segment feet → head
        const ax = m.pos[0], az = m.pos[2], bx = m.head[0], bz = m.head[2];
        const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz;
        const u = Math.min(1, Math.max(-0.1, ((x - ax) * vx + (z - az) * vz) / l2));
        if (Math.hypot(x - (ax + vx * u), z - (az + vz * u)) < 1.15) return true;
        // camera B beside the second man
        if (m === L.men[1] && Math.hypot(x - (m.head[0] - L.lat[0] * 1.05 + L.d[0] * 1.45), z - (m.head[2] - L.lat[1] * 1.05 + L.d[1] * 1.45)) < 1.1) return true;
      }
      return false;
    },
    [L, camA[0], camA[1]], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const heightK = useMemo(
    () => (x: number, z: number) => {
      // the firing position on the knoll: grass flattened/short where they lie (else 1.8 m grass hides a prone man entirely)
      const dB = Math.hypot(x - L.B[0], z - L.B[1]);
      const base = 0.3 + 0.7 * Math.min(1, Math.max(0, (dB - 14) / 8));
      // grass parted / bent low just in front of each face (they watch through it)
      for (const m of L.men) {
        const fx = m.head[0] + L.d[0] * 0.9, fz = m.head[2] + L.d[1] * 0.9;
        const dd = Math.hypot(x - fx, z - fz);
        if (dd < 1.5) return Math.min(base, 0.2 + 0.4 * (dd / 1.5));
      }
      return base;
    },
    [L],
  );
  // head turn: from the road below to the column head (west) and partly back, each blended over ≥ 0.6 s (Firing/pose rules)
  const tl = t - R19_WIN.slope[0];
  const S = columnS(t);
  const head = r.road.at(S[2]);
  const below: V3 = [roadPt[0], roadPt[1] + 1, roadPt[2]];
  const turnK = ease(Math.min(1, Math.max(0, (tl - 3.0) / 0.9)));
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-720, -2380, -180, -1720]} cell={2} />
      <R19Trees r={r} area={[-1400, -3400, 600, -1000]} count={700} seed={7} />
      <Grass r={r} cam={camA} look={look2} half={1.0} seed={5} exclude={exclude} heightK={heightK} rings={SLOPE_RINGS} />
      {L.men.map((m, i) => {
        // assistant (2): the head turn to the column head (blended over 0.9 s); rifleman 3 half of it; gunner (1) sights along
        // the gun at the column, the aim point creeping slowly with the passing trucks (small adjustments, not frozen)
        const lookPt = i === 2 ? lerp3(below, [head[0], head[1] + 1, head[2]], turnK) : lerp3(below, [head[0], head[1], head[2]], i === 3 ? turnK * 0.5 : 0);
        const mgAim: V3 | undefined = i === 1 ? [below[0] - 6 + 4 * Math.sin(tl * 0.5), below[1] + 0.5, below[2] + 2 * Math.sin(tl * 0.37)] : undefined;
        return <ProneSoldier key={i} pos={m.pos} rotY={m.rot} t={t + i * 0.7} seed={m.seed} look={lookPt} lookK={0.75} ground={r.ground} mg={mgAim} />;
      })}
      <Column r={r} t={t} only={[6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23]} />
      <ColumnDust road={r.road} t={t} k={1.2} />
    </>
  );
};
const SLOPE_RINGS: Ring[] = [
  { r0: 0, r1: 28, density: 3.0, kind: "full" },
  { r0: 28, r1: 90, density: 0.9, kind: "mid", scale: 1.05 },
  { r0: 90, r1: 340, density: 0.2, kind: "far", scale: 1.3 },
];
export const R19Slope: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useClock(R19_WIN.slope[0]);
  const f = useCurrentFrame();
  const close = f >= 0;
  return (
    <Day
      dur={dur}
      t={t}
      look={{
        focus: close ? 1.4 : 9,
        aperture: close ? 0.12 : 0.05,
        sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 30, target: [KNOLL[0] + 8, 450, KNOLL[1] + 64] },
      }}
    >
      <SlopeSet dur={dur} />
    </Day>
  );
};

// =====================================================================================================================
// 4. R19Turn — from the slope west of the knoll, long lens: the head of the column halts and bunches up (no damage yet), dust settles.
// closer and lower (QA r1: vehicles 1–2 %): on the low rise north-east of the head of the column, ~250 m, long lens
const TURN_CAM: [number, number] = [-922, -1792];
const TurnSet: React.FC<{ dur: number }> = ({ dur }) => {
  const r = useR19();
  const t = useClock(R19_WIN.turn[0]);
  const pose = useMemo(() => {
    const c: V3 = [TURN_CAM[0], r.ground(TURN_CAM[0], TURN_CAM[1]) + 5.5, TURN_CAM[1]];
    return (f: number): CamPose => {
      const k = ease(Math.min(1, f / (dur - 1)));
      const S = columnS(R19_WIN.turn[0] + f / 30);
      const a = r.road.at(S[1]), b = r.road.at(S[4] - 4);
      return { pos: [c[0] + 1.5 * k, c[1], c[2]], look: [(a[0] * 0.55 + b[0] * 0.45), a[1] + 2.5, (a[2] * 0.55 + b[2] * 0.45)], fov: 13 - 0.6 * k };
    };
  }, [r, dur]);
  const look2: [number, number] = [-1110, -1625];
  const exclude = useMemo(() => (x: number, z: number) => Math.hypot(x - TURN_CAM[0], z - TURN_CAM[1]) < 1.0, []);
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-1420, -2160, -940, -1480]} cell={2.5} />
      <R19Trees r={r} area={[-2400, -2400, -200, -600]} count={700} seed={11} avoid={TURN_AVOID} />
      <Grass r={r} cam={TURN_CAM} look={look2} half={0.32} seed={8} exclude={exclude} rings={TURN_RINGS} />
      <Column r={r} t={t} only={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} />
      <ColumnDust road={r.road} t={t} k={1.3} only={[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]} />
    </>
  );
};
// keep the line of sight from the rise to the head of the column clear of trees
const TURN_AVOID: [number, number, number][] = [[-1230, -1930, 140], [-1180, -1780, 140], [-1140, -1650, 120]];
const TURN_RINGS: Ring[] = [
  { r0: 0, r1: 40, density: 3.0, kind: "full" },
  { r0: 40, r1: 160, density: 1.0, kind: "mid", scale: 1.05 },
  { r0: 160, r1: 470, density: 0.45, kind: "far", scale: 1.25 },
];
export const R19Turn: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useClock(R19_WIN.turn[0]);
  return (
    <Day dur={dur} t={t} look={{ focus: 440, aperture: 0.02, sun: { pos: [SUN_DIR[0] * 600, SUN_DIR[1] * 600, SUN_DIR[2] * 600], color: "#FFF3E0", intensity: 3.6, shadow: 110, target: [-1110, 417, -1630] } }}>
      <TurnSet dur={dur} />
    </Day>
  );
};

// =====================================================================================================================
// 5. R19Ambush — far wide from the south (~1.7 km), crane up: fire from the north slopes onto the halted column (no person shown).
const AMB_CAM: [number, number] = [-700, -640];
const AMB_LOOK: [number, number] = [-790, -1900];
const AMB_RINGS: Ring[] = [{ r0: 120, r1: 1250, density: 0.045, kind: "far", scale: 1.9 }];
/** fire plan: positions on the north slopes (U-R19-9), aim points beside the halted vehicles; times illustrative */
const firePlan = (r: R19) => {
  const S = columnS(31);
  const at = (i: number, dy = 1.2): V3 => {
    const p = r.road.at(S[i]);
    return [p[0], p[1] + dy, p[2]];
  };
  const g = (x: number, z: number, dy = 0.6): V3 => [x, r.ground(x, z) + dy, z];
  const guns: MG[] = [
    { at: g(-386, -2150), aim: [at(19), at(21), at(22)], burst0: T_FIRE + 0.1, seed: 1 },
    { at: g(-560, -2236), aim: [at(16), at(14), at(17)], burst0: T_FIRE + 0.5, seed: 2 },
    { at: g(-868, -2330), aim: [at(9), at(7), at(10)], burst0: T_FIRE + 0.9, seed: 3 },
    { at: g(-1118, -2290), aim: [at(3), at(4), at(1)], burst0: T_FIRE + 0.7, seed: 4 },
    { at: g(-238, -2272), aim: [at(23), at(22)], burst0: T_FIRE + 1.6, seed: 5 },
  ];
  const bursts: Burst[] = [];
  for (let k = 0; k < 16; k++) {
    const h = (n: number) => {
      const x = Math.sin(k * 127.1 + n * 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    const i = 1 + Math.floor(h(1) * 22);
    const p = r.road.at(S[i] + (h(2) - 0.5) * 20);
    const side = (h(3) < 0.55 ? -1 : 1) * (7 + h(4) * 26);
    const a = r.road.at(S[i] - 2), b = r.road.at(S[i] + 2);
    const tx = b[0] - a[0], tz = b[2] - a[2], L = Math.hypot(tx, tz);
    const x = p[0] + (tz / L) * side, z = p[2] + (-tx / L) * side;
    bursts.push({ at: [x, r.ground(x, z), z], t0: T_FIRE + 0.4 + k * 0.38 + h(5) * 0.3, size: 2.1 + h(6) * 0.8, seed: 10 + k });
  }
  const bb: Backblast[] = [
    { at: g(-470, -2196, 0.4), dir: [-150, -20, 400], t0: 31.5, hit: at(16, 0) },
    { at: g(-760, -2302, 0.4), dir: [-110, -20, 600], t0: 33.0, hit: at(9, 0) },
  ];
  for (const s of bb) bursts.push({ at: [s.hit[0] + 6, s.hit[1], s.hit[2] - 9], t0: s.t0 + 1.2, size: 1.4, seed: 90 + Math.round(s.t0) });
  return { guns, bursts, bb };
};
const AmbushSet: React.FC<{ dur: number }> = ({ dur }) => {
  const r = useR19();
  const t = useClock(R19_WIN.ambush[0]);
  const plan = useMemo(() => firePlan(r), [r]);
  const pose = useMemo(() => {
    const g0 = r.ground(AMB_CAM[0], AMB_CAM[1]);
    return (f: number): CamPose => {
      const k = ease(Math.min(1, f / (dur - 1)));
      return { pos: [AMB_CAM[0], g0 + 60 + 90 * k, AMB_CAM[1] - 30 * k], look: [-790, 452 - 10 * k, -1900], fov: 14 };
    };
  }, [r, dur]);
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-1420, -2520, -140, -1450]} cell={4} />
      <R19Trees r={r} area={[-2300, -3600, 800, -600]} count={1300} seed={13} />
      <Column r={r} t={t} />
      <ColumnDust road={r.road} t={t} k={1.3} />
      <DustBursts bursts={plan.bursts} t={t} />
      <Backblasts shots={plan.bb} t={t} />
      <Tracers guns={plan.guns} t={t} width={1.3} len={42} flash={1.8} />
      <Grass r={r} cam={AMB_CAM} look={AMB_LOOK} half={0.3} seed={14} rings={AMB_RINGS} shadows={false} />
    </>
  );
};
export const R19Ambush: React.FC<{ dur: number }> = ({ dur }) => {
  const t = useClock(R19_WIN.ambush[0]);
  return (
    <Day dur={dur} t={t} look={{ sun: { pos: [SUN_DIR[0] * 3000, SUN_DIR[1] * 3000, SUN_DIR[2] * 3000], color: "#FFF3E0", intensity: 3.6, shadow: 520, target: [-760, 430, -1760] }, ink: 0.04 }}>
      <AmbushSet dur={dur} />
    </Day>
  );
};


// ---------------------------------------------------------------------------------------------------------------
// Lab-only check (not a shot): the R19Side set at its own clock, camera in the passenger seat of truck 3 looking at the driver's
// hands on the rim (R1 gate: hands ON the anchors).
const HandsSet: React.FC<{ dur: number; unit?: number; outside?: boolean }> = ({ unit = 3, outside = false }) => {
  const r = useR19();
  const t = useClock(R19_WIN.side[0] + 1.5);
  const pose = useMemo(() => (f: number): CamPose => {
    const S = columnS(R19_WIN.side[0] + 1.5 + f / 30);
    const jeep = COLUMN[unit] === "jeep";
    const P = jeep ? placeOnRoad(r.road, S[unit], JEEP.a, JEEP.b) : placeOnRoad(r.road, S[unit], TRUCK.a, TRUCK.b);
    const W = (x: number, y: number, z: number): V3 => {
      const c = Math.cos(P.yaw), sn = Math.sin(P.yaw);
      return [P.pos[0] + x * c + z * sn, P.pos[1] + y, P.pos[2] - x * sn + z * c];
    };
    if (outside) return unit === 4 ? { pos: W(-9, 2.4, 1), look: W(0, 1.0, -4.5), fov: 44 } : { pos: W(-5.5, 2.4, 7.5), look: W(0, 1.3, -0.5), fov: 40 };
    return jeep ? { pos: W(-0.7, 1.45, 0.95), look: W(0.3, 1.0, 0.2), fov: 48 } : { pos: W(-0.75, 2.15, 1.45), look: W(0.45, 1.75, 1.0), fov: 48 };
  }, [r, unit, outside]);
  return (
    <>
      <ShotCam pose={pose} />
      <R19Ground r={r} near={[-1140, -1790, -880, -1520]} cell={1.25} />
      <Column r={r} t={t} drivers={[unit]} only={outside ? [unit - 1, unit] : [unit]} />
    </>
  );
};
export const R19HandsJeep: React.FC<{ dur: number }> = ({ dur }) => (
  <Day dur={dur} t={R19_WIN.side[0]} tag={false} look={{ focus: 1, aperture: 0, sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 20, target: [-1030, 418, -1640] } }}>
    <HandsSet dur={dur} unit={2} />
  </Day>
);
export const R19VehCheck: React.FC<{ dur: number }> = ({ dur }) => (
  <Day dur={dur} t={R19_WIN.side[0]} tag={false} look={{ sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 25, target: [-1000, 418, -1650] } }}>
    <HandsSet dur={dur} unit={3} outside />
  </Day>
);
export const R19GunCheck: React.FC<{ dur: number }> = ({ dur }) => (
  <Day dur={dur} t={R19_WIN.side[0]} tag={false} look={{ sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 25, target: [-960, 418, -1665] } }}>
    <HandsSet dur={dur} unit={4} outside />
  </Day>
);
export const R19HTCheck: React.FC<{ dur: number }> = ({ dur }) => (
  <Day dur={dur} t={R19_WIN.side[0]} tag={false} look={{ sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 25, target: [-890, 420, -1690] } }}>
    <HandsSet dur={dur} unit={6} outside />
  </Day>
);
export const R19HandsCheck: React.FC<{ dur: number }> = ({ dur }) => (
  <Day dur={dur} t={R19_WIN.side[0]} tag={false} look={{ focus: 1, aperture: 0, sun: { pos: [SUN_DIR[0] * 300, SUN_DIR[1] * 300, SUN_DIR[2] * 300], color: "#FFF3E0", intensity: 3.6, shadow: 20, target: [-1005, 418, -1650] } }}>
    <HandsSet dur={dur} />
  </Day>
);

export const R19_SHOTS: Record<string, { C: React.FC<{ dur: number }>; dur: number }> = {
  R19Wide: { C: R19Wide, dur: 147 },
  R19Side: { C: R19Side, dur: 90 },
  R19Slope: { C: R19Slope, dur: 162 },
  R19Turn: { C: R19Turn, dur: 126 },
  R19Ambush: { C: R19Ambush, dur: 99 },
  R19HandsCheck: { C: R19HandsCheck, dur: 30 },
  R19HandsJeep: { C: R19HandsJeep, dur: 30 },
  R19VehCheck: { C: R19VehCheck, dur: 30 },
  R19GunCheck: { C: R19GunCheck, dur: 30 },
  R19HTCheck: { C: R19HTCheck, dur: 30 },
};
