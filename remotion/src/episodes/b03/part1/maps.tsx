// b03 Part 1 maps, all on the shared WarRoomMap (CLAUDE.md: no hand-drawn navy maps). 1954 rules (INBOX b03-part1 row):
// airfields={false} (the built-in list is 1972), hide the built-in "NORTH VIETNAM"/"SOUTH VIETNAM" names (anachronistic before
// 21/7/1954), East Sea / Hoàng Sa (Vietnam) / Trường Sa (Vietnam) stay (built-in NAMES). The ONE red thing = the line being told.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { WarRoomMap, type LonLat, type WarRoomMapProps, type LegendRow } from "../../../components/battle3d/map/warRoomMap";
import { NAM_ROM, STRONGPOINTS, AIRSTRIP, HQ, VM_SUPPLY_ROAD, ROUTE_41 } from "../../../components/battle3d/map/dbpGeo";
import { fonts, palette } from "../../../components/brand/theme";
import { smoothLoop, TRENCH_RING_PTS, VALLEY_CAM, Z_NORTH, Z_DELTA_HOLE, Z_CENTRE, Z_SOUTH } from "../lines";
export { VALLEY_CAM };

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const HIDE_1954 = ["NORTH VIETNAM", "SOUTH VIETNAM"];
export const RASTERS: WarRoomMapProps["rasters"] = [
  { file: "relief_nw.webp", bbox: [100.5, 18.0, 106.0, 22.6], spans: [0, 9], feather: [0.06, 0, 0.06, 0.07] },
  { file: "relief_dbp.webp", bbox: [102.86, 21.24, 103.17, 21.52], spans: [0, 0.9], feather: 0.08 },
];
const OSM_FOOT = "Schematic map · positions approximate · relief: Copernicus DEM · rivers © OpenStreetMap contributors";
const VM_GOLD = palette.gold;

/** base props for every 1954 map */
export const base1954 = (o: WarRoomMapProps = {}): WarRoomMapProps => ({
  airfields: false,
  rail: false,
  roads: false,
  rasters: RASTERS,
  ...o,
  hide: [...HIDE_1954, ...(o.hide ?? [])],
});

const LEG_SIDES: LegendRow[] = [
  { kind: "area", text: "VIỆT MINH · People's Army of Vietnam", tone: "gold" },
  { kind: "base", text: "FRENCH UNION FORCES", tone: "paper" },
];

// ---------------------------------------------------------------------------------------------- the valley (close)
export const VALLEY_WIDE = { lon: 103.012, lat: 21.38, span: 0.3 };
/** The siege trench ring, SCHEMATIC (the episode's first line; general background [N], positions not sourced). It closes
 *  around the central sector between the outer strongpoints and the centre; Isabelle in the south had its own ring. */
export const TRENCH_RING: LonLat[] = smoothLoop(TRENCH_RING_PTS);

type SpState = "held" | "fallen" | "red";
const SpDots: React.FC<{ P: (p: LonLat) => [number, number]; state: (id: string) => SpState; k: number; names?: (id: string) => number }> = ({ P, state, k, names }) => (
  <g opacity={k}>
    {STRONGPOINTS.flatMap((g) =>
      g.members.map((m) => {
        const [x, y] = P([m.lon, m.lat]);
        const st = state(m.id);
        const c = st === "red" ? palette.red : st === "fallen" ? VM_GOLD : palette.paper;
        return st === "fallen" ? (
          <circle key={m.id} cx={x} cy={y} r={9} fill={c} stroke="rgba(20,24,30,0.8)" strokeWidth={2} />
        ) : (
          <g key={m.id}>
            <rect x={x - 9} y={y - 9} width={18} height={18} fill="rgba(20,24,30,0.55)" stroke={c} strokeWidth={st === "red" ? 4 : 3} />
            <circle cx={x} cy={y} r={3} fill={c} />
          </g>
        );
      }),
    )}
    {names
      ? STRONGPOINTS.map((g) => {
          const o = names(g.id);
          if (o <= 0.01) return null;
          const [x, y] = P([g.lon, g.lat]);
          return (
            <text key={g.id} x={x + g.dx} y={y + g.dy} textAnchor={g.anchor} fill={palette.paper} fontFamily={fonts.body} fontWeight={600} fontSize={24}
              letterSpacing={2} opacity={o} stroke="rgba(20,24,30,0.72)" strokeWidth={5} paintOrder="stroke">{g.name}</text>
          );
        })
      : null}
  </g>
);

const pathD = (P: (p: LonLat) => [number, number], pts: LonLat[], k = 1, close = false) => {
  const xy = pts.map(P);
  if (k < 1) {
    const L: number[] = [0];
    for (let i = 1; i < xy.length; i++) L.push(L[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
    const tot = L[L.length - 1] * k;
    const out: [number, number][] = [xy[0]];
    for (let i = 1; i < xy.length; i++) {
      if (L[i] >= tot) {
        const u = (tot - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
        out.push([xy[i - 1][0] + (xy[i][0] - xy[i - 1][0]) * u, xy[i - 1][1] + (xy[i][1] - xy[i - 1][1]) * u]);
        return out.map(([x, y], i2) => `${i2 ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
      }
      out.push(xy[i]);
    }
  }
  return xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("") + (close ? "Z" : "");
};

/** Valley base layers: Nậm Rốm, airstrip, Route 41. */
const ValleyBase: React.FC<{ P: (p: LonLat) => [number, number]; px: (km: number) => number; k: number }> = ({ P, px, k }) => {
  const [ax, ay] = P(AIRSTRIP.a), [bx, by] = P(AIRSTRIP.b);
  const w = Math.max(6, px(0.06));
  return (
    <g opacity={k}>
      <path d={pathD(P, NAM_ROM)} fill="none" stroke="#7FA6C2" strokeWidth={Math.max(3, px(0.03))} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} />
      <path d={pathD(P, ROUTE_41)} fill="none" stroke="#E4DACA" strokeWidth={3} strokeDasharray="10 8" opacity={0.7} />
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#D8CDB8" strokeWidth={w} strokeLinecap="butt" opacity={0.85} />
      <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#4A4F52" strokeWidth={2} strokeDasharray="14 12" opacity={0.8} />
    </g>
  );
};

/** Line 4–6: the valley as a map (matches the 3D top-down frame), then the trench ring drawn in red (first line). */
export const MapValleyRing: React.FC<{ dur: number; ringAt: number; ringDraw?: number; fromTop?: boolean }> = ({ dur, ringAt, ringDraw = 2.4 }) => {
  const s = useCurrentFrame() / useVideoConfig().fps;
  const ringK = interpolate(s, [ringAt, ringAt + ringDraw], [0, 1], CL);
  return (
    <WarRoomMap
      {...base1954({ dur, cam: VALLEY_CAM, push: 0.1, fadeIn: 1, towns: false, footer: OSM_FOOT, date: "7 MAY 1954" })}
      legend={[...LEG_SIDES, ...(ringK > 0 ? [{ kind: "red" as const, text: "Siege trenches (schematic)" }] : [])]}
      extra={(P, px) => (
        <g>
          <ValleyBase P={P} px={px} k={1} />
          <SpDots P={P} k={interpolate(s, [0.2, 0.9], [0, 1], CL)} state={() => "held"} />
          {ringK > 0 ? (
            <path d={pathD(P, TRENCH_RING, ringK)} fill="none" stroke={palette.red} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round"
              strokeDasharray="22 6" />
          ) : null}
        </g>
      )}
    />
  );
};

// ---------------------------------------------------------------------------------------------- line 7: Hanoi → valley
/** Indochina pull-in to the north-west; distance arc "≈300 km, our calculation" (b01 sources R5: OSM-computed Gia Lâm →
 *  command post ≈301 km, not a source → labelled as our calculation). */
export const MapNorthwest: React.FC<{ dur: number; cues: { nw: number; laos: number; hanoi: number } }> = ({ dur, cues }) => {
  const hanoi: LonLat = [105.852, 21.028];
  const dbp: LonLat = [HQ.lon, HQ.lat];
  return (
    <WarRoomMap
      {...base1954({
        dur,
        cam: [
          { t: 0, lon: 105.2, lat: 17.2, span: 13 },
          { t: cues.nw + 0.4, lon: 104.3, lat: 20.6, span: 5.2 },
        ],
        push: 0,
        fadeIn: 1,
        towns: false,
        date: "NOVEMBER 1953",
      })}
      labels={[
        { at: [105.3, 20.35], text: "VIETNAM", caps: true, size: 30, t0: 0.3 },
        { at: [104.4, 21.55], text: "≈300 km, our calculation", size: 22, italic: true, t0: cues.hanoi + 0.6, tone: "paper" },
      ]}
      markers={[{ at: hanoi, kind: "city", label: "Hà Nội", t0: 0.2 }]}
      routes={[{ pts: [hanoi, [104.4, 21.35], dbp], t0: cues.hanoi, t1: cues.hanoi + 1.4, tone: "paper", dash: true, head: true }]}
      highlight={{ at: dbp, label: "Điện Biên Phủ", t0: cues.nw - 0.2, big: true }}
    />
  );
};

// ---------------------------------------------------------------------------------------------- line 12–13: supply route
// b01 sources R1 (level V): Khánh Khê (Lạng Sơn) → Thái Nguyên → Tuyên Quang (Bình Ca) → Yên Bái (Âu Lâu) → Lũng Lô pass →
// Cò Nòi (Route 41) → Sơn La → Tuần Giáo; R2: Tuần Giáo → valley, horse track ~100 km widened for trucks.
const P_LANGSON: LonLat = [106.761, 21.853];
const P_THAINGUYEN: LonLat = [105.848, 21.594];
const P_TUYENQUANG: LonLat = [105.214, 21.823];
const P_YENBAI: LonLat = VM_SUPPLY_ROAD[0];
const P_LUNGLO: LonLat = VM_SUPPLY_ROAD[1];
const P_TUANGIAO: LonLat = VM_SUPPLY_ROAD[4];
const P_DBP: LonLat = [103.0245, 21.4055];
export const ROUTE_EAST: LonLat[] = [P_LANGSON, [106.3, 21.75], P_THAINGUYEN, [105.5, 21.75], P_TUYENQUANG, [105.05, 21.8], P_YENBAI];
export const ROUTE_WEST: LonLat[] = [P_YENBAI, [104.85, 21.55], P_LUNGLO, [104.45, 21.2], VM_SUPPLY_ROAD[2], VM_SUPPLY_ROAD[3], [103.65, 21.47], P_TUANGIAO];
export const TRACK: LonLat[] = [P_TUANGIAO, [103.3, 21.55], [103.17, 21.47], [103.085, 21.43], P_DBP];

export const MapRoute: React.FC<{ dur: number; c: { start: number; tq: number; yb: number; ll: number; tg: number; track?: number }; cam?: WarRoomMapProps["cam"]; trackLabel?: boolean }> = ({ dur, c, cam, trackLabel = true }) => {
  return (
    <WarRoomMap
      {...base1954({
        dur,
        cam: cam ?? [
          { t: 0, lon: 104.85, lat: 21.45, span: 4.8 },
          { t: c.tg + 1.0, lon: 104.15, lat: 21.5, span: 4.0 },
        ],
        push: 0,
        fadeIn: 1,
        towns: false,
        date: "DEC 1953 – MAR 1954",
      })}
      legend={[
        { kind: "line", text: "Việt Minh supply route", tone: "gold" },
        ...LEG_SIDES.slice(1),
      ]}
      markers={[
        { at: P_LANGSON, kind: "dot", label: "Lạng Sơn", t0: c.start - 0.6, anchor: "start", dx: 12, dy: 8 },
        { at: P_THAINGUYEN, kind: "dot", label: "Thái Nguyên", t0: c.start + 0.6, anchor: "start", dx: 12, dy: 26 },
        { at: P_TUYENQUANG, kind: "dot", label: "Tuyên Quang", t0: c.tq, anchor: "middle", dy: -20 },
        { at: P_YENBAI, kind: "dot", label: "Yên Bái", t0: c.yb, anchor: "end", dx: -14, dy: -12 },
        { at: P_LUNGLO, kind: "dot", label: "Lũng Lô pass", t0: c.ll, anchor: "start", dx: 14, dy: 8 },
        { at: P_TUANGIAO, kind: "dot", label: "Tuần Giáo", t0: c.tg, anchor: "middle", dy: -20 },
        { at: [105.852, 21.028], kind: "base", label: "Hà Nội", t0: 0.2, tone: "paper", anchor: "start", dx: 14, dy: 8 },
      ]}
      routes={[
        { pts: ROUTE_EAST, t0: c.start, t1: c.yb + 0.2, tone: "gold", width: 6, head: true },
        { pts: ROUTE_WEST, t0: c.yb + 0.2, t1: c.tg + 0.1, tone: "gold", width: 6, head: true },
        ...(c.track !== undefined ? [{ pts: TRACK, t0: c.track, t1: c.track + 2.0, tone: "paper" as const, width: 4, dash: true, head: true }] : []),
      ]}
      labels={trackLabel ? [{ at: [103.25, 21.7], text: "horse track, ~100 km", size: 22, italic: true, t0: (c.track ?? 999) + 1.2 }] : []}
      highlight={{ at: P_DBP, label: "Điện Biên Phủ", t0: 0.3, dx: -16, anchor: "end" }}
    />
  );
};

// ---------------------------------------------------------------------------------------------- lines 15–20: the siege
export type SiegeCue = { t: number; red: string[]; fall: string[]; date: string; labels?: string[] };
/** cues on the clip clock: at t the listed member ids turn red (being told), the previous red ones become fallen (gold). */
export const MapSiege: React.FC<{ dur: number; cues: SiegeCue[]; trenchesAt?: number; cam?: WarRoomMapProps["cam"] }> = ({ dur, cues, trenchesAt, cam }) => {
  const s = useCurrentFrame() / useVideoConfig().fps;
  const cur = [...cues].reverse().find((c) => s >= c.t);
  const fallen = new Set<string>();
  for (const c of cues) if (s >= c.t) c.fall.forEach((f) => fallen.add(f));
  const red = new Set(cur?.red ?? []);
  const st = (id: string): SpState => (red.has(id) ? "red" : fallen.has(id) ? "fallen" : "held");
  const nameK = (id: string) => (cur?.labels?.includes(id) ? interpolate(s, [cur.t, cur.t + 0.3], [0, 1], CL) : 0.0);
  // April trenches across the airstrip from the west (b01 T13: schematic positions), drawn as gold saw-tooth saps
  const tK = trenchesAt === undefined ? 0 : interpolate(s, [trenchesAt, trenchesAt + 1.6], [0, 1], CL);
  return (
    <WarRoomMap
      {...base1954({ dur, cam: cam ?? VALLEY_CAM, push: 0.06, fadeIn: 1, towns: false, footer: OSM_FOOT, date: cur?.date ?? "13 MARCH 1954" })}
      legend={[...LEG_SIDES, { kind: "red", text: "Position being told" }]}
      extra={(P, px) => (
        <g>
          <ValleyBase P={P} px={px} k={1} />
          {tK > 0
            ? [21.389, 21.386, 21.3835].map((la, i) => {
                const a = P([102.991, la]), b = P([103.0038, la + 0.0012]);
                const n = 9, pts: string[] = [];
                for (let j = 0; j <= n * tK; j++) {
                  const u = j / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + (j % 2 ? -7 : 7);
                  pts.push(`${j ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`);
                }
                return <path key={i} d={pts.join("")} fill="none" stroke={VM_GOLD} strokeWidth={5} strokeLinejoin="round" />;
              })
            : null}
          <SpDots P={P} k={1} state={st} names={nameK} />
          {(() => {
            const [x, y] = P([HQ.lon, HQ.lat]);
            const h = st("hq");
            const c = h === "red" ? palette.red : h === "fallen" ? VM_GOLD : palette.paper;
            return (
              <g>
                <polygon points={`${x},${y - 16} ${x + 16},${y} ${x},${y + 16} ${x - 16},${y}`} fill="rgba(20,24,30,0.6)" stroke={c} strokeWidth={4} />
                <circle cx={x} cy={y} r={4} fill={c} />
              </g>
            );
          })()}
        </g>
      )}
    />
  );
};

// ---------------------------------------------------------------------------------------------- line 23: July 1954
// Traced by eye from "Indochina, July 1954", The Pentagon Papers (Gravel ed.) vol. 1 ch. 3 p. 123 (US Defense Dept., PD;
// sources W6): stippled "Viet Minh controlled areas". APPROXIMATE, redrawn (the original says "South China Sea": never shown).
export const MapJuly1954: React.FC<{ dur: number; zonesAt: number; redAt: number }> = ({ dur, zonesAt, redAt }) => {
  const s = useCurrentFrame() / useVideoConfig().fps;
  const zk = interpolate(s, [zonesAt, zonesAt + 1.2], [0, 1], CL);
  const rk = interpolate(s, [redAt, redAt + 1.8], [0, 1], CL);
  return (
    <WarRoomMap
      {...base1954({ dur, cam: [{ t: 0, lon: 108.6, lat: 16.4, span: 24 }, { t: dur / 30, lon: 107.4, lat: 16.2, span: 22 }], push: 0, fadeIn: 1, towns: ["hanoi", "saigon", "vientiane"], date: "JULY 1954" })}
      legendTitle="Indochina, July 1954 (approximate)"
      legend={[
        { kind: "area", text: "Việt Minh controlled areas (approx.)", tone: "gold" },
        { kind: "red", text: "Edges of the zones" },
      ]}
      footer="Approximate, redrawn from a US Defense Dept. map (Pentagon Papers) · borders: modern outlines · relief: Natural Earth"
      labels={[
        { at: [104.2, 20.3], text: "VIETNAM", caps: true, size: 28, t0: 0.2 },
      ]}
      extra={(P) => {
        const poly = (pts: LonLat[]) => pathD(P, smoothLoop(pts, 6), 1, true);
        const all = [poly(Z_NORTH) + poly(Z_DELTA_HOLE), poly(Z_CENTRE), ...Z_SOUTH.map(poly)];
        return (
          <g>
            {all.map((dd, i) => (
              <path key={i} d={dd} fillRule="evenodd" fill={`rgba(201,164,92,${0.32 * zk})`} stroke={rk > 0 ? palette.red : VM_GOLD} strokeOpacity={rk > 0 ? rk : 0.6 * zk}
                strokeWidth={rk > 0 ? 4 : 2} strokeLinejoin="round" />
            ))}
          </g>
        );
      }}
    />
  );
};

/** small helper overlay for cards over maps */
export const MapCard: React.FC<{ text: string; sub?: string; at?: number }> = ({ text, sub, at = 0.3 }) => {
  const s = useCurrentFrame() / useVideoConfig().fps;
  const k = interpolate(s, [at, at + 0.5], [0, 1], CL);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", pointerEvents: "none" }}>
      <div style={{ opacity: k, textAlign: "center", padding: "26px 54px", background: "rgba(14,17,20,0.62)", border: `2px solid ${palette.gold}` }}>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 84, color: palette.paper, letterSpacing: 6 }}>{text}</div>
        {sub ? <div style={{ fontFamily: fonts.body, fontSize: 26, color: "rgba(242,232,213,0.8)", marginTop: 8 }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------------------------------------- other Part 1 maps
const EURASIA: NonNullable<WarRoomMapProps["rasters"]>[number] = { file: "relief_eurasia.webp", bbox: [-15, 0, 115, 62], spans: [4, 400], feather: [0.03, 0.03, 0.03, 0] };
const NE_FOOT = "Schematic map · positions approximate · relief: Natural Earth";
const GENEVA: LonLat = [6.143, 46.204];
const PARIS: LonLat = [2.352, 48.857];

/** #12: the valley pulls out across Eurasia to Geneva (line 5). */
export const MapGeneva: React.FC<{ dur: number; pinAt: number }> = ({ dur, pinAt }) => (
  <WarRoomMap
    {...base1954({
      dur,
      cam: [
        { t: 0, ...VALLEY_CAM },
        { t: 0.55, lon: 103.3, lat: 21.3, span: 2.6 },
        { t: 1.15, lon: 92, lat: 28, span: 28 },
        { t: Math.max(1.6, pinAt - 0.4), lon: 56, lat: 35, span: 115 },
      ],
      push: 0,
      fadeIn: 1,
      towns: false,
      footer: "Schematic map · positions approximate · relief: Copernicus DEM, Natural Earth",
      rasters: [...(RASTERS ?? []), EURASIA],
    })}
    routes={[{ pts: [[103.01, 21.38], [70, 42], GENEVA], t0: 0.2, t1: pinAt, tone: "gold", dash: true, head: true }]}
    markers={[{ at: [103.01, 21.38], kind: "dot", label: "Điện Biên Phủ", t0: 0.1, anchor: "start", dx: 14, dy: 8 }]}
    highlight={{ at: GENEVA, label: "Geneva", t0: pinAt, dx: -16, anchor: "end" }}
  />
);

/** #43: France, push into Paris (line 21). */
export const MapParis: React.FC<{ dur: number; pinAt: number }> = ({ dur, pinAt }) => (
  <WarRoomMap
    {...base1954({ dur, cam: [{ t: 0, lon: 3.5, lat: 47.0, span: 22 }, { t: dur / 30, lon: 2.6, lat: 48.4, span: 13 }], push: 0, fadeIn: 1, towns: false, footer: NE_FOOT, rasters: [EURASIA] })}
    highlight={{ at: PARIS, label: "Paris", t0: pinAt, dx: 16, anchor: "start", big: true }}
  />
);

/** #20: north-west Vietnam and upper Laos, the French "holding move" (line 9). */
export const MapLaos: React.FC<{ dur: number; slideAt: number }> = ({ dur, slideAt }) => (
  <WarRoomMap
    {...base1954({ dur, cam: [{ t: 0, lon: 103.3, lat: 20.9, span: 5.2 }, { t: slideAt, lon: 103.2, lat: 20.7, span: 5.0 }, { t: dur / 30, lon: 102.7, lat: 20.1, span: 5.4 }], push: 0, fadeIn: 1, towns: ["hanoi"] })}
    labels={[{ at: [105.4, 20.6], text: "VIETNAM", caps: true, size: 28, t0: 0.2 }]}
    markers={[{ at: [102.135, 19.886], kind: "dot", label: "Luang Prabang", t0: 0.8, anchor: "start", dx: 14, dy: 8 }]}
    highlight={{ at: [HQ.lon, HQ.lat], label: "Điện Biên Phủ", t0: 0.3, dx: 16, anchor: "start" }}
  />
);

/** #22: southern Indochina, push into Saigon where Navarre's words were cabled from (line 10, FRUS d454 "Saigon"). */
export const MapSaigon: React.FC<{ dur: number }> = ({ dur }) => (
  <WarRoomMap
    {...base1954({ dur, cam: [{ t: 0, lon: 106.0, lat: 13.6, span: 13 }, { t: dur / 30, lon: 106.6, lat: 11.2, span: 6.5 }], push: 0, fadeIn: 1, towns: false, hide: ["East Sea"] })}
    labels={[
      { at: [106.4, 14.6], text: "VIETNAM", caps: true, size: 28, t0: 0.2 },
      { at: [109.3, 11.9], text: "East Sea", italic: true, size: 30, t0: 0 },
    ]}
    markers={[{ at: [106.7, 10.78], kind: "city", label: "Sài Gòn", sub: "U.S. Embassy", t0: 0.4 }]}
  />
);

/** #23: from Điện Biên Phủ north to Lai Châu (1954 town, today Mường Lay), red on the word (line 10). */
export const MapLaiChau: React.FC<{ dur: number; pinAt: number }> = ({ dur, pinAt }) => (
  <WarRoomMap
    {...base1954({ dur, cam: [{ t: 0, lon: 103.0, lat: 21.66, span: 2.2 }, { t: dur / 30, lon: 103.08, lat: 21.74, span: 1.9 }], push: 0, fadeIn: 1, towns: false })}
    markers={[{ at: [HQ.lon, HQ.lat], kind: "dot", label: "Điện Biên Phủ", t0: 0.1, anchor: "end", dx: -14, dy: 8 }]}
    highlight={{ at: [103.152, 22.065], label: "Lai Châu (Lie Chow)", t0: pinAt, dx: 16, anchor: "start" }}
  />
);

/** #46: 8 May, northern Vietnam; the supply route faintly back in gold (the soldiers and porters), no place claimed (W5). */
export const MapMay8: React.FC<{ dur: number }> = ({ dur }) => (
  <WarRoomMap
    {...base1954({ dur, cam: [{ t: 0, lon: 104.6, lat: 21.45, span: 3.8 }, { t: dur / 30, lon: 104.9, lat: 21.5, span: 3.4 }], push: 0, tilt: 12, fadeIn: 1, towns: false, date: "8 MAY 1954" })}
    routes={[
      { pts: ROUTE_EAST, t0: 0.2, t1: 1.6, tone: "gold", width: 5, opacity: 0.75, head: false },
      { pts: ROUTE_WEST, t0: 1.6, t1: 3.2, tone: "gold", width: 5, opacity: 0.75, head: false },
      { pts: TRACK, t0: 3.2, t1: 3.9, tone: "gold", width: 4, opacity: 0.75, head: false },
    ]}
    markers={[{ at: [HQ.lon, HQ.lat], kind: "dot", label: "Điện Biên Phủ", t0: 0.1, anchor: "start", dx: 14, dy: 8 }]}
  />
);

/** The valley map at the 3D shot's end framing, faded in over the last frames of #11 (3D → map). */
export const MapValleyStill: React.FC<{ dur: number; k: number }> = ({ dur, k }) => (
  <AbsoluteFill style={{ opacity: k }}>
    <WarRoomMap {...base1954({ dur, cam: VALLEY_CAM, push: 0, fadeIn: 1, towns: false, footer: OSM_FOOT })}
      extra={(P, px) => <ValleyBase P={P} px={px} k={1} />} />
  </AbsoluteFill>
);
