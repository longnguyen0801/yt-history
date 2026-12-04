import { useClipDur } from "../quality";
// ============================================================================================================================
// WarRoomMap: the shared, detailed war-room map (style B) for b02 (and later air/land episodes in Indochina).
//
// USAGE (copy this file verbatim into a part's worktree; it only needs brand/theme, map/mapKit `useStaticJson`, air/hanoi
// `WEST_LAKE`/`LAT0`/`LON0`, and the data in public/battle3d/map/warroom/ made by remotion/scripts/warroom_map_prep.py,
// which every worktree already sees through the shared public/battle3d symlink):
//
//   <WarRoomMap
//     cam="hanoi-region"                       // extent preset, a {lon,lat,span}, or keys [{t:0,...},{t:8,...}] (t in seconds)
//     push={0.05} tilt={10}                    // slow push-in over the clip (fraction), gentle 3D tilt in degrees (0 = flat)
//     routes={[{ pts: [[105.0,21.62],[105.35,21.2],[105.523,21.007]], t0: 1, t1: 3.5 }]}   // lon,lat; seconds from clip start
//     markers={[{ at: [105.523,21.007], kind: "target", label: "Hòa Lạc", t0: 3.4 }]}
//     rings={[{ at: [105.852,21.028], km: 56, t0: 5, label: "~35 mi (56 km)" }]}
//     highlight={{ at: [105.852,21.028], label: "HÀ NỘI", t0: 2 }}   // the ONE red thing in the frame (optional)
//     legend={[{ kind: "line", text: "B-52 waves in, night 1" }, { kind: "target", text: "Target" }]}
//     labels={[{ at: [105.62,21.5], text: "Tam Đảo range", italic: true }]}
//     date="18 DEC 1972"                       // Special Elite: NO Vietnamese diacritics in `date`
//   />
//
// - Coordinates are ALWAYS [lon, lat] (GeoJSON order). Times are seconds from the start of the clip/Sequence.
// - Built in: shaded relief (Copernicus GLO-90 around the delta, Natural Earth 1:10m/1:50m wider), sea depth tone, coast,
//   modern borders (footer says "borders: modern outlines"), main rivers (OSM), Hồ Tây, railways (NE 1:10m), main roads,
//   airfields (Nội Bài/Phúc Yên, Gia Lâm, Kép, Hòa Lạc, Yên Bái, Kiến An), towns, country and sea names, graticule,
//   vignette, film grain, side legend top-left, date bottom centre, footer bottom right with the right credits.
// - Text: names with diacritics are Inter/Playfair only; typewriter (Special Elite) is used for the date and degree ticks only.
// - Red: only `highlight` is red. Every other tone is paper / glow / gold / ink. Do not pass palette.red anywhere else.
// - `towns`/`airfields`: "auto" (by zoom, de-cluttered), an id list, or false. `hide` drops ids (e.g. a town your marker sits on).
// - `extra={(P, px) => <svg nodes/>}` draws custom SVG in map space: P([lon,lat]) → [x,y] px, px(km) → pixels.
// - Positions of airfields/towns are approximate (± 1–2 km); the footer always says "positions approximate".
// - Copernicus DEM notice (licence Art. 6b) goes in the video description; the footer carries the short "relief: Copernicus DEM".
// ============================================================================================================================
import React, { useMemo } from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { fonts, palette } from "../../brand/theme";
import { useStaticJson } from "./mapKit";
import { LAT0, LON0, WEST_LAKE } from "../air/hanoi";

export type LonLat = [number, number];
export type MapCam = { lon: number; lat: number; span: number }; // span = degrees of longitude across the 1920 px frame
export type CamKey = MapCam & { t: number };
export type Extent = "hanoi-region" | "tonkin-gulf" | "indochina" | "w-pacific" | "hanoi-city";
export type Tone = "paper" | "glow" | "gold" | "ink" | "faint";

export const EXTENTS: Record<Extent, MapCam> = {
  "hanoi-city": { lon: 105.86, lat: 21.04, span: 0.62 },
  "hanoi-region": { lon: 105.75, lat: 21.3, span: 1.75 },
  "tonkin-gulf": { lon: 106.3, lat: 20.5, span: 5.6 },
  indochina: { lon: 104.5, lat: 16.3, span: 15 },
  "w-pacific": { lon: 124, lat: 17, span: 60 },
};

export type Route = {
  pts: LonLat[];
  t0: number;
  t1: number;
  tone?: Tone;
  width?: number;
  dash?: boolean;
  head?: boolean;
  smooth?: boolean;
  opacity?: number;
  /** fade the whole route out between these seconds */
  out?: [number, number];
};
export type Marker = {
  at: LonLat;
  kind?: "target" | "base" | "airstrip" | "dot" | "city";
  label?: string;
  sub?: string;
  t0?: number;
  tone?: Tone;
  dx?: number;
  dy?: number;
  anchor?: "start" | "end" | "middle";
  size?: number;
  pulse?: boolean;
};
export type Ring = { at: LonLat; km: number; t0?: number; label?: string; tone?: Tone; dash?: boolean; fill?: number; labelDeg?: number };
export type Highlight = { at: LonLat; label?: string; t0?: number; kind?: "pin" | "ring"; km?: number; dx?: number; dy?: number; anchor?: "start" | "end" | "middle"; /** city-style Playfair label */ big?: boolean };
export type MapLabel = { at: LonLat; text: string; t0?: number; t1?: number; size?: number; italic?: boolean; tone?: Tone; anchor?: "start" | "end" | "middle"; font?: "title" | "body"; caps?: boolean };
export type LegendRow = { kind: "line" | "dash" | "glow" | "faint" | "ring" | "target" | "base" | "airstrip" | "rail" | "red" | "area"; text: string; tone?: Tone };

export type WarRoomMapProps = {
  /** clip length in frames (camera push / route progress). Default: the ClipDur context, else the composition length.
   *  ALWAYS pass it inside a part (a <Sequence> reports the whole video length). */
  dur?: number;
  cam?: Extent | MapCam | CamKey[];
  push?: number;
  drift?: [number, number];
  tilt?: number;
  routes?: Route[];
  markers?: Marker[];
  rings?: Ring[];
  highlight?: Highlight;
  labels?: MapLabel[];
  legend?: LegendRow[];
  legendTitle?: string;
  date?: string;
  towns?: "auto" | string[] | false;
  airfields?: "auto" | string[] | false;
  hide?: string[];
  rail?: boolean;
  roads?: boolean;
  borders?: boolean;
  names?: boolean;
  grain?: number;
  fadeIn?: number;
  footer?: string;
  extra?: (P: (p: LonLat) => [number, number], px: (km: number) => number) => React.ReactNode;
  /** b03 (optional, default none): extra colour-mapped relief rasters drawn over the built-in ones, edges feathered.
   *  file is relative to battle3d/map/warroom/ (e.g. relief_nw.webp, relief_dbp.webp from scripts/b03_relief_prep.py);
   *  shown while cam.span is inside `spans` [min,max] (cross-faded at both ends). Footer then says "relief: Copernicus DEM". */
  rasters?: { file: string; bbox: [number, number, number, number]; spans?: [number, number]; /** edge fade, fraction of the image: one number or [left, top, right, bottom] */ feather?: number | [number, number, number, number] }[];
};

// ---------------------------------------------------------------- built-in places (approximate, ± 1–2 km)
type Place = { id: string; name: string; at: LonLat; rank: number; dx?: number; dy?: number; anchor?: "start" | "end" };
// Towns: Natural Earth / GeoNames-level coordinates (public domain / CC BY), rounded.
export const TOWNS: Place[] = [
  { id: "hanoi", name: "Hà Nội", at: [105.852, 21.028], rank: 0 },
  { id: "haiphong", name: "Hải Phòng", at: [106.683, 20.856], rank: 1 },
  { id: "thainguyen", name: "Thái Nguyên", at: [105.848, 21.594], rank: 1 },
  { id: "langson", name: "Lạng Sơn", at: [106.761, 21.853], rank: 1 },
  { id: "yenbai", name: "Yên Bái", at: [104.875, 21.705], rank: 2, anchor: "end", dx: -16 },
  { id: "phucyen", name: "Phúc Yên", at: [105.705, 21.237], rank: 2, anchor: "end", dx: -14 },
  { id: "kep", name: "Kép", at: [106.268, 21.404], rank: 2, dy: -16 },
  { id: "viettri", name: "Việt Trì", at: [105.402, 21.322], rank: 2, anchor: "end", dx: -14 },
  { id: "bacninh", name: "Bắc Ninh", at: [106.076, 21.186], rank: 3 },
  { id: "sontay", name: "Sơn Tây", at: [105.505, 21.138], rank: 3, anchor: "end", dx: -14 },
  { id: "yenvien", name: "Yên Viên", at: [105.92, 21.084], rank: 4 },
  { id: "namdinh", name: "Nam Định", at: [106.168, 20.42], rank: 2 },
  { id: "hongai", name: "Hòn Gai", at: [107.08, 20.953], rank: 3 },
  { id: "hoabinh", name: "Hòa Bình", at: [105.338, 20.813], rank: 3, anchor: "end", dx: -14 },
  { id: "laocai", name: "Lào Cai", at: [103.975, 22.486], rank: 2 },
  { id: "thanhhoa", name: "Thanh Hóa", at: [105.776, 19.807], rank: 2 },
  { id: "vinh", name: "Vinh", at: [105.681, 18.673], rank: 2 },
  { id: "donghoi", name: "Đồng Hới", at: [106.6, 17.468], rank: 3 },
  { id: "danang", name: "Đà Nẵng", at: [108.206, 16.054], rank: 2 },
  { id: "saigon", name: "Sài Gòn", at: [106.7, 10.78], rank: 1 },
  { id: "vientiane", name: "Vientiane", at: [102.6, 17.97], rank: 1 },
  { id: "bangkok", name: "Bangkok", at: [100.5, 13.75], rank: 1 },
  { id: "udorn", name: "Udorn", at: [102.79, 17.39], rank: 3 },
  { id: "manila", name: "Manila", at: [120.98, 14.6], rank: 2 },
];
// Airfields active in 1972 (positions approximate; Phúc Yên airfield = today's Nội Bài).
export const AIRFIELDS: Place[] = [
  { id: "noibai", name: "Nội Bài (Phúc Yên)", at: [105.807, 21.221], rank: 2 },
  { id: "gialam", name: "Gia Lâm", at: [105.886, 21.041], rank: 3 },
  { id: "kep-af", name: "Kép", at: [106.262, 21.395], rank: 2 },
  { id: "hoalac", name: "Hòa Lạc", at: [105.523, 21.007], rank: 2, anchor: "end", dx: -16 },
  { id: "yenbai-af", name: "Yên Bái", at: [104.872, 21.722], rank: 2, anchor: "end", dx: -16 },
  { id: "kienan", name: "Kiến An", at: [106.605, 20.803], rank: 3, anchor: "end", dx: -16 },
];
type Named = { text: string; at: LonLat; spans: [number, number]; kind: "country" | "sea" | "terrain" | "islands"; size?: number; dots?: LonLat[] };
const NAMES: Named[] = [
  { text: "CHINA", at: [105.6, 22.72], spans: [1.2, 8], kind: "country" },
  { text: "CHINA", at: [106.5, 24.6], spans: [8, 120], kind: "country" },
  { text: "NORTH VIETNAM", at: [104.3, 20.55], spans: [3.5, 22], kind: "country" },
  { text: "SOUTH VIETNAM", at: [107.0, 13.6], spans: [8, 120], kind: "country" },
  { text: "LAOS", at: [103.0, 19.9], spans: [3.5, 30], kind: "country" },
  { text: "THAILAND", at: [101.3, 16.0], spans: [8, 120], kind: "country" },
  { text: "CAMBODIA", at: [104.9, 12.9], spans: [10, 40], kind: "country" },
  { text: "Gulf of Tonkin", at: [107.35, 20.25], spans: [1.5, 18], kind: "sea" },
  // Channel owner's decision (3/12/2026): the sea is labelled "East Sea" (Biển Đông) and the Hoàng Sa (Paracel) and
  // Trường Sa (Spratly) archipelagos are drawn and labelled as Vietnam's. Same span window as the old sea label.
  { text: "East Sea", at: [115.2, 13.4], spans: [10, 120], kind: "sea" },
  { text: "Hoàng Sa (Vietnam)", at: [112.0, 17.55], spans: [10, 120], kind: "islands",
    dots: [[111.2, 16.5], [111.6, 16.45], [111.75, 16.55], [112.33, 16.83], [112.2, 16.95], [112.7, 16.67], [111.6, 15.8], [112.0, 16.2]] },
  { text: "Trường Sa (Vietnam)", at: [114.2, 11.85], spans: [10, 120], kind: "islands",
    dots: [[111.9, 8.65], [114.36, 10.38], [114.28, 11.05], [114.0, 10.0], [114.8, 9.9], [115.5, 10.7], [113.8, 8.9], [115.1, 9.4], [116.1, 9.9], [112.9, 9.6]] },
  { text: "Philippine Sea", at: [136, 23.2], spans: [25, 120], kind: "sea" },
  { text: "Tam Đảo range", at: [105.6, 21.53], spans: [0.7, 3.2], kind: "terrain" },
  { text: "Red River", at: [105.2, 21.45], spans: [0.9, 3.2], kind: "terrain" },
];

// ---------------------------------------------------------------- palette helpers
const C = {
  paper: palette.paper,
  glow: palette.glow,
  gold: palette.gold,
  ink: palette.ink,
  faint: "rgba(242,232,213,0.55)",
  river: "#7FA6C2",
  rail: palette.ink,
  road: "#E4DACA",
  halo: "rgba(20,24,30,0.72)",
  box: "rgba(18,27,38,0.86)",
};
const tone = (t: Tone | undefined, d: Tone = "paper") => C[t ?? d];
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const W = 1920;
const H = 1080;
const ss = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------- data
type Rasters = Record<"hires" | "indochina" | "wpacific", { file: string; bbox: [number, number, number, number] }>;
type Vectors = { rail: LonLat[][]; roads: { rank: number; pts: LonLat[] }[]; rivers: { name: string; major: boolean; pts: LonLat[] }[] };
type FCx = { features: { geometry: { type: string; coordinates: unknown } | null; properties: Record<string, unknown> }[] };
type Coast50 = { coast: LonLat[][] };

const linesOf = (fc: FCx): LonLat[][] => {
  const out: LonLat[][] = [];
  for (const f of fc.features) {
    const g = f.geometry;
    if (!g) continue;
    const c = g.coordinates as never;
    if (g.type === "LineString") out.push(c);
    else if (g.type === "MultiLineString") out.push(...(c as LonLat[][]));
    else if (g.type === "Polygon") out.push(...(c as LonLat[][]));
    else if (g.type === "MultiPolygon") for (const p of c as LonLat[][][]) out.push(...p);
  }
  return out;
};
type Line = { pts: LonLat[]; bb: [number, number, number, number] };
const withBB = (pts: LonLat[]): Line => {
  let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
  for (const [x, y] of pts) {
    a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y);
  }
  return { pts, bb: [a, b, c, d] };
};
const KXH = 111320 * Math.cos((LAT0 * Math.PI) / 180);
const westLakeLL = (): LonLat[] => WEST_LAKE.map(([x, z]) => [LON0 + x / KXH, LAT0 - z / 110574]);

// ---------------------------------------------------------------- camera
const resolveKeys = (cam: WarRoomMapProps["cam"]): CamKey[] => {
  if (!cam) return [{ ...EXTENTS["hanoi-region"], t: 0 }];
  if (typeof cam === "string") return [{ ...EXTENTS[cam], t: 0 }];
  if (Array.isArray(cam)) return cam;
  return [{ ...cam, t: 0 }];
};
const camAtT = (keys: CamKey[], s: number): MapCam => {
  if (keys.length === 1 || s <= keys[0].t) return keys[0];
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1];
    if (s <= b.t) {
      const k = Easing.inOut(Easing.cubic)((s - a.t) / Math.max(1e-6, b.t - a.t));
      return { lon: a.lon + (b.lon - a.lon) * k, lat: a.lat + (b.lat - a.lat) * k, span: Math.exp(Math.log(a.span) + (Math.log(b.span) - Math.log(a.span)) * k) };
    }
  }
  return keys[keys.length - 1];
};

// ---------------------------------------------------------------- geometry helpers (screen space)
type XY = [number, number];
const catmull = (p: XY[], n = 14): XY[] => {
  if (p.length < 3) return p;
  const out: XY[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[Math.max(0, i - 1)], p1 = p[i], p2 = p[i + 1], p3 = p[Math.min(p.length - 1, i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(p[p.length - 1]);
  return out;
};
const cut = (p: XY[], k: number): XY[] => {
  if (k >= 1) return p;
  const seg = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]));
  const L = seg.reduce((a, b) => a + b, 0) * k;
  const out: XY[] = [p[0]];
  let acc = 0;
  for (let i = 0; i < seg.length; i++) {
    if (acc + seg[i] >= L) {
      const u = (L - acc) / Math.max(1e-6, seg[i]);
      out.push([p[i][0] + (p[i + 1][0] - p[i][0]) * u, p[i][1] + (p[i + 1][1] - p[i][1]) * u]);
      return out;
    }
    acc += seg[i];
    out.push(p[i + 1]);
  }
  return out;
};
const d = (p: XY[], close = false) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + (close ? "Z" : "");

// ---------------------------------------------------------------- small SVG parts
const Txt: React.FC<{ x: number; y: number; text: string; size?: number; fill?: string; font?: string; weight?: number; italic?: boolean; anchor?: "start" | "end" | "middle"; spacing?: number; opacity?: number; halo?: number }> = ({
  x, y, text, size = 26, fill = C.paper, font = fonts.body, weight = 600, italic, anchor = "start", spacing = 0, opacity = 1, halo = 5,
}) =>
  opacity <= 0.01 ? null : (
    <text x={x} y={y} fill={fill} fontFamily={font} fontWeight={weight} fontStyle={italic ? "italic" : undefined} fontSize={size} textAnchor={anchor}
      letterSpacing={spacing} opacity={opacity} stroke={C.halo} strokeWidth={halo} strokeLinejoin="round" paintOrder="stroke">
      {text}
    </text>
  );

const LegendSwatch: React.FC<{ row: LegendRow }> = ({ row }) => {
  const c = tone(row.tone, row.kind === "glow" ? "glow" : row.kind === "target" || row.kind === "base" || row.kind === "airstrip" ? "gold" : "paper");
  switch (row.kind) {
    case "ring":
      return <svg width={44} height={26}><circle cx={22} cy={13} r={10} fill="rgba(242,232,213,0.08)" stroke={c} strokeWidth={2.5} strokeDasharray="5 4" /></svg>;
    case "target":
      return <svg width={44} height={26}><circle cx={22} cy={13} r={9} fill="none" stroke={c} strokeWidth={3} /><circle cx={22} cy={13} r={3.5} fill={c} /></svg>;
    case "base":
      return <svg width={44} height={26}><rect x={13} y={4} width={18} height={18} fill="none" stroke={c} strokeWidth={3} /><circle cx={22} cy={13} r={3} fill={c} /></svg>;
    case "airstrip":
      return <svg width={44} height={26}><g transform="rotate(-30 22 13)"><rect x={9} y={10} width={26} height={6} rx={1} fill={c} /><circle cx={22} cy={13} r={8} fill="none" stroke={c} strokeWidth={2} /></g></svg>;
    case "rail":
      return <svg width={44} height={26}><line x1={2} y1={13} x2={42} y2={13} stroke={C.rail} strokeWidth={5} /><line x1={2} y1={13} x2={42} y2={13} stroke={C.paper} strokeWidth={2.4} strokeDasharray="6 6" /></svg>;
    case "red":
      return <svg width={44} height={26}><circle cx={22} cy={13} r={9} fill={palette.red} stroke={C.paper} strokeWidth={2} /></svg>;
    case "area":
      return <svg width={44} height={26}><rect x={4} y={4} width={36} height={18} fill="rgba(201,164,92,0.25)" stroke={c} strokeWidth={2} /></svg>;
    default:
      return (
        <svg width={44} height={26}>
          <line x1={2} y1={13} x2={34} y2={13} stroke={row.kind === "faint" ? C.faint : c} strokeWidth={row.kind === "faint" ? 2.5 : 4} strokeDasharray={row.kind === "dash" || row.kind === "faint" ? "7 6" : undefined} strokeLinecap="round" />
          <polygon points="42,13 32,8 32,18" fill={row.kind === "faint" ? C.faint : c} />
        </svg>
      );
  }
};

// ---------------------------------------------------------------- the component
export const WarRoomMap: React.FC<WarRoomMapProps> = (props) => {
  const {
    push = 0.05, drift = [0, 0], tilt = 0, routes = [], markers = [], rings = [], highlight, labels = [], legend, legendTitle, date,
    towns = "auto", airfields = "auto", hide = [], rasters = [], rail = true, roads = true, borders = true, names = true, grain = 0.06, fadeIn = 10, footer, extra,
  } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const clipDur = useClipDur();
  const durationInFrames = props.dur ?? clipDur; // clip length (a Sequence's whole-video duration froze the push)
  const s = frame / fps;
  const data = useStaticJson<unknown>([
    "battle3d/map/warroom/rasters.json",
    "battle3d/map/warroom/vectors.json",
    "battle3d/map/warroom/coast_50m.json",
    "battle3d/map/coast.geojson",
    "battle3d/map/borders_modern.geojson",
    "battle3d/map/lakes.geojson",
  ]);
  const keys = resolveKeys(props.cam);
  const refLat = keys[0].lat;
  const kLat = 1 / Math.cos((refLat * Math.PI) / 180);
  // camera: keys, then a slow push and drift across the whole clip
  const base = camAtT(keys, s);
  const u = interpolate(frame, [0, Math.max(1, durationInFrames - 1)], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const cam: MapCam = { lon: base.lon + drift[0] * u, lat: base.lat + drift[1] * u, span: base.span / (1 + push * u) };
  // tilted maps are drawn on a larger sheet so the frame edges stay covered
  const M = tilt > 0 ? 0.22 : 0.0;
  const SW = W * (1 + 2 * M), SH = H * (1 + 2 * M);
  const ox = SW / 2, oy = SH / 2;
  const pxLon = W / cam.span, pxLat = pxLon * kLat;
  const P = (p: LonLat): XY => [ox + (p[0] - cam.lon) * pxLon, oy - (p[1] - cam.lat) * pxLat];
  const pxKm = (km: number) => (km / 110.574) * pxLat;
  const view = { w: cam.lon - (SW / 2) / pxLon, e: cam.lon + (SW / 2) / pxLon, s: cam.lat - (SH / 2) / pxLat, n: cam.lat + (SH / 2) / pxLat };
  const inView = (bb: [number, number, number, number], pad = 0) => bb[2] > view.w - pad && bb[0] < view.e + pad && bb[3] > view.s - pad && bb[1] < view.n + pad;
  const zw = Math.min(1.7, Math.max(0.65, Math.pow(1.75 / cam.span, 0.3))); // line-width factor

  const prepared = useMemo(() => {
    if (!data) return null;
    const [rasters, vec, c50, coast, bord, lakes] = data as [Rasters, Vectors, Coast50, FCx, FCx, FCx];
    return {
      rasters,
      rail: vec.rail.map(withBB),
      roads: vec.roads.map((r) => ({ ...withBB(r.pts), rank: r.rank })),
      rivers: vec.rivers.map((r) => ({ ...withBB(r.pts), major: r.major, name: r.name })),
      coast10: linesOf(coast).map(withBB),
      coast50: c50.coast.map(withBB),
      borders: linesOf(bord).map(withBB),
      lakes: linesOf(lakes).map(withBB),
      westLake: westLakeLL(),
    };
  }, [data]);

  // label de-clutter is decided once per clip at the widest camera so labels do not pop during a push
  const wideSpan = Math.max(...keys.map((k) => k.span));
  const placeSet = useMemo(() => {
    const pick = (list: Place[], opt: "auto" | string[] | false, rankMax: number) =>
      opt === false ? [] : opt === "auto" ? list.filter((p) => p.rank <= rankMax) : list.filter((p) => opt.includes(p.id));
    const rmax = wideSpan < 0.9 ? 4 : wideSpan < 2.2 ? 3 : wideSpan < 6 ? 2 : wideSpan < 20 ? 1 : 0;
    const t = pick(TOWNS, towns, rmax).filter((p) => !hide.includes(p.id));
    const a = pick(AIRFIELDS, airfields, wideSpan < 6 ? 3 : -1).filter((p) => !hide.includes(p.id));
    // greedy collision at the widest camera (estimated text boxes); user markers/labels reserve space first
    const k0 = keys.reduce((m, k) => (k.span > m.span ? k : m), keys[0]);
    const px0 = W / k0.span, py0 = px0 * kLat;
    const P0 = (p: LonLat): XY => [W / 2 + (p[0] - k0.lon) * px0, H / 2 - (p[1] - k0.lat) * py0];
    const boxes: [number, number, number, number][] = [];
    const box = (x: number, y: number, w: number, h: number) => [x, y, x + w, y + h] as [number, number, number, number];
    const hit = (b: [number, number, number, number]) => boxes.some((q) => b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]);
    for (const m of [...markers, ...(highlight ? [highlight] : [])]) {
      const [x, y] = P0(m.at);
      boxes.push(box(x - 22, y - 22, 44, 44));
      if (m.label) {
        const wl = m.label.length * 15, an = "anchor" in m ? m.anchor : undefined;
        const lx = x + (m.dx ?? 20) - (an === "end" ? wl : an === "middle" ? wl / 2 : 0);
        boxes.push(box(lx, y + (m.dy ?? -14) - 28, wl, 34));
      }
    }
    for (const l of labels) {
      const [x, y] = P0(l.at);
      const wl = l.text.length * (l.size ?? 26) * 0.56;
      boxes.push(box(x - (l.anchor === "end" ? wl : l.anchor === "middle" ? wl / 2 : 0), y - (l.size ?? 26), wl, (l.size ?? 26) * 1.2));
    }
    const keep = (list: Place[], size: (p: Place) => number) =>
      list
        .slice()
        .sort((x, y) => x.rank - y.rank)
        .filter((p) => {
          const [x, y] = P0(p.at);
          const sz = size(p), wl = p.name.length * sz * 0.56;
          const lx = x + (p.dx ?? 14) - (p.anchor === "end" ? wl : 0);
          const b = box(Math.min(lx, x - 8), y + (p.dy ?? 9) - sz, wl + 12, sz * 1.25);
          if (p.rank > 0 && hit(b)) return false; // the capital is never dropped
          boxes.push(b);
          return true;
        });
    // capital first, so its box is reserved before anything else is tested against it
    const cap = keep(t.filter((p) => p.rank === 0), () => 40);
    const tk = [...cap, ...keep(t.filter((p) => p.rank > 0), (p) => (p.rank === 1 ? 28 : 24))];
    const sameTown = (af: Place) => tk.some((tw) => tw.name.startsWith(af.name.split(" ")[0]) && Math.hypot(tw.at[0] - af.at[0], tw.at[1] - af.at[1]) < 0.08);
    const ak = keep(a.filter((af) => !sameTown(af)), () => 21);
    // airfields whose town label is shown keep their symbol without a label; others that collide are dropped
    const silent = a.filter(sameTown);
    return { towns: tk, airfields: ak, silentAirfields: silent };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wideSpan, JSON.stringify(towns), JSON.stringify(airfields), hide.join(","), markers.length, labels.length, !!highlight]);

  if (!prepared) return <AbsoluteFill style={{ background: "#2F465E" }} />;
  const R = prepared.rasters;

  // raster visibility by zoom (cross-fades, no pops)
  const kHi = 1 - ss(5, 8, cam.span);
  const kIndo = 1 - ss(30, 48, cam.span);
  const kWp = ss(9, 14, cam.span);
  const imgStyle = (bb: [number, number, number, number], op: number): React.CSSProperties => {
    const [a, b] = P([bb[0], bb[3]]), [c, e] = P([bb[2], bb[1]]);
    return { position: "absolute", left: a, top: b, width: c - a, height: e - b, opacity: op, maxWidth: "none" };
  };
  const visible = (bb: [number, number, number, number]) => inView(bb);

  // ------------------------------------------------ vector layers
  const linePaths = (lines: Line[], close = false, pad = 0) =>
    lines.filter((l) => inView(l.bb, pad)).map((l) => d(l.pts.map(P), close)).join("");
  const coast = cam.span > 16 ? linePaths(prepared.coast50) : linePaths(prepared.coast10);
  const kCoast = cam.span > 16 ? 0.75 : 0.75 * ss(3.2, 6, cam.span);
  const showBorders = borders && cam.span > 1.0;
  const bordersD = showBorders ? linePaths(prepared.borders) : "";
  const riversOn = cam.span < 9;
  const BIG = ["Sông Hồng", "Sông Thao"], MID = ["Sông Đà", "Sông Lô", "Sông Đuống", "Sông Thái Bình", "Sông Cầu"];
  const riverRed = riversOn ? linePaths(prepared.rivers.filter((r) => BIG.includes(r.name))) : "";
  const riverMid = riversOn ? linePaths(prepared.rivers.filter((r) => MID.includes(r.name))) : "";
  const riverMajor = riversOn ? linePaths(prepared.rivers.filter((r) => r.major && !BIG.includes(r.name) && !MID.includes(r.name))) : "";
  const riverMinor = riversOn && cam.span < 4 ? linePaths(prepared.rivers.filter((r) => !r.major)) : "";
  const riverK = riversOn ? 1 - ss(6, 9, cam.span) : 0;
  const railD = rail && cam.span < 9 ? linePaths(prepared.rail) : "";
  const railK = 1 - ss(6, 9, cam.span);
  const roadsD = roads && cam.span < 5 ? linePaths(prepared.roads.filter((r) => r.rank <= (cam.span < 2.5 ? 6 : 4))) : "";
  const roadK = 1 - ss(3.5, 5, cam.span);
  const westLakeD = cam.span < 3 ? d(prepared.westLake.map(P), true) : "";
  const lakesD = cam.span > 1 && cam.span < 30 ? linePaths(prepared.lakes, true) : "";

  // graticule
  const step = cam.span > 30 ? 5 : cam.span > 9 ? 2 : cam.span > 2.4 ? 1 : cam.span > 0.9 ? 0.5 : 0.25;
  const grid: string[] = [];
  const gl: { x: number; y: number; t: string; v: boolean }[] = [];
  for (let lo = Math.ceil(view.w / step) * step; lo <= view.e; lo += step) {
    const [x] = P([lo, 0]);
    grid.push(`M${x.toFixed(1)} 0V${SH}`);
    gl.push({ x, y: 0, t: `${+lo.toFixed(2)}°E`, v: true });
  }
  for (let la = Math.ceil(view.s / step) * step; la <= view.n; la += step) {
    const [, y] = P([0, la]);
    grid.push(`M0 ${y.toFixed(1)}H${SW}`);
    gl.push({ x: 0, y, t: `${+la.toFixed(2)}°N`, v: false });
  }

  // fade near the frame edge (labels must never be cut)
  const edgeK = (x: number, y: number, wl = 120) =>
    Math.min(1, ss(M * W + 30, M * W + 90, x), 1 - ss(SW - M * W - 90 - wl, SW - M * W - 30 - wl, x), ss(M * H + 30, M * H + 80, y), 1 - ss(SH - M * H - 130, SH - M * H - 90, y));

  const at = (t0 = 0, dur = 0.5) => interpolate(s, [t0, t0 + dur], [0, 1], CL);
  const rasterK = (r: (typeof rasters)[number]) => {
    const [lo, hi] = r.spans ?? [0, 1e9];
    return ss(lo * 0.8, lo, cam.span) * (1 - ss(hi, hi * 1.25, cam.span));
  };
  const usedHi = (kHi > 0.05 && visible(R.hires.bbox)) || rasters.some((r) => rasterK(r) > 0.05 && visible(r.bbox));
  const usesOsm = riversOn && (riverMajor + riverMid + riverRed).length > 0;
  const foot =
    footer ??
    ["Schematic map · positions approximate", showBorders && bordersD ? "borders: modern outlines" : "", usedHi ? "relief: Copernicus DEM" : "relief: Natural Earth", usesOsm || westLakeD ? "rivers © OpenStreetMap contributors" : ""]
      .filter(Boolean)
      .join(" · ");
  const fade = interpolate(frame, [0, fadeIn], [0, 1], CL);

  const sheet = (
    <div style={{ position: "absolute", left: -M * W, top: -M * H, width: SW, height: SH, overflow: "hidden", background: "#30485F" }}>
      {/* relief rasters (colour-mapped by warroom_map_prep.py) */}
      {kWp > 0.01 && visible(R.wpacific.bbox) ? <Img src={staticFile("battle3d/map/warroom/" + R.wpacific.file)} style={imgStyle(R.wpacific.bbox, kWp)} /> : null}
      {kIndo > 0.01 && visible(R.indochina.bbox) ? <Img src={staticFile("battle3d/map/warroom/" + R.indochina.file)} style={imgStyle(R.indochina.bbox, kIndo)} /> : null}
      {kHi > 0.01 && visible(R.hires.bbox) ? <Img src={staticFile("battle3d/map/warroom/" + R.hires.file)} style={imgStyle(R.hires.bbox, kHi)} /> : null}
      {rasters.map((r) => {
        const k = rasterK(r);
        if (k <= 0.01 || !visible(r.bbox)) return null;
        const fe = typeof r.feather === "number" || r.feather === undefined ? [0, 1, 2, 3].map(() => (r.feather as number | undefined) ?? 0.05) : r.feather;
        const pc = (v: number) => `${(v * 100).toFixed(2)}%`;
        const mask = `linear-gradient(to right, ${fe[0] > 0 ? "transparent" : "#000"}, #000 ${pc(fe[0])}, #000 ${pc(1 - fe[2])}, ${fe[2] > 0 ? "transparent" : "#000"}), linear-gradient(to bottom, ${fe[1] > 0 ? "transparent" : "#000"}, #000 ${pc(fe[1])}, #000 ${pc(1 - fe[3])}, ${fe[3] > 0 ? "transparent" : "#000"})`;
        return <Img key={r.file} src={staticFile("battle3d/map/warroom/" + r.file)} style={{ ...imgStyle(r.bbox, k), WebkitMaskImage: mask, WebkitMaskComposite: "source-in", maskComposite: "intersect" }} />;
      })}
      <svg width={SW} height={SH} style={{ position: "absolute", left: 0, top: 0 }}>
        {/* graticule */}
        <path d={grid.join("")} stroke={C.paper} strokeOpacity={0.09} strokeWidth={1} fill="none" />
        {/* water */}
        {lakesD ? <path d={lakesD} fill={C.river} fillOpacity={0.85} stroke="none" /> : null}
        {westLakeD ? <path d={westLakeD} fill={C.river} stroke={C.river} strokeWidth={1} /> : null}
        {riverMinor ? <path d={riverMinor} fill="none" stroke={C.river} strokeOpacity={0.75 * riverK} strokeWidth={1.3 * zw} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {riverMajor ? <path d={riverMajor} fill="none" stroke={C.river} strokeOpacity={riverK} strokeWidth={2.2 * zw} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {riverMid ? <path d={riverMid} fill="none" stroke={C.river} strokeOpacity={riverK} strokeWidth={Math.max(2.8 * zw, pxKm(0.3))} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {riverRed ? <path d={riverRed} fill="none" stroke={C.river} strokeOpacity={riverK} strokeWidth={Math.max(3.8 * zw, pxKm(0.6))} strokeLinejoin="round" strokeLinecap="round" /> : null}
        {coast ? <path d={coast} fill="none" stroke="#C8D2D4" strokeOpacity={kCoast} strokeWidth={1.4} strokeLinejoin="round" /> : null}
        {/* borders (modern outlines) */}
        {bordersD ? (
          <g fill="none" strokeLinejoin="round">
            <path d={bordersD} stroke={C.ink} strokeOpacity={0.3} strokeWidth={4} />
            <path d={bordersD} stroke={C.paper} strokeOpacity={0.6} strokeWidth={1.7} strokeDasharray="12 5 2 5" />
          </g>
        ) : null}
        {/* roads and railways */}
        {roadsD ? <path d={roadsD} fill="none" stroke={C.road} strokeOpacity={0.32 * roadK} strokeWidth={1.3 * zw} strokeLinejoin="round" /> : null}
        {railD ? (
          <g fill="none" strokeLinejoin="round" opacity={0.9 * railK}>
            <path d={railD} stroke={C.rail} strokeWidth={3.8 * zw} />
            <path d={railD} stroke={C.paper} strokeWidth={1.7 * zw} strokeDasharray={`${7 * zw} ${7 * zw}`} />
          </g>
        ) : null}
        {/* country / sea / terrain names */}
        {names
          ? NAMES.map((n, i) => {
              // b03 (1954): `hide` also drops built-in names by their text, e.g. "NORTH VIETNAM" (optional; default unchanged)
              if (hide.includes(n.text)) return null;
              const k = ss(n.spans[0] * 0.85, n.spans[0], cam.span) * (1 - ss(n.spans[1], n.spans[1] * 1.15, cam.span));
              if (k <= 0) return null;
              const [x, y] = P(n.at);
              const big = n.kind === "country";
              if (n.kind === "islands")
                return (
                  <g key={i} opacity={k * 0.85 * edgeK(x, y, 0)}>
                    {(n.dots ?? []).map((d, j) => {
                      const [dx, dy] = P(d);
                      return <circle key={j} cx={dx} cy={dy} r={3.2} fill={C.paper} stroke={C.ink} strokeWidth={1} />;
                    })}
                    <Txt x={x} y={y} text={n.text} anchor="middle" size={24} weight={600} spacing={1} fill={C.paper} opacity={1} halo={4} />
                  </g>
                );
              return (
                <Txt key={i} x={x} y={y} text={n.text} anchor="middle" size={big ? 30 : 26} weight={big ? 600 : 400} italic={!big} spacing={big ? 8 : 3}
                  fill={n.kind === "sea" ? "#BFD3E0" : C.paper} opacity={k * (big ? 0.55 : 0.75) * edgeK(x, y, 0)} halo={big ? 0 : 4} />
              );
            })
          : null}
        {/* grid ticks (flat maps only; Special Elite: digits only) */}
        {tilt === 0
          ? gl.map((g, i) =>
              g.v ? (
                g.x > 600 && g.x < W - 120 ? <text key={i} x={g.x + 6} y={28} fill={C.paper} opacity={0.45} fontFamily={fonts.typewriter} fontSize={17}>{g.t}</text> : null
              ) : g.y > 200 && g.y < H - 140 ? (
                <text key={i} x={W - 14} y={g.y - 6} textAnchor="end" fill={C.paper} opacity={0.45} fontFamily={fonts.typewriter} fontSize={17}>{g.t}</text>
              ) : null,
            )
          : null}
        {/* rings (generic areas: SAM belt, distance arcs, refuelling area) */}
        {rings.map((r, i) => {
          const k = at(r.t0 ?? 0, 0.8);
          if (k <= 0) return null;
          const [x, y] = P(r.at);
          const rad = pxKm(r.km) * (0.85 + 0.15 * k);
          const c = tone(r.tone, "paper");
          const ang = ((r.labelDeg ?? 225) * Math.PI) / 180;
          const lx = x + Math.cos(ang) * (rad + 16), ly = y - Math.sin(ang) * (rad + 16);
          return (
            <g key={"r" + i} opacity={k}>
              <circle cx={x} cy={y} r={rad} fill={c} fillOpacity={r.fill ?? 0.07} stroke={C.ink} strokeOpacity={0.35} strokeWidth={4} />
              <circle cx={x} cy={y} r={rad} fill="none" stroke={c} strokeOpacity={0.85} strokeWidth={2.2} strokeDasharray={r.dash === false ? undefined : "10 8"} />
              {r.label ? <Txt x={lx} y={ly + 8} text={r.label} size={22} weight={400} fill={c} anchor={Math.cos(ang) < -0.2 ? "end" : Math.cos(ang) > 0.2 ? "start" : "middle"} opacity={edgeK(lx, ly, 0)} /> : null}
            </g>
          );
        })}
        {/* airfields */}
        {[...placeSet.airfields, ...placeSet.silentAirfields].map((a) => {
          const [x, y] = P(a.at);
          const named = placeSet.airfields.includes(a);
          const k = edgeK(x, y, named ? a.name.length * 12 : 0) * (cam.span < 7 ? 1 : 0);
          if (k <= 0) return null;
          return (
            <g key={a.id} opacity={k}>
              <g transform={`translate(${x} ${y}) rotate(-30)`}>
                <circle r={11} fill="rgba(30,27,24,0.35)" stroke={C.gold} strokeWidth={2} />
                <rect x={-14} y={-2.6} width={28} height={5.2} rx={1} fill={C.gold} />
              </g>
              {named ? <Txt x={x + (a.dx ?? 18)} y={y + (a.dy ?? 26)} text={a.name} size={21} weight={400} italic fill="#E8D9B4" anchor={a.anchor ?? "start"} /> : null}
            </g>
          );
        })}
        {/* towns */}
        {placeSet.towns.map((t) => {
          const [x, y] = P(t.at);
          const big = t.rank === 0;
          const sz = big ? 40 : t.rank === 1 ? 28 : 24;
          const k = edgeK(x, y, t.anchor === "end" ? 0 : t.name.length * sz * 0.56);
          if (k <= 0) return null;
          const isHL = highlight && Math.hypot(highlight.at[0] - t.at[0], highlight.at[1] - t.at[1]) < 0.02;
          return (
            <g key={t.id} opacity={k}>
              {isHL ? null : big ? (
                <>
                  <circle cx={x} cy={y} r={13} fill="none" stroke={C.paper} strokeWidth={2.5} />
                  <circle cx={x} cy={y} r={6} fill={C.paper} />
                </>
              ) : (
                <rect x={x - 5} y={y - 5} width={10} height={10} fill={C.paper} stroke={C.ink} strokeWidth={1.5} />
              )}
              {isHL ? null : (
                <Txt x={x + (t.dx ?? (big ? 22 : 14))} y={y + (t.dy ?? (big ? 13 : 9))} text={big ? t.name.toUpperCase() : t.name} size={sz} font={big ? fonts.title : fonts.body}
                  weight={big ? 700 : 600} spacing={big ? 3 : 0.5} anchor={t.anchor ?? "start"} />
              )}
            </g>
          );
        })}
        {extra ? extra(P, pxKm) : null}
        {/* routes */}
        {routes.map((r, i) => {
          const k = interpolate(s, [r.t0, r.t1], [0, 1], { ...CL, easing: Easing.inOut(Easing.quad) });
          const ko = r.out ? 1 - interpolate(s, r.out, [0, 1], CL) : 1;
          if (k <= 0 || ko <= 0) return null;
          const sp = r.pts.map(P);
          const full = r.smooth === false ? sp : catmull(sp);
          const p = cut(full, k);
          const c = tone(r.tone, "paper");
          const w = (r.width ?? 5) * Math.min(1.25, zw);
          const a = p[Math.max(0, p.length - 2)], b = p[p.length - 1];
          const ang = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
          const head = r.head !== false;
          const op = (r.opacity ?? 0.95) * ko;
          return (
            <g key={"rt" + i} opacity={op}>
              <path d={d(p)} fill="none" stroke={C.ink} strokeOpacity={0.45} strokeWidth={w + 4} strokeLinecap="round" strokeLinejoin="round" />
              <path d={d(p)} fill="none" stroke={c} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={r.dash ? `${w * 3} ${w * 2.4}` : undefined} />
              {head && p.length > 1 ? (
                <polygon points={`0,0 ${-w * 4.6},${-w * 2.1} ${-w * 3.6},0 ${-w * 4.6},${w * 2.1}`} transform={`translate(${b[0]} ${b[1]}) rotate(${ang})`} fill={c} stroke={C.ink} strokeOpacity={0.45} strokeWidth={1.5} />
              ) : null}
              {k < 1 ? <circle cx={b[0]} cy={b[1]} r={w * 2.2} fill={c} opacity={0.25} /> : null}
            </g>
          );
        })}
        {/* markers */}
        {markers.map((m, i) => {
          const k = at(m.t0 ?? 0, 0.45);
          if (k <= 0) return null;
          const [x, y] = P(m.at);
          const c = tone(m.tone, m.kind === "dot" || m.kind === "city" ? "paper" : "gold");
          const sz = m.size ?? 1;
          const pulse = m.pulse ? 1 + 0.12 * Math.sin(s * 3.2) : 1;
          const lab = m.label ? (
            <>
              <Txt x={x + (m.dx ?? 22)} y={y + (m.dy ?? -14)} text={m.label} size={m.kind === "city" ? 38 : 27} font={m.kind === "city" ? fonts.title : fonts.body} weight={m.kind === "city" ? 700 : 600} fill={c} anchor={m.anchor ?? "start"} spacing={m.kind === "city" ? 3 : 0} />
              {m.sub ? <Txt x={x + (m.dx ?? 22)} y={y + (m.dy ?? -14) + 28} text={m.sub} size={20} weight={400} fill={C.paper} anchor={m.anchor ?? "start"} opacity={0.9} /> : null}
            </>
          ) : null;
          return (
            <g key={"m" + i} opacity={k}>
              {m.kind === "base" ? (
                <g transform={`translate(${x} ${y}) scale(${sz})`}>
                  <rect x={-13} y={-13} width={26} height={26} fill="rgba(30,27,24,0.45)" stroke={c} strokeWidth={3} />
                  <circle r={4.5} fill={c} />
                </g>
              ) : m.kind === "airstrip" ? (
                <g transform={`translate(${x} ${y}) scale(${sz})`}>
                  <rect x={-11} y={-11} width={22} height={22} fill="rgba(30,27,24,0.45)" stroke={c} strokeWidth={3} transform="rotate(45)" />
                </g>
              ) : m.kind === "dot" || m.kind === "city" ? (
                <g>
                  <circle cx={x} cy={y} r={(m.kind === "city" ? 9 : 6) * sz} fill={c} stroke={C.ink} strokeWidth={1.5} />
                  {m.kind === "city" ? <circle cx={x} cy={y} r={19 * sz} fill="none" stroke={c} strokeOpacity={0.6} strokeWidth={2} /> : null}
                </g>
              ) : (
                <g>
                  <circle cx={x} cy={y} r={(12 + 12 * (1 - k)) * sz * pulse} fill="rgba(30,27,24,0.35)" stroke={c} strokeWidth={3} />
                  <circle cx={x} cy={y} r={4.5 * sz} fill={c} />
                </g>
              )}
              {lab}
            </g>
          );
        })}
        {/* free labels */}
        {labels.map((l, i) => {
          const k = at(l.t0 ?? 0, 0.5) * (l.t1 !== undefined ? 1 - at(l.t1, 0.5) : 1);
          if (k <= 0) return null;
          const [x, y] = P(l.at);
          return (
            <Txt key={"l" + i} x={x} y={y} text={l.caps ? l.text.toUpperCase() : l.text} size={l.size ?? 26} italic={l.italic} fill={tone(l.tone, "paper")} anchor={l.anchor ?? "start"}
              font={l.font === "title" ? fonts.title : fonts.body} weight={l.font === "title" ? 700 : l.italic ? 400 : 600} opacity={k} />
          );
        })}
        {/* the ONE red item */}
        {highlight
          ? (() => {
              const k = at(highlight.t0 ?? 0, 0.6);
              if (k <= 0) return null;
              const [x, y] = P(highlight.at);
              const pr = 1 + 0.08 * Math.sin(s * 2.6);
              return (
                <g opacity={k}>
                  {highlight.kind === "ring" ? (
                    <circle cx={x} cy={y} r={pxKm(highlight.km ?? 10)} fill={palette.red} fillOpacity={0.18} stroke={palette.red} strokeWidth={3.5} />
                  ) : (
                    <>
                      <circle cx={x} cy={y} r={(22 + 18 * (1 - k)) * pr} fill="none" stroke={C.paper} strokeOpacity={0.8} strokeWidth={2.5} />
                      <circle cx={x} cy={y} r={11} fill={palette.red} stroke={C.paper} strokeWidth={2.5} />
                    </>
                  )}
                  {highlight.label ? (
                    <Txt x={x + (highlight.dx ?? 32)} y={y + (highlight.dy ?? 12)} text={highlight.label} size={highlight.big ? 40 : 30} font={highlight.big ? fonts.title : fonts.body} weight={highlight.big ? 700 : 600} spacing={highlight.big ? 3 : 0} anchor={highlight.anchor ?? "start"} />
                  ) : null}
                </g>
              );
            })()
          : null}
      </svg>
    </div>
  );

  return (
    <AbsoluteFill style={{ background: "#2F465E", opacity: fade, overflow: "hidden" }}>
      {tilt > 0 ? (
        <AbsoluteFill style={{ perspective: 2200, perspectiveOrigin: "50% 30%" }}>
          <AbsoluteFill style={{ transform: `rotateX(${tilt}deg)`, transformOrigin: "50% 62%", transformStyle: "preserve-3d" }}>{sheet}</AbsoluteFill>
        </AbsoluteFill>
      ) : (
        sheet
      )}
      {/* vignette + film grain */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 62%, rgba(12,18,26,0.42) 100%)" }} />
      {grain > 0 ? (
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0, mixBlendMode: "overlay", opacity: grain * 4 }}>
          <filter id="wrmGrain">
            <feTurbulence type="fractalNoise" baseFrequency={0.85} numOctaves={2} seed={Math.floor(frame / 2) % 97} stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width={W} height={H} filter="url(#wrmGrain)" opacity={0.5} />
        </svg>
      ) : null}
      {/* side legend, top-left */}
      {legend && legend.length ? (
        <div style={{ position: "absolute", left: 40, top: 36, padding: "14px 20px 14px 16px", background: C.box, border: "1px solid rgba(201,164,92,0.45)", fontFamily: fonts.body, color: C.paper, fontSize: 24, lineHeight: 1.15 }}>
          {legendTitle ? <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 26, marginBottom: 8, letterSpacing: 1 }}>{legendTitle}</div> : null}
          {legend.map((r, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, marginTop: i ? 8 : 0 }}>
              <LegendSwatch row={r} />
              {r.text}
            </div>
          ))}
        </div>
      ) : null}
      {date ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 38, textAlign: "center", fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 5, color: C.paper }}>
          <span style={{ background: C.box, padding: "6px 18px" }}>{date}</span>
        </div>
      ) : null}
      <div style={{ position: "absolute", right: 40, bottom: 38, maxWidth: date ? 590 : 1100, textAlign: "right", fontFamily: fonts.body, fontSize: 18, lineHeight: 1.3, color: "rgba(242,232,213,0.92)", background: C.box, padding: "5px 12px" }}>
        {foot}
      </div>
    </AbsoluteFill>
  );
};
