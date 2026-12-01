import { useSceneFrames } from "../scene/SpokenTiming";
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { fonts, palette } from "./theme";

// Full-bleed archive photos that change on cue (e.g. when a word is spoken), with a slow pan/zoom
// and a caption + credit strip. Every photo here must have a row in assets.csv.
// Never use for AI images of real people.

export type Shot = {
  src: string;
  caption: string;
  credit: string;
  at: number; // frame within the scene when this shot starts
  from?: { x: number; y: number; zoom: number };
  to?: { x: number; y: number; zoom: number };
  invert?: boolean; // glass-plate negatives
  color?: boolean; // keep colour (artworks); archive photos are shown in monochrome
  fit?: "cover" | "contain";
  // Show caption + credit on screen? Only when needed: the photo's date/place differs from what is being
  // narrated, it is a primary document shown as evidence, or it identifies who is who. Otherwise the credit
  // goes in the video description (tools/credits.py), which also satisfies CC BY / CC BY-SA attribution.
  onScreen?: boolean;
};

const XF = 12; // crossfade frames

export const PhotoSequence: React.FC<{ shots: Shot[]; children?: React.ReactNode }> = ({ shots, children }) => {
  const frame = useCurrentFrame();
  const durationInFrames = useSceneFrames();
  return (
    <AbsoluteFill style={{ background: "#14110F" }}>
      {shots.map((s, i) => {
        const start = Math.max(0, s.at);
        const end = i + 1 < shots.length ? Math.max(start + 1, shots[i + 1].at) + XF : durationInFrames;
        if (frame < start || frame > end) return null;
        const a = i === 0 ? 1 : interpolate(frame, [start, start + XF], [0, 1], { extrapolateRight: "clamp" });
        const t = interpolate(frame, [start, end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const f = s.from ?? { x: 0.5, y: 0.5, zoom: 1.0 };
        const g = s.to ?? { x: 0.5, y: 0.5, zoom: 1.08 };
        const z = f.zoom + (g.zoom - f.zoom) * t;
        const x = f.x + (g.x - f.x) * t;
        const y = f.y + (g.y - f.y) * t;
        const capIn = interpolate(frame, [start + 8, start + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <AbsoluteFill key={i} style={{ opacity: a }}>
            {s.fit === "contain" ? <AbsoluteFill style={{ background: palette.paper }} /> : null}
            <Img
              src={staticFile(s.src)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: s.fit ?? "cover",
                objectPosition: `${x * 100}% ${y * 100}%`,
                transform: `scale(${z})`,
                transformOrigin: `${x * 100}% ${y * 100}%`,
                filter: s.color ? "contrast(1.02)" : `${s.invert ? "invert(1) " : ""}grayscale(1) contrast(1.1) sepia(0.15)`,
              }}
            />
            <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(20,17,15,0.55) 100%)" }} />
            {s.onScreen ? (
            <div
              style={{
                position: "absolute",
                right: 40,
                bottom: 28,
                maxWidth: 900,
                textAlign: "right",
                fontFamily: fonts.body,
                color: palette.paper,
                opacity: 0.85 * capIn,
                textShadow: "0 1px 6px rgba(0,0,0,0.9)",
              }}
            >
              <div style={{ fontSize: 20, lineHeight: 1.3 }}>{s.caption}</div>
              <div style={{ fontSize: 15, opacity: 0.75, marginTop: 2 }}>{s.credit}</div>
            </div>
            ) : null}
          </AbsoluteFill>
        );
      })}
      {children}
    </AbsoluteFill>
  );
};
