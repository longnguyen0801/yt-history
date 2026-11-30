import React from "react";
import { useCurrentFrame } from "remotion";
import { fonts, palette } from "../brand/theme";

// Special Elite has no Vietnamese diacritics: fall back to Inter for any non-ASCII text.
export const hasNonAscii = (s: string) => /[^\x00-\x7F]/.test(s);

export const TypewriterLine: React.FC<{
  text: string;
  startFrame?: number;
  charsPerFrame?: number;
  size?: number;
  color?: string;
  letterSpacing?: number;
  style?: React.CSSProperties;
}> = ({ text, startFrame = 0, charsPerFrame = 0.8, size = 40, color = palette.ink, letterSpacing = 6, style }) => {
  const frame = useCurrentFrame();
  const n = Math.max(0, Math.floor((frame - startFrame) * charsPerFrame));
  const shown = text.slice(0, n);
  const fontFamily = hasNonAscii(text) ? fonts.body : fonts.typewriter;
  return (
    <div style={{ fontFamily, fontSize: size, color, letterSpacing, whiteSpace: "pre", ...style }}>
      {shown}
      <span style={{ opacity: n < text.length ? 1 : 0 }}>▍</span>
    </div>
  );
};
