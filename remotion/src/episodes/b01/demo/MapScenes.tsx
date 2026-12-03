// Điện Biên Phủ demo: animated map scenes (style B "war room" on grey relief).
// MapIndochina: Indochina, November 1953 → zoom to Điện Biên Phủ.
// MapSiege: the basin on the DEM hillshade, 13 March → 7 May 1954, date by date, with unit symbols, attack arrows,
//   river, Route 41, air bridge; ends framed exactly like the 3D terrain shot behind a soft round mask.
// MapForces: the two sides in numbers (dot grid), only figures that reach level C in sources.md (F4, F5).
// Photo card: NHHC NH 84043 (public domain, assets.csv). Strongpoint positions from dbp-geo.json (some low confidence);
// unit identities and sectors: sources.md F1–F3.
import React, { useMemo } from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import {
  Cam,
  CamKey,
  DateBox,
  FC,
  Footer,
  H,
  KX,
  LL,
  MapLabel,
  MovingArrow,
  Pin,
  SideLegend,
  DBP_SIDES,
  DBP_FLAG_NOTE,
  RasterCanvas,
  RasterLayer,
  W,
  arcRoute,
  camAt,
  camTransform,
  clamp,
  clampCamToBox,
  cream,
  dateAt,
  fcPath,
  glow,
  gold,
  project,
  slate,
  smoothRoute,
  useImages,
  useStaticJson,
} from "../../../components/battle3d/map/mapKit";
import {
  AIR_BRIDGE,
  AIRSTRIP,
  AIRSTRIP_LENGTH_LABEL,
  FR_UNITS,
  HQ,
  NAM_ROM,
  ROUTE_41,
  STRONGPOINTS,
  TOWN,
  VM_DIVISIONS,
  VM_SUPPLY_ROAD,
} from "../../../components/battle3d/map/dbpGeo";
import {
  AttackArrow,
  BurstIcon,
  ParachuteIcon,
  PlaneIcon,
  RangeRing,
  SupplyBikeIcon,
  UnitSymbol,
  alongRoute,
  routeD,
  trenchD,
} from "../../../components/battle3d/map/symbols";

export const MAP_INDOCHINA_FRAMES = 420;

const RELIEF_BBOX: [number, number, number, number] = [98, 8, 112, 24];
const DEM_BBOX: [number, number, number, number] = [102.88, 21.2, 103.15, 21.56];

const RELIEF_FILTER = "grayscale(1) brightness(0.78) contrast(1.12)";
const DEM_FILTER = "grayscale(1) brightness(0.86) contrast(1.08)";

type PlaceRow = { id: string; lon: number; lat: number };
type Places = { places: PlaceRow[] };

const fade = (f: number, a: number, b: number, from = 0, to = 1) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: Easing.inOut(Easing.quad) });

/** Faint lon/lat graticule in screen space (war-room look); fades away when zoomed in. */
const Graticule: React.FC<{ cam: Cam; opacity: number }> = ({ cam, opacity }) => {
  if (opacity <= 0) return null;
  const lines: React.ReactNode[] = [];
  for (let lon = 90; lon <= 120; lon += 2) {
    const p = project(cam, lon, 0);
    if (p.x < -10 || p.x > W + 10) continue;
    lines.push(<line key={`m${lon}`} x1={p.x} y1={0} x2={p.x} y2={H} />);
  }
  for (let lat = 0; lat <= 30; lat += 2) {
    const p = project(cam, 0, lat);
    if (p.y < -10 || p.y > H + 10) continue;
    lines.push(<line key={`p${lat}`} x1={0} y1={p.y} x2={W} y2={p.y} />);
  }
  return (
    <g stroke="#5A7896" strokeWidth={1} opacity={opacity * 0.22}>
      {lines}
    </g>
  );
};

// ============================================================== Scene 1: Indochina, November 1953

// Places shown in scene 1 (coordinates from public/battle3d/map/places.json; labels here).
const S1_PLACES: { id: string; label: string; dx: number; dy: number; anchor: "start" | "middle" | "end"; at: number }[] = [
  // `at` follows the pan north: each place fades in as it enters the frame
  { id: "saigon", label: "SAIGON", dx: 14, dy: 7, anchor: "start", at: 0.02 },
  { id: "hue", label: "HUẾ", dx: 14, dy: 7, anchor: "start", at: 0.07 },
  { id: "vientiane", label: "VIENTIANE", dx: -14, dy: 7, anchor: "end", at: 0.1 },
  { id: "luangprabang", label: "LUANG PRABANG", dx: 14, dy: 7, anchor: "start", at: 0.13 },
  { id: "haiphong", label: "HAIPHONG", dx: 14, dy: 7, anchor: "start", at: 0.16 },
  { id: "hanoi", label: "HANOI", dx: 0, dy: 30, anchor: "middle", at: 0.18 },
];

export const MapIndochina: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const D = Math.max(300, dur);
  const T = (x: number) => x * D;

  const json = useStaticJson<unknown>([
    "battle3d/map/land.geojson",
    "battle3d/map/coast.geojson",
    "battle3d/map/rivers.geojson",
    "battle3d/map/lakes.geojson",
    "battle3d/map/places.json",
  ]);
  const imgs = useImages(["battle3d/map/relief_indochina_2x.jpg", "battle3d/dem/dbp_hillshade_2048.png"]);

  const paths = useMemo(() => {
    if (!json) return null;
    const [land, coast, rivers, lakes] = json as FC[];
    const [w, s, e, n] = RELIEF_BBOX;
    const box = `M${w * KX} ${-n}L${e * KX} ${-n}L${e * KX} ${-s}L${w * KX} ${-s}Z`;
    return {
      sea: box + fcPath(land),
      coast: fcPath(coast),
      majorRivers: fcPath(rivers, (f) => f.properties.major === true),
      lakes: fcPath(lakes),
    };
  }, [json]);
  const places = useMemo(() => {
    if (!json) return null;
    const p = json[4] as Places;
    return Object.fromEntries(p.places.map((r) => [r.id, r])) as Record<string, PlaceRow>;
  }, [json]);

  const dbp = places?.dienbienphu ?? { lon: TOWN.lon, lat: TOWN.lat };
  // The relief and land data stop at RELIEF_BBOX (lon 98–112, lat 8–24), so the frame must never leave it:
  // instead of one wide shot (which showed empty dark bands at the sides), the camera opens on the south at the
  // widest scale that fits (s ≈ 148) and pans north up Indochina, then zooms to Điện Biên Phủ.
  const keys: CamKey[] = [
    { f: 0, lon: 105.0, lat: 12.3, s: 160 },
    { f: T(0.2), lon: 104.9, lat: 18.7, s: 165 },
    { f: T(0.4), lon: 104.3, lat: 20.25, s: 190 },
    { f: T(0.66), lon: 104.1, lat: 20.55, s: 212 },
    // ends on the valley with the DEM hillshade filling the frame (s ≥ 7640 for its 0.27° width), so the zoom
    // never stops on a small DEM rectangle inside the coarse relief
    // centre kept at lon 103.015 (the only longitudes where a 1920-px frame at this scale stays inside the DEM)
    { f: D - 1, lon: 103.015, lat: dbp.lat, s: 7800 },
  ];
  const cam = clampCamToBox(camAt(keys, frame), RELIEF_BBOX);

  if (!paths || !places || !imgs) return <AbsoluteFill style={{ background: palette.night }} />;

  const demIn = fade(frame, T(0.8), T(0.97));
  const layers: RasterLayer[] = [
    // no feather: the camera stays inside RELIEF_BBOX, so the relief always reaches every frame edge
    { img: imgs[0], bbox: RELIEF_BBOX, alpha: 1, filter: RELIEF_FILTER },
    // wide soft edge while the DEM is smaller than the frame, none once it fills it (edges then lie outside)
    { img: imgs[1], bbox: DEM_BBOX, alpha: demIn, filter: DEM_FILTER, feather: 0.07 * (1 - fade(cam.s, 3500, 7600)) },
  ];

  const baseIn = fade(frame, 0, 18);
  const othersOut = 1 - fade(frame, T(0.72), T(0.8));
  const routesOut = 1 - fade(frame, T(0.8), T(0.9));
  const grat = baseIn * (1 - fade(cam.s, 220, 500));

  const pd = project(cam, dbp.lon, dbp.lat);

  // air bridge Gia Lâm (Hanoi) → Điện Biên Phủ, slight arc to the north
  const air = arcRoute(AIR_BRIDGE.from, AIR_BRIDGE.to, -0.06);
  const airT = fade(frame, T(0.36), T(0.52));
  const roadT = fade(frame, T(0.44), T(0.66));
  const mid = project(cam, air[30][0], air[30][1]);
  const date = dateAt(
    [
      [0, "NOVEMBER 1953"],
      [T(0.44), "LATE 1953 – EARLY 1954"],
    ],
    frame,
  );


  const dbpK = fade(frame, T(0.21), T(0.21) + 10);
  const pulse = frame >= T(0.21) ? ((frame - T(0.21)) % 40) / 40 : undefined;

  // Flags: the ONLY time in the demo (first map with both sides). ~4.5 s in the legend, then colour swatches only.
  // The two flags count as the frame's red, so the Điện Biên Phủ pin stays cream until they are gone and only
  // turns red for the zoom into the valley (review 3, item 1).
  const legendIn = T(0.4);
  const flagK = fade(frame, legendIn, legendIn + 12) * (1 - fade(frame, legendIn + 135, legendIn + 150));
  const flagsDone = frame >= legendIn + 150;
  let reds = 0;
  if (flagK > 0.02) reds++;
  const pinRed = flagsDone && dbpK > 0;
  if (pinRed) reds++;
  if (reds > 1) console.warn(`MapIndochina frame ${frame}: ${reds} red elements`);

  const vmLabel = project(cam, 104.05, 20.82);

  return (
    <AbsoluteFill style={{ background: palette.night }}>
      <AbsoluteFill style={{ opacity: baseIn }}>
        <RasterCanvas cam={cam} layers={layers} wash={0.32} />
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        <g transform={camTransform(cam)} opacity={baseIn}>
          <path d={paths.sea} fill={palette.night} fillRule="evenodd" />
          <path d={paths.lakes} fill={palette.night} opacity={0.8} />
          <path d={paths.majorRivers} fill="none" stroke="#8FA6B8" strokeWidth={1.6} opacity={0.55} vectorEffect="non-scaling-stroke" />
          <path d={paths.coast} fill="none" stroke={cream} strokeWidth={1.2} opacity={0.45} vectorEffect="non-scaling-stroke" />
        </g>
        <Graticule cam={cam} opacity={grat} />

        {/* routes */}
        <MovingArrow cam={cam} route={air} t={airT} color={glow} width={4} dashed opacity={routesOut} head={20} />
        <MovingArrow cam={cam} route={smoothRoute(VM_SUPPLY_ROAD, 18)} t={roadT} color={gold} width={6} opacity={routesOut} />
        <MapLabel x={mid.x} y={mid.y - 22} text="FRENCH UNION AIR BRIDGE FROM HANOI" size={17} color={glow} anchor="middle" opacity={airT > 0.3 ? routesOut * fade(airT, 0.3, 0.6) * (1 - fade(roadT, 0.15, 0.3)) : 0} />
        {/* the legend already names the side: the road label only says what the line is */}
        <MapLabel x={vmLabel.x} y={vmLabel.y} text="SUPPLY ROAD (APPROXIMATE)" size={19} color={gold} anchor="middle" opacity={routesOut * fade(roadT, 0.5, 0.8)} />

        {/* places */}
        {S1_PLACES.map((p) => {
          const row = places[p.id];
          const q = project(cam, row.lon, row.lat);
          const k = fade(frame, T(p.at), T(p.at) + 10) * othersOut;
          return (
            <g key={p.id}>
              <Pin x={q.x} y={q.y} r={6} opacity={k} />
              <MapLabel x={q.x + p.dx} y={q.y + p.dy} text={p.label} size={20} anchor={p.anchor} opacity={k} />
            </g>
          );
        })}
        <Pin x={pd.x} y={pd.y} r={8} fill={pinRed ? palette.red : cream} opacity={dbpK} pulse={pulse} />
        <MapLabel x={pd.x - 16} y={pd.y - 16} text="ĐIỆN BIÊN PHỦ" size={26} anchor="end" opacity={dbpK} weight={600} />

      </svg>
      <SideLegend sides={DBP_SIDES} opacity={fade(frame, T(0.4), T(0.48)) * routesOut} flagK={flagK} flagNote={DBP_FLAG_NOTE} />
      <DateBox text={date.text} flip={date.flip} opacity={baseIn} />
      <Footer opacity={baseIn} />
    </AbsoluteFill>
  );
};

// ============================================================== Scene 2: the siege, 13 March – 7 May 1954

const KM_PER_DEG_LAT = 110.574;

/** Wobbly ellipse in screen space (radii in km), for the encirclement band. */
const ringPath = (cam: Cam, lon: number, lat: number, rxKm: number, ryKm: number, seed: number) => {
  const pxKm = cam.s / KM_PER_DEG_LAT;
  const c = project(cam, lon, lat);
  const n = 96;
  let d = "";
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const wob = 1 + 0.06 * Math.sin(a * 3 + seed) + 0.035 * Math.sin(a * 7 + seed * 2.3);
    const x = c.x + Math.cos(a) * rxKm * pxKm * wob;
    const y = c.y + Math.sin(a) * ryKm * pxKm * wob;
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d + "Z";
};

type SpState = "held" | "contested" | "fallen";

const MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY"];
const dayText = (d: Date) => `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} 1954`;

/**
 * Date steps that tick day by day: between two dated moments the box counts through every day in the last
 * `tick` frames before the next moment (a quick flip-through), then holds.
 */
const tickingDates = (keys: { f: number; day?: [number, number]; text?: string }[], tick: number): [number, string][] => {
  const out: [number, string][] = [];
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    const prev = keys[i - 1];
    if (k.day && prev?.day) {
      const a = Date.UTC(1954, prev.day[1] - 1, prev.day[0]);
      const b = Date.UTC(1954, k.day[1] - 1, k.day[0]);
      const n = Math.round((b - a) / 86400000);
      for (let j = 1; j < n; j++) {
        const f = k.f - tick + (tick * (j - 1)) / Math.max(1, n - 1);
        out.push([Math.max(prev.f + 1, Math.round(f)), dayText(new Date(a + j * 86400000))]);
      }
    }
    out.push([k.f, k.text ?? (k.day ? dayText(new Date(Date.UTC(1954, k.day[1] - 1, k.day[0]))) : "")]);
  }
  return out;
};

// Siege map timing in seconds of the main body (the last 60 frames are the hand-off to the 3D shot).
// Tightened 1/12/2026 (review 2, item 10): the narration covers only ~1.5–12.5 s, so the body is 22.5 s
// instead of 33 s. Set-up in ~3.4 s, then one dated step every ~1.5–2 s. The first two steps follow the voice line
// ("On 13 March 1954, the attack begins at Béatrice. Gabrielle falls two days later.", from 1.5 s).
const SIEGE_BODY_S = 22.5;
export const MAP_SIEGE_FRAMES = Math.round(SIEGE_BODY_S * 30) + 60; // 735 frames = 24.5 s

/** Event times in seconds of the body (= seconds from scene start when the scene runs MAP_SIEGE_FRAMES at 30 fps). */
const EV = {
  river: [0.1, 1.2],
  strip: [0.3, 0.9],
  road: [0.5, 1.5],
  sp0: 0.8,
  units: 1.6,
  air: [1.8, 2.8],
  vm: 2.2,
  mar13: 3.4,
  mar15: 6.2,
  mar17: 7.9,
  mar28: 9.6,
  mar30: 11.3,
  apr18: 13.4,
  apr23: 15.0,
  may1: 16.6,
  may6: 18.1,
  may7: 19.5,
  may8: 20.9,
} as const;
const PIN_STEP = 0.15; // s between strongpoint pins

const bodyToScene = (sec: number) => Number(((sec / SIEGE_BODY_S) * (MAP_SIEGE_FRAMES - 60) / 30).toFixed(2));
/**
 * Seconds from scene start of each dated step, for the sound sheet (sound.tsx), in this order:
 * 13 Mar, 15 Mar, 17 Mar, 28 Mar, 30 Mar, 18 Apr, 23 Apr, 1 May, 6 May, 7 May, night 7–8 May.
 */
export const SIEGE_EVENT_TIMES: number[] = (
  ["mar13", "mar15", "mar17", "mar28", "mar30", "apr18", "apr23", "may1", "may6", "may7", "may8"] as const
).map((k) => bodyToScene(EV[k]));
/** Seconds from scene start when each strongpoint pin pops in (one per STRONGPOINTS group, in order). */
export const SIEGE_PIN_TIMES: number[] = STRONGPOINTS.map((_, i) => bodyToScene(EV.sp0 + i * PIN_STEP));

const sp = (id: string) => {
  const g = STRONGPOINTS.find((s) => s.id === id);
  if (!g) throw new Error(`strongpoint ${id}`);
  return g;
};
const member = (id: string) => {
  for (const g of STRONGPOINTS) for (const m of g.members) if (m.id === id) return m;
  throw new Error(`member ${id}`);
};
const div = (id: string) => {
  const d = VM_DIVISIONS.find((v) => v.id === id);
  if (!d) throw new Error(`division ${id}`);
  return d;
};
const ll = (p: { lon: number; lat: number }): LL => [p.lon, p.lat];

// Attack arrows: [start s, draw s, red until s, from, to, lift]. Red only while that attack is narrated.
type Attack = { at: number; draw: number; redTo: number; from: LL; to: LL; lift: number; fadeAt?: number };

export const MapSiege: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const D = Math.max(300, dur);
  const F = D - 60; // final 60 frames: settle on the 3D-shot framing, soft round mask
  const S = (sec: number) => (sec / SIEGE_BODY_S) * F; // seconds of the body → frames
  const fs = (a: number, b: number) => fade(frame, S(a), S(b));

  const imgs = useImages(["battle3d/map/relief_indochina_2x.jpg", "battle3d/dem/dbp_hillshade_2048.png"]);
  if (!imgs) return <AbsoluteFill style={{ background: palette.night }} />;

  // exact final framing: DEM latitude span 21.2995–21.4705 fills 1080 px, centred on lon 103.017, lat 21.385
  const FINAL: Cam = { lon: TOWN.lon, lat: TOWN.lat, s: H / (21.4705 - 21.2995) };
  const ev = EV;
  // Body keys stay at s ≥ 7700 so the DEM (lon 102.88–103.15) always covers the full frame width.
  const keys: CamKey[] = [
    { f: 0, lon: 103.01, lat: 21.375, s: 8200 },
    { f: S(ev.units), lon: 103.01, lat: 21.374, s: 8500 },
    { f: S(ev.vm + 0.4), lon: 103.012, lat: 21.378, s: 8200 }, // Isabelle stays clear of the date box
    { f: S(ev.mar13 + 0.6), lon: 103.028, lat: 21.41, s: 12500 }, // Béatrice, Gabrielle
    { f: S(ev.mar15 - 0.1), lon: 103.02, lat: 21.411, s: 12500 },
    { f: S(ev.mar17 - 0.2), lon: 103.002, lat: 21.399, s: 13500 }, // Anne-Marie
    { f: S(ev.mar28 - 0.2), lon: 103.004, lat: 21.389, s: 14000 }, // airstrip
    { f: S(ev.mar30 - 0.2), lon: 103.026, lat: 21.394, s: 13500 }, // Dominique, Éliane
    { f: S(ev.apr18 - 0.6), lon: 103.022, lat: 21.39, s: 13000 },
    { f: S(ev.apr18 + 0.1), lon: 102.996, lat: 21.392, s: 13500 }, // Huguette
    { f: S(ev.apr23 + 0.6), lon: 102.998, lat: 21.391, s: 13000 },
    // whole camp incl. Isabelle: held with a slow push so Isabelle stays above the date box and 308 clear of the legend
    { f: S(ev.may1 + 0.2), lon: 103.004, lat: 21.371, s: 8400 },
    { f: S(ev.may1 + 0.75), lon: 103.006, lat: 21.372, s: 8650 },
    { f: S(ev.may6 - 0.2), lon: 103.02, lat: 21.385, s: 13000 }, // Éliane 2
    { f: S(ev.may7 + 0.1), lon: 103.015, lat: 21.384, s: 11500 },
    { f: S(ev.may8 + 0.1), lon: 103.0, lat: 21.343, s: 11500 }, // Isabelle
    { f: F, lon: 103.014, lat: 21.378, s: 7800 },
    { f: D - 1, ...FINAL },
  ];
  const cam = camAt(keys, frame);
  const P = (p: { lon: number; lat: number }) => project(cam, p.lon, p.lat);
  const pxKm = cam.s / KM_PER_DEG_LAT;

  // end: overlays fade, the night wash goes, the hillshade goes back to plain grey, a soft round mask closes in
  const endK = fade(frame, F, D - 6);
  const overlay = 1 - fade(frame, F, F + 30);
  const baseIn = fade(frame, 0, 15);
  const maskK = interpolate(frame, [F + 10, D - 1], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const r0 = 1500 - (1500 - 430) * maskK;
  const r1 = 1900 - (1900 - 900) * maskK;
  const mask = maskK > 0 ? `radial-gradient(circle at 50% 50%, #000 ${r0}px, rgba(0,0,0,0) ${r1}px)` : undefined;

  const layers: RasterLayer[] = [
    // Natural Earth relief underneath, toned to the hillshade, so no dark band can show at the frame edges
    { img: imgs[0], bbox: RELIEF_BBOX, alpha: 1, filter: `grayscale(1) brightness(${0.72 + 0.2 * endK}) contrast(0.9) blur(3px)` },
    {
      img: imgs[1],
      bbox: DEM_BBOX,
      alpha: 1,
      filter: endK >= 1 ? "none" : `grayscale(1) brightness(${0.86 + 0.14 * endK}) contrast(${1.08 - 0.08 * endK})`,
      feather: 0.012,
    },
  ];

  // ---------------------------------------------------------------- events (EV, above)


  const d312 = div("312"), d316 = div("316"), d308 = div("308"), d304 = div("304"), d351 = div("351");
  const attacks: Attack[] = [
    { at: ev.mar13, draw: 1.2, redTo: ev.mar13 + 1.6, from: ll(d312), to: ll(sp("beatrice")), lift: 0.12, fadeAt: ev.mar28 },
    { at: ev.mar15, draw: 1.0, redTo: ev.mar15 + 1.6, from: ll(d312), to: ll(sp("gabrielle")), lift: 0.22, fadeAt: ev.mar28 },
    { at: ev.mar30, draw: 0.8, redTo: ev.mar30 + 1.0, from: ll(d312), to: ll(member("d2")), lift: 0.12, fadeAt: ev.apr18 },
    { at: ev.mar30 + 1.0, draw: 0.8, redTo: ev.mar30 + 2.0, from: ll(d316), to: ll(member("e1")), lift: -0.12, fadeAt: ev.apr18 },
    // lifts chosen so arrow heads land beside the strongpoint labels, not on them (308 → h1 comes in from the north,
    // 308 → h3 from the south-west, 316 → e2 from the south-east)
    { at: ev.apr23 - 0.2, draw: 0.8, redTo: ev.apr23 + 1.0, from: ll(d308), to: ll(member("h1")), lift: 0.55, fadeAt: ev.may1 },
    { at: ev.may1, draw: 0.8, redTo: 0, from: ll(d312), to: ll(member("d3")), lift: 0.15, fadeAt: ev.may8 },
    { at: ev.may1 + 0.1, draw: 0.8, redTo: 0, from: ll(d316), to: ll(member("e2")), lift: 0.3, fadeAt: ev.may8 },
    { at: ev.may1 + 0.2, draw: 0.8, redTo: 0, from: ll(d308), to: ll(member("h3")), lift: -0.4, fadeAt: ev.may8 },
    { at: ev.may8, draw: 0.7, redTo: ev.may8 + 1.1, from: ll(d304), to: ll(sp("isabelle")), lift: 0.15 },
  ];

  // when does each member fall / each group come under attack (seconds)
  const fallS: Record<string, number> = {
    beatrice: ev.mar13 + 1.2,
    gabrielle: ev.mar15 + 1.2,
    am12: ev.mar17 + 0.7,
    d2: ev.mar30 + 0.8,
    d1: ev.mar30 + 1.0,
    e1: ev.mar30 + 1.8,
    h6: ev.apr18 + 0.4,
    h1: ev.apr23 + 0.8,
    e2: ev.may7,
    claudine: ev.may7 + 0.4,
    isabelle: ev.may8 + 0.8,
  };
  ["d3", "d5", "e4", "e10", "h2", "h3", "h4", "h5", "h7"].forEach((id, j) => (fallS[id] = ev.may7 + 0.15 + j * 0.06));
  const contestS: Record<string, number> = { dominique: ev.mar30, eliane: ev.mar30 + 1.0, huguette: ev.apr18, claudine: ev.may1, isabelle: ev.may1 };
  const isFallen = (id: string) => fallS[id] !== undefined && frame >= S(fallS[id]);

  // the date box ticks day by day between the narrated dates
  const dates = tickingDates(
    [
      { f: 0, text: "EARLY MARCH 1954" },
      { f: S(ev.mar13), day: [13, 3] },
      { f: S(ev.mar15), day: [15, 3] },
      { f: S(ev.mar17), day: [17, 3] },
      { f: S(ev.mar28), day: [28, 3] },
      { f: S(ev.mar30), day: [30, 3] },
      { f: S(ev.apr18), day: [18, 4] },
      { f: S(ev.apr23), day: [23, 4] },
      { f: S(ev.may1), day: [1, 5] },
      { f: S(ev.may6), day: [6, 5] },
      { f: S(ev.may7), day: [7, 5] },
      { f: S(ev.may8), text: "NIGHT OF 7–8 MAY 1954" },
    ],
    S(0.45),
  );
  const date = dateAt(dates, frame);
  const day = Math.round((Date.UTC(1954, 4, 7) - Date.UTC(1954, 2, 13)) / 86400000) + 1; // 56 days, 13 March – 7 May inclusive

  // ---------------------------------------------------------------- geometry
  const river = NAM_ROM as LL[];
  const riverT = fs(ev.river[0], ev.river[1]);
  const road = smoothRoute(ROUTE_41 as LL[], 10);
  const roadT = fs(ev.road[0], ev.road[1]);
  const a1 = project(cam, AIRSTRIP.a[0], AIRSTRIP.a[1]);
  const a2 = project(cam, AIRSTRIP.b[0], AIRSTRIP.b[1]);
  const stripK = fs(ev.strip[0], ev.strip[1]) * overlay;
  const stripMid = { x: (a1.x + a2.x) / 2, y: (a1.y + a2.y) / 2 };
  const hq = P(HQ);

  // the air bridge enters from the east (towards Hanoi) and ends at the airstrip; after 28 March: parachutes only
  const airRoute: LL[] = arcRoute([103.2, 21.36], [(AIRSTRIP.a[0] + AIRSTRIP.b[0]) / 2 + 0.002, (AIRSTRIP.a[1] + AIRSTRIP.b[1]) / 2], 0.1, 40);
  const airT = fs(ev.air[0], ev.air[1]);
  const airOut = 1 - fs(ev.mar28 + 0.5, ev.mar28 + 1.1);
  const planeT = ((frame - S(ev.air[1])) / S(2.6)) % 1;
  const plane = alongRoute(cam, airRoute, planeT);
  const chuteK = fs(ev.mar28 + 0.7, ev.mar28 + 1.3) * (1 - fs(ev.apr18 - 0.4, ev.apr18 + 0.2));

  // encirclement band (schematic), centred on the main camp; Isabelle gets its own ring once cut off
  const ringK = fs(ev.vm + 0.3, ev.vm + 1.0) * overlay;
  const u = fs(ev.vm + 1, SIEGE_BODY_S - 0.5);
  const rx = 4.6 + (1.7 - 4.6) * u;
  const ry = 6.9 + (1.6 - 6.9) * u;
  const ring = ringPath(cam, 103.009, 21.384, rx, ry, 1.3);
  const isa = sp("isabelle");
  const isaK = fs(ev.mar30, ev.mar30 + 1) * overlay;
  const isaR = 1.4 + (0.75 - 1.4) * fs(ev.mar30, SIEGE_BODY_S - 0.5);
  const isaRing = ringPath(cam, isa.lon, isa.lat, isaR, isaR, 4.1);
  const band = 1.0 * pxKm;
  // control-zone tint (competitor study 2/12/2026): from late March, the ground outside the shrinking perimeter is
  // tinted Việt Minh gold (15 → 22 %); the French-held area inside the rings stays clear. Drawn under the river,
  // roads, symbols and labels so it never hides them.
  const tintK = fs(ev.mar28 - 0.3, ev.mar30 + 0.5) * overlay;
  const tintA = 0.15 + 0.07 * fs(ev.mar30, ev.may7);

  // side labels next to each block of forces, the first time it appears (~3 s), geo-anchored in open ground
  const frBlockK = fs(ev.units + 0.1, ev.units + 0.5) * (1 - fs(ev.units + 2.9, ev.units + 3.3)) * overlay;
  const vmBlockK = fs(ev.vm + 0.5, ev.vm + 0.9) * (1 - fs(ev.vm + 3.3, ev.vm + 3.7)) * overlay;

  // no flags here: they are shown once, in MapIndochina (review 3, item 1); the legend keeps the colour swatches
  // airstrip length: shown before the strongpoint labels around the strip pop in, well left of them
  const numK = fs(ev.strip[0] + 0.1, ev.strip[1]) * (1 - fs(ev.sp0 + 0.5, ev.sp0 + 0.8)) * overlay;
  const num = { x: Math.min(stripMid.x - 330, W - 260), y: stripMid.y + 10 };

  // red bookkeeping: at most one red element per frame (asserted below in dev builds)
  let reds = 0;
  const red = (on: boolean) => {
    if (on) reds++;
    return on;
  };

  const sec = (frame / F) * SIEGE_BODY_S;
  const inWin = (a: number, b: number) => sec >= a && sec < b;

  const labelK = (a: number, b: number) => fs(a, a + 0.5) * (1 - fs(b, b + 0.5)) * overlay;

  const bike = alongRoute(cam, road, (((frame - S(ev.vm + 0.3)) / S(4)) % 1) * 0.55);

  const svgOverlays = (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
      {/* Việt Minh-held ground outside the perimeter (under everything else) */}
      {tintK > 0 ? (
        <g>
          <defs>
            <mask id="vm-zone" maskUnits="userSpaceOnUse" x={0} y={0} width={W} height={H}>
              <rect x={0} y={0} width={W} height={H} fill="#fff" />
              <path d={ring} fill="#000" />
              <path d={isaRing} fill="#000" opacity={isaK} />
            </mask>
          </defs>
          <rect x={0} y={0} width={W} height={H} fill={gold} opacity={tintA * tintK} mask="url(#vm-zone)" />
        </g>
      ) : null}

      {/* river Nậm Rốm */}
      <g opacity={overlay}>
        <path d={routeD(cam, river, riverT)} fill="none" stroke={palette.night} strokeOpacity={0.5} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
        <path d={routeD(cam, river, riverT)} fill="none" stroke="#8FB6D0" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
      </g>
      {/* Route 41 (schematic) */}
      <g opacity={overlay}>
        <path d={routeD(cam, road, roadT)} fill="none" stroke={palette.night} strokeOpacity={0.55} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
        <path d={routeD(cam, road, roadT)} fill="none" stroke={cream} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" opacity={0.75} />
        <path d={routeD(cam, road, roadT)} fill="none" stroke={palette.night} strokeWidth={1.4} strokeDasharray="9 7" opacity={0.7} />
      </g>

      {/* encirclement */}
      <g opacity={ringK}>
        <path d={ring} fill="none" stroke={gold} strokeWidth={band} opacity={0.13} strokeLinejoin="round" />
        <path d={ring} fill="none" stroke={gold} strokeWidth={2} opacity={0.75} />
      </g>
      <g opacity={isaK}>
        <path d={isaRing} fill="none" stroke={gold} strokeWidth={0.6 * pxKm} opacity={0.2} />
        <path d={isaRing} fill="none" stroke={gold} strokeWidth={2} opacity={0.75} />
      </g>

      {/* trenches across the airstrip (April) */}
      {(() => {
        const k = fs(ev.apr18 - 0.3, ev.apr18 + 0.9);
        if (k <= 0) return null;
        const o = overlay * (1 - fs(ev.may1 + 0.6, ev.may1 + 1.2));
        const lines: [LL, LL][] = [
          [[102.984, 21.392], [103.0045, 21.3895]],
          [[102.986, 21.383], [103.0035, 21.385]],
          [[102.992, 21.4], [103.0035, 21.3925]],
        ];
        return (
          <g opacity={o}>
            {lines.map(([pa, pb], i) => {
              const A = project(cam, pa[0], pa[1]);
              const B = project(cam, pb[0], pb[1]);
              const d = trenchD(A, B, 13, 5, Math.min(1, k * 1.3 - i * 0.15));
              return (
                <g key={i}>
                  <path d={d} fill="none" stroke={palette.night} strokeOpacity={0.6} strokeWidth={6} strokeLinejoin="round" />
                  <path d={d} fill="none" stroke={gold} strokeWidth={2.6} strokeLinejoin="round" />
                </g>
              );
            })}
          </g>
        );
      })()}

      {/* airstrip (1 150 m) */}
      {(() => {
        const lastLanding = red(inWin(ev.mar28, ev.mar28 + 1.3));
        const c = lastLanding ? palette.red : cream;
        return (
          <g opacity={stripK}>
            <line x1={a1.x} y1={a1.y} x2={a2.x} y2={a2.y} stroke={palette.night} strokeOpacity={0.6} strokeWidth={14} strokeLinecap="round" />
            <line x1={a1.x} y1={a1.y} x2={a2.x} y2={a2.y} stroke={c} strokeWidth={8} strokeLinecap="round" opacity={0.85} />
            <line x1={a1.x} y1={a1.y} x2={a2.x} y2={a2.y} stroke={palette.night} strokeWidth={1.5} strokeDasharray="7 7" opacity={0.7} />
          </g>
        );
      })()}

      {/* French air bridge from Hanoi */}
      <MovingArrow cam={cam} route={airRoute} t={airT} color={glow} width={4} dashed opacity={airOut * overlay} head={18} />
      {airT >= 1 && airOut > 0 ? (
        <PlaneIcon
          x={plane.x}
          y={plane.y}
          angle={plane.angle}
          size={50}
          // hidden while it crosses the bottom strip (date box, day counter, footer)
          opacity={airOut * overlay * Math.min(1, Math.sin(planeT * Math.PI) * 3) * (1 - interpolate(plane.y, [H - 150, H - 110], [0, 1], clamp))}
        />
      ) : null}

      {/* parachute supply over the central camp after the last landing */}
      {chuteK > 0
        ? [
            [103.0005, 21.393, 0],
            [103.0065, 21.3905, 0.35],
            [103.0045, 21.3835, 0.7],
            [102.9965, 21.3875, 0.2],
            [103.008, 21.3795, 0.55],
          ].map(([lo, la, ph], i) => {
            const cyc = ((frame / S(2.2) + ph) % 1);
            const p = project(cam, lo, la);
            return <ParachuteIcon key={i} x={p.x} y={p.y - 60 + cyc * 50} size={38} sway={Math.sin((frame / 12) + i) * 6} opacity={0.85 * chuteK * overlay * Math.min(1, Math.sin(cyc * Math.PI) * 2.5)} />;
          })
        : null}

      {/* 351 heavy division: artillery range ring around its sector (schematic, no range in km on screen) */}
      {(() => {
        const c = P(d351);
        const t = fs(ev.vm + 0.3, ev.vm + 1.3);
        const o = overlay * (1 - fs(ev.mar13 + 1.0, ev.mar13 + 1.8));
        return <RangeRing x={c.x} y={c.y} r={4.2 * pxKm} t={t} opacity={o} />;
      })()}

      {/* strongpoints: small dots for each member, one marker + label per group */}
      {STRONGPOINTS.map((g, i) => {
        const t0 = S(ev.sp0 + i * PIN_STEP);
        const k = interpolate(frame, [t0, t0 + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.back(2)) }) * overlay;
        if (k <= 0) return null;
        const allFallen = g.members.every((mm) => isFallen(mm.id));
        const lastFall = Math.max(...g.members.map((mm) => S(fallS[mm.id] ?? 0)));
        const st: SpState = allFallen ? "fallen" : contestS[g.id] !== undefined && frame >= S(contestS[g.id]) ? "contested" : "held";
        const gtr = allFallen ? fade(frame, lastFall, lastFall + 10) : 0;
        const q = project(cam, g.lon, g.lat);
        return (
          <g key={g.id} opacity={k}>
            {g.members.length > 1
              ? g.members.map((mm) => {
                  const p = project(cam, mm.lon, mm.lat);
                  const f = isFallen(mm.id);
                  return <circle key={mm.id} cx={p.x} cy={p.y} r={5} fill={f ? palette.night : slate} stroke={f ? gold : glow} strokeWidth={2} opacity={f ? 0.75 : 0.95} />;
                })
              : null}
            <g opacity={1 - 0.35 * gtr}>
              <circle
                cx={q.x}
                cy={q.y}
                r={10}
                fill={st === "fallen" ? palette.night : slate}
                stroke={st === "held" ? glow : gold}
                strokeWidth={3}
                strokeDasharray={st === "contested" ? "5 4" : undefined}
              />
              {st === "fallen" ? (
                <path d={`M${q.x - 4.5} ${q.y - 4.5}L${q.x + 4.5} ${q.y + 4.5}M${q.x + 4.5} ${q.y - 4.5}L${q.x - 4.5} ${q.y + 4.5}`} stroke={gold} strokeWidth={2.5} />
              ) : null}
              <MapLabel x={q.x + g.dx} y={q.y + g.dy} text={g.name} size={18} anchor={g.anchor} color={st === "fallen" ? gold : cream} />
            </g>
          </g>
        );
      })}

      {/* HQ (PC GONO) */}
      {(() => {
        const k = fs(ev.sp0 + 1.2, ev.sp0 + 1.5) * overlay;
        if (k <= 0) return null;
        const taken = red(inWin(ev.may7 + 0.3, ev.may7 + 1.0));
        const fallen = sec >= ev.may7 + 0.5;
        return (
          <g opacity={k}>
            <rect x={hq.x - 8} y={hq.y - 8} width={16} height={16} transform={`rotate(45 ${hq.x} ${hq.y})`} fill={taken ? palette.red : fallen ? palette.night : cream} stroke={fallen && !taken ? gold : palette.night} strokeWidth={2.5} />
            <MapLabel x={hq.x - 4} y={hq.y + 34} text="HQ" size={15} anchor="end" color={fallen ? gold : cream} opacity={labelK(ev.sp0 + 1.2, ev.may8)} />
          </g>
        );
      })()}

      {/* French Union units (sourced identities labelled; others unlabelled) */}
      {STRONGPOINTS.map((g, i) => {
        const named = FR_UNITS.find((uu) => uu.sp === g.id);
        const k = interpolate(frame, [S(ev.units + i * 0.08), S(ev.units + i * 0.08) + 8], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) * overlay;
        if (k <= 0) return null;
        const q = project(cam, g.lon, g.lat);
        const allFallen = g.members.every((mm) => isFallen(mm.id));
        const off: Record<string, [number, number]> = {
          huguette: [-100, -58], // above the label, left of the 308 → Huguette 1 arrow
          dominique: [6, -40],
          eliane: [100, -36], // above-right: the 316 arrow lands from the south-east, label on the right
          claudine: [-50, -6],
          isabelle: [0, -40],
        };
        const [dx, dy] = named ? [named.dx, named.dy] : off[g.id] ?? [0, -40];
        return (
          <UnitSymbol
            key={g.id}
            x={q.x + dx}
            y={q.y + dy}
            side="fr"
            size="battalion"
            w={named ? 40 : 30}
            label={named?.label}
            labelSide="above"
            labelSize={15}
            k={k}
            dim={allFallen ? 1 : 0}
          />
        );
      })}

      {/* Việt Minh divisions around the valley */}
      {VM_DIVISIONS.map((d, i) => {
        const k = interpolate(frame, [S(ev.vm + i * 0.12), S(ev.vm + i * 0.12) + 9], [0, 1], { ...clamp, easing: Easing.out(Easing.back(1.6)) }) * overlay;
        const q = P(d);
        return <UnitSymbol key={d.id} x={q.x} y={q.y} side="vm" kind={d.kind} size="division" w={56} label={d.label} labelSide={d.labelSide} labelSize={22} k={k} />;
      })}

      {/* side labels for the two blocks of forces (first appearance only) */}
      {(() => {
        const q = P({ lon: 102.985, lat: 21.372 });
        return <MapLabel x={q.x} y={q.y} text="FRENCH UNION GARRISON" size={21} anchor="end" color={glow} weight={700} opacity={frBlockK} />;
      })()}
      {(() => {
        const q = P(d351);
        return <MapLabel x={q.x - 60} y={q.y + 92} text="VIỆT MINH DIVISIONS" size={21} anchor="start" color={gold} weight={700} opacity={vmBlockK} />;
      })()}

      {/* supply bicycle on Route 41 (logistics icon) */}
      <SupplyBikeIcon x={bike.x} y={bike.y - 22} size={46} opacity={fs(ev.vm + 0.3, ev.vm + 0.8) * (1 - fs(ev.mar13 + 1.0, ev.mar13 + 1.6)) * overlay} />

      {/* attack arrows: red only while that attack is narrated */}
      {attacks.map((a, i) => {
        const t = interpolate(frame, [S(a.at), S(a.at + a.draw)], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
        if (t <= 0) return null;
        const isRed = red(inWin(a.at, a.redTo));
        const o = (a.fadeAt ? 1 - fs(a.fadeAt, a.fadeAt + 0.6) : 1) * overlay * (isRed ? 1 : 0.9);
        return <AttackArrow key={i} cam={cam} from={a.from} to={a.to} t={t} color={isRed ? palette.red : gold} lift={a.lift} width={isRed ? 10 : 8} opacity={o} stopKm={0.28} />;
      })}

      {/* Anne-Marie, 17 March: lost without an assault (both sides agree there was no fight; they differ on why) */}
      {(() => {
        if (!inWin(ev.mar17, ev.mar17 + 1.4)) return null;
        red(true);
        const q = P(sp("annemarie"));
        const ph = ((frame - S(ev.mar17)) % 22) / 22;
        return (
          <g>
            <circle cx={q.x} cy={q.y} r={16 + ph * 44} fill="none" stroke={palette.red} strokeWidth={5} opacity={1 - ph} />
            <circle cx={q.x} cy={q.y} r={11} fill={palette.red} stroke={palette.night} strokeWidth={2} />
          </g>
        );
      })()}

      {/* 6 May: the mine under Éliane 2 (A1) */}
      {(() => {
        const k = interpolate(frame, [S(ev.may6), S(ev.may6) + 5, S(ev.may6 + 0.9), S(ev.may6 + 1.2)], [0, 1, 1, 0], clamp) * overlay;
        if (k <= 0) return null;
        red(true);
        const q = P(member("e2"));
        const s = 1 + 0.12 * Math.sin((frame - S(ev.may6)) / 2.5);
        return <BurstIcon x={q.x} y={q.y} size={30 * s} opacity={k} />;
      })()}

      {/* ---------------- labels (small, uppercase, Inter) */}
      {(() => {
        const p = alongRoute(cam, river, 0.42);
        return <MapLabel x={p.x - 16} y={p.y + 6} text="NẬM RỐM RIVER" size={16} anchor="end" color="#A9C8DD" opacity={labelK(ev.river[1] - 0.4, ev.mar13 - 0.3)} />;
      })()}
      {(() => {
        const p = alongRoute(cam, road, 0.42);
        const q = alongRoute(cam, road, 0.5);
        return (
          <g>
            <MapLabel x={p.x + 8} y={p.y - 18} text="ROUTE 41" size={17} opacity={labelK(ev.road[1] - 0.4, ev.mar13 - 0.3)} />
            <MapLabel x={q.x + 30} y={q.y + 44} text="SUPPLY ROAD FROM TUẦN GIÁO" size={15} anchor="start" color={gold} opacity={labelK(ev.vm + 0.4, ev.mar13 + 0.2)} />
          </g>
        );
      })()}
      {(() => {
        const p = alongRoute(cam, airRoute, 0.5);
        return <MapLabel x={p.x} y={p.y - 26} text="AIR BRIDGE FROM HANOI" size={15} color={glow} anchor="middle" opacity={labelK(ev.air[0] + 0.5, ev.mar13 - 0.3)} />;
      })()}
      <MapLabel x={a1.x - 18} y={a1.y - 4} text="AIRSTRIP" size={14} anchor="end" opacity={labelK(ev.strip[1], ev.units + 0.3)} />
      {/* 28 → 30 March is only ~1.7 s: the two callouts stack instead of replacing each other */}
      <Callout from={stripMid} dx={-330} dy={190} text="LAST LANDING" color={cream} k={labelK(ev.mar28, ev.mar30 - 0.2)} />
      <Callout from={stripMid} dx={-330} dy={232} text="SUPPLY BY PARACHUTE ONLY" color={glow} k={labelK(ev.mar28 + 0.8, ev.mar30 + 0.3)} />
      <Callout from={stripMid} dx={-120} dy={250} text="TRENCHES ACROSS THE AIRSTRIP" color={gold} k={labelK(ev.apr18 + 0.3, ev.apr23 + 0.8)} />
      {(() => {
        const q = P(sp("annemarie"));
        return <MapLabel x={q.x - 22} y={q.y + 34} text="LOST WITHOUT A BATTLE" size={14} anchor="end" color={gold} opacity={labelK(ev.mar17 + 0.3, ev.mar28 - 0.3)} />;
      })()}
      {(() => {
        return <Callout from={P(member("e2"))} dx={200} dy={170} text="MINE UNDER ÉLIANE 2" color={cream} k={labelK(ev.may6 + 0.1, ev.may7 + 0.1)} />;
      })()}
      {(() => {
        const q = P(HQ);
        return <MapLabel x={q.x - 22} y={q.y - 18} text="HQ TAKEN" size={15} anchor="end" color={gold} opacity={labelK(ev.may7 + 0.5, ev.may8)} />;
      })()}
      {(() => {
        return <Callout from={P(isa)} dx={190} dy={-70} text="BREAK-OUT FAILS" color={gold} k={labelK(ev.may8 + 0.7, SIEGE_BODY_S + 5)} />;
      })()}

      {numK > 0 ? (
        <g opacity={numK}>
          <text
            x={num.x}
            y={num.y}
            textAnchor="end"
            fontFamily={fonts.title}
            fontWeight={900}
            fontSize={84}
            fill={cream}
            style={{ paintOrder: "stroke", stroke: palette.night, strokeWidth: 10, strokeOpacity: 0.7 }}
          >
            {AIRSTRIP_LENGTH_LABEL}
          </text>
          <MapLabel x={num.x} y={num.y + 34} text="AIRSTRIP, 1953" size={16} anchor="end" />
        </g>
      ) : null}
    </svg>
  );

  if (reds > 1) {
    // one red thing per frame (CLAUDE.md); a timing change made two overlap
    console.warn(`MapSiege frame ${frame}: ${reds} red elements`);
  }

  return (
    <AbsoluteFill style={{ background: palette.night, WebkitMaskImage: mask, maskImage: mask }}>
      <AbsoluteFill style={{ opacity: baseIn }}>
        <RasterCanvas cam={cam} layers={layers} wash={0.4 * (1 - endK)} />
      </AbsoluteFill>
      {svgOverlays}
      {/* corner legend: who is which colour; numbers show inside it while each side is introduced */}
      <SideLegend sides={DBP_SIDES} opacity={fs(ev.units - 0.4, ev.units) * overlay} />
      <DateBox text={date.text} flip={date.flip} opacity={baseIn * overlay} />
      <DayCounter
        k={fs(ev.mar13, ev.mar13 + 0.3) * overlay * (date.text.startsWith("NIGHT") ? 0 : 1)}
        n={Math.min(day, Math.max(1, Math.round((Date.parse(`1954-${pad(monthOf(date.text))}-${pad(dayOf(date.text))}T00:00:00Z`) - Date.UTC(1954, 2, 13)) / 86400000) + 1))}
      />
      <Footer opacity={baseIn * overlay} extra="Unit symbols: sector, not exact position" />
    </AbsoluteFill>
  );
};

/** Label placed away from a crowded point, joined by a thin leader line. */
const Callout: React.FC<{ from: { x: number; y: number }; dx: number; dy: number; text: string; color: string; k: number }> = ({ from, dx, dy, text, color, k }) => {
  if (k <= 0) return null;
  const x = from.x + dx;
  const y = from.y + dy;
  return (
    <g opacity={k}>
      <path d={`M${from.x} ${from.y}L${x + (dx < 0 ? 12 : -12)} ${y - 6}`} stroke={palette.night} strokeOpacity={0.6} strokeWidth={4} />
      <path d={`M${from.x} ${from.y}L${x + (dx < 0 ? 12 : -12)} ${y - 6}`} stroke={color} strokeWidth={1.6} />
      <circle cx={from.x} cy={from.y} r={3.5} fill={color} />
      <MapLabel x={x} y={y} text={text} size={17} anchor={dx < 0 ? "end" : "start"} color={color} />
    </g>
  );
};

const pad = (n: number) => String(n).padStart(2, "0");
const monthOf = (t: string) => {
  const i = MONTHS.findIndex((m) => t.includes(m));
  return i < 0 ? 5 : i + 1;
};
const dayOf = (t: string) => {
  const m = /^(\d+)\s/.exec(t);
  if (m) return Number(m[1]);
  return t.includes("7–8") ? 7 : 1;
};

/** "DAY 12" under the date box (typewriter face; ASCII only). */
const DayCounter: React.FC<{ k: number; n: number }> = ({ k, n }) =>
  k <= 0 || !Number.isFinite(n) ? null : (
    <div
      style={{
        // boxed and docked right of the date box, so map lines (air bridge) pass under it instead of through the text
        position: "absolute",
        left: "calc(50% + 236px)",
        bottom: 46,
        padding: "16px 18px 13px",
        background: "rgba(14,26,40,0.82)",
        border: "1.5px solid rgba(242,232,213,0.35)",
        fontFamily: fonts.typewriter,
        fontSize: 22,
        letterSpacing: 4,
        color: cream,
        opacity: 0.95 * k,
      }}
    >
      DAY {n} OF 56
    </div>
  );

// ============================================================== Scene 3: the two sides, in numbers

// Only numbers that reach level C in sources.md (F4, F5). Left out (not C): artillery pieces on either side,
// Việt Minh porters, casualties and prisoners. 1 dot = 500 men.
export const MAP_FORCES_FRAMES = 345;
const DOT_MEN = 500;
const FR_TOTAL = 15000; // "about 15,000" incl. reinforcements (F4)
const VM_MIN = 50000; // "more than 50,000" combat troops (F5)

const DotGrid: React.FC<{
  n: number;
  cols: number;
  x: number;
  y: number;
  gap: number;
  r: number;
  color: string;
  fill: string;
  t: number; // 0..1 how many are shown
  more?: number; // extra faded dots for "more than"
  moreK?: number;
}> = ({ n, cols, x, y, gap, r, color, fill, t, more = 0, moreK = 0 }) => {
  const shown = Math.min(n, Math.floor((n + 3) * t));
  const dots: React.ReactNode[] = [];
  for (let i = 0; i < n + more; i++) {
    const cx = x + (i % cols) * gap;
    const cy = y + Math.floor(i / cols) * gap;
    if (i < n) {
      if (i >= shown) continue;
      const pop = Math.min(1, ((n + 3) * t - i) / 3);
      dots.push(<circle key={i} cx={cx} cy={cy} r={r * (0.4 + 0.6 * pop)} fill={fill} stroke={color} strokeWidth={2} opacity={pop} />);
    } else {
      const j = i - n;
      const o = moreK * (1 - j / Math.max(1, more)) * 0.85;
      if (o <= 0.02) continue;
      dots.push(<circle key={i} cx={cx} cy={cy} r={r * 0.85} fill="none" stroke={color} strokeWidth={2} strokeDasharray="3 3" opacity={o} />);
    }
  }
  return <g>{dots}</g>;
};

export const MapForces: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const D = Math.max(240, dur);
  const T = (x: number) => x * D;

  const imgs = useImages(["battle3d/dem/dbp_hillshade_2048.png"]);
  if (!imgs) return <AbsoluteFill style={{ background: palette.night }} />;

  const baseIn = fade(frame, 0, 14);
  const frT = fade(frame, T(0.1), T(0.34));
  const vmT = fade(frame, T(0.36), T(0.7));
  const moreK = fade(frame, T(0.68), T(0.78));
  const noteK = fade(frame, T(0.76), T(0.84));
  const count = (t: number, total: number) => Math.round((total * t) / 500) * 500;

  const frN = FR_TOTAL / DOT_MEN; // 30
  const vmN = VM_MIN / DOT_MEN; // 100
  const cols = 10;
  const gap = 40;
  const r = 13;
  // left panel: French Union; right panel: Việt Minh. Grids top-aligned.
  const gy = 370;
  const lx = 330;
  const rx = 1150;

  const cam: Cam = { lon: 103.015, lat: 21.385, s: 8200 + frame * 3 };

  return (
    <AbsoluteFill style={{ background: palette.night }}>
      <AbsoluteFill style={{ opacity: baseIn * 0.55 }}>
        <RasterCanvas cam={cam} layers={[{ img: imgs[0], bbox: DEM_BBOX, alpha: 1, filter: "grayscale(1) brightness(0.7) blur(2px)", feather: 0.02 }]} wash={0.62} />
      </AbsoluteFill>
      <svg width={W} height={H} style={{ position: "absolute", inset: 0 }}>
        {/* divider */}
        <line x1={(lx + 9 * gap + rx) / 2} y1={150} x2={(lx + 9 * gap + rx) / 2} y2={930} stroke={cream} strokeOpacity={0.2 * baseIn} strokeWidth={2} />
        <DotGrid n={frN} cols={cols} x={lx} y={gy} gap={gap} r={r} color={glow} fill={slate} t={frT} />
        <DotGrid n={vmN} cols={cols} x={rx} y={gy} gap={gap} r={r} color={gold} fill={palette.night} t={vmT} more={20} moreK={moreK} />
      </svg>
      {/* headings */}
      <div style={{ position: "absolute", left: lx - r, top: 150, opacity: baseIn }}>
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 26, letterSpacing: 4, color: glow }}>FRENCH UNION</div>
        <div style={{ fontFamily: fonts.body, fontSize: 18, letterSpacing: 2, color: cream, opacity: 0.8, marginTop: 6 }}>GARRISON, INCLUDING REINFORCEMENTS</div>
      </div>
      <div style={{ position: "absolute", left: rx - r, top: 150, opacity: baseIn }}>
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 26, letterSpacing: 4, color: gold }}>VIỆT MINH</div>
        <div style={{ fontFamily: fonts.body, fontSize: 18, letterSpacing: 2, color: cream, opacity: 0.8, marginTop: 6 }}>COMBAT TROOPS AROUND THE VALLEY</div>
      </div>
      {/* big numbers */}
      <BigNumber x={lx - r} y={235} k={frT} text={`≈${count(frT, FR_TOTAL).toLocaleString("en-US")}`} color={cream} />
      <BigNumber x={rx - r} y={235} k={vmT} text={`${count(vmT, VM_MIN).toLocaleString("en-US")}${moreK > 0.5 ? "+" : ""}`} color={cream} />
      <div style={{ position: "absolute", left: lx - r, top: gy + 3 * gap + 6, opacity: frT, fontFamily: fonts.body, fontSize: 19, letterSpacing: 2, color: cream, lineHeight: 1.5 }}>
        12 INFANTRY BATTALIONS ON 13 MARCH
        <br />
        MORE FLOWN IN DURING THE SIEGE
      </div>
      <div style={{ position: "absolute", left: rx - r, top: gy + 12 * gap + 6, opacity: vmT, fontFamily: fonts.body, fontSize: 19, letterSpacing: 2, color: cream, lineHeight: 1.5 }}>
        DIVISIONS 304 · 308 · 312 · 316
        <br />
        AND THE 351ST HEAVY DIVISION
      </div>
      {/* key */}
      <div style={{ position: "absolute", left: lx - r, bottom: 48, opacity: noteK, display: "flex", alignItems: "center", gap: 12, fontFamily: fonts.body, fontSize: 18, color: cream }}>
        <svg width={26} height={26}>
          <circle cx={13} cy={13} r={10} fill="none" stroke={cream} strokeWidth={2} />
        </svg>
        <span style={{ letterSpacing: 2 }}>= {DOT_MEN} MEN · TOTALS ARE APPROXIMATE; SOURCES DIFFER</span>
      </div>
    </AbsoluteFill>
  );
};

const BigNumber: React.FC<{ x: number; y: number; k: number; text: string; color: string }> = ({ x, y, k, text, color }) =>
  k <= 0 ? null : (
    <div style={{ position: "absolute", left: x, top: y, opacity: Math.min(1, k * 3), fontFamily: fonts.title, fontWeight: 900, fontSize: 92, color, lineHeight: 1 }}>{text}</div>
  );
