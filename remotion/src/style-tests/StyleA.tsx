import React from "react";
import { AbsoluteFill } from "remotion";
import { Paper } from "../components/brand/Paper";
import { ArchivePhotoSlot } from "../components/brand/ArchivePhotoSlot";
import { MockupBadge } from "../components/brand/MockupBadge";
import { fonts, palette } from "../components/brand/theme";

// Style A: "Archive file" — cream paper, B&W archive photo, one red accent.
export const StyleA: React.FC = () => {
  return (
    <AbsoluteFill>
      <Paper />
      <MockupBadge label="STYLE A · ARCHIVE FILE · MOCKUP" />

      <ArchivePhotoSlot
        width={760}
        height={520}
        rotate={-2.5}
        caption="Paris, 1972. Source: [to be filled from assets.csv]"
        style={{ left: 1010, top: 210 }}
      />

      <div style={{ position: "absolute", left: 140, top: 300, width: 800 }}>
        <div
          style={{
            fontFamily: fonts.typewriter,
            fontSize: 40,
            color: palette.ink,
            letterSpacing: 6,
          }}
        >
          PARIS · 1972
        </div>
        <div
          style={{
            fontFamily: fonts.title,
            fontWeight: 900,
            fontSize: 128,
            lineHeight: 1.02,
            color: palette.ink,
            marginTop: 24,
          }}
        >
          The Secret
          <br />
          Channel
        </div>
        <div style={{ width: 220, height: 10, backgroundColor: palette.red, marginTop: 34 }} />
        <div
          style={{
            fontFamily: fonts.body,
            fontSize: 34,
            lineHeight: 1.45,
            color: palette.ink,
            marginTop: 34,
            width: 700,
          }}
        >
          Away from the official talks, two men negotiated in private.
        </div>
      </div>
    </AbsoluteFill>
  );
};
