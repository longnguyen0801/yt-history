import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { hasNonAscii } from "../text/TypewriterLine";

// A RECONSTRUCTED telegram. The "reconstruction" label is always shown and cannot be turned off (CLAUDE.md).
// Body text is a summary in plain words, never presented as a quotation.
export const TelegramCard: React.FC<{
  date: string;
  from: string;
  body: string;
  startFrame?: number;
  style?: React.CSSProperties;
}> = ({ date, from, body, startFrame = 0, style }) => {
  const frame = useCurrentFrame() - startFrame;
  const n = Math.max(0, Math.floor(frame * 1.2));
  const typed = body.slice(0, n);
  const typeFont = (s: string) => (hasNonAscii(s) ? fonts.body : fonts.typewriter);
  const enter = interpolate(frame, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div
      style={{
        width: 720,
        background: "#EFE3C8",
        boxShadow: "0 18px 40px rgba(30,20,5,0.35)",
        padding: "34px 40px 28px",
        opacity: enter,
        ...style,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", fontFamily: fonts.typewriter, fontSize: 26, color: palette.ink, letterSpacing: 3 }}>
        <span>TELEGRAM</span>
        <span>{date}</span>
      </div>
      <div style={{ height: 2, background: palette.ink, opacity: 0.6, margin: "14px 0 18px" }} />
      <div style={{ fontFamily: typeFont(from), fontSize: 24, color: palette.ink, marginBottom: 14 }}>FROM: {from}</div>
      <div style={{ fontFamily: typeFont(body), fontSize: 30, lineHeight: 1.45, color: palette.ink, minHeight: 130 }}>{typed}</div>
      <div style={{ marginTop: 20, fontFamily: fonts.body, fontSize: 18, color: "rgba(30,27,24,0.7)" }}>
        Reconstruction, not the original document · summary, not his words
      </div>
    </div>
  );
};
