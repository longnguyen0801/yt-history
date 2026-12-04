// b03 Part 1 · Cold open + "The valley" (narration segments 1–23, recorded 4/12/2026). Shot list = episodes/b03-geneva-1954/shots-p1.md
// (48 shots, cut points on spoken words from timeline.ts). 3D shots come from the builders' registries (shots/registry*.ts);
// maps, document pages, cards and overlays are here. Compositions: B03Part1 (high), B03Part1Standard (review renders).
import React from "react";
import { AbsoluteFill, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Audio } from "@remotion/media";
import { QUALITY, QualityContext, ClipDurContext, type QualityName } from "../../../components/battle3d/quality";
import { DocumentExcerpt } from "../../../components/documents/DocumentExcerpt";
import { SHOTS_3D } from "./shots";
import { BigDate, ReconTag, LowerLabel, CornerDate, ChapterOverlay, TwoAccountsOverlay, Pending, Grain, PhotoShot } from "./overlays";
import {
  MapValleyRing, MapNorthwest, MapRoute, MapSiege, MapJuly1954, MapGeneva, MapParis, MapLaos, MapSaigon, MapLaiChau, MapMay8, MapValleyStill, type SiegeCue,
} from "./maps";
import { P1_DURATION } from "./timeline";
import { P1Sound } from "./sound";

export const FPS = 30;
export const P1_END = 210.5; // s: narration ends 209.457 + a short tail on the July map
export const part1Frames = () => Math.round(P1_END * FPS);

type C = React.FC<{ dur: number }>;
type Shot = { id: string; t: number; C?: C; what?: string; recon?: boolean; fade?: number };

// relative helpers: x = absolute seconds, s = shot start
const r = (x: number, s: number) => Number((x - s).toFixed(2));

// ---- siege cues (member ids from map/dbpGeo.ts; "hq" = command post)
const FALL_MAR = ["beatrice", "gabrielle", "am12"];
const FALL_APR = [...FALL_MAR, "d1", "d2", "e1", "h6", "h1"];
const FALL_END = ["d3", "d5", "e4", "e10", "h2", "h3", "h4", "h5", "h7", "claudine"];
const SIEGE56: SiegeCue[] = [
  { t: 0, red: [], fall: [], date: "13 MAR – 7 MAY 1954" },
  { t: r(133.97, 129.55), red: ["beatrice"], fall: [], date: "13 MARCH 1954", labels: ["beatrice"] },
];
const SIEGE_N: SiegeCue[] = [
  { t: 0, red: [], fall: ["beatrice"], date: "13 MARCH 1954", labels: ["beatrice"] },
  { t: r(140.97, 137.7), red: ["gabrielle"], fall: ["beatrice"], date: "15 MARCH 1954", labels: ["gabrielle"] },
  { t: r(144.64, 137.7), red: ["am12"], fall: ["beatrice", "gabrielle"], date: "17 MARCH 1954", labels: ["annemarie"] },
];
const SIEGE_END: SiegeCue[] = [
  { t: 0, red: ["e2"], fall: FALL_APR, date: "6–7 MAY 1954", labels: ["eliane"] },
  { t: r(172.16, 169.8), red: [], fall: [...FALL_APR, "e2"], date: "7 MAY 1954" },
  { t: r(175.1, 169.8), red: ["hq"], fall: [...FALL_APR, "e2", ...FALL_END], date: "7 MAY 1954" },
  { t: r(176.6, 169.8), red: [], fall: [...FALL_APR, "e2", ...FALL_END, "hq"], date: "7 MAY 1954" },
];

const DOC_D454 = {
  heading: "Saigon, November 21, 1953—4 p.m.",
  text:
    "General Navarre told me last night he was much encouraged over success of three-battalion parachute drop in Dien Bien Phu … " +
    "He had absolute intelligence that Viet Minh planned to take Lai Chau. He must resist this not because of importance in itself of Lai Chau … " +
    "for expanding guerrilla operations which were harassing Viet Minh rear with increasing success.",
  highlight: "for expanding guerrilla operations",
  source: "FRUS 1952–1954, vol. XIII, part 1, doc. 454 · The Ambassador at Saigon (Heath) to the Department of State · telegram",
};
const DOC_D845 = {
  heading: "Editorial Note",
  text:
    "At 6 p.m., May 7, 1954, Paris time, Ambassador Dillon delivered the following message … " +
    "The message was passed immediately to President Coty and read in the emergency Cabinet meeting then in session.",
  highlight: "At 6 p.m., May 7, 1954, Paris time",
  source: "FRUS 1952–1954, vol. XIII, part 2, doc. 845 · Editorial Note",
};

const S: Shot[] = [
  // ---------------- cold open (3D block A)
  { id: "p1-gunBreech", t: 0, recon: true },
  { id: "p1-himLamTele", t: 2.55 },
  { id: "p1-crewFace", t: 4.7 },
  { id: "p1-flakFar", t: 6.69 },
  { id: "p1-ringFlashes", t: 9.6 },
  { id: "p1-frTrenchDuck", t: 12.55 },
  { id: "p1-gunSide", t: 15.5 },
  { id: "p1-dakotaFinal", t: 17.4 },
  { id: "p1-wheelPSP", t: 20.2 },
  { id: "p1-trenchChutes", t: 22.25 },
  { id: "p1-may7Rise", t: 25.9 },
  { id: "p1-mapToGeneva", t: 30.45, C: ({ dur }) => <MapGeneva dur={dur} pinAt={r(32.93, 30.45)} /> },
  {
    id: "p1-palais", t: 33.6,
    // I2: ETH-Bibliothek Zürich, Werner Friedli, LBS_H1-016181, CC BY-SA 4.0 (owner approved 4/12/2026); scaled in to hide the film border
    C: () => (
      <PhotoShot src="episodes/b03-geneva-1954/photos/eth_palais_des_nations_1954-05-02_016181.jpg" from={[1.14, 0, 0]} to={[1.26, -1.5, -2]} bright={1.05}
        caption="Palais des Nations, Geneva · photographed 2 May 1954 · ETH-Bibliothek Zürich / Werner Friedli, CC BY-SA 4.0" />
    ),
  },

  { id: "p1-ringRed", t: 39.45, C: ({ dur }) => <MapValleyRing dur={dur} ringAt={r(41.5, 39.45)} /> },
  // ---------------- Part 1 · The valley
  { id: "p1-indochinaNW", t: 44.55, C: ({ dur }) => <MapNorthwest dur={dur} cues={{ nw: r(46.76, 44.55), laos: r(49.53, 44.55), hanoi: r(50.86, 44.55) }} /> },
  { id: "p1-castorFleet", t: 52.25, recon: true },
  { id: "p1-castorCanopies", t: 55.6 },
  { id: "p1-castorLand", t: 58.5 },
  { id: "p1-pspLay", t: 61.45 },
  { id: "p1-mapLaos", t: 65.47, C: ({ dur }) => <MapLaos dur={dur} slideAt={r(71.9, 65.47)} /> },
  { id: "p1-digIn", t: 74.4, recon: true },
  { id: "p1-mapSaigon", t: 79.6, C: MapSaigon },
  { id: "p1-mapLaiChau", t: 84.45, C: ({ dur }) => <MapLaiChau dur={dur} pinAt={r(87.59, 84.45)} /> },
  { id: "p1-docHeath", t: 89.8, C: () => <DocumentExcerpt {...DOC_D454} /> },
  { id: "p1-vmColumn", t: 93.95, recon: true },
  { id: "p1-gunRoadDusk", t: 98.2 },
  {
    id: "p1-routeMap", t: 102.55,
    C: ({ dur }) => <MapRoute dur={dur} trackLabel={false} c={{ start: r(104.02, 102.55), tq: r(105.77, 102.55), yb: r(106.87, 102.55), ll: r(108.57, 102.55), tg: r(110.98, 102.55) }} />,
  },
  {
    id: "p1-lastStretch", t: 111.2,
    C: ({ dur }) => (
      <MapRoute dur={dur} trackLabel={false} cam={[{ t: 0, lon: 103.3, lat: 21.5, span: 0.95 }, { t: dur / 30, lon: 103.16, lat: 21.47, span: 0.8 }]}
        c={{ start: -9, tq: -9, yb: -9, ll: -9, tg: -0.5, track: r(112.96, 111.2) }} />
    ),
  },
  { id: "p1-trackTopDown", t: 114.6, recon: true },
  { id: "p1-roadWiden", t: 120.0 },
  { id: "p1-portersFront", t: 122.55 },
  { id: "p1-haulCrest", t: 126.3 },
  { id: "p1-siege56", t: 129.55, C: ({ dur }) => <MapSiege dur={dur} cues={SIEGE56} cam={{ lon: 103.012, lat: 21.38, span: 0.2 }} /> },
  { id: "p1-himLamNight", t: 134.5, recon: true },
  { id: "p1-siegeNorth", t: 137.7, C: ({ dur }) => <MapSiege dur={dur} cues={SIEGE_N} cam={[{ t: 0, lon: 103.012, lat: 21.395, span: 0.16 }, { t: dur / 30, lon: 103.005, lat: 21.402, span: 0.15 }]} /> },
  { id: "p1-banKeoMist", t: 147.3, recon: true },
  { id: "p1-eastAssault", t: 153.55 },
  { id: "p1-eastReverse", t: 156.1 },
  { id: "p1-airstripSap", t: 158.2 },
  { id: "p1-a1Far", t: 162.3 },
  { id: "p1-a1Column", t: 166.0 },
  { id: "p1-siegeEnd", t: 169.8, C: ({ dur }) => <MapSiege dur={dur} cues={SIEGE_END} cam={[{ t: 0, lon: 103.012, lat: 21.386, span: 0.1 }, { t: dur / 30, lon: 103.013, lat: 21.385, span: 0.085 }]} /> },
  { id: "p1-mapParis", t: 177.5, C: ({ dur }) => <MapParis dur={dur} pinAt={r(177.76, 177.5)} /> },
  { id: "p1-docDillon", t: 181.1, C: () => <DocumentExcerpt {...DOC_D845} /> },
  { id: "p1-bunkerMay7", t: 187.1, recon: true },
  { id: "p1-mapMay8", t: 191.7, C: MapMay8 },
  { id: "p1-dawnColumn", t: 197.6, recon: true },
  { id: "p1-july54", t: 201.35, C: ({ dur }) => <MapJuly1954 dur={dur} zonesAt={r(204.19, 201.35)} redAt={r(205.0, 201.35)} /> },
];

/** last 0.6 s of #11: the 3D valley (top-down, same framing) dissolves into the map */
const May7ToMap: React.FC = () => {
  const f = useCurrentFrame();
  const dur = Math.round((30.45 - 25.9) * FPS);
  const k = interpolate(f, [dur - 18, dur - 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return k > 0 ? <MapValleyStill dur={dur} k={k} /> : null;
};

/** Text overlays per shot (seconds relative to the shot start). Text never crosses a cut. */
const OVER: Record<string, React.ReactNode> = {
  "p1-himLamTele": <LowerLabel main="Điện Biên Phủ" sub="Dee-en Bee-en Foo · 13 March 1954" at={0.2} />,
  "p1-ringFlashes": <BigDate text="13 MARCH 1954 · 17:05" at={0.3} out={2.6} size={84} />,
  "p1-may7Rise": (
    <>
      <BigDate text="7 MAY 1954" at={0.5} out={2.6} />
      <May7ToMap />
    </>
  ),
  "p1-mapToGeneva": <BigDate text="GENEVA · 8 MAY · 4:35 P.M." at={0.6} out={2.9} size={72} pos="low" />,
  "p1-indochinaNW": <ChapterOverlay kicker="Part 1" title="THE VALLEY" />,
  "p1-castorFleet": <BigDate text="20 NOV 1953" at={0.45} out={2.95} />,
  "p1-mapSaigon": <LowerLabel main="General Henri Navarre" sub="Commander in Chief, French Union forces in Indochina · no open-licence photo" at={0.8} out={4.4} />,
  "p1-trackTopDown": <LowerLabel main="≈100 km · Tuần Giáo → Điện Biên Phủ" sub="horse track, widened for trucks · Võ Nguyên Giáp, via Nhân Dân" at={r(118.8, 114.6)} out={5.1} />,
  "p1-siege56": <BigDate text="56 DAYS" at={r(130.9, 129.55)} out={r(132.75, 129.55)} size={120} />,
  "p1-siegeNorth": (
    <>
      <LowerLabel main="Him Lam" sub="Him Lahm · French: Béatrice" at={0.2} out={3.0} />
      <LowerLabel main="Độc Lập" sub="Dop Lup · French: Gabrielle" at={r(140.97, 137.7)} out={r(144.4, 137.7)} />
      <LowerLabel main="Bản Kéo" sub="Ban Keh-oh · French: Anne-Marie" at={r(144.64, 137.7)} out={9.3} />
    </>
  ),
  "p1-banKeoMist": (
    <TwoAccountsOverlay
      left={{ head: "French account", word: "abandoned", src: "Peccavet, Journal de marche, 17 March", at: 0.3 }}
      right={{ head: "Vietnamese accounts", word: "surrendered", src: "Nhân Dân, battle chronology", at: r(149.0, 147.3) }}
    />
  ),
  "p1-eastAssault": <CornerDate text="30 MARCH 1954" at={0.25} out={2.3} />,
  "p1-airstripSap": <CornerDate text="APRIL 1954" at={0.3} out={2.4} />,
  "p1-a1Far": <CornerDate text="6 MAY 1954" at={0.3} out={2.3} />,
  "p1-a1Column": <LowerLabel main="Hill A1" sub="French: Éliane 2" at={0.4} out={3.4} />,
  "p1-mapParis": <BigDate text="PARIS · 7 MAY" at={0.4} out={3.3} size={80} pos="low" />,
  "p1-mapMay8": <LowerLabel main="Hồ Chí Minh" sub="Ho Chee Min · letter to the soldiers and civilian porters, 8 May 1954" at={r(195.58, 191.7)} out={5.6} />,
};

export const B03Part1: React.FC<{ quality: QualityName; only?: string }> = ({ quality, only }) => {
  const frame = useCurrentFrame();
  const total = part1Frames();
  const list = only ? S.filter((s) => s.id === only) : S;
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#000" }}>
        {list.map((s) => {
          const i = S.indexOf(s);
          const from = Math.round(s.t * FPS);
          const to = Math.round((S[i + 1]?.t ?? P1_END) * FPS);
          const dur = to - from;
          const reg = SHOTS_3D[s.id];
          const Comp: C | undefined = s.C ?? reg?.C;
          return (
            <Sequence key={s.id} from={only ? 0 : from} durationInFrames={dur} name={s.id}>
              <ClipDurContext.Provider value={dur}>
                {/* 2D shots (maps, pages, photo) start their clock 1 frame in: WarRoomMap is fully transparent on its own frame 0 (black blink, SKILL) */}
                {Comp ? (s.C ? <Sequence from={-1} layout="none"><Comp dur={dur + 1} /></Sequence> : <Comp dur={dur} />) : <Pending id={s.id} what={s.what ?? "3D shot (builder)"} />}
                {s.recon ? <ReconTag /> : null}
                {OVER[s.id] ?? null}
              </ClipDurContext.Provider>
            </Sequence>
          );
        })}
        <Grain k={0.08} />
        {/* fade out at the very end of the part (the coordinator joins parts; keep a short clean tail) */}
        {only ? null : <AbsoluteFill style={{ background: "#000", opacity: interpolate(frame, [total - 12, total], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }), pointerEvents: "none" }} />}
        {only ? null : <Audio src={staticFile("episodes/b03-geneva-1954/narration-1-23.mp3")} />}
        {only ? null : <P1Sound />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};

export const P1_SHOTS = S;
export { P1_DURATION, PhotoShot };
