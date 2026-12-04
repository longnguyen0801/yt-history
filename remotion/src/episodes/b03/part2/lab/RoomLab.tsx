// b03 Part 2 lab · render one GenevaRoom shot alone (composition B03RoomLab, props.shot = component name, e.g. "RoomA").
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { QUALITY, QualityContext } from "../../../../components/battle3d/quality";
import { ROOM_SHOTS } from "../shotsRoom";

export const RoomLab: React.FC<{ shot?: string; quality?: "high" | "standard"; label?: boolean; dur?: number }> = ({ shot = "RoomA", quality = "standard", label, dur }) => {
  const { durationInFrames } = useVideoConfig();
  const C = ROOM_SHOTS[shot];
  if (!C)
    return (
      <AbsoluteFill style={{ background: "#223", color: "#ccc", fontSize: 50, justifyContent: "center", alignItems: "center" }}>
        unknown shot: {shot}
      </AbsoluteFill>
    );
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <C dur={dur ?? durationInFrames} label={label} />
    </QualityContext.Provider>
  );
};
export default RoomLab;
