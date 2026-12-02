// Close 3D sets for the Điện Biên Phủ demo (1 unit = 1 m). Soldiers and porters are generic and faceless.
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { InstancedGlb } from "../../../components/battle3d/dem";
import { PbrMat, TexSet } from "../../../components/battle3d/assets";
import { SplatGround } from "../../../components/battle3d/ground";
import { Trooper, faceZ, gaitTime } from "../../../components/battle3d/troops";
import { makePath, HaulBike, LiveRope, fistCentre, shoulderTop } from "../../../components/battle3d/kit2";
import { Howitzer } from "../../../components/battle3d/kit";
import { Mist } from "../../../components/battle3d/terrain";
import { useQuality } from "../../../components/battle3d/quality";
import { fbm, rng, smooth } from "../../../components/battle3d/tex";
import { V3 } from "../../../components/battle3d/Stage";

const T = (k: string): TexSet => ({ map: `battle3d/tex/${k}/diff_${k === "forest_ground_04" || k === "leafy_grass" || k === "brown_mud_02" ? "2k" : "1k"}.jpg`, normal: `battle3d/tex/${k}/nor_gl_${k === "forest_ground_04" || k === "leafy_grass" || k === "brown_mud_02" ? "2k" : "1k"}.jpg`, rough: `battle3d/tex/${k}/rough_${k === "forest_ground_04" || k === "leafy_grass" || k === "brown_mud_02" ? "2k" : "1k"}.jpg` });
export const TEX = {
  grass: T("leafy_grass"),
  forest: T("forest_ground_04"),
  mud: T("brown_mud_02"),
  rock: T("rock_ground"),
  bark: T("bark_brown_02"),
  planks: T("old_planks_02"),
  hessian: T("hessian_230"),
  metal: T("green_metal_rust"),
  grate: T("metal_grate_rusty"),
};
export const M = (k: string) => `battle3d/models/${k}.glb`;

type P = { x: number; y: number; z: number; s: number };

/** scatter points away from a set of keep-out tests */
const scatter = (n: number, area: [number, number, number, number], h: (x: number, z: number) => number, ok: (x: number, z: number) => boolean, seed: number, s0 = 0.8, s1 = 1.3): P[] => {
  const r = rng(seed);
  const out: P[] = [];
  let k = 0;
  while (out.length < n && k < n * 20) {
    k++;
    const x = area[0] + r() * (area[2] - area[0]), z = area[1] + r() * (area[3] - area[1]);
    if (!ok(x, z)) continue;
    out.push({ x, y: h(x, z) - 0.05, z, s: s0 + r() * (s1 - s0) });
  }
  return out;
};

// ---------------------------------------------------------------------------------------------
// Porters: a column pushing loaded bicycles along a forest track (xe đạp thồ), morning mist.
const ROAD_PTS: [number, number][] = [[-6, 120], [-2, 80], [4, 50], [2, 20], [-3, -10], [-1, -40], [5, -70], [3, -110]];
const roadBase = (x: number, z: number) => -0.18 * x + 0.06 * z + (fbm(x * 0.03, z * 0.03, 5) - 0.5) * 7;

const usePortersWorld = () =>
  useMemo(() => {
    const flatPath = makePath(ROAD_PTS, () => 0);
    const samples = Array.from({ length: 220 }, (_, i) => flatPath.at((i / 219) * flatPath.len).pos);
    // distance to the road centre line and the road height there, INTERPOLATED along the nearest segment.
    // (Taking the height of the nearest sample made the road a staircase: bikes and porters jumped up and down
    //  every ~1 m, which the owner saw as constant jerking.)
    const ys = samples.map((p) => roadBase(p[0], p[2]));
    const dist = (x: number, z: number) => {
      let bi = 0, best = 1e9;
      for (let i = 0; i < samples.length; i++) {
        const d = (samples[i][0] - x) ** 2 + (samples[i][2] - z) ** 2;
        if (d < best) {
          best = d;
          bi = i;
        }
      }
      let bd = Math.sqrt(best), by = ys[bi];
      for (const j of [bi - 1, bi]) {
        if (j < 0 || j + 1 >= samples.length) continue;
        const a = samples[j], b = samples[j + 1];
        const ex = b[0] - a[0], ez = b[2] - a[2];
        const L2 = ex * ex + ez * ez || 1;
        const u = Math.min(1, Math.max(0, ((x - a[0]) * ex + (z - a[2]) * ez) / L2));
        const px = a[0] + ex * u, pz = a[2] + ez * u;
        const d = Math.hypot(x - px, z - pz);
        if (d <= bd + 1e-6) {
          bd = d;
          by = ys[j] + (ys[j + 1] - ys[j]) * u;
        }
      }
      return { d: bd, by };
    };
    const h = (x: number, z: number) => {
      const { d, by } = dist(x, z);
      const k = smooth(2.5, 9, d);
      return by * (1 - k) + (roadBase(x, z) + (fbm(x * 0.12, z * 0.12, 9) - 0.5) * 1.2) * k - (1 - smooth(0, 2.2, d)) * 0.15;
    };
    const path = makePath(ROAD_PTS, h);
    return { h, path, dist };
  }, []);

export const PortersSet: React.FC<{ t0?: number }> = ({ t0 = 0 }) => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = t0 + frame / 30;
  const { h, path, dist } = usePortersWorld();
  const veg = useMemo(() => {
    const off = (min: number) => (x: number, z: number) => dist(x, z).d > min;
    const A: [number, number, number, number] = [-90, -150, 90, 150];
    return {
      treesA: scatter(Math.round(260 * q.trees), A, h, off(9), 1, 0.7, 1.2),
      treesB: scatter(Math.round(200 * q.trees), A, h, off(9), 2, 0.7, 1.1),
      bamboo: scatter(Math.round(140 * q.trees), A, h, off(5), 3, 0.8, 1.3),
      banana: scatter(Math.round(90 * q.trees), A, h, off(4.5), 4, 0.7, 1.1),
      bush: scatter(Math.round(700 * q.trees), A, h, off(3), 5, 0.8, 1.8),
      grass: scatter(Math.round(2200 * q.trees), [-40, -60, 40, 90], h, (x, z) => dist(x, z).d > 1.8 && !(dist(x, z).d < 5 && z > 60 && z < 95), 6, 0.8, 1.6),
    };
  }, [q.trees, h, dist]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.2, 0.2, 0.3 + fbm(x * 0.05, z * 0.05, 2) * 0.12), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const road = 1 - smooth(1.6, 3.2, dist(x, z).d);
      const rock = smooth(0.25, 0.45, slope) * (1 - road);
      return [Math.max(0, 1 - road - rock), road, rock];
    },
    [dist],
  );
  const n = Math.round(12 * q.crowd);
  return (
    <group>
      <SplatGround fn={h} size={[200, 300]} segs={q.name === "high" ? [200, 300] : [100, 150]} tint={tint} splat={splat} tex={{ grass: TEX.forest, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_a")} points={veg.treesA} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_b")} points={veg.treesB} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.bamboo} />
      <InstancedGlb tint="#B4BCA0" file={M("banana")} points={veg.banana} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      {Array.from({ length: n }).map((_, i) => (
        <PorterAndBike key={i} i={i} t={t} path={path} hGround={h} />
      ))}
      {[0, 1, 2].map((i) => {
        const s = 141 + n * 6.5 + 4 + i * 3 - t * 1.25;
        const p = path.at(Math.max(0, s));
        return <Trooper key={"g" + i} side="pavn" pos={p.pos} rotY={faceZ(p.heading + Math.PI)} clip="Walk_Loop" t={gaitTime("Walk_Loop", t * 1.25) + i * 0.5} seed={20 + i} />;
      })}
      <Mist y={roadBase(0, 0) + 6} size={400} opacity={0.18} rep={3} />
      <Mist y={roadBase(0, 0) + 14} size={400} opacity={0.12} rep={2} />
    </group>
  );
};
export const portersRoadAt = (s: number) => makePath(ROAD_PTS, roadBase).at(s);

// ---------------------------------------------------------------------------------------------
// Hauling a field gun up a slope by rope.
const haulH = (x: number, z: number) => 0.42 * -z + (fbm(x * 0.05, z * 0.05, 3) - 0.5) * 3 + (fbm(x * 0.2, z * 0.2, 4) - 0.5) * 0.5;

export const HaulSet: React.FC = () => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = frame / 30;
  const bodies = useMemo(() => Array.from({ length: 32 }, () => React.createRef<THREE.Group>()), []);
  const gz = 6 - t * 0.35; // gun creeps uphill (-z)
  const gy = haulH(0, gz);
  const pitch = Math.atan(0.42);
  const veg = useMemo(() => {
    const ok = (x: number, z = 0) => Math.abs(x) > 6 && !(x > 3 && x < 16 && z > -18 && z < 10);
    return {
      trees: scatter(Math.round(160 * q.trees), [-80, -120, 80, 60], haulH, (x, z) => ok(x, z), 11, 0.8, 1.2),
      bamboo: scatter(Math.round(80 * q.trees), [-50, -80, 50, 40], haulH, (x, z) => ok(x, z), 12),
      bush: scatter(Math.round(400 * q.trees), [-50, -80, 50, 40], haulH, (x, z) => Math.abs(x) > 3 && !(x > 4 && x < 14 && z > -16 && z < 9), 13, 0.8, 1.6),
      grass: scatter(Math.round(1600 * q.trees), [-25, -40, 25, 25], haulH, (x, z) => Math.abs(x) > 1.6 && !(x > 5 && x < 12 && z > -14 && z < 7), 14, 0.8, 1.5),
    };
  }, [q.trees]);
  const tint = useMemo(() => () => new THREE.Color("#6E6A50"), []);
  const splat = useMemo(() => (x: number, _z: number, _y: number, slope: number): [number, number, number] => {
    const track = 1 - smooth(1.2, 3, Math.abs(x));
    const rock = smooth(0.35, 0.5, slope) * (1 - track);
    return [Math.max(0, 1 - track - rock), track, rock];
  }, []);
  const pullers = Math.round(6 * q.crowd);
  return (
    <group>
      <SplatGround fn={haulH} size={[160, 200]} center={[0, -30]} segs={q.name === "high" ? [160, 200] : [80, 100]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 2.5} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_a")} points={veg.trees} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.bamboo} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <group position={[0, gy, gz]} rotation={[pitch, Math.PI, 0]}>
        {/* 105 mm field howitzer on rubber tyres (generic), trails towards the uphill rope party */}
        <Howitzer pos={[0, 0, 0]} rotY={Math.PI / 2} elev={0.05} />
      </group>
      {[-0.75, 0.75].map((side, k) => {
        // each man leans into a rope that runs over his right shoulder and is gripped in front of the chest
        const LEAN = 0.45;
        const men = Array.from({ length: pullers }).map((_, i) => {
          const z = gz - 2.4 - i * 1.35, x = side * (0.9 + (i / pullers) * 0.7);
          return { x, z, y: haulH(x, z), i };
        });
        const toWorld = (m: { x: number; y: number; z: number }, p: V3): V3 => {
          // the body bends forward from the hips (about 1 m up), legs stay upright
          const hip = new THREE.Vector3(0, 1.0, 0);
          const v = new THREE.Vector3(...p).sub(hip).applyEuler(new THREE.Euler(LEAN, 0, 0)).add(hip).applyEuler(new THREE.Euler(0, Math.PI, 0));
          return [m.x + v.x, m.y + v.y, m.z + v.z];
        };
        const pts: V3[] = [[side * 0.45, gy + 0.55, gz - 1.1]];
        const grips: { r: V3; l: V3 }[] = [];
        for (const m of men) {
          const sh = toWorld(m, [-0.15, 1.53, -0.03]);
          // both fists on the rope IN FRONT OF THE CHEST (given in the upright frame; toWorld leans them with the body —
          // the old targets were chest-high before the lean and ended at the waist, rope sagging between men)
          // rope drops VERTICALLY from the shoulder down the front of the chest; fists stacked one above the other on it
          const hr = toWorld(m, [-0.14, 1.3, 0.2]);
          const hl = toWorld(m, [-0.14, 1.18, 0.21]);
          pts.push(sh, hr, hl);
          grips.push({ r: hr, l: hl });
        }
        const last = men[men.length - 1];
        // the lead man's free end hangs from his lower fist and lies on the ground ahead of him (review 4, item 6)
        const tail: V3[] = [[last.x + 0.02, haulH(last.x, last.z - 0.7) + 0.03, last.z - 0.7], [last.x + 0.12, haulH(last.x + 0.12, last.z - 2.4) + 0.03, last.z - 2.4]];
        // the rope is drawn THROUGH each man's actual fists after posing (LiveRope); the IK grips only shape the arms
        const nodes: (V3 | (() => THREE.Vector3 | null))[] = [pts[0]];
        men.forEach((m, i) => {
          // shoulder node read from the posed body (the rope rests ON the right shoulder, then drops to the stacked fists)
          nodes.push(() => shoulderTop(bodies[k * 16 + i].current, "r") ?? new THREE.Vector3(...pts[1 + i * 3]), () => fistCentre(bodies[k * 16 + i].current, "r"), () => fistCentre(bodies[k * 16 + i].current, "l"));
        });
        nodes.push(...tail);
        return (
          <group key={k}>
            <LiveRope nodes={nodes} r={0.017} />
            {men.map((m, i) => (
              <RopeHauler key={m.i} m={m} grip={grips[i]} t={t} k={k} lean={LEAN} bodyRef={bodies[k * 16 + i]} />
            ))}
          </group>
        );
      })}
      {/* pushers behind the gun */}
      {[-0.6, 0.6].map((x, i) => (
        <Trooper key={"p" + i} side="pavn" pos={[x, haulH(x, gz + 1.6), gz + 1.6]} rotY={Math.PI} clip="Push_Loop" t={gaitTime("Push_Loop", t * 0.35) + i} seed={60 + i} />
      ))}
      <Mist y={8} size={300} opacity={0.15} rep={3} />
    </group>
  );
};
export const haulGunAt = (t: number) => ({ z: 6 - t * 0.35, y: haulH(0, 6 - t * 0.35) });
export { haulH };


// One porter walking on the left of a loaded bicycle; his hands are pinned to anchors on the bike every frame.
const PorterAndBike: React.FC<{ i: number; t: number; path: ReturnType<typeof makePath>; hGround: (x: number, z: number) => number }> = ({ i, t, path, hGround }) => {
        // bike and porter move as one rigid group along the track; the porter walks on the bike's left
        const SPEED = 1.0;
        const s = 141 + i * 6.5 + (i % 3) * 0.4 - t * SPEED;
        const c = path.at(Math.max(0.6, s)), front = path.at(Math.max(0, s - 1.6)), back = path.at(Math.max(1.2, s + 1.6));
        const rot = faceZ(c.heading + Math.PI); // face the way they walk (towards the camera)
        const pitch = Math.atan2(front.pos[1] - back.pos[1], 3.2); // averaged over 3 m so bumps do not shake the bike
        const travelled = t * SPEED + i * 3.1;
        // the porter walks 0.42 m to the side of the bike: put his feet on the ground there, not at the bike's height
        const off = new THREE.Vector3(0.55, 0, 0.1).applyEuler(new THREE.Euler(0, rot, 0));
        const porterDy = hGround(c.pos[0] + off.x, c.pos[2] + off.z) - c.pos[1];
        return <PorterBikeRig i={i} pos={c.pos} rot={rot} pitch={pitch} travelled={travelled} porterDy={porterDy} />;
};

/** the bike + porter group itself (also used by the dev close-up `handsBike`, ShotsCheck) */
export const PorterBikeRig: React.FC<{ i: number; pos: V3; rot: number; pitch: number; travelled: number; porterDy: number }> = ({ i, pos, rot, pitch, travelled, porterDy }) => {
  const gripRef = useRef<THREE.Object3D>(null);
  const sackRef = useRef<THREE.Object3D>(null);
  const reach = useMemo(() => ({ l: gripRef, r: sackRef }), []);
        return (
          <group key={i} position={pos} rotation={[0, rot, 0]}>
            <group rotation={[-pitch, 0, 0]}>
              <HaulBike
                gripRef={gripRef}
                sackRef={sackRef}
                dist={travelled}
                seed={i}
                sack={
                  <>
                    {[0.24, -0.24].map((x, k) => (
                      <mesh key={k} position={[x * 1.05, x > 0 ? 0.8 : 0.66, -0.1]} rotation={[Math.PI / 2, 0, x * 0.3]} scale={[0.8, 1, 1.1]} castShadow receiveShadow>
                        <capsuleGeometry args={[0.16, 0.48, 6, 12]} />
                        <PbrMat set={TEX.hessian} repeat={2} color={(i + k) % 2 ? "#E8D9B0" : "#CDBE96"} />
                      </mesh>
                    ))}
                    <mesh position={[0, 0.98, -0.5]} rotation={[Math.PI / 2, 0, 0]} scale={[1.15, 1, 0.75]} castShadow receiveShadow>
                      <capsuleGeometry args={[0.14, 0.36, 6, 12]} />
                      <PbrMat set={TEX.hessian} repeat={2} color="#D9CBA4" />
                    </mesh>
                    {[-0.62, -0.38].map((z) => (
                      <mesh key={z} position={[0, 0.98, z]} rotation={[0, 0, Math.PI / 2]}>
                        <torusGeometry args={[0.16, 0.012, 5, 14]} />
                        <meshStandardMaterial color="#6B5A3A" roughness={1} />
                      </mesh>
                    ))}
                  </>
                }
              />
            </group>
            <Trooper reach={reach} side="porter" pos={[0.55, porterDy, 0.1]} rotY={0} clip="Walk_Loop" t={gaitTime("Walk_Loop", travelled)} seed={i} hat={i % 4 !== 3} pose="bike" lean={0.34 + Math.sin(travelled * 4.6 + i) * 0.02} />
          </group>
        );
};


// One man on the haul rope: both fists pinned (IK) to points that lie ON the rope.
const RopeHauler: React.FC<{ m: { x: number; y: number; z: number; i: number }; grip: { r: V3; l: V3 }; t: number; k: number; lean: number; bodyRef?: React.RefObject<THREE.Group | null> }> = ({ m, grip, t, k, lean, bodyRef }) => {
  const rRef = useRef<THREE.Object3D>(null);
  const lRef = useRef<THREE.Object3D>(null);
  const reach = useMemo(() => ({ l: lRef, r: rRef }), []);
  const ph = gaitTime("Walk_Loop", t * 0.35) + m.i * 0.29 + k * 0.6;
  return (
    <group>
      <object3D ref={rRef} position={grip.r} />
      <object3D ref={lRef} position={grip.l} />
      <group ref={bodyRef}>
      <Trooper reach={reach} side="pavn" pos={[m.x, m.y, m.z]} rotY={Math.PI} clip="Walk_Loop" t={ph} seed={40 + m.i + k * 10} pose="pull" lean={lean + Math.sin(ph * 2 * Math.PI * 0.75) * 0.04} />
      </group>
    </group>
  );
};
