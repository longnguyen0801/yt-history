import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { fonts, palette } from "../../components/brand/theme";

// YouTube thumbnail, episode 01 (1280x720). Pairs with the title
// "Vietnam 1973: The Man Who Refused the Nobel Peace Prize" (chosen 30/11/2026; scored with yt-package/title.py).
// Rules: real archive photos only (no AI likeness), no violence, one red element ("NO"), max 3 words.
// The 1973 table photo does not say who sits where, so it is never cropped to a single face.

const IMG = "episodes/01-le-duc-tho-nobel/img/";

export const Ep01Thumbnail: React.FC = () => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    {/* Left: the negotiating table, Paris, January 1973 */}
    <Img
      src={staticFile(IMG + "a01_wh_kissinger_tho_23jan1973.jpg")}
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        width: 860,
        height: 720,
        objectFit: "cover",
        objectPosition: "60% 50%",
        filter: "grayscale(1) contrast(1.2) brightness(0.8) sepia(0.15)",
      }}
    />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(14,12,10,0.2) 0%, rgba(14,12,10,0.35) 45%, rgba(14,12,10,0.95) 67%)" }} />
    {/* Right: the Nobel Peace Prize medal (1913 photograph, Library of Congress) */}
    <div
      style={{
        position: "absolute",
        right: 40,
        top: 70,
        width: 420,
        height: 420,
        borderRadius: "50%",
        overflow: "hidden",
        boxShadow: "0 0 0 6px rgba(201,164,92,0.85), 0 20px 60px rgba(0,0,0,0.7)",
      }}
    >
      <Img
        src={staticFile(IMG + "t01c_nobel_medal_crop.jpg")}
        style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scale(1.06)", filter: "contrast(1.05)" }}
      />
    </div>
    {/* Three words, "NO" is the only red element */}
    <div
      style={{
        position: "absolute",
        left: 48,
        bottom: 40,
        fontFamily: fonts.title,
        fontWeight: 900,
        fontSize: 178,
        lineHeight: 0.92,
        color: palette.paper,
        textShadow: "0 6px 30px rgba(0,0,0,0.9), 0 2px 4px rgba(0,0,0,0.9)",
        letterSpacing: -2,
      }}
    >
      HE SAID <span style={{ color: palette.red, WebkitTextStroke: "3px #F2E8D5" }}>NO</span>
    </div>
    <div style={{ position: "absolute", left: 52, top: 40, fontFamily: fonts.typewriter, fontSize: 40, letterSpacing: 8, color: palette.gold, textShadow: "0 2px 10px rgba(0,0,0,0.9)" }}>
      1973
    </div>
  </AbsoluteFill>
);
