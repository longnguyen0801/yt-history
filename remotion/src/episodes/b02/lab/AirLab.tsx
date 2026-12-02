// Dispatcher for the b02 air-asset labs. Each Lab*.tsx is owned by one builder; do not edit the others.
import React from "react";
import { LabB52 } from "./LabB52";
import { LabFighters } from "./LabFighters";
import { LabSam } from "./LabSam";
import { LabSky } from "./LabSky";
export type AirLabProps = { part: "b52" | "fighters" | "sam" | "sky"; shot?: string; quality?: "high" | "standard" };
export const AirLab: React.FC<AirLabProps> = ({ part, ...p }) =>
  part === "b52" ? <LabB52 {...p} /> : part === "fighters" ? <LabFighters {...p} /> : part === "sam" ? <LabSam {...p} /> : <LabSky {...p} />;
