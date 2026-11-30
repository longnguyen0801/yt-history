import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../brand/theme";

// Name card: real name (with diacritics, in Playfair), pronunciation, role. Optional red underline (the ONE red).
export const NameCard: React.FC<{
  name: string;
  pronunciation?: string;
  role?: string;
  underline?: boolean;
  align?: "left" | "center";
  dark?: boolean;
  size?: number;
  style?: React.CSSProperties;
}> = ({ name, pronunciation, role, underline, align = "left", dark, size = 96, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 200 } });
  const line = interpolate(frame, [10, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ink = dark ? "#F3EEE6" : palette.ink;
  return (
    <div
      style={{
        textAlign: align,
        opacity: enter,
        transform: `translateY(${(1 - enter) * 20}px)`,
        ...style,
      }}
    >
      <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: size, color: ink, lineHeight: 1.05 }}>{name}</div>
      {underline ? (
        <div
          style={{
            height: 8,
            width: 220 * line,
            background: palette.red,
            marginTop: 18,
            marginLeft: align === "center" ? "auto" : 0,
            marginRight: align === "center" ? "auto" : 0,
          }}
        />
      ) : null}
      {pronunciation ? (
        <div style={{ fontFamily: fonts.body, fontSize: size * 0.34, color: dark ? "#C9D6E2" : palette.slate, marginTop: 18 }}>
          say “{pronunciation}”
        </div>
      ) : null}
      {role ? (
        <div style={{ fontFamily: fonts.body, fontSize: size * 0.32, color: dark ? "#E6DED0" : palette.ink, marginTop: 12, opacity: 0.85 }}>
          {role}
        </div>
      ) : null}
    </div>
  );
};
