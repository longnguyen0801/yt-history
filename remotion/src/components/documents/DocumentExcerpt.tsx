import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";
import { Paper } from "../brand/Paper";

// A passage RETYPED from a real document (not a fake scan): shown on a clean page with the exact source line.
// `highlight` is a substring of `text`; it gets a marker that sweeps in. Use red only if it is the frame's one red.
export const DocumentExcerpt: React.FC<{
  heading?: string;
  text: string;
  highlight?: string;
  red?: boolean;
  source: string;
  label?: string;
}> = ({ heading, text, highlight, red, source, label = "Retyped from the original record" }) => {
  const frame = useCurrentFrame();
  const sweep = interpolate(frame, [18, 42], [0, 100], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const i = highlight ? text.indexOf(highlight) : -1;
  const before = i >= 0 ? text.slice(0, i) : text;
  const mid = i >= 0 ? highlight! : "";
  const after = i >= 0 ? text.slice(i + mid.length) : "";
  const mark = red ? "rgba(179,38,30,0.22)" : "rgba(201,164,92,0.45)";
  return (
    <AbsoluteFill>
      <Paper color={palette.paperDark} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div
          style={{
            width: 1320,
            background: "#FBF7EE",
            boxShadow: "0 24px 60px rgba(30,20,5,0.3)",
            padding: "70px 90px 60px",
            transform: "rotate(-0.6deg)",
          }}
        >
          <div style={{ fontFamily: fonts.body, fontSize: 20, letterSpacing: 3, color: palette.slate, marginBottom: 22, textTransform: "uppercase" }}>
            {label}
          </div>
          {heading ? (
            <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 38, color: palette.ink, marginBottom: 26 }}>{heading}</div>
          ) : null}
          <div style={{ fontFamily: "Georgia, serif", fontSize: 44, lineHeight: 1.5, color: palette.ink }}>
            {before}
            {mid ? (
              <span
                style={{
                  backgroundImage: `linear-gradient(90deg, ${mark} ${sweep}%, transparent ${sweep}%)`,
                  color: red ? palette.red : palette.ink,
                  fontWeight: 700,
                }}
              >
                {mid}
              </span>
            ) : null}
            {after}
          </div>
          <div style={{ marginTop: 40, paddingTop: 18, borderTop: `1px solid ${palette.paperDark}`, fontFamily: fonts.body, fontSize: 22, color: "rgba(30,27,24,0.7)" }}>
            Source: {source}
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
