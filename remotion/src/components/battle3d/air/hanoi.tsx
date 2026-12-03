// Stylised Hà Nội at night (December 1972) for the b02 air scenes, and a street/rooftop set for looking up.
// Local metres: origin = Hồ Gươm (21.0288 N, 105.8525 E), +X east, -Z north, +Y up. NO text in the 3D.
// Geometry sources: Red River, Đuống, Hồ Tây outlines from OpenStreetMap (© OpenStreetMap contributors, ODbL; Overpass query
// 2/12/2026, simplified to ~30 m); landmark points from episodes/b02-hanoi-1972/visual-spec.md §6.2 (Wikipedia infoboxes).
// OSM shows today's shoreline and river; in 1972 they were close but not identical: this is a stylised base, not a map.
// Smaller lakes (Trúc Bạch, Thiền Quang, Bảy Mẫu) are hand-placed ellipses, approximate.
import React, { useMemo } from "react";
import * as THREE from "three";
import { V3 } from "../Stage";
import { rng } from "../tex";
import { useGltf } from "../assets";
import { HaulBike } from "../kit2";
import { Glow, Glows, LightEvent, activeLights, fxLayer, MOON_1972, MoonOpts, moonDir, moonLight, noiseTex } from "./sky";

export const LAT0 = 21.0288, LON0 = 105.8525;
const KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KZ = 110574;
/** WGS84 → local metres [x, z]. */
export const geo = (lat: number, lon: number): [number, number] => [(lon - LON0) * KX, -(lat - LAT0) * KZ];

/** Landmarks (visual-spec §6.2). */
export const HANOI_PTS = {
  hoGuom: geo(21.0289, 105.8525),
  hoTay: geo(21.055, 105.82),
  longBien: geo(21.0433, 105.8589),
  giaLam: geo(21.041, 105.886),
  bachMai: geo(21.001, 105.8407),
  huuTiep: geo(21.0379, 105.8271),
};

// OSM-derived polylines (local metres), see header
export const RED: [number, number][] = [[-15924,-12552],[-14995,-11591],[-14035,-10763],[-13221,-9475],[-11984,-8216],[-11344,-7776],[-10408,-7702],[-9113,-7979],[-7406,-7580],[-6542,-7551],[-6265,-7298],[-5472,-7098],[-4411,-7050],[-3282,-6814],[-1537,-6327],[-1101,-5941],[-1046,-5559],[-768,-5070],[51,-4217],[732,-3222],[1037,-2185],[1028,-1272],[1920,1808],[2455,2488],[2939,2803],[3639,2982],[4611,3466],[5164,3884],[5806,4596],[5986,5315],[4968,7103],[3525,9109],[3083,9925],[3012,10640],[3039,10839],[3262,10997],[3586,11064],[4484,10997],[5226,11107],[5784,11367],[6301,11779],[6334,12366],[6103,12763],[5419,13235],[4749,13829],[4417,14272],[4366,14579],[4475,14933],[4786,15290],[5880,15733]];
export const DUONG: [number, number][] = [[-1101,-5941],[928,-4369],[1428,-4156],[2355,-4475],[3301,-5077],[4139,-5467],[4496,-5520],[5352,-5449],[6779,-5236],[7314,-4935],[7849,-4333],[8814,-1594],[8971,-1354],[9444,-1109],[9960,-974],[10364,-1056],[11078,-1588],[12166,-2137],[12487,-2137],[13094,-1825],[13628,-1304],[14199,-1109],[14574,-1304],[14770,-1924],[14787,-3229],[14859,-3660],[15287,-4298],[15760,-4592]];
export const WEST_LAKE: [number, number][] = [[-1936,-2890],[-1981,-2860],[-1915,-2650],[-1734,-2623],[-1725,-2560],[-1635,-2526],[-1541,-2538],[-1435,-2372],[-1529,-2151],[-1688,-2100],[-1664,-2078],[-1583,-2097],[-1585,-2136],[-1538,-2135],[-1670,-1987],[-1736,-1654],[-1876,-1651],[-1972,-1689],[-1992,-1637],[-2218,-1697],[-2294,-1603],[-2512,-1495],[-2578,-1509],[-2721,-1472],[-2821,-1617],[-2960,-1601],[-3366,-1733],[-3512,-1729],[-3846,-1855],[-3944,-2035],[-3912,-2174],[-4037,-2357],[-4148,-2641],[-4134,-2686],[-4249,-2941],[-4378,-2977],[-4419,-3073],[-4523,-3108],[-4519,-3387],[-4465,-3452],[-4407,-3462],[-4426,-3565],[-4471,-3590],[-4412,-3658],[-4403,-3804],[-4330,-3953],[-4323,-4061],[-4170,-4416],[-4098,-4477],[-4018,-4616],[-3911,-4870],[-3845,-4950],[-3672,-4773],[-3404,-5000],[-3318,-4877],[-3238,-4851],[-3213,-4728],[-3098,-4576],[-3107,-4501],[-3202,-4445],[-3321,-4508],[-3497,-4397],[-3451,-4262],[-3507,-4197],[-3407,-4096],[-3341,-4086],[-3122,-4154],[-3156,-4047],[-3394,-3915],[-3353,-3651],[-3509,-3528],[-3548,-3454],[-3542,-3366],[-3429,-3068],[-3432,-2903],[-3348,-2801],[-3283,-2823],[-3178,-2971],[-3175,-3023],[-2819,-3258],[-2508,-3601],[-2464,-3687],[-2397,-3726],[-2165,-3564],[-2403,-3369],[-2462,-3258],[-2369,-3202],[-2217,-3326],[-2198,-3269],[-2238,-3225],[-2137,-3215],[-2152,-3267],[-2089,-3301],[-2078,-3267],[-2114,-3218],[-2090,-3069],[-2129,-3072],[-2073,-3023],[-2093,-2992],[-1947,-2894]];
// small lakes: centre (x, z), half-length, half-width, angle (rad)
const SMALL_LAKES: [number, number, number, number, number][] = [
  [0, 0, 350, 115, 0.15], // Hồ Gươm, ~700 × 230 m
  [-1260, -1820, 330, 190, -0.5], // Trúc Bạch (approx.)
  [-2640, -1006, 90, 60, 0.3], // Hữu Tiệp (small)
  [-880, 1500, 330, 230, 0.2], // Bảy Mẫu, Thống Nhất park (approx.)
  [-1690, 20, 150, 110, 0], // Giảng Võ / Ngọc Khánh area (approx.)
];
/** Long Biên bridge ends (centre from visual-spec, bearing ~65°, ~2.3 km incl. approaches). */
const LB_HALF = 1150, LB_BEAR = (65 * Math.PI) / 180;
export const LONG_BIEN: [[number, number], [number, number]] = [
  [HANOI_PTS.longBien[0] - Math.sin(LB_BEAR) * LB_HALF, HANOI_PTS.longBien[1] + Math.cos(LB_BEAR) * LB_HALF],
  [HANOI_PTS.longBien[0] + Math.sin(LB_BEAR) * LB_HALF, HANOI_PTS.longBien[1] - Math.cos(LB_BEAR) * LB_HALF],
];
// urban blobs (1972 extent, rough): centre, radius, density
const URBAN: [number, number, number, number][] = [
  [-300, -700, 1300, 1], // old quarter + around Hồ Gươm
  [-1500, -300, 1500, 0.8], // Ba Đình / west
  [-700, 1700, 1700, 0.75], // south: Hai Bà Trưng, Bạch Mai
  [-2600, 1200, 1300, 0.5], // Đống Đa
  [HANOI_PTS.giaLam[0] - 900, HANOI_PTS.giaLam[1] + 200, 900, 0.45], // Gia Lâm town
  [-2300, -1300, 800, 0.4],
];

// ---------------------------------------------------------------------------------------------------------------
// Map canvas: R = water, G = urban density, B = roads / rail / bridge, A = farmland pattern seed

const MAP_HALF = 16000, MAP_PX = 2048;
let mapCache: THREE.CanvasTexture | null = null;
const mapTex = () => {
  if (mapCache) return mapCache;
  const c = document.createElement("canvas");
  c.width = c.height = MAP_PX;
  const g = c.getContext("2d")!;
  const k = MAP_PX / (2 * MAP_HALF);
  const P = (x: number, z: number): [number, number] => [(x + MAP_HALF) * k, (z + MAP_HALF) * k];
  const line = (pts: [number, number][], w: number, style: string) => {
    g.strokeStyle = style;
    g.lineWidth = w * k;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    // smooth curve through the vertices (quadratic midpoints), not straight segments (error log 22)
    const q = pts.map((p) => P(p[0], p[1]));
    g.moveTo(...q[0]);
    for (let i = 1; i < q.length - 1; i++) g.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2);
    g.lineTo(...q[q.length - 1]);
    g.stroke();
  };
  // each channel drawn on its own canvas, then packed
  const layer = (draw: () => void) => {
    g.globalCompositeOperation = "source-over";
    g.fillStyle = "#000";
    g.fillRect(0, 0, MAP_PX, MAP_PX);
    draw();
    return g.getImageData(0, 0, MAP_PX, MAP_PX).data;
  };
  const water = layer(() => {
    line(RED, 560, "#fff");
    line(DUONG, 260, "#fff");
    g.fillStyle = "#fff";
    g.beginPath();
    WEST_LAKE.forEach((p, i) => (i ? g.lineTo(...P(p[0], p[1])) : g.moveTo(...P(p[0], p[1]))));
    g.closePath();
    g.fill();
    for (const [x, z, a, b, r] of SMALL_LAKES) {
      g.beginPath();
      g.ellipse(...P(x, z), a * k, b * k, r, 0, Math.PI * 2);
      g.fill();
    }
  });
  const sand = layer(() => {
    g.filter = "blur(6px)";
    line(RED, 950, "rgba(255,255,255,0.55)");
    g.filter = "none";
  }); // sandbanks beside the low-water channel (December)
  const urban = layer(() => {
    for (const [x, z, r, d] of URBAN) {
      const [px, pz] = P(x, z);
      const grd = g.createRadialGradient(px, pz, 0, px, pz, r * k);
      grd.addColorStop(0, `rgba(255,255,255,${d})`);
      grd.addColorStop(0.6, `rgba(255,255,255,${d * 0.6})`);
      grd.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grd;
      g.globalCompositeOperation = "lighter";
      g.fillRect(px - r * k, pz - r * k, 2 * r * k, 2 * r * k);
    }
  });
  const roads = layer(() => {
    const r = rng(41);
    // main roads radiating from the centre (stylised), dikes along the river, rail north–south through the centre
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + r() * 0.3, L = 6000 + r() * 6000;
      const pts: [number, number][] = [[-400, -300]];
      for (let s = 1; s <= 6; s++) pts.push([-400 + Math.sin(a + (r() - 0.5) * 0.25) * (L * s) / 6, -300 + Math.cos(a + (r() - 0.5) * 0.25) * (L * s) / 6]);
      line(pts, 25, "rgba(255,255,255,0.55)");
    }
    line([[-500, -1300], [-600, 0], [-650, 2500], [-500, 6000], [-200, 12000]], 18, "rgba(255,255,255,0.7)"); // rail (stylised)
    line([LONG_BIEN[0], LONG_BIEN[1]], 30, "#fff");
    line([LONG_BIEN[1], [HANOI_PTS.giaLam[0] + 4000, HANOI_PTS.giaLam[1] - 5000]], 18, "rgba(255,255,255,0.7)");
  });
  const img = g.createImageData(MAP_PX, MAP_PX);
  for (let i = 0; i < MAP_PX * MAP_PX; i++) {
    img.data[i * 4] = water[i * 4];
    img.data[i * 4 + 1] = urban[i * 4];
    img.data[i * 4 + 2] = roads[i * 4];
    img.data[i * 4 + 3] = 255 - Math.round(sand[i * 4] * 0.85); // alpha: <255 = sandbank (premultiply-safe: stored inverted)
  }
  g.globalCompositeOperation = "source-over";
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.premultiplyAlpha = false;
  t.flipY = false; // canvas row = +z (south), matches uv = xz / size + 0.5
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.anisotropy = 8;
  mapCache = t;
  return t;
};

// urban density at a point (CPU, for scattering lights) — same blobs as the map, minus water
const inPoly = (x: number, z: number, poly: [number, number][]) => {
  let ins = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) ins = !ins;
  }
  return ins;
};
const distPolyline = (x: number, z: number, pl: [number, number][]) => {
  let best = 1e12;
  for (let i = 0; i < pl.length - 1; i++) {
    const [ax, az] = pl[i], [bx, bz] = pl[i + 1];
    const dx = bx - ax, dz = bz - az;
    const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - u * dx, z - az - u * dz));
  }
  return best;
};
export const isWater = (x: number, z: number) =>
  distPolyline(x, z, RED) < 330 || distPolyline(x, z, DUONG) < 160 || inPoly(x, z, WEST_LAKE) ||
  SMALL_LAKES.some(([cx, cz, a, b, r]) => {
    const dx = x - cx, dz = z - cz, c = Math.cos(r), s = Math.sin(r);
    const u = (dx * c + dz * s) / a, v = (-dx * s + dz * c) / b;
    return u * u + v * v < 1.1;
  });
export const urbanAt = (x: number, z: number) => {
  let d = 0;
  for (const [cx, cz, r, k] of URBAN) {
    const q = Math.hypot(x - cx, z - cz) / r;
    if (q < 1) d += k * (q < 0.6 ? 1 - q / 1.5 : 0.6 * (1 - q) / 0.4);
  }
  return Math.min(1, d);
};

// ---------------------------------------------------------------------------------------------------------------
// Ground shader

const groundVert = /* glsl */ `
varying vec3 vW;
void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
const groundFrag = /* glsl */ `
precision highp float;
#define NL 8
varying vec3 vW;
uniform sampler2D uMap, uNoise;
uniform float uHalf;
uniform vec3 uMoonD, uMoonC, uSky, uHaze;
uniform float uFade;
uniform vec3 uLp[NL]; uniform vec3 uLc[NL]; uniform float uLr[NL];
void main(){
  vec2 uv = vW.xz / (2.0 * uHalf) + 0.5;
  vec4 m = texture2D(uMap, uv);
  float water = m.r, urban = m.g, road = m.b, sand = 1.0 - m.a;
  vec4 n1 = texture2D(uNoise, vW.xz / 3100.0);
  vec4 n2 = texture2D(uNoise, vW.xz / 420.0);
  // fields: patchwork of paddies (dry season), dark villages as clumps
  float fields = 0.9 + 0.12 * n2.r;
  vec3 land = vec3(0.018, 0.020, 0.017) * fields * (0.75 + 0.5 * n1.g);
  float village = smoothstep(0.66, 0.74, texture2D(uNoise, vW.xz / 1300.0).b) * (1.0 - urban) * 0.7;
  land = mix(land, vec3(0.010, 0.012, 0.010), village);
  // city blocks: darker roofs with a grid of streets (rotated a little)
  vec2 bq = mat2(0.97, 0.24, -0.24, 0.97) * vW.xz;
  vec2 cell = fract(bq / 85.0);
  float street = 1.0 - smoothstep(0.04, 0.09, min(min(cell.x, 1.0 - cell.x), min(cell.y, 1.0 - cell.y)));
  vec3 city = vec3(0.024, 0.024, 0.025) * (0.75 + 0.5 * n2.g) + street * vec3(0.01);
  vec3 col = mix(land, city, clamp(urban * 1.4, 0.0, 1.0));
  col = mix(col, vec3(0.034, 0.033, 0.03), sand * (1.0 - water) * (0.5 + 0.5 * n1.b));
  col += road * vec3(0.016, 0.016, 0.015);
  // moon on land (diffuse) and sky light
  vec3 lit = col * (uMoonC * max(uMoonD.y, 0.0) * 3.5 + uSky);
  // water: dark, mirror of the sky + a moon glitter path from wind ripples
  vec3 v = normalize(cameraPosition - vW);
  // smooth wind-ripple normals (large scale only: fine normals alias into a checkered sparkle from altitude)
  vec2 rn = texture2D(uNoise, vW.xz / 1400.0).rg - 0.5;
  vec3 nrm = normalize(vec3(rn.x * 0.12, 1.0, rn.y * 0.12));
  vec3 rf = reflect(-v, nrm);
  float glint = pow(max(0.0, dot(rf, uMoonD)), 12.0) * 0.18;   // soft moon sheen
  float fres = 0.02 + 0.98 * pow(1.0 - max(v.y, 0.0), 5.0);
  vec3 wcol = vec3(0.002, 0.003, 0.0045) + uSky * 0.3 * fres + uMoonC * glint * 0.5;
  // lights (fires, flashes) on the ground; water mirrors them as a broad sheen
  vec3 ll = vec3(0.0);
  for (int k = 0; k < NL; k++) {
    vec3 lc = uLc[k];
    if (lc.r + lc.g + lc.b < 1e-4) continue;
    vec3 d = uLp[k] - vW;
    float fall = 1.0 / (1.0 + dot(d, d) / (uLr[k] * uLr[k]));
    ll += lc * fall;
  }
  lit += col * ll * 3.0;
  wcol += ll * 0.6 * (0.3 + fres);
  col = mix(lit, wcol, water);
  // haze with distance
  float dist = length(cameraPosition - vW);
  col = mix(uHaze, col, exp(-dist / uFade));
  vec2 e2 = abs(uv - 0.5) * 2.0;
  col = mix(col, uHaze, smoothstep(0.7, 0.98, max(e2.x, e2.y))); // no hard map edge (error log 22)
  gl_FragColor = vec4(col, 1.0);
}`;

export type Fire = { at: [number, number]; size?: number; t0?: number; seed?: number };

export type HanoiNightProps = {
  t: number;
  moon?: MoonOpts;
  /** 0..1 density of the few lights still on (blackout: default 0.25) and their brightness */
  lights?: number;
  lightK?: number;
  fires?: Fire[];
  /** extra light events (flashes, launches) that light the ground */
  events?: LightEvent[];
  /** haze distance (m) */
  fade?: number;
  /** show the 3D bridge (only useful below ~3 km) */
  bridge?: boolean;
  seed?: number;
};

/** Fire light events (for CloudDeck / ground lighting) from a fire list. */
export const fireEvents = (fires: Fire[], k = 0.35): LightEvent[] =>
  fires.map((f, i) => ({ pos: [f.at[0], 30, f.at[1]], t: f.t0 ?? -20, intensity: k * (f.size ?? 1), color: "#FF8A3C", radius: 700 * Math.sqrt(f.size ?? 1), kind: "steady" as const, dur: 1e9 + i }));

/** Hà Nội from altitude: land / city / water shader plane (32 × 32 km), sparse dim lights, fires. */
export const HanoiNight: React.FC<HanoiNightProps> = ({ t, moon = MOON_1972, lights = 0.25, lightK = 1, fires = [], events = [], fade = 26000, bridge = false, seed = 3 }) => {
  const mesh = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: groundVert,
      fragmentShader: groundFrag,
      uniforms: {
        uMap: { value: mapTex() }, uNoise: { value: noiseTex() }, uHalf: { value: MAP_HALF }, uMoonD: { value: new THREE.Vector3() },
        uMoonC: { value: new THREE.Color() }, uSky: { value: new THREE.Color(0.25, 0.3, 0.42) }, uHaze: { value: new THREE.Color(0.006, 0.008, 0.012) },
        uFade: { value: 26000 },
        uLp: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLc: { value: Array.from({ length: 8 }, () => new THREE.Vector3()) }, uLr: { value: new Array(8).fill(500) },
      },
    });
    const g = new THREE.PlaneGeometry(2 * MAP_HALF, 2 * MAP_HALF, 1, 1);
    g.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(g, m);
    o.renderOrder = -5;
    return fxLayer(o);
  }, []);
  // a dark skirt beyond the map so the horizon is not an edge
  const skirt = useMemo(() => {
    const g = new THREE.RingGeometry(MAP_HALF * 0.98, 120000, 64, 1);
    g.rotateX(-Math.PI / 2);
    const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.006, 0.008, 0.012), fog: false }));
    o.position.y = -2;
    return fxLayer(o);
  }, []);
  const u = (mesh.material as THREE.ShaderMaterial).uniforms;
  u.uMoonD.value.copy(moonDir(moon));
  u.uMoonC.value.copy(moonLight(moon));
  u.uSky.value.setRGB(0.25, 0.3, 0.42).multiplyScalar(0.12);
  u.uFade.value = fade;
  const fireEv = fireEvents(fires);
  const act = activeLights([...fireEv, ...events], t, 8);
  for (let i = 0; i < 8; i++) {
    const a = act[i];
    if (a) {
      (u.uLp.value[i] as THREE.Vector3).set(...a.e.pos);
      const c = new THREE.Color(a.e.color ?? "#FFC890");
      (u.uLc.value[i] as THREE.Vector3).set(c.r * a.k, c.g * a.k, c.b * a.k);
      u.uLr.value[i] = (a.e.radius ?? 1500) * 0.6;
    } else (u.uLc.value[i] as THREE.Vector3).set(0, 0, 0);
  }
  // sparse lights: scattered by urban density, most of the city blacked out
  const baseLights = useMemo(() => {
    const r = rng(seed * 131 + 7);
    const out: { p: V3; w: number; ph: number; warm: number }[] = [];
    for (let i = 0; i < 26000 && out.length < 2400; i++) {
      const x = (r() - 0.5) * 2 * 14000, z = (r() - 0.5) * 2 * 14000;
      const d = urbanAt(x, z);
      if (r() > d * d * 0.9 + 0.015) continue;
      if (isWater(x, z)) continue;
      out.push({ p: [x, 4 + r() * 8, z], w: r(), ph: r() * 100, warm: r() });
    }
    return out;
  }, [seed]);
  const glows: Glow[] = [];
  const warm = new THREE.Color("#FFB866"), cool = new THREE.Color("#E8E0C8");
  for (const l of baseLights) {
    if (l.w > lights) continue;
    // a few go on / off slowly (doors, shutters); never a strobe
    const blink = 0.6 + 0.4 * Math.max(0, Math.sin(t * 0.13 + l.ph));
    glows.push({ p: l.p, size: 4, color: l.warm < 0.75 ? warm : cool, intensity: 2.6 * lightK * blink * (0.4 + l.w), minPx: 1.7, core: 0.9 });
  }
  for (const [i, f] of fires.entries()) {
    const s = f.size ?? 1, sd = f.seed ?? i + 1;
    const age = t - (f.t0 ?? -20);
    if (age < 0) continue;
    const up = Math.min(1, age / 3);
    const fl = 1 + 0.12 * Math.sin(t * 6.1 + sd) + 0.08 * Math.sin(t * 9.7 + sd * 2);
    const r = rng(sd * 77);
    for (let k = 0; k < 7; k++) {
      const ox = (r() - 0.5) * 120 * s, oz = (r() - 0.5) * 120 * s;
      glows.push({ p: [f.at[0] + ox, 10, f.at[1] + oz], size: 30 * s * (0.5 + r()), color: new THREE.Color(k % 3 ? "#FF7A2A" : "#FFC060"), intensity: 3.5 * up * fl, minPx: 2.2, core: 0.5 });
    }
    glows.push({ p: [f.at[0], 40, f.at[1]], size: 260 * s, color: new THREE.Color("#FF6A20"), intensity: 0.18 * up * fl, minPx: 6, core: 0 });
  }
  return (
    <>
      <primitive object={mesh} />
      <primitive object={skirt} />
      <Glows items={glows} max={3000} />
      {bridge ? <LongBienBridge /> : null}
    </>
  );
};

/** Simplified Long Biên bridge: deck + cantilever trusses with curved top chords (19 spans over ~1.7 km of steel; approaches
 *  as a low embankment). Dark steel; only reads below ~3 km altitude. TODO(source): span count/shape from visual-spec §… */
export const LongBienBridge: React.FC = () => {
  const obj = useMemo(() => {
    const [a, b] = LONG_BIEN;
    const g = new THREE.Group();
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    const mat = new THREE.MeshStandardMaterial({ color: "#2A2C2E", roughness: 0.9, metalness: 0.2 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(12, 3, L), mat);
    deck.position.set(0, 12, L / 2);
    g.add(deck);
    const steel0 = L * 0.13, steel1 = L * 0.87, spans = 19, sl = (steel1 - steel0) / spans;
    for (let i = 0; i < spans; i++) {
      const z0 = steel0 + i * sl;
      for (const side of [-5.5, 5.5]) {
        const pts: THREE.Vector3[] = [];
        for (let k = 0; k <= 10; k++) pts.push(new THREE.Vector3(side, 14 + 18 * Math.sin((k / 10) * Math.PI) * (i % 2 ? 0.75 : 1), z0 + (k / 10) * sl));
        const chord = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.8, 4), mat);
        g.add(chord);
      }
      const pier = new THREE.Mesh(new THREE.BoxGeometry(14, 14, 5), mat);
      pier.position.set(0, 5, z0);
      g.add(pier);
    }
    g.position.set(a[0], 0, a[1]);
    g.rotation.y = Math.atan2(dx, dz);
    return g;
  }, []);
  return <primitive object={obj} />;
};

// ---------------------------------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------------------------------
// Ground view: a 1970s Hà Nội block at night for looking up at the sky. Tube houses (nhà ống, 3–5 m frontage, 2–4 floors)
// in rendered brick with peeling stucco, low tiled gable roofs with eaves, flat roofs with parapets, water tanks and
// antennas, balconies with railings, wooden shutters (mostly shut: blackout), poles with sagging wires, broadleaf street
// trees (CC0 GLBs, Quaternius, see assets.csv), a distant skyline ring so no bright gap shows between houses, and a
// foreground on the camera's own roof terrace (parapet, laundry line, potted plants). Everything dark and moonlit.

const prismGeo = () => {
  // gable roof: unit footprint (x ∈ [-0.5,0.5], z ∈ [-0.5,0.5]), ridge along z, height 1
  const g = new THREE.BufferGeometry();
  const v = [
    -0.5, 0, -0.5, 0.5, 0, -0.5, 0, 1, -0.5, // front gable
    0.5, 0, 0.5, -0.5, 0, 0.5, 0, 1, 0.5, // back gable
    -0.5, 0, -0.5, 0, 1, -0.5, 0, 1, 0.5, -0.5, 0, -0.5, 0, 1, 0.5, -0.5, 0, 0.5, // left slope
    0.5, 0, -0.5, 0.5, 0, 0.5, 0, 1, 0.5, 0.5, 0, -0.5, 0, 1, 0.5, 0, 1, -0.5, // right slope
  ];
  g.setAttribute("position", new THREE.Float32BufferAttribute(v, 3));
  g.computeVertexNormals();
  return g;
};

// code-drawn textures (nothing to license): stucco wall with stains, clay tile rows
let wallTexC: THREE.CanvasTexture | null = null;
let wallTexClean: THREE.CanvasTexture | null = null;
/** `streaks` false (3/12, Part 3 R18 city): same stucco without the dark vertical damp/rain streaks (QA1 "streak walls") */
const wallTex = (streaks = true) => {
  if (streaks && wallTexC) return wallTexC;
  if (!streaks && wallTexClean) return wallTexClean;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(77);
  g.fillStyle = "#9A9282";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) {
    g.fillStyle = r() < 0.5 ? "rgba(60,52,40,0.10)" : "rgba(200,190,170,0.08)";
    g.beginPath();
    g.ellipse(r() * 256, r() * 256, 6 + r() * 30, 4 + r() * 20, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // damp streaks from the top, a band of exposed brick at the base
  for (let i = 0; i < (streaks ? 14 : 0); i++) {
    const x = r() * 256, w = 4 + r() * 14;
    const grd = g.createLinearGradient(0, 0, 0, 120 + r() * 120);
    grd.addColorStop(0, "rgba(40,36,30,0.35)");
    grd.addColorStop(1, "rgba(40,36,30,0)");
    g.fillStyle = grd;
    g.fillRect(x, 0, w, 256);
  }
  // rain stains running down from window sills and the roof edge
  for (let i = 0; i < (streaks ? 26 : 0); i++) {
    const x = r() * 256, y = r() * 200, w = 2 + r() * 8, h = 30 + r() * 90;
    const grd = g.createLinearGradient(0, y, 0, y + h);
    grd.addColorStop(0, "rgba(30,28,22,0.4)");
    grd.addColorStop(1, "rgba(30,28,22,0)");
    g.fillStyle = grd;
    g.fillRect(x, y, w, h);
  }
  g.fillStyle = "rgba(120,60,40,0.25)";
  for (let y = 226; y < 256; y += 6) for (let x = (y / 6) % 2 ? 0 : 8; x < 256; x += 16) g.fillRect(x + r() * 2, y, 14, 4);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  if (streaks) wallTexC = t;
  else wallTexClean = t;
  return t;
};
let tileTexC: THREE.CanvasTexture | null = null;
const tileTex = () => {
  if (tileTexC) return tileTexC;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(91);
  g.fillStyle = "#3A1E14";
  g.fillRect(0, 0, 256, 256);
  // rows of overlapping clay tiles: each row slightly wavy and offset, tiles vary in tone; a few broken or missing
  for (let row = 0; row < 32; row++) {
    const y0 = row * 8 + (r() - 0.5) * 1.5;
    let x = -r() * 10;
    while (x < 256) {
      const w = 8 + r() * 3;
      const miss = r() < 0.025, broken = r() < 0.05;
      if (!miss) {
        const k = 0.75 + r() * 0.5;
        g.fillStyle = `rgb(${Math.round(110 * k)},${Math.round(58 * k)},${Math.round(38 * k)})`;
        g.fillRect(x, y0 + (r() - 0.5), w - 0.8, broken ? 4 + r() * 2 : 7);
        g.fillStyle = "rgba(255,230,200,0.08)"; // lit lip of the tile
        g.fillRect(x, y0, w - 0.8, 1);
        g.fillStyle = "rgba(10,5,3,0.55)"; // shadow under the next row
        g.fillRect(x, y0 + 6.2, w - 0.8, 1.8);
      } else {
        g.fillStyle = "#120A07"; // hole: batten / dark underlay showing
        g.fillRect(x, y0, w - 0.8, 8);
      }
      x += w;
    }
  }
  for (let i = 0; i < 70; i++) {
    g.fillStyle = r() < 0.6 ? "rgba(28,36,22,0.35)" : "rgba(15,12,10,0.3)"; // moss, soot
    g.beginPath();
    g.ellipse(r() * 256, r() * 256, 4 + r() * 14, 2 + r() * 6, 0, 0, Math.PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  tileTexC = t;
  return t;
};

/** Eye height on the rooftop terrace at the centre of a GroundView set (terrace at ROOFTOP_EYE - 1.6 m). */
export const ROOFTOP_EYE = 11;

export type GroundViewProps = {
  /** centre of the set (camera nearby), local metres */
  at?: [number, number];
  radius?: number;
  seed?: number;
  /** few dim windows (blackout) 0..1 */
  windows?: number;
  /** light events lighting the rooftops (flashes, fires) — pass the same list as the cloud deck */
  events?: LightEvent[];
  t?: number;
  /** street trees from the CC0 GLBs (default true) */
  glbTrees?: boolean;
  /** strength of the dim night fill lights (skylight + distant fire glow) */
  fill?: number;
  /** (3/12, Part 3 R18 city; defaults keep the old set) rooftop water tanks on the flat roofs (they float over the lower rear
   *  block in views from above the roofline: QA1 roofsFar) */
  tanks?: boolean;
  /** the camera's own roof terrace (parapet, tank, potted plants, laundry line) */
  terrace?: boolean;
  /** dark damp/rain streaks in the wall texture */
  streaks?: boolean;
  /** the kerosene lamp behind the ajar shutter of the tall house (a lit window: unsourced at night under raids, L7) */
  lamp?: boolean;
  /** (3/12, coordinator, Part 3 QA r2 #4 roofsFar2) earthenware water jars on the flat roofs. They now stand on the FRONT
   *  block's roof only (they used to be scattered over the whole house depth at the front block's height, so over the
   *  light-well / lower rear block they floated in mid-air and read as metal balls); off with `jars={false}` */
  jars?: boolean;
};

type House = { x: number; z: number; w: number; d: number; h: number; kind: "gable" | "flat"; face: number; tone: number };

const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), E = new THREE.Euler();
const put = (im: THREE.InstancedMesh, i: number, p: [number, number, number], s: [number, number, number], ry = 0, col?: THREE.Color) => {
  im.setMatrixAt(i, M4.compose(P.set(...p), Q.setFromEuler(E.set(0, ry, 0)), S.set(...s)));
  if (col) im.setColorAt(i, col);
};

/** Instanced CC0 tree GLB keeping ALL its materials (trunk + leaves: a multi-material mesh; taking only the first material
 *  drops the canopy and leaves bare branches). Leaves darkened for night. */
const TreeGlbs: React.FC<{ file: string; points: { x: number; y: number; z: number; s: number }[]; seed?: number }> = ({ file, points, seed = 1 }) => {
  const gltf = useGltf(file);
  const meshes = useMemo(() => {
    const r = rng(seed * 31 + 7);
    const o = new THREE.Object3D();
    const mats = points.map((p) => {
      o.position.set(p.x, p.y, p.z);
      o.rotation.set(0, r() * Math.PI * 2, 0);
      o.scale.setScalar(p.s);
      o.updateMatrix();
      return o.matrix.clone();
    });
    const out: THREE.InstancedMesh[] = [];
    gltf.scene.updateMatrixWorld(true);
    gltf.scene.traverse((m) => {
      const mesh = m as THREE.Mesh;
      if (!mesh.isMesh) return;
      const geo = mesh.geometry.clone();
      geo.applyMatrix4(mesh.matrixWorld);
      const src = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const mat = src.map((x) => {
        const c = (x as THREE.MeshStandardMaterial).clone();
        if (c.color) c.color.multiply(new THREE.Color(c.transparent || c.name.toLowerCase().includes("leaves") ? "#2E3A2A" : "#4A4A44"));
        c.roughness = 1;
        c.metalness = 0;
        if (c.transparent || c.name.toLowerCase().includes("leaves")) {
          // leaf cards: alpha-tested, two-sided, depth-written (BLEND leaves vanish or sort wrongly in instancing)
          c.transparent = false;
          c.alphaTest = 0.45;
          c.side = THREE.DoubleSide;
          c.depthWrite = true;
        }
        return c;
      });
      const im = new THREE.InstancedMesh(geo, mat.length === 1 ? mat[0] : mat, points.length);
      mats.forEach((mm, i) => im.setMatrixAt(i, mm));
      im.instanceMatrix.needsUpdate = true;
      out.push(im);
    });
    return out;
  }, [gltf, points, seed]);
  return (
    <>
      {meshes.map((m, i) => (
        <primitive key={i} object={m} />
      ))}
    </>
  );
};

/** Hà Nội streets at night for looking up (see the section comment). */
export const GroundView: React.FC<GroundViewProps> = ({ at = [150, -700], radius = 260, seed = 5, windows = 0.08, events = [], t = 0, glbTrees = true, fill = 1, tanks: tanksOn = true, terrace: terraceOn = true, streaks = true, lamp = true, jars: jarsOn = true }) => {
  const set = useMemo(() => {
    const r = rng(seed * 313 + 1);
    const grp = new THREE.Group();
    const wallM = new THREE.MeshStandardMaterial({ map: wallTex(streaks), color: "#8A8274", roughness: 0.95 });
    const roofM = new THREE.MeshStandardMaterial({ map: tileTex(), color: "#B08878", roughness: 0.85 });
    const darkM = new THREE.MeshStandardMaterial({ color: "#2B2924", roughness: 0.95 });
    const woodM = new THREE.MeshStandardMaterial({ color: "#3C4A3E", roughness: 0.9 }); // green-painted shutters
    const ironM = new THREE.MeshStandardMaterial({ color: "#1C1B19", roughness: 0.7, metalness: 0.3 });
    const timberM = new THREE.MeshStandardMaterial({ color: "#4A3524", roughness: 0.9 });
    const frameM = new THREE.MeshStandardMaterial({ color: "#2A2620", roughness: 0.9 });
    const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const prism = prismGeo();

    // --- houses along streets (streets run along z every 58 m; houses face the street, depth along x)
    const houses: House[] = [];
    for (let sx = -radius; sx < radius; sx += 58) {
      for (const side of [-1, 1]) {
        let z = -radius;
        while (z < radius) {
          const w = 3.4 + r() * 2.2, d = 12 + r() * 9;
          const x = sx + side * (6 + d / 2);
          const floors = 2 + Math.floor(r() * 2.6);
          const h = floors * 3.3 + r() * 0.5;
          if (Math.hypot(x, z) < radius && Math.hypot(x, z) > 13) houses.push({ x, z, w, d, h, kind: r() < 0.55 ? "gable" : "flat", face: -side, tone: 0.75 + r() * 0.35 });
          z += w + (r() < 0.1 ? 2.5 + r() * 4 : 0.03);
        }
      }
    }
    // a few houses right next to the terrace, close enough to read in the frame (eaves, balcony, shutters)
    const near: House[] = [
      { x: -1, z: -10, w: 5, d: 15, h: 7.4, kind: "gable", face: -1, tone: 0.9 },
      { x: 15, z: -12, w: 5, d: 9, h: 13.2, kind: "flat", face: -1, tone: 1.05 },
      { x: 15.5, z: -6.8, w: 4.2, d: 10, h: 10.0, kind: "gable", face: -1, tone: 0.95 },
      { x: 12.5, z: 3, w: 4.5, d: 8, h: 7.6, kind: "flat", face: -1, tone: 1 },
      { x: -12.5, z: 0.5, w: 4.2, d: 8, h: 7.2, kind: "gable", face: 1, tone: 0.85 },
      { x: 2, z: 10, w: 5.5, d: 15, h: 8.2, kind: "gable", face: 1, tone: 0.8 },
    ];
    near.forEach((n) => houses.push(n));
    const nB = houses.length;
    const body = new THREE.InstancedMesh(box, wallM, nB);
    const roofs = new THREE.InstancedMesh(prism, roofM, nB);
    const eaves = new THREE.InstancedMesh(box, darkM, nB * 2);
    const parapets = new THREE.InstancedMesh(box, wallM, nB * 4);
    const hide = (im: THREE.InstancedMesh, i: number) => put(im, i, [0, -80, 0], [0.01, 0.01, 0.01]);
    // facade details: shutters per floor, balconies with railings
    const shutters = new THREE.InstancedMesh(box, woodM, nB * 8);
    const balc = new THREE.InstancedMesh(box, darkM, nB * 3);
    const rails = new THREE.InstancedMesh(box, timberM, nB * 3 * 6);
    const frames = new THREE.InstancedMesh(box, frameM, nB * 8);
    let iF = 0;
    const tanks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.55, 0.55, 1.1, 12).translate(0, 0.55, 0), darkM, nB);
    const antennaPos: number[] = [];
    let iS = 0, iB = 0, iR = 0, iE = 0, iP = 0, iT = 0;
    const tone = new THREE.Color();
    const rearBody = new THREE.InstancedMesh(box, wallM, nB);
    const rearRoof = new THREE.InstancedMesh(prism, roofM, nB);
    const stairs = new THREE.InstancedMesh(box, wallM, nB);
    let iRB = 0, iRR = 0, iSt = 0;
    const frontBlock = new Map<House, { cx: number; d: number }>();
    houses.forEach((hh, i) => {
      tone.setRGB(hh.tone, hh.tone * 0.97, hh.tone * 0.92);
      // tube-house massing: a full-height FRONT block on the street, an open light-well, and a lower REAR block
      // (kitchen / back rooms) — so roofs step down away from the street and silhouettes are irregular
      const df = hh.d * (0.42 + r() * 0.22), well = 1.4 + r() * 1.8, dr = Math.max(3, hh.d - df - well);
      const fcx = hh.x + hh.face * (hh.d / 2 - df / 2); // front block centre
      const rcx = hh.x - hh.face * (hh.d / 2 - dr / 2); // rear block centre
      const hr = Math.max(3.3, hh.h - 3.3 * (1 + Math.floor(r() * 2)));
      frontBlock.set(hh, { cx: fcx, d: df });
      put(body, i, [fcx, 0, hh.z], [df, hh.h, hh.w], 0, tone);
      put(rearBody, iRB++, [rcx, 0, hh.z + (r() - 0.5) * 0.3], [dr, hr, hh.w - 0.1], 0, tone);
      // rear block: lean-to tiled roof or flat
      if (r() < 0.6) put(rearRoof, iRR++, [rcx, hr, hh.z], [dr + 0.5, 0.9 + r() * 0.5, hh.w + 0.3]);
      const fx = hh.x + hh.face * (hh.d / 2); // facade plane (x)
      if (hh.kind === "gable") {
        // tiled roof on the front block, ridge parallel to the street, eaves overhanging the facade
        put(roofs, i, [fcx + hh.face * 0.3, hh.h, hh.z], [df + 1.0, 1.4 + r() * 0.8, hh.w + 0.4]);
        put(eaves, iE++, [fx + hh.face * 0.45, hh.h - 0.25, hh.z], [0.9, 0.18, hh.w + 0.7]);
        put(eaves, iE++, [fx + hh.face * 0.7, 3.1, hh.z], [1.4, 0.12, hh.w - 0.2]); // ground-floor shop awning
        for (let k = 0; k < 4; k++) hide(parapets, iP++);
      } else {
        hide(roofs, i);
        put(eaves, iE++, [fx + hh.face * 0.7, 3.1, hh.z], [1.4, 0.12, hh.w - 0.2]);
        hide(eaves, iE++);
        // parapet round the front block's flat roof, a stair head (tum) at its back
        const x0 = fcx - df / 2, x1 = fcx + df / 2;
        put(parapets, iP++, [fcx, hh.h, hh.z - hh.w / 2 + 0.1], [df, 0.9, 0.2], 0, tone);
        put(parapets, iP++, [fcx, hh.h, hh.z + hh.w / 2 - 0.1], [df, 0.9, 0.2], 0, tone);
        put(parapets, iP++, [x0 + 0.1, hh.h, hh.z], [0.2, 0.9, hh.w], 0, tone);
        put(parapets, iP++, [x1 - 0.1, hh.h, hh.z], [0.2, 0.9, hh.w], 0, tone);
        put(stairs, iSt++, [fcx - hh.face * (df / 2 - 1.3), hh.h, hh.z + (r() - 0.5) * (hh.w - 2.6)], [2.4, 2.5, 2.2], 0, tone);
        if (r() < 0.5 && tanksOn) put(tanks, iT++, [hh.x - hh.face * (hh.d / 2 - 2), hh.h, hh.z + (r() - 0.5) * (hh.w - 1.4)], [1, 1, 1]);
        if (r() < 0.35) {
          // TV / radio antenna: mast with two crossbars (line segments)
          const ax = hh.x + (r() - 0.5) * hh.d * 0.6, az = hh.z + (r() - 0.5) * (hh.w - 1), ah = 3 + r() * 2.5;
          antennaPos.push(ax, hh.h, az, ax, hh.h + ah, az);
          for (const yy of [ah * 0.75, ah * 0.95]) antennaPos.push(ax, hh.h + yy, az - 0.9, ax, hh.h + yy, az + 0.9);
        }
      }
      const floors = Math.round(hh.h / 3.3);
      for (let f = 0; f < floors && iS < nB * 8; f++) {
        const y = 0.9 + f * 3.3;
        // shutters: two leaves, slightly proud of the facade; ground floor: wide folding doors
        const sw = f === 0 ? hh.w * 0.8 : 1.5;
        put(shutters, iS++, [fx + hh.face * 0.06, y - (f === 0 ? 0.9 : 0), hh.z - (f === 0 ? 0 : 0.4)], [0.08, f === 0 ? 2.6 : 1.7, sw]);
        // window / door frame: a dark trim a little larger than the opening, plus a sill
        if (iF < nB * 8) put(frames, iF++, [fx + hh.face * 0.03, y - (f === 0 ? 1.0 : 0.12), hh.z - (f === 0 ? 0 : 0.4) + (f === 0 ? 0 : 0.45)], [0.06, f === 0 ? 2.8 : 1.95, f === 0 ? sw + 0.25 : 2.3]);
        if (f > 0 && iS < nB * 8) put(shutters, iS++, [fx + hh.face * 0.06, y, hh.z + 0.9 + (r() - 0.5) * 0.2], [0.08, 1.7, 0.9]);
        if (f > 0 && r() < 0.6 && iB < nB * 3) {
          // balcony slab and railing posts
          put(balc, iB++, [fx + hh.face * 0.55, y - 0.95, hh.z], [1.1, 0.14, hh.w - 0.3]);
          for (let k = 0; k < 6 && iR < nB * 18; k++) put(rails, iR++, [fx + hh.face * 1.05, y - 0.85, hh.z - (hh.w - 0.6) / 2 + (k / 5) * (hh.w - 0.6)], [0.05, 0.95, 0.05]);
          if (iR < nB * 18) put(rails, iR++, [fx + hh.face * 1.05, y + 0.08, hh.z], [0.06, 0.06, hh.w - 0.4]);
        }
      }
    });
    for (const im of [shutters, balc, rails, tanks]) im.count = im === shutters ? iS : im === balc ? iB : im === rails ? iR : iT;
    frames.count = iF;
    rearBody.count = iRB;
    rearRoof.count = iRR;
    stairs.count = iSt;
    grp.add(body, roofs, eaves, parapets, shutters, balc, rails, tanks, frames, rearBody, rearRoof, stairs);
    for (const im of [rearBody, rearRoof, stairs]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    frames.instanceMatrix.needsUpdate = true;
    // rooftop water jars (chum): glazed earthenware, on flat roofs and the camera's terrace
    const jarGeo = new THREE.LatheGeometry(
      [[0.0, 0], [0.22, 0.02], [0.34, 0.25], [0.38, 0.45], [0.32, 0.68], [0.2, 0.78], [0.21, 0.83], [0.0, 0.83]].map(([x, y]) => new THREE.Vector2(x, y)),
      14,
    );
    // matte enough not to catch the moon as a bright ball from far away (QA: "floating metal spheres")
    const jarM = new THREE.MeshStandardMaterial({ color: "#4A3A2A", roughness: 0.72, metalness: 0 });
    const jarPts: [number, number, number, number][] = terraceOn ? [[-4.5, ROOFTOP_EYE - 1.6, -3.4, 1], [-3.6, ROOFTOP_EYE - 1.6, -3.6, 0.85], [6.6, ROOFTOP_EYE - 1.6, 3.4, 1.1]] : [];
    houses.forEach((hh) => {
      // same RNG draws as before (the rest of the set is unchanged); x mapped onto the front block's flat roof, inside
      // the parapet and clear of the stair head
      const fb = frontBlock.get(hh) ?? { cx: hh.x, d: hh.d };
      if (hh.kind === "flat" && r() < 0.6)
        for (let k = 0; k < 1 + Math.floor(r() * 3); k++) {
          const p: [number, number, number, number] = [fb.cx + hh.face * 0.9 + (r() - 0.5) * Math.max(0.4, fb.d - 5.8), hh.h, hh.z + (r() - 0.5) * (hh.w - 1.2), 0.8 + r() * 0.4];
          if (jarsOn) jarPts.push(p);
        }
    });
    const jars = new THREE.InstancedMesh(jarGeo, jarM, jarPts.length);
    jarPts.forEach(([x, y, z, k], i) => put(jars, i, [x, y, z], [k, k, k], r() * 6));
    jars.instanceMatrix.needsUpdate = true;
    grp.add(jars);
    if (antennaPos.length) {
      const ag = new THREE.BufferGeometry();
      ag.setAttribute("position", new THREE.Float32BufferAttribute(antennaPos, 3));
      grp.add(new THREE.LineSegments(ag, new THREE.LineBasicMaterial({ color: "#0A0A09" })));
    }

    const roofTop = ROOFTOP_EYE - 1.6;
    if (terraceOn) {
    // --- the camera's own roof terrace: flat roof, parapet with potted plants, water tank, laundry line
    const terrace = new THREE.Mesh(box, wallM);
    terrace.scale.set(16, roofTop, 9);
    const floorM = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 9).translate(0, roofTop + 0.04, 0), new THREE.MeshStandardMaterial({ color: "#3A3530", roughness: 1 }));
    grp.add(terrace, floorM);
    for (const [px, pz, sx, sz] of [[0, 4.4, 16, 0.22], [0, -4.4, 16, 0.22], [7.9, 0, 0.22, 9], [-7.9, 0, 0.22, 9]] as const) {
      const m = new THREE.Mesh(box, wallM);
      m.scale.set(sx, 1.0, sz);
      m.position.set(px, roofTop, pz);
      const cap = new THREE.Mesh(box, darkM);
      cap.scale.set(sx + 0.08, 0.07, sz + 0.08);
      cap.position.set(px, roofTop + 1.0, pz);
      grp.add(m, cap);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.3, 16).translate(0, 0.65, 0), darkM);
    tank.position.set(-6, roofTop, -3);
    grp.add(tank);
    // potted plants on the parapet and the terrace floor (pot + irregular leaf clump)
    const potM = new THREE.MeshStandardMaterial({ color: "#5A3A2A", roughness: 0.9 });
    const leafM = new THREE.MeshStandardMaterial({ color: "#26331F", roughness: 1 });
    const leafGeo = new THREE.IcosahedronGeometry(1, 1);
    const pos = leafGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, pos.getX(i) * (0.8 + r() * 0.5), pos.getY(i) * (0.7 + r() * 0.6), pos.getZ(i) * (0.8 + r() * 0.5));
    leafGeo.computeVertexNormals();
    const pots: [number, number, number, number][] = [[-3, roofTop + 1.07, -4.4, 0.35], [-1.6, roofTop + 1.07, -4.4, 0.3], [5.5, roofTop + 1.07, -4.4, 0.4], [7.9, roofTop + 1.07, -1.5, 0.3], [3.5, roofTop, -3.6, 0.55], [-7.2, roofTop, 2.8, 0.6]];
    for (const [x, y, z, s] of pots) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(s * 0.55, s * 0.4, s * 0.8, 10).translate(0, s * 0.4, 0), potM);
      pot.position.set(x, y, z);
      const lf = new THREE.Mesh(leafGeo, leafM);
      lf.scale.set(s * 1.1, s * 1.3, s * 1.1);
      lf.position.set(x, y + s * 1.4, z);
      lf.rotation.y = r() * 6;
      grp.add(pot, lf);
    }
    // laundry line across the terrace with a few hanging clothes (dark, moonlit)
    const lineA = new THREE.Vector3(-7.8, roofTop + 2.1, -2.2), lineB = new THREE.Vector3(7.8, roofTop + 2.3, -3.0);
    const linePts: number[] = [];
    for (let k = 0; k < 20; k++) {
      const a = k / 20, b = (k + 1) / 20;
      const pa = lineA.clone().lerp(lineB, a), pb = lineA.clone().lerp(lineB, b);
      pa.y -= 0.35 * 4 * a * (1 - a);
      pb.y -= 0.35 * 4 * b * (1 - b);
      linePts.push(pa.x, pa.y, pa.z, pb.x, pb.y, pb.z);
    }
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(linePts, 3));
    grp.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: "#0B0A09" })));
    const clothCols = ["#3B4450", "#4A4038", "#2F3A33", "#55504A", "#36324A"];
    for (let k = 0; k < 7; k++) {
      const a = 0.12 + k * 0.11 + r() * 0.03;
      const p = lineA.clone().lerp(lineB, a);
      p.y -= 0.35 * 4 * a * (1 - a);
      const cw = 0.4 + r() * 0.5, ch = 0.5 + r() * 0.5;
      const cg = new THREE.PlaneGeometry(cw, ch, 3, 3).translate(0, -ch / 2, 0);
      const cp = cg.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 6 + k) * 0.05 + cp.getY(i) * 0.08);
      cg.computeVertexNormals();
      const cl = new THREE.Mesh(cg, new THREE.MeshStandardMaterial({ color: clothCols[k % clothCols.length], roughness: 1, side: THREE.DoubleSide }));
      cl.position.copy(p);
      cl.rotation.y = Math.atan2(lineB.z - lineA.z, lineB.x - lineA.x) * -1;
      grp.add(cl);
    }

    }
    // --- poles and sagging wires along each street
    const wirePos: number[] = [];
    const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 1, 6).translate(0, 0.5, 0);
    const polesN: [number, number, number][] = [];
    for (let sx = -radius; sx < radius; sx += 58) {
      const px = sx + 5.5;
      for (let z = -radius; z < radius; z += 30 + r() * 6) polesN.push([px, z, 8 + r() * 1.5]);
    }
    const poles = new THREE.InstancedMesh(poleGeo, ironM, polesN.length);
    polesN.forEach(([x, z, h], i) => put(poles, i, [x, 0, z], [1, h, 1]));
    grp.add(poles);
    for (let i = 0; i < polesN.length - 1; i++) {
      const [x0, z0, h0] = polesN[i], [x1, z1, h1] = polesN[i + 1];
      if (Math.abs(x0 - x1) > 1) continue;
      for (let w = 0; w < 5; w++) {
        const off = (w - 2) * 0.3, dy = w * 0.25, sag = 0.5 + w * 0.18 + r() * 0.2;
        for (let k = 0; k < 12; k++) {
          const a = k / 12, b = (k + 1) / 12;
          wirePos.push(x0 + off, h0 - dy + (h1 - h0) * a - sag * 4 * a * (1 - a), z0 + (z1 - z0) * a, x0 + off, h0 - dy + (h1 - h0) * b - sag * 4 * b * (1 - b), z0 + (z1 - z0) * b);
        }
      }
      if (r() < 0.5) {
        const tx = x0 - 8 - r() * 4, ty = 5 + r() * 3;
        for (let k = 0; k < 10; k++) {
          const a = k / 10, b = (k + 1) / 10;
          wirePos.push(x0 + (tx - x0) * a, h0 + (ty - h0) * a - 0.5 * 4 * a * (1 - a), z0, x0 + (tx - x0) * b, h0 + (ty - h0) * b - 0.5 * 4 * b * (1 - b), z0);
        }
      }
    }
    // wires from the nearest pole across to the camera's terrace and the near houses (read against the sky)
    const nearWires: [V3, V3][] = [[[5.5, 8.8, -18], [7.8, roofTop + 2.6, -4.4]], [[5.5, 8.4, -18], [-6, roofTop + 3.4, -9.6]], [[-10, 9, 12], [6, 11.5, -12]]];
    for (const [a, b] of nearWires)
      for (let k = 0; k < 14; k++) {
        const u = k / 14, v = (k + 1) / 14;
        const y = (s: number) => a[1] + (b[1] - a[1]) * s - 0.6 * 4 * s * (1 - s);
        wirePos.push(a[0] + (b[0] - a[0]) * u, y(u), a[2] + (b[2] - a[2]) * u, a[0] + (b[0] - a[0]) * v, y(v), a[2] + (b[2] - a[2]) * v);
      }
    const wg = new THREE.BufferGeometry();
    wg.setAttribute("position", new THREE.Float32BufferAttribute(wirePos, 3));
    grp.add(new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: "#0A0908" })));

    // --- distant skyline ring (low blocks to ~1 km): no bright gap between houses at the horizon
    const nFar = 900;
    const far = new THREE.InstancedMesh(box, darkM, nFar);
    const farRoof = new THREE.InstancedMesh(prism, darkM, nFar);
    for (let i = 0; i < nFar; i++) {
      const a = r() * Math.PI * 2, d = radius * 0.95 + r() * 800;
      const x = Math.cos(a) * d, z = Math.sin(a) * d, w = 8 + r() * 18, h = 5 + r() * 9;
      put(far, i, [x, 0, z], [w, h, 6 + r() * 12], a);
      put(farRoof, i, [x, h, z], [w * 0.9, 1.5 + r() * 2, 6 + r() * 10], a);
    }
    grp.add(far, farRoof);

    // --- street-tree points (GLB) or fallback irregular canopies
    const trees: { x: number; y: number; z: number; s: number }[] = [];
    const nT = Math.round((radius * 2) / 58) * 12;
    for (let i = 0; i < nT; i++) {
      const sx = -radius + 58 * Math.floor(r() * ((radius * 2) / 58)) + (r() < 0.5 ? -4 : 4);
      const z = (r() - 0.5) * 2 * radius;
      if (Math.hypot(sx, z) < 12) continue;
      trees.push({ x: sx, y: 0, z, s: 1.1 + r() * 0.7 });
    }
    // big street trees (sấu, xà cừ) placed where the rooftop camera looks (north / north-east): ~14–16 m tall, so the
    // canopies rise above the roofline against the sky; one beside the terrace as a foreground edge
    trees.push({ x: -10, y: 0, z: -7, s: 1.9 }, { x: 6, y: 0, z: -24, s: 2.1 }, { x: -5, y: 0, z: -33, s: 2.3 }, { x: 21, y: 0, z: -30, s: 2.0 }, { x: 30, y: 0, z: -14, s: 1.8 });

    // dim windows: thin slits of light at a few shutters (blackout)
    const win: Glow[] = [];
    houses.forEach((hh) => {
      if (r() > windows) return;
      win.push({ p: [hh.x + hh.face * (hh.d / 2 + 0.1), 2 + r() * Math.max(0.5, hh.h - 3), hh.z + (r() - 0.5) * hh.w * 0.6], size: 0.25, color: new THREE.Color("#FFB060"), intensity: 0.6 + r() * 0.6, minPx: 1, core: 0.6 });
    });
    // the tall house across the lane (facade x = 10.5, facing the terrace): top-floor wooden balcony with a bicycle,
    // and one shutter left ajar with a kerosene lamp behind it (tiny, warm: the city is blacked out)
    const tall = near[1];
    const tfx = tall.x - tall.d / 2, ty = 0.9 + 3 * 3.3 - 0.95;
    const balcTop = new THREE.Group();
    const slab = new THREE.Mesh(box, darkM);
    slab.scale.set(1.3, 0.15, tall.w - 0.3);
    slab.position.set(tfx - 0.65, ty, tall.z);
    balcTop.add(slab);
    for (let k = 0; k <= 10; k++) {
      const post = new THREE.Mesh(box, timberM);
      post.scale.set(0.06, 0.95, 0.06);
      post.position.set(tfx - 1.27, ty + 0.15, tall.z - (tall.w - 0.5) / 2 + (k / 10) * (tall.w - 0.5));
      balcTop.add(post);
    }
    for (const yy of [ty + 1.1, ty + 0.55]) {
      const rail = new THREE.Mesh(box, timberM);
      rail.scale.set(0.09, 0.07, tall.w - 0.3);
      rail.position.set(tfx - 1.27, yy, tall.z);
      balcTop.add(rail);
    }
    grp.add(balcTop);
    if (lamp) {
      win.push({ p: [tfx - 0.08, ty + 1.75, tall.z + 0.55], size: 0.09, color: new THREE.Color("#FFA040"), intensity: 2.2, minPx: 1.2, core: 0.8 });
      win.push({ p: [tfx - 0.3, ty + 1.6, tall.z + 0.55], size: 0.6, color: new THREE.Color("#FF8A30"), intensity: 0.05, minPx: 3, core: 0 });
    }
    for (const im of [body, roofs, eaves, parapets, shutters, balc, rails, tanks, poles, far, farRoof]) {
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    grp.position.set(at[0], 0, at[1]);
    const bike = { pos: [tfx - 0.65, ty + 0.08, tall.z] as V3 };
    return { grp, win, trees, bike };
  }, [at, radius, seed, windows, tanksOn, terraceOn, streaks, lamp, jarsOn]);
  // flashes and fires light the set: point lights from the strongest events (two at most)
  const act = activeLights(events, t, 2);
  return (
    <>
      <primitive object={set.grp} />
      <group position={[at[0], 0, at[1]]}>
        <Glows items={set.win} max={512} />
        <group position={set.bike.pos} rotation-y={0} scale={0.95}>
          <HaulBike dist={0} />
        </group>
        {glbTrees ? (
          <>
            <TreeGlbs file="battle3d/models/tree_broadleaf_a.glb" points={set.trees.filter((_, i) => i % 2 === 0)} seed={seed} />
            <TreeGlbs file="battle3d/models/tree_broadleaf_b.glb" points={set.trees.filter((_, i) => i % 2 === 1)} seed={seed + 1} />
          </>
        ) : null}
      </group>
      {act.map((a, i) => (
        <pointLight key={i} position={a.e.pos} color={a.e.color ?? "#FFC890"} intensity={a.k * 1.2e7} distance={0} decay={2} />
      ))}
      {/* night fill so walls, eaves and shutters read: cool skylight from above, warm glow of distant fires low from the
          south-west (both dim; flashes add on top). Directional: position = direction from the world origin target */}
      <directionalLight position={[60, 120, 90]} color="#7D8CA8" intensity={0.8 * fill} />
      <directionalLight position={[-200, 50, 160]} color="#E08A4A" intensity={0.4 * fill} />
      {/* street / yard ground: ABOVE the HanoiNight map plane (y = 0), which otherwise showed through between the
          houses as a bright gap (QA 1 and 3) */}
      <mesh rotation-x={-Math.PI / 2} position={[at[0], 0.06, at[1]]}>
        <circleGeometry args={[radius * 6, 64]} />
        <meshStandardMaterial color="#1A1916" roughness={1} />
      </mesh>
    </>
  );
};

// (b02 Part 4) shared for the Ngọc Hà village set in part4/shotsLake.tsx; no behaviour change here
export { wallTex, tileTex, prismGeo };
