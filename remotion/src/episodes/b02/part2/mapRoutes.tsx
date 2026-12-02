// Part 2 line 4: night-1 routes, war-room map (style B), synchronised to the narration (sources-routes.md RT3–RT6):
// waves in from the NORTHWEST (some cells over Tam Đảo, RT4), first target Hòa Lạc airfield (~15 mi W, RT5), then Phúc Yên,
// Kinh Nỗ, Yên Viên, Kép; after release each cell exits to the WEST / NORTHWEST (RT6). The DIRECTION of the post-target turn
// (left/right) is NOT sourced: the exits are drawn as separate arrows starting beside the targets, with no turn drawn.
// Positions approximate (labelled). Rivers: OpenStreetMap contributors (ODbL), via components/battle3d/air/hanoi.tsx.
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { DUONG, RED, WEST_LAKE, geo } from "../../../components/battle3d/air/hanoi";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const [CX, CZ] = geo(21.19, 105.86);
const SC = 1920 / 150000;
const P = ([x, z]: [number, number]) => [960 + (x - CX) * SC, 540 + (z - CZ) * SC] as const;
const LL = (lat: number, lon: number) => P(geo(lat, lon));
const path = (pts: (readonly [number, number])[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
const local = (pts: [number, number][]) => pts.map((p) => P(p));

const T = {
  hoaLac: LL(21.007, 105.523),
  phucYen: LL(21.221, 105.807),
  kinhNo: LL(21.135, 105.848),
  yenVien: LL(21.084, 105.92),
  kep: LL(21.395, 106.262),
};
const NAMES: [keyof typeof T, string][] = [["hoaLac", "Hòa Lạc"], ["phucYen", "Phúc Yên"], ["kinhNo", "Kinh Nỗ"], ["yenVien", "Yên Viên"], ["kep", "Kép"]];
const TAMDAO = LL(21.47, 105.64);
const HANOI = LL(21.028, 105.852);
// ingress tracks from the north-west (illustrative lines, not individual cells)
const IN: (readonly [number, number])[][] = [
  [LL(21.62, 105.0), LL(21.2, 105.35), T.hoaLac],
  [LL(21.78, 105.25), TAMDAO, LL(21.3, 105.75), T.phucYen],
  [LL(21.82, 105.35), LL(21.52, 105.7), T.kinhNo],
  [LL(21.85, 105.45), LL(21.55, 105.8), T.yenVien],
  [LL(21.9, 105.7), LL(21.6, 106.05), T.kep],
];
// exits to the west and north-west, starting a little beyond each target (no turn drawn: its direction is not sourced)
const OUT: (readonly [number, number])[][] = [
  [LL(20.98, 105.47), LL(20.95, 105.05)],
  [LL(21.2, 105.74), LL(21.32, 105.2)],
  [LL(21.11, 105.79), LL(21.15, 105.2)],
  [LL(21.06, 105.86), LL(21.0, 105.2)],
  [LL(21.38, 106.18), LL(21.6, 105.6)],
];
const len = (pts: (readonly [number, number])[]) => pts.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);

const Arrow: React.FC<{ pts: (readonly [number, number])[]; k: number; color: string; dash?: string; width?: number }> = ({ pts, k, color, dash, width = 4 }) => {
  if (k <= 0) return null;
  const L = len(pts);
  const a = pts[pts.length - 2], b = pts[pts.length - 1];
  const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return (
    <g>
      <path d={path(pts)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash ?? `${L} ${L}`} strokeDashoffset={dash ? 0 : L * (1 - k)} opacity={dash ? Math.min(1, k * 1.5) : 0.95} style={dash ? { clipPath: undefined } : undefined} />
      {k > 0.97 ? <polygon points="0,0 -22,-10 -22,10" transform={`translate(${b[0]} ${b[1]}) rotate(${(ang * 180) / Math.PI})`} fill={color} /> : null}
    </g>
  );
};

export type MapCues = { in: number; tam: number; hoa: number; out: number }; // seconds from the shot start (spoken words)
export const ShotMapRoutes: React.FC<{ dur: number; targetsOnly?: boolean; cues?: MapCues }> = ({ dur, targetsOnly, cues }) => {
  const f = useCurrentFrame();
  const s = f / 30;
  // with cues: map the spoken words onto the animation phases (in-arrows from "northwest", targets from "Hòa Lạc", exits from "west and northwest")
  const u = targetsOnly
    ? 0.45 + (0.25 * f) / dur
    : cues
      ? s < cues.in ? 0.1 * (s / cues.in) : s < cues.hoa ? 0.1 + 0.35 * ((s - cues.in) / (cues.hoa - cues.in)) : s < cues.out ? 0.45 + 0.25 * ((s - cues.hoa) / (cues.out - cues.hoa)) : Math.min(1, 0.7 + 0.3 * ((s - cues.out) / 2.5))
      : f / dur;
  const tamK = cues ? interpolate(s, [cues.tam - 0.2, cues.tam + 0.3, cues.tam + 2.5], [0, 1, 0.35], CL) : 0; // follows the line: cells of three (0–0.1), in from the NW (0.1–0.45), targets (0.45–0.7), exits (0.7–1)
  const fade = interpolate(f, [0, 10], [0, 1], CL);
  const zoom = interpolate(f, [0, dur], [1, 1.04], CL);
  const inK = (i: number) => interpolate(u, [0.1 + i * 0.05, 0.3 + i * 0.05], [0, 1], CL);
  const tgK = (i: number) => interpolate(u, [0.45 + i * 0.045, 0.5 + i * 0.045], [0, 1], CL);
  const outK = (i: number) => interpolate(u, [0.7 + i * 0.03, 0.88 + i * 0.03], [0, 1], CL);
  const glow = palette.glow;
  return (
    <AbsoluteFill style={{ background: palette.night, opacity: fade }}>
      <svg width={1920} height={1080} style={{ transform: `scale(${zoom})` }}>
        <defs>
          <pattern id="grid2" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M80 0 L0 0 0 80" fill="none" stroke={glow} strokeOpacity={0.07} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width={1920} height={1080} fill="url(#grid2)" />
        <path d={path(local(RED))} fill="none" stroke={palette.slate} strokeWidth={7} strokeLinecap="round" opacity={0.9} />
        <path d={path(local(DUONG))} fill="none" stroke={palette.slate} strokeWidth={4} strokeLinecap="round" opacity={0.8} />
        <path d={path(local(WEST_LAKE)) + " Z"} fill={palette.slate} opacity={0.85} />
        {/* Tam Đảo range: a soft ridge mark */}
        <path d={`M${TAMDAO[0] - 150} ${TAMDAO[1] + 70} L${TAMDAO[0] - 40} ${TAMDAO[1] - 10} L${TAMDAO[0] + 40} ${TAMDAO[1] + 20} L${TAMDAO[0] + 150} ${TAMDAO[1] - 60}`} fill="none" stroke={palette.paper} strokeOpacity={0.35} strokeWidth={10} strokeLinecap="round" />
        <text x={TAMDAO[0] - 40} y={TAMDAO[1] - 34} fill={tamK > 0.5 ? palette.gold : palette.paper} opacity={0.75 + 0.25 * tamK} fontFamily={fonts.body} fontStyle="italic" fontSize={24}>Tam Đảo range</text>
        <circle cx={HANOI[0]} cy={HANOI[1]} r={26} fill={palette.paper} opacity={0.12} />
        <text x={HANOI[0] + 34} y={HANOI[1] + 12} fill={palette.paper} fontFamily={fonts.title} fontWeight={700} fontSize={40} letterSpacing={4}>HÀ NỘI</text>
        {IN.map((p, i) => (
          <Arrow key={"i" + i} pts={p} k={targetsOnly ? 1 : inK(i)} color={palette.paper} />
        ))}
        {OUT.map((p, i) => (
          targetsOnly ? null : <Arrow key={"o" + i} pts={p} k={outK(i)} color={glow} width={3} />
        ))}
        {NAMES.map(([key, name], i) => {
          const [x, y] = T[key];
          const k = tgK(i);
          return k <= 0 ? null : (
            <g key={key} opacity={k}>
              <circle cx={x} cy={y} r={11 + 10 * (1 - k)} fill="none" stroke={palette.gold} strokeWidth={3} />
              <circle cx={x} cy={y} r={5} fill={palette.gold} />
              <text x={x + 18} y={y + (key === "yenVien" ? 30 : -14)} fill={palette.gold} fontFamily={fonts.body} fontWeight={600} fontSize={26}>{name}</text>
            </g>
          );
        })}
      </svg>
      <div style={{ position: "absolute", left: 40, top: 36, padding: "14px 20px", background: "rgba(14,26,40,0.9)", border: "1px solid rgba(201,164,92,0.35)", fontFamily: fonts.body, color: palette.paper, fontSize: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <svg width={40} height={14}><line x1={0} y1={7} x2={40} y2={7} stroke={palette.paper} strokeWidth={4} /></svg>B-52 waves in, night 1
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 8 }}>
          <svg width={40} height={14}><line x1={0} y1={7} x2={40} y2={7} stroke={glow} strokeWidth={3} /></svg>Out after release
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 8 }}>
          <svg width={40} height={24}><circle cx={20} cy={12} r={9} fill="none" stroke={palette.gold} strokeWidth={3} /></svg>Target
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 5, color: palette.paper }}>
        <span style={{ background: "rgba(14,26,40,0.85)", padding: "6px 18px" }}>18 DEC 1972</span>
      </div>
      <div style={{ position: "absolute", right: 48, bottom: 40, fontFamily: fonts.body, fontSize: 20, color: "rgba(242,232,213,0.85)" }}>Routes approximate · simplified · rivers © OpenStreetMap contributors</div>
    </AbsoluteFill>
  );
};
