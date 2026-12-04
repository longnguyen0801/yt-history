// b03 Part 3 · "Then people began to move" (segs 72–73): ONE mould for both directions (balance: same length, same camera
// language — low 3/4 from the shore side, eye height ~2 m, slow dolly — same number of figures, similar framing).
// Generic figures only (faces generic, no names); the composition adds "3D reconstruction · generic figures · not to scale".
// Sources: episodes/b03-geneva-1954/sources.md U-P3-1…20; coordinator rulings 4/12 (see docs/build-b03-p3-people.md).
//  - BoardSouth: Hải Phòng, Oct 1954 (U-P3-1, photo of LST-516): a U.S. Navy LST, bow doors open, ramp down onto a riveted
//    steel pontoon at the quay; evacuees in light tops, dark trousers, conical hats, mostly barefoot, with white cloth bags,
//    shoulder bundles, carrying poles with baskets, wooden boxes (U-P3-1/2) walking in single file up the ramp into the tank
//    deck; two sailors in white caps and khaki at the ramp (U-P3-1); a waiting crowd on the quay. NOT drawn: banner, hull
//    number "516", religious symbols (U-P3-4), guns.
//  - BoardNorth: Quy Nhơn roadstead, 1954–55 (U-P3-5): fighters in the 1954 People's Army kit (coordinator ruling, b01 U2),
//    packs, NO rifles, single file along a timber jetty and up a plank gangway onto a generic ship seen low and close (no
//    markings; the French landing-craft type is unsourced); a Victory-type ship (Kiliński, U-P3-7) anchored offshore as a
//    silhouette, no name/flag; a crowd seeing them off on the beach (U-P3-10, no flags, no banners, no gestures).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, Look, V3, CamKeys } from "../../../components/battle3d/Stage";
import { rng } from "../../../components/battle3d/tex";
import { SkyEnv } from "./river3d";
import { Folk, FolkKind, Load } from "./people/folk";
import { LST, LST_DECK_Y, ShipSide, SHIP_DECK, VictoryShip } from "./people/vessels";
import { Sea, Quay, Pontoon, Rope, Beach, Foam, FarShore, beachY } from "./people/harbour";

// ---------------------------------------------------------------- a single file along a smooth path (ground from a function)
type Ground = (x: number, z: number) => number;
type FileSpec = { path: [number, number][]; n: number; gap: number; speed: number; lead: number; kind: FolkKind; loads: Load[]; seed: number };
const File: React.FC<{ spec: FileSpec; ground: Ground; t: number }> = ({ spec, ground, t }) => {
  const curve = useMemo(() => new THREE.CatmullRomCurve3(spec.path.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "centripetal"), [spec]);
  const L = useMemo(() => curve.getLength(), [curve]);
  return (
    <group>
      {Array.from({ length: spec.n }, (_, i) => {
        // walker i: distance along the path; the lead walker starts `lead` m along, the rest `gap` m apart behind
        // fix r1 (walkers interpenetrating): fixed spacing ≥ gap (no per-walker speed), small lateral offset each
        const r = rng(spec.seed + i * 5)();
        const d = spec.lead - i * spec.gap - (i ? r * 0.3 : 0) + spec.speed * t;
        if (d < 0 || d > L - 0.5) return null;
        const u = d / L;
        const p0 = curve.getPointAt(u);
        const tan = curve.getTangentAt(u);
        const side = (r - 0.5) * 0.5 * Math.min(1, d / 3);
        const p = p0.clone().add(new THREE.Vector3(tan.z, 0, -tan.x).multiplyScalar(side));
        const seed = spec.seed + i * 7;
        return (
          <Folk
            key={seed}
            kind={spec.kind}
            seed={seed}
            load={spec.loads[i % spec.loads.length]}
            pos={[p.x, ground(p.x, p.z), p.z]}
            rotY={Math.atan2(tan.x, tan.z)}
            dist={d}
            t={t}
          />
        );
      })}
    </group>
  );
};
type Standing = { x: number; z: number; rot: number; kind: FolkKind; load: Load; seed: number; clip?: string };
const Group: React.FC<{ people: Standing[]; ground: Ground; t: number }> = ({ people, ground, t }) => (
  <group>
    {people.map((s) => (
      <Folk key={s.seed} kind={s.kind} seed={s.seed} load={s.load} pos={[s.x, ground(s.x, s.z), s.z]} rotY={s.rot} t={t} clip={s.clip} />
    ))}
  </group>
);
/** a loose crowd in an area, facing a point */
const crowd = (n: number, cx: number, cz: number, w: number, d: number, face: [number, number], kind: FolkKind, loads: Load[], seed: number, avoid: [number, number][] = []): Standing[] => {
  const av = new THREE.CatmullRomCurve3(avoid.map(([x, z]) => new THREE.Vector3(x, 0, z))).getSpacedPoints(avoid.length > 1 ? 200 : 0);
  const r = rng(seed);
  const out: Standing[] = [];
  let tries = 0;
  while (out.length < n && tries < 400) {
    tries++;
    const x = cx + (r() - 0.5) * w, z = cz + (r() - 0.5) * d;
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < 1.2)) continue;
    if (avoid.length > 1 && av.some((q) => Math.hypot(q.x - x, q.z - z) < 2.0)) continue;
    out.push({ x, z, rot: Math.atan2(face[0] - x, face[1] - z) + (r() - 0.5) * 0.5, kind, load: loads[out.length % loads.length], seed: seed + out.length * 13, clip: r() < 0.3 ? "Idle_Talking_Loop" : "Idle_Loop" });
  }
  return out;
};

// ---------------------------------------------------------------- light (day, readable: median luma ~85–110)
const SUN: V3 = (() => {
  const az = THREE.MathUtils.degToRad(150), al = THREE.MathUtils.degToRad(42);
  return [Math.sin(az) * Math.cos(al) * 400, Math.sin(al) * 400, -Math.cos(az) * Math.cos(al) * 400];
})();
const LOOK: Look = {
  bg: "#9AA6AC", fog: "#9CA8AE", fogDensity: 0.0013, near: 0.2, far: 6000,
  sun: { pos: SUN, color: "#FFF0DA", intensity: 3.2, shadow: 40 },
  hemi: { sky: "#B9C8D6", ground: "#6A6252", intensity: 0.85 }, ambient: 0.06, exposure: 0.42,
  focus: 12, aperture: 0, ink: 0.03, inkFade: [20, 150], ao: 0.35, vignette: 0.25, saturation: 0.92, bloom: 0.12, bloomThreshold: 1.3, godRays: 0,
  warm: "#F4E6CC", cool: "#30425A",
};

/** North: dark tunics on dark sand read darker than the South's light shirts: a touch more exposure (luma ≥ 85 on the close cut) */
const LOOK_N: Look = { ...LOOK, exposure: 0.47 };

// ---------------------------------------------------------------- SOUTH
// water y = 0; LST bow at x = 0 (hull to -x); pontoon x 2.5–9.5 (top 0.6); link span x 9.5–13; quay x > 13 (top 1.5)
const S_PONT = 0.6, S_QUAY = 1.5, RAMP_X = 6.6;
const groundSouth: Ground = (x, z) => {
  if (x < -0.25) return LST_DECK_Y;
  if (x < RAMP_X) return LST_DECK_Y + ((S_PONT - LST_DECK_Y) * (x + 0.25)) / (RAMP_X + 0.25);
  if (x < 9.5) return S_PONT;
  if (x < 13 && Math.abs(z) < 2) return S_PONT + ((S_QUAY - S_PONT) * (x - 9.5)) / 3.5;
  if (x < 13) return S_PONT;
  return S_QUAY;
};
const SOUTH_FILE: FileSpec = {
  path: [[44, 22], [33, 13], [24, 6.5], [17.5, 1.6], [12.5, 0.1], [8, 0], [3, 0], [-4, 0], [-30, 0]],
  n: 20, gap: 1.4, speed: 1.0, lead: 38, kind: "south", loads: ["sack", "pole", "shoulder", "box", "sack", "none", "pole", "sack"], seed: 101,
};
const SOUTH_PEOPLE: Standing[] = [
  { x: 5.2, z: 3.1, rot: -1.9, kind: "sailor", load: "none", seed: 901 },
  { x: 5.6, z: -3.0, rot: -0.9, kind: "sailor", load: "none", seed: 913, clip: "Idle_Talking_Loop" },
  ...crowd(10, 19, 11.5, 6.5, 5, [6, 2], "south", ["none", "sack", "shoulder", "box", "none", "sack"], 303, [[44, 22], [33, 13], [24, 6.5], [17.5, 1.6], [12.5, 0.1]]),
];
const SOUTH_CAM: CamKeys = {
  from: [31, 7.2, 31], to: [30.2, 7.1, 30.3], lookFrom: [-15, 3.2, -4], lookTo: [-15.4, 3.2, -4.1], fov: 42, ease: "inout", sway: 0.06, focus: 30,
  // (r5 F2) cut to a close 3/4-front on the file coming down to the link span (same lens/distance as North)
  cuts: [{ at: 60, cam: { from: [21.5, 3.3, -5.0], to: [21.0, 3.3, -4.7], lookFrom: [9, 2.6, 2.6], lookTo: [8.6, 2.6, 2.4], fov: 40, ease: "inout", sway: 0.05, focus: 8 } }],
};

export const BoardSouth: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  return (
    <AbsoluteFill>
      <Stage look={LOOK} cam={SOUTH_CAM} dur={dur}>
        <SkyEnv tone="day" bgK={0.7} />
        <Sea cx={-200} cz={0} size={2400} sun={SUN} fog={LOOK.fog!} fogD={LOOK.fogDensity!} />
        <LST rampX={RAMP_X} rampY={S_PONT} />
        <Pontoon x0={2.5} x1={9.5} z0={-7} z1={7} top={S_PONT} />
        <LinkSpan />
        <Quay x0={13} top={S_QUAY} z0={-60} z1={40} bollards={[-14, 6.2, 16]} />
        <Rope a={[13.7, S_QUAY + 0.55, 6.2]} b={[9.2, S_PONT + 0.3, 6.6]} sag={0.4} />
        <Bitts x={9.2} y={S_PONT} z={6.6} />
        <Rope a={[13.7, S_QUAY + 0.55, -14]} b={[-30, 6.6, -7.7]} sag={1.8} />
        <FarShore pts={[[-900, -900], [-1100, -200], [-1000, 500], [-700, 1100]]} h={38} seed={3} />
        <File spec={SOUTH_FILE} ground={groundSouth} t={t} />
        <Group people={SOUTH_PEOPLE} ground={groundSouth} t={t} />
        <Belongings x={25.5} z={21.5} y={S_QUAY} seed={1} />
      </Stage>
    </AbsoluteFill>
  );
};
/** sloping steel link span from the quay down to the pontoon (x 9.5 → 13, |z| < 2) with hand rails */
const LinkSpan: React.FC = () => {
  const len = Math.hypot(3.5, S_QUAY - S_PONT), ang = Math.atan2(S_QUAY - S_PONT, 3.5);
  return (
    <group position={[9.5, S_PONT, 0]} rotation={[0, 0, ang]}>
      <mesh position={[len / 2, -0.08, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, 0.16, 4]} />
        <meshStandardMaterial color="#6C6E6A" roughness={0.7} metalness={0.3} />
      </mesh>
      {[-2, 2].map((z) => (
        <group key={z}>
          <mesh position={[len / 2, 0.95, z]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.025, 0.025, len, 6]} />
            <meshStandardMaterial color="#2C2D2C" roughness={0.6} />
          </mesh>
          {[0.2, len / 2, len - 0.2].map((x) => (
            <mesh key={x} position={[x, 0.47, z]}>
              <cylinderGeometry args={[0.025, 0.025, 0.95, 5]} />
              <meshStandardMaterial color="#2C2D2C" roughness={0.6} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};
const Bitts: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => (
  <group position={[x, y, z]}>
    {[-0.3, 0.3].map((dz) => (
      <mesh key={dz} position={[0, 0.25, dz]} castShadow>
        <cylinderGeometry args={[0.13, 0.15, 0.5, 12]} />
        <meshStandardMaterial color="#2A2B2B" roughness={0.6} metalness={0.4} />
      </mesh>
    ))}
  </group>
);
/** foreground: belongings set down on the quay by the waiting crowd (round baskets, a cloth bag, a wooden box; U-P3-2) */
const Belongings: React.FC<{ x: number; y: number; z: number; seed: number }> = ({ x, y, z }) => (
  <group position={[x, y, z]}>
    <mesh position={[0, 0.12, 0]} castShadow>
      <cylinderGeometry args={[0.24, 0.18, 0.24, 20, 1, true]} />
      <meshStandardMaterial color="#8E7650" roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 0.25, 0]} scale={[1, 0.5, 1]} castShadow>
      <sphereGeometry args={[0.22, 16, 10]} />
      <meshStandardMaterial color="#CFC9BA" roughness={0.95} />
    </mesh>
    <mesh position={[0.55, 0.15, 0.25]} rotation={[0, 0.4, 0]} castShadow>
      <boxGeometry args={[0.46, 0.3, 0.3]} />
      <meshStandardMaterial color="#6E5236" roughness={0.85} />
    </mesh>
    {/* cloth bundle tied at the top (four corners knotted) */}
    <group position={[-0.45, 0, 0.3]}>
      <mesh position={[0, 0.13, 0]} scale={[1.15, 0.62, 0.9]} castShadow>
        <sphereGeometry args={[0.22, 18, 12]} />
        <meshStandardMaterial color="#D3CDBF" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.27, 0]} scale={[1.3, 0.7, 1]} castShadow>
        <sphereGeometry args={[0.05, 10, 8]} />
        <meshStandardMaterial color="#BDB6A6" roughness={0.95} />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * 0.06, 0.29, 0.02]} rotation={[0.3, 0, k * 0.9]} castShadow>
          <coneGeometry args={[0.03, 0.1, 6]} />
          <meshStandardMaterial color="#BDB6A6" roughness={0.95} />
        </mesh>
      ))}
    </group>
  </group>
);

// ---------------------------------------------------------------- NORTH
// water y = 0; beach rises to +x from x = 0; timber jetty from the beach out to x = -26 along z = 0 (top 1.2); a generic
// ship lies along the jetty end, side towards +z… (bow to -z), gangway from the jetty up to its deck
const N_JETTY = 1.2;
const SHIP_X = -30, SHIP_Z = -8.2; // ship centre; its +z side faces the jetty
/** jetty deck height: level 1.2 m out over the water, sloping down to the sand over its first 6 m */
const jettyY = (x: number) => (x > 0 ? N_JETTY + ((beachY(6, 0) + 0.08 - N_JETTY) * Math.min(1, x / 6)) : N_JETTY);
const groundNorth: Ground = (x, z) => {
  const b = beachY(x, z);
  if (x < 6 && Math.abs(z) < 1.6) return Math.max(b, jettyY(x));
  return b;
};
// gangway: from the jetty (x -23, z -1.4, y 1.2) to the ship's deck edge (x -23, z -3.6, y SHIP_DECK)
const GW_A: V3 = [-14, N_JETTY, -1.5], GW_B: V3 = [-14, SHIP_DECK, -3.7];
const groundNorthPath: Ground = (x, z) => {
  if (z < -1.5 && x < -11) {
    const k = Math.min(1, Math.max(0, (-1.5 - z) / 2.2));
    return N_JETTY + (SHIP_DECK - N_JETTY) * k;
  }
  if (z < -3.7) return SHIP_DECK;
  return groundNorth(x, z);
};
const NORTH_FILE: FileSpec = {
  path: [[30, 18], [18, 8], [10, 3], [4, 0.3], [-6, 0], [-12.6, -0.2], [-14, -1.6], [-14, -3.8], [-16, -6.2], [-26, -7.5], [-50, -7.5]],
  n: 20, gap: 1.4, speed: 1.0, lead: 46, kind: "pavn", loads: ["none", "sack", "none", "none", "sack", "none"], seed: 505,
};
const NORTH_PEOPLE: Standing[] = [...crowd(10, 8.5, 9.0, 5, 3.6, [-2, 0], "crowdN", ["none"], 707, [[30, 18], [18, 8], [10, 3], [4, 0.3], [-6, 0]])];
const NORTH_CAM: CamKeys = {
  from: [16, 6.4, 27.4], to: [15.2, 6.3, 26.7], lookFrom: [-32, 3.2, -6.6], lookTo: [-32.4, 3.2, -6.7], fov: 42, ease: "inout", sway: 0.06, focus: 30,
  // (r5 F2) cut to a close 3/4-front on the file coming along the jetty (same lens/distance as South)
  cuts: [{ at: 60, cam: { from: [-9.2, 3.0, 5.6], to: [-8.7, 3.0, 5.3], lookFrom: [5, 1.9, 0.4], lookTo: [4.6, 1.9, 0.3], fov: 40, ease: "inout", sway: 0.05, focus: 8 } }],
};

export const BoardNorth: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  return (
    <AbsoluteFill>
      <Stage look={LOOK_N} cam={NORTH_CAM} dur={dur}>
        <SkyEnv tone="day" bgK={0.7} />
        <Sea cx={-600} cz={0} size={2400} sun={SUN} fog={LOOK.fog!} fogD={LOOK.fogDensity!} deep="#2E4448" shallow="#5A6E66" />
        <Beach x0={-12} x1={80} z0={-90} z1={90} />
        <Foam z0={-90} z1={90} t={t} />
        <Jetty />
        <group position={[SHIP_X, 0, SHIP_Z]}>
          <ShipSide />
        </group>
        <Gangway a={GW_A} b={GW_B} />
        <group position={[-430, 0, -60]} rotation={[0, 0.25, 0]}>
          <VictoryShip />
        </group>
        <FarShore pts={[[-1400, -1400], [-300, -1500], [600, -1300]]} h={120} seed={8} color="#5C6656" />
        <FarShore pts={[[110, -400], [170, 0], [130, 500]]} h={22} seed={4} color="#7C8672" />
        <File spec={NORTH_FILE} ground={groundNorthPath} t={t} />
        <Group people={NORTH_PEOPLE} ground={groundNorth} t={t} />
      </Stage>
    </AbsoluteFill>
  );
};
/** timber jetty: deck planks on piles, from the beach (x 6) out to x -26, 3 m wide */
const Jetty: React.FC = () => {
  const geo = useMemo(() => {
    const planks: THREE.BufferGeometry[] = [];
    const r = rng(9);
    for (let x = -26; x < 6; x += 0.32) {
      const b = new THREE.BoxGeometry(0.29, 0.08, 3 + (r() - 0.5) * 0.08);
      b.translate(x, jettyY(x) - 0.04 - r() * 0.015, (r() - 0.5) * 0.05);
      planks.push(b);
    }
    const piles: THREE.BufferGeometry[] = [];
    for (let x = -25.5; x < 1; x += 3)
      for (const z of [-1.4, 1.4]) {
        const c = new THREE.CylinderGeometry(0.14, 0.16, 4, 8);
        c.translate(x, N_JETTY - 2.1, z);
        piles.push(c);
      }
    for (const z of [-1.35, 1.35]) {
      const s = new THREE.BoxGeometry(26, 0.22, 0.18);
      s.translate(-13, N_JETTY - 0.2, z);
      piles.push(s);
    }
    return { planks: mergeAll(planks), piles: mergeAll(piles) };
  }, []);
  return (
    <group>
      <mesh geometry={geo.planks} castShadow receiveShadow>
        <meshStandardMaterial color="#7A6650" roughness={0.95} />
      </mesh>
      <mesh geometry={geo.piles} castShadow receiveShadow>
        <meshStandardMaterial color="#4A3E32" roughness={0.95} />
      </mesh>
    </group>
  );
};
/** plank gangway with cross cleats and a rope hand line on posts */
const Gangway: React.FC<{ a: V3; b: V3 }> = ({ a, b }) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const dir = B.clone().sub(A).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), dir);
  return (
    <group position={mid} quaternion={q}>
      <mesh position={[0, -0.05, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 0.08, len + 0.4]} />
        <meshStandardMaterial color="#806C54" roughness={0.95} />
      </mesh>
      {Array.from({ length: Math.floor(len / 0.4) }, (_, i) => (
        <mesh key={i} position={[0, 0.0, -len / 2 + 0.2 + i * 0.4]}>
          <boxGeometry args={[0.95, 0.04, 0.05]} />
          <meshStandardMaterial color="#5E4E3C" roughness={0.95} />
        </mesh>
      ))}
      {[-0.5, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.9, 0]}>
          <boxGeometry args={[0.03, 0.03, len]} />
          <meshStandardMaterial color="#6A5C44" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};
const mergeAll = (g: THREE.BufferGeometry[]) => {
  // positions+normals+uv only (BoxGeometry / CylinderGeometry)
  const pos: number[] = [], nor: number[] = [], idx: number[] = [];
  let off = 0;
  for (const x of g) {
    const p = x.attributes.position, n = x.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
    }
    for (let i = 0; i < x.index!.count; i++) idx.push(x.index!.getX(i) + off);
    off += p.count;
    x.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  out.setIndex(idx);
  return out;
};
