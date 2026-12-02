// Dev composition: render one shot from INTERIOR_SHOTS / NIGHT_SHOTS alone (stills and test clips).
import React from "react";
import { AbsoluteFill } from "remotion";
import { QUALITY, QualityContext } from "../../../components/battle3d/quality";
import { INTERIOR_SHOTS } from "./ShotsInterior";
import { NIGHT_SHOTS } from "./ShotsNight";
import { CHECK_SHOTS } from "./ShotsCheck";

const ALL = () => ({ ...INTERIOR_SHOTS, ...NIGHT_SHOTS, ...CHECK_SHOTS });

export const DevShots: React.FC<{ id: string; quality?: "high" | "standard" }> = ({ id, quality = "standard" }) => {
  const s = ALL()[id];
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#111" }}>{s ? <s.C dur={s.dur} /> : <div style={{ color: "#fff", fontSize: 40 }}>no shot "{id}"</div>}</AbsoluteFill>
    </QualityContext.Provider>
  );
};
