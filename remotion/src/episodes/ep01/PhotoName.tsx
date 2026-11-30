import React from "react";
import { AbsoluteFill } from "remotion";
import { Paper } from "../../components/brand/Paper";
import { ArchivePhotoSlot } from "../../components/brand/ArchivePhotoSlot";
import { NameCard } from "../../components/text/NameCard";
import { SlowZoom } from "../../components/scene/Fade";

// Archive photo slot (real photo goes here once licensed) + name card.
export const PhotoName: React.FC<{
  name: string;
  pronunciation?: string;
  role?: string;
  underline?: boolean;
  caption: string;
}> = ({ name, pronunciation, role, underline, caption }) => (
  <AbsoluteFill>
    <Paper />
    <SlowZoom>
      <ArchivePhotoSlot width={760} height={540} rotate={-2} caption={caption} style={{ left: 1010, top: 210 }} />
    </SlowZoom>
    <div style={{ position: "absolute", left: 150, top: 360, width: 800 }}>
      <NameCard name={name} pronunciation={pronunciation} role={role} underline={underline} />
    </div>
  </AbsoluteFill>
);
