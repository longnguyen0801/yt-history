import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";
import { hasNonAscii } from "../text/TypewriterLine";

// Lacquer (sơn mài) chapter / title card. Gold, not red (red is kept for one key element elsewhere).
export const ChapterCard: React.FC<{ kicker?: string; title: string; date?: string }> = ({ kicker, title, date }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, #241B15 0%, ${palette.lacquer} 70%)` }}>
      <div style={{ position: "absolute", inset: 40, border: `3px solid ${palette.gold}`, opacity: 0.85 }} />
      <div style={{ position: "absolute", inset: 56, border: `1px solid ${palette.gold}`, opacity: 0.5 }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", opacity: p }}>
        {kicker ? (
          <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 30, letterSpacing: 12, color: palette.gold, marginBottom: 28 }}>
            {kicker}
          </div>
        ) : null}
        <div
          style={{
            fontFamily: fonts.title,
            fontWeight: 900,
            fontSize: 104,
            color: "#F3E7CF",
            lineHeight: 1.08,
            maxWidth: 1500,
            transform: `scale(${0.96 + 0.04 * p})`,
          }}
        >
          {title}
        </div>
        {date ? (
          <div
            style={{
              fontFamily: hasNonAscii(date) ? fonts.body : fonts.typewriter,
              fontSize: 34,
              letterSpacing: 6,
              color: palette.gold,
              marginTop: 32,
            }}
          >
            {date}
          </div>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
