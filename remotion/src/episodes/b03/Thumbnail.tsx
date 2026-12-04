import React from "react";
import { AbsoluteFill, Img, Sequence, staticFile } from "remotion";
import { fonts, palette } from "../../components/brand/theme";
import { WarRoomMap, LonLat } from "../../components/battle3d/map/warRoomMap";
import { base1954 } from "./part1/maps";
import { PARALLEL, DEMARCATION } from "./lines";

// YouTube thumbnails, episode b03 (1280x720), episodes/b03-geneva-1954/packaging.md:
//   A  "Dien Bien Phu 1954: Why Did the Winners Sign for Less?"       + "13 OR 18?"       (haul at dusk | war-room map)
//   B  "Dien Bien Phu: 56 Days of Siege, One Line on a Map"           + "WHY STOP HERE?"  (same family, closer on the line)
//   C  "From the Valley to the Table: Dien Bien Phu and Geneva 1954"  + "13 OR 18?"       (hill A1 at dusk | map)
// Rules: our own 3D (generic figures, no real face), no people hit; ONE red element = the demarcation line on the Bến Hải
// (17th parallel); the 13th and 18th parallels (the two opening proposals) in cream; the sea named "East Sea" with
// "Hoàng Sa (Vietnam)" and "Trường Sa (Vietnam)" drawn and labelled at a size that reads at 1280 px.
// Backgrounds: frames of the Part 1 `high` render (out/b03p1/b03p1-high-final.mp4) copied to
// public/episodes/b03-geneva-1954/thumb/ (outside git): ffmpeg -ss 99.0 (gunRoadDusk) / -ss 162.6 (a1Far) -frames:v 1.

const BG = "episodes/b03-geneva-1954/thumb/";
const HS_DOTS: LonLat[] = [[111.2, 16.5], [111.6, 16.45], [111.75, 16.55], [112.33, 16.83], [112.2, 16.95], [112.7, 16.67], [111.6, 15.8], [112.0, 16.2]];
const TS_DOTS: LonLat[] = [[111.9, 8.65], [114.36, 10.38], [114.28, 11.05], [114.0, 10.0], [114.8, 9.9], [115.5, 10.7], [113.8, 8.9], [115.1, 9.4], [116.1, 9.9], [112.9, 9.6]];
const SEA_HIDE = ["East Sea", "Hoàng Sa (Vietnam)", "Trường Sa (Vietnam)", "THAILAND"];

type Cam = { lon: number; lat: number; span: number };
// map coordinates are in the WarRoomMap's 1920x1080 frame, scaled by 2/3 into the thumbnail
const CAM_A: Cam = { lon: 102.8, lat: 15.65, span: 30.1 };
const CAM_B: Cam = { lon: 104.6, lat: 15.4, span: 26 };

const T: React.FC<{ x: number; y: number; size: number; children: React.ReactNode; anchor?: "start" | "middle" | "end"; italic?: boolean; fill?: string; weight?: number; spacing?: number }> = ({
  x, y, size, children, anchor = "start", italic, fill = palette.paper, weight = 600, spacing = 1,
}) => (
  <text x={x} y={y} fontSize={size} textAnchor={anchor} fontStyle={italic ? "italic" : undefined} fontFamily={fonts.body} fontWeight={weight} letterSpacing={spacing}
    fill={fill} stroke="rgba(14,17,20,0.85)" strokeWidth={size * 0.22} paintOrder="stroke" strokeLinejoin="round">
    {children}
  </text>
);

const ThumbMap: React.FC<{ cam: Cam; parLabels?: boolean; lineW?: number; hide?: string[] }> = ({ cam, parLabels = true, lineW = 9, hide = [] }) => (
  <Sequence from={-1} layout="none">
    <WarRoomMap
      {...base1954({ dur: 2, cam, push: 0, fadeIn: 1, towns: false, footer: "", grain: 0.04, hide: [...SEA_HIDE, ...hide] })}
      labels={[{ at: [104.9, 20.9], text: "VIETNAM", caps: true, size: 34 }]}
      extra={(P) => {
        const line = (pts: LonLat[]) => pts.map((p, i) => `${i ? "L" : "M"}${P(p)[0].toFixed(1)},${P(p)[1].toFixed(1)}`).join(" ");
        const par = (n: 13 | 18) => {
          const [coast, border] = PARALLEL[n];
          const [cx, cy] = P(coast);
          const [ex] = P([coast[0] + 2.6, n]);
          return (
            <g key={n}>
              <path d={line([border, coast])} stroke={palette.paper} strokeWidth={lineW} strokeLinecap="round" fill="none" />
              <path d={`M${cx},${cy} L${ex},${cy}`} stroke={palette.paper} strokeWidth={lineW * 0.42} strokeDasharray="14 10" fill="none" opacity={0.9} />
              {parLabels ? <T x={ex + 12} y={cy + 15} size={44} weight={600}>{n}°N</T> : null}
            </g>
          );
        };
        const [rx, ry] = P(DEMARCATION[0]);
        return (
          <g>
            {par(18)}
            {par(13)}
            {/* the ONE red element: the demarcation line (Bến Hải + due west to the Lao border), a short dashed run out to sea */}
            <path d={line(DEMARCATION)} stroke={palette.red} strokeWidth={lineW * 1.25} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            <path d={`M${rx},${ry} L${P([DEMARCATION[0][0] + 1.4, 17])[0]},${ry}`} stroke={palette.red} strokeWidth={lineW * 0.55} strokeDasharray="14 10" fill="none" />
            {/* sea and archipelagos, drawn here at thumbnail size */}
            {[...HS_DOTS, ...TS_DOTS].map((d, i) => {
              const [x, y] = P(d);
              return <circle key={i} cx={x} cy={y} r={6} fill={palette.paper} stroke="#14181c" strokeWidth={2} />;
            })}
            {(() => {
              const [hx, hy] = P([111.95, 15.05]);
              const [tx, ty] = P([114.0, 11.55]);
              const [sx, sy] = P([114.7, 14.0]);
              return (
                <g>
                  <T x={hx} y={hy} size={38} anchor="middle">Hoàng Sa (Vietnam)</T>
                  <T x={tx} y={ty} size={38} anchor="middle">Trường Sa (Vietnam)</T>
                  <T x={sx} y={sy} size={50} anchor="middle" italic weight={400} fill="#CFE0EA" spacing={3}>East Sea</T>
                </g>
              );
            })()}
          </g>
        );
      }}
    />
  </Sequence>
);

/** the map in its own 1920x1080 frame, scaled into the thumbnail, faded in from the left edge `fadeX` (thumbnail px) */
const MapLayer: React.FC<{ cam: Cam; fadeX: number; parLabels?: boolean; lineW?: number; hide?: string[] }> = ({ cam, fadeX, parLabels, lineW, hide }) => {
  const a = (fadeX / 1280) * 100;
  const mask = `linear-gradient(90deg, transparent ${a - 9}%, black ${a + 4}%)`;
  return (
    <div style={{ position: "absolute", inset: 0, WebkitMaskImage: mask, maskImage: mask }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, transform: "scale(0.6667)", transformOrigin: "0 0" }}>
        <ThumbMap cam={cam} parLabels={parLabels} lineW={lineW} hide={hide} />
      </div>
    </div>
  );
};

/** (x, y) of the source (0..1) lands at (cx, cy); clamped so the picture always covers the whole thumbnail */
const Bg: React.FC<{ src: string; scale?: number; x?: number; y?: number; cx?: number; cy?: number; filter?: string }> = ({
  src, scale = 1, x = 0.5, y = 0.5, cx = 640, cy = 360, filter = "contrast(1.08) brightness(1.02)",
}) => {
  const w = 1280 * scale, h = 720 * scale;
  const left = Math.min(0, Math.max(1280 - w, cx - x * w));
  const top = Math.min(0, Math.max(720 - h, cy - y * h));
  return <Img src={staticFile(BG + src)} style={{ position: "absolute", width: w, height: h, left, top, filter }} />;
};

const Words: React.FC<{ children: React.ReactNode; left: number; top: number; size: number; width?: number }> = ({ children, left, top, size, width = 640 }) => (
  <div style={{ position: "absolute", left, top, width, fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 0.9, color: palette.paper, letterSpacing: -2,
    textShadow: "0 6px 34px rgba(0,0,0,0.95), 0 2px 5px rgba(0,0,0,0.9)" }}>
    {children}
  </div>
);

const Shade: React.FC<{ reach?: number; strength?: number }> = ({ reach = 52, strength = 0.62 }) => (
  <AbsoluteFill style={{ background: `linear-gradient(90deg, rgba(8,10,16,${strength}) 0%, rgba(8,10,16,${strength * 0.55}) ${reach * 0.6}%, rgba(8,10,16,0) ${reach}%)` }} />
);

export const B03ThumbA: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Bg src="haul-dusk-99.png" scale={1.6} x={0.2} y={0.62} cx={330} cy={560} />
    <MapLayer cam={CAM_A} fadeX={600} />
    <Shade />
    <Words left={44} top={60} size={156}>13 OR<br />18?</Words>
  </AbsoluteFill>
);

export const B03ThumbB: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Bg src="haul-dusk-99.png" scale={1.9} x={0.2} y={0.62} cx={300} cy={600} filter="contrast(1.1) brightness(0.95)" />
    <MapLayer cam={CAM_B} fadeX={620} parLabels lineW={11} hide={["CAMBODIA", "LAOS"]} />
    <Shade reach={56} />
    <Words left={44} top={52} size={138}>WHY<br />STOP<br />HERE?</Words>
  </AbsoluteFill>
);

export const B03ThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Bg src="a1-dusk-162.png" scale={1.2} x={0.61} y={0.53} cx={330} cy={430} filter="contrast(1.12) brightness(1.12)" />
    <MapLayer cam={CAM_A} fadeX={600} />
    <Shade />
    <Words left={44} top={60} size={156}>13 OR<br />18?</Words>
  </AbsoluteFill>
);
