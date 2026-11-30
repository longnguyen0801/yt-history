import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";

// Two sides' accounts of the same event, side by side and the SAME size (balance rule, CLAUDE.md).
// Each half is a full-height archive photo with its label and quote printed on it.
export type Side = { label: string; quote: string; source?: string; src: string; credit: string; at?: number };

const Half: React.FC<{ side: Side; left: boolean }> = ({ side, left }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const at = side.at ?? 0;
  const p = spring({ frame: frame - at, fps, config: { damping: 200 } });
  const z = interpolate(frame, [0, durationInFrames], [1.0, 1.08]);
  const shadow = "0 2px 18px rgba(0,0,0,0.8)";
  return (
    <div style={{ position: "absolute", top: 0, bottom: 0, width: 958, left: left ? 0 : 962, overflow: "hidden", opacity: p }}>
      <Img
        src={staticFile(side.src)}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z})`, filter: "grayscale(1) contrast(1.1) sepia(0.15)" }}
      />
      <AbsoluteFill style={{ background: "linear-gradient(0deg, rgba(14,12,10,0.88) 0%, rgba(14,12,10,0.35) 60%, rgba(14,12,10,0.25) 100%)" }} />
      <div style={{ position: "absolute", left: 70, right: 70, bottom: 120 }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: 38, letterSpacing: 8, color: palette.gold, textShadow: shadow }}>{side.label}</div>
        <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 58, lineHeight: 1.15, color: palette.paper, marginTop: 16, textShadow: shadow }}>{side.quote}</div>
        {side.source ? <div style={{ fontFamily: fonts.body, fontSize: 22, color: palette.paper, opacity: 0.75, marginTop: 18, textShadow: shadow }}>{side.source}</div> : null}
      </div>
      <div style={{ position: "absolute", right: 24, bottom: 22, fontFamily: fonts.body, fontSize: 15, color: palette.paper, opacity: 0.7, textShadow: shadow, maxWidth: 800, textAlign: "right" }}>
        {side.credit}
      </div>
    </div>
  );
};

export const TwoAccounts: React.FC<{ left: Side; right: Side }> = ({ left, right }) => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    <Half side={left} left />
    <Half side={right} left={false} />
  </AbsoluteFill>
);
