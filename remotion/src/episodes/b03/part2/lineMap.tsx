// b03 Part 2 · "the line on the map": the war-room map of Vietnam with the lines of Part 2 (none yet → 13th and 18th → 16th).
// Built on the shared WarRoomMap (do not edit it here). 1954 rules (INBOX b03-part1 row): no 1972 airfields, no
// "NORTH/SOUTH VIETNAM" labels (partition is what the episode is about); "VIETNAM" is printed by us.
// The line being narrated is the frame's ONE red element; earlier lines drop to ink/gold.
// Parallel end points = where the parallel crosses Vietnam's modern western border and the coast (computed from the map's own
// borders_modern / coast geojson, 4/12/2026): 13°N 107.473→109.398, 16°N 107.435→108.277, 18°N 105.582→106.483.
// Coast points: sources.md M1 (Kỳ Anh 18.053/106.357, Đèo Ngang 17.956/106.465), M2 (Tuy Hòa 13.052/109.310).
import React from "react";
import { interpolate, useCurrentFrame, useVideoConfig, Easing } from "remotion";
import { WarRoomMap, type LonLat, type MapCam, type CamKey, type LegendRow } from "../../../components/battle3d/map/warRoomMap";
import { fonts, palette } from "../../../components/brand/theme";

export const PARALLELS: Record<13 | 16 | 18, [LonLat, LonLat]> = {
  13: [[107.473, 13], [109.398, 13]],
  16: [[107.435, 16], [108.277, 16]],
  18: [[105.582, 18], [106.483, 18]],
};
export const PLACES = {
  tuyHoa: [109.31, 13.052] as LonLat,
  kyAnh: [106.357, 18.053] as LonLat,
  deoNgang: [106.465, 17.956] as LonLat,
  vinh: [105.681, 18.673] as LonLat,
  hue: [107.585, 16.463] as LonLat,
  quiNhon: [109.22, 13.77] as LonLat,
  pleiku: [108.0, 13.98] as LonLat,
  anKhe: [108.66, 13.955] as LonLat,
};
/** central Vietnam: 13th to 18th parallel with margin, the East Sea and Hoàng Sa in view */
export const CAM_CENTRAL: MapCam = { lon: 108.9, lat: 15.75, span: 14.5 };
export const CAM_VIETNAM: MapCam = { lon: 107.4, lat: 16.0, span: 17 };

export type LineSpec = {
  lat: 13 | 16 | 18;
  t0: number; // s: starts drawing (west → east, the way the narration reads it: from the border to the coast)
  t1?: number; // s: fully drawn (default t0 + 1.6)
  tone: "red" | "ink" | "gold";
  label?: string;
  labelT?: number;
};

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

/** one parallel drawn as a self-drawing stroke (dash offset), with a small soft halo so it reads on the relief */
const Stroke: React.FC<{ a: [number, number]; b: [number, number]; k: number; tone: LineSpec["tone"]; w: number }> = ({ a, b, k, tone, w }) => {
  if (k <= 0) return null;
  const col = tone === "red" ? palette.red : tone === "gold" ? palette.gold : "#2A2622";
  const x = a[0] + (b[0] - a[0]) * k;
  const y = a[1] + (b[1] - a[1]) * k;
  return (
    <g>
      <line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke="#F2E8D5" strokeOpacity={0.55} strokeWidth={w + 5} strokeLinecap="round" />
      <line x1={a[0]} y1={a[1]} x2={x} y2={y} stroke={col} strokeWidth={w} strokeLinecap="round" />
      {k < 1 ? <circle cx={x} cy={y} r={w * 0.9} fill={col} /> : null}
    </g>
  );
};

export const LineMap: React.FC<{
  dur: number;
  cam?: MapCam | CamKey[];
  push?: number;
  lines?: LineSpec[];
  /** measuring bar between 13°N and 18°N, in the sea east of the coast */
  measure?: { t0: number; text: string };
  coastPins?: { at: LonLat; text: string; t0: number; anchor?: "start" | "end"; dx?: number; dy?: number }[];
  legend?: LegendRow[];
  date?: string;
  /** empty map ("no one drew a line"): just the country label */
  empty?: boolean;
}> = ({ dur, cam = CAM_CENTRAL, push = 0.04, lines = [], measure, coastPins = [], legend, date, empty }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const reds = lines.filter((l) => l.tone === "red" && s >= l.t0).length;
  if (reds > 1 && frame % 30 === 0) console.warn("[b03 LineMap] more than one red line in frame", frame);
  return (
    <WarRoomMap
      dur={dur}
      cam={cam}
      push={push}
      tilt={0}
      fadeIn={1}
      airfields={false}
      rail={false}
      towns={["hanoi", "vinh", "danang", "saigon", "vientiane"]}
      hide={["NORTH VIETNAM", "SOUTH VIETNAM"]}
      legend={legend}
      date={date}
      labels={[
        { at: [107.9, 14.75], text: "VIETNAM", caps: true, size: 30, tone: "faint" },
      ]}
      extra={(P, px) => {
        const w = Math.max(8, px(7));
        return (
          <g>
            {!empty &&
              lines.map((l, i) => {
                const [a, b] = PARALLELS[l.lat];
                const k = interpolate(s, [l.t0, l.t1 ?? l.t0 + 1.6], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
                const pa = P(a), pb = P(b);
                const lk = interpolate(s, [l.labelT ?? (l.t1 ?? l.t0 + 1.6), (l.labelT ?? (l.t1 ?? l.t0 + 1.6)) + 0.5], [0, 1], CL);
                return (
                  <g key={i}>
                    <Stroke a={pa} b={pb} k={k} tone={l.tone} w={w} />
                    {l.label && lk > 0 ? (
                      <text x={pa[0] - 14} y={pa[1] + 9} textAnchor="end" fontFamily={fonts.typewriter} fontSize={28} letterSpacing={2}
                        fill={l.tone === "red" ? palette.red : "#F2E8D5"} opacity={lk} style={{ paintOrder: "stroke" }} stroke="#0E1A28" strokeWidth={5}>
                        {l.label}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            {coastPins.map((p, i) => {
              const o = interpolate(s, [p.t0, p.t0 + 0.5], [0, 1], CL);
              if (o <= 0) return null;
              const [x, y] = P(p.at);
              return (
                <g key={i} opacity={o}>
                  <circle cx={x} cy={y} r={7} fill="#F2E8D5" stroke="#1E1B18" strokeWidth={2.5} />
                  <text x={x + (p.dx ?? 16)} y={y + (p.dy ?? 9)} textAnchor={p.anchor ?? "start"} fontFamily={fonts.body} fontWeight={600} fontSize={27}
                    fill="#F2E8D5" style={{ paintOrder: "stroke" }} stroke="#0E1A28" strokeWidth={6}>
                    {p.text}
                  </text>
                </g>
              );
            })}
            {measure
              ? (() => {
                  const k = interpolate(s, [measure.t0, measure.t0 + 1.4], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
                  if (k <= 0) return null;
                  const lon = 110.35;
                  const [x, yTop] = P([lon, 18]);
                  const [, yBot] = P([lon, 13]);
                  const yb = yTop + (yBot - yTop) * k;
                  const to = interpolate(s, [measure.t0 + 1.2, measure.t0 + 1.7], [0, 1], CL);
                  return (
                    <g>
                      <line x1={x} y1={yTop} x2={x} y2={yb} stroke="#F2E8D5" strokeWidth={3} />
                      <line x1={x - 14} y1={yTop} x2={x + 14} y2={yTop} stroke="#F2E8D5" strokeWidth={3} />
                      {k >= 1 ? <line x1={x - 14} y1={yBot} x2={x + 14} y2={yBot} stroke="#F2E8D5" strokeWidth={3} /> : null}
                      <g opacity={to}>
                        <rect x={x + 24} y={(yTop + yBot) / 2 - 44} width={420} height={88} rx={6} fill="#0E1A28" fillOpacity={0.82} />
                        <text x={x + 42} y={(yTop + yBot) / 2 - 6} fontFamily={fonts.body} fontWeight={600} fontSize={34} fill="#F2E8D5">
                          ≈ 550 km north to south
                        </text>
                        <text x={x + 42} y={(yTop + yBot) / 2 + 28} fontFamily={fonts.body} fontSize={22} fill="#C9C1B0">
                          {measure.text}
                        </text>
                      </g>
                    </g>
                  );
                })()
              : null}
          </g>
        );
      }}
    />
  );
};
