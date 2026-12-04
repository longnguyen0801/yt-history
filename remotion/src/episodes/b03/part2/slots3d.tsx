// Slots for the 3D shots built by the set builders (shotsRoom / shotsCoast / shotsR19). Until a builder delivers, a labelled
// placeholder renders so the cut can be timed. Swap each slot to the real import when it lands.
import React from "react";
import { AbsoluteFill } from "remotion";
import * as Room from "./shotsRoom";
import * as Coast from "./shotsCoast";
type C = React.FC<{ dur: number; label?: boolean }>;
const ph = (name: string): C => () => (
  <AbsoluteFill style={{ background: "#3a3d42", color: "#ddd", fontSize: 60, fontFamily: "monospace", justifyContent: "center", alignItems: "center" }}>★ {name}</AbsoluteFill>
);
export const S3D: Record<string, C> = {
  RoomA: Room.RoomA, RoomB: Room.RoomB, RoomA2: Room.RoomA2, RoomC: Room.RoomC, RoomD: Room.RoomD, RoomG: Room.RoomG,
  RoomH: Room.RoomH, RoomE: Room.RoomE, RoomF: Room.RoomF, RoomI: Room.RoomI,
  CoastT18: Coast.CoastT18, CoastT13: Coast.CoastT13, CoastT16: Coast.CoastT16,
  R19Wide: ph("R19Wide"), R19Side: ph("R19Side"), R19Slope: ph("R19Slope"), R19Turn: ph("R19Turn"), R19Ambush: ph("R19Ambush"),
};
