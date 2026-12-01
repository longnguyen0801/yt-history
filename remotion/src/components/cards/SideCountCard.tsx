import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";
import { hasNonAscii } from "../text/TypewriterLine";

// Episode 02's recurring card: "How many sides are at this table?"
// A declassified-file style sheet with FOUR lines of the SAME size and colour, one per party, in a fixed order
// (Washington / Saigon / Hanoi / the PRG). Each line is that party's own words or action at that moment — never our verdict.
// No red anywhere on this card (it must not look like we are scoring the parties).
// Typewriter font has no Vietnamese diacritics: lines are ASCII ("THE PRG", not "BÌNH"); non-ASCII falls back to Inter.
export type SideLine = { party: string; answer: string; note?: string };

export const SideCountCard: React.FC<{
  heading: string; // e.g. "SIDE COUNT · JANUARY 1969"
  lines: SideLine[];
  mode?: "count" | "roster"; // roster = only party names, typed in as the narration lists them
  framesPerLine?: number;
  startFrame?: number;
}> = ({ heading, lines, mode = "count", framesPerLine = 22, startFrame = 10 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <Paper color={palette.paperDark} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div
          style={{
            width: 1500,
            background: "#FBF7EE",
            boxShadow: "0 24px 60px rgba(30,20,5,0.3)",
            padding: "64px 96px 70px",
            transform: "rotate(-0.4deg)",
          }}
        >
          <div
            style={{
              fontFamily: fonts.typewriter,
              fontSize: 30,
              letterSpacing: 8,
              color: palette.slate,
              borderBottom: `2px solid ${palette.ink}`,
              paddingBottom: 18,
              marginBottom: 34,
            }}
          >
            {heading}
          </div>
          {lines.map((l, i) => {
            const t0 = startFrame + i * framesPerLine;
            const op = interpolate(frame, [t0, t0 + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            const answerFont = hasNonAscii(l.answer) ? fonts.body : fonts.typewriter;
            const partyFont = hasNonAscii(l.party) ? fonts.body : fonts.typewriter;
            return (
              <div
                key={l.party}
                style={{
                  display: "flex",
                  alignItems: "baseline",
                  gap: 36,
                  padding: "20px 0",
                  borderBottom: i < lines.length - 1 ? "1px dashed rgba(30,27,24,0.25)" : undefined,
                  opacity: op,
                  transform: `translateY(${(1 - op) * 8}px)`,
                }}
              >
                <div style={{ width: mode === "roster" ? "100%" : 420, fontFamily: partyFont, fontSize: 44, letterSpacing: 4, color: palette.ink }}>
                  {l.party}
                </div>
                {mode === "count" ? (
                  <div style={{ flex: 1 }}>
                    <div style={{ fontFamily: answerFont, fontSize: 44, letterSpacing: 2, color: palette.ink }}>{l.answer}</div>
                    {l.note ? (
                      <div style={{ fontFamily: fonts.body, fontSize: 22, color: "rgba(30,27,24,0.6)", marginTop: 6 }}>{l.note}</div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
