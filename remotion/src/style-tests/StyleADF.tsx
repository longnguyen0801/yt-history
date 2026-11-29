import React from "react";
import { AbsoluteFill } from "remotion";
import { Paper } from "../components/brand/Paper";
import { ArchivePhotoSlot } from "../components/brand/ArchivePhotoSlot";
import { MockupBadge } from "../components/brand/MockupBadge";
import { fonts, palette } from "../components/brand/theme";

// Typewritten lines; a number = a redaction bar of that relative width.
const LINES: Array<string | number> = [
  "SUBJECT: PRIVATE MEETING, PARIS",
  0.92,
  "Present: the two chief negotiators and",
  0.55,
  0.8,
  "Discussion centred on the terms of a",
  0.7,
  0.98,
  "No public statement is to be made.",
  0.4,
];

// Style A + D + F: archive paper, a declassified-file page, a lacquer chapter card.
export const StyleADF: React.FC = () => {
  return (
    <AbsoluteFill>
      <Paper />

      {/* F: lacquer (sơn mài) chapter card */}
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          width: 640,
          background: `linear-gradient(160deg, #221A14 0%, ${palette.lacquer} 60%, #0A0807 100%)`,
          boxShadow: "12px 0 40px rgba(0,0,0,0.35)",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 36,
            border: `3px solid ${palette.gold}`,
            opacity: 0.85,
          }}
        />
        <div
          style={{
            position: "absolute",
            inset: 50,
            border: `1px solid ${palette.gold}`,
            opacity: 0.5,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 250,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: fonts.body,
            fontWeight: 600,
            fontSize: 26,
            letterSpacing: 10,
            color: palette.gold,
          }}
        >
          CHAPTER
        </div>
        <div
          style={{
            position: "absolute",
            top: 310,
            left: "50%",
            width: 170,
            height: 170,
            marginLeft: -85,
            borderRadius: "50%",
            backgroundColor: palette.gold,
            boxShadow: "inset 0 0 0 6px rgba(0,0,0,0.25)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: fonts.title,
            fontWeight: 900,
            fontSize: 92,
            color: palette.lacquer,
          }}
        >
          II
        </div>
        <div
          style={{
            position: "absolute",
            top: 540,
            left: 70,
            right: 70,
            textAlign: "center",
            fontFamily: fonts.title,
            fontWeight: 700,
            fontSize: 70,
            lineHeight: 1.08,
            color: "#F3E7CF",
          }}
        >
          The Secret Channel
        </div>
        <div
          style={{
            position: "absolute",
            top: 740,
            left: 0,
            right: 0,
            textAlign: "center",
            fontFamily: fonts.typewriter,
            fontSize: 32,
            letterSpacing: 6,
            color: palette.gold,
          }}
        >
          PARIS · 1972
        </div>
      </div>

      {/* D: declassified-style page (reconstruction, not a real document) */}
      <div
        style={{
          position: "absolute",
          left: 760,
          top: 120,
          width: 760,
          height: 860,
          backgroundColor: "#F7F0E1",
          boxShadow: "0 22px 50px rgba(30,20,5,0.35)",
          transform: "rotate(1.2deg)",
          padding: "70px 70px",
          boxSizing: "border-box",
        }}
      >
        {LINES.map((line, i) =>
          typeof line === "string" ? (
            <div
              key={i}
              style={{
                fontFamily: fonts.typewriter,
                fontSize: 31,
                color: palette.ink,
                height: 62,
                lineHeight: "62px",
              }}
            >
              {line}
            </div>
          ) : (
            <div key={i} style={{ height: 62, display: "flex", alignItems: "center" }}>
              <div
                style={{ width: `${line * 100}%`, height: 34, backgroundColor: palette.ink }}
              />
            </div>
          ),
        )}
        <div
          style={{
            position: "absolute",
            top: 22,
            left: 70,
            fontFamily: fonts.body,
            fontSize: 20,
            color: "rgba(30,27,24,0.65)",
          }}
        >
          Reconstruction for illustration, not a real document.
        </div>
        {/* the ONE red element on the page */}
        <div
          style={{
            position: "absolute",
            top: 715,
            left: 90,
            padding: "10px 26px",
            border: `7px solid ${palette.red}`,
            color: palette.red,
            fontFamily: fonts.body,
            fontWeight: 600,
            fontSize: 64,
            letterSpacing: 8,
            transform: "rotate(-14deg)",
            opacity: 0.82,
          }}
        >
          SECRET
        </div>
      </div>

      <ArchivePhotoSlot
        width={420}
        height={300}
        rotate={4}
        caption="Archive photo, source TBD"
        style={{ left: 1430, top: 600 }}
      />

      <MockupBadge label="STYLE A+D+F · MOCKUP" />
    </AbsoluteFill>
  );
};
