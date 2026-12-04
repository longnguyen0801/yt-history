// b03 Part 3 photo shots and text cards. Rules (CLAUDE.md): little text, only sourced words / names / dates / numbers;
// a quote shows only its key phrase (≤ 8 words) with a small source line; names with diacritics in Playfair/Inter only
// (Special Elite has no Vietnamese diacritics); at most one red element per frame; no text overlapping a transition
// (text enters after frame ~8 and leaves before the end).
import React from "react";
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";

const CL = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], { ...CL, easing: Easing.inOut(Easing.cubic) });
/** in/out envelope for text inside a shot of `dur` frames */
export const env = (f: number, dur: number, a = 8, out = 8) => Math.min(ease(f, a, a + 12), 1 - ease(f, dur - out - 10, dur - out));

/** Full-screen archive photo, slow push/pan. from/to = [scale, originX %, originY %]. */
export const PhotoKB: React.FC<{
  dur: number;
  file: string;
  caption?: string;
  from?: [number, number, number];
  to?: [number, number, number];
  bw?: boolean;
  lift?: number;
  /** extra crop window applied before the push: object-position */
  pos?: string;
  children?: React.ReactNode;
}> = ({ dur, file, caption, from = [1.04, 50, 50], to = [1.13, 50, 46], bw, lift = 1, pos = "50% 50%", children }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, Math.max(1, dur)], [0, 1], { ...CL, easing: Easing.inOut(Easing.sin) });
  const z = from[0] + (to[0] - from[0]) * k, x = from[1] + (to[1] - from[1]) * k, y = from[2] + (to[2] - from[2]) * k;
  return (
    <AbsoluteFill style={{ background: "#111", overflow: "hidden" }}>
      <Img
        src={staticFile(file)}
        style={{
          width: "100%", height: "100%", objectFit: "cover", objectPosition: pos, transform: `scale(${z})`, transformOrigin: `${x}% ${y}%`,
          filter: `brightness(${lift}) ` + (bw ? "grayscale(1) contrast(1.06)" : "saturate(0.82) contrast(1.03)"),
        }}
      />
      {children}
      {caption ? <PhotoCaption text={caption} dur={dur} /> : null}
    </AbsoluteFill>
  );
};

export const PhotoCaption: React.FC<{ text: string; dur: number }> = ({ text, dur }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 44, bottom: 36, opacity: env(f, dur, 6, 4), fontFamily: fonts.body, fontSize: 24, color: palette.paper, background: "rgba(14,12,10,0.66)", padding: "6px 14px" }}>
      {text}
    </div>
  );
};

/** Lower-third gradient so text sits on the photo (darkens ≤ 25 %, only where the text is). */
export const LowerShade: React.FC = () => (
  <AbsoluteFill style={{ background: "linear-gradient(to top, rgba(10,9,8,0.62) 0%, rgba(10,9,8,0.25) 26%, rgba(0,0,0,0) 42%)" }} />
);

/** Key phrase of a quotation (≤ 8 words) in the lower third + small source line. `red` marks it as the frame's one red thing. */
export const QuoteLower: React.FC<{ dur: number; phrase: string; who: string; source: string; at?: number }> = ({ dur, phrase, who, source, at = 10 }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  return (
    <>
      <LowerShade />
      <div style={{ position: "absolute", left: 120, right: 120, bottom: 92, opacity: k, transform: `translateY(${(1 - k) * 10}px)` }}>
        <div style={{ fontFamily: fonts.title, fontStyle: "italic", fontWeight: 700, fontSize: 64, lineHeight: 1.15, color: palette.paper, textShadow: "0 2px 16px rgba(0,0,0,0.7)" }}>“{phrase}”</div>
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 28, color: palette.gold, marginTop: 14 }}>{who}</div>
        <div style={{ fontFamily: fonts.body, fontSize: 21, color: "rgba(242,232,213,0.82)", marginTop: 6 }}>{source}</div>
      </div>
    </>
  );
};

/** One big typewriter word/date in the centre (dates and numbers only; ASCII only). */
export const BigType: React.FC<{ dur: number; text: string; sub?: string; at?: number; red?: boolean; size?: number; typeOn?: boolean }> = ({ dur, text, sub, at = 6, red, size = 150, typeOn }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  const n = typeOn ? Math.floor(interpolate(f, [at, at + text.length * 2.2], [0, text.length], CL)) : text.length;
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ textAlign: "center", opacity: k }}>
        <div style={{ fontFamily: fonts.typewriter, fontSize: size, letterSpacing: 8, color: red ? palette.red : palette.paper, textShadow: "0 3px 24px rgba(0,0,0,0.75)" }}>
          {text.slice(0, n)}
          <span style={{ opacity: 0 }}>{text.slice(n)}</span>
        </div>
        {sub ? <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 34, color: palette.paper, marginTop: 18, letterSpacing: 2, textShadow: "0 2px 12px rgba(0,0,0,0.8)" }}>{sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Semi-transparent card band over a picture (chapter/date/source cards sit over a photo or map, never on a blank slide). */
export const Band: React.FC<{ dur: number; children: React.ReactNode; tone?: "lacquer" | "slate" | "paper"; at?: number; width?: number }> = ({ dur, children, tone = "lacquer", at = 8, width = 1180 }) => {
  const f = useCurrentFrame();
  const k = env(f, dur, at, 6);
  const bg = tone === "lacquer" ? "rgba(20,17,15,0.84)" : tone === "slate" ? "rgba(30,44,58,0.86)" : "rgba(242,232,213,0.93)";
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ width, padding: "44px 60px", background: bg, border: tone === "lacquer" ? `2px solid rgba(201,164,92,0.7)` : undefined, opacity: k, transform: `scale(${0.985 + 0.015 * k})`, boxShadow: "0 18px 60px rgba(0,0,0,0.45)" }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

/** Three same-size cards in date order; `lit` = index currently spoken (the others dim). */
export const ThreeDates: React.FC<{ dur: number; cards: { place: string; date: string; line: string; src: string; at: number }[]; lit: (t: number) => number }> = ({ dur, cards, lit }) => {
  const f = useCurrentFrame();
  const t = f / 30;
  const li = lit(t);
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
      <div style={{ display: "flex", gap: 36 }}>
        {cards.map((c, i) => {
          const k = ease(f, c.at * 30, c.at * 30 + 12) * (1 - ease(f, dur - 16, dur - 6));
          const on = i === li;
          return (
            <div key={i} style={{ width: 520, height: 440, padding: "36px 36px", boxSizing: "border-box", background: on ? "rgba(242,232,213,0.95)" : "rgba(242,232,213,0.55)", opacity: k, transform: `translateY(${(1 - k) * 16}px)`, boxShadow: "0 14px 40px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column" }}>
              <div style={{ fontFamily: fonts.typewriter, fontSize: 34, letterSpacing: 3, color: palette.ink }}>{c.place}</div>
              <div style={{ fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 3, color: palette.slate, marginTop: 6 }}>{c.date}</div>
              <div style={{ height: 2, background: palette.ink, opacity: 0.25, margin: "22px 0" }} />
              <div style={{ fontFamily: fonts.title, fontWeight: 700, fontSize: 38, lineHeight: 1.22, color: palette.ink, flex: 1 }}>{c.line}</div>
              <div style={{ fontFamily: fonts.body, fontSize: 19, color: "rgba(30,27,24,0.72)" }}>{c.src}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
