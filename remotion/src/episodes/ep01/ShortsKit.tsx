import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type { Shot } from "../../components/brand/PhotoSequence";
import { fonts, palette } from "../../components/brand/theme";
import { hasNonAscii } from "../../components/text/TypewriterLine";

// Vertical building blocks for the episode 01 Shorts (1080×1920). Same narration files as the long video (tools/narration.py
// --only A-B), no new lines, no new recording. Scenes are vertical re-layouts of EP01_SCENES (see ShortsScenes.tsx):
// the long video's components place text in 1920-wide pixel positions, so they cannot be reused as they are.
//
// Safe area: the Shorts UI covers ~120 px at the top and ~250 px at the bottom, plus the like/comment rail on the
// right of the lower half. Text stays between SAFE_TOP and H - SAFE_BOTTOM; photo captions sit at the top.

export const W = 1080;
export const H = 1920;
export const SAFE_TOP = 150;
export const SAFE_BOTTOM = 330;
export const RIGHT_RAIL = 150;

const shadow = "0 2px 18px rgba(0,0,0,0.8), 0 1px 3px rgba(0,0,0,0.9)";
const XF = 12;

// ---------- Photos ----------

export type VShot = Shot & {
  // Show the WHOLE frame across the width (blurred copy of the photo fills the rest of the screen). Used for the
  // 1973 table photo (never crop in on one face) and the 1949 museum photo (always shown whole).
  band?: boolean;
  bandY?: number; // vertical centre of the band, 0–1 of the screen height
  aspect?: number; // height / width of the photo; with band, puts the caption right under the photo
};

const ShotImage: React.FC<{ s: VShot; x: number; y: number; z: number }> = ({ s, x, y, z }) => {
  const filter = s.color ? "contrast(1.02)" : "grayscale(1) contrast(1.1) sepia(0.15)";
  if (s.band) {
    const cy = (s.bandY ?? 0.42) * H;
    return (
      <AbsoluteFill>
        <Img
          src={staticFile(s.src)}
          style={{ width: "100%", height: "100%", objectFit: "cover", filter: `${filter} blur(36px) brightness(0.45)`, transform: "scale(1.15)" }}
        />
        <div style={{ position: "absolute", left: 0, right: 0, top: cy, transform: "translateY(-50%)", overflow: "hidden", boxShadow: "0 20px 60px rgba(0,0,0,0.6)" }}>
          <Img
            src={staticFile(s.src)}
            style={{ display: "block", width: "100%", transform: `scale(${z})`, transformOrigin: `${x * 100}% ${y * 100}%`, filter }}
          />
        </div>
      </AbsoluteFill>
    );
  }
  return (
    <Img
      src={staticFile(s.src)}
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        objectPosition: `${x * 100}% ${y * 100}%`,
        transform: `scale(${z})`,
        transformOrigin: `${x * 100}% ${y * 100}%`,
        filter,
      }}
    />
  );
};

export const PhotoCaption: React.FC<{ caption: string; credit: string; opacity?: number; top?: number }> = ({ caption, credit, opacity = 1, top = SAFE_TOP }) => (
  <div style={{ position: "absolute", left: 56, right: 56, top, fontFamily: fonts.body, color: palette.paper, opacity: 0.9 * opacity, textShadow: shadow }}>
    <div style={{ fontSize: 26, lineHeight: 1.3 }}>{caption}</div>
    <div style={{ fontSize: 19, opacity: 0.75, marginTop: 4 }}>{credit}</div>
  </div>
);

// Vertical version of PhotoSequence: same shot data, captions moved to the top safe area.
export const VPhotoSequence: React.FC<{ shots: VShot[]; children?: React.ReactNode }> = ({ shots, children }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: palette.lacquer }}>
      {shots.map((s, i) => {
        const start = Math.max(0, s.at);
        const end = i + 1 < shots.length ? Math.max(start + 1, shots[i + 1].at) + XF : durationInFrames;
        if (frame < start || frame > end) return null;
        const a = i === 0 ? 1 : interpolate(frame, [start, start + XF], [0, 1], { extrapolateRight: "clamp" });
        const t = interpolate(frame, [start, end], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const f = s.from ?? { x: 0.5, y: 0.5, zoom: 1.0 };
        const g = s.to ?? { x: 0.5, y: 0.5, zoom: 1.08 };
        const capIn = interpolate(frame, [start + 8, start + 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <AbsoluteFill key={i} style={{ opacity: a }}>
            <ShotImage s={s} x={f.x + (g.x - f.x) * t} y={f.y + (g.y - f.y) * t} z={f.zoom + (g.zoom - f.zoom) * t} />
            <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(14,12,10,0.55) 0%, rgba(14,12,10,0) 16%, rgba(14,12,10,0) 70%, rgba(14,12,10,0.35) 100%)" }} />
            {s.onScreen ? (
              <PhotoCaption
                caption={s.caption}
                credit={s.credit}
                opacity={capIn}
                top={s.band && s.aspect ? (s.bandY ?? 0.42) * H + (W * s.aspect) / 2 + 14 : undefined}
              />
            ) : null}
          </AbsoluteFill>
        );
      })}
      {children}
    </AbsoluteFill>
  );
};

// ---------- Text ----------

// Text printed on the photo, sized for a phone. `lower` keeps clear of the bottom UI and the right-hand rail.
export const VText: React.FC<{
  kicker?: string;
  title?: string;
  sub?: string;
  lines?: string[];
  lineAt?: number[];
  redLine?: number;
  source?: string;
  titleAt?: number;
  size?: number;
  position?: "lower" | "center" | "upper";
  keyword?: boolean;
  shade?: boolean;
}> = ({ kicker, title, sub, lines = [], lineAt, redLine, source, titleAt = 4, size = 96, position: pos = "lower", keyword, shade = true }) => {
  const position = keyword ? "center" : pos;
  if (keyword && size === 96) size = 200;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = (at: number) => spring({ frame: frame - at, fps, config: { damping: 200 } });
  const t = p(titleAt);
  const box: React.CSSProperties =
    position === "center"
      ? { left: 70, right: 70, top: SAFE_TOP + 60, bottom: SAFE_BOTTOM, justifyContent: "center", alignItems: "center", textAlign: "center" }
      : position === "upper"
        ? { left: 64, right: 64, top: SAFE_TOP + 140 }
        : { left: 64, right: RIGHT_RAIL, bottom: SAFE_BOTTOM, justifyContent: "flex-end" };
  const bg =
    position === "center"
      ? keyword ? "rgba(14,12,10,0.45)" : "rgba(14,12,10,0.62)"
      : position === "upper"
        ? "linear-gradient(180deg, rgba(14,12,10,0.8) 0%, rgba(14,12,10,0.55) 35%, rgba(14,12,10,0) 60%)"
        : "linear-gradient(0deg, rgba(14,12,10,0.88) 0%, rgba(14,12,10,0.7) 30%, rgba(14,12,10,0) 58%)";
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {shade ? <AbsoluteFill style={{ background: bg }} /> : null}
      <div style={{ position: "absolute", display: "flex", flexDirection: "column", ...box }}>
        {kicker ? (
          <div style={{ fontFamily: hasNonAscii(kicker) ? fonts.body : fonts.typewriter, fontWeight: hasNonAscii(kicker) ? 600 : 400, fontSize: 36, letterSpacing: 4, lineHeight: 1.3, color: palette.gold, textShadow: shadow, opacity: t, marginBottom: 16 }}>
            {kicker}
          </div>
        ) : null}
        {title ? (
          <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: size, lineHeight: 1.06, color: palette.paper, textShadow: shadow, opacity: t, transform: `translateY(${(1 - t) * 18}px)` }}>
            {title}
          </div>
        ) : null}
        {sub ? (
          <div style={{ fontFamily: fonts.body, fontSize: 40, fontWeight: 600, lineHeight: 1.3, color: palette.paper, opacity: 0.92 * p(titleAt + 10), marginTop: 18, textShadow: shadow }}>
            {sub}
          </div>
        ) : null}
        {lines.map((l, i) => {
          const q = p(lineAt?.[i] ?? titleAt + 8 + i * 10);
          const lead = i === 0 && !title;
          return (
            <div
              key={i}
              style={{
                fontFamily: fonts.title,
                fontWeight: lead ? 900 : 700,
                fontSize: lead ? size * 0.8 : Math.max(46, size * 0.5),
                lineHeight: 1.18,
                color: redLine === i ? "#E8574D" : palette.paper,
                textShadow: shadow,
                opacity: q,
                transform: `translateY(${(1 - q) * 14}px)`,
                marginTop: 18,
              }}
            >
              {l}
            </div>
          );
        })}
        {source ? <div style={{ fontFamily: fonts.body, fontSize: 28, lineHeight: 1.3, color: palette.paper, opacity: 0.8, marginTop: 24, textShadow: shadow }}>{source}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

// Two accounts of the same thing, stacked, the SAME size (balance rule, CLAUDE.md).
export type VSide = { label: string; quote: string; source?: string; src: string; credit: string; at?: number; pos?: string; badge?: string };

const VHalf: React.FC<{ side: VSide; top: boolean }> = ({ side, top }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const p = spring({ frame: frame - (side.at ?? 0), fps, config: { damping: 200 } });
  const z = interpolate(frame, [0, durationInFrames], [1.0, 1.08]);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, height: 956, top: top ? 0 : 964, overflow: "hidden", opacity: p }}>
      <Img src={staticFile(side.src)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: side.pos ?? "50% 50%", transform: `scale(${z})`, filter: "grayscale(1) contrast(1.1) sepia(0.15)" }} />
      <AbsoluteFill style={{ background: top ? "linear-gradient(0deg, rgba(14,12,10,0.9) 0%, rgba(14,12,10,0.35) 55%, rgba(14,12,10,0.55) 100%)" : "linear-gradient(180deg, rgba(14,12,10,0.6) 0%, rgba(14,12,10,0.35) 25%, rgba(14,12,10,0.92) 75%)" }} />
      <div style={{ position: "absolute", left: 60, right: top ? 60 : RIGHT_RAIL, ...(top ? { bottom: 50 } : { bottom: SAFE_BOTTOM - 40 }) }}>
        {side.badge ? (
          <div style={{ display: "inline-block", marginBottom: 14, padding: "8px 18px", border: `2px solid ${palette.gold}`, background: "rgba(14,12,10,0.7)", fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 4, color: palette.gold }}>{side.badge}</div>
        ) : null}
        <div style={{ fontFamily: hasNonAscii(side.label) ? fonts.body : fonts.typewriter, fontSize: 34, letterSpacing: 5, color: palette.gold, textShadow: shadow }}>{side.label}</div>
        <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 64, lineHeight: 1.12, color: palette.paper, marginTop: 14, textShadow: shadow }}>{side.quote}</div>
        {side.source ? <div style={{ fontFamily: fonts.body, fontSize: 26, color: palette.paper, opacity: 0.8, marginTop: 14, textShadow: shadow }}>{side.source}</div> : null}
      </div>
      <div style={{ position: "absolute", left: 60, right: 60, top: top ? SAFE_TOP : 24, fontFamily: fonts.body, fontSize: 19, color: palette.paper, opacity: 0.75, textShadow: shadow }}>
        {side.credit}
      </div>
    </div>
  );
};

export const VTwoAccounts: React.FC<{ top: VSide; bottom: VSide }> = ({ top, bottom }) => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    <VHalf side={top} top />
    <VHalf side={bottom} top={false} />
  </AbsoluteFill>
);

// Label for a story that is published but not confirmed by a primary record (owner's condition, Short 7).
export const UnverifiedBadge: React.FC<{ source: string; top?: number }> = ({ source, top = SAFE_TOP + 90 }) => (
  <div style={{ position: "absolute", left: 56, top, display: "flex", alignItems: "center", gap: 18, padding: "12px 22px", border: `2px solid ${palette.gold}`, background: "rgba(14,12,10,0.78)" }}>
    <span style={{ fontFamily: fonts.typewriter, fontSize: 32, letterSpacing: 4, color: palette.gold }}>UNVERIFIED ACCOUNT</span>
    <span style={{ fontFamily: fonts.body, fontSize: 26, color: palette.paper, opacity: 0.9 }}>{source}</span>
  </div>
);

// ---------- End card ----------

export const EP01_TITLE = "Vietnam 1973: The Man Who Refused the Nobel Peace Prize";

export const ShortEndCard: React.FC<{ title?: string }> = ({ title = EP01_TITLE }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 200 } });
  const q = spring({ frame: frame - 10, fps, config: { damping: 200 } });
  return (
    <AbsoluteFill style={{ background: `radial-gradient(ellipse at 50% 42%, #241B15 0%, ${palette.lacquer} 70%)` }}>
      <div style={{ position: "absolute", left: 40, right: 40, top: 110, bottom: 220, border: `3px solid ${palette.gold}`, opacity: 0.85 }} />
      <div style={{ position: "absolute", left: 56, right: 56, top: 126, bottom: 236, border: `1px solid ${palette.gold}`, opacity: 0.5 }} />
      <AbsoluteFill style={{ top: SAFE_TOP, bottom: SAFE_BOTTOM, justifyContent: "center", alignItems: "center", textAlign: "center", padding: "0 100px" }}>
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 36, letterSpacing: 12, color: palette.gold, opacity: p }}>FULL STORY</div>
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 116, lineHeight: 1.05, color: "#F3E7CF", marginTop: 30, opacity: p, transform: `scale(${0.96 + 0.04 * p})` }}>
          The Weaker Hand
        </div>
        <div style={{ width: 160, height: 2, background: palette.gold, opacity: 0.7 * q, margin: "48px 0" }} />
        <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 58, lineHeight: 1.2, color: palette.paper, opacity: q }}>{title}</div>
        <div style={{ fontFamily: fonts.body, fontSize: 32, color: palette.gold, marginTop: 40, opacity: q }}>@WeakerHand</div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

