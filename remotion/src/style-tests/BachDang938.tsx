import React from "react";
import { AbsoluteFill } from "remotion";
import { Paper } from "../components/brand/Paper";
import { MockupBadge } from "../components/brand/MockupBadge";
import { DongHoCommander } from "../components/characters/DongHoCommander";
import { fonts, palette } from "../components/brand/theme";

const INK = palette.ink;
const D_W = 1150;
const D_H = 600;
const HIGH = 250; // high-tide surface
const LOW = 420; // low-tide surface
const TIP = 340; // stake tips: between the two
const STAKES = Array.from({ length: 9 }, (_, i) => 200 + i * 85);

const Boat: React.FC<{ x: number; y: number; angle?: number; ghost?: boolean }> = ({
  x,
  y,
  angle = 0,
  ghost,
}) => (
  <g
    transform={`translate(${x} ${y}) rotate(${angle})`}
    stroke={INK}
    strokeWidth={6}
    strokeLinejoin="round"
    strokeDasharray={ghost ? "14 10" : undefined}
    opacity={ghost ? 0.55 : 1}
  >
    <line x1={0} y1={0} x2={0} y2={-120} />
    <path d="M 0 -112 L 70 -40 L 0 -36 Z" fill={ghost ? "none" : palette.paperDark} />
    <path d="M -130 0 L 130 0 L 96 44 L -96 44 Z" fill={ghost ? "none" : "#4A3424"} />
  </g>
);

// Cross-section of the river: why the stakes work.
const TideDiagram: React.FC = () => (
  <svg width={D_W} height={D_H} viewBox={`0 0 ${D_W} ${D_H}`}>
    {/* water bands */}
    <rect x={0} y={HIGH} width={D_W} height={LOW - HIGH} fill={palette.slate} opacity={0.18} />
    <rect x={0} y={LOW} width={D_W} height={D_H - LOW} fill={palette.slate} opacity={0.5} />
    {/* surfaces */}
    <line x1={0} y1={HIGH} x2={D_W} y2={HIGH} stroke={palette.slate} strokeWidth={5} strokeDasharray="22 14" />
    <line x1={0} y1={LOW} x2={D_W} y2={LOW} stroke={palette.slate} strokeWidth={5} />

    {/* a fleet crossing at high tide passes over the stakes */}
    <Boat x={420} y={HIGH - 22} ghost />
    {/* at low tide the same hull sits on them */}
    <Boat x={600} y={LOW - 30} angle={9} />

    {/* stakes, drawn after the boat so the tips pierce the hull */}
    {STAKES.map((x) => (
      <path
        key={x}
        d={`M ${x - 9} 560 L ${x - 9} ${TIP + 34} L ${x} ${TIP} L ${x + 9} ${TIP + 34} L ${x + 9} 560 Z`}
        fill="#5A3E26"
        stroke={INK}
        strokeWidth={5}
        strokeLinejoin="round"
      />
    ))}

    {/* riverbed */}
    <path
      d={`M 0 520 Q ${D_W / 2} 575 ${D_W} 520 L ${D_W} ${D_H} L 0 ${D_H} Z`}
      fill="#8A6A45"
      stroke={INK}
      strokeWidth={6}
    />

    {/* labels */}
    <g fontFamily={fonts.body} fill={INK}>
      <text x={D_W - 10} y={HIGH - 18} textAnchor="end" fontWeight={600} fontSize={30} letterSpacing={3}>
        HIGH TIDE
      </text>
      <text x={D_W - 10} y={HIGH + 34} textAnchor="end" fontSize={26}>
        stakes hidden, the fleet sails in
      </text>
      <text x={D_W - 10} y={LOW - 18} textAnchor="end" fontWeight={600} fontSize={30} letterSpacing={3}>
        LOW TIDE
      </text>
      <text x={D_W - 10} y={LOW + 34} textAnchor="end" fontSize={26} fill="#F4EEE2">
        the hulls are caught
      </text>
    </g>
  </svg>
);

// Pre-modern style test: Đông Hồ cut-paper character + an explanatory diagram.
export const BachDang938: React.FC = () => {
  return (
    <AbsoluteFill>
      <Paper />
      <MockupBadge label="PRE-MODERN · ĐÔNG HỒ CUT-PAPER · MOCKUP" />

      <div style={{ position: "absolute", left: 110, top: 96 }}>
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 34, letterSpacing: 6, color: INK }}>
          BẠCH ĐẰNG RIVER · 938
        </div>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 104, color: INK, marginTop: 6 }}>
          The Trap in the River
        </div>
        <div style={{ fontFamily: fonts.body, fontSize: 28, color: "rgba(30,27,24,0.75)", marginTop: 4 }}>
          Bạch Đằng: say “bahk dahng”
        </div>
      </div>

      <div style={{ position: "absolute", left: 90, top: 350 }}>
        <TideDiagram />
      </div>

      <DongHoCommander
        height={760}
        flagArm={-6}
        swordArm={4}
        style={{ position: "absolute", left: 1340, top: 150 }}
      />
      <div
        style={{
          position: "absolute",
          left: 1290,
          top: 935,
          width: 520,
          textAlign: "center",
          fontFamily: fonts.body,
          color: INK,
        }}
      >
        <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 44 }}>Ngô Quyền</div>
        <div style={{ fontSize: 22, marginTop: 6, color: "rgba(30,27,24,0.7)" }}>
          “Ngoh Kwee-en” · an illustration, not a likeness
        </div>
      </div>
    </AbsoluteFill>
  );
};
