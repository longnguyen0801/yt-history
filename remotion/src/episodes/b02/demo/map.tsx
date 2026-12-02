// War-room map (style B) for the air demo: where the 3D shots are. Hà Nội, the Red River and the Đuống, Hồ Tây; SAM sites as
// GENERIC rings (no unit names, positions illustrative); one cell's track in from the north-west and its post-target turn
// west. River outlines: OpenStreetMap contributors (ODbL), copied from components/battle3d/air/hanoi.tsx (same data).
import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { PlaneIcon, RangeRing } from "../../../components/battle3d/map/symbols";

// OSM-derived polylines (local metres), see header 
const RED: [number, number][] = [[-15924,-12552],[-14995,-11591],[-14035,-10763],[-13221,-9475],[-11984,-8216],[-11344,-7776],[-10408,-7702],[-9113,-7979],[-7406,-7580],[-6542,-7551],[-6265,-7298],[-5472,-7098],[-4411,-7050],[-3282,-6814],[-1537,-6327],[-1101,-5941],[-1046,-5559],[-768,-5070],[51,-4217],[732,-3222],[1037,-2185],[1028,-1272],[1920,1808],[2455,2488],[2939,2803],[3639,2982],[4611,3466],[5164,3884],[5806,4596],[5986,5315],[4968,7103],[3525,9109],[3083,9925],[3012,10640],[3039,10839],[3262,10997],[3586,11064],[4484,10997],[5226,11107],[5784,11367],[6301,11779],[6334,12366],[6103,12763],[5419,13235],[4749,13829],[4417,14272],[4366,14579],[4475,14933],[4786,15290],[5880,15733]]; 
const DUONG: [number, number][] = [[-1101,-5941],[928,-4369],[1428,-4156],[2355,-4475],[3301,-5077],[4139,-5467],[4496,-5520],[5352,-5449],[6779,-5236],[7314,-4935],[7849,-4333],[8814,-1594],[8971,-1354],[9444,-1109],[9960,-974],[10364,-1056],[11078,-1588],[12166,-2137],[12487,-2137],[13094,-1825],[13628,-1304],[14199,-1109],[14574,-1304],[14770,-1924],[14787,-3229],[14859,-3660],[15287,-4298],[15760,-4592]];

const WEST_LAKE: [number, number][] = [[-1936,-2890],[-1981,-2860],[-1915,-2650],[-1734,-2623],[-1725,-2560],[-1635,-2526],[-1541,-2538],[-1435,-2372],[-1529,-2151],[-1688,-2100],[-1664,-2078],[-1583,-2097],[-1585,-2136],[-1538,-2135],[-1670,-1987],[-1736,-1654],[-1876,-1651],[-1972,-1689],[-1992,-1637],[-2218,-1697],[-2294,-1603],[-2512,-1495],[-2578,-1509],[-2721,-1472],[-2821,-1617],[-2960,-1601],[-3366,-1733],[-3512,-1729],[-3846,-1855],[-3944,-2035],[-3912,-2174],[-4037,-2357],[-4148,-2641],[-4134,-2686],[-4249,-2941],[-4378,-2977],[-4419,-3073],[-4523,-3108],[-4519,-3387],[-4465,-3452],[-4407,-3462],[-4426,-3565],[-4471,-3590],[-4412,-3658],[-4403,-3804],[-4330,-3953],[-4323,-4061],[-4170,-4416],[-4098,-4477],[-4018,-4616],[-3911,-4870],[-3845,-4950],[-3672,-4773],[-3404,-5000],[-3318,-4877],[-3238,-4851],[-3213,-4728],[-3098,-4576],[-3107,-4501],[-3202,-4445],[-3321,-4508],[-3497,-4397],[-3451,-4262],[-3507,-4197],[-3407,-4096],[-3341,-4086],[-3122,-4154],[-3156,-4047],[-3394,-3915],[-3353,-3651],[-3509,-3528],[-3548,-3454],[-3542,-3366],[-3429,-3068],[-3432,-2903],[-3348,-2801],[-3283,-2823],[-3178,-2971],[-3175,-3023],[-2819,-3258],[-2508,-3601],[-2464,-3687],[-2397,-3726],[-2165,-3564],[-2403,-3369],[-2462,-3258],[-2369,-3202],[-2217,-3326],[-2198,-3269],[-2238,-3225],[-2137,-3215],[-2152,-3267],[-2089,-3301],[-2078,-3267],[-2114,-3218],[-2090,-3069],[-2129,-3072],[-2073,-3023],[-2093,-2992],[-1947,-2894]];

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
// local metres (x east, z south) → screen: 44 km across
const SC = 1920 / 44000, CX = -1500, CZ = -1500;
const P = (x: number, z: number) => [960 + (x - CX) * SC, 540 + (z - CZ) * SC] as const;
const line = (pts: [number, number][]) => pts.map(([x, z], i) => `${i ? "L" : "M"}${P(x, z)[0].toFixed(1)} ${P(x, z)[1].toFixed(1)}`).join(" ");
const SITES: [number, number][] = [[-9000, -3000], [-4500, 6500], [6500, -9000], [10500, 3500], [-11000, 4500], [2500, 9500], [-2500, -11000]];
// track: in from the north-west, release north-east of the centre, post-target turn to the west
const TRACK: [number, number][] = [[-26000, -9500], [-15000, -8800], [-6000, -7200], [2500, -4300], [8000, -1800], [9800, 1200], [7200, 3900], [1500, 5400], [-8000, 6200], [-24000, 6800]];
const smoothD = (pts: [number, number][], u: number) => {
  // polyline up to fraction u of its length
  const segs = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
  const tot = segs.reduce((a, b) => a + b, 0);
  let left = tot * u;
  const out: [number, number][] = [pts[0]];
  for (let i = 0; i < segs.length && left > 0; i++) {
    const k = Math.min(1, left / segs[i]);
    out.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
    left -= segs[i];
  }
  return out;
};

export const ShotMap: React.FC<{ dur: number }> = ({ dur }) => {
  const f = useCurrentFrame();
  const fadeIn = interpolate(f, [0, 10], [0, 1], CLAMP);
  const ringT = (i: number) => interpolate(f, [12 + i * 5, 30 + i * 5], [0, 1], CLAMP);
  const u = interpolate(f, [30, dur - 12], [0, 1], { ...CLAMP, easing: (x) => x * x * (3 - 2 * x) });
  const tr = smoothD(TRACK, u);
  const head = tr[tr.length - 1], prev = tr[Math.max(0, tr.length - 2)];
  const [hx, hy] = P(head[0], head[1]);
  const [px, py] = P(prev[0], prev[1]);
  const ang = (Math.atan2(hy - py, hx - px) * 180) / Math.PI;
  const zoom = interpolate(f, [0, dur], [1.0, 1.06], CLAMP);
  const glow = palette.glow;
  return (
    <AbsoluteFill style={{ background: palette.night, opacity: fadeIn }}>
      <svg width={1920} height={1080} style={{ transform: `scale(${zoom})` }}>
        <defs>
          <pattern id="grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M80 0 L0 0 0 80" fill="none" stroke={glow} strokeOpacity={0.07} strokeWidth={1} />
          </pattern>
        </defs>
        <rect width={1920} height={1080} fill="url(#grid)" />
        <path d={line(RED)} fill="none" stroke={palette.slate} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" opacity={0.9} />
        <path d={line(DUONG)} fill="none" stroke={palette.slate} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" opacity={0.8} />
        <path d={line(WEST_LAKE) + " Z"} fill={palette.slate} opacity={0.85} />
        {/* the city: a soft cream patch, the name */}
        <circle cx={P(-800, 300)[0]} cy={P(-800, 300)[1]} r={130} fill={palette.paper} opacity={0.08} />
        <text x={P(-800, 300)[0]} y={P(-800, 300)[1] + 8} fill={palette.paper} fontFamily={fonts.title} fontWeight={700} fontSize={44} textAnchor="middle" letterSpacing={6}>HÀ NỘI</text>
        <text x={P(2600, 1500)[0] + 40} y={P(2600, 1500)[1]} fill={glow} opacity={0.75} fontFamily={fonts.body} fontSize={22} fontStyle="italic">Red River</text>
        {SITES.map(([x, z], i) => (
          <g key={i}>
            <RangeRing x={P(x, z)[0]} y={P(x, z)[1]} r={120} t={ringT(i)} color={palette.gold} opacity={0.55} />
            <circle cx={P(x, z)[0]} cy={P(x, z)[1]} r={7} fill={palette.gold} opacity={ringT(i)} />
          </g>
        ))}
        <path d={line(tr)} fill="none" stroke={palette.paper} strokeWidth={4} strokeDasharray="14 10" strokeLinecap="round" opacity={0.9} />
        {u > 0.01 ? <PlaneIcon x={hx} y={hy} angle={ang} size={44} color={palette.paper} /> : null}
      </svg>
      {/* legend, top-left (SideLegend rule) */}
      <div style={{ position: "absolute", left: 40, top: 36, padding: "14px 20px", background: "rgba(14,26,40,0.9)", border: "1px solid rgba(201,164,92,0.35)", fontFamily: fonts.body, color: palette.paper }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24 }}>
          <svg width={34} height={14}><line x1={0} y1={7} x2={34} y2={7} stroke={palette.paper} strokeWidth={4} strokeDasharray="8 6" /></svg>
          One B-52 cell's track (illustrative)
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 24, marginTop: 10 }}>
          <svg width={34} height={34}><circle cx={17} cy={17} r={12} fill="none" stroke={palette.gold} strokeWidth={2} /><circle cx={17} cy={17} r={4} fill={palette.gold} /></svg>
          SA-2 site (positions generic)
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 40, textAlign: "center", fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 5, color: palette.paper }}>
        <span style={{ background: "rgba(14,26,40,0.85)", padding: "6px 18px" }}>18 DEC 1972</span>
      </div>
      <div style={{ position: "absolute", right: 48, bottom: 40, fontFamily: fonts.body, fontSize: 20, color: "rgba(242,232,213,0.85)" }}>Map: approximate · river outlines © OpenStreetMap contributors</div>
    </AbsoluteFill>
  );
};
