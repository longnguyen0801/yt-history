// b03 Part 2 lab: the three CoastLine shots alone (props.shot = CoastT18 | CoastT13 | CoastT16), for stills and 12-frame runs.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { QUALITY, QualityContext, QualityName } from "../../../../components/battle3d/quality";
import { CoastT13, CoastT16, CoastT18 } from "../shotsCoast";

export const CoastLab: React.FC<{ shot: string; quality?: QualityName }> = ({ shot, quality = "standard" }) => {
  const { durationInFrames } = useVideoConfig();
  const S = shot === "CoastT13" ? CoastT13 : shot === "CoastT16" ? CoastT16 : CoastT18;
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill>
        <S dur={durationInFrames} />
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
export default CoastLab;
