import React from "react";
import { AbsoluteFill, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";
import { hasNonAscii } from "./TypewriterLine";

// One large statement on paper, with an optional kicker (typewriter date line) and a small source line.
export const BigFact: React.FC<{ kicker?: string; lines: string[]; redLine?: number; source?: string; lineAt?: number[] }> = ({
  kicker,
  lines,
  redLine,
  source,
  lineAt,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill>
      <Paper />
      <AbsoluteFill style={{ justifyContent: "center", padding: "0 180px" }}>
        {kicker ? (
          <div
            style={{
              fontFamily: hasNonAscii(kicker) ? fonts.body : fonts.typewriter,
              fontSize: 36,
              letterSpacing: 6,
              color: palette.slate,
              marginBottom: 28,
            }}
          >
            {kicker}
          </div>
        ) : null}
        {lines.map((l, i) => {
          const p = spring({ frame: frame - (lineAt?.[i] ?? 6 + i * 10), fps, config: { damping: 200 } });
          return (
            <div
              key={i}
              style={{
                fontFamily: fonts.title,
                fontWeight: i === 0 ? 900 : 700,
                fontSize: i === 0 ? 92 : 56,
                lineHeight: 1.12,
                color: redLine === i ? palette.red : palette.ink,
                opacity: p,
                transform: `translateY(${(1 - p) * 16}px)`,
                marginTop: i === 0 ? 0 : 18,
              }}
            >
              {l}
            </div>
          );
        })}
      </AbsoluteFill>
      {source ? (
        <div style={{ position: "absolute", left: 180, bottom: 70, fontFamily: fonts.body, fontSize: 22, color: "rgba(30,27,24,0.6)" }}>
          {source}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
