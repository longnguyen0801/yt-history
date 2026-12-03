// b03 Part 3 · 3D: the camera comes down from the map onto the Bến Hải river (seg 75 "On the ground, the line ran along the
// Bến Hải river"). Real terrain: Copernicus GLO-30 crops made by remotion/scripts/b03p3_dem_prep.py (benhai_hi ~30 m,
// benhai_wide ~90 m). River course: OSM (lines.ts BENHAI_RIVER, © OpenStreetMap contributors). Present-day relief and course:
// labelled "3D reconstruction · terrain: Copernicus DEM (present day) · not to scale". No bridge, no people, no buildings:
// nothing unsourced is drawn (R9); the Hiền Lương bridge is shown only in the dated photo that follows.
// Day light is neutral (weather/time not sourced). North = −z, east = +x (dem.tsx).
import React, { useCallback, useLayoutEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";
import { useThree } from "@react-three/fiber";
import { Stage, Look, V3 } from "../../../components/battle3d/Stage";
import { useDem, Dem } from "../../../components/battle3d/dem";
import { PoseCam, CamPose, poseToCamera } from "../../../components/battle3d/air/camera";
import { fbm, rng } from "../../../components/battle3d/tex";
import { DayDem, slopeTrees, Trees, PaddyPatch } from "./day/terrain";
import { BENHAI_RIVER, CUA_TUNG, HIEN_LUONG } from "../lines";

const DEM_HI = "battle3d/dem/b03p3/benhai_hi.json"; // 106.93–107.16 E, 16.93–17.08 N
const DEM_WIDE = "battle3d/dem/b03p3/benhai_wide.json"; // 106.55–107.35 E, 16.70–17.25 N
const LONC = (106.93 + 107.16) / 2, LATC = (16.93 + 17.08) / 2;
const M_LON = 111320 * Math.cos((LATC * Math.PI) / 180), M_LAT = 110574;
const toLocal = (lon: number, lat: number): [number, number] => [(lon - LONC) * M_LON, -(lat - LATC) * M_LAT];
const WIDE_OFF = toLocal((106.55 + 107.35) / 2, (16.7 + 17.25) / 2);
const HI_BOX = (() => {
  const [x0, z1] = toLocal(106.93, 16.93), [x1, z0] = toLocal(107.16, 17.08);
  return [x0, z0, x1, z1] as const;
})();

// ---------------------------------------------------------------- river geometry (local metres, mouth → upstream)
type RPt = { x: number; z: number; s: number; w: number; y: number };
const riverPts = (dem: Dem): RPt[] => {
  const raw = BENHAI_RIVER.map(([lo, la]) => toLocal(lo, la));
  // resample every 40 m (smooth Catmull–Rom through the OSM vertices)
  const pts: [number, number][] = [];
  for (let i = 0; i < raw.length - 1; i++) {
    const p0 = raw[Math.max(0, i - 1)], p1 = raw[i], p2 = raw[i + 1], p3 = raw[Math.min(raw.length - 1, i + 2)];
    const L = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(1, Math.ceil(L / 40));
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  pts.push(raw[raw.length - 1]);
  let s = 0;
  let level = 0.6;
  const out: RPt[] = [];
  for (let i = 0; i < pts.length; i++) {
    if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const km = s / 1000;
    // width: wide estuary at Cửa Tùng, ~90 m by Hiền Lương (~8 km up), narrowing upstream (approximate, from OSM/imagery scale)
    const w = km < 2 ? 260 - km * 60 : km < 9 ? 140 - (km - 2) * 7 : Math.max(18, 91 - (km - 9) * 3);
    // water level: never below the previous one going upstream; follows the DSM floor loosely (DSM includes canopy, so use a low quantile)
    const inside = Math.abs(pts[i][0]) < (HI_BOX[2] - HI_BOX[0]) / 2 && Math.abs(pts[i][1]) < (HI_BOX[3] - HI_BOX[1]) / 2;
    if (inside) {
      let lo = 1e9;
      for (let k = 0; k < 6; k++) lo = Math.min(lo, dem.elev(pts[i][0] + Math.cos(k) * w * 0.3, pts[i][1] + Math.sin(k) * w * 0.3));
      level = Math.max(level, Math.min(level + 0.03, lo - 0.6));
    }
    out.push({ x: pts[i][0], z: pts[i][1], s, w, y: level });
  }
  return out;
};

const CELL = 400;
const gridOf = (r: RPt[]) => {
  const g = new Map<string, number[]>();
  for (let i = 0; i < r.length - 1; i++) {
    const cx = Math.floor(r[i].x / CELL), cz = Math.floor(r[i].z / CELL);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const k = cx + a + "," + (cz + b);
      if (!g.has(k)) g.set(k, []);
      g.get(k)!.push(i);
    }
  }
  return g;
};
const GRIDS = new WeakMap<RPt[], Map<string, number[]>>();
const distToRiver = (r: RPt[], x: number, z: number): { d: number; i: number } => {
  let G = GRIDS.get(r);
  if (!G) GRIDS.set(r, (G = gridOf(r)));
  const cand = G.get(Math.floor(x / CELL) + "," + Math.floor(z / CELL));
  if (!cand) return { d: 1e6, i: 0 };
  let best = 1e12, bi = 0;
  for (const i of cand) {
    const a = r[i], b = r[i + 1];
    const vx = b.x - a.x, vz = b.z - a.z, L2 = vx * vx + vz * vz || 1;
    const t = Math.max(0, Math.min(1, ((x - a.x) * vx + (z - a.z) * vz) / L2));
    const dx = a.x + vx * t - x, dz = a.z + vz * t - z, d2 = dx * dx + dz * dz;
    if (d2 < best) {
      best = d2;
      bi = i;
    }
  }
  return { d: Math.sqrt(best), i: bi };
};

/** water: lit like a calm tidal river under a hazy sky (env-map reflection, low roughness, matte enough not to blow out) */
// The shoreline is where the carved terrain crosses the water plane, so it is only as smooth as the terrain mesh: around the
// camera's landing reach a ~5 m patch (PATCH) replaces the ~27 m crop (stair-stepped banks in the first lab stills).
// (A no-depth-test ribbon was tried and did not render through Stage's passes: do not retry it.)
const waterMat = () =>
  new THREE.MeshStandardMaterial({ color: "#2E4652", roughness: 0.1, metalness: 0.0, envMapIntensity: 1.0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });

const RIVER_MAX = 40000;
/** fine terrain patch (local metres): from just west of Hiền Lương to the river mouth */
const PATCH = { cx: 3400, cz: -300, w: 9000, h: 6000, segs: 1700 };
const RiverMesh: React.FC<{ r: RPt[] }> = ({ r: rAll }) => {
  const geo = useMemo(() => {
    const pos: number[] = [], idx: number[] = [];
    const cut = rAll.findIndex((q) => q.s > RIVER_MAX);
    const r = cut > 0 ? rAll.slice(0, cut) : rAll;
    for (let i = 0; i < r.length; i++) {
      const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
      let nx = -(b.z - a.z), nz = b.x - a.x;
      const L = Math.hypot(nx, nz) || 1;
      nx /= L;
      nz /= L;
      const h = r[i].w / 2 + 4;
      pos.push(r[i].x + nx * h, r[i].y, r[i].z + nz * h, r[i].x - nx * h, r[i].y, r[i].z - nz * h);
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // normals up (flat water)
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return g;
  }, [rAll]);
  const mat = useMemo(waterMat, []);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};

// ---------------------------------------------------------------- sky / light (neutral hazy day, same pipeline as b02 Part 4)
let skyTex: THREE.Texture | null = null;
const daySky = () => {
  if (skyTex) return skyTex;
  const W = 1024, H = 512, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#7590AC");
  grd.addColorStop(0.34, "#A3B5C6");
  grd.addColorStop(0.48, "#CDD3D5");
  grd.addColorStop(0.5, "#C2C6C0");
  grd.addColorStop(1, "#6E7262");
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  const r = rng(31);
  for (let i = 0; i < 60; i++) {
    g.globalAlpha = 0.08 + r() * 0.12;
    g.fillStyle = "#F2F2EE";
    g.beginPath();
    g.ellipse(r() * W, 110 + r() * 120, 40 + r() * 120, 5 + r() * 10, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
  skyTex = new THREE.CanvasTexture(c);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  return skyTex;
};
const SkyEnv: React.FC = () => {
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    const src = daySky().clone();
    src.mapping = THREE.EquirectangularReflectionMapping;
    src.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(src);
    pm.dispose();
    return rt.texture;
  }, [gl]);
  const bg = useMemo(() => {
    const b = daySky().clone();
    b.mapping = THREE.EquirectangularReflectionMapping;
    b.needsUpdate = true;
    return b;
  }, []);
  scene.environment = env;
  scene.environmentIntensity = 0.9;
  scene.background = bg;
  return null;
};
const SUN = (() => {
  const az = THREE.MathUtils.degToRad(200), al = THREE.MathUtils.degToRad(48);
  return new THREE.Vector3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al));
})();
const LOOK: Look = {
  sky: undefined,
  bg: "#B8C2C8",
  fog: "#A9B8C0",
  fogDensity: 0.000028,
  near: 20,
  far: 170000,
  sun: { pos: SUN.clone().multiplyScalar(5000).toArray() as V3, color: "#FFF1DC", intensity: 3.3, shadow: 60 },
  hemi: { sky: "#B4C4D6", ground: "#5A5644", intensity: 0.6 },
  ambient: 0.05,
  exposure: 0.85,
  focus: 60,
  aperture: 0,
  ink: 0.04,
  inkFade: [40, 400],
  ao: 0,
  vignette: 0.28,
  saturation: 0.95,
  cool: "#30425A",
  warm: "#F4E6CC",
  bloom: 0.15,
  bloomThreshold: 1.3,
  godRays: 0,
};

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

const Terrain: React.FC<{ trees?: boolean; paddyK?: number }> = ({ trees = true, paddyK = 1 }) => {
  const dem = useDem(DEM_HI, 512);
  const wide = useDem(DEM_WIDE, 512);
  const r = useMemo(() => riverPts(dem), [dem]);
  // carve the channel into the DSM (banks blend over 40 m) so the water shows; the wide crop sinks under the fine one
  const carve = useCallback(
    (x: number, z: number, e: number) => {
      const { d, i } = distToRiver(r, x, z);
      const h = r[i].w / 2;
      if (d > h + 70) return e;
      if (d < h - 2) return Math.min(e, r[i].y - 1.5);
      // bank: from under the water to the DSM over ~30 m
      const k = Math.max(0, Math.min(1, (d - h + 2) / 30));
      const kk = Math.sqrt(k);
      const bank = r[i].y - 1.5;
      return Math.min(e, bank + (Math.max(e, bank) - bank) * kk);
    },
    [r],
  );
  // sea: raw elevation ≤ 0.4 m east of the coast (coast ~107.10–107.16 E in this crop; it bends NW above 17.05 N)
  const seaHi = useCallback((x: number, z: number, e: number) => {
    const lon = LONC + x / M_LON, lat = LATC - z / M_LAT;
    return e <= 0.4 && lon > 107.118 - Math.max(0, lat - 17.02) * 1.4;
  }, []);
  // ~5 m patch around the landing reach (and the estuary seen on the way down); the 27 m crop sinks under it
  const patchDem = useMemo<Dem>(() => ({ ...dem, sizeX: PATCH.w, sizeZ: PATCH.h, elev: (x: number, z: number) => dem.elev(x + PATCH.cx, z + PATCH.cz) }), [dem]);
  const carveP = useCallback((x: number, z: number, e: number) => carve(x + PATCH.cx, z + PATCH.cz, e), [carve]);
  const carveHi = useCallback(
    (x: number, z: number, e: number) => (Math.abs(x - PATCH.cx) < PATCH.w / 2 - 60 && Math.abs(z - PATCH.cz) < PATCH.h / 2 - 60 ? Math.min(carve(x, z, e), e) - 40 : carve(x, z, e)),
    [carve],
  );
  const seaP = useCallback((x: number, z: number, e: number) => seaHi(x + PATCH.cx, z + PATCH.cz, e), []); // eslint-disable-line react-hooks/exhaustive-deps
  const carveE = useCallback((x: number, z: number) => carve(x, z, dem.elev(x, z)), [carve, dem]);
  const sink = useCallback((x: number, z: number, e: number) => {
    const wx = x + WIDE_OFF[0], wz = z + WIDE_OFF[1];
    const [x0, z0, x1, z1] = HI_BOX;
    return wx > x0 + 250 && wx < x1 - 250 && wz > z0 + 250 && wz < z1 - 250 ? e - 80 : e;
  }, []);
  const seaWide = useCallback((x: number, z: number, e: number) => seaHi(x + WIDE_OFF[0], z + WIDE_OFF[1], e), [seaHi]);
  const pts = useMemo(() => {
    if (!trees) return [];
    const out = slopeTrees(dem, [HI_BOX[0] + 500, HI_BOX[1] + 500, HI_BOX[2] - 500, HI_BOX[3] - 500], 700, 13, 4);
    // lowland village groves and bank hedges near the camera path (generic present-day landscape, no buildings drawn)
    const rr = rng(77);
    const [hx, hz] = HL;
    let tries = 0;
    while (out.length < 16000 && tries < 60000) {
      tries++;
      const cx = hx - 9000 + rr() * 13000, cz = hz - 5000 + rr() * 10000;
      const e = dem.elev(cx, cz);
      if (seaHi(cx, cz, e)) continue;
      const { d, i } = distToRiver(r, cx, cz);
      const h = d < 1e5 ? r[i].w / 2 : 0;
      const nearBank = d > h + 25 && d < h + 140;
      if (d < h + 25) continue;
      if (!nearBank && fbm(cx * 0.0011, cz * 0.0011, 5) < 0.5) continue;
      const n = nearBank ? 5 + Math.floor(rr() * 8) : 18 + Math.floor(rr() * 24), rad = nearBank ? 16 : 18 + rr() * 30;
      for (let k = 0; k < n; k++) {
        const a = rr() * Math.PI * 2, dd = Math.sqrt(rr()) * rad;
        const x = cx + Math.cos(a) * dd, z = cz + Math.sin(a) * dd;
        const q = distToRiver(r, x, z);
        if (q.d < (q.d < 1e5 ? r[q.i].w / 2 : 0) + 20) continue;
        out.push({ x, y: carve(x, z, dem.elev(x, z)) - 0.5, z, s: 0.8 + rr() * 0.8 });
      }
    }
    // continuous bank hedges through the fine patch (both banks, broken in places)
    for (let i = 0; i < r.length; i += 1) {
      const q = r[i];
      if (Math.abs(q.x - PATCH.cx) > PATCH.w / 2 - 200 || Math.abs(q.z - PATCH.cz) > PATCH.h / 2 - 200) continue;
      if (fbm(q.s * 0.004, 3.3, 9) < 0.42) continue;
      const a = r[Math.max(0, i - 1)], b = r[Math.min(r.length - 1, i + 1)];
      let nx = -(b.z - a.z), nz = b.x - a.x;
      const L = Math.hypot(nx, nz) || 1;
      nx /= L;
      nz /= L;
      for (const side of [-1, 1]) {
        const n = 1 + Math.floor(rr() * 3);
        for (let k = 0; k < n; k++) {
          const off = q.w / 2 + 14 + rr() * 30;
          const x = q.x + nx * off * side + (rr() - 0.5) * 30, z = q.z + nz * off * side + (rr() - 0.5) * 30;
          out.push({ x, y: carve(x, z, dem.elev(x, z)) - 0.5, z, s: 0.7 + rr() * 0.7 });
        }
      }
    }
    return out;
  }, [dem, trees, r, carve, seaHi]);
  return (
    <>
      <DayDem dem={dem} segs={900} modElev={carveHi} sea={seaHi} />
      <group position={[PATCH.cx, 0, PATCH.cz]}>
        <DayDem dem={patchDem} segs={PATCH.segs} off={[PATCH.cx, PATCH.cz]} modElev={carveP} sea={seaP} />
      </group>
      <group position={[WIDE_OFF[0], 0, WIDE_OFF[1]]}>
        <DayDem dem={wide} segs={600} off={WIDE_OFF} modElev={sink} sea={seaWide} />
      </group>
      {/* sea (Copernicus flattens it to ~0 m) and a fill plane under everything */}
      <mesh rotation-x={-Math.PI / 2} position={[WIDE_OFF[0] + 46000 + 40000, -0.3, 0]}>
        <planeGeometry args={[80000, 200000]} />
        <meshStandardMaterial color="#3A5262" roughness={0.22} metalness={0} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0, -160, 0]}>
        <planeGeometry args={[600000, 600000]} />
        <meshStandardMaterial color="#5E6A4A" roughness={1} />
      </mesh>
      <RiverMesh r={r} />
      <PaddyPatch dem={dem} cx={PATCH.cx - 1800} cz={PATCH.cz + 300} sx={5600} sz={5000} lift={0.15} elev={carveE} segs={[700, 620]} opacity={paddyK} />
      <group ref={(g) => g?.traverse((o) => (o.renderOrder = 2))}>
        <Trees pts={pts} scale={1.1} />
      </group>
    </>
  );
};

// ---------------------------------------------------------------- camera: from a map-like view straight down to the river
const HL = toLocal(HIEN_LUONG[0], HIEN_LUONG[1]);
/** river centreline (local), resampled every 40 m, mouth → upstream, with distance s (no DEM needed: camera planning) */
const CENTRE = (() => {
  const raw = BENHAI_RIVER.map(([lo, la]) => toLocal(lo, la));
  const out: { x: number; z: number; s: number }[] = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    if (i) s += Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]);
    out.push({ x: raw[i][0], z: raw[i][1], s });
  }
  return out;
})();
const atS = (s: number) => {
  for (let i = 1; i < CENTRE.length; i++)
    if (CENTRE[i].s >= s) {
      const a = CENTRE[i - 1], b = CENTRE[i], u = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return new THREE.Vector3(a.x + (b.x - a.x) * u, 0, a.z + (b.z - a.z) * u);
    }
  return new THREE.Vector3(CENTRE[CENTRE.length - 1].x, 0, CENTRE[CENTRE.length - 1].z);
};
const S_HL = (() => {
  let best = 1e12, bs = 0;
  for (const c of CENTRE) {
    const d = Math.hypot(c.x - HL[0], c.z - HL[1]);
    if (d < best) { best = d; bs = c.s; }
  }
  return bs;
})();
const CT = toLocal(CUA_TUNG[0], CUA_TUNG[1]);
const ease = Easing.inOut(Easing.cubic);
/** v=0: the descent (top-down → low over the water near Hiền Lương, looking upriver/west);
 *  v=1: low along the water from the river mouth (Cửa Tùng) upriver, a second angle for the bridge line. */
const pose = (v: number, dur: number) => (t: number): CamPose => {
  const k = ease(Math.min(1, Math.max(0, t / dur)));
  if (v === 1) {
    const a = new THREE.Vector3(CT[0] - 900, 90, CT[1] + 300), b = new THREE.Vector3(CT[0] - 2600, 70, CT[1] + 1000);
    const pos = a.lerp(b, k);
    const look = new THREE.Vector3(HL[0], 10, HL[1]);
    return { pos, look, fov: 34 };
  }
  // top-down at ~16 km (≈ 20 km across: the map's last view), then down to ~180 m, 1.6 km east of the bridge
  const top = new THREE.Vector3(HL[0] + 2500, 16000, HL[1] - 1500);
  // land low over the water ~1.8 km downstream of Hiền Lương, slightly off the north bank, looking upstream (west)
  const land = atS(S_HL - 1500);
  const low = new THREE.Vector3(land.x, 75, land.z);
  const h = Math.exp(Math.log(top.y) + (Math.log(low.y) - Math.log(top.y)) * k);
  const pos = new THREE.Vector3(top.x + (low.x - top.x) * k, h, top.z + (low.z - top.z) * k);
  // look straight down (north up) at the start, tilting toward the horizon upriver (west) as it lands
  const tilt = interpolate(k, [0.35, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const down = new THREE.Vector3(pos.x, 0, pos.z - 60);
  const ahead = atS(S_HL - 250);
  const look = down.lerp(ahead, ease(tilt));
  return { pos, look, fov: 42 + 6 * k };
};

export const RiverDescent: React.FC<{ dur: number; v?: number }> = ({ dur, v = 0 }) => {
  const [handle] = useState(() => delayRender("benhai terrain", { timeoutInMilliseconds: 180000 }));
  const { fps } = useVideoConfig();
  const p = useMemo(() => pose(v, dur / fps), [v, dur, fps]);
  const p0 = p(0);
  const frame = useCurrentFrame();
  // the fine paddy pattern only near the ground (from above it read as a pasted square)
  const paddyK = interpolate(p(frame / fps).pos.y, [700, 2200], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#B8C2C8" }}>
      <Stage look={LOOK} cam={{ from: p0.pos.toArray() as V3, to: p0.pos.toArray() as V3, lookFrom: p0.look.toArray() as V3, fov: p0.fov, sway: 0 }} dur={dur}>
        <SkyEnv />
        <Terrain paddyK={paddyK} />
        <SyncCam pose={p} />
        <ReadySignal handle={handle} />
      </Stage>
    </AbsoluteFill>
  );
};
/** PoseCam + the same pose applied at render time (first frame after a Sequence mounts used a stale camera, b02 P4 QA). */
const SyncCam: React.FC<{ pose: (t: number) => CamPose }> = ({ pose }) => {
  const { camera } = useThree();
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  useLayoutEffect(() => {
    poseToCamera(pose(frame / fps), camera as THREE.PerspectiveCamera);
  });
  return <PoseCam pose={pose} />;
};
