// b03 Part 2 lab: render any Part 2 shot alone (props.shot) for stills and 12-frame runs.
import React from "react";
import { AbsoluteFill } from "remotion";
import { LineMap, PLACES } from "./lineMap";

export const P2Lab: React.FC<{ shot: string }> = ({ shot }) => {
  if (shot === "parallels")
    return (
      <AbsoluteFill>
        <LineMap
          dur={600}
          lines={[
            { lat: 18, t0: 1, tone: "ink", label: "18°N" },
            { lat: 13, t0: 4, tone: "red", label: "13°N" },
          ]}
          coastPins={[
            { at: PLACES.deoNgang, text: "Ngang pass", t0: 2.4 },
            { at: PLACES.tuyHoa, text: "Tuy Hòa", t0: 5.4 },
          ]}
          measure={{ t0: 7, text: "our calculation" }}
          legend={[{ kind: "line", text: "French position, end of June" }, { kind: "red", text: "Viet Minh position, end of June" }]}
          date="END OF JUNE 1954"
        />
      </AbsoluteFill>
    );
  return <AbsoluteFill style={{ background: "#333" }} />;
};
