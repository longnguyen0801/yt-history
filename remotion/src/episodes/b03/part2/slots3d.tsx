// Slots for the 3D shots built by the set builders (shotsRoom / shotsCoast / shotsR19). Until a builder delivers, a labelled
// placeholder renders so the cut can be timed. Swap each slot to the real import when it lands.
import React from "react";
import { AbsoluteFill } from "remotion";
type C = React.FC<{ dur: number; label?: boolean }>;
const ph = (name: string): C => () => (
  <AbsoluteFill style={{ background: "#3a3d42", color: "#ddd", fontSize: 60, fontFamily: "monospace", justifyContent: "center", alignItems: "center" }}>★ {name}</AbsoluteFill>
);
export const S3D: Record<string, C> = {
  RoomA: ph("RoomA"), RoomB: ph("RoomB"), RoomA2: ph("RoomA2"), RoomC: ph("RoomC"), RoomD: ph("RoomD"), RoomG: ph("RoomG"),
  RoomH: ph("RoomH"), RoomE: ph("RoomE"), RoomF: ph("RoomF"), RoomI: ph("RoomI"),
  CoastT18: ph("CoastT18"), CoastT13: ph("CoastT13"), CoastT16: ph("CoastT16"),
  R19Wide: ph("R19Wide"), R19Side: ph("R19Side"), R19Slope: ph("R19Slope"), R19Turn: ph("R19Turn"), R19Ambush: ph("R19Ambush"),
};
