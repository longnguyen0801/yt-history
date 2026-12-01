import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";

// Top-down diagram of the Paris conference table (episode 02). Schematic, not a reconstruction of the room.
// Variants:
//  two-sides   : one round table, two seat groups (the American reading: "our side, your side")
//  four-parties: one round table, four equal seats (Hanoi's and the Front's reading)
//  morph       : alternates between the two readings
//  soviet      : round table + two small rectangular tables at opposite sides (Soviet suggestion, FRUS 1964–68 VII doc. 280)
//  channels    : two tiers: PUBLIC SESSIONS (4 seats) above, PRIVATE TALKS (2 seats) below
// No red by default; pass `redSeat` to mark one seat as the frame's single red element.
type Variant = "two-sides" | "four-parties" | "morph" | "soviet" | "channels";

const Seat: React.FC<{ x: number; y: number; label: string; red?: boolean; op?: number }> = ({ x, y, label, red, op = 1 }) => (
  <g opacity={op}>
    <circle cx={x} cy={y} r={34} fill={red ? palette.red : palette.slate} />
    <text x={x} y={y + 78} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={26} letterSpacing={3} fill={palette.ink}>
      {label}
    </text>
  </g>
);

const Round: React.FC<{ cx: number; cy: number; r: number; split?: boolean }> = ({ cx, cy, r, split }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill="#FBF7EE" stroke={palette.ink} strokeWidth={4} />
    {split ? <line x1={cx} y1={cy - r} x2={cx} y2={cy + r} stroke={palette.ink} strokeWidth={3} strokeDasharray="14 10" /> : null}
  </g>
);

export const TableDiagram: React.FC<{
  variant: Variant;
  caption?: string;
  source?: string;
  labels?: Partial<Record<"us" | "rvn" | "drv" | "front", string>>;
  redSeat?: "us" | "rvn" | "drv" | "front";
}> = ({ variant, caption, source, labels = {}, redSeat }) => {
  const frame = useCurrentFrame();
  const L = { us: "UNITED STATES", rvn: "SAIGON", drv: "HANOI", front: "THE FRONT", ...labels };
  const cx = 960;
  const cy = 500;
  const r = 230;
  const fourSeats = (op = 1) => (
    <>
      <Seat x={cx - r - 90} y={cy} label={L.us} red={redSeat === "us"} op={op} />
      <Seat x={cx} y={cy - r - 70} label={L.rvn} red={redSeat === "rvn"} op={op} />
      <Seat x={cx + r + 90} y={cy} label={L.drv} red={redSeat === "drv"} op={op} />
      <Seat x={cx} y={cy + r + 40} label={L.front} red={redSeat === "front"} op={op} />
    </>
  );
  const twoSides = (op = 1) => (
    <g opacity={op}>
      <Seat x={cx - r - 90} y={cy - 70} label={L.us} red={redSeat === "us"} />
      <Seat x={cx - r - 90} y={cy + 90} label={L.rvn} red={redSeat === "rvn"} />
      <Seat x={cx + r + 90} y={cy - 70} label={L.drv} red={redSeat === "drv"} />
      <Seat x={cx + r + 90} y={cy + 90} label={L.front} red={redSeat === "front"} />
      <text x={cx - r / 2} y={cy + 12} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={34} fill={palette.slate}>OUR SIDE</text>
      <text x={cx + r / 2} y={cy + 12} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={34} fill={palette.slate}>YOUR SIDE</text>
    </g>
  );
  // morph: 0 → two sides, 1 → four parties, alternating every ~1.5 s
  const phase = (Math.sin(frame / 14) + 1) / 2;

  let body: React.ReactNode;
  if (variant === "two-sides") {
    body = (<><Round cx={cx} cy={cy} r={r} split />{twoSides()}</>);
  } else if (variant === "four-parties") {
    body = (<><Round cx={cx} cy={cy} r={r} />{fourSeats()}</>);
  } else if (variant === "morph") {
    body = (
      <>
        <Round cx={cx} cy={cy} r={r} split={phase < 0.5} />
        {twoSides(1 - phase)}
        {fourSeats(phase)}
        <text x={cx} y={cy + 30} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={110} fill={palette.ink}>
          {phase < 0.5 ? "2" : "4"}
        </text>
      </>
    );
  } else if (variant === "soviet") {
    body = (
      <>
        <Round cx={cx} cy={cy} r={r} />
        <rect x={cx - r - 150} y={cy - 70} width={110} height={140} fill="#FBF7EE" stroke={palette.ink} strokeWidth={4} />
        <rect x={cx + r + 40} y={cy - 70} width={110} height={140} fill="#FBF7EE" stroke={palette.ink} strokeWidth={4} />
        <text x={cx} y={cy + 12} textAnchor="middle" fontFamily={fonts.typewriter} fontSize={30} fill={palette.slate}>ROUND TABLE</text>
      </>
    );
  } else {
    const appear = interpolate(frame, [20, 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    body = (
      <>
        <text x={360} y={190} fontFamily={fonts.typewriter} fontSize={34} letterSpacing={5} fill={palette.slate}>PUBLIC SESSIONS · AVENUE KLEBER</text>
        <Round cx={cx} cy={300} r={110} />
        <Seat x={cx - 200} y={300} label={L.us} />
        <Seat x={cx - 70} y={140} label={L.rvn} />
        <Seat x={cx + 200} y={300} label={L.drv} />
        <Seat x={cx + 70} y={140} label={L.front} red={redSeat === "front"} />
        <g opacity={appear}>
          <line x1={240} y1={560} x2={1680} y2={560} stroke={palette.ink} strokeWidth={2} strokeDasharray="10 10" />
          <text x={360} y={640} fontFamily={fonts.typewriter} fontSize={34} letterSpacing={5} fill={palette.slate}>PRIVATE TALKS · OUTSIDE PARIS</text>
          <Round cx={cx} cy={780} r={90} />
          <Seat x={cx - 180} y={780} label={L.us} />
          <Seat x={cx + 180} y={780} label={L.drv} red={redSeat === "drv"} />
        </g>
      </>
    );
  }

  return (
    <AbsoluteFill>
      <Paper />
      <svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{ position: "absolute" }}>
        {body}
      </svg>
      {caption ? (
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 70, textAlign: "center", fontFamily: fonts.body, fontSize: 30, color: palette.ink }}>
          {caption}
        </div>
      ) : null}
      {source ? (
        <div style={{ position: "absolute", right: 60, bottom: 26, fontFamily: fonts.body, fontSize: 20, color: "rgba(30,27,24,0.6)" }}>{source}</div>
      ) : null}
      <div style={{ position: "absolute", left: 60, bottom: 26, fontFamily: fonts.body, fontSize: 20, color: "rgba(30,27,24,0.5)" }}>
        Diagram, not to scale
      </div>
    </AbsoluteFill>
  );
};
