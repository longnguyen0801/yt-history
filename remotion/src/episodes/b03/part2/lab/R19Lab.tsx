// b03 Part 2 lab: the Route 19 ambush shots alone (props.shot), for stills and 12-frame runs. Quality via props.quality.
import React from "react";
import { AbsoluteFill } from "remotion";
import { QUALITY, QualityContext, QualityName } from "../../../../components/battle3d/quality";
import { R19_SHOTS } from "../shotsR19";
import { GrassOff } from "../r19/grass";

export const R19Lab: React.FC<{ shot: string; quality?: QualityName; noGrass?: boolean }> = ({ shot, quality = "standard", noGrass = false }) => {
  const S = R19_SHOTS[shot];
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <GrassOff.Provider value={noGrass}>
        <AbsoluteFill style={{ background: "#222" }}>{S ? <S.C dur={S.dur} /> : null}</AbsoluteFill>
      </GrassOff.Provider>
    </QualityContext.Provider>
  );
};
export default R19Lab;
