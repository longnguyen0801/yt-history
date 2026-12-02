// b02 internal review demo: the air battle over Hà Nội, night 1 (18 Dec 1972), as staged. No narration yet.
// INTERNAL ONLY (balance-outline-1.md "Demo 3D" rule 1): never publish without narration.
// Shot order follows the balance rules: bombs falling → straight to the ground consequence; the crew is shown as people
// before the hit; the hit is wide, distant, real time; disputed kills (MiG, tail gunner) show the firing only.
import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { QUALITY, QualityContext, QualityName } from "../../../components/battle3d/quality";
import { fonts, palette } from "../../../components/brand/theme";
import {
  ShotTitle, ShotCellWide, ShotChase, ShotSide, ShotBellyMoon, ShotClimbWide, ShotMiss, ShotFlak, ShotBayDoors, ShotBombString,
  ShotTailGun, ShotBurstWide, ShotFalling, ShotChutes, ShotPanorama, ShotCockpitExt, ShotHitApproach, ShotPtt, ShotSize,
} from "./shotsAir";
import { ShotRooftop, ShotSamSlew, ShotSamLab, ShotFighterLab, ShotScope, ShotDeckPunch, ShotCityFlashes, ShotTrailUp } from "./shotsGround";
import { ShotMap } from "./map";
import { ShotEscorts, ShotMigClimb, ShotMigChase, ShotHeadOn, ShotBreak, ShotMigTurn, ShotScissorsWide, ShotScissorsClose, ShotMigFire, ShotF4Evade, ShotMigDive } from "./shotsCombat";
import { AirDemoSound } from "./sound";

export type Tag = "scale" | "figures" | null;
export type AirShot = { id: string; dur: number; C: React.FC<{ dur: number }>; tag?: Tag };

export const RoofSiren: React.FC<{ dur: number }> = (p) => <ShotRooftop {...p} variant="siren" />;
export const RoofRumble: React.FC<{ dur: number }> = (p) => <ShotRooftop {...p} variant="rumble" />;
export const RadarRoom: React.FC<{ dur: number }> = (p) => <ShotSamLab {...p} shot="radar-room" />;
export const SamLaunchC: React.FC<{ dur: number }> = (p) => <ShotSamLab {...p} shot="launch" />;
export const MigTakeoff: React.FC<{ dur: number }> = (p) => <ShotFighterLab {...p} shot="mig-takeoff" />;
export const TwoRows: React.FC<{ dur: number }> = (p) => <ShotFighterLab {...p} shot="mig-sees-cell" />;

export const END_CARD = 120; // frames of the end card over the panorama's last part

export const AIR_SHOTS: AirShot[] = [
  // the approach
  { id: "title", dur: 105, C: ShotTitle },
  { id: "cellWide", dur: 105, C: ShotCellWide, tag: "scale" },
  { id: "chase", dur: 105, C: ShotChase },
  // where we are (war-room map)
  { id: "map", dur: 150, C: ShotMap },
  { id: "side", dur: 105, C: ShotSide },
  // the other side waits
  { id: "radarRoom", dur: 60, C: RadarRoom, tag: "figures" },
  { id: "scope", dur: 105, C: ShotScope },
  { id: "bellyMoon", dur: 90, C: ShotBellyMoon },
  { id: "roofSiren", dur: 120, C: RoofSiren },
  { id: "samSlew", dur: 90, C: ShotSamSlew },
  // the crew (helmets behind the windscreen), before anything is hit
  { id: "cockpit", dur: 105, C: ShotCockpitExt },
  { id: "samLaunch", dur: 120, C: SamLaunchC },
  { id: "trailUp", dur: 105, C: ShotTrailUp },
  { id: "deckPunch", dur: 105, C: ShotDeckPunch, tag: "scale" },
  { id: "climbWide", dur: 105, C: ShotClimbWide, tag: "scale" },
  { id: "miss", dur: 120, C: ShotMiss, tag: "scale" },
  { id: "flak", dur: 90, C: ShotFlak, tag: "scale" },
  // the escort fight: MiG-21 vs F-4 escorts (claims disputed: no fighter is hit, every missile misses)
  { id: "migTakeoff", dur: 105, C: MigTakeoff },
  { id: "escorts", dur: 90, C: ShotEscorts, tag: "scale" },
  { id: "migClimb", dur: 90, C: ShotMigClimb },
  { id: "migChase", dur: 75, C: ShotMigChase },
  { id: "headOn", dur: 90, C: ShotHeadOn },
  { id: "break", dur: 90, C: ShotBreak },
  { id: "migTurn", dur: 75, C: ShotMigTurn },
  { id: "scissorsWide", dur: 105, C: ShotScissorsWide },
  { id: "scissorsClose", dur: 90, C: ShotScissorsClose },
  { id: "migFire", dur: 75, C: ShotMigFire },
  { id: "f4Evade", dur: 90, C: ShotF4Evade },
  { id: "migDive", dur: 90, C: ShotMigDive },
  // twoRows removed: its B-52 nav lights rest on H1, which is 27 Dec (Phạm Tuân), not night 1 (QA-3 R9)
  { id: "size", dur: 90, C: ShotSize },
  { id: "tailGun", dur: 105, C: ShotTailGun },
  // bombs → the ground, immediately
  { id: "bayDoors", dur: 120, C: ShotBayDoors },
  { id: "bombString", dur: 105, C: ShotBombString },
  { id: "cityFlashes", dur: 105, C: ShotCityFlashes },
  { id: "roofRumble", dur: 135, C: RoofRumble },
  // the hit: the SAM is seen all the way; wide, distant, real time; ending on smoke and parachutes far away
  { id: "hitApproach", dur: 105, C: ShotHitApproach, tag: "scale" },
  { id: "burstWide", dur: 135, C: ShotBurstWide, tag: "scale" },
  { id: "falling", dur: 150, C: ShotFalling },
  { id: "chutes", dur: 105, C: ShotChutes },
  // the cell turns away; closing panorama, end card over it
  { id: "ptt", dur: 105, C: ShotPtt },
  { id: "panorama", dur: 120 + END_CARD, C: ShotPanorama, tag: "scale" },
];

export const airStarts = () => {
  let from = 0;
  const out: Record<string, number> = {};
  for (const s of AIR_SHOTS) {
    out[s.id] = from;
    from += s.dur;
  }
  return out;
};
export const airFrames = () => AIR_SHOTS.reduce((a, s) => a + s.dur, 0);

/** Fine animated grain over the 3D (dither: breaks the 8-bit banding of dark night skies, QA 11). */
export const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", zIndex: 15, mixBlendMode: "overlay", opacity: 0.16 }}>
      <svg width="100%" height="100%">
        <filter id="airgrain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={f % 97} stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#airgrain)" />
      </svg>
    </AbsoluteFill>
  );
};

export const COMBAT = ["escorts", "migClimb", "migChase", "headOn", "break", "migTurn", "scissorsWide", "scissorsClose", "migFire", "f4Evade", "migDive"];
/** Two-clock bar on the combat shots: Hà Nội (UTC+7) and Paris (UTC+1) local times, advancing ~1 min per 10 s of film. */
export const ClockBar: React.FC<{ startMin: number }> = ({ startMin }) => {
  const f = useCurrentFrame();
  const m = startMin + Math.floor(f / 300);
  const hh = (x: number) => String(Math.floor(x / 60) % 24).padStart(2, "0") + ":" + String(x % 60).padStart(2, "0");
  return (
    <div style={{ position: "absolute", zIndex: 20, left: 0, right: 0, top: 30, textAlign: "center", fontFamily: fonts.typewriter, fontSize: 26, letterSpacing: 3, color: "rgba(242,232,213,0.92)", textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>
      <span style={{ background: "rgba(14,17,22,0.55)", padding: "4px 14px" }}>NIGHT 1 · {hh(m)} HANOI · {hh(m - 360)} PARIS</span>
    </div>
  );
};
export const RULER = ["cellWide", "climbWide", "hitApproach", "burstWide", "panorama"];
/** Thin altitude ruler at the right edge of the wide cell shots (scale cue). */
export const AltRuler: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [6, 16, 95, 112], [0, 1, 1, 0.55], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ticks = [0, 10000, 20000, 30000, 40000];
  const y = (ft: number) => 900 - (ft / 40000) * 700;
  return (
    <svg width={1920} height={1080} style={{ position: "absolute", zIndex: 20, left: 0, top: 0, opacity: k }}>
      <line x1={1858} y1={y(0)} x2={1858} y2={y(40000)} stroke="rgba(242,232,213,0.75)" strokeWidth={2} />
      {ticks.map((ft) => (
        <g key={ft}>
          <line x1={1850} y1={y(ft)} x2={1866} y2={y(ft)} stroke="rgba(242,232,213,0.75)" strokeWidth={2} />
          <text x={1842} y={y(ft) + 6} textAnchor="end" fontFamily={fonts.body} fontSize={17} fill="rgba(242,232,213,0.8)">{ft === 0 ? "0" : `${ft / 1000}k ft`}</text>
        </g>
      ))}
      <polygon points={`1868,${y(35000)} 1882,${y(35000) - 7} 1882,${y(35000) + 7}`} fill={palette.gold} />
      <text x={1842} y={y(35000) - 10} textAnchor="end" fontFamily={fonts.body} fontWeight={600} fontSize={19} fill={palette.gold}>~35,000 ft · ~10.7 km</text>
    </svg>
  );
};

/** "3D reconstruction" label: first ~3.5 s of the shot, then fades (SKILL "3D scene label"). */
export const ReconTag: React.FC<{ tag: Tag }> = ({ tag }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [4, 14, 95, 112], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (!tag || k <= 0) return null;
  return (
    <div style={{ position: "absolute", zIndex: 20, right: 44, bottom: 34, opacity: k, fontFamily: fonts.body, fontSize: 24, color: "rgba(242,232,213,0.9)", textShadow: "0 1px 4px rgba(0,0,0,0.85), 0 0 12px rgba(0,0,0,0.5)" }}>
      {tag === "scale" ? "3D reconstruction · not to scale" : "3D reconstruction · generic figures"}
    </div>
  );
};

/** Typewriter date card over the opening shot. Special Elite: no Vietnamese diacritics. */
export const DateCard: React.FC = () => {
  const f = useCurrentFrame();
  const line = "18 DEC 1972";
  const n = Math.max(0, Math.min(line.length, Math.floor((f - 18) / 2.5)));
  const out = interpolate(f, [120, 146], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const sub = interpolate(f, [52, 64], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "flex-end", alignItems: "flex-start", padding: "0 0 120px 110px", opacity: out, zIndex: 20 }}>
      <div style={{ fontFamily: fonts.typewriter, fontSize: 64, letterSpacing: 6, color: palette.paper, textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
        {line.slice(0, n)}
        <span style={{ opacity: n < line.length || Math.floor(f / 12) % 2 === 0 ? 0.9 : 0 }}>_</span>
      </div>
      <div style={{ fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 5, color: "rgba(242,232,213,0.8)", marginTop: 8, opacity: sub, textShadow: "0 2px 8px rgba(0,0,0,0.8)" }}>
        NIGHT · OVER HANOI
      </div>
    </AbsoluteFill>
  );
};

/** End card over the panorama: lacquer band, gold rule, "NIGHT 1", then each side's own count of nights. */
export const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const k = interpolate(f, [0, 20], [0, 1], { extrapolateRight: "clamp" });
  const k2 = interpolate(f, [40, 60], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", zIndex: 20 }}>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,17,15,0) 18%, rgba(20,17,15,0.78) 38%, rgba(20,17,15,0.78) 64%, rgba(20,17,15,0) 84%)", opacity: k }} />
      <div style={{ position: "relative", textAlign: "center", opacity: k }}>
        <div style={{ width: 120, height: 2, background: palette.gold, margin: "0 auto 26px", opacity: 0.8 }} />
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 120, color: palette.paper, letterSpacing: 4 }}>NIGHT 1</div>
        {/* QA 2/12: the two-counts line is the balance line → readable: larger, solid paper colour, dark backing */}
        <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 38, color: palette.paper, marginTop: 18, letterSpacing: 1, opacity: k2, background: "rgba(14,12,10,0.78)", padding: "8px 22px", display: "inline-block", textShadow: "0 1px 4px #000" }}>
          of 11 <span style={{ color: palette.gold }}>(U.S. count)</span> · of 12 days and nights <span style={{ color: palette.gold }}>(Vietnamese count)</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const AirDemo: React.FC<{ quality: QualityName; only?: string }> = ({ quality, only }) => {
  const frame = useCurrentFrame();
  const starts = airStarts();
  const total = airFrames();
  const black = interpolate(frame, [0, 14, total - 20, total], [1, 0, 0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shots = AIR_SHOTS.filter((s) => !only || s.id === only);
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#000", fontFamily: fonts.body }}>
        {shots.map((s) => (
          <Sequence key={s.id} from={only ? 0 : starts[s.id]} durationInFrames={s.dur} name={s.id}>
            <AbsoluteFill style={{ filter: s.id === "map" ? undefined : "brightness(1.75) contrast(0.86) saturate(0.92)" }}>
              <s.C dur={s.dur} />
            </AbsoluteFill>
            {s.id === "map" ? null : <Grain />}
            {RULER.includes(s.id) ? <AltRuler /> : null}
            <ReconTag tag={s.tag ?? null} />
            {s.id === "title" ? <DateCard /> : null}
          </Sequence>
        ))}
        {!only || only === "panorama" ? (
          <Sequence from={(only ? 0 : starts.panorama) + AIR_SHOTS[AIR_SHOTS.length - 1].dur - END_CARD} durationInFrames={END_CARD} name="endCard">
            <EndCard />
          </Sequence>
        ) : null}
        {only ? null : <AbsoluteFill style={{ background: "#000", opacity: black }} />}
        {only ? null : <AirDemoSound starts={{ ...starts, twoRows: starts.size }} total={total} />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
