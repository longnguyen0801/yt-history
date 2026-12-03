// Part 1 overlays: 3D label, big centred date, photo shot with source caption, film grain.
import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** "3D reconstruction · generic figures · not to scale" for the first ~3.5 s of each 3D scene (CLAUDE.md), then fades. */
export const ReconTag: React.FC<{ text?: string }> = ({ text = "3D reconstruction · generic figures · not to scale" }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [3, 12, 95, 112], [0, 1, 1, 0], CL);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", zIndex: 20, right: 44, bottom: 34, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      {text}
    </div>
  );
};

/** One big date in the centre (Special Elite: NO Vietnamese diacritics; pass font "title" for names with diacritics).
 *  Appears after `at` s (after any dissolve), leaves before `out` s (no text across transitions). */
export const BigDate: React.FC<{ text: string; sub?: string; at?: number; out?: number; font?: "typewriter" | "title"; size?: number; pos?: "centre" | "low" }> = ({
  text, sub, at = 0.35, out, font = "typewriter", size = 96, pos = "centre",
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const s = useCurrentFrame() / fps;
  const end = out ?? durationInFrames / fps - 0.35;
  const k = interpolate(s, [at, at + 0.35, end - 0.35, end], [0, 1, 1, 0], CL);
  const n = font === "typewriter" ? Math.max(0, Math.min(text.length, Math.floor((s - at) * 30 / 1.6))) : text.length;
  if (k <= 0) return null;
  return (
    <AbsoluteFill style={{ justifyContent: pos === "centre" ? "center" : "flex-end", alignItems: "center", paddingBottom: pos === "low" ? 150 : 0, zIndex: 18, pointerEvents: "none" }}>
      <div style={{ opacity: k, textAlign: "center", background: "radial-gradient(ellipse at center, rgba(14,12,10,0.5) 0%, rgba(14,12,10,0) 70%)", padding: "40px 120px" }}>
        <div style={{ fontFamily: font === "typewriter" ? fonts.typewriter : fonts.title, fontWeight: font === "title" ? 900 : 400, fontSize: size, letterSpacing: font === "typewriter" ? 8 : 4, color: palette.paper, textShadow: "0 3px 16px rgba(0,0,0,0.85)" }}>
          {text.slice(0, n)}
        </div>
        {sub ? <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: "rgba(242,232,213,0.85)", marginTop: 10, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Full-screen archive photo, slow push/pan, small source caption bottom-left (only when needed). */
export const PhotoShot: React.FC<{ src: string; caption?: string; from?: [number, number, number]; to?: [number, number, number]; bright?: number }> = ({
  src, caption, from = [1.04, 0, 0], to = [1.12, -2, -1], bright = 1,
}) => {
  const { fps, durationInFrames } = useVideoConfig();
  const f = useCurrentFrame();
  const u = interpolate(f, [0, durationInFrames], [0, 1], CL);
  const z = from[0] + (to[0] - from[0]) * u, x = from[1] + (to[1] - from[1]) * u, y = from[2] + (to[2] - from[2]) * u;
  const ck = interpolate(f / fps, [0.6, 1.0], [0, 1], CL);
  return (
    <AbsoluteFill style={{ background: "#111", overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${z}) translate(${x}%, ${y}%)`, filter: `brightness(${bright}) sepia(0.12)` }} />
      {caption ? (
        <AbsoluteFill style={{ justifyContent: "flex-end", padding: "0 0 34px 44px", background: "linear-gradient(to top, rgba(0,0,0,0.45), rgba(0,0,0,0) 22%)" }}>
          <div style={{ opacity: ck, fontFamily: fonts.body, fontSize: 22, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85)" }}>{caption}</div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

export const Grain: React.FC<{ k?: number }> = ({ k = 0.12 }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 15, mixBlendMode: "overlay", opacity: k }}>
      <svg width="100%" height="100%">
        <filter id="p1grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#p1grain)" />
      </svg>
    </AbsoluteFill>
  );
};
