// Simple NATO-style unit symbols, print-style icons and self-drawing attack arrows for the war-room maps.
// Screen-space SVG (pixels). Channel colours only; red is passed in by the scene for the ONE narrated element.
import React from "react";
import { fonts, palette } from "../../brand/theme";
import { Cam, KX, LL, MovingArrow, arcRoute, cream, glow, gold, project, slate } from "./mapKit";

// ---------------------------------------------------------------- unit symbols

export type UnitKind = "infantry" | "artillery" | "heavy";
export type UnitSize = "battalion" | "regiment" | "division";

const SIZE_MARK: Record<UnitSize, string> = { battalion: "II", regiment: "III", division: "XX" };

/**
 * Side helmet, drawn in a unit square (−0.5…0.5), side profile facing right. Ink outline, side-colour fill, never red.
 * French Union: M1-pattern steel helmet (sources.md U1). Việt Minh: woven helmet covered with leaves ("mũ phủ lá", U2).
 * Generic silhouettes only: they say which side a symbol belongs to, they are not a uniform study.
 */
export const HelmetGlyph: React.FC<{ side: "fr" | "vm"; x: number; y: number; size: number; color: string; ink?: string }> = ({
  side,
  x,
  y,
  size,
  color,
  ink = palette.night,
}) => {
  const sw = 1.4 / size; // ~1.6 px ink line whatever the size
  const line = { stroke: ink, strokeWidth: sw, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  if (side === "fr") {
    return (
      <g transform={`translate(${x} ${y}) scale(${size})`}>
        {/* M1 shell: low rounded dome, rim slightly lower at the back */}
        <path d="M-0.44 0.2 C-0.46 -0.12 -0.26 -0.33 0.02 -0.33 C0.29 -0.33 0.46 -0.13 0.45 0.15 Z" fill={color} {...line} />
        {/* rim */}
        <path d="M-0.5 0.23 L0.5 0.16" fill="none" {...line} strokeWidth={sw * 1.6} />
        {/* chin strap hanging below */}
        <path d="M-0.06 0.21 Q0.02 0.4 0.14 0.19" fill="none" {...line} />
      </g>
    );
  }
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {/* domed woven helmet */}
      <path d="M-0.32 0.12 C-0.33 -0.16 -0.18 -0.3 0 -0.3 C0.18 -0.3 0.33 -0.16 0.32 0.12 Z" fill={color} {...line} />
      {/* leaves tucked into the cover, lying along the dome and fanning out over the edge */}
      {[
        [-0.3, -0.06, -70],
        [-0.2, -0.24, -38],
        [0.0, -0.31, 0],
        [0.2, -0.24, 38],
        [0.3, -0.06, 70],
      ].map(([lx, ly, rot], i) => (
        <g key={i} transform={`translate(${lx} ${ly}) rotate(${rot})`}>
          <path d="M0 0.08 Q-0.1 -0.06 0 -0.2 Q0.1 -0.06 0 0.08 Z" fill={color} {...line} strokeWidth={sw * 0.85} />
          <path d="M0 0.06 L0 -0.16" fill="none" {...line} strokeWidth={sw * 0.6} />
        </g>
      ))}
      {/* wide brim sloping down front and back */}
      <path d="M-0.56 0.27 Q0 -0.02 0.56 0.27 Q0 0.2 -0.56 0.27 Z" fill={color} {...line} />
    </g>
  );
};

/**
 * NATO-style frame (APP-6, simplified): rectangle, X = infantry, filled dot = artillery,
 * "heavy" (artillery-engineer division) = dot + bar. Size mark above, designation beside.
 * A square tab on the left of the frame carries the side's helmet (competitor study 2/12/2026, Historigraph style),
 * so the side reads without colour or flags. (x, y) is the centre of the NATO part, so arrows and offsets keep their anchors.
 * French Union: slate fill, glow outline. Việt Minh: night fill, gold outline. `accent` overrides the outline (red).
 */
export const UnitSymbol: React.FC<{
  x: number;
  y: number;
  side: "fr" | "vm";
  kind?: UnitKind;
  size?: UnitSize;
  label?: string;
  labelSide?: "right" | "left" | "below" | "above";
  w?: number;
  k?: number; // 0..1 appear
  dim?: number; // 0..1 fade to "spent"
  accent?: string;
  labelSize?: number;
  helmet?: boolean;
}> = ({ x, y, side, kind = "infantry", size = "battalion", label, labelSide = "right", w = 46, k = 1, dim = 0, accent, labelSize = 17, helmet = true }) => {
  if (k <= 0) return null;
  const h = w * 0.66;
  const stroke = accent ?? (side === "fr" ? glow : gold);
  const sideCol = side === "fr" ? glow : gold;
  const fill = side === "fr" ? slate : palette.night;
  const ink = side === "fr" ? cream : gold;
  const s = 0.6 + 0.4 * k;
  const x0 = -w / 2;
  const y0 = -h / 2;
  const tw = helmet ? h * 1.05 : 0; // helmet tab width
  const xl = x0 - tw; // left edge of the whole frame
  const tx =
    labelSide === "right" ? w / 2 + 9 : labelSide === "left" ? xl - 9 : -tw / 2;
  const ty = labelSide === "below" ? h / 2 + labelSize + 4 : labelSide === "above" ? -h / 2 - 22 : labelSize * 0.36;
  const anchor = labelSide === "right" ? "start" : labelSide === "left" ? "end" : "middle";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={k * (1 - 0.55 * dim)}>
      <rect x={xl - 2} y={y0 - 2} width={w + tw + 4} height={h + 4} fill="none" stroke={palette.night} strokeOpacity={0.6} strokeWidth={4} rx={2} />
      <rect x={xl} y={y0} width={w + tw} height={h} fill={fill} fillOpacity={0.92} stroke={stroke} strokeWidth={2.6} rx={1.5} />
      {helmet ? (
        <>
          {/* tab: a touch lighter so the helmet reads on both fills */}
          <rect x={xl + 1.3} y={y0 + 1.3} width={tw - 1.3} height={h - 2.6} fill={palette.night} fillOpacity={side === "fr" ? 0.35 : 0} />
          <line x1={x0} x2={x0} y1={y0} y2={-y0} stroke={stroke} strokeWidth={2} />
          <HelmetGlyph side={side} x={x0 - tw / 2} y={h * 0.06} size={tw * 0.92} color={sideCol} />
        </>
      ) : null}
      {kind === "infantry" ? (
        <path d={`M${x0} ${y0}L${-x0} ${-y0}M${-x0} ${y0}L${x0} ${-y0}`} stroke={stroke} strokeWidth={2} />
      ) : null}
      {kind === "artillery" || kind === "heavy" ? <circle cx={0} cy={kind === "heavy" ? -h * 0.08 : 0} r={h * 0.2} fill={stroke} /> : null}
      {kind === "heavy" ? <line x1={x0 + 6} x2={-x0 - 6} y1={h * 0.28} y2={h * 0.28} stroke={stroke} strokeWidth={2.4} /> : null}
      <text
        x={0}
        y={y0 - 6}
        textAnchor="middle"
        fontFamily={fonts.body}
        fontWeight={600}
        fontSize={13}
        letterSpacing={1}
        fill={stroke}
        style={{ paintOrder: "stroke", stroke: palette.night, strokeWidth: 3, strokeOpacity: 0.8 }}
      >
        {SIZE_MARK[size]}
      </text>
      {label ? (
        <text
          x={tx}
          y={ty}
          textAnchor={anchor}
          fontFamily={fonts.body}
          fontWeight={600}
          fontSize={labelSize}
          letterSpacing={labelSize * 0.1}
          fill={ink}
          style={{ paintOrder: "stroke", stroke: palette.night, strokeWidth: Math.max(3, labelSize * 0.24), strokeOpacity: 0.85, strokeLinejoin: "round" }}
        >
          {label}
        </text>
      ) : null}
    </g>
  );
};

// ---------------------------------------------------------------- arrows

/**
 * Attack arrow that draws itself from `from` to `to` as t goes 0 → 1 (curved, bulging by `lift`).
 * Stops `stopKm` short of the target so the head does not cover the strongpoint marker.
 */
export const AttackArrow: React.FC<{
  cam: Cam;
  from: LL;
  to: LL;
  t: number;
  color: string;
  lift?: number;
  width?: number;
  opacity?: number;
  stopKm?: number; // the head stops this far (km) from the target
}> = ({ cam, from, to, t, color, lift = 0.18, width = 9, opacity = 1, stopKm = 0.3 }) => {
  if (t <= 0 || opacity <= 0) return null;
  const full = arcRoute(from, to, lift, 64);
  const kmOf = (p: LL) => Math.hypot((p[0] - to[0]) * KX * 110.574, (p[1] - to[1]) * 110.574);
  let end = full.length;
  while (end > 2 && kmOf(full[end - 1]) < stopKm) end--;
  const route = full.slice(0, end);
  return <MovingArrow cam={cam} route={route} t={t} color={color} width={width} head={width * 3.2} opacity={opacity} />;
};

/** Point and direction at fraction t along a lon/lat route (screen space). */
export const alongRoute = (cam: Cam, route: LL[], t: number) => {
  const pts = route.map(([lo, la]) => project(cam, lo, la));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const target = cum[cum.length - 1] * Math.max(0, Math.min(1, t));
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] >= target) {
      const k = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k,
        angle: (Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x) * 180) / Math.PI,
      };
    }
  }
  const n = pts.length - 1;
  return { x: pts[n].x, y: pts[n].y, angle: 0 };
};

/** Screen polyline for a lon/lat route, drawn up to fraction t (for rivers and roads). */
export const routeD = (cam: Cam, route: LL[], t = 1) => {
  const pts = route.map(([lo, la]) => project(cam, lo, la));
  if (t >= 1) return pts.map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("");
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const target = cum[cum.length - 1] * Math.max(0, t);
  let d = `M${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    if (cum[i] <= target) d += `L${pts[i].x.toFixed(1)} ${pts[i].y.toFixed(1)}`;
    else {
      const k = (target - cum[i - 1]) / Math.max(1e-6, cum[i] - cum[i - 1]);
      d += `L${(pts[i - 1].x + (pts[i].x - pts[i - 1].x) * k).toFixed(1)} ${(pts[i - 1].y + (pts[i].y - pts[i - 1].y) * k).toFixed(1)}`;
      break;
    }
  }
  return d;
};

// ---------------------------------------------------------------- print-style icons (flat, thick ink line)

const iconStroke = { fill: "none", strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

/** Transport plane seen from above (generic twin-engine silhouette). Points right at angle 0. */
export const PlaneIcon: React.FC<{ x: number; y: number; angle?: number; size?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  angle = 0,
  size = 46,
  color = glow,
  opacity = 1,
}) => {
  if (opacity <= 0) return null;
  const s = size / 40;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`} opacity={opacity}>
      <path
        d="M20 0 L14 -2.4 L4 -2.6 L2 -19 L-2 -19 L-3 -2.6 L-14 -2.2 L-16 -8 L-19 -8 L-18 0 L-19 8 L-16 8 L-14 2.2 L-3 2.6 L-2 19 L2 19 L4 2.6 L14 2.4 Z"
        fill={color}
        stroke={palette.night}
        strokeWidth={1.6}
        strokeLinejoin="round"
      />
      <circle cx={3} cy={-10} r={2} fill={palette.night} opacity={0.6} />
      <circle cx={3} cy={10} r={2} fill={palette.night} opacity={0.6} />
    </g>
  );
};

/** Supply parachute with a crate. */
export const ParachuteIcon: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number; sway?: number }> = ({
  x,
  y,
  size = 34,
  color = glow,
  opacity = 1,
  sway = 0,
}) => {
  if (opacity <= 0) return null;
  const s = size / 34;
  return (
    <g transform={`translate(${x} ${y}) rotate(${sway}) scale(${s})`} opacity={opacity}>
      <path d="M-17 -6 Q-17 -24 0 -24 Q17 -24 17 -6 Q11.5 -9 5.7 -6 Q0 -9 -5.7 -6 Q-11.5 -9 -17 -6 Z" fill={color} stroke={palette.night} strokeWidth={1.6} />
      <path d="M-17 -6 L-4 10 M17 -6 L4 10 M-5.7 -6 L-2 10 M5.7 -6 L2 10" stroke={color} strokeWidth={1.3} {...iconStroke} />
      <rect x={-6} y={10} width={12} height={10} fill={color} stroke={palette.night} strokeWidth={1.4} />
    </g>
  );
};

/** Bicycle loaded with sacks (logistics), side view, generic. */
export const SupplyBikeIcon: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  size = 44,
  color = gold,
  opacity = 1,
}) => {
  if (opacity <= 0) return null;
  const s = size / 44;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <g stroke={palette.night} strokeWidth={6} strokeOpacity={0.55} {...iconStroke}>
        <circle cx={-13} cy={8} r={8} />
        <circle cx={13} cy={8} r={8} />
      </g>
      <g stroke={color} strokeWidth={2.6} {...iconStroke}>
        <circle cx={-13} cy={8} r={8} />
        <circle cx={13} cy={8} r={8} />
        <path d="M-13 8 L-3 -4 L10 -4 L13 8 M-3 -4 L0 8 L10 -4 M10 -4 L12 -12 L18 -13" />
      </g>
      <rect x={-12} y={-20} width={13} height={15} rx={4} fill={color} stroke={palette.night} strokeWidth={1.5} />
      <rect x={-2} y={-22} width={12} height={17} rx={4} fill={color} stroke={palette.night} strokeWidth={1.5} />
    </g>
  );
};

/** Dashed artillery range ring (screen radius in px), with small tick marks like a plotting-room template. */
export const RangeRing: React.FC<{ x: number; y: number; r: number; t?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  r,
  t = 1,
  color = gold,
  opacity = 1,
}) => {
  if (opacity <= 0 || t <= 0 || r <= 0) return null;
  const c = 2 * Math.PI * r;
  const ticks: React.ReactNode[] = [];
  for (let i = 0; i < 24; i++) {
    if (i / 24 > t) break;
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2;
    ticks.push(
      <line key={i} x1={x + Math.cos(a) * (r - 7)} y1={y + Math.sin(a) * (r - 7)} x2={x + Math.cos(a) * (r + 7)} y2={y + Math.sin(a) * (r + 7)} />,
    );
  }
  return (
    <g opacity={opacity}>
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeDasharray={`${c * t} ${c}`}
        transform={`rotate(-90 ${x} ${y})`}
        opacity={0.75}
      />
      <g stroke={color} strokeWidth={2} opacity={0.7}>
        {ticks}
      </g>
    </g>
  );
};

/** Burst star (explosion / mine), flat print style. */
export const BurstIcon: React.FC<{ x: number; y: number; size?: number; color?: string; opacity?: number }> = ({
  x,
  y,
  size = 40,
  color = palette.red,
  opacity = 1,
}) => {
  if (opacity <= 0) return null;
  const n = 9;
  let d = "";
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    const r = (i % 2 ? 0.45 : 1) * size * (i % 4 === 0 ? 1 : 0.82);
    d += `${i ? "L" : "M"}${(x + Math.cos(a) * r).toFixed(1)} ${(y + Math.sin(a) * r).toFixed(1)}`;
  }
  return <path d={d + "Z"} fill={color} stroke={palette.night} strokeWidth={2} strokeLinejoin="round" opacity={opacity} />;
};

/** Zig-zag trench line between two screen points (siege trenches). */
export const trenchD = (a: { x: number; y: number }, b: { x: number; y: number }, step = 14, amp = 6, t = 1) => {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) * Math.max(0, Math.min(1, t));
  const ux = dx / (Math.hypot(dx, dy) || 1);
  const uy = dy / (Math.hypot(dx, dy) || 1);
  let d = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}`;
  let i = 1;
  for (let s = step; s <= L; s += step, i++) {
    const o = i % 2 ? amp : -amp;
    d += `L${(a.x + ux * s - uy * o).toFixed(1)} ${(a.y + uy * s + ux * o).toFixed(1)}`;
  }
  return d;
};
