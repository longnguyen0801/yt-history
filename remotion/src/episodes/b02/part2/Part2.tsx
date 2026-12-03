// b02 Part 2 "Night one" (5:00, 9,000 frames), ROUGH CUT for timing: AirDemo shots timed to script-p2.md, placeholders (★) for
// shots other builders are making, a temporary caption of each script line (bottom), and an empty narration slot. The SFX
// beds duck −18 dB (accents −6 dB) under the recorded narration, which drives the timing. "twoRows" is not in Part 2 (it belongs to 27 Dec, Part 4).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { QUALITY, QualityContext, QualityName } from "../../../components/battle3d/quality";
import { fonts, palette } from "../../../components/brand/theme";
import {
  ShotTitle, ShotCellWide, ShotChase, ShotSide, ShotBellyMoon, ShotClimbWide, ShotMiss, ShotFlak, ShotBayDoors, ShotBombString, ShotTailGun,
  ShotBurstWide, ShotFalling, ShotChutes, ShotPanorama, ShotCockpitExt, ShotHitApproach, ShotPtt, ShotSize,
} from "../demo/shotsAir";
import { ShotSamSlew, ShotScope, ShotDeckPunch, ShotCityFlashes, ShotTrailUp } from "../demo/shotsGround";
import { ShotMapRoutes } from "./mapRoutes";
import { ShotEscorts, ShotMigClimb, ShotMigChase, ShotHeadOn, ShotBreak, ShotMigDive } from "../demo/shotsCombat";
import { RoofSiren, RoofRumble, RadarRoom, SamLaunchC, MigTakeoff, Grain, RULER, AltRuler, ReconTag, DateCard, EndCard, Tag } from "../demo/AirDemo";
import { AirDemoSound } from "../demo/sound";
import { LabSky } from "../lab/LabSky";
import { LabSam } from "../lab/LabSam";
import { LabB52 } from "../lab/LabB52";
import { LabFighters } from "../lab/LabFighters";
import { ShotRooftop } from "../demo/shotsGround";
import { useQuality, ClipDurContext } from "../../../components/battle3d/quality";
const qn = (q: { name: string }) => (q.name === "high" ? "high" : "standard") as "high" | "standard";
const SkyLab: React.FC<{ dur: number; shot: string }> = ({ shot, dur }) => <LabSky shot={shot} quality={qn(useQuality())} dur={dur} />;
const B52Lab: React.FC<{ dur: number; shot: string }> = ({ shot, dur }) => <LabB52 shot={shot} quality={qn(useQuality())} dur={dur} />;
const SamLabC: React.FC<{ dur: number; shot: string; hAt?: number; vAt?: number; linkAt?: number }> = ({ shot, hAt, vAt, linkAt, dur }) => <LabSam shot={shot} quality={qn(useQuality())} hAt={hAt} vAt={vAt} linkAt={linkAt} dur={dur} />;
const FtrLab: React.FC<{ dur: number; shot: string }> = ({ shot, dur }) => <LabFighters shot={shot} quality={qn(useQuality())} dur={dur} />;
import { Audio } from "@remotion/media";
import { staticFile } from "remotion";
import { layout, MAP_CUES, type Seg, type CutPlan } from "./script";
import { ShotHeadOnMig, ShotSplitY, ShotSizeCross, ShotMoonCross, ShotBayBelow, ShotStringWide } from "./shotsP2";

type C = React.FC<{ dur: number }>;
/** per-shot brightness lift (default 1.75): moonlit close-ups whose aircraft would blow out */
const BRIGHT: Record<string, number> = { break: 1.2, roofRumble: 2.15 };
const SHOTS: Record<string, { C: C; tag?: Tag }> = {
  title: { C: ShotTitle },
  cellWide: { C: ShotCellWide, tag: "scale" },
  chase: { C: ShotChase, tag: "scale" },
  map: { C: (p) => <ShotMapRoutes {...p} cues={{ in: 0.15 + MAP_CUES.in, tam: 0.15 + MAP_CUES.tam, hoa: 0.15 + MAP_CUES.hoa, out: 0.15 + MAP_CUES.out }} /> },
  mapTargets: { C: (p) => <ShotMapRoutes {...p} targetsOnly /> },
  side: { C: ShotSide },
  escortsA: { C: ShotEscorts, tag: "scale" },
  radarRoom: { C: RadarRoom, tag: "figures" },
  scope: { C: ShotScope },
  scope2: { C: ShotScope },
  bellyMoon: { C: ShotBellyMoon },
  roofSiren: { C: RoofSiren },
  samSlew: { C: ShotSamSlew, tag: "scale" },
  cockpit: { C: ShotCockpitExt },
  // line 21: the same launch as "launch-near" (ignition at 1.0 s there, 1.5 s here): enters at 4.5 s of its clock, mid tilt-up
  samLaunch: { C: (p) => (<Sequence from={-135} layout="none"><SamLaunchC dur={p.dur + 135} /></Sequence>) },
  "launch-near": { C: (p) => <SamLabC {...p} shot="launch-near" />, tag: "scale" },
  trailUp: { C: ShotTrailUp },
  deckPunch: { C: ShotDeckPunch, tag: "scale" },
  climbWide: { C: ShotClimbWide, tag: "scale" },
  miss: { C: ShotMiss, tag: "scale" },
  flak: { C: ShotFlak, tag: "scale" },
  migTakeoff: { C: MigTakeoff },
  escorts: { C: ShotEscorts, tag: "scale" },
  migClimb: { C: ShotMigClimb },
  migDive: { C: ShotMigDive },
  migChase: { C: ShotMigChase },
  headOn: { C: ShotHeadOn },
  break: { C: ShotBreak },
  size: { C: ShotSize },
  tailGun: { C: ShotTailGun },
  bayDoors: { C: ShotBayDoors },
  bombString: { C: ShotBombString },
  cityFlashes: { C: ShotCityFlashes },
  roofRumble: { C: RoofRumble },
  hitApproach: { C: ShotHitApproach, tag: "scale" },
  burstWide: { C: ShotBurstWide, tag: "scale" },
  falling: { C: ShotFalling, tag: "scale" },
  chutes: { C: ShotChutes },
  ptt: { C: ShotPtt, tag: "scale" },
  panorama: { C: ShotPanorama, tag: "scale" },
  panoramaEnd: { C: ShotPanorama },
  // builders' delivered shots (staging in the labs), reused as is
  "phulo-fields": { C: (p) => <SkyLab {...p} shot="phulo-fields" />, tag: "scale" },
  "phulo-low": { C: (p) => <SkyLab {...p} shot="phulo-low" />, tag: "scale" },
  "eb66-jam": { C: (p) => <FtrLab {...p} shot="eb66-jam" />, tag: "scale" },
  weasel: { C: (p) => <FtrLab {...p} shot="weasel" />, tag: "scale" },
  "chaff-corridor": { C: (p) => <FtrLab {...p} shot="chaff-corridor" />, tag: "scale" },
  street: { C: (p) => <ShotRooftop {...p} variant="street" /> },
  // SA-2 explainers (SAM builder). "explain-beams" lights the side-to-side fan 0.4 s in: it starts 0.4 s before the spoken
  // "side to side" (voice json, line 16); the site shot runs again under the first half of the line.
  "explain-site": { C: (p) => <SamLabC {...p} shot="explain-site" /> },
  "explain-site2": { C: (p) => <SamLabC {...p} shot="explain-site" /> },
  // line 16 opens on the diagram (cut to the launcher at 7.4 s, before the command link would draw)
  "explain-beams": { C: (p) => <SamLabC {...p} shot="explain-beams" hAt={0.15 + 4.69} vAt={0.15 + 5.4} linkAt={0.15 + 6.3} /> },
  fanSong: { C: (p) => <ShotSamSlew {...p} v={5} /> },
  railNose: { C: (p) => <ShotSamSlew {...p} v={6} /> },
  "explain-3point": { C: (p) => <SamLabC {...p} shot="explain-3point" /> },
  "explain-halfangle": { C: (p) => <SamLabC {...p} shot="explain-halfangle" /> },
  bellyMoonB: { C: ShotBellyMoon },
  chaseB: { C: ShotChase },
  chaseC: { C: ShotChase },
  samSlewB: { C: ShotSamSlew },
  trailUpB: { C: ShotTrailUp },
  missB: { C: ShotMiss, tag: "scale" },
  runIn: { C: ShotChase },
  sideC: { C: ShotSide },
  bombsHoaLac: { C: ShotBombString },
  bellyMoonC: { C: ShotBellyMoon },
  samSlewC: { C: ShotSamSlew },
  cellWideC: { C: ShotCellWide, tag: "scale" },
  climbC: { C: ShotDeckPunch, tag: "scale" },
  climbWideC: { C: ShotClimbWide, tag: "scale" },
  cityFlashesB: { C: ShotCityFlashes },
  samLaunchB: { C: SamLaunchC },
  climbC2: { C: ShotDeckPunch, tag: "scale" },
  noseB: { C: ShotCockpitExt },
  bellyMoonD: { C: ShotBellyMoon },
  bellyMoonF: { C: ShotBellyMoon },
  // R15 variants: new angle on each return
  sideHigh: { C: (p) => <ShotSide {...p} v={1} /> },
  loneB52: { C: (p) => <ShotSide {...p} v={2} /> },
  headOnMig: { C: ShotHeadOnMig },
  splitY: { C: ShotSplitY, tag: "scale" },
  sizeCross: { C: ShotSizeCross, tag: "scale" },
  moonCross: { C: ShotMoonCross },
  bayBelow: { C: ShotBayBelow },
  bayRacks: { C: (p) => <ShotBayBelow {...p} racks /> },
  stringWide: { C: ShotStringWide, tag: "scale" },
  "airfield-impact": { C: (p) => <SkyLab {...p} shot="airfield-impact" />, tag: "scale" },
  "impact-wide": { C: (p) => <SkyLab {...p} shot="impact-wide" />, tag: "scale" },
  "yard-impact": { C: (p) => <SkyLab {...p} shot="yard-impact" />, tag: "scale" },
  "uyno-morning": { C: (p) => <SkyLab {...p} shot="uyno-morning" />, tag: "scale" },
  titleBack: { C: (p) => <ShotTitle {...p} v={1} /> },
  "roll-chase": { C: (p) => <FtrLab {...p} shot="roll-chase" />, tag: "scale" },
  chaseLow: { C: (p) => <ShotChase {...p} v={1} />, tag: "scale" },
  cellBelow: { C: (p) => <ShotCellWide {...p} v={1} />, tag: "scale" },
  b52chaff: { C: (p) => <B52Lab {...p} shot="chaff" /> },
  cellNight: { C: (p) => <B52Lab {...p} shot="cell-night" />, tag: "scale" },
  scopeMacro: { C: (p) => <ShotScope {...p} v={1} /> },
  scopeSide: { C: (p) => <ShotScope {...p} v={2} /> },
  scopeLow: { C: (p) => <ShotScope {...p} v={3} /> },
  scopeHigh: { C: (p) => <ShotScope {...p} v={4} /> },
  slewTop: { C: (p) => <ShotSamSlew {...p} v={1} /> },
  slewLow: { C: (p) => <ShotSamSlew {...p} v={2} /> },
  slewLong: { C: (p) => <ShotSamSlew {...p} v={3} /> },
  slewRail: { C: (p) => <ShotSamSlew {...p} v={4} /> },
  radarHands: { C: (p) => (<Sequence from={-150} layout="none"><RadarRoom {...p} dur={p.dur + 150} /></Sequence>), tag: "figures" },
  afterburner: { C: (p) => <FtrLab {...p} shot="afterburner" /> },
  pursuit: { C: (p) => <FtrLab {...p} shot="pursuit" />, tag: "scale" },
  reverse: { C: (p) => <FtrLab {...p} shot="reverse" />, tag: "scale" },
  "gunner-target": { C: (p) => <FtrLab {...p} shot="gunner-target" />, tag: "scale" },
  "gunner-reverse": { C: (p) => <FtrLab {...p} shot="gunner-reverse" />, tag: "scale" },
  bellyMoonG: { C: ShotBellyMoon },
  noseC: { C: ShotCockpitExt },
  bayDoorsB: { C: ShotBayDoors },
  scope4: { C: ShotScope },
  scope5: { C: ShotScope },
  scope6: { C: ShotScope },
  street2: { C: (p) => <ShotRooftop {...p} variant="street" /> },
  // the night's routes, fully drawn (closing count line)
  mapEnd: { C: () => <ShotMapRoutes dur={12} /> },
  cellWideB: { C: ShotCellWide, tag: "scale" },
  scope3: { C: ShotScope },
  sideB: { C: ShotSide },
  // crew as people: exterior close on the nose (helmets through the glazing, instrument glow); the interior set is not used
  crewCockpit: { C: (p) => <B52Lab {...p} shot="nose-night" />, tag: "figures" },
  crewCockpit2: { C: ShotCockpitExt, tag: "figures" },
};
const PLACEHOLDER_NOTE: Record<string, string> = {
  "★chaff-corridor": "F-4s laying a chaff corridor (fighters builder)",
  "★eb66-jam": "EB-66 jamming (fighters builder)",
  "★weasel": "F-105 Wild Weasel (fighters builder)",
  "★explain-site": "SA-2 explainer 1: the site from above (SAM builder)",
  "★explain-beams": "SA-2 explainer 2: two fan beams (SAM builder)",
  "★explain-3point": "SA-2 explainer 3: three-point method, simplified diagram (SAM builder)",
  "★explain-halfangle": "SA-2 explainer 4: half-angle lead, simplified diagram (SAM builder)",
  "★phulo-fields": "Phù Lỗ fields at night, empty (sky builder); fallback: Vietnamese radar crew at the scope",
  "★airfield-impact": "Bombs hitting Hòa Lạc airfield (sky builder, in progress)",
  "★yard-impact": "Bombs hitting the Yên Viên rail yard (sky builder, in progress)",
  "★impact-wide": "Bomb string landing, wide from altitude (sky builder, in progress)",
  "★gci-officer": "Vietnamese ground controller at the plotting table, microphone (F-9; needs an asset)",
  "★uyno-morning": "Uy Nỗ the next morning: mist, cratered paddies with water, no people (G-9; needs an asset)",
  "★shelter": "Generic civilians going down to a street shelter (needs 1972 civilian dress: not built yet)",
};
const Placeholder: React.FC<{ id: string }> = ({ id }) => (
  <AbsoluteFill style={{ background: "#141A22", justifyContent: "center", alignItems: "center" }}>
    <div style={{ border: `2px dashed ${palette.gold}`, padding: "40px 70px", textAlign: "center" }}>
      <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 54, color: palette.gold }}>{id}</div>
      <div style={{ fontFamily: fonts.body, fontSize: 28, color: "rgba(242,232,213,0.8)", marginTop: 12 }}>{PLACEHOLDER_NOTE[id] ?? "shot in progress"}</div>
      <div style={{ fontFamily: fonts.body, fontSize: 22, color: "rgba(242,232,213,0.5)", marginTop: 8 }}>placeholder · rough cut</div>
    </div>
  </AbsoluteFill>
);

/** Temporary caption of the script line (rough cut only: lets the owner judge timing before the voice is recorded). */
const Caption: React.FC<{ n: number | string; text: string; sub?: string; bare?: boolean }> = ({ n, text, sub, bare }) => (
  <div style={{ position: "absolute", zIndex: 30, left: 160, right: 160, bottom: n === 4 ? 92 : 26, textAlign: "center", fontFamily: fonts.body }}>
    {sub ? (
      <div style={{ marginBottom: 8, textShadow: "0 1px 6px #000" }}>
        <div style={{ fontSize: 28, fontStyle: "italic", color: palette.paper }}>"{sub.split(" · ")[0]}"</div>
        <div style={{ fontSize: 17, color: "rgba(242,232,213,0.8)" }}>{sub.split(" · ").slice(1).join(" · ")}</div>
      </div>
    ) : null}
    {bare ? null : (
      <span style={{ fontSize: 22, color: "rgba(242,232,213,0.95)", background: "rgba(10,12,16,0.72)", padding: "5px 12px", lineHeight: 1.5 }}>
        <span style={{ color: palette.gold }}>[{n}] </span>
        {text}
      </span>
    )}
  </div>
);

/** "Illustration" label over the WHOLE generic intercept (script lines 26–27, balance review): not a recorded engagement. */
const IllustrationTag: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <div style={{ position: "absolute", zIndex: 25, left: 44, top: 80, opacity: k, fontFamily: fonts.body, fontSize: 24, color: palette.paper, background: "rgba(14,17,22,0.6)", padding: "6px 14px", borderLeft: `3px solid ${palette.gold}` }}>
      Illustration · not a recorded engagement
    </div>
  );
};

/** `vertical`: rendered inside a 9:16 Short (b02/shorts): the 16:9 corner overlays (altitude ruler, 3D label) are left to the Short. */
export const B02Part2: React.FC<{ quality: QualityName; captions?: boolean; only?: string; vertical?: boolean; plan?: CutPlan }> = ({ quality, captions = false, only, vertical = false, plan }) => {
  const frame = useCurrentFrame();
  const { lines, segs, total: TOTAL } = layout(30, plan);
  const starts: Record<string, number> = {};
  for (const s of segs) if (starts[s.id] === undefined) starts[s.id] = s.from;
  // the SFX cue sheet (demo/sound.tsx) is keyed on the demo's shot ids: map them to the Part 2 shots that replaced them
  // (QA 2/12 late: unmapped ids dropped whole beds → 1.4 s of digital silence at 3:46, no bomb-rack sound)
  const alias: Record<string, string> = { escorts: "reverse", size: "sizeCross", twoRows: "sizeCross", tailGun: "gunner-target", bayDoors: "bayBelow", cockpit: "crewCockpit" };
  for (const [demo, p2] of Object.entries(alias)) if (starts[p2] !== undefined) starts[demo] = starts[p2];
  // the launch sound (+1.5 s after "samLaunch" in the cue sheet) must land on the ignition in "launch-near" (+1.0 s)
  if (starts["launch-near"] !== undefined) starts.samLaunch = starts["launch-near"] - 15;
  const black = interpolate(frame, [0, 14, TOTAL - 20, TOTAL], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const voice = (t: number) => {
    const f = t * 30;
    let k = 0;
    for (const l of lines) if (!l.silent) k = Math.max(k, Math.min(1, Math.max(0, Math.min(f - (l.voiceFrom - 9), l.voiceTo + 9 - f) / 9)));
    return k;
  };
  // Explainer diagrams PAUSE their clock during a cutaway (the key moment must land on screen, QA 3/12: the half-angle
  // intercept happened under the cutaway, then the diagram stood still); other clips run on in real time.
  const paused = (id: string) => id.startsWith("explain");
  const parts = (s: Seg) => segs.filter((c) => c.id === s.id);
  const offsetOf = (s: Seg) =>
    !s.offset ? 0 : paused(s.id) ? parts(s).filter((c) => c.from < s.from).reduce((a, c) => a + c.dur, 0) : s.offset;
  const spanOf = (s: Seg) => {
    const ps = parts(s);
    if (paused(s.id)) return ps.reduce((a, c) => a + c.dur, 0);
    return Math.max(...ps.map((c) => c.from + c.dur)) - Math.min(...ps.map((c) => c.from));
  };
  const shown = segs.filter((s) => !only || s.id === only);
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#000", fontFamily: fonts.body }}>
        {shown.map((s) => {
          const def = SHOTS[s.id];
          const placeholder = s.id.startsWith("★");
          return (
            <Sequence key={s.id + s.from} from={only ? 0 : s.from} durationInFrames={s.dur} name={s.id}>
              {placeholder ? (
                <Placeholder id={s.id} />
              ) : (
                <>
                  <AbsoluteFill style={{ filter: s.id.startsWith("map") || s.id.startsWith("explain") || s.id.includes("phulo") || s.id.includes("impact") || s.id.includes("uyno") ? undefined : `brightness(${BRIGHT[s.id] ?? 1.75}) contrast(0.86) saturate(0.92)` }}>
                    {s.offset ? (
                      // continuation of a clip cut away from: its own clock carries on where it left off
                      <Sequence from={-offsetOf(s)} layout="none">
                        <ClipDurContext.Provider value={spanOf(s)}>
                          <def.C dur={spanOf(s)} />
                        </ClipDurContext.Provider>
                      </Sequence>
                    ) : (
                      // clip length for everything timed by useClipDur() (maps, cards, labs): inside this Sequence
                      // useVideoConfig().durationInFrames is the whole video
                      // a clip that is cut away from and resumed runs on ONE clock over the whole span (QA 3/12: half-angle froze)
                      <ClipDurContext.Provider value={spanOf(s)}>
                        <def.C dur={spanOf(s)} />
                      </ClipDurContext.Provider>
                    )}
                  </AbsoluteFill>
                  {s.id.startsWith("map") ? null : <Grain />}
                  {!vertical && RULER.includes(s.id) ? <AltRuler /> : null}
                  {vertical || s.offset ? null : <ReconTag tag={def.tag ?? null} />}
                  {s.id === "title" ? <DateCard /> : null}
                </>
              )}
            </Sequence>
          );
        })}
        {!only ? (
          <Sequence from={lines[lines.length - 1].from} durationInFrames={lines[lines.length - 1].dur} name="endCard">
            <EndCard />
          </Sequence>
        ) : null}
        {!only ? (
          <Sequence from={starts.migClimb} durationInFrames={segs.find((s) => s.id === "migDive")!.from + segs.find((s) => s.id === "migDive")!.dur - starts.migClimb} name="illustration" layout="none">
            <IllustrationTag />
          </Sequence>
        ) : null}
        {!only
          ? lines.map((l) =>
              captions || l.sub ? (
                <Sequence key={"c" + l.n} from={l.from} durationInFrames={l.dur} layout="none">
                  {captions ? <Caption n={l.n} text={l.text} sub={l.sub} /> : <Caption n={l.n} text="" sub={l.sub} bare />}
                </Sequence>
              ) : null,
            )
          : null}
        {/* narration (ElevenLabs, Daniel Santorro; owner-approved script v3) */}
        {!only
          ? lines.map((l) =>
              l.file ? (
                <Sequence key={"v" + l.n} from={l.voiceFrom} layout="none">
                  <Audio src={staticFile(`battle3d/voice-b02p2/${l.file}`)} />
                </Sequence>
              ) : null,
            )
          : null}
        {only ? null : <AbsoluteFill style={{ background: "#000", opacity: black, zIndex: 40 }} />}
                {only ? null : <AirDemoSound starts={starts} total={TOTAL} voice={voice} />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
