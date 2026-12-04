// b03 Part 2 · "The table" (narration segments 24–56, 328.2 s, recorded). Layout = episodes/b03-geneva-1954/shots-p2.md, plan v2
// (owner decisions 4/12/2026). Times are seconds from the start of the part audio; cuts sit on the segment starts / cue words.
// Every shot is one entry: [id, start, end, render]. Hard cuts between shots (3D shots with people never crossfade, SKILL #14).
import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { QualityContext, QUALITY, QualityName, ClipDurContext } from "../../../components/battle3d/quality";
import { WarRoomMap } from "../../../components/battle3d/map/warRoomMap";
import { CountdownCard } from "../../../components/cards/CountdownCard";
import { DURATION } from "./segs";
import { LineMap, CAM_CENTRAL, CAM_VIETNAM, PLACES } from "./lineMap";
import { EuropeLocator } from "./europeLocator";
import { S3D } from "./slots3d";
import { P2Sound } from "./sound";
import {
  Photo, PH, PhotoPlate, NameTag, TypeStrip, NineSeat, OfferCards, ThreeAccounts, ForAgainst, NameStack, DateCard, DocPage, QuoteCard, type Offer,
} from "./cards";

export const FPS = 30;
export const P2_FRAMES = Math.ceil(DURATION * FPS);

type R = (dur: number) => React.ReactNode;
type Shot = { id: string; a: number; b: number; r: R; design: string };

const IMG = {
  palais: PH("eth_palais_des_nations_1954-05-02_016181.jpg"),
  palaisJardin: PH("eth_palais_jardin_botanique_1954-05-02_016180.jpg"),
  molotov: PH("bundesarchiv_183-23200-0001_molotov_berlin_1954-01-25.jpg"),
  zhou: PH("bundesarchiv_183-25615-0056_zhou_berlin_1954-07-24.jpg"),
  gva175: PH("eth_geneve_1954-05-02_016175.jpg"),
  gva178: PH("eth_geneve_1954-05-02_016178.jpg"),
  gva171: PH("eth_geneve_1954-05-02_016171.jpg"),
  gva179: PH("eth_geneve_1954-05-02_016179.jpg"),
  gva173: PH("eth_geneve_1954-05-02_016173.jpg"),
  jardinUno: PH("eth_jardin_botanique_uno_1954-05-02_016193.jpg"),
  cornavinUno: PH("eth_gare_cornavin_uno_1954-05-02_016189.jpg"),
  jardin: PH("eth_jardin_botanique_1954-05-02_016190.jpg"),
  cornavin: PH("eth_cornavin_1954-05-02_016188.jpg"),
  bellevue: PH("eth_genf_bellevue_1954-09-03_017795.jpg"),
  bern: PH("eth_bern_altstadt_1954-04-04_016062.jpg"),
  concierge: PH("vandepoll_252-9318_concierge_krant_paris_1954.jpg"),
  post: PH("vandepoll_252-9307_concierge_post_paris_1954.jpg"),
  bourbon: PH("vandepoll_191-0393_palais_bourbon_1935.jpg"),
};

const OFFERS: Offer[] = [
  { head: "FRANCE · 8 MAY", phrase: "“regular units … in delimited zones”", source: "French proposal, 8 May 1954 · U.S. delegation text, FRUS 1952–54, vol. XVI, doc. 459", litAt: 0, phraseAt: 0 },
  { head: "DRV · 10 MAY", phrase: "“free general elections in Vietnam”", source: "DRV proposal, 10 May 1954 · FRUS 1952–54, vol. XVI, doc. 478", litAt: 0 },
  { head: "STATE OF VIETNAM · 12 MAY", phrase: "“the only state qualified legally to represent Vietnam”", source: "State of Vietnam proposal, 12 May 1954 · FRUS 1952–54, vol. XVI, doc. 497", litAt: 0 },
];
const withTimes = (o: Offer[], t: Partial<Offer>[]) => o.map((c, i) => ({ ...c, ...t[i] }));

const SHOTS: Shot[] = [
  { id: "S01", a: 0, b: 2.8, design: "photo:palais", r: (d) => <Photo dur={d} src={IMG.palais} move={{ z0: 1.0, z1: 1.06 }} caption="Palais des Nations, Geneva · 2 May 1954" capAt={[0.3, 2.5]} /> },
  { id: "S02", a: 2.8, b: 11.6, design: "nineseat", r: (d) => (
    <NineSeat dur={d} flags view="top" sheet="dark" plate={<AbsoluteFill style={{ filter: "brightness(1.35)" }}><PhotoPlate src={IMG.palaisJardin} /></AbsoluteFill>} lit={{ drv: 0.1, fr: 5.1, sov: 6.4 }}
      names={[{ id: "drv", text: "Phạm Văn Đồng (Fam Van Dong)", at: 0.5, until: 4.6 }, { id: "sov", text: "Bảo Đại (Bow Dye)'s government", at: 7.0, until: 8.5 }]} />
  ) },
  { id: "S03", a: 11.6, b: 17.6, design: "photo:gva175", r: (d) => <Photo dur={d} src={IMG.gva175} move={{ x0: -2, x1: 2, z0: 1.08, z1: 1.08 }} /> },
  { id: "S04", a: 17.6, b: 20.7, design: "photo:zhou", r: (d) => <Photo dur={d} src={IMG.zhou} move={{ x0: -3, y0: -7, z0: 1.1, x1: -3.5, y1: -8, z1: 1.16 }} caption="Zhou Enlai (centre, dark suit) · Berlin, 24 July 1954" capAt={[0.3, 2.8]} /> },
  { id: "S05", a: 20.7, b: 24.4, design: "photo:molotov", r: (d) => <Photo dur={d} src={IMG.molotov} fit="blurfill" move={{ z0: 1.0, z1: 1.05 }} caption="Molotov arrives at the Soviet embassy · Berlin, 25 January 1954" capAt={[0.3, 3.4]} /> },
  { id: "S06", a: 24.4, b: 30.1, design: "nineseat#2", r: (d) => (
    <NineSeat dur={d} flags view="tilt" sheet="cream" plate={<PhotoPlate src={IMG.gva171} />}
      lit={{ drv: 0, fr: 0, sov: 0, kh: 0.4, la: 0.4, prc: 0.4, su: 0.4, uk: 0.4, us: 3.6 }}
      ring={{ ids: ["su", "uk"], label: "CO-CHAIRS, IN TURN", at: 1.6, until: 5.4 }}
      names={[{ id: "su", text: "Molotov", at: 1.6, until: 5.4 }, { id: "uk", text: "Eden", at: 1.6, until: 5.4 }]} />
  ) },
  { id: "S07", a: 30.1, b: 34.3, design: "photo:gva178", r: (d) => (
    <Photo dur={d} src={IMG.gva178} move={{ x0: -14, y0: 6, z0: 1.45, x1: -16, y1: 7, z1: 1.55 }}><NameTag name="John Foster Dulles" role="U.S. Secretary of State" at={2.3} until={3.9} /></Photo>
  ) },
  { id: "S08", a: 34.3, b: 40.4, design: "datecard", r: (d) => <DateCard dur={d} plate={<S3D.RoomI dur={d} label={false} />} big="3 MAY" bigAt={0.5} sub="8 MAY · INDOCHINA TALKS OPEN" subAt={2.4} /> },
  { id: "S09a", a: 40.4, b: 45.6, design: "photo:jardinUno", r: (d) => (
    <Photo dur={d} src={IMG.jardinUno} move={{ y0: 1, y1: -1, z0: 1.06, z1: 1.1 }}><NameTag name="Walter Bedell Smith" role="Under Secretary of State" at={1.9} until={4.8} /></Photo>
  ) },
  { id: "S09b", a: 45.6, b: 50.1, design: "photo:cornavinUno", r: (d) => (
    <Photo dur={d} src={IMG.cornavinUno} move={{ z0: 1.1, z1: 1.02 }} />
  ) },
  { id: "S10", a: 50.1, b: 56.7, design: "3d:RoomA", r: (d) => (<><S3D.RoomA dur={d} /><TypeStrip text="8 MAY · 16:35" at={0.9} until={4.4} y={120} /></>) },
  { id: "S11", a: 56.7, b: 60.4, design: "3d:RoomB", r: (d) => <S3D.RoomB dur={d} /> },
  { id: "S12", a: 60.4, b: 66.0, design: "3d:RoomH", r: (d) => (<><S3D.RoomH dur={d} /><NameTag name="Pathet Lao · Khmer Issarak" role="the movements the DRV asked to invite" at={0.9} until={4.6} /></>) },
  { id: "S13", a: 66.0, b: 74.5, design: "foragainst", r: (d) => <ForAgainst dur={d} plate={<S3D.RoomA2 dur={d} label={false} />} aAt={0.3} bAt={3.3} /> },
  { id: "S14", a: 74.5, b: 76.8, design: "3d:RoomC", r: (d) => (<><AbsoluteFill style={{ filter: "brightness(0.86) saturate(0.85)" }}><S3D.RoomC dur={d} /></AbsoluteFill><TypeStrip text="19:40" at={0.2} until={1.95} big y={420} /></>) },
  { id: "S15", a: 76.8, b: 84.0, design: "offers", r: (d) => (
    <OfferCards dur={d} plate={<PhotoPlate src={IMG.jardin} />} typeAt={0.2} cam={[{ t: 0, focus: "wide" }, { t: 3.2, focus: "wide" }, { t: 4.4, focus: 0 }]}
      cards={withTimes(OFFERS, [{ litAt: 0.2, phraseAt: 4.1 }, { litAt: 99 }, { litAt: 99 }]).map((c, i) => (i === 0 ? c : { ...c, phrase: undefined, big: undefined }))} />
  ) },
  { id: "S16", a: 84.0, b: 89.2, design: "3d:RoomD", r: (d) => <S3D.RoomD dur={d} /> },
  { id: "S17", a: 89.2, b: 120.4, design: "offers#2", r: (d) => (
    <OfferCards dur={d} plate={<PhotoPlate src={IMG.cornavin} />} typeAt={-5}
      cam={[{ t: 0, focus: 0 }, { t: 3.8, focus: 1 }, { t: 13.8, focus: "wide" }, { t: 19.8, focus: 2 }, { t: 27.2, focus: "wide" }]}
      cards={withTimes(OFFERS, [{ litAt: -1, phraseAt: -1 }, { litAt: 2.6, phraseAt: 4.6 }, { litAt: 14.2, phraseAt: 22.3 }]).map((c, i) =>
        i === 2 ? c : c)} />
  ) },
  { id: "S18", a: 120.4, b: 123.2, design: "linemap:empty", r: (d) => <LineMap dur={d} cam={CAM_VIETNAM} empty push={0.03} legend={[{ kind: "faint", text: "No line proposed yet (May 1954)" }]} /> },
  { id: "S19", a: 123.2, b: 127.0, design: "europe", r: (d) => <EuropeLocator dur={d} cam={{ lon: 4.2, lat: 47.6, span: 15 }} red="paris" grey={["geneva", "bern"]} date="PARIS · 12 JUNE" /> },
  { id: "S20", a: 127.0, b: 130.8, design: "photo:concierge", r: (d) => <Photo dur={d} src={IMG.concierge} move={{ z0: 1.04, z1: 1.1 }} caption="Paris, 1954" capAt={[0.3, 3.4]} /> },
  { id: "S21", a: 130.8, b: 133.3, design: "photo:bourbon", r: (d) => (
    <Photo dur={d} src={IMG.bourbon} bright={1.3} move={{ x0: 4, y0: 24, z0: 1.7, x1: 2, y1: 24, z1: 1.74 }} caption="Palais Bourbon (National Assembly), Paris · photographed 1935" capAt={[0.3, 2.2]} />
  ) },
  { id: "S21b", a: 133.3, b: 140.0, design: "namestack:mf", r: (d) => (
    <NameStack dur={d} plate={<EuropeLocator dur={d} cam={{ lon: 2.4, lat: 48.6, span: 6 }} red="paris" grey={[]} date="" redAt={99} />} head="PARIS · 17 JUNE" rows={[{ name: "Pierre Mendès France", role: "asks the National Assembly for its confidence", at: 0.3 }]} />
  ) },
  { id: "S22", a: 140.0, b: 149.4, design: "countdown", r: (d) => <CountdownCard dur={d} variant="cream" today="17 JUNE" ringAt={6.3} plate={<PhotoPlate src={IMG.post} />} /> },
  { id: "S23", a: 149.4, b: 155.6, design: "photo:gva173", r: (d) => <Photo dur={d} src={IMG.bellevue} move={{ x0: -4, x1: 4, z0: 1.12, z1: 1.12 }} /> },
  { id: "S24", a: 155.6, b: 163.4, design: "namestack", r: (d) => (
    <NameStack dur={d} plate={<S3D.RoomG dur={d} label={false} />} head="STATE OF VIETNAM · FROM 16 JUNE"
      rows={[{ name: "Trần Văn Đỗ (Chun Van Doh)", role: "foreign minister, head of delegation", at: 0.6 }, { name: "Ngô Đình Diệm (No Ding Zee-em)", role: "named prime minister", at: 4.8 }]} />
  ) },
  { id: "S25", a: 163.4, b: 167.2, design: "europe#2", r: (d) => <EuropeLocator dur={d} cam={{ lon: 7.0, lat: 46.6, span: 5.5 }} red="bern" grey={["geneva"]} date="BERN · 23 JUNE" /> },
  { id: "S26", a: 167.2, b: 172.6, design: "photo:bern", r: (d) => <Photo dur={d} src={IMG.bern} move={{ z0: 1.02, z1: 1.1 }} caption="Bern, April 1954" capAt={[0.4, 5.0]} /> },
  { id: "S27", a: 172.6, b: 178.4, design: "doc:d815", r: (d) => (
    <DocPage dur={d} markAt={1.6} head={["SECTO 517 · GENEVA, JUNE 24, 1954", "FROM THE U.S. DELEGATION"]}
      lines={[{ text: "… military aspects must be disposed of" }, { text: "before other aspects can be taken up." }, { text: "A cessation of hostilities is primary goal.", mark: true }, { text: "…" }]}
      label="U.S. delegation cable, 24 June 1954, relaying a French account · not Zhou's own words · FRUS 1952–54, vol. XVI, doc. 815" />
  ) },
  { id: "S28", a: 178.4, b: 186.75, design: "linemap:two", r: (d) => (
    <LineMap dur={d} cam={CAM_CENTRAL} push={0.05} date="END OF JUNE 1954"
      lines={[{ lat: 18, t0: 2.6, tone: "gold", label: "18°N" }, { lat: 13, t0: 4.4, tone: "gold", label: "13°N" }]}
      legend={[{ kind: "line", text: "Lines on the table, end of June (U.S. records)", tone: "gold" }]} />
  ) },
  { id: "S29", a: 186.75, b: 193.64, design: "3d:CoastT18", r: (d) => <S3D.CoastT18 dur={d} /> },
  { id: "S30", a: 193.64, b: 199.9, design: "3d:CoastT13", r: (d) => <S3D.CoastT13 dur={d} /> },
  { id: "S31", a: 199.9, b: 208.16, design: "linemap:bar", r: (d) => (
    <LineMap dur={d} cam={[{ t: 0, ...CAM_CENTRAL, span: 12.5 }, { t: 6, ...CAM_CENTRAL }]} push={0} date="END OF JUNE 1954"
      lines={[{ lat: 18, t0: -2, tone: "gold", label: "18°N" }, { lat: 13, t0: -2, tone: "gold", label: "13°N" }]}
      coastPins={[{ at: PLACES.deoNgang, text: "Ngang pass", t0: 0.2 }, { at: PLACES.tuyHoa, text: "Tuy Hòa", t0: 0.2 }]}
      measure={{ t0: 1.1, text: "our calculation" }} legend={[{ kind: "line", text: "Lines on the table, end of June (U.S. records)", tone: "gold" }]} />
  ) },
  { id: "S32", a: 208.16, b: 213.0, design: "3d:R19Wide", r: (d) => <S3D.R19Wide dur={d} /> },
  { id: "S33", a: 213.0, b: 216.0, design: "3d:R19Side", r: (d) => (<><S3D.R19Side dur={d} /><TypeStrip text="24 JUNE 1954" at={0.3} until={2.7} y={120} /></>) },
  { id: "S34", a: 216.0, b: 221.4, design: "3d:R19Slope", r: (d) => <S3D.R19Slope dur={d} /> },
  { id: "S35", a: 221.4, b: 225.6, design: "3d:R19Turn", r: (d) => <S3D.R19Turn dur={d} /> },
  { id: "S36", a: 225.6, b: 228.91, design: "3d:R19Ambush", r: (d) => (<><S3D.R19Ambush dur={d} /><NameTag name="Đắk Pơ (Dak Puh)" at={0.8} until={3.0} /></>) },
  { id: "S37", a: 228.91, b: 233.6, design: "map:liuzhou", r: (d) => (
    <WarRoomMap dur={d} cam={{ lon: 108.4, lat: 20.6, span: 22 }} push={0.04} fadeIn={1} airfields={false} rail={false} towns={["hanoi"]}
      hide={["NORTH VIETNAM", "SOUTH VIETNAM"]} highlight={{ at: [109.41, 24.33], label: "Liuzhou", t0: 0.4, big: true }}
      labels={[{ at: [105.3, 19.6], text: "VIETNAM", caps: true, size: 28, tone: "faint" }, { at: [114.2, 18.6], text: "East Sea", italic: true, size: 30, tone: "faint", font: "title" }]} legend={[{ kind: "red", text: "Meeting place, 3–5 July 1954" }]} date="3-5 JULY 1954" />
  ) },
  { id: "S38", a: 233.6, b: 239.1, design: "namestack#2", r: (d) => (
    <NameStack dur={d} plate={<S3D.RoomE dur={d} label={false} />} head="LIUZHOU · 3-5 JULY" rows={[{ name: "Zhou Enlai", at: 0.4 }, { name: "Hồ Chí Minh", role: "and the Vietnamese leadership", at: 0.4 }]} />
  ) },
  { id: "S39", a: 239.1, b: 245.6, design: "3d:CoastT16", r: (d) => <S3D.CoastT16 dur={d} /> },
  { id: "S39b", a: 245.6, b: 248.54, design: "linemap:16", r: (d) => (
    <LineMap dur={d} cam={{ ...CAM_CENTRAL, lat: 15.6 }} push={0.04} legend={[{ kind: "line", text: "Lines on the table, end of June (U.S. records)", tone: "gold" }, { kind: "red", text: "16th parallel (Vietnamese records, per Asselin)" }]}
      lines={[{ lat: 18, t0: -2, tone: "gold", label: "18°N" }, { lat: 13, t0: -2, tone: "gold", label: "13°N" }, { lat: 16, t0: 0.8, t1: 2.0, tone: "red", label: "16°N" }]} />
  ) },
  // China section: three equal cards, exact labels; each close-up 9.5 s; the four wides use four camera positions
  { id: "S40", a: 248.54, b: 252.84, design: "accounts", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomF dur={d} label={false} />} litAt={[0.4, 0.4, 0.4]} view={{ mode: "wide", angle: "straight" }} /> },
  { id: "S41", a: 252.84, b: 262.3, design: "accounts:c1", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomE dur={d} label={false} />} litAt={[0, 0, 0]} view={{ mode: "close", i: 0 }} /> },
  { id: "S42", a: 262.3, b: 267.99, design: "accounts:w1", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomA2 dur={d} label={false} />} litAt={[0, 99, 99]} view={{ mode: "wide", angle: "left" }} /> },
  { id: "S43", a: 267.99, b: 277.5, design: "accounts:c2", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomG dur={d} label={false} />} litAt={[0, 0, 0]} view={{ mode: "close", i: 1 }} /> },
  { id: "S44", a: 277.5, b: 289.0, design: "accounts:w2", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomH dur={d} label={false} />} litAt={[0, 0, 4.0]} view={{ mode: "wide", angle: "right" }} /> },
  { id: "S45", a: 289.0, b: 298.5, design: "accounts:c3", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomB dur={d} label={false} />} litAt={[0, 0, 0]} view={{ mode: "close", i: 2 }} /> },
  { id: "S46", a: 298.5, b: 308.4, design: "accounts:w3", r: (d) => <ThreeAccounts dur={d} plate={<S3D.RoomA dur={d} label={false} />} litAt={[0, 0, 0]} view={{ mode: "wide", angle: "high" }} /> },
  { id: "S47", a: 308.4, b: 315.8, design: "quote:dulles", r: (d) => (
    <QuoteCard dur={d} plate={<S3D.RoomC dur={d} label={false} />} head="29 MARCH 1954 · NEW YORK" headAt={0.3} phrase="“should be met by united action”" phraseAt={1.8}
      source="John Foster Dulles, “The Threat of a Red Asia”, Overseas Press Club, New York · Department of State Bulletin, 12 April 1954" />
  ) },
  { id: "S48", a: 315.8, b: 320.87, design: "3d:RoomI", r: (d) => <S3D.RoomI dur={d} /> },
  { id: "S49", a: 320.87, b: DURATION, design: "countdown#2", r: (d) => (
    <CountdownCard dur={d} variant="lacquer" today="15 JULY" fromDay="5 JULY" ringAt={3.2} plate={<S3D.RoomE dur={d} label={false} />} note="Vietnamese party Central Committee meets" noteAt={1.2} />
  ) },
];
export const P2_SHOTS = SHOTS.map(({ id, a, b, design }) => ({ id, a, b, design }));

export const B03Part2: React.FC<{ quality: QualityName; only?: string }> = ({ quality, only = "" }) => {
  const shots = only ? SHOTS.filter((s) => only.split(",").includes(s.id)) : SHOTS;
  return (
    <QualityContext.Provider value={QUALITY[quality]}>
      <AbsoluteFill style={{ background: "#000" }}>
        {shots.map((s) => {
          const from = Math.round(s.a * FPS);
          const dur = Math.max(1, Math.round(s.b * FPS) - from);
          return (
            <Sequence key={s.id} from={from} durationInFrames={dur} name={s.id}>
              <ClipDurContext.Provider value={dur}>
                {/* maps start their clock 1 frame in: WarRoomMap is transparent on its own frame 0 (black blink; Part 1 fix 16cde5c) */}
                {/^(linemap|map:)/.test(s.design) ? <Sequence from={-1} layout="none">{s.r(dur + 1)}</Sequence> : s.r(dur)}
              </ClipDurContext.Provider>
            </Sequence>
          );
        })}
        <Audio src={staticFile("episodes/b03-geneva-1954/narration-24-56.mp3")} />
        {only ? null : <P2Sound shots={P2_SHOTS} />}
      </AbsoluteFill>
    </QualityContext.Provider>
  );
};
