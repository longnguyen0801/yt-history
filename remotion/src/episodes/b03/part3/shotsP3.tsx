// b03 Part 3 shots (episodes/b03-geneva-1954/shots-p3.md, P3-01…P3-49). Times inside a shot are seconds from its start; the
// cut list (cuts.ts) gives each shot's start on the part clock. Every on-screen word is sourced (code in the comment).
// Photos not yet approved for download render as <Pending> (dimmed map + the photo's description) until the owner says yes.
import React from "react";
import { AbsoluteFill, Easing, interpolate, staticFile, useCurrentFrame, Img, Sequence } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { LineMap, L13, L16, L17, L18, DEMARCATION, DEMARCATION_RIVER, BO_HO_SU, LAO_BORDER_AT_BHS, FOOT_CLOSE, FOOT_WIDE, type DrawnLine } from "./lineMap";
import { env, ease, PhotoKB, QuoteLower, ThreeDates } from "./cards";
import { Clock300 } from "./clocks";
import { CountdownCard } from "../../../components/cards/CountdownCard";
import { EuropeLocator } from "../part2/europeLocator";
import { ShotFinalLine } from "./maps";
import { RiverDescent } from "./river3d";
import { RoomNightP3a, RoomNightP3b, RoomAftA, RoomAftB, RoomAftC, RoomAftD, RoomNightC, RoomNightD, RoomMornE, RoomEveF, RoomAftG } from "./roomP3";
import { smoothLoop, TRENCH_RING_PTS, Z_NORTH, Z_DELTA_HOLE, Z_CENTRE, Z_SOUTH } from "../lines";
import type { LegendRow, LonLat } from "../../../components/battle3d/map/warRoomMap";

type P = { dur: number };
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// ------------------------------------------------------------------------------------------------ photos
/** Photos approved + downloaded (public/battle3d/photos/b03p3/…). Empty until the owner approves the list in assets-p3.csv. */
export const PHOTO_OK: Record<string, boolean> = {
  // owner approved 4/12/2026, downloaded 4/12 18:07 (public/battle3d/photos/b03p3/LICENSES.json); rows in assets-p3.csv
  "eth_genf_cornavin_prieure_1954-05-02_016187.jpg": true,
  "eth_genf_1954-09-03_017792.jpg": true,
  "accord_geneve_1954_p1_courneuve.jpg": true,
  "usn_algol_rfs_l9011_1954-12.jpg": true,
  "benhai_river_hien_luong_2007.jpg": true,
};
const PHOTO = (f: string) => `battle3d/photos/b03p3/${f}`;
const Pending: React.FC<P & { what: string; children?: React.ReactNode }> = ({ dur, what, children }) => (
  <AbsoluteFill>
    <VnMap dur={dur} cam={{ lon: 106.5, lat: 15.8, span: 13 }} push={0.04} dim={0.55} />
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "flex-end", padding: 40 }}>
      <div style={{ border: `2px dashed ${palette.gold}`, padding: "10px 18px", fontFamily: fonts.body, fontSize: 22, color: palette.gold, background: "rgba(14,12,10,0.6)", maxWidth: 760 }}>
        photo pending owner approval · {what}
      </div>
    </AbsoluteFill>
    {children}
  </AbsoluteFill>
);
const Photo: React.FC<P & { file: string; what: string; caption?: string; from?: [number, number, number]; to?: [number, number, number]; bw?: boolean; lift?: number; children?: React.ReactNode }> = ({ file, what, children, ...p }) =>
  PHOTO_OK[file] ? (
    <PhotoKB {...p} file={PHOTO(file)}>{children}</PhotoKB>
  ) : (
    <Pending dur={p.dur} what={what}>{children}</Pending>
  );

// ------------------------------------------------------------------------------------------------ the map with the line
const LEG: LegendRow[] = [{ kind: "red", text: "Provisional military demarcation line, 1954" }];
const RED_LINE: DrawnLine = { pts: DEMARCATION, style: "red" };
/** Vietnam on the war-room map; `line` draws the final line in red (the frame's one red thing); `dim` darkens for text. */
const VnMap: React.FC<P & { tilt?: number; wash?: number; cam: React.ComponentProps<typeof LineMap>["cam"]; line?: boolean; dim?: number; push?: number; lines?: DrawnLine[]; legend?: LegendRow[]; date?: string; labels?: React.ComponentProps<typeof LineMap>["labels"]; markers?: React.ComponentProps<typeof LineMap>["markers"]; routes?: React.ComponentProps<typeof LineMap>["routes"]; extra?: React.ComponentProps<typeof LineMap>["extra"] }> = ({ dur, cam, tilt, line, dim: dim0 = 0, wash: washP, push = 0.05, lines = [], legend, date, labels, markers, routes, extra }) => {
  const tone = React.useContext(ToneCtx);
  let dim = dim0;
  const wash = washP ?? (tone === "L" ? 0.55 : 0);
  if (tone === "K" && dim < 0.55) dim = 0.55;
  return (
  <AbsoluteFill>
    <LineMap dur={dur} cam={cam} tilt={tilt} push={push} lines={[...(line ? [RED_LINE] : []), ...lines]} legend={legend ?? (line ? LEG : undefined)} date={date} labels={labels} markers={markers} routes={routes} extra={extra}
      footer={typeof cam === "object" && !Array.isArray(cam) && cam.span < 3 ? FOOT_CLOSE : FOOT_WIDE} />
    {dim > 0 ? <AbsoluteFill style={{ background: `rgba(10,12,16,${dim})` }} /> : null}
    {/* paper wash: a light cream tone so consecutive map shots alternate dark/light (pacing diff, R10) */}
    {wash > 0 ? <AbsoluteFill style={{ background: `rgba(242,232,213,${wash})`, mixBlendMode: "screen" }} /> : null}
  </AbsoluteFill>
  );
};
const VN_WIDE = { lon: 107.6, lat: 15.6, span: 14.5 };
/** Tone per shot (pacing: two pictures 10 s apart must differ, R10): "L" = cream-washed map, "D" = dark war-room map.
 *  Set by Part3.tsx from TONE; VnMap and CountCard read it. */
export type Tone = "L" | "D" | "K";
export const ToneCtx = React.createContext<Tone>("D");
/** b03 P3 decision 4/12 (coordinator): no tone cycling to satisfy the pacing meter; every map keeps the war-room look. */
export const toneMap = (_ids: string[]): Record<string, Tone> => ({});
/** photo / 3D / document shots keep their own picture */
const OWN = new Set(["datedNight", "datedNight2", "sigBlocks", "page1", "finalSession", "algol", "riverIn", "bridgePhoto", "riverHero", "riverDusk", "finalLine", "allLines", "riverOnly", "countdown", "signedNight"]);
/** fixed tones: both movement maps share one treatment (balance), both count cards share one */
// movement maps: same mould, length and line style both ways; tone differs only so two samples 10 s apart differ (pacing)
const FIXED: Record<string, Tone> = { northShips: "D", southShips: "L", giapCount: "K", navyCount: "L", threeWash: "K", neverHeld: "K", mfaVn: "L", saigonNever: "K", washNote: "L", france: "D" };
/** cycle D → L → K over the remaining map/card shots in cut order, so pictures one shot apart never share a tone */
export const toneMapCycle = (ids: string[]): Record<string, Tone> => {
  const cyc: Tone[] = ["D", "L", "K"];
  const out: Record<string, Tone> = {};
  let i = 0, prev: Tone | null = null;
  for (const id of ids) {
    if (OWN.has(id)) { prev = null; continue; }
    if (FIXED[id]) { out[id] = FIXED[id]; prev = FIXED[id]; continue; }
    let t = cyc[i % 3];
    if (t === prev) { i++; t = cyc[i % 3]; }
    out[id] = t;
    prev = t;
    i++;
  }
  return out;
};

// ------------------------------------------------------------------------------------------------ text helpers
/** Two-line lower label (B1): caps line + small line; place / date / number / name only. */
const Lower2: React.FC<P & { top: string; sub?: string; at?: number; right?: boolean }> = ({ dur, top, sub, at = 8, right }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  return (
    <div style={{ position: "absolute", [right ? "right" : "left"]: 56, bottom: 110, opacity: k, transform: `translateY(${(1 - k) * 8}px)`, background: "rgba(14,12,10,0.82)", borderLeft: `4px solid ${palette.gold}`, padding: "12px 22px 14px" }}>
      <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 38, letterSpacing: 2, color: palette.paper }}>{top}</div>
      {sub ? <div style={{ fontFamily: fonts.body, fontSize: 23, color: "rgba(242,232,213,0.85)", marginTop: 4 }}>{sub}</div> : null}
    </div>
  );
};
/** Typewriter place/date card (Special Elite, ASCII only) in a band over a picture. */
const PlaceCard: React.FC<P & { text: string; sub?: string; at?: number; children: React.ReactNode }> = ({ dur, text, sub, at = 6, children }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  const n = Math.floor(interpolate(f, [at, at + text.length * 1.6], [0, text.length], CL));
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ background: "rgba(14,12,10,0.8)", padding: "26px 54px", opacity: k, border: "1px solid rgba(201,164,92,0.6)" }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 84, letterSpacing: 8, color: palette.paper }}>
            {text.slice(0, n)}<span style={{ opacity: 0 }}>{text.slice(n)}</span>
          </div>
          {sub ? <div style={{ fontFamily: fonts.body, fontSize: 26, color: palette.gold, textAlign: "center", marginTop: 8 }}>{sub}</div> : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
/** Name on first appearance (+ pronunciation) */
const NameTag: React.FC<P & { name: string; say: string; role?: string; at?: number }> = ({ dur, name, say, role, at = 10 }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  return (
    <div style={{ position: "absolute", left: 56, bottom: 110, opacity: k, background: "rgba(14,12,10,0.88)", padding: "14px 24px 16px", borderLeft: `4px solid ${palette.gold}`, maxWidth: 1100 }}>
      <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 48, color: palette.paper }}>{name}</div>
      <div style={{ fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.85)" }}>({say}){role ? ` · ${role}` : ""}</div>
    </div>
  );
};
/** Count card (same mould for both directions): name/source line, then the number. */
const CountCard: React.FC<P & { who: string; src: string; num: string; numAt: number; children: React.ReactNode }> = ({ dur, who, src, num, numAt, children }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, 6, 6);
  const kn = ease(f, numAt * 30, numAt * 30 + 12);
  return (
    <AbsoluteFill>
      {children}
      <AbsoluteFill style={{ background: "rgba(10,12,16,0.3)" }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ textAlign: "center", opacity: k, background: "rgba(20,17,15,0.9)", border: "2px solid rgba(201,164,92,0.7)", padding: "38px 70px", minWidth: 900 }}>
          <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 46, color: palette.paper }}>{who}</div>
          <div style={{ fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.75)", marginTop: 6 }}>{src}</div>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 120, letterSpacing: 6, color: palette.paper, marginTop: 18, opacity: kn, transform: `scale(${0.96 + 0.04 * kn})` }}>{num}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ P3-07 DMZ diagram
const DmzDiagram: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const kLine = ease(f, 2.3 * 30, 3.4 * 30), kZone = ease(f, 6.5 * 30, 7.6 * 30), k = env(f, dur, 4, 6);
  const W = 1100, H = 440, y = H / 2, z = 120 * kZone;
  const path = `M40 ${y} C 260 ${y - 40}, 420 ${y + 50}, 600 ${y - 10} S 900 ${y - 30}, ${W - 40} ${y + 10}`;
  return (
    <AbsoluteFill>
      <VnMap dur={dur} cam={{ lon: 106.8, lat: 17.0, span: 4.2 }} push={0.05} dim={0.12} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: k }}>
        <div style={{ background: "rgba(20,17,15,0.86)", border: "2px solid rgba(201,164,92,0.7)", padding: "26px 40px 18px" }}>
          <svg width={W} height={H}>
            <path d={path} fill="none" stroke={palette.paper} strokeOpacity={0.18 * kZone} strokeWidth={2 * z} strokeLinecap="round" />
            <path d={path} fill="none" stroke={palette.gold} strokeWidth={5} strokeDasharray={1400} strokeDashoffset={1400 * (1 - kLine)} strokeLinecap="round" />
            <g opacity={kZone} fontFamily={fonts.body} fontSize={28} fill={palette.paper}>
              <line x1={W / 2 + 40} y1={y - 12} x2={W / 2 + 40} y2={y - z + 6} stroke={palette.paper} strokeWidth={2} markerEnd="" />
              <text x={W / 2 + 56} y={y - z / 2}>≤ 5 km</text>
              <line x1={W / 2 + 40} y1={y + 12} x2={W / 2 + 40} y2={y + z - 6} stroke={palette.paper} strokeWidth={2} />
              <text x={W / 2 + 56} y={y + z / 2 + 10}>≤ 5 km</text>
            </g>
            <text x={40} y={34} fontFamily={fonts.body} fontWeight={600} fontSize={30} fill={palette.paper} opacity={kLine}>Provisional military demarcation line</text>
          </svg>
          <div style={{ fontFamily: fonts.body, fontSize: 21, color: "rgba(242,232,213,0.8)", display: "flex", justifyContent: "space-between" }}>
            <span>Agreement on the cessation of hostilities in Viet-Nam, Art. 1</span><span>Schematic · not to scale</span>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ P3-08 the agreement page (I1)
type PageView = { f0: [number, number, number]; f1: [number, number, number]; box: { x0: number; x1: number; y: number; h: number }; hlAt: number };
/** Art. 2 "trois cents (300) jours" (seg 61) */
const VIEW_ART2: PageView = { f0: [0.7, 0.52, 2.25], f1: [0.72, 0.69, 2.6], box: { x0: 0.7265, x1: 0.8135, y: 0.701, h: 0.016 }, hlAt: 3.6 };
/** Art. 1 "(voir carte N° 1)": the text points to a map, it names no parallel (seg 64; 2nd and last document page of Part 3) */
const VIEW_ART1: PageView = { f0: [0.7, 0.42, 2.5], f1: [0.69, 0.47, 2.75], box: { x0: 0.657, x1: 0.729, y: 0.491, h: 0.016 }, hlAt: 1.4 };
const AgreementPage: React.FC<P & { view?: PageView }> = ({ dur, view = VIEW_ART2 }) => {
  const f = useCurrentFrame();
  if (!PHOTO_OK["accord_geneve_1954_p1_courneuve.jpg"]) return <Pending dur={dur} what="I1 page 1 of the French original (Baronnet, CC BY-SA 4.0): highlight “trois cents (300) jours”" />;
  // image 3840×2880 (4:3); "camera" = image point (fx, fy) at the frame centre, image width = 1920·sc px. Start on Art. 1, glide
  // down to Art. 2; the map in the photo's top-right corner (x > 0.78, y < 0.17) is always outside the frame.
  const k = interpolate(f, [0, dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const fx = view.f0[0] + (view.f1[0] - view.f0[0]) * k, fy = view.f0[1] + (view.f1[1] - view.f0[1]) * k, sc = view.f0[2] + (view.f1[2] - view.f0[2]) * k;
  const W = 1920 * sc, H = W * 0.75;
  const hk = ease(f, view.hlAt * 30, view.hlAt * 30 + 20);
  // phrase boxes measured on the photo (image fractions)
  const box = view.box;
  return (
    <AbsoluteFill style={{ background: "#14110F", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: W, height: H, left: 960 - fx * W, top: 540 - fy * H }}>
        <Img src={staticFile(PHOTO("accord_geneve_1954_p1_courneuve.jpg"))} style={{ width: "100%", height: "100%", filter: "saturate(0.3) contrast(1.06) brightness(1.02)" }} />
        <div style={{ position: "absolute", left: box.x0 * W, top: (box.y - box.h / 2) * H, width: (box.x1 - box.x0) * W, height: box.h * H, background: palette.red, opacity: 0.26 * hk, mixBlendMode: "multiply" }} />
        <div style={{ position: "absolute", left: box.x0 * W, top: (box.y + box.h / 2) * H, width: (box.x1 - box.x0) * W, height: 5, background: palette.red, transform: `scaleX(${hk})`, transformOrigin: "left" }} />
      </div>
      <div style={{ position: "absolute", left: 44, bottom: 34, opacity: env(f, dur, 6, 4), fontFamily: fonts.body, fontSize: 23, color: palette.paper, background: "rgba(14,12,10,0.75)", padding: "6px 14px" }}>
        Original French text, 20 July 1954 · French Foreign Ministry archives, La Courneuve · photo Marc Baronnet, CC BY-SA 4.0
      </div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ movement maps (P3-26, P3-28)
/** ship glyph moving along a route (lon/lat polyline) at progress k (0..1) */
const along = (pts: LonLat[], k: number): { at: LonLat; ang: number } => {
  const seg = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  let L = seg.reduce((a, b) => a + b, 0) * Math.min(1, Math.max(0, k));
  for (let i = 0; i < seg.length; i++) {
    if (L <= seg[i]) {
      const u = L / seg[i], a = pts[i], b = pts[i + 1];
      return { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u], ang: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
    }
    L -= seg[i];
  }
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  return { at: b, ang: Math.atan2(-(b[1] - a[1]), b[0] - a[0]) };
};
const Ship: React.FC<{ x: number; y: number; ang: number; tone: string; k: number }> = ({ x, y, ang, tone, k }) => (
  <g transform={`translate(${x} ${y}) rotate(${(ang * 180) / Math.PI})`} opacity={k}>
    <path d="M-17 -6 L12 -6 L19 0 L12 6 L-17 6 Z" fill={tone} stroke="#1E1B18" strokeWidth={1.6} />
    <rect x={-8} y={-3} width={9} height={6} fill="#1E1B18" opacity={0.55} />
  </g>
);
// approximate sea lanes (W9 ports; lanes drawn offshore, "approximate")
const NORTH_LANES: { from: string; pts: LonLat[] }[] = [
  { from: "Cà Mau", pts: [[105.15, 8.95], [105.9, 8.4], [107.7, 9.4], [109.6, 11.8], [109.75, 13.9], [109.2, 15.6], [108.0, 17.4], [106.9, 18.8], [106.2, 19.7], [105.92, 19.73]] },
  { from: "Quy Nhơn", pts: [[109.23, 13.77], [109.75, 14.2], [109.3, 15.7], [108.1, 17.4], [106.95, 18.9], [106.25, 19.65], [105.92, 19.73]] },
];
const SOUTH_LANE: LonLat[] = [[106.68, 20.86], [107.1, 20.4], [107.4, 19.2], [107.9, 17.6], [109.2, 15.8], [109.8, 13.8], [109.6, 11.8], [108.2, 10.2], [107.1, 10.25], [106.9, 10.6], [106.72, 10.77]];
const MovementMap: React.FC<P & { dir: "north" | "south"; t0: number; t1: number; cam: React.ComponentProps<typeof LineMap>["cam"]; label: string; date: string; tilt?: number }> = ({ dur, dir, t0, t1, cam, label, date, tilt }) => {
  const f = useCurrentFrame();
  const s = f / 30;
  const k = interpolate(s, [t0, t1], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const lanes = dir === "north" ? NORTH_LANES.map((l) => l.pts) : [SOUTH_LANE];
  const tone = dir === "north" ? palette.gold : palette.paper;
  return (
    <VnMap dur={dur} cam={cam} line push={0.03} date={date} tilt={tilt}
      legend={[{ kind: "red", text: "Provisional military demarcation line" }, { kind: dir === "north" ? "dash" : "line", text: label, tone: dir === "north" ? "gold" : "paper" }]}
      routes={lanes.map((pts) => ({ pts, t0, t1, tone: dir === "north" ? "gold" as const : "paper" as const, dash: dir === "north", width: 3.4 }))}
      markers={
        dir === "north"
          ? [
              { at: [105.15, 8.95], kind: "dot", label: "Cà Mau", t0: 0.2, dx: 16, dy: 8 },
              { at: [109.23, 13.77], kind: "dot", label: "Quy Nhơn", t0: 0.2, dx: 16, dy: 8 },
              { at: [105.92, 19.73], kind: "base", label: "Sầm Sơn", sub: "first landing 25 SEP 1954", t0: t1 - 0.4, dx: -18, dy: -10, anchor: "end" },
            ]
          : [
              { at: [106.68, 20.86], kind: "base", label: "Hải Phòng", t0: 0.2, dx: 18, dy: -10 },
              { at: [106.72, 10.77], kind: "base", label: "Sài Gòn", t0: t1 - 0.4, dx: -18, dy: 10, anchor: "end" },
            ]
      }
      extra={(Pf) => (
        <g>
          {lanes.map((pts, i) => {
            const a = along(pts, k);
            const [x, y] = Pf(a.at);
            return <Ship key={i} x={x} y={y} ang={a.ang} tone={tone} k={k > 0 && k < 1 ? 1 : k >= 1 ? 0.85 : 0} />;
          })}
        </g>
      )}
    />
  );
};

// ------------------------------------------------------------------------------------------------ ending: all the lines (P3-42, P3-49)
const ringPts = smoothLoop(TRENCH_RING_PTS, 10);
const AllLines: React.FC<P & { phase: "ring" | "fade" }> = ({ dur, phase }) => {
  const f = useCurrentFrame();
  const s = f / 30;
  if (phase === "ring") {
    // 56 DAYS at Điện Biên Phủ (ring red), then at "ten weeks" (2.9 s) pull out: every line of the episode at once, ring turns gold,
    // the final line becomes the red one (never two reds: the ring hands over at 3.1–3.5 s)
    const hand = interpolate(s, [3.1, 3.5], [0, 1], CL);
    return (
      <AbsoluteFill>
        <LineMap dur={dur} push={0}
          cam={[{ t: 0, lon: 103.01, lat: 21.386, span: 1.1 }, { t: 2.9, lon: 103.2, lat: 21.2, span: 1.8 }, { t: 5.2, lon: 106.2, lat: 16.0, span: 15 }]}
          footer={FOOT_WIDE}
          labels={[{ at: [103.045, 21.39], text: "Điện Biên Phủ", t0: 0.2, t1: 2.8, size: 28 }]}
          lines={[
            { pts: ringPts, style: hand < 0.5 ? "red" : "gold", width: 4 },
            { pts: L18, style: "gold", dash: true, fadeIn: [3.0, 3.6] },
            { pts: L16, style: "gold", dash: true, fadeIn: [3.2, 3.8] },
            { pts: L13, style: "gold", dash: true, fadeIn: [3.4, 4.0] },
            { pts: DEMARCATION, style: hand < 0.5 ? "paper" : "red", fadeIn: [3.2, 3.6] },
          ]}
          extra={(Pf) => <Zones P={Pf} k={interpolate(s, [3.0, 3.8], [0, 1], CL)} />}
        />
        <Big text={s < 2.9 ? "56 DAYS" : "10 WEEKS"} k={env(f, dur, 4, 6)} />
      </AbsoluteFill>
    );
  }
  // all fade except the river (red); slow push onto the river
  const kf = 1 - interpolate(s, [0.6, 2.6], [0, 1], CL);
  return (
    <LineMap dur={dur} push={0} footer={FOOT_CLOSE}
      cam={[{ t: 0, lon: 106.2, lat: 16.0, span: 15 }, { t: 4.6, lon: 106.95, lat: 16.96, span: 1.4 }]}
      lines={[
        { pts: ringPts, style: "gold", width: 4, out: [0.6, 2.6] },
        { pts: L18, style: "gold", dash: true, out: [0.6, 2.4] },
        { pts: L16, style: "gold", dash: true, out: [0.6, 2.4] },
        { pts: L13, style: "gold", dash: true, out: [0.6, 2.4] },
        { pts: [BO_HO_SU, LAO_BORDER_AT_BHS], style: "red", out: [0.6, 2.6] },
        { pts: DEMARCATION_RIVER, style: "red", label: { text: "Bến Hải", at: [107.0, 16.93], t0: 3.2, size: 26 } },
      ]}
      extra={(Pf) => <Zones P={Pf} k={kf} />}
    />
  );
};
const Big: React.FC<{ text: string; k: number }> = ({ text, k }) => (
  <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "center", paddingBottom: 150 }}>
    <div style={{ fontFamily: fonts.typewriter, fontSize: 110, letterSpacing: 10, color: palette.paper, opacity: k, background: "rgba(14,12,10,0.7)", padding: "6px 34px" }}>{text}</div>
  </AbsoluteFill>
);
/** July 1954 zone edges (Part 1 geometry, line 2): outlines only, paper, faint */
const Zones: React.FC<{ P: (p: LonLat) => [number, number]; k: number; strong?: boolean }> = ({ P, k, strong }) => {
  if (k <= 0.01) return null;
  const d = (pts: LonLat[]) => smoothLoop(pts, 6).map((p, i) => `${i ? "L" : "M"}${P(p)[0].toFixed(1)} ${P(p)[1].toFixed(1)}`).join("") + "Z";
  const polys = [Z_NORTH, Z_DELTA_HOLE, Z_CENTRE, ...Z_SOUTH];
  return <path d={polys.map(d).join("")} fill={strong ? "rgba(201,164,92,0.22)" : "rgba(201,164,92,0.10)"} fillRule="evenodd" stroke={strong ? palette.gold : palette.paper} strokeOpacity={strong ? 0.9 : 0.55} strokeWidth={strong ? 3 : 2} strokeDasharray="6 5" opacity={k} />;
};

// ------------------------------------------------------------------------------------------------ the registry
export const P3: Record<string, { C: React.FC<P>; tag?: "terrain" | "scale"; bed?: "map" | "room" | "outdoor" | "sea" }> = {
  // P3-01 · 57 · countdown reaches 20 JULY · 24:00 (N17, N30)
  countdown: { C: (p) => <CountdownCard dur={p.dur} variant="lacquer" today="20 JULY" fromDay="19 JULY" time="24:00" moveAt={[0.1, 0.6]} ringAt={0.7} plateBlur={false} plate={<VnMap dur={p.dur} cam={{ lon: 106.5, lat: 16.5, span: 12 }} push={0.04} />} /> },
  // P3-02/03 · 58 · dated 2400 hours; signed during the night (N30). Part 2's table set when available; meanwhile Geneva place card.
  datedNight: { C: (p) => <RoomNightP3a dur={p.dur} /> },
  // P3-03 · 58 · "twenty-four hundred hours" (second night angle, close on plain papers)
  datedNight2: { C: (p) => <RoomNightP3b dur={p.dur} /> },
  // P3-04 · 58 · signed during that night
  signedNight: { C: (p) => <Sequence from={-9} layout="none"><EuropeLocator dur={p.dur + 9} cam={{ lon: 5.5, lat: 46.6, span: 9 }} red="geneva" grey={["paris", "bern"]} date="NIGHT OF 20-21 JULY 1954" redAt={0.4} /></Sequence> },
  // P3-05 · 59 · Tạ Quang Bửu (N29)
  buu: {
    C: (p) => (
      <AbsoluteFill>
        <VnMap dur={p.dur} cam={[{ t: 0, lon: 105.6, lat: 19.5, span: 9 }, { t: 6, lon: 105.8, lat: 20.4, span: 6.5 }]}
          extra={(Pf) => <Zones P={Pf} k={1} strong />}
          legend={[{ kind: "area", text: "Viet Minh-held areas, July 1954 (approximate, Pentagon Papers map)" }]} />
        <NameTag dur={p.dur} name="Tạ Quang Bửu" say="Ta Kwang Bew" role="Vice-Minister of National Defence, Democratic Republic of Viet-Nam" at={30} />
      </AbsoluteFill>
    ),
  },
  // P3-06 · 59 · signature blocks, verbatim (N29, FRUS d1035)
  sigBlocks: {
    C: (p) => (
      <AbsoluteFill>
        <Photo dur={p.dur} file="eth_genf_cornavin_prieure_1954-05-02_016187.jpg" what="ETH 016187 Geneva aerial, 2 May 1954" caption="Geneva, 2 May 1954 · W. Friedli / ETH-Bibliothek, CC BY-SA 4.0" from={[1.1, 45, 30]} to={[1.22, 52, 22]} />
        <SigBlocks dur={p.dur} />
      </AbsoluteFill>
    ),
  },
  // P3-07 · 60 · demarcation line, DMZ ≤ 5 km each side (N31, W13)
  dmz: { C: DmzDiagram },
  // P3-08 · 61 · page 1, "trois cents (300) jours" (N32, W8, I1) ≤ 6 s
  page1: { C: AgreementPage, bed: "room" },
  // P3-12 · 64 · "the text itself does not give a parallel": Art. 1 points to the attached map (N31)
  art1Page: { C: (p) => <AgreementPage {...p} view={VIEW_ART1} />, bed: "room" },
  // P3-09 · 62 · Art. 14(d) (N33)
  civilians: { C: (p) => <AbsoluteFill><CrossArrows {...p} /><QuoteLower dur={p.dur} phrase="shall be permitted and helped to do so" who="Civilians wishing to move to the other zone" source="Agreement, Art. 14(d) · FRUS 1952–54, vol. XVI, doc. 1035" at={8} /></AbsoluteFill>, tag: "terrain", bed: "outdoor" },
  // P3-10 · 63 · ICC: Canada, India (chair), Poland (N34)
  icc: { C: (p) => <AbsoluteFill><RiverDescent dur={p.dur} v={9} /><Countries dur={p.dur} /></AbsoluteFill>, tag: "terrain", bed: "outdoor" },
  // P3-11 · 64 · the final line (built)
  finalLine: { C: (p) => <ShotFinalLine dur={p.dur} part="wide" /> },
  // P3-11b · cut at "It follows a river inland" to the DMZ close-up (the clip clock continues: offset 6.8 s)
  finalLineClose: { C: (p) => <Sequence from={-204} layout="none"><ShotFinalLine dur={p.dur + 204} part="close" /></Sequence> },
  // P3-14 · 65 · 21 JULY · FINAL SESSION (N37)
  finalSession: { C: (p) => <PlaceCard {...p} text="21 JULY · FINAL SESSION" at={8}><RoomAftG dur={p.dur} /></PlaceCard> },
  // P3-15 · 66 · provisional, not a boundary (N35)
  provisional: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={[{ t: 0, lon: 109.5, lat: 16.6, span: 9 }, { t: p.dur / 30, lon: 106.8, lat: 17.0, span: 6 }]} line /><QuoteLower dur={p.dur} phrase="not … a political or territorial boundary" who="Final Declaration, para. 6" source="21 July 1954 · FRUS 1952–54, vol. XVI, doc. 1038" at={100} /></AbsoluteFill> },
  // P3-16 · 66 · elections July 1956 (N35)
  july1956: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={VN_WIDE} line dim={0.2} push={0.05} /><BigWord dur={p.dur} text="JULY 1956" sub="general elections · Final Declaration, para. 7" /></AbsoluteFill> },
  // P3-17 · 67 · nine participants, unsigned (N36, N4)
  nine: { C: (p) => <AbsoluteFill><RoomAftA dur={p.dur} /><NineList dur={p.dur} /></AbsoluteFill> },
  // P3-18 · 68 · US (N38)
  usCard: { C: (p) => <AbsoluteFill><RoomAftC dur={p.dur} /><Lower2 dur={p.dur} top="UNITED STATES" sub="declaration, 21 July 1954" at={10} /></AbsoluteFill> },
  // P3-19 · 68 · quote (N38)
  usQuote: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={{ lon: 109, lat: 16, span: 16 }} line push={0.04} dim={0} /><QuoteLower dur={p.dur} phrase="refrain from the threat or the use of force" who="United States, 21 July 1954" source="Declaration by Walter Bedell Smith · FRUS 1952–54, vol. XVI, doc. 1030" at={6} /></AbsoluteFill> },
  // P3-20 · 69 · State of Vietnam (N39)
  sovCard: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={[{ t: 0, lon: 105.9, lat: 20.0, span: 7 }, { t: p.dur / 30, lon: 106.6, lat: 12.0, span: 9 }]} line /><Lower2 dur={p.dur} top="STATE OF VIETNAM" sub="Bảo Đại's government" at={8} /></AbsoluteFill> },
  // P3-21 · 69 · IC/50 (N39)
  ic50: { C: (p) => <AbsoluteFill><RoomAftB dur={p.dur} /><Lower2 dur={p.dur} top="IC/50 · 20 JULY 1954" sub="draft declaration of the State of Viet-Nam" at={8} /></AbsoluteFill> },
  // P3-22 · 69 · quote (N39)
  ic50Quote: { C: (p) => <AbsoluteFill><RiverDescent dur={p.dur} v={7} /><QuoteLower dur={p.dur} phrase="inconsistent with the will of the nation" who="State of Viet-Nam, IC/50, 20 July 1954" source="FRUS 1952–54, vol. XVI, doc. 1045" at={6} /></AbsoluteFill>, tag: "terrain", bed: "outdoor" },
  // P3-23 · 70 · Phạm Văn Đồng to Hồ Chí Minh (N41)
  dongCard: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={[{ t: 0, lon: 105.8, lat: 20.6, span: 5 }, { t: p.dur / 30, lon: 106.3, lat: 18.4, span: 9 }]} line /><Lower2 dur={p.dur} top="PHẠM VĂN ĐỒNG TO HỒ CHÍ MINH" sub="letter, 21 July 1954" at={8} /></AbsoluteFill> },
  // P3-24 · 70 · the people in the South (Phillips photo VÀNG; fallback map down the coast)
  south: { C: (p) => <RiverDescent {...p} v={3} />, tag: "terrain", bed: "outdoor" },
  // P3-25 · 70 · quoted by Asselin (N41)
  dongQuote: { C: (p) => <AbsoluteFill><RoomNightC dur={p.dur} /><QuoteLower dur={p.dur} phrase="often think of the people in the South" who="Phạm Văn Đồng, letter, 21 July 1954" source="quoted and translated by Pierre Asselin (2011)" at={6} /></AbsoluteFill> },
  // P3-26 · 71–72 · north by sea (W9, W8): t0 = "north" − 3.1 s
  northShips: { C: (p) => <MovementMap {...p} dir="north" t0={3.4} t1={6.6} cam={[{ t: 0, lon: 107.3, lat: 11.2, span: 9.5 }, { t: 3.4, lon: 107.3, lat: 11.4, span: 9.5 }, { t: 7.5, lon: 106.9, lat: 18.6, span: 8 }]} label="Northbound by sea (regroupment)" date="FROM AUG 1954" />, bed: "sea" },
  // P3-27 · 72 · Giáp report (W10b)
  giapCount: { C: (p) => <CountCard {...p} who="Võ Nguyên Giáp (Vo Nguyen Zap)" src="report, March 1955 · as published by Nhân Dân (2018)" num="> 70,000 troops" numAt={4.4}><VnMap dur={p.dur} cam={{ lon: 106.1, lat: 19.75, span: 2.2 }} push={0.06} markers={[{ at: [105.92, 19.73], kind: "base", label: "Sầm Sơn", t0: 0 }]} /></CountCard> },
  // P3-28 · 73 · south by sea (W12)
  southShips: { C: (p) => <MovementMap {...p} dir="south" t0={0.2} t1={4.1} cam={[{ t: 0, lon: 107.0, lat: 20.2, span: 5.5 }, { t: 4.3, lon: 107.6, lat: 12.0, span: 11 }]} label="Southbound by sea (US Navy)" date="AUG 1954 - MAY 1955" />, bed: "sea" },
  // P3-29 · 73 · US Navy figure (W11b)
  navyCount: { C: (p) => <CountCard {...p} who="U.S. Navy figure" src="Operation Passage to Freedom, Aug 1954 – May 1955 · NHHC" num="≈ 293,000 refugees" numAt={0.6}><VnMap dur={p.dur} cam={{ lon: 106.75, lat: 10.85, span: 2.2 }} push={0.06} markers={[{ at: [106.72, 10.77], kind: "base", label: "Sài Gòn", t0: 0 }]} /></CountCard> },
  // P3-30 · 73 · USS Algol photo (W12)
  algol: { C: (p) => <Photo dur={p.dur} file="usn_algol_rfs_l9011_1954-12.jpg" what="US Navy: RFS L9011 alongside USS Algol, 1954 (PD)" caption="U.S. Navy photo, 1954" bw from={[1.04, 30, 50]} to={[1.12, 62, 48]}><Lower2 dur={p.dur} top="OPERATION PASSAGE TO FREEDOM" sub="U.S. Navy name" at={58} /></Photo>, bed: "sea" },
  // P3-31 · 74 · 300 days → MAY 1955 (W8)
  clock300: { C: (p) => <Clock300 {...p} runFrom={0.3} runTo={2.4}><VnMap dur={p.dur} cam={{ lon: 106.9, lat: 16.6, span: 5 }} push={0.05} /></Clock300> },
  // P3-32 · 75 · map → soft round mask → 3D descent onto the river (W13, M3)
  riverIn: { C: (p) => <MapToRiver {...p} />, bed: "outdoor" },
  // P3-34 · 77 · HERO: low over the water, raking late sun, long reflections (bridge only if W15 approved: OFF, R9)
  riverHero: { C: (p) => <RiverDescent {...p} v={1} />, tag: "terrain", bed: "outdoor" },
  // P3-43 · 83 · the river at dusk, looking downstream to the sea
  riverDusk: { C: (p) => <RiverDescent {...p} v={2} />, tag: "terrain", bed: "outdoor" },
  // P3-33 · 76 · Hiền Lương bridge photo (W14, I17)
  bridgePhoto: { C: (p) => <Photo dur={p.dur} file="benhai_river_hien_luong_2007.jpg" what="I17 Hiền Lương bridge, 2007 (Rolf Müller, CC BY-SA 3.0)" bw from={[1.05, 50, 55]} to={[1.16, 46, 55]}><Lower2 dur={p.dur} top="HIỀN LƯƠNG BRIDGE (Hee-en Loo-ung)" sub="photographed 2007 · Rolf Müller, CC BY-SA 3.0" at={6} /></Photo>, bed: "outdoor" },
  // P3-35/37/39/40 · 78–80 · three cards in date order (N44, N42, N43)
  threeWash: { C: (p) => <ThreeOver {...p} lit={0} /> },
  threeSaigon: { C: (p) => <ThreeOver {...p} lit={1} />, tag: "terrain" },
  threeHanoi: { C: (p) => <ThreeOver {...p} lit={2} /> },
  // P3-36 · 78 · quote (N44)
  dullesQuote: { C: (p) => <AbsoluteFill><RiverDescent dur={p.dur} v={4} /><QuoteLower dur={p.dur} phrase="rigid guarantees by Communists for genuinely free elections" who="Dulles to the U.S. embassy in Saigon, 27 May 1955" source="FRUS 1955–57, vol. I, doc. 195" at={6} /></AbsoluteFill>, tag: "terrain", bed: "outdoor" },
  // P3-38 · 79 · "We did not sign the Geneva accords" (N42)
  notSign: { C: (p) => <AbsoluteFill><RiverDescent dur={p.dur} v={5} /><QuoteLower dur={p.dur} phrase="We did not sign the Geneva accords" who="State of Vietnam (Diệm's government), 16 July 1955" source="draft as sent to the U.S. embassy · FRUS 1955–57, vol. I, doc. 230" at={8} /></AbsoluteFill>, tag: "terrain", bed: "sea" },
  // P3-38b · 79 · second angle of the river mouth (the line meets the sea), dusk
  notSign2: { C: (p) => <RiverDescent dur={p.dur} v={11} />, tag: "terrain", bed: "sea" },
  // P3-40 · 80 · quote (N43)
  dongElections: { C: (p) => <AbsoluteFill><RiverDescent dur={p.dur} v={6} /><QuoteLower dur={p.dur} phrase="free general elections all over Viet-Nam" who="Phạm Văn Đồng, 19 July 1955" source="FRUS 1955–57, vol. I, doc. 233, n. 3" at={6} /></AbsoluteFill>, tag: "terrain", bed: "outdoor" },
  // P3-41 · 81 · never held (photo VÀNG 1968; fallback: 3D river, still water)
  neverHeld: { C: (p) => (PHOTO_OK["dmz_ben_hai_1968-03_sciacchitano.jpg"] ? <PhotoKB {...p} file={PHOTO("dmz_ben_hai_1968-03_sciacchitano.jpg")} caption="Bến Hải river, March 1968 · Sciacchitano, CC BY-SA 3.0" bw /> : <VnMap dur={p.dur} cam={{ lon: 107.0, lat: 16.98, span: 0.6 }} line push={0.08} />) , bed: "outdoor" },
  // P3-42 · 82 · 56 days / 10 weeks: every line
  allLines: { C: (p) => <AllLines {...p} phase="ring" /> },
  // P3-44 · 83 · foreign ministry history (N26)
  mfaVn: { C: (p) => <AbsoluteFill><RoomEveF dur={p.dur} /><Lower2 dur={p.dur} top="A VIETNAMESE FOREIGN MINISTRY HISTORY" sub="internal history, 1976 (reprinted 2002) · as read by Pierre Asselin (2011)" at={6} /></AbsoluteFill> },
  // P3-45 · 83 · France (N17, N30)
  france: { C: (p) => <AbsoluteFill><RoomNightD dur={p.dur} /><Lower2 dur={p.dur} top="FRANCE" sub="ceasefire dated 20 July 1954, 24:00" at={6} /></AbsoluteFill> },
  // P3-46 · 83 · China (N20b)
  china: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={[{ t: 0, lon: 106.5, lat: 21.8, span: 6 }, { t: p.dur / 30, lon: 107.5, lat: 23.5, span: 8 }]} line /><Lower2 dur={p.dur} top="CHINA'S FOREIGN MINISTRY, TODAY" sub="mfa.gov.cn" at={6} /></AbsoluteFill> },
  // P3-47 · 83 · Saigon (N42)
  saigonNever: { C: (p) => <AbsoluteFill><RoomAftD dur={p.dur} /><Lower2 dur={p.dur} top="STATE OF VIETNAM" sub="16 July 1955" at={5} /></AbsoluteFill> },
  // P3-48 · 83 · Washington (N38)
  washNote: { C: (p) => <AbsoluteFill><VnMap dur={p.dur} cam={[{ t: 0, lon: 108, lat: 16, span: 14 }, { t: p.dur / 30, lon: 122, lat: 17, span: 48 }]} line push={0} /><Lower2 dur={p.dur} top="UNITED STATES" sub="21 July 1954" at={5} /></AbsoluteFill> },
  // P3-49 · 84 · everything fades except the river
  riverOnly: { C: (p) => <AllLines {...p} phase="fade" /> },
};

// ------------------------------------------------------------------------------------------------ P3-32 map → 3D (soft round mask)
const MapToRiver: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const s = f / 30;
  // 0–0.8 s the close map (river red, 17°N faint); 0.8–1.9 s a soft circle opens on the 3D top-down view of the same place
  const r = interpolate(s, [0.8, 1.9], [0, 140], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const mask = `radial-gradient(circle at 50% 52%, #000 ${Math.max(0, r - 18)}%, transparent ${r}%)`;
  return (
    <AbsoluteFill>
      <LineMap dur={dur} push={0} footer={FOOT_CLOSE} cam={{ lon: 107.075, lat: 17.017, span: 0.205 }}
        lines={[{ pts: DEMARCATION_RIVER, style: "red" }, { pts: L17, style: "faint", dash: true, label: { text: "17°N", at: [107.0, 17.0], t0: 0, anchor: "end", dy: -10, size: 24 } }]} />
      <AbsoluteFill style={{ WebkitMaskImage: mask, maskImage: mask }}>
        <RiverDescent dur={dur} />
      </AbsoluteFill>
      <NameTagSmall dur={dur} top="BẾN HẢI RIVER (Ben High)" sub="Quảng Trị" at={2.7 * 30} />
      <LateTag at={2.0} text="3D reconstruction · terrain: Copernicus DEM (present day) · not to scale" />
    </AbsoluteFill>
  );
};
const LateTag: React.FC<{ at: number; text: string }> = ({ at, text }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at * 30, at * 30 + 10, at * 30 + 100, at * 30 + 114], [0, 1, 1, 0], CL);
  return k <= 0 ? null : <div style={{ position: "absolute", right: 44, bottom: 34, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}>{text}</div>;
};
const NameTagSmall: React.FC<P & { top: string; sub: string; at: number }> = (p) => <Lower2 {...p} />;

// ------------------------------------------------------------------------------------------------ P3-09 civilians may move (Art. 14(d)): both directions across the line
const CrossArrows: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const kA = ease(f, 10, 40), kB = ease(f, 26, 56);
  // schematic arrows across the river, both ways (Art. 14(d)); the 3D view is straight down over the Hiền Lương bridge, north up
  const arrow = (x: number, y0: number, y1: number, k: number, col: string) => {
    const y = y0 + (y1 - y0) * k;
    return k <= 0 ? null : (
      <g>
        <line x1={x} y1={y0} x2={x} y2={y} stroke={col} strokeWidth={8} strokeLinecap="round" strokeDasharray="18 12" />
        <polygon points="0,0 -26,-13 -26,13" fill={col} transform={`translate(${x} ${y}) rotate(${y1 > y0 ? 90 : -90})`} />
      </g>
    );
  };
  return (
    <AbsoluteFill>
      <RiverDescent dur={dur} v={10} />
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {arrow(760, 240, 800, kA, palette.paper)}
        {arrow(1160, 840, 280, kB, palette.gold)}
      </svg>
      <div style={{ position: "absolute", right: 44, top: 40, fontFamily: fonts.body, fontSize: 22, color: palette.paper, background: "rgba(14,12,10,0.7)", padding: "6px 12px" }}>schematic · the right to move either way</div>
    </AbsoluteFill>
  );
};

// ------------------------------------------------------------------------------------------------ small parts
const SigBlocks: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const kL = env(f, dur, 8, 6), kR = env(f, dur, 70, 6); // right block lights at "French Union" (≈ +2.75 s)
  const box = (k: number, t: string) => (
    <div style={{ width: 640, padding: "26px 30px", background: "rgba(242,232,213,0.93)", opacity: 0.35 + 0.65 * k, fontFamily: fonts.title, fontWeight: 700, fontSize: 34, lineHeight: 1.25, color: palette.ink }}>{t}</div>
  );
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: env(f, dur, 6, 6) }}>
      <div style={{ display: "flex", gap: 40 }}>
        {box(kL, "For the Commander-in-Chief of the People's Army of Viet-Nam")}
        {box(kR, "For the Commander-in-Chief of the French Union forces in Indo-China")}
      </div>
      <div style={{ fontFamily: fonts.body, fontSize: 22, color: palette.paper, marginTop: 18, background: "rgba(14,12,10,0.7)", padding: "4px 12px" }}>Agreement, 20 July 1954 · signature blocks · FRUS 1952–54, vol. XVI, doc. 1035</div>
    </AbsoluteFill>
  );
};
const Countries: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const items: [string, number][] = [["CANADA", 1.5], ["INDIA (chair)", 2.15], ["POLAND", 2.8]];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 30 }}>
        {items.map(([t, a]) => (
          <div key={t} style={{ opacity: env(f, dur, a * 30, 6), background: "rgba(20,17,15,0.86)", border: "1px solid rgba(201,164,92,0.7)", padding: "18px 34px", fontFamily: fonts.body, fontWeight: 600, fontSize: 44, letterSpacing: 3, color: palette.paper }}>{t}</div>
        ))}
      </div>
      <div style={{ opacity: env(f, dur, 100, 6), fontFamily: fonts.body, fontSize: 22, color: palette.paper, marginTop: 16, background: "rgba(14,12,10,0.7)", padding: "4px 12px" }}>International commission · Agreement, Art. 29, 34</div>
    </AbsoluteFill>
  );
};
const NineList: React.FC<P> = ({ dur }) => {
  const f = useCurrentFrame();
  const names = ["Cambodia", "Democratic Republic of Viet-Nam", "France", "Laos", "People's Republic of China", "State of Viet-Nam", "USSR", "United Kingdom", "United States"];
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ background: "rgba(20,17,15,0.86)", border: "1px solid rgba(201,164,92,0.7)", padding: "26px 46px", opacity: env(f, dur, 4, 6) }}>
        <div style={{ fontFamily: fonts.body, fontSize: 22, color: palette.gold, marginBottom: 10 }}>Final Declaration, 21 July 1954 · participants listed in the heading · no signatures</div>
        {names.map((n, i) => (
          <div key={n} style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 36, color: palette.paper, opacity: ease(f, 8 + i * 6, 16 + i * 6), lineHeight: 1.25 }}>{n}</div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
const BigWord: React.FC<P & { text: string; sub: string }> = ({ dur, text, sub }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, 6, 6);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ textAlign: "center", opacity: k }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 170, letterSpacing: 12, color: palette.paper, textShadow: "0 3px 24px rgba(0,0,0,0.75)" }}>{text}</div>
        <div style={{ fontFamily: fonts.body, fontSize: 30, color: palette.paper, marginTop: 6, background: "rgba(14,12,10,0.6)", padding: "4px 14px", display: "inline-block" }}>{sub}</div>
      </div>
    </AbsoluteFill>
  );
};
const THREE = [
  { place: "WASHINGTON", date: "27 MAY 1955", line: "Advise Diệm to demand rigid guarantees", src: "summary · FRUS 1955–57, vol. I, doc. 195", at: 0 },
  { place: "SAIGON", date: "16 JULY 1955", line: "“We did not sign the Geneva accords”", src: "FRUS 1955–57, vol. I, doc. 230", at: 0 },
  { place: "HANOI", date: "19 JULY 1955", line: "Proposes talks on free general elections", src: "summary · FRUS 1955–57, vol. I, doc. 233, n. 3", at: 0 },
];
/** the three same-size cards over the wide map; `lit` = the card being told; cards appear in date order (the earlier ones stay) */
const ThreeOver: React.FC<P & { lit: number }> = ({ dur, lit }) => (
  <AbsoluteFill>
    {lit === 0 ? <RoomMornE dur={dur} /> : lit === 1 ? <RiverDescent dur={dur} v={8} /> : <VnMap dur={dur} cam={{ lon: 105.85, lat: 20.72, span: 1.8 }} push={0.06} markers={[{ at: [105.852, 21.028], kind: "city", label: "Hà Nội", t0: 0 }]} />}
    <AbsoluteFill style={{ background: "rgba(10,12,16,0.35)" }} />
    <ThreeDates dur={dur} cards={THREE.slice(0, lit + 1).map((c, i) => ({ ...c, at: i === lit ? 0.15 : 0 }))} lit={() => lit} />
  </AbsoluteFill>
);

