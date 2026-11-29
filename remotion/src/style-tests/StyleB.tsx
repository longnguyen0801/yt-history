import React from "react";
import { AbsoluteFill } from "remotion";
import { MockupBadge } from "../components/brand/MockupBadge";
import { fonts, palette } from "../components/brand/theme";

const W = 1920;
const H = 1080;
// Equirectangular crop: lon -100..125, lat 5..65
const LON0 = -100;
const LON1 = 125;
const LAT0 = 5;
const LAT1 = 65;
const project = (lon: number, lat: number) => ({
  x: ((lon - LON0) / (LON1 - LON0)) * W,
  y: ((LAT1 - lat) / (LAT1 - LAT0)) * H,
});

const PARIS = project(2.35, 48.86);
const HANOI = project(105.85, 21.03);
const WASHINGTON = project(-77.04, 38.9);

const arc = (a: { x: number; y: number }, b: { x: number; y: number }, lift: number) => {
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2 - lift;
  return `M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}`;
};

const City: React.FC<{ p: { x: number; y: number }; label: string; main?: boolean; dx?: number; dy?: number }> = ({
  p,
  label,
  main,
  dx = 22,
  dy = -18,
}) => (
  <g>
    <circle cx={p.x} cy={p.y} r={main ? 26 : 16} fill={palette.glow} opacity={0.18} />
    <circle cx={p.x} cy={p.y} r={main ? 9 : 7} fill={main ? "#FFFFFF" : palette.glow} />
    <text
      x={p.x + dx}
      y={p.y + dy}
      fill="#DCEBF5"
      fontFamily={fonts.body}
      fontWeight={600}
      fontSize={main ? 34 : 28}
      letterSpacing={4}
    >
      {label}
    </text>
  </g>
);

// Style B: "War room" — dark map, glowing routes, thin grid.
export const StyleB: React.FC = () => {
  const meridians = [];
  for (let lon = -90; lon <= 120; lon += 15) meridians.push(lon);
  const parallels = [];
  for (let lat = 10; lat <= 60; lat += 10) parallels.push(lat);

  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(ellipse at 45% 35%, #16283C 0%, ${palette.night} 70%)`,
      }}
    >
      <svg width={W} height={H} style={{ position: "absolute" }}>
        <defs>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {meridians.map((lon) => {
          const { x } = project(lon, 0);
          return <line key={lon} x1={x} y1={0} x2={x} y2={H} stroke="#3C5A78" strokeWidth={1} opacity={0.35} />;
        })}
        {parallels.map((lat) => {
          const { y } = project(0, lat);
          return <line key={lat} x1={0} y1={y} x2={W} y2={y} stroke="#3C5A78" strokeWidth={1} opacity={0.35} />;
        })}
        <g filter="url(#glow)">
          <path d={arc(HANOI, PARIS, 260)} stroke={palette.glow} strokeWidth={4} fill="none" strokeDasharray="14 10" />
          <path d={arc(WASHINGTON, PARIS, 200)} stroke={palette.glow} strokeWidth={4} fill="none" strokeDasharray="14 10" />
        </g>
        <City p={PARIS} label="PARIS" main dx={-50} dy={-44} />
        <City p={HANOI} label="HANOI" dx={-60} dy={56} />
        <City p={WASHINGTON} label="WASHINGTON" dx={-20} dy={56} />
      </svg>

      <div style={{ position: "absolute", left: 120, bottom: 120 }}>
        <div
          style={{
            fontFamily: fonts.typewriter,
            fontSize: 34,
            letterSpacing: 6,
            color: palette.glow,
          }}
        >
          PARIS · 1972
        </div>
        <div
          style={{
            fontFamily: fonts.title,
            fontWeight: 900,
            fontSize: 104,
            color: "#F2F6FA",
            marginTop: 10,
          }}
        >
          The Secret Channel
        </div>
      </div>

      <MockupBadge label="STYLE B · WAR ROOM · MOCKUP" dark />
    </AbsoluteFill>
  );
};
