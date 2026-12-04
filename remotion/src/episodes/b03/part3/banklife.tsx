// b03 Part 3 · BankLife: people on the south bank of the Bến Hải, ~350 m below the 1952 Hiền Lương bridge (real terrain,
// river3d.tsx). Coordinator ruling 4/12: NO ferry (boat type and crossing details unsourced); villagers in the sourced 1954
// rural / dân công look (b01 U3: brown shirt, rolled trousers, conical hat = Trooper side "porter", civilian kit) doing
// sourced everyday work: walking the dike with a carrying pole and hoeing a field. U-P3-12: people still lived and moved
// along the line in 1954–56. U-P3-14: no season-specific work (no transplanting/harvest), no fishing boats. Generic figures.
import React, { useMemo } from "react";
import * as THREE from "three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { RiverDescent, TerrainCtx, atS, S_HL, SUN_DAY } from "./river3d";
import { CamPose } from "../../../components/battle3d/air/camera";
import { Look, V3 } from "../../../components/battle3d/Stage";
import { Folk } from "./people/folk";
import { fbm } from "../../../components/battle3d/tex";

// the spot: river centre 350 m downstream of Hiền Lương, axes T (upstream) and N (towards the south bank)
const C0 = atS(S_HL - 350);
const T = atS(S_HL - 330).sub(atS(S_HL - 370)).setY(0).normalize();
const N = (() => {
  const n = new THREE.Vector3(-T.z, 0, T.x);
  return n.z < 0 ? n.negate() : n;
})();
const at = (along: number, off: number) => C0.clone().addScaledVector(T, along).addScaledVector(N, off);
const DIKE_OFF = 62;
const CAM_A = at(-15, 58.2), CAM_B = at(-16.6, 58.6);
const CLEAR = { x: at(0, 64).x, z: at(0, 64).z, r: 60 };

const LOOK_BANK: Look = {
  bg: "#9AA6AC", fog: "#9CA8AE", fogDensity: 0.0006, near: 0.2, far: 170000,
  sun: { pos: SUN_DAY, color: "#FFF0DA", intensity: 3.3, shadow: 60 },
  hemi: { sky: "#B4C4D6", ground: "#5A5644", intensity: 0.75 }, ambient: 0.06, exposure: 0.36,
  focus: 14, aperture: 0, ink: 0.03, inkFade: [20, 200], ao: 0, vignette: 0.25, saturation: 1.08, bloom: 0.12, bloomThreshold: 1.3, godRays: 0,
  warm: "#F4E6CC", cool: "#30425A",
};

// camera: low (eye ~1.8 m over the dike foot), slow dolly up the bank, looking upstream past the dike to the bridge
let groundRef: ((x: number, z: number) => number) | null = null;
const camPose = (dur: number) => (t: number): CamPose => {
  const k = Math.min(1, Math.max(0, t / dur));
  const e = k * k * (3 - 2 * k);
  const p = CAM_A.clone().lerp(CAM_B, e);
  const g = groundRef ? groundRef(p.x, p.z) : 2;
  p.y = g + 1.7;
  const look = at(240, 44);
  look.y = (groundRef ? groundRef(look.x, look.z) : 2) + 1.0;
  return { pos: p, look, fov: 40 };
};
/** v1: low and close on the two hoers (3/4 front), the river and the far bank behind them; slow push in */
const camPose1 = (dur: number) => (t: number): CamPose => {
  const k = Math.min(1, Math.max(0, t / dur));
  const e = k * k * (3 - 2 * k);
  const p = at(23.6, 80.5).lerp(at(24.4, 79.4), e);
  p.y = (groundRef ? groundRef(p.x, p.z) : 2) + 1.35;
  const look = at(29.5, 69.5);
  look.y = (groundRef ? groundRef(look.x, look.z) : 2) + 0.9;
  return { pos: p, look, fov: 36 };
};
/** v2: on the dike behind the pole carrier, following him upstream toward the bridge (camera keeps ~4.5 m behind) */
const V2_A0 = -12;
const camPose2 = (dur: number) => (t: number): CamPose => {
  void dur;
  const along = V2_A0 - 5.2 + 1.0 * t;
  const p = at(along, DIKE_OFF - 3.6);
  p.y = (groundRef ? dikeTop(groundRef, along) : 3) + 1.6;
  const look = at(along + 30, DIKE_OFF + 3.5);
  look.y = (groundRef ? dikeTop(groundRef, along + 45) : 3) + 0.8;
  return { pos: p, look, fov: 42 };
};
const CAMS = [camPose, camPose1, camPose2];

/** earth dike along the bank (from `along` a0 to a1 at offset DIKE_OFF): ~0.9 m high, 2.2 m top, grassy sides */
const dikeTop = (g: (x: number, z: number) => number, along: number) => {
  // smooth the DSM under the dike (average over 10 m) so the crest is a level path
  let s = 0;
  for (let k = -2; k <= 2; k++) {
    const p = at(along + k * 2.5, DIKE_OFF);
    s += g(p.x, p.z);
  }
  return s / 5 + 0.9;
};
const Dike: React.FC<{ ground: (x: number, z: number) => number }> = ({ ground }) => {
  const geo = useMemo(() => {
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const prof = [-3.6, -1.1, 1.1, 3.6]; // across: foot, crest, crest, foot
    const grass = new THREE.Color("#6E7A48"), path = new THREE.Color("#8C7A5C");
    let n = 0;
    for (let a = -40; a <= 160; a += 1.5) {
      const top = dikeTop(ground, a);
      prof.forEach((o, j) => {
        const p = at(a, DIKE_OFF + o);
        const y = j === 1 || j === 2 ? top : ground(p.x, p.z) - 0.2;
        pos.push(p.x, y, p.z);
        const c = (j === 1 || j === 2 ? path : grass).clone().multiplyScalar(0.9 + fbm(a * 0.2, j, 3, 2) * 0.2);
        col.push(c.r, c.g, c.b);
      });
      if (n) {
        const b = (n - 1) * 4, c = n * 4;
        for (let j = 0; j < 3; j++) idx.push(b + j, c + j, b + j + 1, b + j + 1, c + j, c + j + 1);
      }
      n++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [ground]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
};

/** hoed field beside the dike: plots of turned earth between low bunds (no crop: season unsourced, U-P3-14) */
const FIELD = { a0: -30, a1: 30, o0: 66, o1: 92 };
const Field: React.FC<{ ground: (x: number, z: number) => number }> = ({ ground }) => {
  const geo = useMemo(() => {
    const NA = 120, NO = 52;
    const pos: number[] = [], col: number[] = [], idx: number[] = [];
    const soil = new THREE.Color("#6A5440"), dry = new THREE.Color("#8A7458"), bund = new THREE.Color("#7C7A4E");
    for (let i = 0; i <= NA; i++)
      for (let j = 0; j <= NO; j++) {
        const a = FIELD.a0 + ((FIELD.a1 - FIELD.a0) * i) / NA, o = FIELD.o0 + ((FIELD.o1 - FIELD.o0) * j) / NO;
        const p = at(a, o);
        // bunds every 12 m along and 9 m across, 0.3 m high, 0.8 m wide; furrows from hoeing
        const da = Math.abs(((a + 300) % 12) - 6), dO = Math.abs(((o + 300) % 9) - 4.5);
        const kb = Math.max(1 - Math.min(1, Math.abs(da - 6) / 0.6), 1 - Math.min(1, Math.abs(dO - 4.5) / 0.6));
        const furrow = Math.sin(o * 9) * 0.03;
        const y = ground(p.x, p.z) + 0.06 + kb * 0.28 + (1 - kb) * furrow;
        pos.push(p.x, y, p.z);
        const c = soil.clone().lerp(dry, fbm(a * 0.15, o * 0.15, 5, 2)).lerp(bund, kb).multiplyScalar(0.9 + (furrow + 0.03) * 2);
        col.push(c.r, c.g, c.b);
        if (i && j) {
          const k = i * (NO + 1) + j;
          idx.push(k - NO - 2, k - 1, k - NO - 1, k - 1, k, k - NO - 1);
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [ground]);
  return (
    <mesh geometry={geo} receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} side={THREE.DoubleSide} />
    </mesh>
  );
};
/** grass tufts on the bank and the dike sides near the camera (instanced blades), foreground texture */
const Tufts: React.FC<{ ground: (x: number, z: number) => number }> = ({ ground }) => {
  const mesh = useMemo(() => {
    const blade = new THREE.ConeGeometry(0.025, 0.45, 3);
    blade.translate(0, 0.22, 0);
    const N = 9000;
    const m = new THREE.InstancedMesh(blade, new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 1 }), N);
    const r = mulberry(5);
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), c = new THREE.Color();
    let n = 0;
    while (n < N) {
      const a = -40 + r() * 60, o = 46 + r() * 20;
      if (Math.abs(o - DIKE_OFF) < 1.3) continue; // keep the crest path bare
      const p = at(a, o);
      const top = Math.abs(o - DIKE_OFF) < 3.6 ? dikeTop(ground, a) - (Math.abs(o - DIKE_OFF) - 1.1) * 0.36 : ground(p.x, p.z);
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.7, r() * 6.28, (r() - 0.5) * 0.7));
      const h = 0.5 + r() * 0.9;
      sc.set(1, h, 1);
      M.compose(new THREE.Vector3(p.x, top - 0.03, p.z), q, sc);
      m.setMatrixAt(n, M);
      c.set("#7E8C4E").multiplyScalar(0.7 + r() * 0.5).lerp(new THREE.Color("#A59A62"), r() * 0.4);
      m.setColorAt(n, c);
      n++;
    }
    m.receiveShadow = true;
    return m;
  }, [ground]);
  return <primitive object={mesh} />;
};
const mulberry = (a: number) => () => {
  a |= 0;
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const People: React.FC<{ c: TerrainCtx; v: number }> = ({ c, v }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = f / fps;
  groundRef = c.ground;
  const down = Math.atan2(-T.x, -T.z), up = Math.atan2(T.x, T.z), towardN = Math.atan2(N.x, N.z);
  // walkers on the dike: a0 (m along the river at t = 0), dir +1 = upstream (away from the v0 camera), -1 = downstream
  const walkers =
    v === 2
      ? [
          { seed: 33, a0: V2_A0, load: "pole" as const, sp: 1.0, dir: 1 },
          { seed: 71, a0: V2_A0 + 14, load: "pole" as const, sp: 0.95, dir: 1 },
          { seed: 83, a0: V2_A0 + 30, load: "pole" as const, sp: 1.0, dir: -1 },
          { seed: 97, a0: V2_A0 + 21, load: "none" as const, sp: 1.05, dir: 1 },
        ]
      : [
          { seed: 31, a0: -3.5, load: "pole" as const, sp: 1.0, dir: -1 },
          { seed: 47, a0: 4.5, load: "pole" as const, sp: 0.95, dir: -1 },
        ];
  const hoers = [
    { seed: 54, a: 26, o: 68.5, rot: 0.75 },
    { seed: 62, a: 33, o: 71.5, rot: -0.8 },
  ];
  return (
    <group>
      <Dike ground={c.ground} />
      <Field ground={c.ground} />
      <Tufts ground={c.ground} />
      {walkers.map((w) => {
        const along = w.a0 + w.dir * w.sp * t;
        // two-way traffic keeps to either side of the crest
        const p = at(along, DIKE_OFF + (w.dir > 0 ? -0.35 : 0.35));
        return <Folk key={w.seed} kind="villager" seed={w.seed} load={w.load} pos={[p.x, dikeTop(c.ground, along), p.z]} rotY={w.dir > 0 ? up : down} dist={w.sp * t + w.seed} t={t} />;
      })}
      {hoers.map((h) => {
        const p = at(h.a, h.o);
        return <Folk key={h.seed} kind="villager" seed={h.seed} load="hoe" pos={[p.x, c.ground(p.x, p.z) + 0.08, p.z]} rotY={towardN + h.rot} t={t + h.seed * 0.11} />;
      })}
    </group>
  );
};
const EXTRAS = [0, 1, 2].map((v) => (c: TerrainCtx) => <People c={c} v={v} />);

/** v0: dike toward the camera, bridge behind (seg 75 / "elections never held"); v1: hoers close; v2: following the carrier
 *  up the dike toward the bridge. Each ~4.5–5 s. */
export const BankLife: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => <RiverDescent dur={dur} camPose={CAMS[v] ?? camPose} look={LOOK_BANK} clear={CLEAR} extra={EXTRAS[v] ?? EXTRAS[0]} />;
export const BANK_SPOT: V3 = [C0.x, 0, C0.z];
