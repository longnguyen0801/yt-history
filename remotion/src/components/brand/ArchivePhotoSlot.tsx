import React from "react";
import { palette, fonts } from "./theme";

// Placeholder where a REAL archive photo goes (black & white, from assets.csv).
// Never replace this with an AI-generated likeness of a real person.
export const ArchivePhotoSlot: React.FC<{
  width: number;
  height: number;
  caption: string;
  rotate?: number;
  tape?: boolean;
  style?: React.CSSProperties;
}> = ({ width, height, caption, rotate = 0, tape = true, style }) => {
  return (
    <div
      style={{
        position: "absolute",
        width,
        padding: 18,
        paddingBottom: 56,
        backgroundColor: "#FBF7EE",
        boxShadow: "0 18px 40px rgba(30,20,5,0.35)",
        transform: `rotate(${rotate}deg)`,
        ...style,
      }}
    >
      <div
        style={{
          width: "100%",
          height,
          background:
            "repeating-linear-gradient(45deg, #8C8780 0 14px, #9A958D 14px 28px)",
          filter: "grayscale(1)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#F4F1EA",
          fontFamily: fonts.body,
          fontWeight: 600,
          fontSize: 26,
          letterSpacing: 3,
          textAlign: "center",
          lineHeight: 1.4,
        }}
      >
        ARCHIVE PHOTO
        <br />
        (real photo goes here)
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 14,
          left: 18,
          right: 18,
          fontFamily: fonts.typewriter,
          fontSize: 22,
          color: palette.ink,
        }}
      >
        {caption}
      </div>
      {tape ? (
        <div
          style={{
            position: "absolute",
            top: -16,
            left: "50%",
            width: 150,
            height: 40,
            marginLeft: -75,
            backgroundColor: "rgba(230,220,190,0.75)",
            transform: "rotate(-3deg)",
          }}
        />
      ) : null}
    </div>
  );
};
