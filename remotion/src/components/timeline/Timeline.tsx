import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";

// Horizontal timeline on paper. Bars = periods, marks = single dates. One bar or mark may be red.
export type Bar = { from: number; to: number; label: string; row: number; red?: boolean; at?: number };
export type Mark = { at: number; label: string; red?: boolean; showAt?: number };

export const Timeline: React.FC<{
  from: number;
  to: number;
  bars?: Bar[];
  marks?: Mark[];
  title?: string;
}> = ({ from, to, bars = [], marks = [], title }) => {
  const frame = useCurrentFrame();
  const X0 = 180;
  const X1 = 1740;
  const x = (t: number) => X0 + ((t - from) / (to - from)) * (X1 - X0);
  const axisY = 620;
  const years = [];
  const span = to - from;
  const step = span > 30 ? 5 : span > 12 ? 2 : 1; // keep year labels readable
  for (let y = Math.ceil(from); y <= Math.floor(to); y++) years.push(y);
  const grow = (i: number, at?: number) => {
    const s = at ?? 8 + i * 8;
    return interpolate(frame, [s, s + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  };
  return (
    <AbsoluteFill>
      <Paper />
      {title ? (
        <div style={{ position: "absolute", left: X0, top: 140, fontFamily: fonts.title, fontWeight: 900, fontSize: 72, color: palette.ink }}>{title}</div>
      ) : null}
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        <line x1={X0} y1={axisY} x2={X1} y2={axisY} stroke={palette.ink} strokeWidth={3} />
        {years.map((y) => (
          <g key={y}>
            <line x1={x(y)} y1={axisY - (y % step === 0 ? 10 : 5)} x2={x(y)} y2={axisY + (y % step === 0 ? 10 : 5)} stroke={palette.ink} strokeWidth={2} />
            {y % step === 0 ? (
              <text x={x(y)} y={axisY + 50} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={30} fill={palette.ink}>
                {y}
              </text>
            ) : null}
          </g>
        ))}
        {bars.map((b, i) => {
          const g = grow(i, b.at);
          const y = axisY - 70 - b.row * 90;
          const w = (x(b.to) - x(b.from)) * g;
          return (
            <g key={b.label}>
              <rect x={x(b.from)} y={y} width={w} height={38} rx={4} fill={b.red ? palette.red : palette.slate} opacity={0.9} />
              <text x={x(b.from)} y={y - 14} fontFamily={fonts.body} fontWeight={600} fontSize={28} fill={palette.ink} opacity={g}>
                {b.label}
              </text>
            </g>
          );
        })}
        {marks.map((m, i) => {
          const g = grow(bars.length + i, m.showAt);
          return (
            <g key={m.label} opacity={g}>
              <line x1={x(m.at)} y1={axisY + 70} x2={x(m.at)} y2={axisY + 100} stroke={m.red ? palette.red : palette.ink} strokeWidth={3} />
              <circle cx={x(m.at)} cy={axisY} r={12} fill={m.red ? palette.red : palette.ink} />
              <text x={x(m.at)} y={axisY + 140} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={28} fill={m.red ? palette.red : palette.ink}>
                {m.label}
              </text>
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
