import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";
import { hasNonAscii } from "./TypewriterLine";

// Text printed straight onto a full-screen photo (no paper card). Light text, soft shadow,
// lines can appear on cue (`lineAt`, frames within the scene). At most one red line per frame.
export const TextOverlay: React.FC<{
  kicker?: string;
  title?: string;
  sub?: string;
  lines?: string[];
  lineAt?: number[];
  redLine?: number;
  source?: string;
  titleAt?: number;
  size?: number;
  position?: "left" | "center" | "bottom";
  keyword?: boolean; // one big date or number, centred, light shade
}> = ({ kicker, title, sub, lines = [], lineAt, redLine, source, titleAt = 4, size = 96, position: pos = "left", keyword }) => {
  const position = keyword ? "center" : pos;
  if (keyword) size = size === 96 ? 220 : size;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200 } });
  const t = p(titleAt);
  const shadow = "0 2px 18px rgba(0,0,0,0.75), 0 1px 3px rgba(0,0,0,0.9)";
  const box: React.CSSProperties =
    position === "center"
      ? { left: 160, right: 160, top: 0, bottom: 0, justifyContent: "center", alignItems: "center", textAlign: "center" }
      : position === "bottom"
        ? { left: 110, right: 300, bottom: 150, justifyContent: "flex-end" }
        : { left: 110, width: 1000, top: 0, bottom: 0, justifyContent: "center" };
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <AbsoluteFill
        style={{
          background:
            position === "center"
              ? keyword ? "rgba(14,12,10,0.35)" : "rgba(14,12,10,0.68)"
              : position === "bottom"
                ? "linear-gradient(0deg, rgba(14,12,10,0.8) 0%, rgba(14,12,10,0.0) 55%)"
                : "linear-gradient(90deg, rgba(14,12,10,0.82) 0%, rgba(14,12,10,0.45) 45%, rgba(14,12,10,0) 75%)",
        }}
      />
      <div style={{ position: "absolute", display: "flex", flexDirection: "column", ...box }}>
        {kicker ? (
          <div
            style={{
              fontFamily: hasNonAscii(kicker) ? fonts.body : fonts.typewriter,
              fontSize: 34,
              letterSpacing: 6,
              color: palette.gold,
              textShadow: shadow,
              opacity: t,
              marginBottom: 18,
            }}
          >
            {kicker}
          </div>
        ) : null}
        {title ? (
          <div
            style={{
              fontFamily: fonts.title,
              fontWeight: 900,
              fontSize: size,
              lineHeight: 1.05,
              color: palette.paper,
              textShadow: shadow,
              opacity: t,
              transform: `translateY(${(1 - t) * 18}px)`,
            }}
          >
            {title}
          </div>
        ) : null}
        {sub ? (
          <div style={{ fontFamily: fonts.body, fontSize: 34, fontWeight: 500, color: palette.paper, opacity: 0.9 * p(titleAt + 10), marginTop: 14, textShadow: shadow }}>
            {sub}
          </div>
        ) : null}
        {lines.map((l, i) => {
          const q = p(lineAt?.[i] ?? titleAt + 8 + i * 10);
          return (
            <div
              key={i}
              style={{
                fontFamily: fonts.title,
                fontWeight: i === 0 && !title ? 900 : 700,
                fontSize: i === 0 && !title ? size * 0.8 : size * 0.55,
                lineHeight: 1.15,
                color: redLine === i ? "#E8574D" : palette.paper,
                textShadow: shadow,
                opacity: q,
                transform: `translateY(${(1 - q) * 14}px)`,
                marginTop: 16,
              }}
            >
              {l}
            </div>
          );
        })}
        {source ? (
          <div style={{ fontFamily: fonts.body, fontSize: 22, color: palette.paper, opacity: 0.75, marginTop: 26, textShadow: shadow }}>{source}</div>
        ) : null}
      </div>
    </AbsoluteFill>
  );
};
