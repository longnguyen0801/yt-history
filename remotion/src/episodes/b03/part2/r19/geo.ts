// Route 19 ambush (24 June 1954, Đắk Pơ), b03 Part 2: pure geometry shared by every R19 shot (no React, testable in node).
// Frame: the r19_hi Copernicus crop (108.48–108.72E, 13.88–14.02N), origin = crop centre 108.60E 13.95N, metres, x east, y up
// (metres above sea level, NOT relative), z south (north = −z). Sources: episodes/b03-geneva-1954/sources-pending-route19.md.
import { ROAD_RAW } from "./roadData";

export type V3 = [number, number, number];
export const DEM_HI = "battle3d/dem/b03p2/r19_hi.json";
export const DEM_WIDE = "battle3d/dem/b03p2/r19_wide.json";
export const LON_C = 108.6, LAT_C = 13.95;
export const M_LON = 111320 * Math.cos((LAT_C * Math.PI) / 180), M_LAT = 110574;
/** lon/lat -> local x,z of the hi crop frame */
export const ll = (lon: number, lat: number): [number, number] => [(lon - LON_C) * M_LON, -(lat - LAT_C) * M_LAT];
/** the wide crop's centre in the hi frame (108.5E 13.95N) */
export const WIDE_OFF = ll(108.5, 13.95);

// ---------------------------------------------------------------------------------------------------------------
// Road: the least-cost line (roadData.ts, modern alignment, approximate) resampled every STEP m with Catmull-Rom, its height a
// smoothed profile of the DEM along it (a graded road, no 31 m DEM steps), so anything driving on it has a smooth path
// (CLAUDE.md "no sliding / jerk": second derivative of y per frame << 1 mm).
export const STEP = 2.5;
export type Road = {
  n: number;
  x: Float64Array;
  z: Float64Array;
  y: Float64Array;
  len: number;
  /** position on the road centre line at arc length s (m from the An Khê end, west = increasing s) */
  at: (s: number) => V3;
  /** nearest centre-line sample within ~60 m: distance, arc length, road height, side (+1 = north of the road, −1 = south) */
  near: (x: number, z: number) => { d: number; s: number; y: number; side: number };
  /** arc length of the sample nearest to x,z (anywhere) */
  sAt: (x: number, z: number) => number;
};

const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

export const buildRoad = (elev: (x: number, z: number) => number): Road => {
  const R = ROAD_RAW;
  // 1. dense Catmull-Rom polyline, extra smoothing of the raw 40 m line (removes the DEM path's small zig-zags)
  let P = R.map((p) => [p[0], p[1]]);
  for (let it = 0; it < 6; it++) P = P.map((p, k) => (k === 0 || k === P.length - 1 ? p : [(P[k - 1][0] + 2 * p[0] + P[k + 1][0]) / 4, (P[k - 1][1] + 2 * p[1] + P[k + 1][1]) / 4]));
  const dense: number[][] = [];
  for (let k = 0; k < P.length - 1; k++) {
    const a = P[Math.max(0, k - 1)], b = P[k], c = P[k + 1], d = P[Math.min(P.length - 1, k + 2)];
    for (let j = 0; j < 16; j++) {
      const t = j / 16;
      dense.push([catmull(a[0], b[0], c[0], d[0], t), catmull(a[1], b[1], c[1], d[1], t)]);
    }
  }
  dense.push(P[P.length - 1]);
  // 2. resample at STEP by arc length
  const xs: number[] = [dense[0][0]], zs: number[] = [dense[0][1]];
  let carry = 0;
  for (let k = 1; k < dense.length; k++) {
    const [x0, z0] = dense[k - 1], [x1, z1] = dense[k];
    const seg = Math.hypot(x1 - x0, z1 - z0);
    let u = STEP - carry;
    while (u <= seg) {
      xs.push(x0 + ((x1 - x0) * u) / seg);
      zs.push(z0 + ((z1 - z0) * u) / seg);
      u += STEP;
    }
    carry = seg - (u - STEP);
  }
  const n = xs.length;
  const x = Float64Array.from(xs), z = Float64Array.from(zs);
  // 3. graded profile: DEM along the line (the DSM has canopy bumps), low-passed with a ~±90 m window, three passes
  let y = Float64Array.from(xs.map((_, i) => elev(xs[i], zs[i])));
  const W = Math.round(90 / STEP);
  for (let pass = 0; pass < 3; pass++) {
    const pre = new Float64Array(n + 1);
    for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + y[i];
    const o = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - W), b = Math.min(n - 1, i + W);
      o[i] = (pre[b + 1] - pre[a]) / (b - a + 1);
    }
    y = o;
  }
  const len = (n - 1) * STEP;
  const at = (s: number): V3 => {
    const u = Math.min(n - 1.0001, Math.max(0, s / STEP));
    const i = Math.floor(u), f = u - i;
    // cubic (Catmull-Rom) in s: positions and height have a continuous derivative between samples
    const i0 = Math.max(0, i - 1), i2 = Math.min(n - 1, i + 1), i3 = Math.min(n - 1, i + 2);
    return [catmull(x[i0], x[i], x[i2], x[i3], f), catmull(y[i0], y[i], y[i2], y[i3], f), catmull(z[i0], z[i], z[i2], z[i3], f)];
  };
  // spatial hash (cells CELL m) of the samples
  const CELL = 30;
  const grid = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const k = Math.floor(x[i] / CELL) + "," + Math.floor(z[i] / CELL);
    const l = grid.get(k);
    if (l) l.push(i);
    else grid.set(k, [i]);
  }
  const near = (px: number, pz: number) => {
    const cx = Math.floor(px / CELL), cz = Math.floor(pz / CELL);
    let best = -1, bd = 1e18;
    for (let a = -2; a <= 2; a++)
      for (let b = -2; b <= 2; b++) {
        const l = grid.get(cx + a + "," + (cz + b));
        if (!l) continue;
        for (const i of l) {
          const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
          if (d < bd) {
            bd = d;
            best = i;
          }
        }
      }
    if (best < 0) return { d: 1e9, s: 0, y: 0, side: 0 };
    // refine on the segment to the better neighbour (distance to the polyline, not to the nearest sample)
    const j = best > 0 && (best === n - 1 || (x[best - 1] - px) ** 2 + (z[best - 1] - pz) ** 2 < (x[best + 1] - px) ** 2 + (z[best + 1] - pz) ** 2) ? best - 1 : best;
    const ax = x[j], az = z[j], bx = x[j + 1], bz = z[j + 1];
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
    const t = Math.min(1, Math.max(0, ((px - ax) * dx + (pz - az) * dz) / L2));
    const qx = ax + dx * t, qz = az + dz * t;
    const d = Math.hypot(px - qx, pz - qz);
    // travel direction is west (+s); north of the road = −z. cross of (dir) and (p − q) in the xz plane
    const cr = dx * (pz - qz) - dz * (px - qx);
    return { d, s: (j + t) * STEP, y: y[j] + (y[j + 1] - y[j]) * t, side: cr > 0 ? 1 : -1 };
  };
  const sAt = (px: number, pz: number) => {
    let best = 0, bd = 1e18;
    for (let i = 0; i < n; i++) {
      const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best * STEP;
  };
  return { n, x, z, y, len, at, near, sAt };
};

/** half width of the running surface (m); road surface is unsourced (U-R19-8): a plain neutral track, no material claimed */
export const ROAD_HALF = 2.9;
/** terrain cut/fill to the graded road: fully on the road + 1.5 m shoulder, blended out by 22 m */
export const roadBlend = (d: number) => {
  const u = Math.min(1, Math.max(0, (d - (ROAD_HALF + 1.5)) / 20));
  return 1 - u * u * (3 - 2 * u);
};

// ---------------------------------------------------------------------------------------------------------------
// One event clock for all five shots (seconds). Shot windows are monotonic (INBOX 3/12 08:31 Part 4: no overlapping replay).
export const R19_WIN = {
  wide: [0, 4.9],
  side: [8, 11],
  slope: [14, 19.4],
  turn: [24, 28.2],
  ambush: [31, 34.3],
} as const;
/** lead vehicle starts braking (R19Turn shows the head of the column halting and bunching; no damage yet) */
export const T_HALT = 24.4;
/** first fire from the north slopes (after R19Turn ends, before R19Ambush starts) */
export const T_FIRE = 28.4;
/** the ammunition truck catches fire (Fall p. 198, "ammunition trucks had begun to explode"; here one truck, no blast shown) */
export const T_BURN = 28.6;

// Column: generic trucks with canvas covers, one open jeep (Luedeke), 105 mm howitzers towed behind trucks (Fall p. 193, 199).
// Counts, order and spacing are NOT sourced (U-R19-2: "số xe … chưa tìm được"): a representative stretch of the column only.
export type UnitKind = "truck" | "jeep" | "gunTruck" | "halftrack";
export const COLUMN: UnitKind[] = [
  "truck", "truck", "jeep", "truck", "gunTruck", "truck", "halftrack", "gunTruck", "truck", "truck",
  "truck", "gunTruck", "truck", "truck", "truck", "gunTruck", "truck", "truck", "truck", "truck",
  "gunTruck", "truck", "truck", "truck",
];
/** index of the truck that catches fire (an ammunition truck in the middle of the halted column) */
export const BURN_IDX = 9;
export const SPEED = 5.2; // m/s (~19 km/h): unsourced, a plausible convoy pace on a dirt track
const GAP_RUN = 30; // centre-to-centre extra gap (m) while moving (from the back of the vehicle ahead to this one's front)
const TAU = 1.3; // braking time constant (s)
export const UNIT_LEN: Record<UnitKind, number> = { truck: 7.0, jeep: 3.4, gunTruck: 7.0 + 6.2, halftrack: 6.2 };
/** where the lead vehicle comes to rest: west end of the ambush stretch (s on the road) */
export let S_STOP = 0;
/** when vehicle i starts braking: the head halts one after another (R19Turn: bunching, no damage), the rest only once the
 *  fire starts (R19Ambush shows a halted column) */
export const brakeAt = (i: number) => (i <= 2 ? T_HALT + 1.9 * i : T_FIRE + 0.12 * (i - 2));

/** arc length of every vehicle at time t; continuous position AND speed (exponential braking, no snap) */
export const columnS = (t: number): number[] => {
  const out: number[] = [];
  let off = 0;
  for (let i = 0; i < COLUMN.length; i++) {
    if (i > 0) off += (UNIT_LEN[COLUMN[i - 1]] + UNIT_LEN[COLUMN[i]]) / 2 + GAP_RUN;
    // lead: comes to rest exactly at S_STOP
    const free = (tt: number) => S_STOP - SPEED * TAU - SPEED * (T_HALT - tt) - off;
    const b = brakeAt(i);
    out.push(t <= b ? free(t) : free(b) + SPEED * TAU * (1 - Math.exp(-(t - b) / TAU)));
  }
  return out;
};
export const setStop = (s: number) => {
  S_STOP = s;
};

// ---------------------------------------------------------------------------------------------------------------
// Ambush layout (U-R19-9: all fire from the hills NORTH of the road, around the bridge, ~1,200 m of road; distances not stated).
/** the knoll north of the road where the R19Slope soldiers lie (DEM: ~453 m, ~280 m north of the road) */
export const KNOLL: [number, number] = [-390, -2215];
/** the halted head of the column: lead vehicle rest point (world x,z picked on the road) */
export const STOP_XZ: [number, number] = [-1180, -1620];

export const SUN_DIR = (() => {
  // 24 June 1954, 13.97N 108.6E, ~13:30 local solar time: declination +23.4°, hour angle 22.5° →
  // altitude ≈ 67°, azimuth ≈ 297° (WNW, i.e. slightly NORTH of west of the zenith; solar geometry, approximate)
  const az = (297 * Math.PI) / 180, al = (67 * Math.PI) / 180;
  return [Math.sin(az) * Math.cos(al), Math.sin(al), -Math.cos(az) * Math.cos(al)] as V3;
})();
/** light wind (unsourced; gentle so dust and smoke drift, consistent across shots): towards the south-south-east */
export const WIND: V3 = [0.35, 0, 0.9];

/** deterministic hash 0..1 */
export const h1 = (n: number) => {
  let x = Math.imul(n | 0, 0x9e3779b1) ^ 0x85ebca6b;
  x = Math.imul(x ^ (x >>> 15), 0x2c1b3c6d);
  x = Math.imul(x ^ (x >>> 12), 0x297a2d39);
  return ((x ^ (x >>> 15)) >>> 0) / 4294967296;
};
