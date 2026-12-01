import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { hasNonAscii } from "../text/TypewriterLine";
import { NE_LAND } from "../../data/naturalEarthLand";

// Schematic "war room" map (style B): graticule, pins and routes on a dark field, equirectangular projection.
// Pass `land` to draw real country outlines (Natural Earth 1:50m, public domain; MODERN borders, labelled as such).
// Without `land` the map stays schematic (episode 01 look) and says so.

const W = 1920;
const H = 1080;

export type Bounds = { lon0: number; lon1: number; lat0: number; lat1: number };
export const BOUNDS = {
  world: { lon0: -100, lon1: 125, lat0: 5, lat1: 65 },
  vietnam: { lon0: 99, lon1: 113, lat0: 7.5, lat1: 24.5 },
  north: { lon0: 101, lon1: 109.5, lat0: 18, lat1: 23.6 },
  indochina: { lon0: 100, lon1: 110.5, lat0: 8, lat1: 17 },
  saigon: { lon0: 105.2, lon1: 107.8, lat0: 9.9, lat1: 11.6 },
  seAsia: { lon0: 94, lon1: 128, lat0: -9, lat1: 25 },
  eurasia: { lon0: -10, lon1: 125, lat0: -10, lat1: 62 },
  france: { lon0: -2, lon1: 7, lat0: 46, lat1: 50.5 },
} satisfies Record<string, Bounds>;

export const PLACES = {
  hanoi: { lon: 105.85, lat: 21.03, label: "HANOI" },
  saigon: { lon: 106.7, lat: 10.78, label: "SAIGON" },
  paris: { lon: 2.35, lat: 48.86, label: "PARIS" },
  washington: { lon: -77.04, lat: 38.9, label: "WASHINGTON" },
  namdinh: { lon: 106.17, lat: 20.42, label: "Nam Định" },
  sonla: { lon: 103.91, lat: 21.33, label: "Sơn La" },
  condao: { lon: 106.6, lat: 8.69, label: "Côn Đảo" },
  sadec: { lon: 105.76, lat: 10.29, label: "Sa Đéc" },
  phnompenh: { lon: 104.92, lat: 11.56, label: "PHNOM PENH" },
  jakarta: { lon: 106.85, lat: -6.2, label: "JAKARTA" },
  moscow: { lon: 37.62, lat: 55.75, label: "MOSCOW" },
  midway: { lon: -177.37, lat: 28.21, label: "MIDWAY" },
  choisy: { lon: 2.41, lat: 48.76, label: "CHOISY-LE-ROI" },
  chihoa: { lon: 106.67, lat: 10.78, label: "Chí Hòa" },
};

type P = { lon: number; lat: number; label: string };

export const WarRoomMap: React.FC<{
  bounds: Bounds;
  pins: (P & { red?: boolean; note?: string; dy?: number; dx?: number; at?: number })[];
  routes?: { from: P; to: P; dashed?: boolean; delay?: number }[];
  title?: string;
  kicker?: string;
  ghost?: string; // big faint region word, e.g. "VIETNAM"
  land?: boolean; // draw Natural Earth outlines (modern borders)
  highlight?: string[]; // country names (Natural Earth NAME_EN) to tint slightly, e.g. ["Vietnam"]
}> = ({ bounds, pins, routes = [], title, kicker, ghost, land, highlight = [] }) => {
  const frame = useCurrentFrame();
  const proj = (lon: number, lat: number) => {
    // keep aspect ratio: fit bounds into the frame, centred
    const bw = bounds.lon1 - bounds.lon0;
    const bh = bounds.lat1 - bounds.lat0;
    const s = Math.min(W / bw, H / bh);
    const ox = (W - bw * s) / 2;
    const oy = (H - bh * s) / 2;
    return { x: ox + (lon - bounds.lon0) * s, y: oy + (bounds.lat1 - lat) * s };
  };
  const step = bounds.lon1 - bounds.lon0 > 60 ? 15 : 2;
  const lines = [];
  for (let lon = Math.ceil(bounds.lon0 / step) * step; lon <= bounds.lon1; lon += step) {
    const a = proj(lon, bounds.lat0);
    const b = proj(lon, bounds.lat1);
    lines.push(<line key={`m${lon}`} x1={a.x} y1={-50} x2={b.x} y2={H + 50} stroke="#3C5A78" strokeWidth={1} opacity={0.3} />);
  }
  for (let lat = Math.ceil(bounds.lat0 / step) * step; lat <= bounds.lat1; lat += step) {
    const a = proj(bounds.lon0, lat);
    lines.push(<line key={`p${lat}`} x1={-50} y1={a.y} x2={W + 50} y2={a.y} stroke="#3C5A78" strokeWidth={1} opacity={0.3} />);
  }
  const pinIn = (i: number, at?: number) => {
    const s = at ?? 6 + i * 6;
    return interpolate(frame, [s, s + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  };

  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 40%, #16283C 0%, ${palette.night} 72%)` }}>
      {ghost ? (
        <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
          <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 300, color: "#FFFFFF", opacity: 0.035, letterSpacing: 20 }}>{ghost}</div>
        </AbsoluteFill>
      ) : null}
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
        {lines}
        {land
          ? NE_LAND.map((poly, i) => {
              let d = "";
              let inView = false;
              for (let k = 0; k < poly.c.length; k += 2) {
                const lon = poly.c[k];
                const lat = poly.c[k + 1];
                if (lon > bounds.lon0 - 20 && lon < bounds.lon1 + 20 && lat > bounds.lat0 - 20 && lat < bounds.lat1 + 20) inView = true;
                const q = proj(lon, lat);
                d += `${k === 0 ? "M" : "L"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`;
              }
              if (!inView) return null;
              const hi = highlight.includes(poly.n);
              return <path key={i} d={d + "Z"} fill={hi ? "#2A4A66" : "#1C3148"} stroke="#5E86A8" strokeWidth={hi ? 2 : 1.2} opacity={hi ? 1 : 0.85} />;
            })
          : null}
        {routes.map((r, i) => {
          const a = proj(r.from.lon, r.from.lat);
          const b = proj(r.to.lon, r.to.lat);
          const lift = Math.min(320, Math.hypot(b.x - a.x, b.y - a.y) * 0.3);
          const d = `M ${a.x} ${a.y} Q ${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - lift} ${b.x} ${b.y}`;
          const len = Math.hypot(b.x - a.x, b.y - a.y) * 1.3;
          const t = interpolate(frame, [10 + (r.delay ?? 0), 40 + (r.delay ?? 0)], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          return (
            <path
              key={i}
              d={d}
              fill="none"
              stroke={palette.glow}
              strokeWidth={4}
              filter="url(#glow)"
              strokeDasharray={r.dashed ? "14 10" : `${len}`}
              strokeDashoffset={r.dashed ? 0 : len * (1 - t)}
              opacity={r.dashed ? t : 1}
            />
          );
        })}
        {pins.map((p, i) => {
          const q = proj(p.lon, p.lat);
          const k = pinIn(i, p.at);
          const fill = p.red ? palette.red : "#FFFFFF";
          return (
            <g key={p.label} opacity={k}>
              <circle cx={q.x} cy={q.y} r={24 * k} fill={p.red ? palette.red : palette.glow} opacity={0.2} />
              <circle cx={q.x} cy={q.y} r={9} fill={fill} />
              <text
                x={q.x + (p.dx ?? 22)}
                y={q.y + (p.dy ?? -18)}
                fill="#DCEBF5"
                fontFamily={fonts.body}
                fontWeight={600}
                fontSize={32}
                letterSpacing={hasNonAscii(p.label) ? 1 : 4}
              >
                {p.label}
              </text>
              {p.note ? (
                <text
                  x={q.x + (p.dx ?? 22)}
                  y={q.y + (p.dy ?? -18) + 40}
                  fill={palette.glow}
                  fontFamily={hasNonAscii(p.note) ? fonts.body : fonts.typewriter}
                  fontSize={28}
                  letterSpacing={3}
                >
                  {p.note}
                </text>
              ) : null}
            </g>
          );
        })}
      </svg>
      {title || kicker ? (
        <div style={{ position: "absolute", left: 110, bottom: 100 }}>
          {kicker ? (
            <div style={{ fontFamily: hasNonAscii(kicker) ? fonts.body : fonts.typewriter, fontSize: 32, letterSpacing: 6, color: palette.glow }}>{kicker}</div>
          ) : null}
          {title ? <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 80, color: "#F2F6FA", marginTop: 8 }}>{title}</div> : null}
        </div>
      ) : null}
      <div style={{ position: "absolute", right: 40, bottom: 30, fontFamily: fonts.body, fontSize: 18, color: "rgba(220,235,245,0.45)" }}>
        {land ? "Modern borders · Natural Earth (public domain)" : "Schematic map · positions approximate"}
      </div>
    </AbsoluteFill>
  );
};
