import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { fonts, palette } from "../../components/brand/theme";

// YouTube thumbnails, episode b02 (1280x720): three title + thumbnail pairs for YouTube "Test & compare".
//   A  "Vietnam 1972: What Did the Christmas Bombing Change?"  + "PEACE AT HAND?"  (B-52 across the moon)
//   B  "Vietnam 1972: The Eleven Days Hanoi Calls Twelve"      + "TWO COUNTS"      (SA-2 launch)
//   C  "Vietnam 1972: B-52s Over Hanoi, a Deadlock in Paris"   + "WHO BLINKED?"    (B-52 | SA-2 split)
// Rules (CLAUDE.md): our own 3D renders only (generic, no real person), no people hit, no wreckage, ONE red element,
// max 3 words, no word repeated from the title. See episodes/b02-hanoi-1972/packaging.md.
//
// Backgrounds are frames of our own Part 2 render (B02Part2, high quality), copied to public/episodes/b02/thumb/
// (public/ is outside git). To regenerate:
//   npx remotion still <bundle> B02Part2 out/thumb-bg/full-<F>.png --frame=<F> --gl=angle
//   F = 7414 (moonCross), 5268 (launch-near, missile leaving the dust), 200 (chase, B-52 cell over the cloud);
//   railNose: --props='{"only":"railNose"}' --frame=60
//   then copy to public/episodes/b02/thumb/{moon-7414,launch-5268,b52-chase-200,rail-railNose60}.png

const BG = "episodes/b02/thumb/";

// A frame of the 1920x1080 render, scaled/cropped into the 1280x720 thumbnail. scale 1 = fill exactly; > 1 zooms in.
// (x, y) = which point of the source (0..1) lands at (cx, cy) of the thumbnail (default: its centre). Zoom > 1.04 also crops the small burned-in
// "3D reconstruction" corner label, which sits under YouTube's duration badge anyway.
const Frame: React.FC<{
  src: string;
  scale?: number;
  x?: number;
  y?: number;
  cx?: number;
  cy?: number;
  filter?: string;
  style?: React.CSSProperties;
}> = ({
  src,
  scale = 1.06,
  x = 0.5,
  y = 0.5,
  cx = 640,
  cy = 360,
  filter = "contrast(1.12) brightness(1.08)",
  style,
}) => {
  const w = 1280 * scale;
  const h = 720 * scale;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", ...style }}>
      <Img
        src={staticFile(BG + src)}
        style={{ position: "absolute", width: w, height: h, left: cx - x * w, top: cy - y * h, filter }}
      />
    </div>
  );
};

const Words: React.FC<{
  children: React.ReactNode;
  left?: number;
  right?: number;
  top: number;
  size: number;
  width?: number;
  align?: "left" | "right" | "center";
}> = ({ children, left, right, top, size, width = 760, align = "left" }) => (
  <div
    style={{
      position: "absolute",
      left,
      right,
      top,
      width,
      textAlign: align,
      fontFamily: fonts.title,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 0.92,
      color: palette.paper,
      letterSpacing: -2,
      textShadow: "0 6px 34px rgba(0,0,0,0.95), 0 2px 5px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

const Red: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ color: palette.red, WebkitTextStroke: `3px ${palette.paper}` }}>{children}</span>
);

// Darken only behind the words (CLAUDE.md: gradient where the text is, not the whole picture).
const Shade: React.FC<{ from: "left" | "right" | "top"; strength?: number; reach?: number }> = ({ from, strength = 0.7, reach = 55 }) => {
  const dir = from === "left" ? "90deg" : from === "right" ? "270deg" : "180deg";
  return (
    <AbsoluteFill
      style={{ background: `linear-gradient(${dir}, rgba(8,10,16,${strength}) 0%, rgba(8,10,16,${strength * 0.6}) ${reach * 0.55}%, rgba(8,10,16,0) ${reach}%)` }}
    />
  );
};

// A: the B-52 silhouette across the full moon (moon full on 20 Dec 1972). Kissinger's 26 Oct line as a question.
// The red element is the "?" only; the bomber's engine glows are tiny and dark-orange.
export const B02ThumbA: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Frame src="moon-7414.png" scale={1.55} x={0.47} y={0.4} cx={930} cy={330} filter="contrast(1.2) brightness(1.05)" />
    <Shade from="left" strength={0.6} reach={58} />
    <Words left={56} top={170} size={138} width={640}>
      PEACE
      <br />
      AT HAND<Red>?</Red>
    </Words>
  </AbsoluteFill>
);

// B: SA-2 ignition on the launch site, our 3D. The flame is the one warm accent, so no red text here.
export const B02ThumbB: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Frame src="launch-5268.png" scale={1.16} x={0.47} y={0.5} filter="contrast(1.12) brightness(0.92)" />
    <Shade from="left" strength={0.75} reach={60} />
    <Words left={52} top={60} size={150} width={700}>
      TWO
      <br />
      COUNTS
    </Words>
  </AbsoluteFill>
);

// C: the two sides of the same night, split by a gold line: the B-52 (left) and the SA-2 on its rail (right).
// The red element is the "?".
export const B02ThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: "#151b26" }}>
    <Frame src="b52-chase-200.png" scale={1.3} x={0.41} y={0.58} cx={330} cy={440} filter="contrast(1.15) brightness(1.15)" style={{ clipPath: "polygon(0 0, 58% 0, 46% 100%, 0 100%)" }} />
    <Frame
      src="rail-railNose60.png"
      scale={1.25}
      x={0.47}
      y={0.45}
      cx={1000}
      cy={420}
      filter="contrast(1.2) brightness(1.35)"
      style={{ clipPath: "polygon(58% 0, 100% 0, 100% 100%, 46% 100%)" }}
    />
    <svg width={1280} height={720} style={{ position: "absolute" }}>
      <line x1={742} y1={0} x2={589} y2={720} stroke={palette.gold} strokeWidth={7} />
    </svg>
    <Shade from="top" strength={0.6} reach={40} />
    <Words left={0} top={34} size={140} width={1280} align="center">
      WHO BLINKED<Red>?</Red>
    </Words>
  </AbsoluteFill>
);
