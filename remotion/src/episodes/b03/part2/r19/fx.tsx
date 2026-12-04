// Route 19 effects. Soft sprites only (CLAUDE.md: no many-faced spheres; R5 continuous emission, R6 no hard lines).
// Fire from the NORTH slopes (U-R19-9/-10, Fall p. 195–198): machine-gun tracers and small muzzle flashes, mortar bursts as brown
// dust, recoilless backblast puffs, one ammunition truck burning (no explosion shown, no person hit or shown hit).
// Everything is a pure function of the event clock t (seconds).
import React, { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { LAYER_FX, V3 } from "../../../../components/battle3d/Stage";
import { SpriteCloud, Particle } from "../../../../components/battle3d/sprites";
import { columnS, COLUMN, h1, Road, SPEED, T_BURN, T_FIRE, UNIT_LEN, WIND } from "./geo";
import { TRUCK } from "./vehicles";

const DUST = new THREE.Color("#B9A27E"), DUST_D = new THREE.Color("#8E7A5C");

/** Dust raised by the moving column: puffs on a FIXED emission-time grid (no popping, no beads), from each vehicle's rear wheels,
 *  strength ∝ its speed, drifting with the wind, settling when the column halts. */
export const ColumnDust: React.FC<{ road: Road; t: number; life?: number; dt?: number; k?: number; size?: number; max?: number; only?: number[] }> = ({ road, t, life = 9, dt = 0.1, k = 1, size = 1, max = 3000, only }) => {
  const items: Particle[] = [];
  const n0 = Math.floor((t - life) / dt), n1 = Math.floor(t / dt);
  for (let n = n1; n >= n0 && items.length < max; n--) {
    const te = n * dt;
    const age = t - te;
    if (age < 0) continue;
    const S = columnS(te), S2 = columnS(te + 0.2);
    for (let i = 0; i < COLUMN.length; i++) {
      if (only && !only.includes(i)) continue;
      const v = (S2[i] - S[i]) / 0.2;
      const sp = Math.min(1, Math.max(0, v / SPEED));
      if (sp < 0.03) continue;
      const tow = COLUMN[i] === "gunTruck";
      const back = (tow ? TRUCK.b + 6.0 : COLUMN[i] === "jeep" ? 1.2 : TRUCK.b + 0.6) + 0.5;
      const p = road.at(S[i] - back);
      const hs = h1(n * 131 + i * 7919);
      const hs2 = h1(n * 977 + i * 31 + 5);
      const u = age / life;
      const grow = 1 - Math.exp(-age * 0.9);
      const side = (hs - 0.5) * 2;
      items.push({
        p: [p[0] + WIND[0] * age * 0.8 + side * (1.2 + 2.6 * grow), p[1] + 0.6 + 2.2 * grow + age * 0.12, p[2] + WIND[2] * age * 0.8 + (hs2 - 0.5) * 2.2 * grow],
        size: size * (2.0 + 5.5 * Math.sqrt(age)) * (0.85 + hs2 * 0.3),
        rot: hs * 6.28 + age * 0.1 * (hs2 - 0.5),
        alpha: k * 0.16 * sp * Math.min(1, age * 3) * (1 - u) * (1 - u),
        variant: Math.floor(hs2 * 4) % 4,
        col: DUST.clone().lerp(DUST_D, hs * 0.5),
      });
    }
  }
  return <SpriteCloud items={items} kind="smoke" max={max} />;
};

// ---------------------------------------------------------------------------------------------------------------
// The ambush fire plan (illustrative timing; only the kinds of fire and the direction are sourced)
export type MG = { at: V3; aim: V3[]; burst0: number; seed: number };
export type Burst = { at: V3; t0: number; size: number; seed: number };
export type Backblast = { at: V3; dir: V3; t0: number; hit: V3 };

/** machine-gun rounds: bursts of 6–10 rounds at ~9/s, every 4th a tracer (tracer ratio unsourced: only drawn rounds matter) */
const mgRounds = (g: MG, t: number) => {
  const out: { t0: number; a: V3; b: V3 }[] = [];
  let tb = g.burst0;
  let k = 0;
  while (tb < t) {
    const n = 6 + Math.floor(h1(g.seed * 17 + k) * 5);
    const aim = g.aim[k % g.aim.length];
    for (let i = 0; i < n; i++) {
      const tr = tb + i * 0.11;
      if (tr > t) break;
      if (i % 2) continue; // drawn rounds only (every other: the far shot shows ~4–5 streaks per burst)
      const j1 = h1(g.seed * 1000 + k * 37 + i), j2 = h1(g.seed * 2000 + k * 37 + i), j3 = h1(g.seed * 3000 + k * 37 + i);
      out.push({ t0: tr, a: g.at, b: [aim[0] + (j1 - 0.5) * 14, aim[1] + (j3 - 0.5) * 1.5, aim[2] + (j2 - 0.5) * 10] });
    }
    tb += n * 0.11 + 0.7 + h1(g.seed * 5 + k) * 0.9;
    k++;
  }
  return out;
};

/** Tracer streaks as soft camera-facing ribbons (head bright, tail fading; R6), + small orange muzzle flashes at the guns. */
export const Tracers: React.FC<{ guns: MG[]; t: number; speed?: number; len?: number; width?: number; flash?: number }> = ({ guns, t, speed = 620, len = 34, width = 0.9, flash = 1 }) => {
  const { camera } = useThree();
  const MAXS = 400;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(MAXS * 6 * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(MAXS * 6 * 3), 3));
    return g;
  }, []);
  const mat = useMemo(
    () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, fog: false }),
    [],
  );
  const mesh = useRef<THREE.Mesh>(null);
  const rounds = useMemo(() => guns.flatMap((g) => mgRounds(g, t + 0.0001)), [guns, t]);
  useFrame(() => {
    const P = geo.attributes.position as THREE.BufferAttribute, Cc = geo.attributes.color as THREE.BufferAttribute;
    let q = 0;
    const cam = camera.position;
    const hot = new THREE.Color("#FFC27A").multiplyScalar(7), tail = new THREE.Color("#FF8A3A").multiplyScalar(0.0);
    for (const r of rounds) {
      const A = new THREE.Vector3(...r.a), Bv = new THREE.Vector3(...r.b);
      const L = A.distanceTo(Bv);
      const d = (t - r.t0) * speed;
      if (d < 0 || d > L + len || q >= MAXS) continue;
      const dir = Bv.clone().sub(A).normalize();
      const head = A.clone().addScaledVector(dir, Math.min(L, d));
      const tl = A.clone().addScaledVector(dir, Math.max(0, d - len));
      if (head.distanceTo(tl) < 0.5) continue;
      // width grows with distance from the lens so a far stream still reads (~2 px), never a laser line
      const mid = head.clone().add(tl).multiplyScalar(0.5);
      const w = width * Math.max(1, mid.distanceTo(cam) / 900);
      const side = new THREE.Vector3().crossVectors(dir, mid.clone().sub(cam).normalize()).normalize().multiplyScalar(w / 2);
      const quad = [tl.clone().add(side), tl.clone().sub(side), head.clone().add(side), head.clone().sub(side)];
      const cols = [tail, tail, hot, hot];
      const order = [0, 1, 2, 1, 3, 2];
      for (let k2 = 0; k2 < 6; k2++) {
        const o = order[k2];
        P.setXYZ(q * 6 + k2, quad[o].x, quad[o].y, quad[o].z);
        Cc.setXYZ(q * 6 + k2, cols[o].r, cols[o].g, cols[o].b);
      }
      q++;
    }
    geo.setDrawRange(0, q * 6);
    P.needsUpdate = Cc.needsUpdate = true;
    geo.computeBoundingSphere();
  });
  // muzzle flashes: a 2-frame orange star at the gun for each drawn round (small: flash safety, far shot)
  const flashes: Particle[] = [];
  if (flash > 0)
    for (const g of guns)
      for (const r of rounds) {
        if (r.a !== g.at) continue;
        const age = t - r.t0;
        if (age < 0 || age > 0.07) continue;
        flashes.push({ p: [g.at[0], g.at[1] + 0.2, g.at[2]], size: 2.2 * flash, rot: r.t0 * 13, alpha: 1 - age / 0.07, variant: Math.floor(r.t0 * 7) % 4, col: new THREE.Color("#FFB45A").multiplyScalar(5) });
      }
  return (
    <group>
      <mesh ref={mesh} geometry={geo} material={mat} layers={LAYER_FX} frustumCulled={false} renderOrder={9} />
      {flashes.length ? <SpriteCloud items={flashes} kind="fire" max={64} /> : null}
    </group>
  );
};

/** Mortar / recoilless impact (R5, QA r1 "static brown balls"): a fountain of dust EMITTED CONTINUOUSLY over the first 0.7 s on a
 *  fine time grid (sub-frame), each puff thrown up and out with drag, then rising slowly and drifting with the wind; puffs grow
 *  (s0 + k·√age) and their alpha ∝ spacing/size, so the cloud is one soft volume that spreads and thins. Brief small flash. */
export const DustBursts: React.FC<{ bursts: Burst[]; t: number }> = ({ bursts, t }) => {
  const smoke: Particle[] = [], fire: Particle[] = [];
  const EMIT = 0.7, DT = 1 / 120, LIFE = 11;
  for (const b of bursts) {
    const age0 = t - b.t0;
    if (age0 < 0 || age0 > LIFE + EMIT) continue;
    const s = b.size;
    const n = Math.round(EMIT / DT);
    for (let i = 0; i < n; i++) {
      const te = i * DT;
      const a = age0 - te;
      if (a <= 0) break;
      const hA = h1(b.seed * 977 + i), hB = h1(b.seed * 331 + i * 3), hC = h1(b.seed * 113 + i * 7);
      // early puffs are thrown high and fast, later ones low and wide (the fountain collapses into a spreading skirt)
      const k = te / EMIT;
      const ang = hA * 6.283;
      const vUp = s * (16 * (1 - k) + 3) * (0.75 + 0.5 * hB), vOut = s * (4 + 9 * k) * (0.6 + 0.8 * hC);
      const tau = 0.45;
      const drag = tau * (1 - Math.exp(-a / tau));
      const rise = vUp * drag + 0.35 * a;
      const out = vOut * drag + 0.25 * a;
      const u = a / LIFE;
      const size = s * (1.0 + 1.6 * Math.sqrt(a)) * (0.85 + 0.3 * hB);
      const spacing = (vUp + vOut) * Math.exp(-a / tau) * DT + 0.08 * s;
      smoke.push({
        p: [b.at[0] + Math.cos(ang) * out + WIND[0] * a * 1.2, b.at[1] + 0.3 + rise, b.at[2] + Math.sin(ang) * out + WIND[2] * a * 1.2],
        size,
        rot: hA * 6 + a * 0.12 * (hC - 0.5),
        alpha: Math.min(0.55, Math.min(1, a * 10) * (6 * spacing) / size + 0.06) * (1 - u) * (1 - u),
        variant: i % 4,
        col: new THREE.Color("#A08A68").lerp(new THREE.Color("#73624A"), hB * 0.7).multiplyScalar(1 - 0.15 * (1 - k)),
      });
    }
    if (age0 < 0.12) fire.push({ p: [b.at[0], b.at[1] + 1.2 * s, b.at[2]], size: 5 * s, rot: b.seed, alpha: 1 - age0 / 0.12, variant: b.seed % 4, col: new THREE.Color("#FFD08A").multiplyScalar(4) });
  }
  return (
    <group>
      <SpriteCloud items={smoke} kind="smoke" max={1800} />
      {fire.length ? <SpriteCloud items={fire} kind="fire" max={32} /> : null}
    </group>
  );
};

/** Recoilless-gun backblast: a fan of pale dust/smoke blown out BEHIND the gun (opposite its line of fire) + a quick flash;
 *  the round's impact is a DustBurst at `hit` (pass it in the burst list). */
export const Backblasts: React.FC<{ shots: Backblast[]; t: number }> = ({ shots, t }) => {
  const smoke: Particle[] = [], fire: Particle[] = [];
  for (const b of shots) {
    const age = t - b.t0;
    if (age < 0 || age > 8) continue;
    const back = new THREE.Vector3(...b.dir).normalize().negate();
    // jet emitted over 0.25 s on a sub-frame grid (continuous fan, not separate puffs), each puff decelerating with drag
    for (let i = 0; i < 40; i++) {
      const te = i / 160;
      const a = age - te;
      if (a <= 0) break;
      const hA = h1(i * 13 + Math.round(b.t0 * 100)), hB = h1(i * 7 + 3 + Math.round(b.t0 * 100));
      const d = 0.35 * (30 + 25 * hA) * (1 - Math.exp(-a / 0.35));
      const spread = (hB - 0.5) * d * 0.6;
      const u = a / 8;
      const size = 1.0 + 2.2 * Math.sqrt(a) + d * 0.18;
      smoke.push({
        p: [b.at[0] + back.x * d - back.z * spread + WIND[0] * a, b.at[1] + 0.4 + d * 0.12 + a * 0.4, b.at[2] + back.z * d + back.x * spread + WIND[2] * a],
        size,
        rot: hA * 6 + a * 0.1,
        alpha: Math.min(0.5, Math.min(1, a * 12) * 1.6 / size + 0.05) * (1 - u) * (1 - u),
        variant: i % 4,
        col: new THREE.Color("#B9AE96").lerp(new THREE.Color("#8F8572"), hB),
      });
    }
    if (age < 0.08) fire.push({ p: [b.at[0], b.at[1] + 0.5, b.at[2]], size: 3.2, rot: b.t0, alpha: 1 - age / 0.08, variant: 1, col: new THREE.Color("#FFC67E").multiplyScalar(4) });
  }
  return (
    <group>
      <SpriteCloud items={smoke} kind="smoke" max={200} />
      {fire.length ? <SpriteCloud items={fire} kind="fire" max={16} /> : null}
    </group>
  );
};

/** The burning ammunition truck: flames on the bed (orange, never red: R4) and a continuous smoke column (evenly phased particles,
 *  size ≫ spacing, low alpha; INBOX Part 3 `ThinSmoke` lesson), bending with the wind. No explosion is drawn (none sourced on
 *  screen; Fall mentions ammunition trucks exploding, but a blast next to the column would read as casualties). */
export const TruckFire: React.FC<{ at: V3; t: number; t0?: number; scale?: number }> = ({ at, t, t0 = T_BURN, scale = 1 }) => {
  const age = t - t0;
  if (age < 0) return null;
  // a rising, widening plume (R5): puffs emitted every DT from the burning load (sub-frame), hot fast climb that slows, widening
  // with age, bent downwind; alpha ∝ spacing/size so the column thins as it spreads; dark at the base, greyer with height
  const DT = 1 / 40, LIFE = 18;
  const smoke: Particle[] = [];
  const n0 = Math.max(0, Math.floor((age - LIFE) / DT)), n1 = Math.floor(age / DT);
  for (let n = n0; n <= n1; n++) {
    const a = age - n * DT;
    if (a < 0) continue;
    const u = a / LIFE;
    const hA = h1(n * 31 + 7), hB = h1(n * 17 + 3);
    const v0 = 8 * scale, tau = 3.5;
    const rise = v0 * tau * (1 - Math.exp(-a / tau)) + 0.9 * a;
    const vNow = v0 * Math.exp(-a / tau) + 0.9;
    const size = scale * (2.2 + 1.5 * a) * (0.9 + 0.2 * hB);
    const spread = 0.4 * size;
    const bend = a * a * 0.09;
    smoke.push({
      p: [at[0] + WIND[0] * (a * 1.5 + bend) + (hA - 0.5) * spread, at[1] + 2.2 * scale + rise, at[2] + WIND[2] * (a * 1.5 + bend) + (hB - 0.5) * spread],
      size,
      rot: hA * 6 + a * 0.06,
      alpha: Math.min(0.6, (7 * vNow * DT) / size + 0.05) * Math.min(1, a * 3) * Math.min(1, age * 0.8) * (1 - u),
      variant: n % 4,
      col: new THREE.Color("#3A3632").lerp(new THREE.Color("#7A7266"), Math.min(1, u * 2.2)),
    });
  }
  const fire: Particle[] = [];
  const grow = Math.min(1, age / 1.5);
  for (let i = 0; i < 18; i++) {
    const l = 0.6 + h1(i * 5) * 0.6;
    const a = (((age + 50) / l + h1(i * 9)) % 1) * l;
    const u = a / l;
    fire.push({
      p: [at[0] + (h1(i * 3) - 0.5) * 3.2 * scale, at[1] + (1.7 + u * 2.4) * scale, at[2] + (h1(i * 13) - 0.5) * 2.0 * scale],
      size: scale * grow * (1.6 - 0.8 * u),
      rot: h1(i) * 6 + u,
      alpha: Math.min(1, u * 6) * (1 - u),
      variant: i % 4,
      col: new THREE.Color("#FFD08A").lerp(new THREE.Color("#E0782A"), u).multiplyScalar(4.5),
    });
  }
  const flick = 1 + 0.05 * Math.sin(age * 13) + 0.04 * Math.sin(age * 23.7);
  return (
    <group>
      <SpriteCloud items={fire} kind="fire" max={18} />
      <SpriteCloud items={smoke} kind="smoke" max={760} />
      <pointLight position={[at[0], at[1] + 3 * scale, at[2]]} intensity={900 * grow * flick * scale} distance={0} decay={2} color="#FFB060" />
    </group>
  );
};

/** column arc lengths at t with the rear axle offset for each unit (helper for scenes) */
export const unitBack = (i: number) => UNIT_LEN[COLUMN[i]] / 2;
export { T_FIRE };
