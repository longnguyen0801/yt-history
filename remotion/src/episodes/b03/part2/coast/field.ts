// b03 Part 2 · CoastLine shots: data prepared once per DEM crop (Copernicus GLO-30 DSM, public/battle3d/dem/b03p2/).
// - water mask: DEM value ≤ 0 (sea, estuaries, lagoons); the largest connected water body = the open sea
// - signed distance to the shoreline (m, + water / − land), exact EDT (Felzenszwalb) on the 30 m grid; bilinear in the shaders
//   gives a smooth shoreline instead of 30 m stair steps (Part 3 INBOX lesson d)
// - openness: share of open-sea cells within ~1.2 km (open coast ≈ 0.5, lagoon / river mouth lower) → foam and waves only on
//   the open coast, calm water in the estuaries
// - rendered height H: land = DSM + 1.2 m (the 0–1 m coastal plain stays clear of the water plane: z-fight lesson, Part 3 a);
//   water cells sink with distance from shore (−50 m offshore; the sea plane sits at y = 0, ≥ 40 m over the sea floor);
//   land cells within ~1.8 km of a crop edge flatten to plain level (the far edge never shows as a cut wall, SKILL item 15)
import * as THREE from "three";
import { Dem } from "../../../../components/battle3d/dem";

export const LIFT = 1.2;
export const SEA_FLOOR = -50;
const EDGE_TAPER = 1800;

export type CoastField = {
  dem: Dem;
  w: number;
  h: number;
  cellX: number;
  cellZ: number;
  /** rendered height at grid cell */
  hg: Float32Array;
  /** signed distance (m), + water, − land */
  sd: Float32Array;
  /** distance (m) from every cell to the open sea */
  dSea: Float32Array;
  /** open-sea share 0..1 around the cell */
  open: Float32Array;
  /** water is the open sea (1) or inland (0) */
  ocean: Uint8Array;
  /** rendered height at local x,z (bilinear) */
  H: (x: number, z: number) => number;
  /** signed distance at local x,z (bilinear) */
  SD: (x: number, z: number) => number;
  /** RGBA half-float texture over the crop: r = signed distance, g = openness */
  tex: THREE.DataTexture;
  /** x of the last land→water crossing (seaward, eastward) along a row at local z */
  shoreX: (z: number, xFrom: number, xTo: number) => number;
};

const INF = 1e20;
/** 1D squared EDT (Felzenszwalb & Huttenlocher), f = 0 at sites / INF elsewhere, spacing s (m) */
const edt1d = (f: Float64Array, n: number, s: number, out: Float64Array, v: Int32Array, zz: Float64Array) => {
  let k = 0;
  v[0] = 0;
  zz[0] = -INF;
  zz[1] = INF;
  for (let q = 1; q < n; q++) {
    let sx: number;
    for (;;) {
      const p = v[k];
      sx = (f[q] + (s * q) * (s * q) - (f[p] + (s * p) * (s * p))) / (2 * s * s * (q - p));
      if (sx <= zz[k] && k > 0) k--;
      else break;
    }
    if (sx <= zz[k]) {
      // k == 0 and still not beyond: replace
      v[0] = q;
      zz[0] = -INF;
      zz[1] = INF;
      k = 0;
      continue;
    }
    k++;
    v[k] = q;
    zz[k] = sx;
    zz[k + 1] = INF;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (zz[k + 1] < q) k++;
    const d = s * (q - v[k]);
    out[q] = d * d + f[v[k]];
  }
};

/** Euclidean distance (m) from every cell to the nearest cell where site[i] is true */
const edt2d = (site: (i: number) => boolean, w: number, h: number, sx: number, sz: number) => {
  const g = new Float64Array(w * h);
  const n = Math.max(w, h);
  const f = new Float64Array(n), o = new Float64Array(n), v = new Int32Array(n), zz = new Float64Array(n + 1);
  for (let i = 0; i < w; i++) {
    for (let j = 0; j < h; j++) f[j] = site(j * w + i) ? 0 : INF;
    edt1d(f, h, sz, o, v, zz);
    for (let j = 0; j < h; j++) g[j * w + i] = o[j];
  }
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) f[i] = g[j * w + i];
    edt1d(f, w, sx, o, v, zz);
    for (let i = 0; i < w; i++) g[j * w + i] = Math.sqrt(o[i]);
  }
  return g;
};

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const cache = new Map<string, CoastField>();

export const coastField = (key: string, dem: Dem): CoastField => {
  const hit = cache.get(key);
  if (hit && hit.dem === dem) return hit;
  const { w, h, data } = dem;
  const cellX = dem.sizeX / (w - 1), cellZ = dem.sizeZ / (h - 1);
  const N = w * h;
  const water = new Uint8Array(N);
  for (let i = 0; i < N; i++) water[i] = data[i] <= 0 ? 1 : 0;
  // connected water bodies (4-neighbour flood fill); the largest = the open sea
  const comp = new Int32Array(N).fill(-1);
  const sizes: number[] = [];
  const stack = new Int32Array(N);
  for (let s = 0; s < N; s++) {
    if (!water[s] || comp[s] >= 0) continue;
    const id = sizes.length;
    let sp = 0, count = 0;
    stack[sp++] = s;
    comp[s] = id;
    while (sp > 0) {
      const c = stack[--sp];
      count++;
      const ci = c % w, cj = (c - ci) / w;
      const nb = [ci > 0 ? c - 1 : -1, ci < w - 1 ? c + 1 : -1, cj > 0 ? c - w : -1, cj < h - 1 ? c + w : -1];
      for (const q of nb) if (q >= 0 && water[q] && comp[q] < 0) { comp[q] = id; stack[sp++] = q; }
    }
    sizes.push(count);
  }
  let seaId = 0;
  for (let k = 1; k < sizes.length; k++) if (sizes[k] > sizes[seaId]) seaId = k;
  const ocean = new Uint8Array(N);
  for (let i = 0; i < N; i++) ocean[i] = water[i] && comp[i] === seaId ? 1 : 0;
  // signed distance
  const dWater = edt2d((i) => water[i] === 1, w, h, cellX, cellZ); // land cells: distance to water
  const dLand = edt2d((i) => water[i] === 0, w, h, cellX, cellZ); // water cells: distance to land
  const sd = new Float32Array(N);
  for (let i = 0; i < N; i++) sd[i] = water[i] ? dLand[i] - cellX * 0.5 : -(dWater[i] - cellX * 0.5);
  // openness: box mean of the ocean mask, radius ~1.2 km (integral image)
  const R = Math.round(1200 / cellX);
  const I = new Float64Array((w + 1) * (h + 1));
  for (let j = 0; j < h; j++) {
    let row = 0;
    for (let i = 0; i < w; i++) {
      row += ocean[j * w + i];
      I[(j + 1) * (w + 1) + i + 1] = I[j * (w + 1) + i + 1] + row;
    }
  }
  const open = new Float32Array(N);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const i0 = Math.max(0, i - R), i1 = Math.min(w, i + R + 1), j0 = Math.max(0, j - R), j1 = Math.min(h, j + R + 1);
      const s = I[j1 * (w + 1) + i1] - I[j0 * (w + 1) + i1] - I[j1 * (w + 1) + i0] + I[j0 * (w + 1) + i0];
      open[j * w + i] = s / ((i1 - i0) * (j1 - j0));
    }
  // distance to the OPEN sea (not lagoons / estuaries / river mouths): drives the coastal sand belt
  const dSea = new Float32Array(edt2d((i) => ocean[i] === 1 && open[i] > 0.3, w, h, cellX, cellZ));
  // rendered heights
  const hg = new Float32Array(N);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const k = j * w + i, e = data[k];
      let y: number;
      // near the shore the height follows the signed distance (y = −0.07·sd), so the water plane cuts the mesh along the
      // smooth sd = 0 contour instead of a 30 m marching-squares staircase; cliffs resume ~60 m inland
      if (!water[k]) {
        const base = Math.max(e, 0.2) + LIFT;
        const t = smooth(-70, -12, sd[k]);
        y = base + (Math.min(base, -0.07 * sd[k]) - base) * t;
      } else if (ocean[k] && open[k] > 0.25) y = -Math.min(-SEA_FLOOR, 0.07 * sd[k]);
      else y = -Math.min(10, 0.07 * sd[k]);
      if (!water[k]) {
        const edge = Math.min(i * cellX, (w - 1 - i) * cellX, j * cellZ, (h - 1 - j) * cellZ);
        const t = smooth(0, EDGE_TAPER, edge);
        y = LIFT + 0.6 + (y - LIFT - 0.6) * t;
      }
      hg[k] = y;
    }
  const bil = (arr: Float32Array) => (x: number, z: number) => {
    const u = (x / dem.sizeX + 0.5) * (w - 1), v = (z / dem.sizeZ + 0.5) * (h - 1);
    const i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(h - 2, Math.max(0, Math.floor(v)));
    const fu = Math.min(1, Math.max(0, u - i)), fv = Math.min(1, Math.max(0, v - j));
    const a = arr[j * w + i], b = arr[j * w + i + 1], c = arr[(j + 1) * w + i], d = arr[(j + 1) * w + i + 1];
    return a + (b - a) * fu + (c - a) * fv + (a - b - c + d) * fu * fv;
  };
  const H = bil(hg), SD = bil(sd);
  const half = new Uint16Array(N * 4);
  for (let i = 0; i < N; i++) {
    half[i * 4] = THREE.DataUtils.toHalfFloat(Math.max(-6000, Math.min(6000, sd[i])));
    half[i * 4 + 1] = THREE.DataUtils.toHalfFloat(open[i]);
    half[i * 4 + 2] = THREE.DataUtils.toHalfFloat(water[i] && !ocean[i] ? 1 : 0);
    half[i * 4 + 3] = THREE.DataUtils.toHalfFloat(1);
  }
  const tex = new THREE.DataTexture(half, w, h, THREE.RGBAFormat, THREE.HalfFloatType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearFilter;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  const shoreX = (z: number, xFrom: number, xTo: number) => {
    let last = xFrom;
    const step = 5;
    let prev = SD(xFrom, z);
    for (let x = xFrom + step; x <= xTo; x += step) {
      const s = SD(x, z);
      if (prev < 0 && s >= 0) last = x - step + (step * -prev) / (s - prev);
      prev = s;
    }
    return last;
  };
  const f: CoastField = { dem, w, h, cellX, cellZ, hg, sd, dSea, open, ocean, H, SD, tex, shoreX };
  cache.set(key, f);
  return f;
};
