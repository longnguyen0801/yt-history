// Builder B, group 1: Operation Castor, 20 Nov 1953 (b03 Part 1 shots #16–#19, #21).
// Sources: W1 (Castor 20/11/1953, 6e BPC on DZ Natacha, drop ~10:30–10:45), W1+ (Peccavet JM 20/11/1953: 70 Dakota +
// 10 C-119 gathered in Hanoi; "Les 33 Dakota du 6e BPC arrivent par le nord"; "s'enfoncés dans les hautes herbes à
// éléphants"; that evening "les hommes s'enterrent et essaient de se réchauffer"; photo caption "Terrain d'aviation avant
// aménagement"), G7 (strip 1,150 × 30 m covered in PSP, JM 25/11/1953), U1 (paratroopers: lizard camo, M1 helmet / bush
// hat), U5 (MAS-36). No casualties, no fighting at the drop (not needed for these lines), no flags, no text in frame.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useFrame } from "@react-three/fiber";
import { Stage, CamKeys, Look, V3 } from "../../../../components/battle3d/Stage";
import { C47 } from "../../../../components/battle3d/kit";
import { Trooper, gaitTime, faceZ, ikArm, orientHand, curlFingers, boneLocal } from "../../../../components/battle3d/troops";
import { fistCentre, shoulderTop, LiveRope } from "../../../../components/battle3d/kit2";
import { InstancedGlb } from "../../../../components/battle3d/dem";
import { useQuality } from "../../../../components/battle3d/quality";
import { fbm, rng, skyTex, smooth } from "../../../../components/battle3d/tex";
import { useDbpDem } from "../../../b01/demo/DemValley";
import { lookDem, lookClose } from "../../../b01/demo/DbpDemo";
import { TEX, M } from "../../../b01/demo/sets3d";
import { kneelT } from "../../../b01/demo/sets3d2";
import { ValleyHi, ParaJumper, jumpState, ElephantGrass, PspPlate, gripPose, scatter, ease, lerp, clamp01, confluence, Pt , StableSplat } from "./setsB";



// The valley seen from the air on 20/11/1953 (morning): 30 m crop near, prototype DEM far (setsB ValleyHi).
const ValleyAir: React.FC = () => <ValleyHi />;

/** morning of 20/11 (drop 10:30–10:45): sun in the south-east, ~40° up; daytime caps (Fix round 6) */
const lookMorningAir = (o: Partial<Look> = {}): Look => ({
  ...lookDem(),
  sky: skyTex("#5E80A2", "#A9B5B6", "#CACBC2"),
  sun: { pos: [5200, 4800, 3800], color: "#FFE7C4", intensity: 3.0, shadow: 2400 },
  hemi: { sky: "#E6E3D6", ground: "#55667A", intensity: 1.05 },
  fogDensity: 0.000042,
  fog: "#CFD3CE",
  bloom: 0.15,
  godRays: 0,
  exposure: 0.52,
  ...o,
});

// ---------------------------------------------------------------------------------------------
// #16 p1-castorFleet (52.25–55.60 s, 101 f): C-47 Dakotas come into the valley FROM THE NORTH (W1+ "arrivent par le
// nord"), cargo/jump door on the left (east) side open, real DEM. Camera flies abreast on the east side, a little above,
// looking south-south-west past the near aircraft into the basin. NEW camera (prototype has no air-to-air shot).
const FLEET_V = 58; // m/s (~113 kt), approximate drop speed
const FLEET_SLOTS: V3[] = [
  // [east offset, height offset, along-track offset (negative = behind)] — three vics in trail, approximate
  [0, 0, 0], [34, -3, -28], [-34, -3, -28],
  [10, 6, -150], [44, 3, -178], [-24, 3, -178],
  [-14, 12, -300], [20, 9, -328], [-48, 9, -328],
];
const FLEET0: V3 = [-720, 430, -5400];
const fleetAt = (i: number, t: number): V3 => [FLEET0[0] + FLEET_SLOTS[i][0], FLEET0[1] + FLEET_SLOTS[i][1] - t * 2.2, FLEET0[2] + FLEET_SLOTS[i][2] + t * FLEET_V];

export const ShotCastorFleet: React.FC<{ dur: number }> = ({ dur }) => {
  const d = dur / 30;
  // abreast of the east wingman of the lead vic (slot 1): 30 m east of it, 7 m up, 22 m behind its nose; moves with it
  // trailing above-behind the last vic on the east (door) side: the whole stream ahead, the basin beyond
  const near = (t: number): V3 => {
    const p = fleetAt(7, t);
    return [p[0] + 22, p[1] + 12, p[2] - 60];
  };
  const look = (t: number): V3 => {
    const p = fleetAt(0, t);
    return [p[0] - 30, p[1] - 70, p[2] + 380];
  };
  const cam: CamKeys = { from: near(0), to: near(d), lookFrom: look(0), lookTo: look(d), fov: 46, fovTo: 44, sway: 0.6, ease: "linear", focus: 60, aperture: 0.04 };
  return (
    <AbsoluteFill>
      <Stage look={lookMorningAir({ near: 1, far: 70000, focus: 60, aperture: 0.04, ao: 0, inkFade: [200, 6000] })} cam={cam} dur={dur}>
        <FleetInner />
      </Stage>
    </AbsoluteFill>
  );
};
const FleetInner: React.FC = () => {
  const t = useTFrame();
  return (
    <group>
      <ValleyAir />
      {FLEET_SLOTS.map((_, i) => (
        // nose +x → rotY −π/2 points it south (+z); slight individual bank wobble
        <C47 key={i} pos={fleetAt(i, t)} rotY={-Math.PI / 2} bank={Math.sin(t * 0.9 + i * 1.7) * 0.025} prop={t * 22 + i} />
      ))}
    </group>
  );
};
const useTFrame = () => useCurrentT();
const useCurrentT = () => useCurrentFrame() / 30;

// ---------------------------------------------------------------------------------------------
// #17 p1-castorCanopies (55.60–58.50 s, 87 f): a stick leaves the door one after another, round personnel canopies
// open from streamers in turn (static line), gentle sway; nobody without a canopy (every figure shown is already
// under a streaming or open canopy). Camera in the air south-east of the drop line, looking north-west and down over
// the stick into the basin; the Dakota comes towards and past the camera. NEW camera and NEW prop (not `parachute.glb`).
const STICK = { x: -940, y: 330, zc: -1150, n: 10, every: 0.42, lastExit: 0.55, v: 55 };
const exitOf = (i: number) => {
  const te = STICK.lastExit - (STICK.n - 1 - i) * STICK.every; // exit time, shot clock (s)
  const zPlane = STICK.zc - 70 + STICK.v * (te - STICK.lastExit);
  return { te, door: [STICK.x + 1.2, STICK.y - 0.2, zPlane - 4.2] as V3 };
};
const planeZ = (t: number) => STICK.zc - 70 + STICK.v * (t - STICK.lastExit);

export const ShotCastorCanopies: React.FC<{ dur: number }> = ({ dur }) => {
  const C: V3 = [STICK.x + 17, STICK.y - 12, STICK.zc - 30];
  const L: V3 = [STICK.x - 14, STICK.y - 6, STICK.zc - 150];
  const cam: CamKeys = { from: C, to: [C[0] - 1, C[1] - 4, C[2] - 3], lookFrom: L, lookTo: [L[0] - 4, L[1] - 26, L[2] + 10], fov: 52, sway: 0.5, focus: 70, aperture: 0.05 };
  return (
    <AbsoluteFill>
      <Stage look={lookMorningAir({ near: 0.5, far: 70000, focus: 70, aperture: 0.05, ao: 0, inkFade: [120, 5000], exposure: 0.46 })} cam={cam} dur={dur}>
        <CanopiesInner />
      </Stage>
    </AbsoluteFill>
  );
};
const CanopiesInner: React.FC = () => {
  const t = useCurrentT();
  return (
    <group>
      <ValleyAir />
      <C47 pos={[STICK.x, STICK.y, planeZ(t)]} rotY={-Math.PI / 2} bank={Math.sin(t * 0.8) * 0.02} prop={t * 22} />
      {Array.from({ length: STICK.n }).map((_, i) => {
        const { te, door } = exitOf(i);
        const s = jumpState(door, [0, 0, STICK.v], t - te);
        if (!s.vis) return null;
        const age = t - te;
        const sw = smooth(1.6, 3.2, age);
        return (
          <ParaJumper
            key={i}
            pos={s.pos}
            open={s.open}
            dir={s.dir}
            swing={[Math.sin(age * 1.6 + i) * 0.09 * sw, Math.cos(age * 1.3 + i * 0.7) * 0.07 * sw]}
            rotY={0.6 + ((i * 1.37) % 1.2)}
            seed={2 * i + 1}
            t={age}
            arms={smooth(1.0, 1.6, age)}
          />
        );
      })}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// #18 p1-castorLand (58.50–61.45 s, 88 f): low in the elephant grass (W1+), one paratrooper lands and drops to his
// knees, his canopy collapses behind him (downwind); two more come down farther off and sink into the grass.
// Local frame: the DZ (Natacha, NW of the village; position approximate) at the origin; DEM backdrop flattened round it.
const DZ = { lon: 103.0045, lat: 21.3985 };
const WIND: V3 = [0.35, 0, -0.9]; // drift away from the camera (downwind = −z)

/** one landing: hanging under the canopy, touches down at `tl`, kneels; canopy drifts downwind, tilts and falls flat */
const Lander: React.FC<{ at: [number, number]; tl: number; t: number; seed: number; kneel?: boolean; rotY?: number; hide?: boolean }> = ({ at, tl, t, seed, kneel = true, rotY = 0, hide }) => {
  const a = t - tl; // seconds since touchdown (negative = still descending)
  const y = a < 0 ? -a * 4.6 : 0;
  const body = useRef<THREE.Group>(null);
  const k = 1 - smooth(0.05, 0.5, a); // hands on the risers
  const c = smooth(0.05, 1.5, a); // canopy collapse 0..1
  // canopy centre (local to the man): above him, then downwind and down to the grass
  const dw = new THREE.Vector3(...WIND).normalize();
  const cx = dw.x * 7.5 * c, cz = dw.z * 7.5 * c;
  const skirtY0 = confluence(1)[1] + 6.6;
  const cy = lerp(skirtY0 + y, 1.95, ease(c * 1.05));
  const tilt = 1.25 * Math.sin(Math.PI * Math.min(1, c * 0.95)) + 0.12 * c;
  const R = 3.6 * (1 - 0.4 * ease(c));
  const domeH = lerp(2.25, 0.22, ease(c));
  const tiltAxis = new THREE.Vector3(-dw.z, 0, dw.x).normalize();
  const qc = new THREE.Quaternion().setFromAxisAngle(tiltAxis, tilt);
  const pose = useMemo(() => gripRisers(k), [k]);
  const kt = kneel ? Math.min(0.95, Math.max(0, a) * 1.5) + Math.max(0, a - 0.7) * 0.15 : 0;
  return (
    <group position={[at[0], 0, at[1]]}>
      {/* canopy as a separate body once landed (descending: same geometry, upright) */}
      <CanopyMesh pos={[cx, cy, cz]} q={qc} R={R} domeH={domeH} />
      <SlackLines from={[cx, cy, cz]} q={qc} R={R} to={[0, a < 0 ? y + 2.5 : 1.35, a < 0 ? 0.04 : -0.15]} />
      {k > 0.5 ? (
        <group position={[0, y, 0]}>
          {([1, -1] as const).map((sd) => (
            <LiveRope key={sd} r={0.016} nodes={[confluence(sd), () => fistCentre(body.current, sd === 1 ? "l" : "r"), () => shoulderTop(body.current, sd === 1 ? "l" : "r", 0.03)]} />
          ))}
        </group>
      ) : null}
      {hide && a > 0.5 ? null : (
        <group ref={body} position={[0, y, 0]} rotation={[0, rotY, 0]}>
          <Trooper side="french" pos={[0, 0, 0]} clip={kneel ? "Fixing_Kneeling" : "Idle_Loop"} t={kneel ? kt : t * 0.6} clipB="Idle_Loop" blend={kneel ? 1 - smooth(0, 0.22, a) : 1} seed={seed} customPose={pose} />
        </group>
      )}
    </group>
  );
};
const gripRisers = (k: number) => {
  // same grip as ParaJumper (fists on the risers above the shoulders), fading out after touchdown
  return (o: THREE.Object3D) => {
    if (k <= 0) return;
    risers(o, k);
  };
};
const risers = (o: THREE.Object3D, k: number) => {
  o.updateWorldMatrix(true, true);
  const X = new THREE.Vector3(1, 0, 0), F = new THREE.Vector3(0, 0, 1);
  for (const s of ["r", "l"] as const) {
    const sg = s === "l" ? 1 : -1;
    const sh = boneLocal(o, `upperarm_${s}`);
    const hand = boneLocal(o, `hand_${s}`);
    const fist = new THREE.Vector3(sg * 0.2, sh.y + 0.47, 0.07);
    const inward = X.clone().multiplyScalar(-sg);
    const wrist = fist.clone().addScaledVector(inward, -0.075).addScaledVector(F, 0.03);
    ikArm(o, s, hand.clone().lerp(wrist, k).toArray() as V3, sh.clone().add(new THREE.Vector3(sg * 0.55, -0.15, 0.15)).toArray() as V3, 0);
    if (k > 0.5) {
      orientHand(o, s, inward, new THREE.Vector3(0, -0.3, -1).normalize());
      curlFingers(o, s, 1);
    }
  }
};

const useCanopyGeoLocal = () =>
  useMemo(() => {
    const G = 24, S = G * 4, RINGS = 10;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const base = new THREE.Color("#C9BFA0");
    for (let j = 0; j <= RINGS; j++) {
      const u = j / RINGS, a = 0.09 + u * (Math.PI / 2 - 0.09);
      for (let i = 0; i <= S; i++) {
        const th = (i / S) * Math.PI * 2, g = (((th * G) / (Math.PI * 2)) % 1 + 1) % 1, b = Math.sin(Math.PI * g);
        const wr = 1 + 0.05 * b * Math.sin(a) + 0.06 * Math.sin(th * 3 + u * 4) * u; // crumple when collapsing (scaled flat)
        pos.push(Math.sin(a) * wr * Math.cos(th), 0.62 * Math.cos(a) - 0.05 * b * u ** 5, Math.sin(a) * wr * Math.sin(th));
        const c = base.clone().multiplyScalar((g < 0.05 || g > 0.95 ? 0.8 : 1) * (Math.floor((th * G) / (Math.PI * 2)) % 2 ? 1.03 : 0.97) * (0.9 + 0.1 * u));
        col.push(c.r, c.g, c.b);
      }
    }
    for (let j = 0; j < RINGS; j++)
      for (let i = 0; i < S; i++) {
        const a = j * (S + 1) + i, b = a + S + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }, []);
const CanopyMesh: React.FC<{ pos: V3; q: THREE.Quaternion; R: number; domeH: number }> = ({ pos, q, R, domeH }) => {
  const geo = useCanopyGeoLocal();
  return (
    <group position={pos} quaternion={q}>
      <mesh geometry={geo} scale={[R, domeH / 0.62, R]} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.92} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};
/** suspension lines from the canopy skirt (canopy frame) to a gathering point at the man's shoulders (straight lines) */
const SlackLines: React.FC<{ from: V3; q: THREE.Quaternion; R: number; to: V3 }> = ({ from, q, R, to }) => {
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(24 * 6), 3));
    return g;
  }, []);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let k = 0; k < 24; k++) {
    const th = (k / 24) * Math.PI * 2;
    const v = new THREE.Vector3(Math.cos(th) * R, -0.05, Math.sin(th) * R).applyQuaternion(q).add(new THREE.Vector3(...from));
    p.setXYZ(k * 2, v.x, v.y, v.z);
    p.setXYZ(k * 2 + 1, to[0] + (Math.cos(th) > 0 ? 0.2 : -0.2), to[1], to[2]);
  }
  p.needsUpdate = true;
  geo.computeBoundingSphere();
  return (
    <lineSegments geometry={geo}>
      <lineBasicMaterial color="#4A453A" transparent opacity={0.45} />
    </lineSegments>
  );
};

/** DZ near set: flat field of elephant grass with the real DEM hills behind (flattened under the near set) */
const DZ_GRASS: [number, number, number, number] = [-24, -48, 30, 22];
const DzSet: React.FC<{ t: number; clearings: [number, number, number, number][]; grassArea?: [number, number, number, number]; grassN?: number; trampled?: (x: number, z: number) => number; children?: React.ReactNode; demY?: number }> = ({
  t,
  clearings,
  grassArea = DZ_GRASS,
  grassN = 14000,
  trampled,
  children,
  demY = -1.2,
}) => {
  const dem = useDbpDem();
  const q = useQuality();
  const [dx, dz] = dem.toLocal(DZ.lon, DZ.lat);
  const [tx, tz] = dem.toLocal(TOWN_LL.lon, TOWN_LL.lat);
  const dzRel: [number, number] = [dx - tx, dz - tz];
  const fieldH = useMemo(() => (x: number, z: number) => (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 0.5, []);
  const grass = useMemo(() => {
    // clump sizes: 1 = full height (~2.2–2.6 m); clearings [x, z, r, scale] flatten or open the grass (trampled by the canopy)
    const pts = scatter(Math.round(grassN * q.trees), grassArea, fieldH, () => true, 41, 0.85, 1.2);
    return pts.map((p) => {
      let s = p.s;
      for (const [cx, cz, r, sc] of clearings) {
        const k = smooth(r * 0.6, r, Math.hypot(p.x - cx, p.z - cz));
        s *= sc + (1 - sc) * k;
      }
      if (trampled) s *= trampled(p.x, p.z);
      return { ...p, s };
    }).filter((p) => p.s > 0.08);
  }, [q.trees, grassArea, grassN, clearings, trampled, fieldH]);
  const far = useMemo(() => {
    const [a0, b0, a1, b1] = grassArea;
    return scatter(Math.round(9000 * q.trees), [-110, -140, 110, 60], fieldH, (x, z) => !(x > a0 + 3 && x < a1 - 3 && z > b0 + 3 && z < b1 - 3), 43, 1.0, 1.35);
  }, [q.trees, grassArea, fieldH]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.17, 0.35, 0.2 + fbm(x * 0.04, z * 0.04, 2) * 0.08), []);
  const splat = useMemo(() => (): [number, number, number] => [0.85, 0.15, 0], []);
  return (
    <group>
      <StableSplat fn={fieldH} size={[260, 260]} center={[0, -40]} segs={q.name === "high" ? [130, 130] : [70, 70]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 2.5} />
      <group position={[-dzRel[0], demY, -dzRel[1]]}>
        <ValleyHi flatAt={[dzRel[0], dzRel[1], 160]} sink={1.3} crowns={60000} crownArea={[-8000, -9000, 6000, 4000]} />
      </group>
      <ElephantGrass points={grass} t={t} height={2.3} />
      <ElephantGrass points={far} t={t} height={2.4} seed={5} shadows={false} />
      {children}
    </group>
  );
};

/** late-morning light on the DZ (W1: drop 10:30–10:45) */
const lookDz = (o: Partial<Look> = {}): Look =>
  lookClose({
    sky: skyTex("#45709C", "#8AA2B6", "#B9C2C2"),
    far: 40000,
    fogDensity: 0.00006,
    fog: "#CBD3D3",
    sun: { pos: [120, 130, 80], color: "#FFE7C4", intensity: 2.7, shadow: 40, target: [0, 0, -8] },
    hemi: { sky: "#E6E2D2", ground: "#55667A", intensity: 0.7 },
    godRays: 0,
    bloom: 0.15,
    exposure: 0.6,
    ...o,
  });

export const ShotCastorLand: React.FC<{ dur: number }> = ({ dur }) => {
  // camera low (1.45 m) in the grass, 15 m south-south-east of the hero, looking up a little: grass tips cross the lower
  // frame, the hero lands in a patch his canopy has trampled, sky and the far ridge above
  const cam: CamKeys = { from: [2.6, 1.7, 9.2], to: [2.3, 1.62, 8.3], lookFrom: [-0.3, 3.7, -1], lookTo: [-0.2, 1.45, -1.5], fov: 46, sway: 0.25, focus: 9.5, aperture: 0.3, ease: "inout" };
  return (
    <AbsoluteFill>
      <Stage look={lookDz({ focus: 9.5, aperture: 0.3, inkFade: [30, 500], exposure: 0.42 })} cam={cam} dur={dur}>
        <LandInner />
      </Stage>
    </AbsoluteFill>
  );
};
const LAND_CLEAR: [number, number, number, number][] = [
  [0, -1, 3.4, 0.32], // hero's landing patch (flattened)
  // a lane of trampled/low grass from the camera to him so the kneeling man reads (the sides stay tall: framing)
  [0.6, 1.8, 1.6, 0.28],
  [1.1, 4.0, 1.5, 0.3],
  [1.7, 6.2, 1.4, 0.32],
  [2.3, 8.6, 1.2, 0.2], // keep blades off the lens
];
const LandInner: React.FC = () => {
  const t = useCurrentT();
  return (
    <DzSet t={t} clearings={LAND_CLEAR}>
      <Lander at={[0, -1]} tl={0.95} t={t} seed={3} rotY={0.5} />
      <Lander at={[-24, -30]} tl={1.9} t={t} seed={5} kneel={false} hide rotY={0.2} />
      <Lander at={[17, -44]} tl={2.6} t={t} seed={7} kneel={false} hide rotY={-0.4} />
    </DzSet>
  );
};

// ---------------------------------------------------------------------------------------------
// #19 p1-pspLay (61.45–65.47 s, 121 f): high oblique over the strip; pairs of paratroopers carry perforated steel
// plates crosswise from the stacks and lay them in the next row; one man kneels at the edge fitting the joints.
// G7 (strip covered in PSP, JM 25/11/1953), W1+ ("terrain d'aviation avant aménagement" on 20/11). Hands: IK on anchors
// at the plate ends; the plate itself is then placed between the two REAL fists each frame (R1: it cannot float).
// Frame mostly ground, no sky. NEW set and camera.
const ROW_Z = -0.19;
type PairPlan = { xc: number; t0: number; zs: number; seed: number };
const PAIRS: PairPlan[] = [
  { xc: -7.6, t0: -5.1, zs: -6.5, seed: 11 },
  { xc: -4.5, t0: -3.4, zs: -6.2, seed: 13 },
  { xc: -1.4, t0: -1.6, zs: -6.8, seed: 15 },
  { xc: 1.7, t0: 0.2, zs: -6.4, seed: 17 },
];
const CARRY_Y = 0.9, SPEED = 1.0, LOWER = 0.9, RELEASE_Y = 0.36;
const pairState = (p: PairPlan, t: number) => {
  const tw = (ROW_Z - 0.55 - p.zs) / SPEED; // walk time to the edge (they stop 0.55 m short of the row centre)
  const a = t - p.t0;
  if (a < tw) return { phase: "walk" as const, z: p.zs + a * SPEED, y: CARRY_Y, k: 0, dist: a * SPEED, rel: 0 };
  const b = a - tw;
  const z = ROW_Z - 0.55;
  if (b < LOWER) return { phase: "lower" as const, z, y: lerp(CARRY_Y, RELEASE_Y, ease(b / LOWER)), k: ease(b / 0.6), dist: tw * SPEED, rel: 0 };
  const c = b - LOWER;
  return { phase: "after" as const, z, y: Math.max(0.03, RELEASE_Y - 0.5 * 9.8 * Math.min(c, 0.25) ** 2 * 1.0), k: 1 - ease(c / 0.7), dist: tw * SPEED, rel: c };
};
const PlatePair: React.FC<{ p: PairPlan; t: number }> = ({ p, t }) => {
  const s = pairState(p, t);
  const aRef = useRef<THREE.Object3D>(null), bRef = useRef<THREE.Object3D>(null);
  const manA = useRef<THREE.Group>(null), manB = useRef<THREE.Group>(null);
  const plate = useRef<THREE.Group>(null);
  const hold = s.phase !== "after" || s.rel < 0.12;
  // man A at +x end (plate to his right: right hand), man B at −x end (left hand); both face +z (towards the edge)
  const half = 1.5;
  const crouch = s.phase === "walk" ? 0 : s.k;
  const lean = 0.08 + 0.5 * crouch;
  const pA = useMemo(() => gripPose({ r: aRef }, 1, { r: [-0.55, -0.55, 0.15] }), []);
  const pB = useMemo(() => gripPose({ l: bRef }, 1, { l: [0.55, -0.55, 0.15] }), []);
  const walking = s.phase === "walk";
  const clip = walking ? "Walk_Loop" : "Idle_Loop";
  const tt = walking ? gaitTime("Walk_Loop", s.dist) : 1 + t * 0.5;
  useFrame(() => {
    // the plate rides between the two real fists (both hands on its ends)
    const g = plate.current;
    if (!g || !hold) return;
    const fa = fistCentre(manA.current, "r"), fb = fistCentre(manB.current, "l");
    if (!fa || !fb) return;
    const m = fa.clone().add(fb).multiplyScalar(0.5);
    const par = g.parent!;
    par.updateWorldMatrix(true, false);
    const ml = par.worldToLocal(m.clone());
    g.position.set(ml.x, ml.y - 0.035, ml.z);
    const dv = fa.clone().sub(fb);
    g.rotation.set(0, 0, Math.atan2(dv.y, Math.hypot(dv.x, dv.z)));
  }, -1);
  return (
    <group>
      <object3D ref={aRef} position={[p.xc + half, s.y, s.z + 0.06]} />
      <object3D ref={bRef} position={[p.xc - half, s.y, s.z + 0.06]} />
      <group ref={manA}>
        <Trooper side="french" pos={[p.xc + half + 0.3, 0, s.z]} rotY={0} clip={clip} clipB="Crouch_Idle_Loop" blend={crouch * 0.85} t={tt} seed={p.seed} lean={lean} customPose={pA} kit={false} />
      </group>
      <group ref={manB}>
        <Trooper side="french" pos={[p.xc - half - 0.3, 0, s.z]} rotY={0} clip={clip} clipB="Crouch_Idle_Loop" blend={crouch * 0.85} t={tt + 0.4} seed={p.seed + 1} lean={lean} customPose={pB} kit={false} />
      </group>
      {hold ? (
        <group ref={plate} position={[p.xc, s.y - 0.03, s.z + 0.06]}>
          <PspPlate />
        </group>
      ) : (
        <PspPlate pos={[p.xc, s.y, ROW_Z]} />
      )}
    </group>
  );
};

/** laid PSP: one plane per block of rows, the same hole pattern as the single plates (alpha), earth seen through holes */
const LaidPsp: React.FC<{ z0: number; z1: number; x0: number; x1: number }> = ({ z0, z1, x0, x1 }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 128;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 1024, 128);
    g.fillStyle = "#000";
    for (let i = 0; i < 29; i++)
      for (let j = 0; j < 3; j++) {
        g.beginPath();
        g.ellipse(22 + i * 34.5, 24 + j * 40, 11, 13, 0, 0, Math.PI * 2);
        g.fill();
      }
    g.fillRect(0, 0, 1024, 3); // joint line between rows
    const tx = new THREE.CanvasTexture(c);
    tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
    tx.repeat.set((x1 - x0) / 3.05, (z1 - z0) / 0.38);
    tx.anisotropy = 8;
    return tx;
  }, [x0, x1, z0, z1]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(x0 + x1) / 2, 0.03, (z0 + z1) / 2]} receiveShadow>
      <planeGeometry args={[x1 - x0, z1 - z0]} />
      <meshStandardMaterial color="#6F6C62" alphaMap={tex} alphaTest={0.5} roughness={0.7} metalness={0.35} side={THREE.DoubleSide} />
    </mesh>
  );
};

const StripSet: React.FC<{ t: number }> = ({ t }) => {
  const q = useQuality();
  const h = useMemo(() => (x: number, z: number) => (Math.abs(x) < 22 ? 0 : (fbm(x * 0.06, z * 0.06, 4) - 0.5) * 0.4 * smooth(22, 30, Math.abs(x))), []);
  const tint = useMemo(() => (x: number, z: number) => {
    const bare = 1 - smooth(16, 26, Math.abs(x));
    return new THREE.Color().setHSL(0.1 + 0.04 * (1 - bare), 0.25 + 0.05 * bare, 0.36 + fbm(x * 0.08, z * 0.08, 6) * 0.12);
  }, []);
  const splat = useMemo(() => (x: number): [number, number, number] => {
    const bare = 1 - smooth(16, 26, Math.abs(x));
    return [1 - bare, bare, 0];
  }, []);
  const grass = useMemo(() => scatter(Math.round(900 * q.trees), [-70, -60, 70, 50], h, (x) => Math.abs(x) > 27, 52, 0.7, 1.15), [q.trees, h]);
  const tufts = useMemo(() => scatter(Math.round(500 * q.trees), [-40, -40, 40, 40], h, (x) => Math.abs(x) > 17, 53, 0.7, 1.3), [q.trees, h]);
  // already laid rows (the strip grows towards −z), plus a half-laid row and the stacks waiting at the edge of the work
  const laidRow = [-13.6, -10.5, 4.8, 7.9, 11.0, -1.4 + 99];
  void laidRow;
  return (
    <group>
      <StableSplat fn={h} size={[160, 140]} center={[0, -5]} segs={q.name === "high" ? [160, 140] : [80, 70]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 2.5} />
      <LaidPsp z0={0} z1={34} x0={-15.25} x1={15.25} />
      {/* the current row: some plates already down at the +x end */}
      {[4.8, 7.85, 10.9, 13.95].map((x) => (
        <PspPlate key={x} pos={[x - 0.2, 0.03, ROW_Z]} />
      ))}
      {/* stacks of plates on the earth */}
      {[[-8, -8.5], [-2, -8.8], [4, -8.4], [9.5, -8.9]].map(([x, z], i) =>
        Array.from({ length: 7 + (i % 3) }).map((_, k) => <PspPlate key={i + "-" + k} pos={[x + (k % 2) * 0.05, 0.03 + k * 0.035, z + (k % 3) * 0.03]} rotY={(k % 2) * 0.02} />),
      )}
      {PAIRS.map((p, i) => (
        <PlatePair key={i} p={p} t={t} />
      ))}
      {/* a man kneeling at the joint of the laid edge, fitting the plates (hands at the plate edge) */}
      <Trooper side="french" pos={[9.4, 0, ROW_Z - 0.9]} rotY={0} clip="Fixing_Kneeling" t={kneelT(t, 0.3)} seed={21} kit={false} />
      <Trooper side="french" pos={[13.2, 0, ROW_Z - 1.0]} rotY={-0.3} clip="Fixing_Kneeling" t={kneelT(t, 0.75)} seed={24} kit={false} />
      {/* two men walking back to the stacks, empty-handed */}
      {[0, 1].map((i) => {
        const z = -1.6 - (t + 1.2 + i * 0.6) * 1.0;
        return <Trooper key={i} side="french" pos={[-11 + i * 1.6, 0, z]} rotY={Math.PI} clip="Walk_Loop" t={gaitTime("Walk_Loop", t + i)} seed={30 + i} kit={false} />;
      })}
      <ElephantGrass points={grass} t={t} height={2.2} shadows={false} />
      <InstancedGlb file={M("grass_tuft")} points={tufts} tint="#B8B590" />
    </group>
  );
};

/** high-noon-ish light, clear (G7 work days; no rain on these days in our sources: neutral daylight) */
const lookStrip = (): Look =>
  lookClose({
    sky: skyTex("#7C98B0", "#C6CBC6", "#E2DED0"),
    far: 3000,
    fogDensity: 0.0006,
    fog: "#D9D6CA",
    sun: { pos: [70, 150, 40], color: "#FFEBD0", intensity: 2.6, shadow: 40, target: [0, 0, -3] },
    hemi: { sky: "#E6E2D2", ground: "#5E6A72", intensity: 0.7 },
    godRays: 0,
    bloom: 0.12,
    focus: 26,
    aperture: 0.08,
    inkFade: [30, 300],
  });

export const ShotPspLay: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [14, 18, -16], to: [11.8, 17.2, -15.2], lookFrom: [-1.0, 0, -2.6], lookTo: [-2.2, 0, -2.0], fov: 31, sway: 0.25, focus: 26, aperture: 0.08 };
  return (
    <AbsoluteFill>
      <Stage look={lookStrip()} cam={cam} dur={dur}>
        <StripSet t={useCurrentT()} />
      </Stage>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------
// #21 p1-digIn (74.40–79.60 s, 156 f): dusk on 20/11, eye level. W1+: that evening "les hommes s'enterrent et essaient
// de se réchauffer". Digging TOOLS have no source row (R9) → OFF. What is shown instead: shallow holes already scraped
// out, men on their knees piling the loose earth into a lip WITH THEIR HANDS, one man standing in his hole with his
// MAS-36 laid over the lip watching the treeline (U5), canopies bundled on the grass; hills and dusk sky above.
const holeH = (x: number, z: number) => {
  let y = (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 0.4;
  for (const [hx, hz, r, d] of HOLES) {
    const q = Math.hypot(x - hx, (z - hz) * 1.25);
    y -= d * (1 - smooth(r * 0.55, r, q)); // pit
    y += 0.32 * Math.exp(-(((q - r * 1.15) / (r * 0.28)) ** 2)); // spoil lip
  }
  return y;
};
const HOLES: [number, number, number, number][] = [
  [0, 0, 0.85, 0.75],
  [3.0, -5.8, 0.8, 0.95],
  [-6.2, -5.5, 0.8, 0.6],
  [11, -9, 0.8, 0.7],
];
const DigSet: React.FC<{ t: number }> = ({ t }) => {
  const dem = useDbpDem();
  const q = useQuality();
  // DZ in town-relative coordinates (ValleyHi is centred on the town)
  const [dx, dz] = dem.toLocal(DZ.lon, DZ.lat);
  const [tx, tz] = dem.toLocal(TOWN_LL.lon, TOWN_LL.lat);
  const dzRel: [number, number] = [dx - tx, dz - tz];
  const tint = useMemo(() => (x: number, z: number) => {
    let earth = 0;
    for (const [hx, hz, r] of HOLES) earth = Math.max(earth, 1 - smooth(r * 1.1, r * 1.9, Math.hypot(x - hx, (z - hz) * 1.25)));
    return new THREE.Color().setHSL(0.1 + 0.06 * (1 - earth), 0.3, 0.26 + 0.06 * earth + fbm(x * 0.07, z * 0.07, 2) * 0.08);
  }, []);
  const splat = useMemo(() => (x: number, z: number): [number, number, number] => {
    let earth = 0;
    for (const [hx, hz, r] of HOLES) earth = Math.max(earth, 1 - smooth(r * 1.1, r * 1.9, Math.hypot(x - hx, (z - hz) * 1.25)));
    return [1 - earth, earth, 0];
  }, []);
  const grass = useMemo(() => {
    // the men have flattened the grass round the position; the wall of elephant grass starts ~12–18 m out
    const pts = scatter(Math.round(16000 * q.trees), [-70, -90, 70, 30], holeH, (x, z) => Math.hypot(x - 2, (z + 2) * 0.8) > 11 + fbm(x * 0.2, z * 0.2, 8) * 8, 44, 0.85, 1.2);
    return pts;
  }, [q.trees]);
  const tufts = useMemo(() => scatter(Math.round(1400 * q.trees), [-14, -16, 16, 10], holeH, (x, z) => HOLES.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r * 2.2), 45, 0.45, 0.85), [q.trees]);
  return (
    <group>
      <StableSplat fn={holeH} size={[90, 90]} center={[0, -20]} segs={q.name === "high" ? [300, 300] : [220, 220]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 2.5} />
      <group position={[-dzRel[0], 0, -dzRel[1]]}>
        <ValleyHi flatAt={[dzRel[0], dzRel[1], 70]} sink={2.5} crowns={60000} crownArea={[-8000, -9000, 6000, 4000]} />
      </group>
      <ElephantGrass points={grass} t={t * 0.6} height={2.3} gust={0.6} />
      <InstancedGlb file={M("grass_tuft")} points={tufts} tint="#D8CC98" />
      {/* on his knees at the west rim, facing the hole: pushing the loose spoil into a lip with his hands (no tools: R9) */}
      <Trooper side="french" pos={[-1.35, holeH(-1.35, 0), 0]} rotY={Math.PI / 2} clip="Fixing_Kneeling" t={kneelT(t, 0.1)} seed={7} />
      <Trooper side="french" pos={[-6.2, holeH(-6.2, -4.5), -4.5]} rotY={Math.PI + 0.3} clip="Fixing_Kneeling" t={kneelT(t, 0.6)} seed={9} />
      {/* standing in his hole, rifle over the lip, watching the treeline to the north (no firing) */}
      <Trooper side="french" pos={[3.0, -0.95, -5.8]} rotY={Math.PI * 0.92} clip="Idle_Loop" t={t * 0.5} seed={4} pose="aim" />
      {[0, 1].map((i) => {
        const z = -16 + (t + i * 0.7) * 0.95;
        return <Trooper key={i} side="french" pos={[-11 + i * 1.3, holeH(-11 + i * 1.3, z), z]} rotY={0.05} clip="Walk_Loop" t={gaitTime("Walk_Loop", (t + i) * 0.95)} seed={14 + i} />;
      })}
    </group>
  );
};
const TOWN_LL = { lon: 103.017, lat: 21.385 };

/** dusk 20/11: sun ~3° above the western ridges, warm; enough fill that the median stays ≥ 75 (R3/A2) */
const lookDusk = (): Look =>
  lookClose({
    sky: skyTex("#4A6A8E", "#C4977E", "#EDB98A"),
    far: 40000,
    fogDensity: 0.00011,
    fog: "#D8B79C",
    sun: { pos: [-130, 16, 70], color: "#FFB27A", intensity: 2.8, shadow: 30, target: [0, 0, -3] },
    hemi: { sky: "#B9A8A6", ground: "#4A5262", intensity: 0.7 },
    exposure: 0.8,
    godRays: 0,
    bloom: 0.15,
    focus: 9,
    aperture: 0.2,
    inkFade: [20, 400],
  });

export const ShotDigIn: React.FC<{ dur: number }> = ({ dur }) => {
  // eye level (1.6 m) 3/4 behind the kneeling man, looking north across the holes to the ridges; slow push
  const cam: CamKeys = { from: [1.9, 1.58, 4.6], to: [1.5, 1.55, 3.7], lookFrom: [-0.6, 1.0, -6], lookTo: [-0.3, 1.0, -6], fov: 44, sway: 0.3, focus: 4.2, aperture: 0.2 };
  return (
    <AbsoluteFill>
      <Stage look={lookDusk()} cam={cam} dur={dur}>
        <DigSet t={useCurrentT()} />
      </Stage>
    </AbsoluteFill>
  );
};

export { faceZ, rng, clamp01 };
export type { Pt };

// ---------------------------------------------------------------------------------------------
// Lab (not a plan shot): close-up check of the hanging paratrooper's hands on the risers (R1) and the canopy rigging.
export const LabJumper: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [1.1, 1.9, 2.6], to: [1.0, 1.9, 2.5], lookFrom: [0, 1.85, 0], fov: 40, sway: 0, focus: 2.8, aperture: 0.2 };
  return (
    <AbsoluteFill>
      <Stage look={lookDz({ far: 2000 })} cam={cam} dur={dur}>
        <ParaJumper pos={[0, 0, 0]} open={1} seed={3} t={useCurrentT()} arms={1} />
      </Stage>
    </AbsoluteFill>
  );
};
