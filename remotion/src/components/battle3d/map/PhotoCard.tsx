import React from "react";
import { Img, staticFile } from "remotion";
import { fonts, palette } from "../../brand/theme";

// Corner photo card in the ArchivePhotoSlot look (brand/ArchivePhotoSlot.tsx).
// It is a SLOT: a real, licensed archive photo (row in assets.csv) replaces the striped area.
// Never put an AI-generated likeness of a real person here.
export const PhotoCard: React.FC<{
  name: string;
  year: string;
  width?: number;
  height?: number;
  k: number; // 0..1 pop-in amount
  style?: React.CSSProperties;
  rotate?: number;
  /** a licensed archive photo in public/ (row in assets.csv); without it the card shows the striped slot */
  src?: string;
  credit?: string;
}> = ({ name, year, width = 360, height = 240, k, style, rotate = -2, src, credit }) => {
  if (k <= 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        width,
        padding: 14,
        paddingBottom: 12,
        backgroundColor: "#FBF7EE",
        boxShadow: "0 18px 40px rgba(0,0,0,0.5)",
        transform: `rotate(${rotate}deg) scale(${0.85 + 0.15 * k})`,
        transformOrigin: "bottom left",
        opacity: k,
        ...style,
      }}
    >
      {src ? (
        <div style={{ width: "100%", height, overflow: "hidden", background: "#222" }}>
          <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "60% 50%", filter: "grayscale(1) contrast(1.05)" }} />
        </div>
      ) : (
      <div
        style={{
          width: "100%",
          height,
          background: "repeating-linear-gradient(45deg, #8C8780 0 14px, #9A958D 14px 28px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#F4F1EA",
          fontFamily: fonts.body,
          fontWeight: 600,
          fontSize: 20,
          letterSpacing: 3,
          textAlign: "center",
          lineHeight: 1.4,
        }}
      >
        ARCHIVE PHOTO SLOT
        <br />
        (real photo goes here)
      </div>
      )}
      <div style={{ marginTop: 10, fontFamily: fonts.body, fontWeight: 600, fontSize: 19, color: palette.ink, lineHeight: 1.3 }}>
        {name}
      </div>
      <div style={{ marginTop: 2, fontFamily: /^[\x20-\x7E]*$/.test(year) ? fonts.typewriter : fonts.body, fontSize: 18, color: palette.ink, opacity: 0.8 }}>
        {year}
      </div>
      {credit ? <div style={{ marginTop: 4, fontFamily: fonts.body, fontSize: 13, color: palette.ink, opacity: 0.6 }}>{credit}</div> : null}
    </div>
  );
};
