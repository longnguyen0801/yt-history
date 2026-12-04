// CountdownCard (b03, shared by Part 2 and Part 3): a typewriter calendar strip, June–July 1954, dates only.
// The marker moves to `today`; the `target` date ("20 JULY") is ringed in red = the frame's ONE red element.
// No quotation, no interpretation (Mendès France's deadline is paraphrase only, N17). Special Elite = ASCII only.
// Sits over a `plate` (blurred photo or 3D render) — never a paper slide.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";

const MONTHS: [string, number][] = [["JUNE", 30], ["JULY", 31]];
const parse = (d: string) => {
  const [n, m] = d.trim().split(/\s+/);
  const mi = MONTHS.findIndex(([name]) => name === m.toUpperCase());
  return mi < 0 ? 0 : (mi === 0 ? 0 : 30) + Number(n) - 1; // index in the 61-day strip
};
const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

export const CountdownCard: React.FC<{
  dur: number;
  today: string;
  target?: string;
  time?: string;
  variant: "cream" | "lacquer";
  plate?: React.ReactNode;
  note?: string;
  /** seconds: when the target ring draws */
  ringAt?: number;
  /** seconds: when the note appears */
  noteAt?: number;
  fromDay?: string;
  /** marker move window in seconds (default [0.4, 1.6]); Part 3 uses [0.1, 0.6] for a 3 s shot */
  moveAt?: [number, number];
  /** blur the plate (default true) */
  plateBlur?: boolean;
}> = ({ dur, today, target = "20 JULY", time, variant, plate, note, ringAt = 2, noteAt = 1.5, fromDay, moveAt = [0.4, 1.6], plateBlur = true }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const cream = variant === "cream";
  const ink = cream ? palette.ink : palette.paper;
  const sheet = cream ? "rgba(242,232,213,0.9)" : "rgba(20,17,15,0.82)";
  const ti = parse(today), gi = parse(target);
  const fi = fromDay ? parse(fromDay) : ti;
  const cur = interpolate(s, moveAt, [fi, ti], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const appear = interpolate(frame, [0, Math.min(10, Math.round(moveAt[0] * 30) + 1)], [0, 1], CL) * interpolate(frame, [dur - 8, dur], [1, 0], CL);
  // the strip: show from 10 days before today to 4 days after the target, scrolled so both fit
  const first = Math.max(0, Math.min(ti, fi) - 6), last = Math.min(60, gi + 4);
  const days = Array.from({ length: last - first + 1 }, (_, k) => first + k);
  const cellW = Math.min(64, 1500 / days.length);
  const x0 = 960 - (days.length * cellW) / 2;
  const ring = interpolate(s, [ringAt, ringAt + 0.8], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const push = 1 + 0.03 * (frame / Math.max(1, dur));
  const label = (i: number) => (i < 30 ? [i + 1, "JUNE"] : [i - 29, "JULY"]) as [number, string];
  return (
    <AbsoluteFill style={{ background: palette.night }}>
      {plate ? <AbsoluteFill style={plateBlur ? { filter: `blur(14px) brightness(${variant === "cream" ? 0.8 : 1.3})`, transform: "scale(1.06)" } : {}}>{plate}</AbsoluteFill> : null}
      <AbsoluteFill style={{ opacity: appear, transform: `scale(${push})` }}>
        <div style={{ position: "absolute", left: 140, right: 140, top: 300, height: 480, background: sheet, borderRadius: 6, boxShadow: "0 20px 60px rgba(0,0,0,0.45)" }} />
        <svg width={1920} height={1080} style={{ position: "absolute" }}>
          {days.map((d, k) => {
            const [n, m] = label(d);
            const x = x0 + k * cellW;
            const past = d < cur - 0.5;
            const isMonthStart = n === 1 || k === 0;
            return (
              <g key={d}>
                {isMonthStart ? (
                  <text x={x + 4} y={420} fontFamily={fonts.typewriter} fontSize={34} letterSpacing={4} fill={ink}>{m}</text>
                ) : null}
                <rect x={x + 3} y={450} width={cellW - 6} height={110} fill="none" stroke={ink} strokeOpacity={0.35} strokeWidth={1.5} />
                <text x={x + cellW / 2} y={520} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={Math.min(34, cellW * 0.6)} fill={ink} opacity={past ? 0.3 : 0.95}>{n}</text>
                {past ? <line x1={x + 8} y1={548} x2={x + cellW - 8} y2={462} stroke={ink} strokeOpacity={0.45} strokeWidth={2} /> : null}
              </g>
            );
          })}
          {/* current-date marker */}
          {(() => {
            const x = x0 + (cur - first) * cellW + cellW / 2;
            return (
              <g>
                <path d={`M ${x - 16} 600 L ${x + 16} 600 L ${x} 578 Z`} fill={ink} />
                <text x={x} y={650} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={40} letterSpacing={3} fill={ink}>{today.toUpperCase()}</text>
              </g>
            );
          })()}
          {/* target ring: the frame's one red */}
          {(() => {
            const x = x0 + (gi - first) * cellW + cellW / 2;
            const r = Math.max(46, cellW * 0.8);
            const c = 2 * Math.PI * r;
            return (
              <g>
                <circle cx={x} cy={505} r={r} fill="none" stroke={palette.red} strokeWidth={6} strokeDasharray={`${c * ring} ${c}`} transform={`rotate(-90 ${x} 505)`} />
                <text x={x} y={720} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={52} letterSpacing={4} fill={ink} opacity={ring}>
                  {target.toUpperCase()}{time ? ` · ${time}` : ""}
                </text>
              </g>
            );
          })()}
          {note ? (
            <text x={960} y={370} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={34} fill={ink}
              opacity={interpolate(s, [noteAt, noteAt + 0.5], [0, 1], CL)}>{note}</text>
          ) : null}
        </svg>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
