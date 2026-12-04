// b03 Part 3 · 3D: the camera comes down from the map onto the Bến Hải river (seg 75 "On the ground, the line ran along the
// Bến Hải river"). Real terrain: Copernicus GLO-30 crops made by remotion/scripts/b03p3_dem_prep.py (benhai_hi ~30 m,
// benhai_wide ~90 m). River course: OSM (lines.ts BENHAI_RIVER, © OpenStreetMap contributors). Present-day relief and course:
// labelled "3D reconstruction · terrain: Copernicus DEM (present day) · not to scale". No bridge, no people, no buildings:
// nothing unsourced is drawn (R9); the Hiền Lương bridge is shown only in the dated photo that follows.
// Day light is neutral (weather/time not sourced). North = −z, east = +x (dem.tsx).
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig, interpolate, Easing } from "remotion";
import { useFrame, useThree } from "@react-three/fiber";
import { Stage, Look, V3 } from "../../../components/battle3d/Stage";
import { useDem, Dem } from "../../../components/battle3d/dem";
import { PoseCam, CamPose, poseToCamera } from "../../../components/battle3d/air/camera";
import { fbm, rng } from "../../../components/battle3d/tex";
import { DayDem, slopeTrees, Trees, PaddyPatch } from "./day/terrain";
import { HienLuong1952 } from "./bridge";
import { BENHAI_RIVER, HIEN_LUONG } from "../lines";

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
let rippleTex: THREE.Texture | null = null;
const ripple = () => {
  if (rippleTex) return rippleTex;
  // tileable small-wave normal map drawn in code (smooth sum of sines in x and z; no hard cells)
  const N = 256, c = document.createElement("canvas");
  c.width = c.height = N;
  const g = c.getContext("2d")!;
  const img = g.createImageData(N, N);
  const h = (x: number, y: number) => {
    const u = (x / N) * Math.PI * 2, w = (y / N) * Math.PI * 2;
    return Math.sin(u * 3 + Math.sin(w * 2) * 0.8) * 0.5 + Math.sin(w * 5 + u * 1) * 0.35 + Math.sin((u + w) * 7) * 0.15;
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const dx = h(x + 1, y) - h(x - 1, y), dy = h(x, y + 1) - h(x, y - 1);
      const i = (y * N + x) * 4;
      img.data[i] = 128 + dx * 60;
      img.data[i + 1] = 128 + dy * 60;
      img.data[i + 2] = 255;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  rippleTex = new THREE.CanvasTexture(c);
  rippleTex.wrapS = rippleTex.wrapT = THREE.RepeatWrapping;
  return rippleTex;
};
const waterMat = () =>
  new THREE.MeshStandardMaterial({ normalMap: ripple(), normalScale: new THREE.Vector2(0.18, 0.18), color: "#2C3B33", roughness: 0.32, metalness: 0.0, envMapIntensity: 0.28, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });

const RIVER_MAX = 40000;
/** module constant: an inline array literal here rebuilt the 430k-vertex paddy geometry EVERY FRAME (OOM leak, 4/12) */
const PADDY_SEGS: [number, number] = [700, 620];
const levelAt = (r: RPt[], s: number) => (r.find((q) => q.s >= s) ?? r[r.length - 1]).y;
/** fine terrain patch (local metres): from just west of Hiền Lương to the river mouth */
const PATCH = { cx: 3400, cz: -300, w: 9000, h: 6000, segs: 1700 };
/** module constant (an inline [cx, cz] literal rebuilt the 2.9 M-vertex patch every frame: the 4/12 OOM) */
const PATCH_OFF: [number, number] = [PATCH.cx, PATCH.cz];
/** `fromS`: start of the drawn reach (the mirror covers s < 14 km; the ribbon draws the upstream reach in the hills) */
const RiverMesh: React.FC<{ r: RPt[]; fromS?: number }> = ({ r: rAll, fromS = 0 }) => {
  const geo = useMemo(() => {
    const pos: number[] = [], idx: number[] = [];
    const cut = rAll.findIndex((q) => q.s > RIVER_MAX);
    const r = (cut > 0 ? rAll.slice(0, cut) : rAll).filter((q) => q.s >= fromS);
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
    // world-space UVs (one ripple tile per 9 m) so the normal map does not stretch along the ribbon
    const uv: number[] = [];
    for (let k = 0; k < pos.length; k += 3) uv.push(pos[k] / 9, pos[k + 2] / 9);
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    // normals up (flat water)
    const n = g.attributes.normal;
    for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
    return g;
  }, [rAll, fromS]);
  const mat = useMemo(waterMat, []);
  return <mesh geometry={geo} material={mat} receiveShadow />;
};


// ---------------------------------------------------------------- planar mirror for the low shots (b02 P4 pond technique)
// Reflector (layer 0; skipped in the Stage's override-material ink pass) on the lowland reach, at one water level; banks, trees
// and sky show in the water; soft drifting ripples; the low sun leaves broken glints (A8 long reflections).
const waterVert = /* glsl */ `
uniform mat4 textureMatrix;
varying vec4 vUv;
varying vec3 vW;
void main(){
  vUv = textureMatrix * vec4(position, 1.0);
  vec4 w = modelMatrix * vec4(position, 1.0);
  vW = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const waterFrag = /* glsl */ `
uniform sampler2D tDiffuse;
uniform vec3 uDeep, uSunC, uSunDir, uFog;
uniform float uTime, uRefl, uRip, uFogD, uGlint;
varying vec4 vUv;
varying vec3 vW;
float h(vec2 p){ return fract(sin(dot(mod(p, 512.0), vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float wav(vec2 p, float t){
  return vn(p * 0.35 + vec2(t * 0.09, t * 0.04)) * 0.5 + vn(p * 0.9 + vec2(-t * 0.15, t * 0.11)) * 0.3 + vn(p * 2.3 + vec2(t * 0.25, -t * 0.19)) * 0.2;
}
void main(){
  vec2 p = vW.xz;
  float e = 0.2;
  float c0 = wav(p, uTime);
  vec2 g = vec2(wav(p + vec2(e, 0.0), uTime) - c0, wav(p + vec2(0.0, e), uTime) - c0) / e;
  vec3 V = normalize(cameraPosition - vW);
  float dist = length(cameraPosition - vW);
  float fres = 0.04 + 0.96 * pow(1.0 - max(V.y, 0.0), 5.0);
  float fade = 1.0 / (1.0 + dist * 0.02);
  vec4 uv = vUv;
  uv.xy += g * uRip * fade * uv.w * 0.6;
  vec3 refl = texture2DProj(tDiffuse, uv).rgb;
  vec3 nrm = normalize(vec3(-g.x * 0.8, 1.0, -g.y * 0.8));
  vec3 R = reflect(-V, nrm);
  float gl = pow(max(dot(R, uSunDir), 0.0), 60.0) * smoothstep(0.4, 0.75, c0);
  float k = clamp(uRefl * (0.45 + 0.55 * fres), 0.0, 1.0);
  vec3 col = mix(uDeep, refl, k);
  col *= 1.0 + (c0 - 0.5) * 0.16 * fade;
  col += uSunC * gl * uGlint;
  col = mix(col, uFog, 1.0 - exp(-uFogD * uFogD * dist * dist));
  gl_FragColor = vec4(col, 1.0);
}`;
const RiverMirror: React.FC<{ r: RPt[]; level: number; sun: V3; sunColor: string; glint: number; fog: string; fogD: number; res?: number }> = ({ r, level, sun, sunColor, glint, fog, fogD, res = 1536 }) => {
  const mirror = useMemo(() => {
    // ribbon in the shape plane (x, -z), lowland reach only (flat water)
    const cut = r.findIndex((q) => q.s > 14000);
    const rr = cut > 0 ? r.slice(0, cut) : r;
    const pos: number[] = [], idx: number[] = [];
    for (let i = 0; i < rr.length; i++) {
      const a = rr[Math.max(0, i - 1)], b = rr[Math.min(rr.length - 1, i + 1)];
      let nx = -(b.z - a.z), nz = b.x - a.x;
      const L = Math.hypot(nx, nz) || 1;
      nx /= L;
      nz /= L;
      const h = rr[i].w / 2 + 4;
      pos.push(rr[i].x + nx * h, -(rr[i].z + nz * h), 0, rr[i].x - nx * h, -(rr[i].z - nz * h), 0);
      if (i) {
        const k = i * 2;
        idx.push(k - 2, k, k - 1, k - 1, k, k + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    const m = new Reflector(geo, {
      textureWidth: res,
      textureHeight: Math.round(res * 0.5625),
      clipBias: 0.003,
      multisample: 4,
      shader: {
        name: "RiverWater",
        uniforms: {
          color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null },
          uDeep: { value: new THREE.Color("#28342C") }, uSunC: { value: new THREE.Color(sunColor) }, uSunDir: { value: new THREE.Vector3(...sun).normalize() },
          uFog: { value: new THREE.Color(fog) }, uTime: { value: 0 }, uRefl: { value: 0.82 }, uRip: { value: 0.035 }, uFogD: { value: fogD }, uGlint: { value: glint },
        },
        vertexShader: waterVert,
        fragmentShader: waterFrag,
      },
    });
    (m.material as THREE.ShaderMaterial).side = THREE.DoubleSide;
    m.rotation.x = -Math.PI / 2;
    m.position.y = level;
    return m;
  // deps by value (sun.join): never rebuild the Reflector for an equal-valued new array
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r, level, res, sun.join(","), sunColor, glint, fog, fogD]);
  useEffect(() => {
    const orig = mirror.onBeforeRender;
    mirror.onBeforeRender = function (renderer, scene, camera, geometry, material, group) {
      if (scene.overrideMaterial) return;
      orig.call(this, renderer, scene, camera, geometry, material, group);
    };
    return () => {
      mirror.onBeforeRender = orig;
      mirror.dispose();
    };
  }, [mirror]);
  const frame = useCurrentFrame();
  const u = (mirror.material as THREE.ShaderMaterial).uniforms;
  u.uTime.value = frame / 30;
  useFrame(() => {
    u.uTime.value = frame / 30;
  });
  return <primitive object={mirror} />;
};

// ---------------------------------------------------------------- sky / light (neutral hazy day, same pipeline as b02 Part 4)
const skyTexs: Record<string, THREE.Texture> = {};
const daySky = (tone: "day" | "late" | "dusk" = "day") => {
  if (skyTexs[tone]) return skyTexs[tone];
  const C = tone === "dusk" ? ["#4E5A78", "#8E8FA6", "#E2B58E", "#C89A7A", "#4E4A40"] : tone === "late" ? ["#6E86A2", "#A9B6C2", "#E6D6BC", "#CFC4AE", "#6E6A58"] : ["#7590AC", "#A3B5C6", "#CDD3D5", "#C2C6C0", "#6E7262"];
  const W = 1024, H = 512, c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, C[0]);
  grd.addColorStop(0.34, C[1]);
  grd.addColorStop(0.48, C[2]);
  grd.addColorStop(0.5, C[3]);
  grd.addColorStop(1, C[4]);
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
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  skyTexs[tone] = t;
  return t;
};
export const SkyEnv: React.FC<{ tone?: "day" | "late" | "dusk"; bgK?: number }> = ({ tone = "day", bgK = 1 }) => {
  const { gl, scene } = useThree();
  const env = useMemo(() => {
    const src = daySky(tone).clone();
    src.mapping = THREE.EquirectangularReflectionMapping;
    src.needsUpdate = true;
    const pm = new THREE.PMREMGenerator(gl);
    const rt = pm.fromEquirectangular(src);
    pm.dispose();
    return rt.texture;
  }, [gl, tone]);
  const bg = useMemo(() => {
    const b = daySky(tone).clone();
    b.mapping = THREE.EquirectangularReflectionMapping;
    b.needsUpdate = true;
    return b;
  }, [tone]);
  scene.environment = env;
  scene.environmentIntensity = 0.9;
  scene.background = bg;
  // Stage attaches a flat <color> background: put the gradient sky back before every render (it was a flat grey)
  scene.backgroundIntensity = bgK;
  useFrame(() => {
    scene.background = bg;
    scene.backgroundIntensity = bgK;
  }, -3);
  return null;
};
const SUN = (() => {
  const az = THREE.MathUtils.degToRad(200), al = THREE.MathUtils.degToRad(48);
  return new THREE.Vector3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al));
})();
const LOOK0: Look = {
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
/** (4/12 people scenes) the day sun position of the descent look */
export const SUN_DAY = LOOK0.sun!.pos;

const sunAt = (azDeg: number, altDeg: number) => {
  const az = THREE.MathUtils.degToRad(azDeg), al = THREE.MathUtils.degToRad(altDeg);
  return new THREE.Vector3(Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al)).multiplyScalar(5000).toArray() as V3;
};
/** v0 overcast noon descent; v1 raking late-afternoon sun from upriver (WSW, low) for long glints; v2 dusk, sun behind (W, very low).
 *  Time of day is NOT sourced: lighting is for variety (labelled reconstruction). */
const lookForRaw = (v: number): Look =>
  v === 1 || v === 6 || v === 7 || v === 8
    ? { ...LOOK0, sun: { pos: sunAt(255, 11), color: "#FFD9A8", intensity: 3.6, shadow: 60 }, hemi: { sky: "#C9C2B2", ground: "#5A5040", intensity: 0.55 }, exposure: 0.9, fog: "#C8BBA6", fogDensity: 0.00006, near: 0.3, focus: 400, aperture: 0, warm: "#F6DDB0", bloom: 0.25, bloomThreshold: 1.15 }
    : v === 2 || v === 5 || v === 11
      ? { ...LOOK0, sun: { pos: sunAt(265, 3.5), color: "#FFB27A", intensity: 2.4, shadow: 60 }, hemi: { sky: "#8E8CA0", ground: "#4A4038", intensity: 0.75 }, exposure: 1.0, fog: "#A89A94", fogDensity: 0.00005, near: 2, warm: "#F2C79A", cool: "#3A4560" }
      : LOOK0;

/** cached per variant: a fresh Look object each frame re-created the water Reflector (+ its render targets) EVERY FRAME (OOM leak) */
const LOOKS: Record<number, Look> = {};
const lookFor = (v: number): Look => (LOOKS[v] ??= lookForRaw(v));

export const ReadySignal: React.FC<{ handle: number }> = ({ handle }) => {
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

/** (4/12 people scenes) what an extra layer gets: terrain height (carved, metres), water level by the bridge, river points */
export type TerrainCtx = { ground: (x: number, z: number) => number; level: number };
const Terrain: React.FC<{ trees?: boolean; paddyK?: number; mirror?: Look; clearX?: number; clearZ?: number; clearR?: number; extra?: (c: TerrainCtx) => React.ReactNode }> = ({ trees = true, paddyK = 1, mirror, clearX = 0, clearZ = 0, clearR = 0, extra }) => {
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
    const [bx, bz] = toLocal(107.0517, 17.0044);
    return out.filter((q) => Math.hypot(q.x - bx, q.z - bz) > 160 && (!clearR || Math.hypot(q.x - clearX, q.z - clearZ) > clearR));
  }, [dem, trees, r, carve, seaHi, clearX, clearZ, clearR]);
  return (
    <>
      <DayDem dem={dem} segs={900} modElev={carveHi} sea={seaHi} />
      <group position={[PATCH.cx, 0, PATCH.cz]}>
        <DayDem dem={patchDem} segs={PATCH.segs} off={PATCH_OFF} modElev={carveP} sea={seaP} />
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
      {mirror && mirror.sun ? (
        <>
          <RiverMirror r={r} level={levelAt(r, 9600) + 0.05} sun={mirror.sun.pos} sunColor={mirror.sun.color} glint={1.6} fog={mirror.fog ?? "#A9B8C0"} fogD={mirror.fogDensity ?? 0.00003} />
          <RiverMesh r={r} fromS={13950} />
        </>
      ) : (
        <RiverMesh r={r} />
      )}
      <PaddyPatch dem={dem} cx={PATCH.cx - 1800} cz={PATCH.cz + 300} sx={5600} sz={5000} lift={0.15} elev={carveE} segs={PADDY_SEGS} opacity={paddyK} />
      <BridgeAtHL r={r} ground={carveE} />
      {extra ? extra({ ground: carveE, level: levelAt(r, 9600) + 0.05 }) : null}
      <group ref={(g) => g?.traverse((o) => (o.renderOrder = 2))}>
        <Trees pts={pts} scale={1.1} />
      </group>
    </>
  );
};

/** the 1952 bridge across the river at Hiền Lương (old bridge, OSM way 87429694: 17.0044 N 107.0517 E), deck square to the river */
const BridgeAtHL: React.FC<{ r: RPt[]; ground: (x: number, z: number) => number }> = ({ r, ground }) => {
  const [hx, hz] = toLocal(107.0517, 17.0044);
  let bi = 0, bd = 1e12;
  r.forEach((q, i) => {
    const d = (q.x - hx) ** 2 + (q.z - hz) ** 2;
    if (d < bd) { bd = d; bi = i; }
  });
  const a = r[Math.max(0, bi - 2)], b = r[Math.min(r.length - 1, bi + 2)];
  const tx = b.x - a.x, tz = b.z - a.z, L = Math.hypot(tx, tz) || 1;
  // deck axis = perpendicular to the river
  return <HienLuong1952 x={r[bi].x} z={r[bi].z} ax={-tz / L} az={tx / L} water={levelAt(r, 9600) + 0.05} ground={ground} />;
};

// ---------------------------------------------------------------- camera: from a map-like view straight down to the river
const HL = toLocal(HIEN_LUONG[0], HIEN_LUONG[1]);
/** the old (1952) bridge, OSM way 87429694 */
export const BR = toLocal(107.0517, 17.0044);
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
export const atS = (s: number) => {
  for (let i = 1; i < CENTRE.length; i++)
    if (CENTRE[i].s >= s) {
      const a = CENTRE[i - 1], b = CENTRE[i], u = (s - a.s) / Math.max(1e-6, b.s - a.s);
      return new THREE.Vector3(a.x + (b.x - a.x) * u, 0, a.z + (b.z - a.z) * u);
    }
  return new THREE.Vector3(CENTRE[CENTRE.length - 1].x, 0, CENTRE[CENTRE.length - 1].z);
};
export const S_HL = (() => {
  let best = 1e12, bs = 0;
  for (const c of CENTRE) {
    const d = Math.hypot(c.x - HL[0], c.z - HL[1]);
    if (d < best) { best = d; bs = c.s; }
  }
  return bs;
})();
const ease = Easing.inOut(Easing.cubic);
/** v=0: the descent (top-down → low over the water near Hiền Lương, looking upriver/west);
 *  v=1: low along the water from the river mouth (Cửa Tùng) upriver, a second angle for the bridge line. */
const pose = (v: number, dur: number) => (t: number): CamPose => {
  // v0 holds the map-matched top view for 1.9 s (the round mask opens on it), then descends
  const k = v === 0 ? ease(Math.min(1, Math.max(0, (t - 1.9) / (dur - 1.9)))) : ease(Math.min(1, Math.max(0, t / dur)));
  if (v === 1) {
    // HERO (A6): 1.4 m over the water, 700 m below Hiền Lương, drifting 45 m upstream, looking up the reach into a low sun
    // aim AT the bridge (the river bends hard at Hiền Lương, so "upstream along s" missed it): camera on the water ~120→95 m
    // downstream of the deck centre, 1.5 m up, looking up at the deck
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const down = atS(S_HL - 450);
    const dir = down.clone().sub(br).setY(0).normalize();
    const pos = br.clone().addScaledVector(dir, 62 - 14 * k).setY(1.3);
    const look = br.clone().setY(7.5 + 1.0 * k);
    return { pos, look, fov: 58 };
  }
  if (v === 3) {
    // from the SOUTH bank, 22 m up, 260 m south of the bridge, looking north across the river at the bridge (day)
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const pos = br.clone().add(new THREE.Vector3(-60 + 50 * k, 22, 260));
    return { pos, look: br.clone().setY(3), fov: 40 };
  }
  if (v === 4) {
    // high over the bridge looking down the line on the ground: 420 m up, drifting along the river (day)
    const a = atS(S_HL - 900), b = atS(S_HL - 500);
    const pos = a.clone().lerp(b, k).setY(420);
    return { pos, look: atS(S_HL + 900).setY(0), fov: 46 };
  }
  if (v === 5) {
    // the river mouth (Cửa Tùng): 9 m over the water inside the mouth, looking east out to the sea (late light)
    const a = atS(1500), b = atS(1300);
    const pos = a.clone().lerp(b, k).setY(9);
    return { pos, look: atS(0).add(new THREE.Vector3(1500, 0, 0)).setY(2), fov: 48 };
  }
  if (v === 6) {
    // north bank, 4 m up, oblique on the bridge from upstream (late light)
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const pos = br.clone().add(new THREE.Vector3(-190 + 30 * k, 16, -120));
    return { pos, look: br.clone().setY(4), fov: 38 };
  }
  if (v === 7) {
    // from the NORTH bank, 60 m up, 350 m north of the river near Hiền Lương, looking south across the line (day)
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const pos = br.clone().add(new THREE.Vector3(300 - 60 * k, 140, -420));
    return { pos, look: br.clone().add(new THREE.Vector3(150, 0, 350)), fov: 46 };
  }
  if (v === 8) {
    // south bank below the bridge, 6 m up, looking upstream (west) at the bridge in late light (seg 79, SAIGON card plate)
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const d = atS(S_HL - 380);
    const pos = d.clone().add(new THREE.Vector3(0, 6, 70 - 20 * k));
    return { pos, look: br.clone().setY(3), fov: 36 };
  }
  if (v === 10) {
    // straight down over the bridge (north up), 900 → 760 m (seg 62: civilians may cross either way; arrows drawn in 2D)
    const br = new THREE.Vector3(BR[0], 0, BR[1]);
    const pos = br.clone().setY(900 - 140 * k);
    return { pos, look: br.clone().add(new THREE.Vector3(0, 0, -1)), fov: 40 };
  }
  if (v === 11) {
    // Cửa Tùng from the beach side: 5 m up on the south bank of the mouth, looking upriver (west) at dusk
    const a = atS(300).add(new THREE.Vector3(60, 26, 180)), b = atS(420).add(new THREE.Vector3(40, 24, 170));
    return { pos: a.lerp(b, k), look: atS(2600).setY(1), fov: 44 };
  }
  if (v === 9) {
    // high (650 m) over the river above Bồ Hồ Sư's reach, looking WEST along the line toward the hills and Laos (day)
    const a = atS(S_HL + 300), b = atS(S_HL + 900);
    const pos = a.clone().lerp(b, k).setY(260);
    return { pos, look: atS(S_HL + 3800).setY(0), fov: 48 };
  }
  if (v === 2) {
    // dusk: 55 m over the river near Hiền Lương, looking downstream (east) to the sea, slow lateral drift
    // reverse angle of the hero: 7 m over the water just above Hiền Lương, looking DOWNSTREAM (east) toward the sea, sun behind
    const a = atS(S_HL + 120), b = atS(S_HL + 80);
    const pos = a.clone().lerp(b, k).setY(7);
    const look = atS(S_HL - 700).setY(1.0);
    return { pos, look, fov: 44 };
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

export const RiverDescent: React.FC<{
  dur: number;
  v?: number;
  /** (4/12 people scenes) own camera path, look (module constants!), tree clearing and an extra layer on the terrain */
  camPose?: (dur: number) => (t: number) => CamPose;
  look?: Look;
  clear?: { x: number; z: number; r: number };
  extra?: (c: TerrainCtx) => React.ReactNode;
  children?: React.ReactNode;
}> = ({ dur, v = 0, camPose, look, clear, extra, children }) => {
  const [handle] = useState(() => delayRender("benhai terrain", { timeoutInMilliseconds: 180000 }));
  const { fps } = useVideoConfig();
  const p = useMemo(() => (camPose ? camPose(dur / fps) : pose(v, dur / fps)), [v, dur, fps, camPose]);
  const p0 = p(0);
  const frame = useCurrentFrame();
  // the fine paddy pattern only near the ground (from above it read as a pasted square)
  const paddyK = interpolate(p(frame / fps).pos.y, [700, 2200], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#B8C2C8" }}>
      <Stage look={look ?? lookFor(v)} cam={{ from: p0.pos.toArray() as V3, to: p0.pos.toArray() as V3, lookFrom: p0.look.toArray() as V3, fov: p0.fov, sway: 0 }} dur={dur}>
        <SkyEnv bgK={look ? 0.72 : 1} tone={look ? "day" : v === 1 || v === 6 || v === 7 || v === 8 ? "late" : v === 2 || v === 5 || v === 11 ? "dusk" : "day"} />
        <Terrain paddyK={paddyK} mirror={look ?? lookFor(v)} clearX={clear?.x} clearZ={clear?.z} clearR={clear?.r} extra={extra} />
        {children}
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
