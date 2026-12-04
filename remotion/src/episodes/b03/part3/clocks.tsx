// b03 Part 3 typewriter clocks (Special Elite = ASCII only): the deadline countdown (Part 2 starts it at "20 JULY"; Part 3
// brings it to "20 JULY · 24:00") and the 300-day clock that runs out in "MAY 1955" (W8: 300 days from entry into force,
// 22 July 1954 24:00 → May 1955; our own count gives 18 May, Vietnamese sources 20 May: the card says only "MAY 1955").
// Each card sits over a darkened picture passed as children (never a blank slide).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, Easing } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { env } from "./cards";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const Shade: React.FC<{ k?: number }> = ({ k = 0.55 }) => <AbsoluteFill style={{ background: `radial-gradient(ellipse 70% 60% at 50% 50%, rgba(10,12,16,${k}) 0%, rgba(10,12,16,${Math.min(0.9, k + 0.2)}) 100%)` }} />;

/** Flip-card style date in typewriter type. `steps` = [label, at s]; the last one stays. `time` types on at `timeAt`; red = the
 *  frame's one red thing (the deadline). */
export const CountdownCard: React.FC<{ dur: number; steps: [string, number][]; time?: string; timeAt?: number; redAt?: number; children?: React.ReactNode }> = ({ dur, steps, time, timeAt = 0, redAt, children }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  let cur = steps[0][0], since = steps[0][1];
  for (const [l, a] of steps) if (t >= a) { cur = l; since = a; }
  const flip = interpolate(t - since, [0, 0.18], [0, 1], { ...CL, easing: Easing.out(Easing.cubic) });
  const k = env(f, dur, 2, 4);
  const tn = time ? Math.floor(interpolate(t, [timeAt, timeAt + time.length * 0.07], [0, time.length], CL)) : 0;
  const red = redAt !== undefined && t >= redAt;
  return (
    <AbsoluteFill>
      {children}
      <Shade />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: k }}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 36 }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 150, letterSpacing: 10, color: palette.paper, transform: `translateY(${(1 - flip) * -26}px)`, opacity: 0.35 + 0.65 * flip, textShadow: "0 3px 24px rgba(0,0,0,0.75)" }}>{cur}</div>
          {time ? (
            <div style={{ fontFamily: fonts.typewriter, fontSize: 150, letterSpacing: 10, color: red ? palette.red : palette.paper, textShadow: "0 3px 24px rgba(0,0,0,0.75)" }}>
              {time.slice(0, tn)}
              <span style={{ opacity: 0 }}>{time.slice(tn)}</span>
            </div>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** 300-day clock: a day counter running 0 → 300 with the month under it, ending on MAY 1955 (red when it runs out).
 *  Day d after 22 Jul 1954 (entry into force, N30/W8) → month label computed, ASCII only. */
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const monthOf = (day: number) => {
  const d = new Date(Date.UTC(1954, 6, 22) + day * 86400000);
  return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const Clock300: React.FC<{ dur: number; runFrom?: number; runTo?: number; children?: React.ReactNode; ticksEvery?: number }> = ({ dur, runFrom = 0.3, runTo = 3.2, children }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const day = Math.round(interpolate(t, [runFrom, runTo], [0, 300], { ...CL, easing: Easing.inOut(Easing.quad) }));
  const done = day >= 300;
  const k = env(f, dur, 2, 4);
  return (
    <AbsoluteFill>
      {children}
      <Shade k={0.25} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", opacity: k }}>
        <div style={{ textAlign: "center" }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 64, letterSpacing: 8, color: "rgba(242,232,213,0.8)" }}>DAY</div>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 210, letterSpacing: 12, color: palette.paper, lineHeight: 1, textShadow: "0 3px 24px rgba(0,0,0,0.75)" }}>{String(day).padStart(3, "0")}<span style={{ fontSize: 90, opacity: 0.7 }}> / 300</span></div>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 96, letterSpacing: 10, marginTop: 18, color: done ? palette.red : palette.paper, textShadow: "0 3px 20px rgba(0,0,0,0.75)" }}>{done ? "MAY 1955" : monthOf(day)}</div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
