// b03 Part 3 · two NEW night angles of Part 2's GenevaRoom set (camera defs of our own, R15): seg 58, "dated twenty-four hundred
// hours … signed during that night". Generic room, no people, no clock (the stopped-clock anecdote is dropped), no flags.
// Label: "3D illustration · generic room · not the real conference room" (Part 2's RoomTag).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Stage, CamKeys, Look } from "../../../components/battle3d/Stage";
import { GenevaRoom, roomLook, SEATS, seatPoint, LAMP } from "../part2/sets/genevaRoom";
import { RoomTag } from "../part2/shotsRoom";

type Def = { look: Partial<Look>; cam: CamKeys; lamp: number; squared?: boolean };
const NightShot: React.FC<{ dur: number; def: Def }> = ({ dur, def }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const k = Math.min(1, frame / Math.max(1, dur - 1));
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Stage look={roomLook("night", k, def.look)} cam={def.cam} dur={dur}>
        <GenevaRoom preset="night" t={frame / fps} k={k} opts={{ lamp: def.lamp, squared: def.squared }} />
      </Stage>
      <RoomTag dur={dur} />
    </AbsoluteFill>
  );
};
// N1: inside the U, table-top height, slow lateral slide down the empty table of the table toward the one lamp (light action: the lamp is the only source)
const N1: Def = {
  look: { focus: 5.5, aperture: 0.08, exposure: 8.5 },
  cam: { from: [-4.3, 1.05, 0.7], to: [-3.1, 1.02, 0.45], lookFrom: [LAMP.x, 0.9, LAMP.z], lookTo: [LAMP.x, 0.9, LAMP.z + 0.15], fov: 42, ease: "inout", sway: 0.12 },
  lamp: 1,
};
// N2: low close past an empty place, papers left on the table, the camera sinks to the paper edge (the set's pages carry unreadable line texture only, no real words: R9)
const P = seatPoint(SEATS[5], -0.3, 0.32);
const N2: Def = {
  look: { focus: 0.9, aperture: 0.3, exposure: 9.5, near: 0.02 },
  cam: { from: [P[0] + 0.55, 1.12, P[2] + 0.7], to: [P[0] + 0.42, 0.9, P[2] + 0.55], lookFrom: [P[0], 0.78, P[2]], lookTo: [P[0] - 0.02, 0.77, P[2] - 0.05], fov: 30, ease: "inout", sway: 0.06 },
  lamp: 1,
};
export const RoomNightP3a: React.FC<{ dur: number }> = ({ dur }) => <NightShot dur={dur} def={N1} />;
export const RoomNightP3b: React.FC<{ dur: number }> = ({ dur }) => <NightShot dur={dur} def={N2} />;
