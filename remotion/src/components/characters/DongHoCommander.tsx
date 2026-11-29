import React from "react";
import { palette } from "../brand/theme";

// A cut-paper puppet in a Đông Hồ woodcut manner: flat colours, thick ink outlines.
// It is an ILLUSTRATION, not a likeness: no authentic portrait of a 10th-century figure exists.
//
// Every limb is its own <g> with a pivot, so a scene can animate it by passing angles:
//   <DongHoCommander flagArm={-10} swordArm={6} head={2} />
// The figure is drawn in a 400 x 760 box.

const INK = palette.ink;
const S = 7; // outline width, the "woodblock" line

type Props = {
  height: number;
  head?: number; // degrees
  flagArm?: number;
  swordArm?: number;
  style?: React.CSSProperties;
};

const Part: React.FC<{ x: number; y: number; angle: number; children: React.ReactNode }> = ({
  x,
  y,
  angle,
  children,
}) => <g transform={`rotate(${angle} ${x} ${y})`}>{children}</g>;

export const DongHoCommander: React.FC<Props> = ({
  height,
  head = 0,
  flagArm = 0,
  swordArm = 0,
  style,
}) => {
  const width = (height * 400) / 760;
  return (
    <svg width={width} height={height} viewBox="0 0 400 760" style={style}>
      <g stroke={INK} strokeWidth={S} strokeLinejoin="round" strokeLinecap="round">
        {/* flag arm + flag (behind the body) */}
        <Part x={262} y={292} angle={flagArm}>
          <line x1={318} y1={40} x2={318} y2={600} strokeWidth={9} />
          <path d="M 318 52 L 396 84 L 318 118 Z" fill={palette.ochre} />
          <path d="M 262 292 L 318 230 L 336 248 L 284 318 Z" fill={palette.pine} />
          <circle cx={322} cy={238} r={20} fill={palette.skin} />
        </Part>

        {/* legs */}
        <path d="M 150 560 L 140 690 L 190 690 L 196 560 Z" fill={palette.pine} />
        <path d="M 204 560 L 210 690 L 260 690 L 250 560 Z" fill={palette.pine} />
        <path d="M 124 690 L 196 690 L 196 716 L 116 716 Z" fill={INK} />
        <path d="M 204 690 L 276 690 L 284 716 L 204 716 Z" fill={INK} />

        {/* robe: the one red element of the frame */}
        <path d="M 140 270 L 260 270 L 300 580 L 100 580 Z" fill={palette.red} />
        {/* collar */}
        <path d="M 160 270 L 200 340 L 240 270" fill={palette.skin} />
        {/* belt */}
        <path d="M 120 420 L 280 420 L 284 452 L 116 452 Z" fill={palette.ochre} />
        {/* robe hem pattern, woodcut style */}
        <path d="M 112 548 Q 150 528 200 548 Q 250 568 290 548" fill="none" strokeWidth={5} />

        {/* sword arm */}
        <Part x={140} y={292} angle={swordArm}>
          <path d="M 140 292 L 104 410 L 128 420 L 160 310 Z" fill={palette.pine} />
          <circle cx={114} cy={420} r={20} fill={palette.skin} />
          {/* sword: steel blade, ochre guard */}
          <path d="M 106 446 L 124 450 L 76 650 L 62 640 Z" fill="#D8D2C4" strokeWidth={5} />
          <path d="M 86 438 L 146 452 L 142 466 L 82 452 Z" fill={palette.ochre} strokeWidth={5} />
        </Part>

        {/* head */}
        <Part x={200} y={262} angle={head}>
          {/* topknot and hair */}
          <circle cx={200} cy={122} r={24} fill={INK} />
          <path d="M 150 192 Q 152 140 200 136 Q 248 140 250 192 Z" fill={INK} />
          {/* face */}
          <circle cx={200} cy={200} r={56} fill={palette.skin} />
          {/* headband */}
          <path d="M 146 172 Q 200 156 254 172 L 252 186 Q 200 172 148 186 Z" fill={palette.ochre} />
          {/* brows, eyes, mouth: a few strokes, as in the prints; brows angled = resolve */}
          <path d="M 166 186 L 190 196" fill="none" strokeWidth={6} />
          <path d="M 210 196 L 234 186" fill="none" strokeWidth={6} />
          <ellipse cx={180} cy={208} rx={6} ry={7} fill={INK} stroke="none" />
          <ellipse cx={220} cy={208} rx={6} ry={7} fill={INK} stroke="none" />
          <path d="M 190 236 L 210 236" fill="none" strokeWidth={5} />
          {/* cheeks */}
          <circle cx={166} cy={224} r={7} fill="#E39A7E" stroke="none" opacity={0.8} />
          <circle cx={234} cy={224} r={7} fill="#E39A7E" stroke="none" opacity={0.8} />
          {/* beard */}
          <path d="M 176 250 Q 200 290 224 250" fill={INK} strokeWidth={4} />
        </Part>
      </g>
    </svg>
  );
};
