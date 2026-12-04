// Builder B, group 2: the Việt Minh march and supply (b03 Part 1 shots #25, #26, #29–#32, #47).
// Sources: N (the People's Army moving up to Điện Biên Phủ), F1, F6 (Việt Minh 105 mm howitzers: presence only), R1 (route),
// R2 (Giáp: from Tuần Giáo only "a horse track nearly 100 km long", which "had to be opened urgently for vehicles"),
// U2 (bộ đội: long-sleeved cloth tunic, leaf-covered helmet with the plain yellow-star-on-red badge, rubber sandals), U3
// (dân công: brown shirts, black trousers, conical hat or scarf; loaded cargo bicycles), U9 (captured French rifles).
// OFF for lack of a source (R9): picks, shovels, baskets (no U row), trucks, horses, flags, cooking fires in close-up.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { useFrame } from "@react-three/fiber";
import { Stage, CamKeys, Look, V3 } from "../../../../components/battle3d/Stage";
import { InstancedGlb } from "../../../../components/battle3d/dem";
import { Mist } from "../../../../components/battle3d/terrain";
import { useQuality } from "../../../../components/battle3d/quality";
import { fbm, skyTex, smooth } from "../../../../components/battle3d/tex";
import { lookClose } from "../../../b01/demo/DbpDemo";
import { TEX, M } from "../../../b01/demo/sets3d";
import { gripPose } from "./setsB";
import { Trooper, gaitTime } from "../../../../components/battle3d/troops";
import { useRoadWorld, ForestRoadSet, Walkers, BikeFile, HaulRig, CrownTrees, PorterBikeRigDown, BIKE_DBG, scatter, LEAF, PAVN_WARM, Pt , StableSplat } from "./setsB";

const useT = () => useCurrentFrame() / 30;
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// =============================================================================================
// #25 p1-vmColumn (93.95–98.20 s, 128 f): a file of bộ đội on the forest road, late afternoon; the column walks WEST
// towards the low sun, so the warm light is on their faces; camera low (0.85 m) 3/4 in front at the roadside, 70 mm-ish
// lens. Packs and slung rifles (bug 69 angle is the engine's). Step rate = speed (gaitTime). NEW camera/light/subject:
// prototype "porters" = porters + bikes, sunny morning, 1.2 m, fov 40.
const R25: [number, number][] = [[95, 30], [70, 18], [45, 10], [20, 6], [-5, 8], [-30, 16], [-55, 28], [-80, 36]];
const base25 = (x: number, z: number) => 0.035 * x + (fbm(x * 0.03, z * 0.03, 5) - 0.5) * 6;
const AREA25: [number, number, number, number] = [-110, -60, 120, 90];
const CLEAR25: [number, number, number][] = [[-15, 16, 10]];
const look25 = (): Look =>
  lookClose({
    sky: skyTex("#6F8CA8", "#D7BFA0", "#EFD2AE"),
    fogDensity: 0.0025,
    fog: "#D9C2A2",
    sun: { pos: [-120, 30, 60], color: "#FFCB98", intensity: 2.4, shadow: 50, target: [-5, 0, 10] },
    hemi: { sky: "#D9D2C8", ground: "#4A5666", intensity: 0.66 },
    godRays: 0,
    bloom: 0.18,
    exposure: 1.12,
    focus: 9,
    aperture: 0.28,
    inkFade: [12, 160],
  });
export const ShotVmColumn: React.FC<{ dur: number }> = ({ dur }) => {
  // south side of the road, 4.5 m off it, the column coming diagonally towards and past the lens (3/4 front)
  const cam: CamKeys = { from: [-13.6, 0, 13.4], to: [-12.9, 0, 13.1], lookFrom: [6, 0, 5.6], lookTo: [4.5, 0, 5.9], fov: 27, sway: 0.25, focus: 9, aperture: 0.3 };
  return (
    <AbsoluteFill>
      <Stage look={look25()} cam={useGroundCam(cam, R25, base25, 1.05, 1.15)} dur={dur}>
        <Set25 />
      </Stage>
    </AbsoluteFill>
  );
};
const Set25: React.FC = () => {
  const t = useT();
  const w = useRoadWorld(R25, base25, 1.9);
  // column walking west (towards decreasing x = increasing s along R25), 1.15 m/s (marching pace)
  const sLead = w.path.len * 0.56;
  return (
    <ForestRoadSet w={w} area={AREA25} clear={CLEAR25} mist={0} density={1.4} bambooAway={45}>
      <Walkers w={w} t={t} n={11} s0={sLead} gap={1.75} speed={1.15} dirn={1} side="pavn" seed={3} dressOpts={PAVN_WARM} />
    </ForestRoadSet>
  );
};

/** camera keys given in x/z, heights = road-world ground + eye height (camera never under the ground) */
const useGroundCam = (c: CamKeys, pts: [number, number][], base: (x: number, z: number) => number, eye: number, lookH: number, width = 1.9): CamKeys => {
  const w = useRoadWorld(pts, base, width);
  return useMemo(() => {
    const g = (p: V3, dy: number): V3 => [p[0], w.h(p[0], p[2]) + dy, p[2]];
    return { ...c, from: g(c.from, eye + c.from[1]), to: g(c.to, eye + c.to[1]), lookFrom: g(c.lookFrom, lookH + c.lookFrom[1]), lookTo: g(c.lookTo ?? c.lookFrom, lookH + (c.lookTo ?? c.lookFrom)[1]) };
  }, [c, w, eye, lookH]);
};

// =============================================================================================
// #26 p1-gunRoadDusk (98.20–102.55 s, 131 f): a 105 mm howitzer on tyres (F6) hauled by two rope teams along a LEVEL
// forest road at dusk, long lens from across a gully, moving left → right. Ropes over the right shoulder, fists stacked in
// front of the chest (pose "pull", LiveRope through the fists: R1, bugs 30, 40, 62–64). NEW: prototype haul = uphill,
// overcast, 40° lens close; here level road, dusk, 11° lens at 44 m.
const h26 = (x: number, z: number) => {
  const n = (fbm(x * 0.05, z * 0.05, 7) - 0.5) * 1.0;
  const road = 1 - smooth(3.2, 5.5, Math.abs(x));
  const gully = -7.5 * Math.exp(-(((x - 20) / 7.5) ** 2));
  const behind = x < -6 ? -Math.min(4, (-x - 6) * 0.08) : 0; // falls away a little behind the road: open sky band
  const near = x > 30 ? (x - 30) * 0.05 : 0;
  return (gully + behind + near + n) * (1 - road) + (fbm(z * 0.08, 3.1, 2) - 0.5) * 0.15 * road;
};
/** dusk: warm sun low on the LEFT of the frame (from +z, a little behind the road), haze, a bright sky band above the
 *  far treeline so the team reads as silhouettes with warm rims */
const look26 = (): Look =>
  lookClose({
    sky: skyTex("#5C6E8A", "#E0A578", "#F6CF98"),
    fogDensity: 0.0065,
    fog: "#D9A983",
    far: 1200,
    sun: { pos: [-30, 16, 140], color: "#FFAE68", intensity: 3.0, shadow: 40, target: [0, 0, 0] },
    hemi: { sky: "#C9A894", ground: "#46505C", intensity: 0.75 },
    godRays: 0,
    bloom: 0.18,
    exposure: 1.0,
    focus: 44,
    aperture: 0.12,
    inkFade: [30, 260],
  });
export const ShotGunRoadDusk: React.FC<{ dur: number }> = ({ dur }) => {
  const d = dur / 30;
  const gz0 = 5.5, sp = 0.5;
  const cz = (t: number) => gz0 - t * sp - 2.6; // frame centre between the gun and the lead men
  const cam: CamKeys = { from: [44, h26(44, cz(0)) + 0.55, cz(0) + 1.5], to: [44, h26(44, cz(d)) + 0.52, cz(d) + 0.9], lookFrom: [0, 1.75, cz(0)], lookTo: [0, 1.75, cz(d)], fov: 12, sway: 0.15, ease: "linear", focus: 44, aperture: 0.12 };
  return (
    <AbsoluteFill>
      <Stage look={look26()} cam={cam} dur={dur}>
        <Set26 gz0={gz0} sp={sp} />
      </Stage>
    </AbsoluteFill>
  );
};
const Set26: React.FC<{ gz0: number; sp: number }> = ({ gz0, sp }) => {
  const t = useT();
  const q = useQuality();
  const veg = useMemo(() => {
    // trees pushed well back and kept small (Part 3 lesson: s ≈ 1.0–1.3; long lens = trunk walls); scrub right behind
    return {
      trees: scatter(Math.round(500 * q.trees), [-160, -120, -26, 120], h26, () => true, 61, 0.8, 1.1),
      bush: scatter(Math.round(1400 * q.trees), [-40, -90, -4.5, 90], h26, () => true, 63, 0.45, 0.85),
      grass: scatter(Math.round(3600 * q.trees), [-30, -60, 33, 60], h26, (x) => Math.abs(x) > 3.6, 64, 0.8, 1.6),
      // a few tufts on the near lip, off the team's line (A5 foreground, not a wall)
      lip: scatter(Math.round(14 * q.trees), [38, -14, 41, 10], h26, (_x, z) => Math.abs(z - 2) > 7, 65, 0.9, 1.3),
    };
  }, [q.trees]);
  const tint = useMemo(() => (x: number, z: number) => new THREE.Color().setHSL(0.16, 0.24, 0.27 + fbm(x * 0.05, z * 0.05, 2) * 0.1), []);
  const splat = useMemo(() => (x: number, _z: number, _y: number, slope: number): [number, number, number] => {
    const road = 1 - smooth(2.4, 3.6, Math.abs(x));
    const rock = smooth(0.35, 0.55, slope) * (1 - road);
    return [Math.max(0, 1 - road - rock), road, rock];
  }, []);
  return (
    <group>
      <StableSplat fn={h26} size={[340, 260]} center={[-80, 0]} segs={q.name === "high" ? [340, 200] : [220, 130]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint={LEAF} file={M("tree_broadleaf_a")} points={veg.trees} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <InstancedGlb file={M("grass_tuft")} points={veg.lip} tint="#A9A47E" />
      <HaulRig h={h26} t={t} z0={gz0} speed={sp} pullers={Math.max(4, Math.round(6 * q.crowd))} seed={70} lean={0.36} dressOpts={PAVN_WARM} hiGun />
      <Mist y={-3} size={300} opacity={0.14} rep={3} />
    </group>
  );
};

// =============================================================================================
// #29 p1-trackTopDown (114.60–120.00 s, 162 f): straight down on the dark forest canopy, drifting slowly along a narrow
// track (R2: from Tuần Giáo only a horse track); a small file of people walking under the trees. December foliage: model A,
// tint ~#1F9A3A (rules-sync P1 3/12). No horses (no model, no source beyond the word "horse track").
const R29: [number, number][] = [[2, -90], [-6, -60], [4, -32], [-3, -6], [6, 18], [-2, 44], [5, 70], [0, 100]];
const base29 = (x: number, z: number) => 0.04 * z + (fbm(x * 0.03, z * 0.03, 11) - 0.5) * 5;
const CLEAR29: [number, number, number][] = [[0, 0, 0]];
const AREA29: [number, number, number, number] = [-60, -110, 60, 120];
const look29 = (): Look =>
  lookClose({
    sky: skyTex("#6F8CA8", "#C9CCC4", "#E2DED0"),
    fogDensity: 0.0006,
    fog: "#C9CDBE",
    far: 600,
    sun: { pos: [-70, 90, 40], color: "#FFE2B8", intensity: 3.2, shadow: 60, target: [0, 0, 0] },
    hemi: { sky: "#E4E2D4", ground: "#3F4C3A", intensity: 1.15 },
    godRays: 0,
    bloom: 0.12,
    exposure: 3.3,
    focus: 24,
    aperture: 0.06,
    inkFade: [20, 200],
    ao: 0.4,
  });
export const ShotTrackTopDown: React.FC<{ dur: number }> = ({ dur }) => {
  const w = useRoadWorld(R29, base29, 1.1);
  const d = dur / 30;
  const sp = 0.95;
  const s0 = w.path.len * 0.42;
  const mid = (t: number) => w.path.at(s0 + t * sp - 4.5).pos;
  const A = mid(0), B = mid(d);
  const cam: CamKeys = { from: [A[0] + 0.3, A[1] + 34, A[2]], to: [B[0] + 0.3, B[1] + 34, B[2]], lookFrom: [A[0] + 0.4, A[1], A[2] + 0.3], lookTo: [B[0] + 0.4, B[1], B[2] + 0.3], fov: 12.5, sway: 0.1, ease: "linear", focus: 34, aperture: 0.05 };
  return (
    <AbsoluteFill>
      <Stage look={look29()} cam={cam} dur={dur}>
        <Set29 s0={s0} sp={sp} />
      </Stage>
    </AbsoluteFill>
  );
};
const Set29: React.FC<{ s0: number; sp: number }> = ({ s0, sp }) => {
  const t = useT();
  const w = useRoadWorld(R29, base29, 1.1);
  const q = useQuality();
  // a closed upper canopy (overlapping dark crowns 6–9 m up) leaving only a narrow gap over the track
  // dense band of broadleaf trees hugging the track, crowns overlapping over its edges: only a narrow gap stays open
  const band = useMemo(
    () => scatter(Math.round(1400 * (q.name === "high" ? 1 : 0.8)), [-25, -100, 25, 110], w.h, (x, z) => { const d = w.dist(x, z).d; return d > 2.5 && d < 11; }, 31, 0.85, 1.15),
    [w, q.name],
  );
  return (
    <ForestRoadSet w={w} area={AREA29} canopy density={4.5} leaf="#1A8A34" mist={0} roadW={0.9} clear={CLEAR29} bambooAway={1000}>
      <InstancedGlb tint="#1A8A34" file={M("tree_broadleaf_a")} points={band} seed={33} />
      <Walkers w={w} t={t} n={5} s0={s0} gap={1.7} speed={sp} dirn={1} side="pavn" seed={7} />
      <Walkers w={w} t={t} n={3} s0={s0 - 9.2} gap={1.9} speed={sp} dirn={1} side="porter" seed={9} />
    </ForestRoadSet>
  );
};

// =============================================================================================
// Hillside road (shared by #30 and #47): road shelf cut into a slope rising to +x; the fresh cut bank on the uphill side,
// spoil spilled down the downhill side, stumps of the trees felled for the widening, a valley below (x < −25) and the
// opposite slope rising slowly to the far camera. Fresh earth = ochre (not red: R4); the old track = darker, compacted.
const ROAD_Y = (z: number) => 0.04 * z;
const hillNat = (x: number, z: number) => {
  let nat: number;
  if (x >= -25) nat = 0.55 * x;
  else {
    const u = -25 - x; // valley bottom near x −135 (−44 m), far slope rising gently to the camera
    nat = -13.75 - 0.55 * u + 0.0025 * u * u;
  }
  return nat + (fbm(x * 0.04, z * 0.04, 13) - 0.5) * 4 * smooth(6, 14, Math.abs(x));
};
export const hillH = (x: number, z: number) => {
  const nat = hillNat(x, z);
  // shelf |x| < 3 at road level; uphill a raw cut face (slope 1.6) up to the natural slope; downhill a spoil face (1.0)
  const rel = x >= 0 ? Math.min(1.6 * Math.max(0, x - 3), nat) : Math.max(nat, -Math.max(0, -3 - x));
  return ROAD_Y(z) + rel;
};
const STUMPS = (() => {
  const out: { x: number; z: number; r: number; h: number }[] = [];
  let k = 1;
  for (let z = -150; z < 150; z += 3.2) {
    k = (k * 16807) % 2147483647;
    const u = (k % 1000) / 1000;
    out.push({ x: u < 0.5 ? 5.4 + u * 3 : -4.4 - (u - 0.5) * 5, z: z + u * 2, r: 0.12 + u * 0.14, h: 0.25 + u * 0.35 });
  }
  return out;
})();
const Stumps: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => {
  const mesh = useMemo(() => {
    const list = STUMPS.filter((s) => s.z > z0 && s.z < z1);
    const geo = new THREE.CylinderGeometry(1, 1.15, 1, 9);
    geo.translate(0, 0.5, 0);
    const mat = new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.95 });
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    const o = new THREE.Object3D();
    list.forEach((s, i) => {
      o.position.set(s.x, hillH(s.x, s.z) - 0.05, s.z);
      o.rotation.set(0, i, 0);
      o.scale.set(s.r, s.h, s.r);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, new THREE.Color(i % 3 ? "#5E4A34" : "#B89A6C")); // dark bark / pale fresh-cut top tone
    });
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }, [z0, z1]);
  return <primitive object={mesh} />;
};
const Logs: React.FC<{ z0: number; z1: number }> = ({ z0, z1 }) => {
  const logs = useMemo(() => {
    const out: { p: V3; ry: number; len: number; r: number }[] = [];
    for (let z = z0; z < z1; z += 11) {
      const x = -7 - ((z * 7.3) % 3);
      out.push({ p: [x, hillH(x, z) + 0.2, z], ry: 0.4 + ((z * 1.7) % 0.6), len: 4 + ((z * 3.1) % 2.5), r: 0.16 + ((z * 0.37) % 0.08) });
    }
    return out;
  }, [z0, z1]);
  return (
    <group>
      {logs.map((l, i) => (
        <mesh key={i} position={l.p} rotation={[0, l.ry, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[l.r, l.r * 1.1, l.len, 9]} />
          <meshStandardMaterial color="#5A4630" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
};
const HillSet: React.FC<{ size: [number, number]; center: [number, number]; segs: [number, number]; z0: number; z1: number; treeN: number; downTrees?: boolean; children?: React.ReactNode }> = ({ size, center, segs, z0, z1, treeN, downTrees = true, children }) => {
  const q = useQuality();
  const tint = useMemo(
    () => (x: number, z: number) => {
      const fresh = smooth(-0.4, 0.4, x) * (1 - smooth(4.4, 5.0, x)); // widened half of the shelf + the cut bank
      const spoil = smooth(-7.0, -6.4, x) * (1 - smooth(-3.2, -2.8, x)); // spoil pushed down the slope
      const old = smooth(-2.9, -2.6, x) * (1 - smooth(-1.1, -0.8, x)); // the old narrow compacted track (~1.6 m), next to the new cut
      const n = fbm(x * 0.3, z * 0.3, 4);
      const grass = new THREE.Color().setHSL(0.2, 0.25, 0.25 + fbm(x * 0.05, z * 0.05, 2) * 0.1);
      const earth = new THREE.Color().setHSL(0.085, 0.42, 0.42 + n * 0.08); // fresh ochre
      const track = new THREE.Color().setHSL(0.07, 0.18, 0.2 + n * 0.04); // compacted old track
      return grass.lerp(earth, Math.min(1, fresh + spoil)).lerp(track, old);
    },
    [],
  );
  const splat = useMemo(() => (x: number, _z: number, _y: number, slope: number): [number, number, number] => {
    const bare = smooth(-7.4, -6.6, x) * (1 - smooth(4.8, 5.6, x));
    const rock = smooth(0.6, 0.8, slope) * (1 - bare) * 0.5;
    return [Math.max(0, 1 - bare - rock), bare, rock];
  }, []);
  const [cx0, cz0] = center, [sx0, sz0] = size;
  const veg = useMemo(() => {
    const A: [number, number, number, number] = [cx0 - sx0 / 2, cz0 - sz0 / 2, cx0 + sx0 / 2, cz0 + sz0 / 2];
    return {
      // forest above the bank and below the spoil; the far valley side thinly wooded
      trees: scatter(Math.round(treeN * q.trees), A, hillH, (x) => x > 7 || (downTrees && x < -11 && x > -60) || (x < -170 && x > -240), 81, 0.85, 1.3),
      bamboo: scatter(Math.round(treeN * 0.2 * q.trees), A, hillH, (x) => x > 6.5 || (downTrees && x < -9 && x > -30), 82, 0.8, 1.15),
      bush: scatter(Math.round(treeN * 1.6 * q.trees), A, hillH, (x) => x > 5.6 || (x < -7.6 && x > -240), 83, 0.8, 1.7),
      grass: scatter(Math.round(treeN * 3 * q.trees), A, hillH, (x) => x > 5.4 || x < -7.2, 84, 0.8, 1.5),
    };
  }, [q.trees, treeN, cx0, cz0, sx0, sz0, downTrees]);
  return (
    <group>
      <StableSplat fn={hillH} size={size} center={center} segs={segs} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <InstancedGlb tint={LEAF} file={M("tree_broadleaf_a")} points={veg.trees} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.bamboo} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <Stumps z0={z0} z1={z1} />
      <Logs z0={z0} z1={z1} />
      {children}
    </group>
  );
};
// a straight road along z at x ≈ −0.6 (the walkers' lane), as a RoadWorld for Walkers/BikeFile
const R_HILL: [number, number][] = [[-0.6, -160], [-0.6, -80], [-0.6, 0], [-0.6, 80], [-0.6, 160]];
const baseHill = (x: number, z: number) => hillH(x, z);

// #30 p1-roadWiden (120.00–122.55 s, 77 f): "It had to be widened for trucks" (R2). Picks and baskets have no source row
// (R9) → OFF; trucks OFF. Shown instead: the result of the work, sourced by R2 — a road shelf freshly cut wider into the
// hillside (raw ochre bank, spoil down the slope, stumps of the felled trees, logs rolled aside), with a file of bộ đội and
// dân công already moving on it. Midday, side-on across the valley, 32° lens at ~55 m.
const look30 = (): Look =>
  lookClose({
    sky: skyTex("#4E76A0", "#97ABBB", "#C6CBC6"),
    fogDensity: 0.0012,
    fog: "#C4CBCA",
    far: 2000,
    sun: { pos: [70, 120, -50], color: "#FFF0D8", intensity: 2.9, shadow: 40, target: [0, 0, -8] },
    hemi: { sky: "#E4E6E0", ground: "#4D5A66", intensity: 0.7 },
    godRays: 0,
    bloom: 0.12,
    exposure: 1.12,
    focus: 7,
    aperture: 0.25,
    inkFade: [15, 200],
  });
/** #30 redo (coordinator fix round 1, R15/R10 vs #47): on the widened shelf itself, low (1.35 m) at the downhill edge,
 *  3/4 along the fresh cut: the raw ochre bank fills the right of the frame, stumps and spoil in the left foreground,
 *  bộ đội then dân công walking TOWARDS the lens; daylight, 40° lens. */
export const ShotRoadWiden: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [-2.5, ROAD_Y(12) + 1.35, 12], to: [-2.3, ROAD_Y(11.2) + 1.32, 11.2], lookFrom: [1.4, ROAD_Y(-14) + 1.3, -14], lookTo: [1.2, ROAD_Y(-14) + 1.25, -14], fov: 40, sway: 0.25, focus: 7, aperture: 0.25 };
  return (
    <AbsoluteFill>
      <Stage look={look30()} cam={cam} dur={dur}>
        <Set30 />
      </Stage>
    </AbsoluteFill>
  );
};
const LOG = { z0: 6.4, len: 3.6, r: 0.19 };
const logX = (t: number) => -1.85 - 0.26 * t; // rolled towards the spoil edge (x −3)
const LogPushers: React.FC<{ t: number }> = ({ t }) => {
  const x = logX(t);
  const zc = LOG.z0 - LOG.len / 2;
  const y = hillH(x, zc) + LOG.r;
  const refs = useMemo(() => [0, 1, 2, 3].map(() => React.createRef<THREE.Object3D>()), []);
  const poses = useMemo(
    () => [0, 1].map((k) => gripPose({ l: refs[k * 2], r: refs[k * 2 + 1] }, 1, { l: [-0.15, -0.55, 1], r: [0.15, -0.55, 1] })),
    [refs],
  );
  const men = [LOG.z0 - 0.8, LOG.z0 - 2.8];
  return (
    <group>
      <mesh position={[x, y, zc]} rotation={[Math.PI / 2, t * 0.26 / LOG.r, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[LOG.r, LOG.r * 1.08, LOG.len, 12]} />
        <meshStandardMaterial color="#5A4630" roughness={0.95} />
      </mesh>
      {[LOG.z0, LOG.z0 - LOG.len].map((z, i) => (
        <mesh key={i} position={[x, y, z + (i ? -0.002 : 0.002)]} rotation={[0, i ? Math.PI : 0, 0]}>
          <circleGeometry args={[LOG.r * (i ? 1.08 : 1), 14]} />
          <meshStandardMaterial color="#C2A272" roughness={0.9} />
        </mesh>
      ))}
      {men.map((mz, k) => (
        <group key={k}>
          {/* hands on the near (uphill) top of the trunk, ~0.5 m apart */}
          <object3D ref={refs[k * 2]} position={[x + LOG.r * 0.55, y + LOG.r * 0.8, mz - 0.25]} />
          <object3D ref={refs[k * 2 + 1]} position={[x + LOG.r * 0.55, y + LOG.r * 0.8, mz + 0.25]} />
          <Trooper side="pavn" pos={[x + 0.62, hillH(x + 0.62, mz), mz]} rotY={-Math.PI / 2} clip="Push_Loop" clipB="Crouch_Idle_Loop" blend={0.75} t={gaitTime("Push_Loop", t * 0.26) + k * 0.4} seed={50 + k} lean={0.62} kit={false} customPose={poses[k]} dressOpts={PAVN_WARM} />
        </group>
      ))}
    </group>
  );
};
const FG_STUMPS: [number, number, number, number][] = [[-3.7, 8.6, 0.2, 0.42], [-4.6, 5.4, 0.16, 0.3], [-3.5, 1.5, 0.22, 0.36], [5.7, 6.5, 0.24, 0.5], [6.1, 0.5, 0.18, 0.4]];
const Set30: React.FC = () => {
  const t = useT();
  const q = useQuality();
  const w = useRoadWorld(R_HILL, baseHill, 2.5);
  // lead walker reaches z ≈ +6 (6 m from the lens) at the end of the 2.6 s shot
  const sLead = 160 + 3.2;
  return (
    <HillSet size={[150, 170]} center={[-15, -45]} segs={q.name === "high" ? [450, 340] : [380, 260]} z0={-110} z1={20} treeN={300} downTrees>
      {FG_STUMPS.map(([x, z, r, hh], i) => (
        <mesh key={i} position={[x, hillH(x, z) - 0.04, z]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r * 1.2, hh, 11]} />
          <meshStandardMaterial color={i % 2 ? "#5E4A34" : "#6A5238"} roughness={0.95} />
        </mesh>
      ))}
      {FG_STUMPS.map(([x, z, r, hh], i) => (
        <mesh key={"t" + i} position={[x, hillH(x, z) - 0.04 + hh / 2 + 0.002, z]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[r * 0.92, 16]} />
          <meshStandardMaterial color="#C2A272" roughness={0.9} />
        </mesh>
      ))}
      {/* two men dragging/rolling a felled trunk off the new shelf by hand (no tools), hands on the log (R1) */}
      <LogPushers t={t} />
      {/* the column walks AWAY up the widened shelf, on the bank side (QA r1 #11: not another "column towards the lens") */}
      <Walkers w={w} t={t} n={4} s0={sLead - 2} gap={1.8} speed={1.05} dirn={-1} side="pavn" seed={11} lane={-1.9} />
      <Walkers w={w} t={t} n={3} s0={sLead - 2 - 4 * 1.8 - 2.2} gap={2.0} speed={1.05} dirn={-1} side="porter" seed={13} lane={-2.2} />
    </HillSet>
  );
};

// =============================================================================================
// #31 p1-portersFront (122.55–126.30 s, 113 f): dân công pushing loaded cargo bicycles down a bend towards a LOW camera
// (0.45 m) in front, 3/4, wide lens, half the frame sky. R1: left hand across the handlebar (gripRef), right palm on the
// sack (sackRef) — the prototype rig (PorterBikeRig), whose anchors were checked in close-ups. NEW camera/light/moment:
// prototype porters/hands = uphill, morning sun, 1.2 m / hand height, fov 40/32; here downhill bend, midday, 0.45 m, fov 58.
const R31: [number, number][] = [[-14, -80], [-13, -50], [-8, -26], [1, -11], [9, 1], [12, 22], [11, 45]];
const base31 = (x: number, z: number) => -0.13 * z + (fbm(x * 0.03, z * 0.03, 17) - 0.5) * 3;
const AREA31: [number, number, number, number] = [-80, -110, 70, 70];
const look31 = (): Look =>
  lookClose({
    sky: skyTex("#46709C", "#8EA4B6", "#BCC4C2"),
    fogDensity: 0.0016,
    fog: "#CCD3D2",
    sun: { pos: [40, 150, 30], color: "#FFF0D6", intensity: 3.0, shadow: 50, target: [0, 0, -10] },
    hemi: { sky: "#E6E6DE", ground: "#4D5A66", intensity: 0.72 },
    godRays: 0,
    bloom: 0.14,
    exposure: 0.6,
    focus: 5.5,
    aperture: 0.3,
    inkFade: [12, 180],
  });
export const ShotPortersFront: React.FC<{ dur: number }> = ({ dur }) => {
  const w = useRoadWorldStable31();
  const d = dur / 30;
  const sp = 0.95;
  const sLead0 = w.path.len * 0.43;
  const lead = (t: number) => w.path.at(sLead0 + t * sp).pos;
  const cAt = w.path.at(sLead0 + d * sp + 2.6);
  // camera on the inside of the bend, 1.3 m off the centre line, 0.45 m above the road, looking back up at the column
  const side: V3 = [Math.cos(cAt.heading + Math.PI / 2) * -2.3, 0, -Math.sin(cAt.heading + Math.PI / 2) * -2.3];
  const C0 = add(cAt.pos, side);
  const L0 = lead(0), L1 = lead(d);
  const cam: CamKeys = {
    from: [C0[0], w.h(C0[0], C0[2]) + 0.45, C0[2]],
    to: [C0[0] + 0.2, w.h(C0[0], C0[2]) + 0.42, C0[2] - 0.25],
    lookFrom: [L0[0], L0[1] + 1.75, L0[2]],
    lookTo: [L1[0], L1[1] + 1.45, L1[2]],
    fov: 58,
    sway: 0.3,
    focus: 5.5,
    aperture: 0.3,
  };
  return (
    <AbsoluteFill>
      <Stage look={look31()} cam={cam} dur={dur}>
        <Set31 sLead0={sLead0} sp={sp} />
      </Stage>
    </AbsoluteFill>
  );
};
const useRoadWorldStable31 = () => useRoadWorld(R31, base31, 2.0);
const Set31: React.FC<{ sLead0: number; sp: number }> = ({ sLead0, sp }) => {
  const t = useT();
  const q = useQuality();
  const w = useRoadWorldStable31();
  const n = Math.max(5, Math.round(9 * q.crowd));
  // keep the sky open over the bend: no trees in a wedge in front of the camera
  const clear = useMemo<[number, number, number][]>(() => {
    const c = w.path.at(sLead0 + 4 + 2.6).pos;
    return [[c[0], c[2], 9], [c[0] - 4, c[2] - 12, 12], [c[0] - 8, c[2] - 26, 12]];
  }, [w, sLead0]);
  return (
    <ForestRoadSet w={w} area={AREA31} clear={clear} mist={0} bambooAway={40}>
      <BikeFile w={w} t={t} n={n} s0={sLead0} gap={4.6} speed={sp} dirn={1} seed={2} />
    </ForestRoadSet>
  );
};

// =============================================================================================
// #32 p1-haulCrest (126.30–129.55 s, 98 f): low at the crest in front of the LEAD hauler, looking down the line coming
// up; rope over the shoulder, leaning, fists stacked in front of the chest, face visible (bug 28: camera below the face);
// the howitzer rising behind. NEW vs prototype `faceH` (fov 36, 1.7 m ahead, overcast, mid-slope): here the crest moment
// (slope flattening), late-morning side sun, wider 48° lens 3.4 m ahead and centred between the two ropes.
const crest = (u: number) => 0.42 * (u - 1.2 * Math.log(1 + Math.exp((u - 8.5) / 1.2)));
const h32 = (x: number, z: number) => crest(-z) + (fbm(x * 0.06, z * 0.06, 19) - 0.5) * 1.6 * smooth(2, 7, Math.abs(x)) + 0.06 * Math.abs(x);
const look32 = (): Look =>
  lookClose({
    sky: skyTex("#46709C", "#8EA4B6", "#BCC4C2"),
    fogDensity: 0.0018,
    fog: "#CFD4D0",
    sun: { pos: [70, 75, -60], color: "#FFE9C8", intensity: 3.0, shadow: 30, target: [0, 1, -5] },
    hemi: { sky: "#E4E4DC", ground: "#4D5A66", intensity: 0.68 },
    godRays: 0,
    bloom: 0.14,
    exposure: 1.45,
    focus: 3.6,
    aperture: 0.35,
    inkFade: [10, 160],
  });
export const ShotHaulCrest: React.FC<{ dur: number }> = ({ dur }) => {
  const q = useQuality();
  const n = Math.max(4, Math.round(6 * q.crowd));
  const d = dur / 30;
  const sp = 0.33;
  const z0 = -8.6 + 3.7 + (n - 1) * 1.35 + 1.6 * sp; // the lead man reaches the brow (~z −8.6) mid-shot
  const lead = (t: number) => z0 - t * sp - 3.7 - (n - 1) * 1.35;
  const cz = lead(0) - 3.4;
  const cam: CamKeys = {
    // (QA r1 #1) a little higher (still below the lead faces) and 2 m off the line, so the rope runs back down the line
    // to the gun, which stays in frame behind the team
    from: [3.3, h32(3.3, cz + 1.0) + 1.9, cz + 1.0],
    to: [3.2, h32(3.2, cz + 1.3) + 1.85, cz + 1.3],
    lookFrom: [0.0, h32(0.0, lead(0) + 5.0) + 0.9, lead(0) + 5.0],
    lookTo: [0.0, h32(0.0, lead(d) + 5.3) + 0.9, lead(d) + 5.3],
    fov: 50,
    sway: 0.3,
    focus: 4.5,
    aperture: 0.22,
  };
  return (
    <AbsoluteFill>
      <Stage look={look32()} cam={cam} dur={dur}>
        <Set32 z0={z0} sp={sp} n={n} />
      </Stage>
    </AbsoluteFill>
  );
};
const Set32: React.FC<{ z0: number; sp: number; n: number }> = ({ z0, sp, n }) => {
  const t = useT();
  const q = useQuality();
  const veg = useMemo(() => {
    const ok = (x: number, z: number) => Math.abs(x) > 6 && !(Math.abs(x) < 10 && z < -10 && z > -18);
    return {
      trees: scatter(Math.round(200 * q.trees), [-80, -90, 80, 60], h32, ok, 91, 0.8, 1.2),
      bamboo: scatter(Math.round(60 * q.trees), [-50, -70, 50, 40], h32, (x, z) => ok(x, z) && Math.hypot(x, z + 12) > 30, 92, 0.8, 1.1),
      bush: scatter(Math.round(420 * q.trees), [-50, -70, 50, 40], h32, (x) => Math.abs(x) > 3.5, 93, 0.8, 1.6),
      grass: scatter(Math.round(1600 * q.trees), [-25, -40, 25, 25], h32, (x) => Math.abs(x) > 1.7, 94, 0.8, 1.5),
    };
  }, [q.trees]);
  const tint = useMemo(() => () => new THREE.Color("#6E6A50"), []);
  const splat = useMemo(() => (x: number, _z: number, _y: number, slope: number): [number, number, number] => {
    const track = 1 - smooth(1.2, 3, Math.abs(x));
    const rock = smooth(0.35, 0.5, slope) * (1 - track);
    return [Math.max(0, 1 - track - rock), track, rock];
  }, []);
  return (
    <group>
      <StableSplat fn={h32} size={[160, 200]} center={[0, -20]} segs={q.name === "high" ? [160, 200] : [100, 125]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 2.5} />
      <InstancedGlb tint={LEAF} file={M("tree_broadleaf_a")} points={veg.trees} />
      <InstancedGlb tint="#B4BCA0" file={M("bamboo")} points={veg.bamboo} />
      <InstancedGlb file={M("bush")} points={veg.bush} tint="#9FAF8A" />
      <InstancedGlb file={M("grass_tuft")} points={veg.grass} tint="#B8B590" />
      <HaulRig h={h32} t={t} z0={z0} speed={sp} pullers={n} seed={40} lean={0.48} dressOpts={PAVN_WARM} hiGun />
    </group>
  );
};

// =============================================================================================
// #47 p1-dawnColumn (197.60–201.35 s, 113 f): dawn, long lens, wide: a column of porters pushing cargo bicycles and
// bộ đội on foot along the hillside road, mist lying in the valley, two thin threads of cooking smoke on the far slope
// (ambient, small, no fire shown). NEW vs #31 (low, wide lens, midday) and vs the prototype: 7° lens from ~300 m across
// the valley, dawn light from the east behind the camera's left, mist below.
// #47 redo (coordinator fix round 1): a true dawn, looking EAST into the low sun. Layered ridges fading into haze,
// backlit mist filling the valleys, a winding road along the slope of the near ridge (~220 m away), the column as
// silhouettes on a 6° lens, two threads of cooking smoke lit from behind. Ridge shapes are procedural (generic
// north-west hills, not a real place: no place is named for this shot).
const dawnH = (x: number, z: number) => {
  const r = (c: number, w: number, hgt: number, k: number) => hgt * (0.78 + 0.44 * fbm(z * 0.004 + k, k, 3)) * Math.exp(-(((x - c - 60 * (fbm(z * 0.003, k + 1, 2) - 0.5)) / w) ** 2));
  const spur = 36 * Math.exp(-((x / 80) ** 2)); // the camera's own spur
  const near = r(300, 105, 52, 1); // the road ridge
  const far1 = r(720, 150, 82, 2);
  const far2 = r(1250, 220, 118, 3);
  const far3 = r(2100, 360, 178, 4);
  const detail = (fbm(x * 0.02, z * 0.02, 9) - 0.5) * 8 + (fbm(x * 0.08, z * 0.08, 10) - 0.5) * 2;
  return Math.max(spur, near, far1, far2, far3) - 6 + detail;
};
// the road: a contour on the camera-facing slope of the near ridge, winding in and out of the side valleys
const R47: [number, number][] = Array.from({ length: 13 }, (_, i) => {
  const z = -180 + i * 30;
  return [218 + 14 * Math.sin(z / 38) + 6 * Math.sin(z / 13), z] as [number, number];
});
const look47 = (): Look =>
  lookClose({
    sky: skyTex("#6A7E9C", "#E7B58E", "#FBE0B4"),
    fogDensity: 0.0042,
    fog: "#E7C39C",
    far: 8000,
    near: 2,
    sun: { pos: [900, 70, -60], color: "#FFC48A", intensity: 2.6, shadow: 300, target: [220, 30, 0] },
    hemi: { sky: "#D8C4BA", ground: "#3E4858", intensity: 0.8 },
    godRays: 0,
    bloom: 0.2,
    exposure: 1.15,
    focus: 225,
    aperture: 0.03,
    inkFade: [150, 1500],
  });
// (QA r1 #7) closer and narrower: ~65 m from the road, 5.5° lens, the column fills the frame width as silhouettes against
// the misty, sun-washed slope; no sun disc; smoke thin and grey-blue, bent by the wind.
const CAM47: V3 = [146, 0, 19];
export const ShotDawnColumn: React.FC<{ dur: number }> = ({ dur }) => {
  const w = useRoadWorld(R47, dawnH, 1.8);
  const roadAt = (z: number): V3 => {
    const p = w.path.at(Math.max(0, Math.min(w.path.len, z + 180 + 6)));
    return [p.pos[0], p.pos[1], p.pos[2]];
  };
  const L0 = roadAt(19), L1 = roadAt(15.5);
  const cy = L0[1] + 3.2;
  const cam: CamKeys = { from: [CAM47[0], cy, CAM47[2]], to: [CAM47[0], cy - 0.1, CAM47[2] - 3], lookFrom: [L0[0], L0[1] + 1.1, L0[2]], lookTo: [L1[0], L1[1] + 1.1, L1[2]], fov: 8, sway: 0.05, focus: 66, aperture: 0.06 };
  return (
    <AbsoluteFill>
      <Stage look={look47()} cam={cam} dur={dur}>
        <Set47 />
      </Stage>
    </AbsoluteFill>
  );
};
const Set47: React.FC = () => {
  const t = useT();
  const q = useQuality();
  const w = useRoadWorld(R47, dawnH, 1.8);
  const h = w.h;
  // coarse outer terrain sunk 0.8 m under the fine road strip
  const outer = useMemo(() => (x: number, z: number) => (x > 150 && x < 290 && Math.abs(z) < 150 ? h(x, z) - 0.8 : dawnH(x, z)), [h]);
  const tint = useMemo(
    () => (x: number, z: number, y: number, slope: number) => {
      const n = fbm(x * 0.01, z * 0.01, 3), m = fbm(x * 0.05, z * 0.05, 4);
      const c = new THREE.Color().setHSL(0.24 - 0.06 * n, 0.32 + 0.1 * m, 0.17 + 0.07 * m + 0.03 * smooth(0.2, 0.6, slope));
      const road = 1 - smooth(1.6, 3.2, w.dist(x, z).d);
      if (x > 150 && x < 290) c.lerp(new THREE.Color("#A88A62"), road);
      return c.lerp(new THREE.Color("#7A7A52"), 0.25 * smooth(0.55, 0.9, n)) ; // grass clearings
    },
    [w],
  );
  const splat = useMemo(() => (x: number, z: number): [number, number, number] => {
    const road = x > 150 && x < 290 ? 1 - smooth(1.6, 3.2, w.dist(x, z).d) : 0;
    return [1 - road, road, 0];
  }, [w]);
  const crowns = useMemo(() => {
    const pts = scatter(Math.round(26000 * (q.name === "high" ? 1 : 0.75)), [60, -700, 1500, 700], dawnH, (x) => x > 300 && fbm(x * 0.006, x * 0.0, 21) > -1, 47, 0, 1);
    return pts.map((p) => ({ ...p, y: (p.x > 150 && p.x < 290 ? h(p.x, p.z) : p.y) - 0.5, s: 2 + p.s * 1.6 }));
  }, [q.name, w, h]);
  const faceTrees = useMemo(
    () => scatter(Math.round(260 * (q.name === "high" ? 1 : 0.7)), [150, -90, 300, 70], h, (x, z) => { const p = w.path.at(Math.max(0, Math.min(w.path.len, z + 180))).pos; return x > p[0] + 9 && fbm(x * 0.03, z * 0.03, 22) > 0.45; }, 49, 0.55, 0.8),
    [q.name, w, h],
  );
  const nb = Math.max(5, Math.round(8 * q.crowd));
  const s0 = w.path.len * (190 / 360); // lead near z ≈ +10, the column trailing off to the right
  return (
    <group>
      <StableSplat fn={outer} size={[2800, 1800]} center={[1100, 0]} segs={[560, 300]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 4} />
      <StableSplat fn={h} size={[140, 300]} center={[220, 0]} segs={q.name === "high" ? [280, 500] : [200, 400]} tint={tint} splat={splat} tex={{ grass: TEX.grass, dirt: TEX.mud, rock: TEX.rock }} texScale={1 / 3} />
      <CrownTrees points={crowns} seed={21} />
      <InstancedGlb tint={LEAF} file={M("tree_broadleaf_a")} points={faceTrees} seed={48} />
      {/* the column, walking towards −z (right → left in frame): bicycles first, then a file of bộ đội */}
      <BikeFile w={w} t={t} n={nb} s0={s0} gap={5.4} speed={0.95} dirn={-1} seed={5} />
      <Walkers w={w} t={t} n={9} s0={s0 + nb * 5.4 + 3} gap={1.7} speed={0.95} dirn={-1} side="pavn" seed={17} lane={0.6} dressOpts={PAVN_WARM} />
      {/* backlit valley mist between the ridges */}
      <Mist y={8} size={3000} opacity={0.34} rep={5} center={[700, 0]} color="#FBE7CC" />
      {/* dawn mist lying in the side valley just below the road (seen in the lower part of the long-lens frame) */}
      <Mist y={17} size={400} opacity={0.6} rep={4} center={[180, 0]} color="#F6E2C8" />
      <Mist y={19.5} size={400} opacity={0.4} rep={3} center={[180, 0]} speed={0.001} color="#F6E2C8" />
      <Mist y={15} size={3000} opacity={0.22} rep={4} center={[700, 0]} speed={0.0009} color="#FBE7CC" />
      <Mist y={45} size={2400} opacity={0.26} rep={3} center={[1700, 0]} color="#FBE7CC" />
      <Mist y={70} size={2400} opacity={0.18} rep={3} center={[1900, 0]} speed={0.0008} color="#FBE7CC" />
      {/* cooking smoke: OFF (R9: no source row; it also read as a smudge at this lens, QA r1 #7) */}
    </group>
  );
};

const DbgMarks: React.FC = () => {
  const a = React.useRef<THREE.Mesh>(null), b = React.useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (BIKE_DBG.g && a.current) a.current.position.copy(BIKE_DBG.g);
    if (BIKE_DBG.f && b.current) b.current.position.copy(BIKE_DBG.f);
  }, -1);
  return (
    <>
      <mesh ref={a}><sphereGeometry args={[0.012, 8, 6]} /><meshBasicMaterial color="#00ff00" depthTest={false} /></mesh>
      <mesh ref={b}><sphereGeometry args={[0.012, 8, 6]} /><meshBasicMaterial color="#ff00ff" depthTest={false} /></mesh>
    </>
  );
};
// Lab (not a plan shot): the downhill porter rig seen from his left side at hand height (R1 check for #31).
export const LabBikeHand: React.FC<{ dur: number }> = ({ dur }) => {
  const cam: CamKeys = { from: [1.6, 1.05, 1.25], to: [1.6, 1.05, 1.25], lookFrom: [0.4, 0.98, 0.45], fov: 30, sway: 0, focus: 1.4, aperture: 0.3 };
  return (
    <AbsoluteFill>
      <Stage look={look31()} cam={cam} dur={dur}>
        <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[20, 20]} /><meshStandardMaterial color="#7A6A50" /></mesh>
        <PorterBikeRigDown i={2} pos={[0, 0, 0]} rot={0} pitch={-0.13} travelled={useT() * 0.95} porterDy={0} />
        <DbgMarks />
      </Stage>
    </AbsoluteFill>
  );
};

export type { Pt };
