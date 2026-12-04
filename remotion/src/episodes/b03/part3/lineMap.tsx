// b03 Part 3 maps on the shared war-room map: the episode's lines (lines.ts), the final demarcation line drawn along the
// Bến Hải and due west to Laos, a local Copernicus GLO-30 relief for close views (public/battle3d/map/b03p3/relief_benhai.webp,
// made by remotion/scripts/b03p3_dem_prep.py), the two-way movement map and the "all lines" ending.
// Rules: the line being told is the frame's ONE red element; other lines paper/gold; "Schematic map · positions approximate".
import React from "react";
import { interpolate, staticFile, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { WarRoomMap, type LonLat, type WarRoomMapProps } from "../../../components/battle3d/map/warRoomMap";
import { fonts, palette } from "../../../components/brand/theme";
import { BENHAI_RIVER, BO_HO_SU, CUA_TUNG, DEMARCATION, DEMARCATION_RIVER, HIEN_LUONG, LAO_BORDER_AT_BHS, LAO_BORDER_NEAR, PARALLEL } from "../lines";

type XY = [number, number];
const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const RELIEF_BB: [number, number, number, number] = [106.3, 16.6, 107.45, 17.35];

/** cut a screen polyline at fraction k of its length */
const cutXY = (p: XY[], k: number): XY[] => {
  if (k >= 1) return p;
  if (k <= 0) return [p[0]];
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
const dP = (p: XY[]) => p.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");

export type LineStyle = "red" | "paper" | "gold" | "faint";
export type DrawnLine = {
  pts: LonLat[];
  style: LineStyle;
  /** draw-on window (s from clip start); omitted = fully drawn */
  t0?: number;
  t1?: number;
  /** fade the line out over [a, b] s */
  out?: [number, number];
  /** fade in over [a, b] s (instead of drawing on) */
  fadeIn?: [number, number];
  label?: { text: string; at: LonLat; t0?: number; anchor?: "start" | "end" | "middle"; dy?: number; size?: number };
  width?: number;
  dash?: boolean;
};

const strokeOf = (s: LineStyle) => (s === "red" ? palette.red : s === "gold" ? palette.gold : s === "faint" ? "rgba(242,232,213,0.55)" : palette.paper);

/** The war-room map with the episode's lines in `extra`. `relief` crossfades in the GLO-30 relief for close views. */
/** The shared map's built-in NAMES include "SOUTH VIETNAM"/"NORTH VIETNAM" (1972 names, wrong for 1954): b03 P3 maps pass
 *  names={false} and draw the channel's sea names themselves (CLAUDE.md: "East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)"). */
const HOANG_SA: LonLat[] = [[111.2, 16.5], [111.6, 16.45], [111.75, 16.55], [112.33, 16.83], [112.2, 16.95], [112.7, 16.67], [111.6, 15.8], [112.0, 16.2]];
const TRUONG_SA: LonLat[] = [[111.9, 8.65], [114.36, 10.38], [114.28, 11.05], [114.0, 10.0], [114.8, 9.9], [115.5, 10.7], [113.8, 8.9], [115.1, 9.4], [116.1, 9.9], [112.9, 9.6]];
const SeaNames: React.FC<{ P: (p: LonLat) => [number, number]; k: number }> = ({ P, k }) => {
  const t = (at: LonLat, text: string, size: number, italic: boolean, fill: string) => {
    const [x, y] = P(at);
    if (x < 140 || x > 1780 || y < 120 || y > 960) return null;
    return <text x={x} y={y} fontFamily={fonts.body} fontWeight={italic ? 400 : 600} fontStyle={italic ? "italic" : undefined} fontSize={size} fill={fill} textAnchor="middle" letterSpacing={italic ? 3 : 1}
      stroke="rgba(20,24,30,0.72)" strokeWidth={4} strokeLinejoin="round" paintOrder="stroke" opacity={k * 0.85}>{text}</text>;
  };
  return (
    <g>
      {[...HOANG_SA, ...TRUONG_SA].map((d, i) => {
        const [x, y] = P(d);
        return x > 40 && x < 1880 && y > 40 && y < 1040 ? <circle key={i} cx={x} cy={y} r={3.2} fill="#F2E8D5" stroke="#1E1B18" strokeWidth={1} opacity={k * 0.85} /> : null;
      })}
      {t([111.95, 17.25], "Hoàng Sa (Vietnam)", 24, false, "#F2E8D5")}
      {t([110.6, 14.2], "East Sea", 28, true, "#BFD3E0")}
      {t([114.2, 11.85], "Trường Sa (Vietnam)", 24, false, "#F2E8D5")}
    </g>
  );
};

export const LineMap: React.FC<WarRoomMapProps & { lines: DrawnLine[]; dmz?: { t0: number; out?: [number, number] }; relief?: boolean }> = ({ lines, dmz, relief = true, extra, ...map }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  return (
    <WarRoomMap
      towns={false}
      airfields={false}
      rail={false}
      names={false}
      fadeIn={1}
      {...map}
      extra={(P, px) => {
        const pxPerDeg = P([1, 0])[0] - P([0, 0])[0];
        const span = 1920 / pxPerDeg;
        const kRel = relief ? 1 - interpolate(span, [1.2, 1.6], [0, 1], CL) : 0; // narrow crossfade: the sharper patch read as an inset rectangle
        const [a, b] = P([RELIEF_BB[0], RELIEF_BB[3]]), [c, e] = P([RELIEF_BB[2], RELIEF_BB[1]]);
        const wz = Math.min(1.8, Math.max(0.8, Math.pow(3 / span, 0.25)));
        return (
          <g>
            <SeaNames P={P} k={1 - kRel} />
            {kRel > 0.01 ? <image href={staticFile("battle3d/map/b03p3/relief_benhai.webp")} x={a} y={b} width={c - a} height={e - b} opacity={kRel} preserveAspectRatio="none" /> : null}
            {/* Lao–Vietnam border redrawn over the local relief (same style as the map's modern borders) */}
            {kRel > 0.01 ? (
              <g fill="none" strokeLinejoin="round" opacity={kRel}>
                <path d={dP(LAO_BORDER_NEAR.map(P))} stroke="#1E1B18" strokeOpacity={0.3} strokeWidth={4} />
                <path d={dP(LAO_BORDER_NEAR.map(P))} stroke="#F2E8D5" strokeOpacity={0.6} strokeWidth={1.7} strokeDasharray="12 5 2 5" />
              </g>
            ) : null}
            {/* river course drawn in water colour under everything (the red line sits on it when told) */}
            {span < 4 ? <path d={dP(BENHAI_RIVER.map(P))} fill="none" stroke="#7FA6C2" strokeWidth={Math.max(2, px(0.12))} strokeLinejoin="round" strokeLinecap="round" opacity={0.9} /> : null}
            {/* DMZ band: up to 5 km each side of the line (N31) */}
            {dmz
              ? (() => {
                  const k = interpolate(s, [dmz.t0, dmz.t0 + 0.8], [0, 1], CL) * (dmz.out ? 1 - interpolate(s, dmz.out, [0, 1], CL) : 1);
                  if (k <= 0) return null;
                  return <path d={dP(DEMARCATION.map(P))} fill="none" stroke={palette.paper} strokeOpacity={0.16 * k} strokeWidth={px(10)} strokeLinejoin="round" strokeLinecap="round" />;
                })()
              : null}
            {lines.map((l, i) => {
              let k = 1;
              if (l.t0 !== undefined && l.t1 !== undefined) k = interpolate(s, [l.t0, l.t1], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
              const op = (l.fadeIn ? interpolate(s, l.fadeIn, [0, 1], CL) : 1) * (l.out ? 1 - interpolate(s, l.out, [0, 1], CL) : 1);
              if (k <= 0 || op <= 0.01) return null;
              const pts = cutXY(l.pts.map(P), k);
              const w = (l.width ?? (l.style === "red" ? 6 : l.style === "faint" ? 2.4 : 4.6)) * wz;
              const head = pts[pts.length - 1];
              const lk = l.label ? interpolate(s, [l.label.t0 ?? 0, (l.label.t0 ?? 0) + 0.5], [0, 1], CL) : 0;
              const [lx, ly] = l.label ? P(l.label.at) : [0, 0];
              return (
                <g key={i} opacity={op}>
                  <path d={dP(pts)} fill="none" stroke="rgba(14,20,28,0.55)" strokeWidth={w + 4} strokeLinejoin="round" strokeLinecap="round" />
                  <path d={dP(pts)} fill="none" stroke={strokeOf(l.style)} strokeWidth={w} strokeLinejoin="round" strokeLinecap="round" strokeDasharray={l.dash ? `${10 * wz} ${8 * wz}` : undefined} />
                  {k < 1 && l.style === "red" ? <circle cx={head[0]} cy={head[1]} r={w * 1.3} fill={palette.red} stroke={palette.paper} strokeWidth={2} /> : null}
                  {l.label && lk > 0 ? (
                    <text x={lx} y={ly + (l.label.dy ?? 0)} fontFamily={fonts.body} fontWeight={600} fontSize={l.label.size ?? 26} fill={palette.paper} textAnchor={l.label.anchor ?? "start"} opacity={lk}
                      stroke="rgba(20,24,30,0.72)" strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">{l.label.text}</text>
                  ) : null}
                </g>
              );
            })}
            {extra ? extra(P, px) : null}
          </g>
        );
      }}
    />
  );
};

// ---------------------------------------------------------------- shared line sets
export const L13 = PARALLEL[13], L16 = PARALLEL[16], L17 = PARALLEL[17], L18 = PARALLEL[18];
export { BENHAI_RIVER, BO_HO_SU, CUA_TUNG, DEMARCATION, DEMARCATION_RIVER, HIEN_LUONG, LAO_BORDER_AT_BHS };
export const FOOT_CLOSE = "Schematic map · positions approximate · borders: modern outlines · relief: Natural Earth, Copernicus DEM · river, border © OpenStreetMap contributors";
export const FOOT_WIDE = "Schematic map · positions approximate · borders: modern outlines · relief: Natural Earth";
/** legend for every line map (top-left) */
export const parallelLabel = (lat: number, at: LonLat, t0 = 0): DrawnLine["label"] => ({ text: `${lat}th parallel`, at, t0, anchor: "end", dy: -12, size: 24 });
