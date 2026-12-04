// b03 Part 3 map shots. Times are seconds from the start of each shot; cues come from timeline-57-84.json word times
// (part-absolute second − shot start). Directions said in the narration: "follows a river inland" (west, from the mouth at
// Cửa Tùng), "due west from a village, Bồ Hồ Sư, to the border with Laos" (W13/N31, annex I(a)).
import React from "react";
import { LineMap, L13, L17, L18, DEMARCATION, DEMARCATION_RIVER, BO_HO_SU, LAO_BORDER_AT_BHS, CUA_TUNG, FOOT_CLOSE, FOOT_WIDE } from "./lineMap";
import type { LegendRow } from "../../../components/battle3d/map/warRoomMap";

const LEG_LINE: LegendRow[] = [
  { kind: "red", text: "Provisional military demarcation line, 1954" },
  { kind: "faint", text: "17th parallel" },
];

/** seg 64 (52.88–68.34): the final line between the 13th and 18th, close to the 17th; then along the river inland and due west
 *  to Laos. Shot start = 52.6 s. Word cues (rel.): "seventeenth" 1.56, "does not give a parallel" 5.0–5.7, "river inland" 7.7,
 *  "due west" 9.85, "Bồ Hồ Sư" 11.8, "Laos" 14.1. */
/** `part`: "all" (one continuous dive, lab), "wide" (0–6.8 s: Indochina, the line close to the 17th) or "close" (a CUT at 6.8 s to the
 *  DMZ close-up; the clip clock continues, so place it with <Sequence from={-204}>). Coordinator 4/12: the wide→close change is a cut. */
export const ShotFinalLine: React.FC<{ dur: number; part?: "all" | "wide" | "close" }> = ({ dur, part = "all" }) => (
  <LineMap
    dur={dur}
    cam={
      part === "wide"
        ? [{ t: 0, lon: 107.9, lat: 15.5, span: 15.5 }, { t: 6.8, lon: 107.5, lat: 15.85, span: 12.5 }]
        : part === "close"
          ? [{ t: 0, lon: 107.02, lat: 16.98, span: 0.75 }, { t: 6.8, lon: 107.02, lat: 16.98, span: 0.75 }, { t: 15.8, lon: 106.78, lat: 16.95, span: 0.85 }]
          : [{ t: 0, lon: 107.9, lat: 15.5, span: 15.5 }, { t: 6.2, lon: 107.6, lat: 15.75, span: 13.5 }, { t: 8.4, lon: 106.93, lat: 16.97, span: 0.9 }, { t: 15.5, lon: 106.78, lat: 16.95, span: 0.82 }]
    }
    push={0}
    tilt={part === "wide" ? 10 : 0}
    legend={LEG_LINE}
    footer={FOOT_CLOSE}
    lines={[
      { pts: L17, style: "faint", dash: true, fadeIn: [1.4, 2.0], label: { text: "17°N", at: [L17[1][0] + 0.02, 17], t0: 1.6, anchor: "end", dy: -10, size: 24 } },
      { pts: L18, style: "gold", dash: true, out: part === "close" ? [0, 0.01] : [6.6, 7.4], label: { text: "18°N", at: [L18[0][0] + 0.25, 18], t0: 0, anchor: "start", dy: 8, size: 24 } },
      { pts: L13, style: "gold", dash: true, out: part === "close" ? [0, 0.01] : [6.6, 7.4], label: { text: "13°N", at: [L13[0][0] + 0.25, 13], t0: 0, anchor: "start", dy: 8, size: 24 } },
      // wide: the whole line appears close to the 17th
      ...(part === "close" ? [] : [{ pts: DEMARCATION, style: "red" as const, t0: 1.4, t1: 2.1, out: (part === "wide" ? [9, 10] : [6.4, 7.0]) as [number, number] }]),
      // close: drawn again from the mouth, up the river inland, then due west to the Lao border
      { pts: DEMARCATION_RIVER, style: "red", t0: 7.0, t1: 11.6 },
      { pts: [BO_HO_SU, LAO_BORDER_AT_BHS], style: "red", t0: 12.0, t1: 14.0 },
    ]}
    markers={[
      { at: CUA_TUNG, kind: "dot", label: "Cửa Tùng", sub: "river mouth", t0: 7.2, dx: 18, dy: -16 },
      { at: BO_HO_SU, kind: "dot", label: "Bồ Hồ Sư", sub: "position approximate", t0: 11.8, dx: 16, dy: -18 },
    ]}
    labels={[
      { at: [106.98, 16.915], text: "Bến Hải river", italic: true, t0: 8.2, size: 24 },
      { at: [106.44, 16.82], text: "LAOS", t0: 12.6, size: 26, anchor: "end", caps: true },
      { at: [106.6, 16.66], text: "VIETNAM", t0: 12.6, size: 22, caps: true },
      { at: [106.62, 17.12], text: "North: People's Army of Vietnam", t0: 8.6, t1: 13.0, size: 22 },
      { at: [106.62, 16.78], text: "South: French Union forces", t0: 8.6, t1: 13.0, size: 22 },
    ]}
  />
);
/** footer used on wide line maps (no local relief) */
export const FOOT = { FOOT_CLOSE, FOOT_WIDE };
