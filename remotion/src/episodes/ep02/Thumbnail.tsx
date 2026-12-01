import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { fonts, palette } from "../../components/brand/theme";

// YouTube thumbnails, episode 02 (1280x720): three title + thumbnail pairs for YouTube "Test & compare".
//   A  "Vietnam 1973: The Only Woman at the Paris Peace Table"   + "2 SIDES OR 4?"
//   B  "Vietnam 1973: Who Was Madame Binh Really Speaking For?"  + "THE ONLY WOMAN"
//   C  "Vietnam 1973: Four Signatures, Two Pages, One Woman"     + "NOT RECOGNIZED"
// Rules (CLAUDE.md): real archive photos only (no AI likeness), no violence, ONE red element, max 3 words.
// Face: Nguyễn Thị Bình, Bucharest 1971 (a08, attribution required: The National Museum of Romanian History),
// cropped to her side of the frame only (she stands on the left of the original).

const IMG = "episodes/02-nguyen-thi-binh/img/";
const BINH = IMG + "a08_mnir_binh_ceausescu_1971.jpg";

const Face: React.FC<{ left: number; width: number; zoom?: number; fade?: "right" | "left" }> = ({ left, width, zoom = 1, fade = "right" }) => (
  <div style={{ position: "absolute", left, top: 0, width, height: 720, overflow: "hidden" }}>
    <Img
      src={staticFile(BINH)}
      style={{
        position: "absolute",
        height: 720 * zoom,
        width: "auto",
        left: 0,
        top: 0,
        // the original is 1024x650; she occupies roughly the left 40%
        transform: `translateX(-${2 * zoom}%)`,
        filter: "grayscale(1) contrast(1.18) brightness(1.02) sepia(0.12)",
      }}
    />
    <div
      style={{
        position: "absolute",
        inset: 0,
        background:
          fade === "right"
            ? "linear-gradient(90deg, rgba(20,17,15,0) 55%, rgba(20,17,15,0.92) 100%)"
            : "linear-gradient(270deg, rgba(20,17,15,0) 55%, rgba(20,17,15,0.92) 100%)",
      }}
    />
  </div>
);

// No date/place label on the thumbnail: the face photo is Bucharest 1971, so "PARIS · 1973" would mislabel it
// (CLAUDE.md: never put an event's place/date on a photo taken elsewhere). The title carries "Vietnam 1973".
const Year: React.FC<{ right?: boolean }> = ({ right }) => (
  <div
    style={{
      position: "absolute",
      [right ? "right" : "left"]: 44,
      top: 36,
      fontFamily: fonts.typewriter,
      fontSize: 42,
      letterSpacing: 8,
      color: palette.gold,
      textShadow: "0 2px 10px rgba(0,0,0,0.9)",
    }}
  >
    PARIS · 1973
  </div>
);

const Words: React.FC<{ children: React.ReactNode; right: number; size: number; top?: number; align?: "right" | "left" }> = ({ children, right, size, top = 200, align = "right" }) => (
  <div
    style={{
      position: "absolute",
      right,
      top,
      width: 720,
      textAlign: align,
      fontFamily: fonts.title,
      fontWeight: 900,
      fontSize: size,
      lineHeight: 0.95,
      color: palette.paper,
      letterSpacing: -2,
      textShadow: "0 6px 30px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.9)",
    }}
  >
    {children}
  </div>
);

const Red: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ color: palette.red, WebkitTextStroke: `3px ${palette.paper}` }}>{children}</span>
);

// A: the episode's spine question. Four seats around a round table, the "4?" is the one red element.
export const Ep02ThumbA: React.FC = () => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    <Face left={0} width={560} zoom={1.05} />
    <svg width={1280} height={720} style={{ position: "absolute" }}>
      <circle cx={930} cy={520} r={110} fill="none" stroke={palette.gold} strokeWidth={6} />
      {[
        [930, 380],
        [930, 660],
        [790, 520],
        [1070, 520],
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={26} fill={palette.paper} opacity={0.92} />
      ))}
    </svg>
    <Words right={50} size={150} top={70}>
      2 SIDES
      <br />
      OR <Red>4?</Red>
    </Words>
  </AbsoluteFill>
);

// B: "THE ONLY WOMAN", a tighter face, "ONLY" is the red element.
export const Ep02ThumbB: React.FC = () => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    <Face left={0} width={640} zoom={1.35} />
    <Words right={46} size={158} top={150}>
      THE
      <br />
      <Red>ONLY</Red>
      <br />
      WOMAN
    </Words>
  </AbsoluteFill>
);

// C: "NOT RECOGNIZED", her signature on the 1973 agreement (a06) under the words, "NOT" is the red element.
export const Ep02ThumbC: React.FC = () => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    <Face left={0} width={560} zoom={1.05} />
    <div
      style={{
        position: "absolute",
        right: 60,
        bottom: 70,
        width: 600,
        padding: 14,
        background: "#FBF7EE",
        transform: "rotate(-2deg)",
        boxShadow: "0 20px 50px rgba(0,0,0,0.7)",
      }}
    >
      <Img src={staticFile(IMG + "a06_signature_binh_1973.jpg")} style={{ width: "100%", display: "block", filter: "grayscale(1) contrast(1.25)" }} />
    </div>
    <Words right={40} size={112} top={90}>
      <Red>NOT</Red>
      <br />
      RECOGNIZED
    </Words>
  </AbsoluteFill>
);
