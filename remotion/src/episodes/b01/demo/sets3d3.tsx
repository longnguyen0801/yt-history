// Combat sets for the demo (1 unit = 1 m): the assault on a hill strongpoint (13 March 1954, late afternoon),
// and a French fighter-bomber attacking the hills. Fire, smoke and earth only: no one is shown hit.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame } from "remotion";
import { InstancedGlb } from "../../../components/battle3d/dem";
import { SplatGround } from "../../../components/battle3d/ground";
import { Trooper, gaitTime } from "../../../components/battle3d/troops";
import { Sandbags, ring, Wire, Dugout } from "../../../components/battle3d/kit";
import { Blast, Tracer, Bomb, Fighter, SmokeColumn } from "../../../components/battle3d/fx";
import { useQuality } from "../../../components/battle3d/quality";
import { fbm, rng, smooth } from "../../../components/battle3d/tex";
import { V3 } from "../../../components/battle3d/Stage";
import { TEX, M } from "./sets3d";
import { GunSet2, hillH } from "./sets3d2";

// ---------------------------------------------------------------------------------------------
// Assault: the slope rises to the strongpoint at z = -45.
const TOP: V3 = [0, 0, -32];
export const assaultH = (x: number, z: number) => {
  let y = Math.max(0, Math.min(23, (26 - z) * 0.4)) * smooth(30, 20, z) + (z < 20 ? Math.max(0, Math.min(23, (26 - z) * 0.4)) * (1 - smooth(30, 20, z)) : 0) + (fbm(x * 0.05, z * 0.05, 6) - 0.5) * 2.2 + (fbm(x * 0.2, z * 0.2, 7) - 0.5) * 0.5;
  const k = 1 - smooth(6, 12, Math.hypot(x - TOP[0], z - TOP[2]));
  y = y * (1 - k) + 23.3 * k;
  return y;
};
export const ASSAULT_BLASTS: { at: number; x: number; z: number; size: number }[] = [
  { at: 0.7, x: -7, z: -28, size: 1.2 },
  { at: 1.9, x: 8, z: -36, size: 1.1 },
  { at: 2.9, x: -10, z: -20, size: 0.9 },
  { at: 3.8, x: 4, z: -26, size: 1.3 },
  { at: 4.9, x: -2, z: -40, size: 1.0 },
  { at: 5.8, x: 12, z: -24, size: 1.1 },
  { at: 2.4, x: -14, z: -6, size: 0.8 },
  { at: 5.2, x: 15, z: -10, size: 0.8 },
];

// attackers rushing uphill in a crouch (shared with the night version in ShotsNight.tsx)
export const rusherAt = (i: number, n: number, t: number) => {
  const x = -12 + (i / Math.max(1, n - 1)) * 24 + Math.sin(i * 7) * 1.5;
  const z0 = 12 + (i % 3) * 3;
  const v = 1.3 + (i % 2) * 0.3;
  return { x, z: z0 - t * v, i, v };
};
const segPt = (a: V3, b: V3, p: V3) => {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), P = new THREE.Vector3(...p);
  const d = B.clone().sub(A), u = Math.min(1, Math.max(0, P.clone().sub(A).dot(d) / d.lengthSq()));
  return A.addScaledVector(d, u).distanceTo(P);
};
/** no one is hit: a tracer may not pass within `r` m of anyone's body (hips and chest of each man standing at `men`);
 *  leave the man firing it out of `men`. 1.8 m: at 1.1 m a round seen end-on still read as one man firing into the back
 *  of the man ahead (assault 210), and a firer's round must not start right behind a rusher passing in front of him */
/** a firer holds his fire while a rusher is in front of his muzzle (within 4 m of his line, up to 12 m ahead uphill):
 *  at 1.5 and 2.5 m a flash still showed beside a rusher's back from the main camera (assault 210) */
export const lineBlocked = (f: { x: number; z: number }, rushers: { x: number; z: number }[]) =>
  rushers.some((p) => p.z < f.z + 0.5 && f.z - p.z < 12 && Math.abs(p.x - f.x) < 4);
export const tracerClear = (a: V3, b: V3, men: V3[], r = 1.8) =>
  men.every((m) => {
    const hip: V3 = [m[0], m[1] + 0.8, m[2]], chest: V3 = [m[0], m[1] + 1.4, m[2]];
    return segPt(a, b, hip) > r && segPt(a, b, chest) > r;
  });

export const AssaultSet: React.FC = () => {
  const frame = useCurrentFrame();
  const q = useQuality();
  const t = frame / 30;
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.13, 0.2, 0.36 + fbm(x * 0.03, z * 0.03, 3) * 0.1), []);
  const splat = useMemo(
    () => (x: number, z: number, _y: number, slope: number): [number, number, number] => {
      const scar = Math.max(1 - smooth(5, 14, Math.hypot(x - TOP[0], z - TOP[2])), fbm(x * 0.08, z * 0.08, 3) > 0.62 ? 0.8 : 0);
      const rock = smooth(0.3, 0.5, slope) * (1 - scar);
      return [Math.max(0, 1 - scar - rock), scar, rock];
    },
    [],
  );
  const veg = useMemo(() => {
    const r = rng(17);
    const trees: { x: number; y: number; z: number; s: number }[] = [];
    while (trees.length < Math.round(140 * q.trees)) {
      const x = (r() - 0.5) * 240, z = -140 + r() * 200;
      if (Math.abs(x) < 26 && z > -60) continue;
      trees.push({ x, y: assaultH(x, z) - 0.2, z, s: 0.7 + r() * 0.5 });
    }
    const grass = Array.from({ length: Math.round(700 * q.trees) })
      .map(() => {
        const x = (r() - 0.5) * 60, z = -40 + r() * 70;
        return { x, y: assaultH(x, z), z, s: 0.7 + r() * 0.6 };
      })
      .filter((p) => Math.hypot(p.x - 6, p.z - 22) > 7 && Math.hypot(p.x - 4.5, p.z - 15) > 6);
    return { trees, grass };
  }, [q.trees]);
  const topY = assaultH(TOP[0], TOP[2]);
  // defenders behind the parapet, facing downhill (+z)
  const defenders = [-2.4, 0, 2.4].map((x, i) => ({ x, z: TOP[2] + 3.2, i }));
  // attackers: some rushing uphill in a crouch, some firing from a fold in the ground
  const n = Math.round(10 * q.crowd);
  const rushers = Array.from({ length: n }).map((_, i) => rusherAt(i, n, t));
  const firers = [-8, -3, 4, 9].map((x, i) => ({ x, z: 6 + (i % 2), i }));
  const tracers = useMemo(() => {
    const r = rng(23);
    const out: { a: V3; b: V3; t0: number; c: string }[] = [];
    const fixed: V3[] = [...defenders.map((d): V3 => [d.x, topY + 0.15, d.z]), ...firers.map((f): V3 => [f.x, assaultH(f.x, f.z), f.z])];
    for (let k = 0; k < 90; k++) {
      const fromTop = r() < 0.55;
      const t0 = r() * 7;
      let tr: { a: V3; b: V3; t0: number; c: string };
      let shooter: V3;
      if (fromTop) {
        const d = defenders[Math.floor(r() * defenders.length)];
        shooter = [d.x, topY + 0.15, d.z];
        tr = { a: [d.x, topY + 1.4, d.z + 0.6], b: [(r() - 0.5) * 40, assaultH(0, 10) - 1 + r() * 2, 10 + r() * 25], t0, c: "#FFB870" };
      } else {
        const f = firers[Math.floor(r() * firers.length)];
        // he holds his fire while his own men are in front of him
        if (lineBlocked(f, Array.from({ length: n }).map((_, i) => rusherAt(i, n, t0)))) continue;
        shooter = [f.x, assaultH(f.x, f.z), f.z];
        tr = { a: [f.x, assaultH(f.x, f.z) + 1.4, f.z - 0.6], b: [(r() - 0.5) * 16, topY + 0.5 + r() * 3, TOP[2] + (r() - 0.5) * 8], t0, c: "#FFE6A8" };
      }
      // no one is hit: drop rounds whose path passes through a man (the rushers where they are when it flies)
      const men = [...fixed, ...Array.from({ length: n }).map((_, i): V3 => { const p = rusherAt(i, n, t0); return [p.x, assaultH(p.x, p.z), p.z]; })];
      if (tracerClear(tr.a, tr.b, men.filter((m) => !(m[0] === shooter[0] && m[2] === shooter[2])))) out.push(tr);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [topY, n]);
  return (
    <group>
      <SplatGround fn={assaultH} size={[260, 260]} center={[0, -40]} segs={q.name === "high" ? [180, 180] : [90, 90]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_a")} points={veg.trees.filter((_, i) => i % 2 === 0)} />
      <InstancedGlb tint="#B4BCA0" file={M("tree_broadleaf_b")} points={veg.trees.filter((_, i) => i % 2 === 1)} />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      {/* the strongpoint: sandbag ring, dugouts, wire */}
      <group position={[TOP[0], topY, TOP[2]]}>
        <Sandbags path={ring(0, 0, 4.5, 16, 0)} courses={5} seed={61} />
        <Sandbags path={ring(-9, -4, 3.2, 12, 0)} courses={4} seed={62} />
        <Dugout pos={[0, 0, -2]} seed={63} />
        <Dugout pos={[-9, 0, -5]} seed={64} rotY={0.6} />
      </group>
      {[-20, -14].map((z, k) => (
        <group key={z} position={[0, assaultH(0, z), 0]}>
          <Wire a={[-22 + k * 3, z]} b={[22 - k * 2, z]} />
        </group>
      ))}
      {defenders.map((d) => (
        <Trooper key={"d" + d.i} side="french" pos={[d.x, topY + 0.15, d.z]} rotY={0} clip="Idle_Loop" t={t + d.i} seed={70 + d.i} pose="aim" shootEvery={0.45 + d.i * 0.1} />
      ))}
      {/* rushers carry their rifles across the chest (engine pose "port": butt at the right hip, both hands on the gun), not
          slung and empty-handed (review 4, item 24); they do not fire on the move */}
      {rushers.map((p) => (
        <Trooper key={"r" + p.i} side="pavn" pos={[p.x, assaultH(p.x, p.z), p.z]} rotY={Math.PI} clip="Crouch_Fwd_Loop" t={gaitTime("Crouch_Fwd_Loop", t * p.v) + p.i * 0.3} seed={80 + p.i} pose="port" />
      ))}
      {firers.map((f) => (
        <Trooper key={"f" + f.i} side="pavn" pos={[f.x, assaultH(f.x, f.z), f.z]} rotY={Math.PI} clip="Idle_Loop" t={t + f.i} seed={90 + f.i} pose="aim" shootEvery={lineBlocked(f, rushers) ? undefined : 0.5 + f.i * 0.07} />
      ))}
      {tracers.map((tr, i) => (
        <Tracer key={i} a={tr.a} b={tr.b} t={t - tr.t0} color={tr.c} />
      ))}
      <SmokeColumn at={[-60, assaultH(-60, -80), -80]} t={t} height={45} width={16} seed={4} />
      <SmokeColumn at={[45, assaultH(45, -95), -95]} t={t} height={38} width={13} seed={5} dark={0.7} />
      {ASSAULT_BLASTS.map((b, i) => (
        <Blast key={i} at={[b.x, assaultH(b.x, b.z), b.z]} t={t - b.at} size={b.size * 1.3} seed={100 + i} dirt="#7A6448" />
      ))}
    </group>
  );
};

// ---------------------------------------------------------------------------------------------
// Air attack on the eastern hills: two fighter-bombers dive one after the other, each releases a stick of three bombs.
// (owner 2/12/2026, 1:50: one pass with two bombs read as thin)
const P0 = new THREE.Vector3(-170, 70, -150), P1 = new THREE.Vector3(-25, 16, -45), P2 = new THREE.Vector3(140, 55, 20);
const FLY = 6.5; // seconds for the whole pass
/** the passes: start time and an offset of the whole flight path (the wingman flies a little south and higher) */
const PASSES = [
  { t0: 0, off: new THREE.Vector3(0, 0, 0), targets: [[-30, -26], [-22, -32], [-14, -38]] as [number, number][] },
  { t0: 2.6, off: new THREE.Vector3(18, 6, 16), targets: [[-4, -44], [4, -50], [12, -56]] as [number, number][] },
];
export const planeAt = (t: number, off = new THREE.Vector3()) => {
  const u = Math.min(1, Math.max(0, t / FLY));
  const p = new THREE.Vector3().copy(P0).multiplyScalar((1 - u) ** 2).addScaledVector(P1, 2 * u * (1 - u)).addScaledVector(P2, u * u).add(off);
  const d = new THREE.Vector3().copy(P1).sub(P0).multiplyScalar(2 * (1 - u)).addScaledVector(P2.clone().sub(P1), 2 * u).divideScalar(FLY);
  return { p, d };
};
const STICK = [2.2, 2.36, 2.52]; // release times within a pass (a stick of bombs, ~0.16 s apart)
const FALL = 1.35;
const bombs = PASSES.flatMap((ps) =>
  STICK.map((tr, i) => {
    const { p } = planeAt(tr, ps.off);
    const [x, z] = ps.targets[i];
    return { tr: ps.t0 + tr, from: [p.x, p.y - 1, p.z] as V3, at: [x, hillH(x, z), z] as V3, hit: ps.t0 + tr + FALL };
  }),
);
/** one whistle per stick (not per bomb) */
export const RELEASE = PASSES.map((ps) => ps.t0 + STICK[0]);
export const BOMB_HITS = bombs.map((b) => b.hit);
export const BOMB_POINTS = bombs.map((b) => ({ at: b.at, hit: b.hit }));
const bombPos = (b: (typeof bombs)[number], t: number): V3 | null => {
  const s = (t - b.tr) / FALL;
  if (s < 0 || s >= 1) return null;
  const e = s * s; // accelerating fall
  return [b.from[0] + (b.at[0] - b.from[0]) * s, b.from[1] + (b.at[1] - b.from[1]) * e, b.from[2] + (b.at[2] - b.from[2]) * s];
};

export const AirStrikeSet: React.FC = () => {
  const frame = useCurrentFrame();
  const t = frame / 30;

  return (
    <group>
      <GunSet2 blasts={bombs.map((b) => ({ at: b.at, hit: b.hit, radius: 24 }))} />
      {PASSES.map((ps, i) => {
        const tp = t - ps.t0;
        if (tp < 0 || tp >= FLY) return null;
        const { p, d } = planeAt(tp, ps.off);
        const yaw = Math.atan2(-d.z, d.x), pitch = Math.atan2(d.y, Math.hypot(d.x, d.z));
        return <Fighter key={"pl" + i} pos={[p.x, p.y, p.z]} rot={[0, yaw, pitch]} prop={tp * 45} />;
      })}
      {bombs.map((b, i) => (
        <group key={i}>
          {(() => {
            const bp = bombPos(b, t);
            return bp ? <Bomb from={bp} vel={[b.at[0] - b.from[0], -60, b.at[2] - b.from[2]]} t={0} ground={-1e9} /> : null;
          })()}
          <Blast at={b.at} t={t - b.hit} size={i % 3 === 1 ? 2.6 : 2.1} seed={200 + i} plate />
        </group>
      ))}
    </group>
  );
};
