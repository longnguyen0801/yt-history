// Composition B03P1Shot: one 3D shot by id at a given length, for stills and 12-frame runs (builders' lab).
//   npx remotion still out/bundle B03P1Shot out/x.png --frame=40 --props='{"id":"p1-gunBreech","dur":77,"quality":"standard"}'
import React from "react";
import { AbsoluteFill } from "remotion";
import { QUALITY, QualityContext, ClipDurContext, type QualityName } from "../../../components/battle3d/quality";
import { SHOTS_3D } from "./shots";

export const B03P1Shot: React.FC<{ id: string; dur: number; quality: QualityName }> = ({ id, dur, quality }) => {
  const s = SHOTS_3D[id];
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <ClipDurContext.Provider value={dur}>
        <AbsoluteFill style={{ background: "#000" }}>{s ? <s.C dur={dur} /> : null}</AbsoluteFill>
      </ClipDurContext.Provider>
    </QualityContext.Provider>
  );
};
