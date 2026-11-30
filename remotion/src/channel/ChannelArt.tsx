import React from "react";
import { AbsoluteFill, Img, staticFile } from "remotion";
import { fonts, palette } from "../components/brand/theme";

// Channel art for "The Weaker Hand". Style F (lacquer: black, gold border) from CLAUDE.md, used for logo and cards.
// One red element at most. Banner text stays inside YouTube's safe area (1546x423, centred) so it survives
// the phone crop.

const lacquerBg = `radial-gradient(ellipse at 50% 40%, #241d18 0%, ${palette.lacquer} 70%)`;

// 800x800 profile picture. YouTube shows it as a circle, down to ~32px, so: one mark, high contrast.
export const ChannelAvatar: React.FC = () => (
  <AbsoluteFill style={{ background: lacquerBg, justifyContent: "center", alignItems: "center" }}>
    <div
      style={{
        width: 680,
        height: 680,
        borderRadius: "50%",
        border: `10px solid ${palette.gold}`,
        boxShadow: `inset 0 0 0 14px ${palette.lacquer}, inset 0 0 0 18px rgba(201,164,92,0.55)`,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 400, lineHeight: 0.9, color: palette.gold, letterSpacing: -10, marginTop: -20 }}>W</div>
      <div style={{ width: 210, height: 14, background: palette.red, marginTop: 26 }} />
    </div>
  </AbsoluteFill>
);

// 2560x1440 banner. Safe area (all devices): 1546x423 centred = x 507..2053, y 508..931.
export const ChannelBanner: React.FC = () => (
  <AbsoluteFill style={{ background: palette.lacquer }}>
    {/* archive texture: the 1973 Paris table and the Nobel medal, dark, as a backdrop only */}
    <Img
      src={staticFile("episodes/01-le-duc-tho-nobel/img/a01_wh_kissinger_tho_23jan1973.jpg")}
      style={{ position: "absolute", left: 0, top: 0, width: 1500, height: 1440, objectFit: "cover", filter: "grayscale(1) contrast(1.1) brightness(0.32) sepia(0.3)" }}
    />
    <Img
      src={staticFile("episodes/01-le-duc-tho-nobel/img/t01c_nobel_medal_crop.jpg")}
      style={{ position: "absolute", right: 120, top: 420, width: 600, height: 600, borderRadius: "50%", objectFit: "cover", opacity: 0.35, filter: "grayscale(1) sepia(0.6) brightness(0.9)" }}
    />
    <AbsoluteFill style={{ background: "linear-gradient(90deg, rgba(20,17,15,0.25) 0%, rgba(20,17,15,0.92) 35%, rgba(20,17,15,0.92) 72%, rgba(20,17,15,0.4) 100%)" }} />
    {/* gold frame lines inside the safe area */}
    <div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423, border: `3px solid rgba(201,164,92,0.75)`, boxSizing: "border-box" }} />
    <div style={{ position: "absolute", left: 507, top: 508, width: 1546, height: 423, display: "flex", flexDirection: "column", justifyContent: "center", alignItems: "center" }}>
      <div style={{ fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 10, color: palette.gold }}>HISTORY · DIPLOMACY · VIETNAM AND THE WORLD</div>
      <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 140, lineHeight: 1.0, color: palette.paper, marginTop: 10, letterSpacing: -2 }}>
        The Weaker Hand
      </div>
      <div style={{ width: 160, height: 7, background: palette.red, marginTop: 14 }} />
      <div style={{ fontFamily: fonts.title, fontStyle: "italic", fontWeight: 400, fontSize: 42, color: palette.paper, opacity: 0.9, marginTop: 18, whiteSpace: "nowrap" }}>
        How small nations negotiate with superpowers, and sometimes win.
      </div>
    </div>
  </AbsoluteFill>
);
