// Vertical Short (1080×1920) cut from episode b02 "Vietnam 1972: What Did the Christmas Bombing Change?" (youtu.be/Hh1IkVNBaI4):
// Part 2, script lines 19–25 (the first SA-2 of night one, 7:44 p.m.), ONE contiguous span of the long video. Same recorded
// narration, same SFX mix, same shots and cuts: the Part 2 composition itself is rendered into the 9:16 canvas (each 3D shot
// re-renders at the vertical aspect, so nothing is cropped out of a 16:9 frame), with the 16:9 corner overlays replaced by
// Short-safe ones. No casualties in this span. See episodes/b02-hanoi-1972/shorts.md.
import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { staticFile } from "remotion";
import { fonts, palette } from "../../../components/brand/theme";
import { Fade } from "../../../components/scene/Fade";
import { SAFE_TOP, RIGHT_RAIL, ShortEndCard } from "../../ep01/ShortsKit";
import { B02Part2 } from "../part2/Part2";
import { layout, CutPlan } from "../part2/script";

export const B02_TITLE = "Vietnam 1972: What Did the Christmas Bombing Change?";
const FIRST = 19, LAST = 25;
const END = 3 * 30;
const XF = 12;
/** Short-only cut changes (pacing in a 45 s frame, measured with tools/pacing_check.py). */
// Lines 22–23: the deck punch, then the missile above the cloud in the dark (climbWide), then the bomber it climbs toward, from below: two cloud-deck shots 10 s apart read as the same picture in a 45 s frame.
export const SHORT1_PLAN: CutPlan = {
  "21": [["fanSong", 6.0], ["launch-near", 99]], // the battalion's guidance radar, then the launch as "leaves its rail" is spoken
  "22": [["deckPunch", 3.0], ["climbWide", 99]],
  "23": [["cellBelow", 99]], // the target: the bomber from below (hitApproach reads empty in 9:16)
};

export const b02Short1Window = () => {
  const { lines } = layout(30);
  const a = lines.find((l) => l.n === FIRST)!, b = lines.find((l) => l.n === LAST)!;
  return { from: a.from, to: b.from + b.dur };
};
export const b02Short1Frames = () => {
  const w = b02Short1Window();
  return w.to - w.from + END;
};

const shadow = "0 2px 10px rgba(0,0,0,0.85), 0 0 24px rgba(0,0,0,0.5)";
/** Top-of-frame kicker + the 3D label (first 4 s), inside the Shorts safe area. */
const Kicker: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [6, 20], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const lab = interpolate(f, [6, 20, 110, 130], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", left: 64, right: RIGHT_RAIL, top: SAFE_TOP, fontFamily: fonts.body, color: palette.paper, textShadow: shadow }}>
      <div style={{ fontWeight: 600, fontSize: 36, letterSpacing: 6, opacity: k }}>HANOI · 18 DEC 1972</div>
      <div style={{ fontSize: 24, opacity: 0.85 * lab, marginTop: 10 }}>3D reconstruction · not to scale</div>
    </div>
  );
};

export const B02Short1: React.FC<{ quality?: "high" | "standard" }> = ({ quality = "high" }) => {
  const w = b02Short1Window();
  const len = w.to - w.from;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <Sequence durationInFrames={len} name="Part 2 · lines 19–25">
        <Sequence from={-w.from} layout="none">
          <B02Part2 quality={quality} vertical plan={SHORT1_PLAN} />
        </Sequence>
      </Sequence>
      <Sequence durationInFrames={len} name="kicker" layout="none">
        <Kicker />
      </Sequence>
      <Sequence from={len - XF} name="End card">
        <Fade inFrames={XF} outFrames={0}>
          <ShortEndCard title={B02_TITLE} />
        </Fade>
      </Sequence>
      {/* a quiet tail of the long video's wind bed under the end card (no voice) */}
      <Sequence from={len - XF} layout="none">
        <Audio src={staticFile("battle3d/audio/air_wind.wav")} volume={(f: number) => 0.25 * Math.min(1, f / 10) * Math.min(1, (END + XF - f) / 20)} />
      </Sequence>
    </AbsoluteFill>
  );
};
