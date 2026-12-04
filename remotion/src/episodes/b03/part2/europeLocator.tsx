// b03 Part 2 · Europe locator (war-room look, Natural Earth 1:50m, public domain). 1954 caution: only France and Switzerland are
// outlined (borders unchanged since; the Saar is not drawn separately and not labelled); every other country is plain land with
// no internal borders (Germany was divided in 1954, so modern outlines would be wrong). One red dot = the city being told.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { useStaticJson } from "../../../components/battle3d/map/mapKit";

type Data = { countries: { name: string; polys: number[][][][] }[] };
const CITIES = { paris: { at: [2.35, 48.857], name: "Paris" }, geneva: { at: [6.143, 46.204], name: "Geneva" }, bern: { at: [7.447, 46.948], name: "Bern" } };
const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

export const EuropeLocator: React.FC<{
  dur: number;
  cam: { lon: number; lat: number; span: number };
  red: keyof typeof CITIES;
  grey: (keyof typeof CITIES)[];
  date: string; // ASCII typewriter
  redAt?: number;
}> = ({ dur, cam, red, grey, date, redAt = 0.5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = frame / fps;
  const [data] = (useStaticJson<Data>(["battle3d/map/europe_50m.json"]) ?? [null]) as [Data | null];
  const push = 1 + 0.06 * interpolate(frame, [0, dur], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const span = cam.span / push;
  const kLat = 1 / Math.cos((cam.lat * Math.PI) / 180);
  const pxLon = 1920 / span, pxLat = pxLon * kLat;
  const P = (p: number[]) => [960 + (p[0] - cam.lon) * pxLon, 540 - (p[1] - cam.lat) * pxLat];
  const path = (rings: number[][][]) => rings.map((r) => "M" + r.map((p) => P(p).map((v) => v.toFixed(1)).join(",")).join("L") + "Z").join("");
  const appear = 1; // no fade from black on a hard cut (black-blink rule)
  const rk = interpolate(s, [redAt, redAt + 0.5], [0, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#16263A", opacity: appear }}>
      <svg width={1920} height={1080}>
        <defs>
          <radialGradient id="vig" cx="50%" cy="50%" r="70%">
            <stop offset="60%" stopColor="#000" stopOpacity={0} />
            <stop offset="100%" stopColor="#000" stopOpacity={0.55} />
          </radialGradient>
          <filter id="grain"><feTurbulence baseFrequency="0.9" numOctaves={2} seed={frame % 7} /><feColorMatrix values="0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0 0.5 0 0 0 0.06 0" /></filter>
        </defs>
        {/* graticule */}
        {Array.from({ length: 30 }, (_, i) => -10 + i * 2).map((lo) => {
          const [x] = P([lo, cam.lat]);
          return <line key={"lo" + lo} x1={x} y1={0} x2={x} y2={1080} stroke="#7FC4E8" strokeOpacity={0.07} />;
        })}
        {Array.from({ length: 10 }, (_, i) => 38 + i * 2).map((la) => {
          const [, y] = P([cam.lon, la]);
          return <line key={"la" + la} x1={0} y1={y} x2={1920} y2={y} stroke="#7FC4E8" strokeOpacity={0.07} />;
        })}
        {data?.countries.map((c) => (
          <path key={c.name} d={c.polys.map(path).join("")} fill="#8C8A7E" stroke="#8C8A7E" strokeWidth={1.2} />
        ))}
        {data?.countries.filter((c) => c.name === "France" || c.name === "Switzerland").map((c) => (
          <path key={"b" + c.name} d={c.polys.map(path).join("")} fill="#A29E8E" stroke="#F2E8D5" strokeOpacity={0.85} strokeWidth={2.5} strokeDasharray="10 6" />
        ))}
        {data ? (
          <>
            <text {...(() => { const [x, y] = P([2.6, 46.9]); return { x, y }; })()} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={40} letterSpacing={10} fill="#F2E8D5" opacity={0.6}>FRANCE</text>
            <text {...(() => { const [x, y] = P([8.3, 46.62]); return { x, y }; })()} textAnchor="middle" fontFamily={fonts.body} fontWeight={600} fontSize={span < 8 ? 34 : 24} letterSpacing={6} fill="#F2E8D5" opacity={0.6}>SWITZERLAND</text>
          </>
        ) : null}
        {grey.map((g) => {
          const [x, y] = P(CITIES[g].at);
          return (
            <g key={g}>
              <circle cx={x} cy={y} r={8} fill="#D9D3C4" stroke="#1E1B18" strokeWidth={2} />
              <text x={x + 16} y={y + 9} fontFamily={fonts.body} fontSize={26} fill="#D9D3C4" style={{ paintOrder: "stroke" }} stroke="#16263A" strokeWidth={5}>{CITIES[g].name}</text>
            </g>
          );
        })}
        {(() => {
          const [x, y] = P(CITIES[red].at);
          return (
            <g opacity={rk}>
              <circle cx={x} cy={y} r={13} fill={palette.red} stroke="#F2E8D5" strokeWidth={3} />
              <circle cx={x} cy={y} r={13 + 26 * ((s * 0.8) % 1)} fill="none" stroke={palette.red} strokeOpacity={1 - ((s * 0.8) % 1)} strokeWidth={2} />
              <text x={x + 24} y={y + 13} fontFamily={fonts.title} fontWeight={700} fontSize={46} fill="#F2E8D5" style={{ paintOrder: "stroke" }} stroke="#16263A" strokeWidth={7}>{CITIES[red].name}</text>
            </g>
          );
        })()}
        <rect width={1920} height={1080} fill="url(#vig)" />
        <rect width={1920} height={1080} filter="url(#grain)" />
      </svg>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, textAlign: "center", opacity: interpolate(s, [0.4, 0.8], [0, 1], CL) }}>
        <span style={{ fontFamily: fonts.typewriter, fontSize: 52, letterSpacing: 6, color: palette.paper, background: "rgba(14,26,40,0.85)", padding: "10px 26px" }}>{date}</span>
      </div>
      <div style={{ position: "absolute", left: 40, top: 36, background: "rgba(14,26,40,0.85)", padding: "12px 18px", fontFamily: fonts.body, fontSize: 24, color: palette.paper }}>
        <span style={{ display: "inline-block", width: 14, height: 14, borderRadius: 7, background: "#D9D3C4", marginRight: 10 }} />city
      </div>
      <div style={{ position: "absolute", right: 40, bottom: 40, background: "rgba(14,26,40,0.85)", padding: "8px 14px", fontFamily: fonts.body, fontSize: 20, color: "#C9C1B0" }}>
        Schematic map · France and Switzerland outlined · Natural Earth
      </div>
    </AbsoluteFill>
  );
};
