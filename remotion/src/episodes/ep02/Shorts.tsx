import React from "react";
import { AbsoluteFill, CalculateMetadataFunction, Img, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { Audio } from "@remotion/media";
import { Paper } from "../../components/brand/Paper";
import { fonts, palette } from "../../components/brand/theme";
import { Fade } from "../../components/scene/Fade";
import { SegmentTiming, Spoken } from "../../components/scene/SpokenTiming";
import { SAFE_TOP, ShortEndCard, VPhotoSequence, VShot, VText } from "../ep01/ShortsKit";

// Vertical Short (1080×1920) cut from episode 02: the cold open, segments 1–6, same narration files as the long video
// (tools/narration.py episodes/02-nguyen-thi-binh --only 1-6): no new lines, no new recording.
// Same photos, captions and credits as scenes.tsx; one red element per frame; quote with its source.
// See episodes/02-nguyen-thi-binh/shorts.md.

const IMG = "episodes/02-nguyen-thi-binh/img/";
const PD = "public domain";
const NARA = "NARA · public domain";
const EP02_TITLE = "Vietnam 1973: The Only Woman at the Paris Peace Table";
const MUSIC = "episodes/02-nguyen-thi-binh/music-bed.mp3"; // the long video's bed (starts with "Pulsar", YouTube Audio Library), same levels

type V = { x: number; y: number; zoom: number };
const shot =
  (file: string, caption: string, credit: string) =>
  (at = 0, from?: V, to?: V, extra: Partial<VShot> = {}): VShot => ({ src: IMG + file, caption, credit, at, from, to, onScreen: false, ...extra });
const CAP: Partial<VShot> = { onScreen: true };

const A01 = shot("a01_nara_knudsen_signing_27jan1973.jpg", "Signing the agreement, Hotel Majestic, Paris, 27 January 1973", "Robert L. Knudsen, White House · " + NARA);
const A02 = shot("a02_nara_27580143_rogers_signatures_page.jpg", "William Rogers reads the signature page, 27 January 1973", "White House Photo Office · " + NARA);
const A05 = shot("a05_signatures_rogers_lam_1973.jpg", "Signature page: William P. Rogers and Trần Văn Lắm, 27 January 1973", "Wikimedia Commons · " + PD);
const A08 = shot("a08_mnir_binh_ceausescu_1971.jpg", "Nguyễn Thị Bình, Bucharest, 1971", "The National Museum of Romanian History · free use with attribution");
const A14 = shot("a14_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu and Richard Nixon, Midway Island, June 1969", "White House Photo Office · " + PD);
const A19 = shot("a19_peninsula_ex_majestic_2014.jpg", "Avenue Kléber, Paris · photographed 2014", "PPR 19 · CC BY-SA 4.0");
const A50 = shot("a50_anefo_paris_eiffel_5mar1969.jpg", "Paris, March 1969", "Eric Koch / Anefo · Nationaal Archief · CC0");
const SIG_BINH = IMG + "a06_signature_binh_1973.jpg";
const SEVEN_SRC = "PRG proposal · 1 July 1971 · trans. Robert K. Brigham and Lê Phương Anh";

// Her signature on paper, thin red underline (the frame's one red).
const VSignature: React.FC = () => {
  const frame = useCurrentFrame();
  const w = interpolate(frame, [8, 30], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const z = interpolate(frame, [0, 80], [1.0, 1.06], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Paper />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `scale(${z})` }}>
        <Paper />
        <Img src={staticFile(SIG_BINH)} style={{ position: "relative", width: 980, filter: "grayscale(1) contrast(1.1)", mixBlendMode: "multiply" }} />
        <div style={{ position: "relative", height: 6, width: 720 * w, background: palette.red, marginTop: 4 }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(20,17,15,0.5) 100%)" }} />
      <div style={{ position: "absolute", left: 56, right: 56, top: SAFE_TOP, fontFamily: fonts.body, fontSize: 26, lineHeight: 1.3, color: "rgba(30,27,24,0.8)" }}>
        Signature of Nguyễn Thị Bình on the agreement, 27 January 1973
        <div style={{ fontSize: 19, opacity: 0.75, marginTop: 4 }}>Wikimedia Commons · {PD}</div>
      </div>
    </AbsoluteFill>
  );
};

type At = (phrase: string, fallback?: number) => number;
const sp = (fn: (at: At) => React.ReactNode) => <Spoken>{fn}</Spoken>;

// ===== SHORT 1 · 1–6 · the only woman at the signing =====
const SCENES: Record<number, React.ReactNode> = {
  1: sp((at) => (
    <VPhotoSequence
      shots={[
        A01(0, { x: 0.45, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.45, zoom: 1.1 }),
        A02(at("the Agreement", 200) - 8, { x: 0.55, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.08 }),
      ]}
    >
      <VText kicker="PARIS · 27 JANUARY 1973" />
    </VPhotoSequence>
  )),
  2: <VSignature />,
  // The United States and the Republic of Vietnam signed this page; neither recognised her government.
  3: <VPhotoSequence shots={[A05(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 }, { band: true, bandY: 0.42, aspect: 716 / 1632, color: false, onScreen: true })]} />,
  4: (
    <VPhotoSequence shots={[A14(0, { x: 0.35, y: 0.4, zoom: 1.0 }, { x: 0.37, y: 0.38, zoom: 1.08 }, CAP)]}>
      <VText kicker="PRG PROPOSAL · 1971" lines={["“the bellicose group headed by Nguyen Van Thieu”"]} source={SEVEN_SRC} size={72} />
    </VPhotoSequence>
  ),
  5: (
    <VPhotoSequence shots={[A08(0, { x: 0.02, y: 0.35, zoom: 1.5 }, { x: 0.03, y: 0.32, zoom: 1.6 }, { band: true, bandY: 0.4, aspect: 650 / 1024, onScreen: true })]}>
      <VText title="Nguyễn Thị Bình" sub="say “Nwen Tee Bing”" size={100} />
    </VPhotoSequence>
  ),
  6: sp((at) => (
    <VPhotoSequence
      shots={[
        A19(0, { x: 0.4, y: 0.6, zoom: 1.0 }, { x: 0.55, y: 0.55, zoom: 1.08 }, CAP),
        A50(at("The question", 120) - 8, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.35, zoom: 1.08 }, CAP),
      ]}
    />
  )),
};

// ---------- Composition ----------

type Seg = { n: number; section: string; start: number; end: number; text: string; chars: string[]; char_start: number[] };
type Timeline = { audio: string; duration: number; segments: Seg[] };
export type Ep02ShortProps = { musicLevel?: number; musicOpen?: number; timeline?: Timeline };

const LEAD = 0.2;
const GAP = 0.5;
const END = 3;
const TIMELINE = "episodes/02-nguyen-thi-binh/timeline-1-6.json";

export const calculateEp02ShortMetadata: CalculateMetadataFunction<Ep02ShortProps> = async ({ props }) => {
  const timeline = (await (await fetch(staticFile(TIMELINE))).json()) as Timeline;
  return { durationInFrames: Math.ceil((LEAD + timeline.duration + GAP + END) * 30), props: { ...props, timeline } };
};

export const Ep02Short: React.FC<Ep02ShortProps> = ({ timeline, musicLevel = 0.45, musicOpen = 0.9 }) => {
  const { fps, durationInFrames } = useVideoConfig();
  if (!timeline) return null;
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
        return (
          <Sequence key={s.n} from={from} durationInFrames={Math.max(1, to - from)} name={`${s.n} ${s.section}`}>
            <SegmentTiming value={{ start: (from - off) / fps, chars: s.chars, charStart: s.char_start }}>
              <Fade inFrames={i === 0 ? 1 : XFS} outFrames={0}>{SCENES[s.n]}</Fade>
            </SegmentTiming>
          </Sequence>
        );
      })}
      <Sequence from={endFrom - XFS} name="End card">
        <Fade inFrames={XFS} outFrames={0}>
          <ShortEndCard title={EP02_TITLE} />
        </Fade>
      </Sequence>
      <Sequence from={off}>
        <Audio src={staticFile(timeline.audio)} />
      </Sequence>
      <Audio src={staticFile(MUSIC)} volume={(f: number) => musicVolume(f)} />
    </AbsoluteFill>
  );
};
