// Lab for Part 1 pieces (stills before the full render): composition B03P1Lab, prop `shot`.
import React from "react";
import { AbsoluteFill } from "remotion";
import { MapValleyRing, MapNorthwest, MapRoute, MapSiege, MapJuly1954 } from "./maps";
import { ClipDurContext } from "../../../components/battle3d/quality";

export const B03P1Lab: React.FC<{ shot: string }> = ({ shot }) => {
  const dur = 300;
  const m: Record<string, React.ReactNode> = {
    ring: <MapValleyRing dur={dur} ringAt={2} />,
    nw: <MapNorthwest dur={dur} cues={{ nw: 1.5, laos: 4, hanoi: 5.5 }} />,
    route: <MapRoute dur={dur} c={{ start: 1, tq: 2.4, yb: 3.5, ll: 5.0, tg: 7.0, track: 8.0 }} />,
    siege: (
      <MapSiege dur={dur} trenchesAt={6} cues={[
        { t: 0, red: [], fall: [], date: "13 MARCH 1954" },
        { t: 1, red: ["beatrice"], fall: [], date: "13 MARCH 1954", labels: ["beatrice"] },
        { t: 3, red: ["gabrielle"], fall: ["beatrice"], date: "15 MARCH 1954", labels: ["gabrielle"] },
        { t: 5, red: ["d1", "d2", "e1"], fall: ["beatrice", "gabrielle", "am12"], date: "30 MARCH 1954", labels: ["dominique", "eliane"] },
      ]} />
    ),
    july: <MapJuly1954 dur={dur} zonesAt={0.5} redAt={3} />,
  };
  return (
    <ClipDurContext.Provider value={dur}>
      <AbsoluteFill style={{ background: "#000" }}>{m[shot] ?? null}</AbsoluteFill>
    </ClipDurContext.Provider>
  );
};
