// b03 Part 3 "The line" + Ending (segments 57–84, 4:10): composition B03Part3.
// Picture: cut list in cuts.ts (from episodes/b03-geneva-1954/shots-p3.md), each cut = [shot id, start s]; a cut runs until the
// next one. Narration: ONE recorded file narration-57-84.mp3 starting at frame 0 (timeline-57-84.json is on the same clock).
// Sound: sound.tsx (beds + accents, ducked under the voice; music bed −18 dB under narration).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { ClipDurContext, QUALITY, QualityContext, QualityName } from "../../../components/battle3d/quality";
import { fonts } from "../../../components/brand/theme";
import { P3_SHOTS } from "./shots";
import { layoutP3, TOTAL_P3 } from "./cuts";
import { P3Sound, voiceK } from "./sound";
import { ToneCtx, toneMap } from "./shotsP3";
import { CUTS } from "./cuts";
const TONE = toneMap(CUTS.map((c) => c.id));

/** "3D reconstruction" label for the first ~3.5 s of each 3D shot (CLAUDE.md; owner 2/12/2026). */
const ReconTag: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, 14, 92, 106], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", zIndex: 20, right: 44, bottom: 34, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      {text}
    </div>
  );
};
const TAGS = { terrain: "3D reconstruction · terrain: Copernicus DEM (present day) · not to scale", scale: "3D reconstruction · not to scale", figures: "3D reconstruction · generic figures · not to scale" } as const;

export const B03Part3: React.FC<{ quality: QualityName; only?: string }> = ({ quality, only }) => {
  const frame = useCurrentFrame();
  const segs = layoutP3(30);
  const black = interpolate(frame, [0, 1, TOTAL_P3 - 16, TOTAL_P3], [0, 0, 0, 1], // no fade from black at the start (join with Part 2)
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shown = segs.filter((s) => !only || s.id === only);
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#000", fontFamily: fonts.body }}>
        {shown.map((s) => {
          const def = P3_SHOTS[s.id];
          if (!def) return null;
          return (
            <Sequence key={s.id + s.from} from={only ? 0 : s.from} durationInFrames={s.dur + (s.overlap ?? 0)} name={s.id}>
              <AbsoluteFill style={{ opacity: s.fadeIn ? interpolate(frame - s.from, [0, s.fadeIn], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) : 1 }}>
                <ClipDurContext.Provider value={s.dur}>
                  <ToneCtx.Provider value={TONE[s.id] ?? "D"}>
                    {/* every shot's clock starts 1 frame in: WarRoomMap is fully transparent on its own frame 0 (black blink at each
                        cut; Part 1 fix 16cde5c). Harmless for 3D/photo shots (1 frame = 33 ms). */}
                    <Sequence from={-1} layout="none">
                      <def.C dur={s.dur + 1} />
                    </Sequence>
                  </ToneCtx.Provider>
                </ClipDurContext.Provider>
                {def.tag ? <ReconTag text={TAGS[def.tag]} /> : null}
              </AbsoluteFill>
            </Sequence>
          );
        })}
        {!only ? <Audio src={staticFile("episodes/b03-geneva-1954/narration-57-84.mp3")} /> : null}
        {!only ? <P3Sound segs={segs} voice={voiceK} /> : null}
        {only ? null : <AbsoluteFill style={{ background: "#000", opacity: black, zIndex: 40 }} />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
