import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Fade } from "../../components/scene/Fade";
import { SegmentTiming } from "../../components/scene/SpokenTiming";
import { BigFact } from "../../components/text/BigFact";
import { EP02_SCENES } from "./scenes";

// Episode 02 draft ("The Only Woman at the Table"). Timing comes from timeline.json made by tools/narration.py:
// each scene starts when its narration segment starts and lasts until the next segment starts.

const XF = 15;
const END_CARD_S = 6; // silence after the last sentence, for the end card // dissolve length in frames

// TEMP music: self-made ambient bed (tools/temp_music.py). Replace with a YouTube Audio Library track
// (and add its row to assets.csv) before publishing.
const MUSIC = "episodes/02-nguyen-thi-binh/music-bed.mp3"; // tools/music_bed.py from episodes/02-nguyen-thi-binh/music.json (YouTube Audio Library)
const UNDER = 0.45; // under narration
const OPEN = 0.9; // in longer pauses (section breaks, chapter card)

// Music sits under the voice and swells only in gaps longer than 0.7 s, so it does not pump on every sentence.
const musicVolume = (t: number, segs: { start: number; end: number }[]) => {
  const fadeIn = Math.min(1, t / 2);
  let v = UNDER;
  for (let i = 0; i < segs.length; i++) {
    const gapStart = segs[i].end;
    const gapEnd = i + 1 < segs.length ? segs[i + 1].start : Infinity;
    if (gapEnd - gapStart < 0.7) continue;
    if (t > gapStart && t < gapEnd) {
      const up = Math.min(1, (t - gapStart) / 0.4, (gapEnd - t) / 0.4);
      v = UNDER + (OPEN - UNDER) * Math.max(0, up);
    }
  }
  if (t < segs[0]?.start) v = OPEN;
  return v * fadeIn;
};

type Seg = { n: number; section: string; start: number; end: number; text: string; chars: string[]; char_start: number[] };
type Timeline = { audio: string; duration: number; segments: Seg[] };
export type Ep02Props = { timelineFile: string; timeline?: Timeline };

export const calculateEp02Metadata: CalculateMetadataFunction<Ep02Props> = async ({ props }) => {
  const res = await fetch(staticFile(props.timelineFile));
  const timeline = (await res.json()) as Timeline;
  return { durationInFrames: Math.ceil((timeline.duration + END_CARD_S) * 30), props: { ...props, timeline } };
};

export const Ep02: React.FC<Ep02Props> = ({ timeline }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!timeline) return null;
  const segs = timeline.segments;
  return (
    <AbsoluteFill style={{ background: "#14110F" }}>
      {segs.map((s, i) => {
        // Each scene starts XF frames before its narration and dissolves in over the previous scene
        // (no fade to black), so the picture flows continuously from one sentence to the next.
        const from = Math.max(0, Math.round(s.start * fps) - (i === 0 ? 0 : XF));
        const to = i + 1 < segs.length ? Math.round(segs[i + 1].start * fps) : durationInFrames;
        const scene = EP02_SCENES[s.n] ?? <BigFact kicker={`SEGMENT ${s.n} · NO SCENE YET`} lines={[s.text.slice(0, 90)]} />;
        return (
          <Sequence key={s.n} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.n} ${s.section}`}>
            <SegmentTiming value={{ start: from / fps, chars: s.chars, charStart: s.char_start, frames: Math.max(1, to - from) }}>
              <Fade inFrames={i === 0 ? 8 : XF} outFrames={0}>{scene}</Fade>
            </SegmentTiming>
          </Sequence>
        );
      })}
      <Audio src={staticFile(timeline.audio)} />
      <Audio src={staticFile(MUSIC)} volume={(f: number) => musicVolume(f / fps, segs)} />
    </AbsoluteFill>
  );
};
