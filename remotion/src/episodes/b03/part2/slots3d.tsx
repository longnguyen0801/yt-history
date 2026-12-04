// Slots for the 3D shots built by the set builders (shotsRoom / shotsCoast / shotsR19). Until a builder delivers, a labelled
// placeholder renders so the cut can be timed. Swap each slot to the real import when it lands.
import React from "react";
import * as Room from "./shotsRoom";
import * as Coast from "./shotsCoast";
import * as R19 from "./shotsR19";
type C = React.FC<{ dur: number; label?: boolean }>;
export const S3D: Record<string, C> = {
  RoomA: Room.RoomA, RoomB: Room.RoomB, RoomA2: Room.RoomA2, RoomC: Room.RoomC, RoomD: Room.RoomD, RoomG: Room.RoomG,
  RoomH: Room.RoomH, RoomE: Room.RoomE, RoomF: Room.RoomF, RoomI: Room.RoomI,
  CoastT18: Coast.CoastT18, CoastT13: Coast.CoastT13, CoastT16: Coast.CoastT16,
  R19Wide: R19.R19Wide, R19Side: R19.R19Side, R19Slope: R19.R19Slope, R19Turn: R19.R19Turn, R19Ambush: R19.R19Ambush,
};
