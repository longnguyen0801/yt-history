import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "./theme";
import { Paper } from "./Paper";

// A REAL archive photo (must have a row in assets.csv with a clear licence), shown black & white in a paper frame,
// with a slow pan/zoom (Ken Burns) and a caption + credit line. Never use this for AI images of real people.
export const ArchivePhoto: React.FC<{
  src: string; // path under public/
  caption: string;
  credit: string;
  // Ken Burns: start/end focus point (0–1) and zoom
  from?: { x: number; y: number; zoom: number };
  to?: { x: number; y: number; zoom: number };
  frameWidth?: number;
  frameHeight?: number;
  left?: number;
  top?: number;
  rotate?: number;
  children?: React.ReactNode; // overlay beside the photo (e.g. a NameCard)
  noPaper?: boolean; // for layering several photos on one sheet
  opacity?: number;
}> = ({
  src,
  caption,
  credit,
  from = { x: 0.5, y: 0.5, zoom: 1.0 },
  to = { x: 0.5, y: 0.5, zoom: 1.08 },
  frameWidth = 1100,
  frameHeight = 700,
  left = 700,
  top = 150,
  rotate = -1.2,
  children,
  noPaper,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(frame, [0, durationInFrames], [0, 1], { extrapolateRight: "clamp" });
  const z = from.zoom + (to.zoom - from.zoom) * t;
  const fx = from.x + (to.x - from.x) * t;
  const fy = from.y + (to.y - from.y) * t;
  return (
    <AbsoluteFill>
      {noPaper ? null : <Paper />}
      <div
        style={{
          position: "absolute",
          left,
          top,
          width: frameWidth,
          padding: 18,
          paddingBottom: 16,
          opacity,
          background: "#FBF7EE",
          boxShadow: "0 22px 50px rgba(30,20,5,0.35)",
          transform: `rotate(${rotate}deg) translateY(${(1 - opacity) * 20}px)`,
        }}
      >
        <div style={{ width: "100%", height: frameHeight, overflow: "hidden", background: "#222" }}>
          <Img
            src={staticFile(src)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              objectPosition: `${fx * 100}% ${fy * 100}%`,
              transform: `scale(${z})`,
              transformOrigin: `${fx * 100}% ${fy * 100}%`,
              filter: "grayscale(1) contrast(1.08) sepia(0.12)",
            }}
          />
        </div>
        <div style={{ marginTop: 12, padding: "0 4px", fontFamily: fonts.body, color: palette.ink }}>
          <div style={{ fontSize: 22, lineHeight: 1.3 }}>{caption}</div>
          <div style={{ fontSize: 17, opacity: 0.65, marginTop: 4 }}>{credit}</div>
        </div>
      </div>
      {children}
    </AbsoluteFill>
  );
};
