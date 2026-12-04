// b03 Part 3 lab: one shot at a time for still/sequence checks. Composition `B03P3Lab`, prop `shot`.
import React from "react";
import { AbsoluteFill } from "remotion";
import { QUALITY, QualityContext, QualityName, ClipDurContext } from "../../../components/battle3d/quality";
import { RiverDescent } from "./river3d";
import { P3_SHOTS } from "./shots";

export const B03P3Lab: React.FC<{ shot: string; quality: QualityName; dur: number }> = ({ shot, quality, dur }) => {
  const def = P3_SHOTS[shot];
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <ClipDurContext.Provider value={dur}>
        <AbsoluteFill style={{ background: "#000" }}>{def ? <def.C dur={dur} /> : <RiverDescent dur={dur} />}</AbsoluteFill>
      </ClipDurContext.Provider>
    </QualityContext.Provider>
  );
};
