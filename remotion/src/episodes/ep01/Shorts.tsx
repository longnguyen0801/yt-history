import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Sequence, interpolate, staticFile, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { palette } from "../../components/brand/theme";
import { Fade } from "../../components/scene/Fade";
import { SegmentTiming } from "../../components/scene/SpokenTiming";
import { BigFact } from "../../components/text/BigFact";
import { ShortEndCard } from "./ShortsKit";
import { EP01_SHORTS } from "./ShortsScenes";

// Vertical Shorts (1080×1920) cut from episode 01. Same narration files as the long video
// (tools/narration.py --only A-B): no new lines, no new recording. Scenes: ShortsScenes.tsx. Building blocks: ShortsKit.tsx.

// ---------- Composition ----------

type Seg = { n: number; section: string; start: number; end: number; text: string; chars: string[]; char_start: number[] };
type Timeline = { audio: string; duration: number; segments: Seg[] };

export type ShortDef = { range: string; scenes: Record<number, React.ReactNode>; endSec?: number; timelineFile?: string };
export type Ep01ShortProps = {
  short: number;
  // Music level under the voice (0–1, same scale as the long video's UNDER = 0.45) and on the end card.
  musicLevel?: number;
  musicOpen?: number;
  timeline?: Timeline;
};

const LEAD = 0.2; // seconds before the first word (the first frame must already show the hook picture)
const GAP = 0.5; // after the last word, before the end card
const MUSIC = "music/temp-ambient.mp3"; // same TEMP self-made bed as the long video

const timelineFile = (range: string) => `episodes/01-le-duc-tho-nobel/timeline-${range}.json`;

export const calculateEp01ShortMetadata: CalculateMetadataFunction<Ep01ShortProps> = async ({ props }) => {
  const def = EP01_SHORTS[props.short - 1];
  const res = await fetch(staticFile(def.timelineFile ?? timelineFile(def.range)));
  const timeline = (await res.json()) as Timeline;
  const end = def.endSec ?? 3;
  return { durationInFrames: Math.ceil((LEAD + timeline.duration + GAP + end) * 30), props: { ...props, timeline } };
};

export const Ep01Short: React.FC<Ep01ShortProps> = ({ short, timeline, musicLevel = 0.45, musicOpen = 0.9 }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!timeline) return null;
  const def = EP01_SHORTS[short - 1];
  const segs = timeline.segments;
  const off = Math.round(LEAD * fps);
  const endFrom = off + Math.round((timeline.duration + GAP) * fps);
  const XFS = 12;
  const musicVolume = (f: number) => {
    const fadeIn = Math.min(1, f / 15);
    const up = interpolate(f, [endFrom - 10, endFrom + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const out = interpolate(f, [durationInFrames - 20, durationInFrames], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    return (musicLevel + (musicOpen - musicLevel) * up) * fadeIn * out;
  };
  return (
    <AbsoluteFill style={{ background: palette.lacquer }}>
      {segs.map((s, i) => {
        const from = i === 0 ? 0 : off + Math.round(s.start * fps) - XFS;
        const to = i + 1 < segs.length ? off + Math.round(segs[i + 1].start * fps) : endFrom;
        const scene = def.scenes[s.n] ?? <BigFact kicker={`SEGMENT ${s.n} · NO SCENE YET`} lines={[s.text.slice(0, 90)]} />;
        return (
          <Sequence key={s.n} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.n} ${s.section}`}>
            <SegmentTiming value={{ start: (from - off) / fps, chars: s.chars, charStart: s.char_start }}>
              <Fade inFrames={i === 0 ? 1 : XFS} outFrames={0}>{scene}</Fade>
            </SegmentTiming>
          </Sequence>
        );
      })}
      <Sequence from={endFrom - XFS} name="End card">
        <Fade inFrames={XFS} outFrames={0}>
          <ShortEndCard />
        </Fade>
      </Sequence>
      <Sequence from={off}>
        <Audio src={staticFile(timeline.audio)} />
      </Sequence>
      <Audio src={staticFile(MUSIC)} volume={(f: number) => musicVolume(f)} />
    </AbsoluteFill>
  );
};
