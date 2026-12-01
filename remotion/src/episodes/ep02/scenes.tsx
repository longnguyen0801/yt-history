import { useSceneFrames } from "../../components/scene/SpokenTiming";
import React from "react";
import { AbsoluteFill, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { PhotoSequence, Shot } from "../../components/brand/PhotoSequence";
import { Paper } from "../../components/brand/Paper";
import { fonts, palette } from "../../components/brand/theme";
import { hasNonAscii } from "../../components/text/TypewriterLine";
import type { SideLine } from "../../components/cards/SideCountCard";
import { ScanHighlight, Mark } from "../../components/documents/ScanHighlight";
import { TableDiagram } from "../../components/maps/TableDiagram";
import { WarRoomMap, BOUNDS, PLACES, Bounds } from "../../components/maps/WarRoomMap";
import { Fade } from "../../components/scene/Fade";
import { SegTiming, SegmentTiming, Spoken } from "../../components/scene/SpokenTiming";

// Episode 02 "The Only Woman at the Table". One entry per narration segment n (timeline.json), built from
// episodes/02-nguyen-thi-binh/shots.md (column "Đoạn" = n). Rules (CLAUDE.md): full-screen photos / maps / real records,
// little text, captions only when needed, at most ONE red element per frame, real people only in real photos.
// Every quote on screen is copied from script.md / sources.md. Every photo has an a.. row in assets.csv.
// `at("word")` = frame within the segment when that word is spoken (speech text: ASCII spellings, "Bing", "Tyew").
// Inside a <Beats> child, frames restart at the cut, so marks use `at("x") - cut`.

type At = (phrase: string, fallback?: number, nth?: number) => number;
const sp = (fn: (at: At) => React.ReactNode) => <Spoken>{fn}</Spoken>;

// ---------------------------------------------------------------- photos (assets.csv a.., b..)
// Declared as `const X = shot(file, caption, credit)` with string literals, so tools/credits.py can read them (file = assets.csv `file`).
// Caption = what the photo shows (on screen only with CAP, i.e. when date/place differ or it identifies who is who).
// Credit names the holder and licence; "attribution" marks licences that require a credit but are not CC.
const IMG = "episodes/02-nguyen-thi-binh/img/";
type V = { x: number; y: number; zoom: number };
const CAP: Partial<Shot> = { onScreen: true };
const shot =
  (file: string, caption: string, credit: string) =>
  (at = 0, from?: V, to?: V, extra: Partial<Shot> = {}): Shot => ({ src: IMG + file.replace(/\.tif$/, ".jpg"), caption, credit, at, from, to, onScreen: false, ...extra });
// a12 and a17: assets.csv names the archive's original .tif; the copy in img/ is a .jpg of the same file (see `src` above).
const PD = "public domain";
const NARA = "NARA · public domain";
const ROMANIA = "The National Museum of Romanian History · free use with attribution";
const ANEFO = "Anefo · Nationaal Archief · CC0";
const HIWA = "SSG Richard S. Hiwa Jr., U.S. Army · NARA · public domain";
// Cold open and Part 1
const A01 = shot("a01_nara_knudsen_signing_27jan1973.jpg", "Signing the agreement, Hotel Majestic, Paris, 27 January 1973", "Robert L. Knudsen, White House · " + NARA);
const A03 = shot("a03_nara_rogers_signing_27jan1973.jpg", "William Rogers signs the agreement, 27 January 1973", "White House Photo Office · " + NARA);
const A02 = shot("a02_nara_27580143_rogers_signatures_page.jpg", "William Rogers reads the signature page, 27 January 1973", "White House Photo Office · " + NARA);
const A06 = shot("a06_signature_binh_1973.jpg", "Signature of Nguyễn Thị Bình on the agreement, 27 January 1973", "Wikimedia Commons · " + PD);
const A05 = shot("a05_signatures_rogers_lam_1973.jpg", "Signature page: William P. Rogers and Trần Văn Lắm, 27 January 1973", "Wikimedia Commons · " + PD);
const A04 = shot("a04_signatures_trinh_binh_1973.jpg", "Signature page: Nguyễn Duy Trinh and Nguyễn Thị Bình, 27 January 1973", "Wikimedia Commons · " + PD);
const A08 = shot("a08_mnir_binh_ceausescu_1971.jpg", "Nguyễn Thị Bình, Bucharest, 1971", ROMANIA);
const A19 = shot("a19_peninsula_ex_majestic_2014.jpg", "Avenue Kléber, Paris · photographed 2014", "PPR 19 · CC BY-SA 4.0");
const A10 = shot("a10_khanhky_phan_chau_trinh_funeral_1926.jpg", "Funeral of Phan Châu Trinh, Saigon, April 1926", "photo: Khánh Ký · " + PD);
const A11 = shot("a11_lycee_sisowath_2026.jpg", "Lycée Sisowath, Phnom Penh · photographed 2026", "Paul2520 · CC BY 4.0");
const B04 = shot("b04_ba_dinh_square_september_2nd_1945.jpg", "Hanoi, 2 September 1945", "Unknown photographer · " + PD);
const B40 = shot("b40_nh_73235_saigon_harbor_vietnam.jpg", "Saigon harbour, 1965", "JOCS Robert W. Dietrich, U.S. Navy (NHHC) · " + PD);
const B24 = shot("b24_bridge_near_fish_market_in_saigon.jpg", "Saigon, 1966", "U.S. Army · " + PD);
const B01 = shot("b01_vietnamese_refugees_board_lst_516_during_operati.jpg", "Haiphong, October 1954: people leaving for the South", "U.S. Navy · " + PD);
const B02 = shot("b02_vietnamese_refugee_camp_la_pagoda_near_haiphong.jpg", "A camp near Haiphong, August 1954", "U.S. Navy · " + NARA);
const B05 = shot("b05_bomb_shelter_montagnard_village_1966_49716194741.jpg", "A shelter in a village, South Vietnam, 1966", "USMC History Division (John T. Dyer Collection) · CC BY 2.0");
const A26 = shot("a26_nara_542189_diem_1957.jpg", "Ngô Đình Diệm, Washington, May 1957", "U.S. Air Force · " + NARA);
const B06 = shot("b06_nara_111_ccv_221_cc33513_vietnamese_farmers_work.jpg", "Farmers near Tuy Hòa, February 1966", "U.S. Army · " + NARA);
const B12 = shot("b12_uh_1d_helicopters_in_vietnam_1966.jpg", "U.S. helicopters near Củ Chi, May 1966", "SFC James K. F. Dung, U.S. Army · " + NARA);
const B08 = shot("b08_arvn_soldier_with_south_vietnamese_flag.jpg", "June 1962: a South Vietnamese soldier carries the flag of the Republic of Vietnam", "U.S. Army · " + NARA);
// Part 2
const B11 = shot("b11_hanoi_pol_site_burning_1966.jpg", "Hanoi, June 1966: a fuel depot burns after U.S. bombing", "U.S. Army (USAHEC) · " + PD);
const A12 = shot("a12_nara_192618_lbj_bombing_halt_1nov1968.tif", "President Johnson reads of the bombing halt, 1 November 1968", "Michael Geissinger, White House · " + NARA);
const A50 = shot("a50_anefo_paris_eiffel_5mar1969.jpg", "Paris, March 1969", "Eric Koch / " + ANEFO);
const B30 = shot(
  "b30_north_vietnamese_vietcong_arvn_and_us_officers_a.jpg",
  "Four sides in one frame: North Vietnamese, Front, South Vietnamese and U.S. officers, Biên Hòa, January 1973",
  HIWA,
);
const B34 = shot("b34_bgen_stan_mcclellan_and_viet_cong_and_north_viet.jpg", "One table: the Four-Party Joint Military Commission, 12 February 1973", "SSGT Herman Kokojan, U.S. Department of Defense · " + PD);
const B37 = shot("b37_nara_111_ccv_606_cc54808_199th_light_infantry_br.jpg", "U.S. soldiers southwest of Saigon, January 1969", "U.S. Army · " + NARA);
const A14 = shot("a14_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu and Richard Nixon, Midway Island, June 1969", "White House Photo Office · " + PD);
// Part 3
const B15 = shot("b15_vietnam1973.jpg", "North Vietnam, 1973", "U.S. Air Force · " + PD);
const B27 = shot(
  "b27_female_vc_gives_uniform_to_newly_returned_pw_loc.jpg",
  "Lộc Ninh, 13 March 1973: a Front member hands clothes to a released prisoner; the Front's flag behind",
  "SSGT Richard S. Hiwa, U.S. Army · NARA · listed on Commons as CC BY-SA 4.0",
);
const A52 = shot("a52_anefo_collection_front_19apr1968.jpg", "A street collection for the National Liberation Front, the Netherlands, 19 April 1968", "Ron Kroon / " + ANEFO);
const A13 = shot("a13_knudsen_nixon_press_conf_27jan1969.jpg", "Nixon's first televised press conference, 27 January 1969", "Robert L. Knudsen, White House · " + PD);
const B23 = shot("b23_independence_palace_in_march_1969.jpg", "Independence Palace, Saigon, March 1969", "SP5 Dennis D. Connell, U.S. Army · " + NARA);
// Part 4
const B17 = shot("b17_ceausescu_at_a_factory_in_hanoi_1971.jpg", "A factory in Hanoi, 1971", ROMANIA);
const A16 = shot("a16_nixon_kissinger_window_10feb1971.jpg", "Nixon and Kissinger, February 1971", "White House photo · " + PD);
const A20 = shot("a20_rue_darthe_choisy_2022.jpg", "Rue Darthé, Choisy-le-Roi · photographed 2022", "Chabe01 · CC BY-SA 4.0");
const A15 = shot("a15_state_dept_kissinger_portrait.jpg", "Henry Kissinger, official portrait, 1973–77", "U.S. Department of State · " + PD);
const A18 = shot("a18_wh_kissinger_tho_23jan1973.jpg", "Kissinger and Lê Đức Thọ, Paris, 23 January 1973", "White House Photo · U.S. Department of State · " + PD);
const B31 = shot("b31_a_new_market_for_tinh_thuong_children_gather_bef.jpg", "Children at a new market built with South Vietnamese government and USAID help, 1960s–70s", "USIA · " + NARA);
const B26 = shot("b26_refugee_children_collect_stray_rice_grains_that.jpg", "Saigon, February 1968: children gather spilled rice at a distribution point", "1LT E.B. Herrneckar, U.S. Army · " + PD);
const A17 = shot("a17_nixon_kissinger_lawn_10aug1971.tif", "Nixon and Kissinger, August 1971", "Oliver F. Atkins, White House · " + NARA);
const A51 = shot("a51_anefo_nlf_exhibition_amsterdam_7feb1970.jpg", "Exhibition on the war in Vietnam, Amsterdam, 7 February 1970: two members of the National Liberation Front", ANEFO);
const B14 = shot("b14_vietnam1973.jpg", "North Vietnam, 1973", "U.S. Air Force · " + PD);
const A53 = shot("a53_anefo_vietnam_demo_amsterdam_15mar1969.jpg", "Amsterdam, 15 March 1969. Banner: “No Dutch support for Thieu and Ky” (our translation)", ANEFO);
// Part 5
const B38 = shot("b38_b_52d_approaching_u_tapao_1972.jpg", "A B-52D lands at U-Tapao, Thailand, 30 October 1972", "U.S. Air Force · " + PD);
const B20 = shot("b20_nara_photo_111_ccv_64_cc82424.jpg", "Saigon, May 1972: a captured North Vietnamese tank on public display", "SP6 William H. Foulke, U.S. Army · " + NARA);
const A21 = shot("a21_b52d_andersen_15dec1972.jpg", "B-52Ds at Andersen Air Force Base, Guam, 15 December 1972", "U.S. Air Force · " + PD);
const B18 = shot("b18_plecarea_din_portul_haiphong_1971.jpg", "Haiphong harbour, 1971", ROMANIA);
const B13 = shot("b13_dd_st_99_04423.jpg", "Gia Lâm airport, Hanoi, February 1973: American prisoners wait to be released", "TSgt Eddie Boaz, U.S. Air Force · " + NARA);
const B33 = shot("b33_pavn_officials_arrive_for_the_pow_processing_at.jpg", "North Vietnamese officers arrive at Biên Hòa, January 1973", HIWA);
const B22 = shot("b22_saigon_central_post_and_telegraph_service_in_jul.jpg", "Saigon, July 1970", "SP4 Aimo Niskanen, U.S. Army · " + NARA);
const A49 = shot("a49_nasm_agreement_copy_2017.jpg", "A copy of the agreement on display, National Air and Space Museum · photographed 2017", "Sanjay Acharya · CC BY-SA 4.0");
// Part 6 and ending
const B28 = shot("b28_arvn_pows_repatriated_1973.jpg", "Lộc Ninh, March 1973: released South Vietnamese prisoners shout slogans", "U.S. Army Signal Corps · " + NARA);
const A23 = shot("a23_iccs_flags_tsn_24mar1973.jpg", "ICCS compound, Tân Sơn Nhất, 24 March 1973", "Lt. Broghamer, U.S. Army · " + PD);
const B41 = shot("b41_national_assembly_building_saigon_in_april_1974.jpg", "National Assembly building, Saigon, April 1974", "U.S. Army · " + NARA);
const A24 = shot("a24_frequent_wind_29apr1975.jpg", "29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · " + PD);
const B03 = shot("b03_vietnam_refugees_uss_montague_lowers_a_ladder_ov.jpg", "Haiphong, August 1954", "U.S. Navy · " + NARA);
const B29 = shot("b29_released_pws_wade_ashore_into_north_vietnam_17_f.jpg", "Thạch Hãn River, February 1973: released prisoners cross to the North", "SSG DeLaurier, U.S. Army · " + NARA);
const A09 = shot("a09_godl_binh_patil_hanoi_2008.jpg", "Hanoi, November 2008", "President's Secretariat, Government of India · GODL-India, free use with attribution");
const B10 = shot("b10_vietnam_demonstratie_in_amsterdam_de_stoet_besta.jpg", "Amsterdam, August 1967: a march about the war in Vietnam (banners in Dutch)", "Jack de Nijs / " + ANEFO);
const B25 = shot("b25_k_35841_saigon_south_vietnam.jpg", "Saigon, April 1967", "U.S. Navy (NHHC) · " + PD);
const B39 = shot("b39_uss_blue_ridge_lowers_boat_to_assist_in_refugee.jpg", "May 1975 (not Trương Như Tảng, who left in 1979)", "U.S. Navy · " + PD);
const A25 = shot("a25_reunification_palace_2013.jpg", "Independence Palace, Saigon (today Reunification Hall) · photographed 2013", "Diego Delso · CC BY-SA 3.0");
const B16 = shot("b16_1966.jpg", "Hanoi, January 1966: after a medal ceremony, with Soviet officials", "Union of Soviet veterans in Vietnam (N. N. Kolesnik) · CC BY-SA 3.0");
// a08: Bình is on the LEFT, Ceaușescu on the right. Frame her without his face.
const BINH_1971 = (at = 0, extra: Partial<Shot> = {}) => A08(at, { x: 0.02, y: 0.35, zoom: 1.7 }, { x: 0.04, y: 0.32, zoom: 1.8 }, extra);
// a18 / a01 / a09 / b30 / b34: sources do not say who sits or stands where: never zoom in on one face (max ~1.15x).
const SIG_PAGE_US_RVN = A05().src;
const SIG_PAGE_DRV_PRG = A04().src;
const SIG_BINH = A06().src; // her signature alone, for the close-ups

// ---------------------------------------------------------------- documents and quoted sources
// Round 3 (owner, 1/12/2026): almost everything is a full-screen photo. Real record pages stay only as visible evidence
// (signature pages, FRUS "Madame Binh", FRUS "You mean you accept your own points"), each ≤ 6 s. Every other quote is
// printed on a photo with a short source line under it.
const PD_USG = "U.S. government document, public domain";
const frus = (archive: string, o: { dateline?: string; title?: string; text?: string; marks?: Mark[]; label?: string; source?: string } = {}) => (
  <ScanHighlight mode="record" archive={archive} {...o} source={o.source ?? `${archive} · history.state.gov`} licence={PD_USG} />
);
const BINH_V42 = "Nguyen Thi Binh, often referred to as Madame Binh, Foreign Minister, Provisional Revolutionary Government";
const X11_TEXT = "KISSINGER: You mean you accept your own points. … We said they could be considered.";
const X11 = (o: { marks?: Mark[] }) =>
  frus("FRUS 1969–1976, Vol. XLII, Doc. 11", { dateline: "Paris, July 26, 1971", text: X11_TEXT, label: "U.S. transcript", source: "FRUS 1969–76, vol. XLII, doc. 11, 26 July 1971", ...o });
// short source lines under quotes printed on photos
const SRC = {
  d241: "FRUS 1964–68, vol. VII, doc. 241 · U.S. cable, Paris, 30 Nov 1968",
  d272: "FRUS 1964–68, vol. VII, doc. 272 · U.S. cable, 4 Jan 1969",
  d277: "FRUS 1964–68, vol. VII, doc. 277 · Thiệu's words as reported by U.S. Ambassador Bunker, 10 Jan 1969",
  d280: "FRUS 1964–68, vol. VII, doc. 280",
  v6: "FRUS 1969–76, vol. VI, List of Persons",
  d41: "Kissinger–Nixon telephone conversations, 17 Sept 1970 (FRUS 1969–76, vol. VII, doc. 41)",
  d226: "FRUS 1969–76, vol. VII, doc. 226 · Smyser to Kissinger, 1 July 1971",
  d231: "FRUS 1969–76, vol. VII, doc. 231 · U.S. record of the meeting, Saigon, 4 July 1971",
  x10: "FRUS 1969–76, vol. XLII, doc. 10 · U.S. transcript, Paris, 12 July 1971",
  d233: "FRUS 1969–76, vol. VII, doc. 233 · Kissinger to Nixon, 14 July 1971",
  d153: "FRUS 1969–76, vol. IX, doc. 153 · record in U.S. files, December 1972",
  d131: "FRUS 1969–76, vol. IX, doc. 131 · Saigon's demand, in a U.S. cable",
  d340: "FRUS 1969–76, vol. IX, doc. 340 · editorial note",
  wp: "U.S. Department of State, Aggression from the North · Department of State Bulletin, 22 March 1965",
  nixon: "The President's News Conference, 19 June 1969 · Public Papers of the Presidents",
  midway: "Joint Statement, Midway Island, 8 June 1969 · Public Papers of the Presidents",
  dsb: "Agreement, two-party text, preamble · Department of State Bulletin, 12 Feb 1973",
};
const SEVEN_SRC = "PRG proposal · 1 July 1971 · trans. Robert K. Brigham and Lê Phương Anh";
const GRP_SRC = "Bulletin d'information du GRP, no. 4–5, 27 Jan 1973";
const VNA_2013 = "Nguyễn Thị Bình to the Vietnam News Agency (English edition), 2013";
const NYRB = "Trương Như Tảng, The New York Review of Books, 21 October 1982";

// ---------------------------------------------------------------- small local building blocks
// Round 4 (owner, 1/12/2026): pictures stay bright (dim ≤ ~25%, gradient only where the words are); quotes on photos are
// the key phrase only (≤ 8 words) in the lower third, with a small source line; text never overlaps across a dissolve.

// Scene-level clock (frame within the segment's <Sequence>), so text can fade out before the scene dissolves away.
const SceneFrame = React.createContext<number | null>(null);
const SceneRoot: React.FC<{ children: React.ReactNode }> = ({ children }) => <SceneFrame.Provider value={useCurrentFrame()}>{children}</SceneFrame.Provider>;
// Local frame at which the current beat's text must be gone (the next beat starts dissolving in).
const BeatEnd = React.createContext<number>(Infinity);
const XF_SCENE = 15; // Ep02.tsx dissolve between segments

// Every text layer goes through this: it fades in only after the incoming dissolve, and out before the outgoing one.
const TextLayer: React.FC<{ children: React.ReactNode; until?: number }> = ({ children, until }) => {
  const local = useCurrentFrame();
  const scene = React.useContext(SceneFrame) ?? local;
  const len = useSceneFrames();
  const beatEnd = Math.min(React.useContext(BeatEnd), until ?? Infinity);
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const a = interpolate(local, [XF_SCENE, XF_SCENE + 8], [0, 1], clamp);
  const b = interpolate(scene, [len - 14, len - 4], [1, 0], clamp);
  const c = Number.isFinite(beatEnd) ? interpolate(local, [beatEnd - 10, beatEnd - 2], [1, 0], clamp) : 1;
  return <AbsoluteFill style={{ opacity: Math.min(a, b, c), pointerEvents: "none" }}>{children}</AbsoluteFill>;
};

// Cuts inside one segment: child i starts at cuts[i-1] and dissolves in over the previous one.
const Beats: React.FC<{ cuts: number[]; children: React.ReactNode[]; xf?: number }> = ({ cuts, children, xf = 12 }) => {
  const c: number[] = [];
  cuts.forEach((v, i) => c.push(Math.max(v, (i ? c[i - 1] : 0) + 24)));
  return (
    <AbsoluteFill>
      {children.map((child, i) => {
        const from = i === 0 ? 0 : c[i - 1];
        const to = i < c.length ? c[i] + xf : undefined;
        return (
          <Sequence key={i} from={from} durationInFrames={to ? to - from : undefined}>
            <BeatEnd.Provider value={i < c.length ? c[i] - from : Infinity}>
              <Fade inFrames={i === 0 ? 1 : xf} outFrames={0}>
                {child}
              </Fade>
            </BeatEnd.Provider>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

const shadow = "0 2px 14px rgba(0,0,0,0.85), 0 1px 3px rgba(0,0,0,0.95)";
const useIn = (at: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - at, fps, config: { damping: 200 } });
};
const kickerFont = (s: string) => (hasNonAscii(s) ? fonts.body : fonts.typewriter);

// Red text for ONE phrase inside a line (the frame's single red element).
const withRed = (line: string, red?: string) => {
  const i = red ? line.indexOf(red) : -1;
  if (i < 0 || !red) return line;
  return (
    <>
      {line.slice(0, i)}
      <span style={{ color: "#E8574D" }}>{red}</span>
      {line.slice(i + red.length)}
    </>
  );
};
const Line: React.FC<{ at: number; size: number; children: React.ReactNode; weight?: number }> = ({ at, size, children, weight = 700 }) => {
  const p = useIn(at);
  return (
    <div style={{ fontFamily: fonts.title, fontWeight: weight, fontSize: size, lineHeight: 1.15, color: palette.paper, textShadow: shadow, opacity: p, transform: `translateY(${(1 - p) * 12}px)`, marginTop: 10 }}>
      {children}
    </div>
  );
};
const BOTTOM_GRAD = "linear-gradient(0deg, rgba(14,12,10,0.72) 0%, rgba(14,12,10,0.35) 28%, rgba(14,12,10,0) 48%)";

// Lower third: names (first time), dates, short quoted phrases. Gradient only at the bottom; the photo stays bright.
const Low: React.FC<{
  kicker?: string;
  title?: string;
  sub?: string;
  lines?: string[];
  lineAt?: number[];
  red?: string;
  note?: string;
  noteAt?: number;
  source?: string;
  titleAt?: number;
  size?: number;
  until?: number;
  narrow?: boolean; // leave room for a photo caption at bottom right
}> = ({ kicker, title, sub, lines = [], lineAt, red, note, noteAt, source, titleAt = 4, size = 84, until, narrow }) => {
  const k = useIn(titleAt);
  const n = useIn(noteAt ?? titleAt + 14);
  return (
    <TextLayer until={until}>
      <AbsoluteFill style={{ background: BOTTOM_GRAD }} />
      <div style={{ position: "absolute", left: 110, bottom: 110, maxWidth: narrow ? 900 : 1300 }}>
        {kicker ? <div style={{ fontFamily: kickerFont(kicker), fontSize: 30, letterSpacing: 5, color: palette.gold, textShadow: shadow, opacity: k, marginBottom: 6 }}>{kicker}</div> : null}
        {title ? (
          <Line at={titleAt} size={size} weight={900}>
            {withRed(title, red)}
          </Line>
        ) : null}
        {sub ? <div style={{ fontFamily: fonts.body, fontSize: 32, fontWeight: 500, color: palette.paper, opacity: 0.92 * k, marginTop: 10, textShadow: shadow }}>{sub}</div> : null}
        {lines.map((l, i) => (
          <Line key={i} at={lineAt?.[i] ?? titleAt + 6 + i * 12} size={title ? size * 0.6 : size}>
            {withRed(l, red)}
          </Line>
        ))}
        {note ? <div style={{ fontFamily: fonts.body, fontSize: 28, color: palette.gold, opacity: n, marginTop: 12, textShadow: shadow }}>{note}</div> : null}
        {source ? <div style={{ fontFamily: fonts.body, fontSize: 20, color: palette.paper, opacity: 0.78 * k, marginTop: 14, textShadow: shadow }}>{source}</div> : null}
      </div>
    </TextLayer>
  );
};
const Lower: React.FC<{ name: string; sub?: string; at?: number }> = ({ name, sub, at = 6 }) => <Low title={name} sub={sub} titleAt={at} size={84} />;

// One big date or number in the middle (CLAUDE.md), with only a soft vignette behind it.
const Big: React.FC<{ kicker?: string; title: string; lines?: string[]; lineAt?: number[]; size?: number; until?: number }> = ({ kicker, title, lines = [], lineAt, size = 190, until }) => {
  const k = useIn(4);
  return (
    <TextLayer until={until}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(14,12,10,0.28) 0%, rgba(14,12,10,0.08) 60%, rgba(14,12,10,0) 100%)" }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
        {kicker ? <div style={{ fontFamily: kickerFont(kicker), fontSize: 32, letterSpacing: 6, color: palette.gold, textShadow: shadow, opacity: k, marginBottom: 8 }}>{kicker}</div> : null}
        <Line at={4} size={size} weight={900}>
          {title}
        </Line>
        {lines.map((l, i) => (
          <Line key={i} at={lineAt?.[i] ?? 16 + i * 12} size={Math.round(size * 0.32)}>
            {l}
          </Line>
        ))}
      </AbsoluteFill>
    </TextLayer>
  );
};

// A photo with a short quoted phrase (or a few full quotes, see FULL in the scenes) in the lower third.
const PhotoQuote: React.FC<{
  shot: Shot;
  caption?: boolean;
  kicker?: string;
  lines: string[];
  lineAt?: number[];
  red?: string;
  note?: string;
  noteAt?: number;
  source?: string;
  size?: number;
  dim?: number;
}> = ({ shot: s, caption, dim = 0.15, size = 64, ...q }) => {
  const k = useIn(8);
  return (
    <AbsoluteFill>
      <PhotoSequence shots={[{ ...s, onScreen: false }]} />
      <AbsoluteFill style={{ background: `rgba(14,12,10,${dim})` }} />
      <Low {...q} size={size} narrow={caption} />
      {caption ? (
        <div style={{ position: "absolute", right: 40, bottom: 28, maxWidth: 760, textAlign: "right", fontFamily: fonts.body, color: palette.paper, opacity: 0.85 * k, textShadow: "0 1px 6px rgba(0,0,0,0.9)" }}>
          <div style={{ fontSize: 20, lineHeight: 1.3 }}>{s.caption}</div>
          <div style={{ fontSize: 15, opacity: 0.75, marginTop: 2 }}>{s.credit}</div>
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
// A photo with an optional text layer on top.
const photo = (s: Shot, overlay?: React.ReactNode) => <PhotoSequence shots={[s]}>{overlay}</PhotoSequence>;

// Dashed line along the 17th parallel (drawn with the same projection as WarRoomMap).
const Parallel17: React.FC<{ bounds: Bounds; opacity?: number }> = ({ bounds, opacity = 1 }) => {
  const W = 1920;
  const H = 1080;
  const bw = bounds.lon1 - bounds.lon0;
  const bh = bounds.lat1 - bounds.lat0;
  const s = Math.min(W / bw, H / bh);
  const ox = (W - bw * s) / 2;
  const oy = (H - bh * s) / 2;
  const x = (lon: number) => ox + (lon - bounds.lon0) * s;
  const y = oy + (bounds.lat1 - 17) * s;
  const p = useIn(10);
  return (
    <svg width={W} height={H} style={{ position: "absolute", opacity: opacity * p }}>
      <line x1={x(104.5)} y1={y} x2={x(109.5)} y2={y} stroke="#DCEBF5" strokeWidth={3} strokeDasharray="14 10" />
      <text x={x(109.5) + 16} y={y + 10} fill="#DCEBF5" fontFamily={fonts.typewriter} fontSize={28} letterSpacing={3}>
        17TH PARALLEL
      </text>
    </svg>
  );
};

const map = (bounds: Bounds, pins: React.ComponentProps<typeof WarRoomMap>["pins"], o: Partial<React.ComponentProps<typeof WarRoomMap>> = {}, overlay?: React.ReactNode) => (
  <AbsoluteFill>
    <WarRoomMap land bounds={bounds} pins={pins} {...o} />
    {overlay}
  </AbsoluteFill>
);
const P = PLACES;
const SOUTH: Bounds = { lon0: 102.5, lon1: 110, lat0: 8, lat1: 13.5 };
const WIDE: Bounds = { lon0: -100, lon1: 170, lat0: 0, lat1: 62 }; // Vietnam away from the right edge, room for labels

// Signature close-up with a thin red underline (the frame's one red).
const Signature: React.FC = () => {
  const frame = useCurrentFrame();
  const w = interpolate(frame, [10, 34], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const z = interpolate(frame, [0, 150], [1.0, 1.06], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill>
      <Paper />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", transform: `scale(${z})` }}>
        <Img src={staticFile(SIG_BINH)} style={{ width: 1400, filter: "grayscale(1) contrast(1.1)" }} />
        <div style={{ height: 5, width: 1000 * w, background: palette.red, marginTop: -10 }} />
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 50%, rgba(20,17,15,0.55) 100%)" }} />
      <div style={{ position: "absolute", right: 40, bottom: 28, fontFamily: fonts.body, fontSize: 20, color: "rgba(30,27,24,0.7)" }}>
        Signature of Nguyễn Thị Bình on the agreement, 27 January 1973 · {PD}
      </div>
    </AbsoluteFill>
  );
};

// The two signature pages of the four-party text, same height, no highlight.
const TwoPages = () => (
  <ScanHighlight
    mode="image"
    imageHeight={340}
    images={[{ src: SIG_PAGE_US_RVN }, { src: SIG_PAGE_DRV_PRG }]}
    source="Signatures on the Agreement on Ending the War and Restoring Peace in Vietnam, 27 January 1973"
    licence={PD}
  />
);

// Two channels (Hà Đăng's account): public sessions with four delegations above, private talks with two below.
// Local version of TableDiagram "channels" (whose top-tier labels overlap). Diagram, not to scale. No red.
const Channels: React.FC = () => {
  const lower = useIn(20);
  const seat = (x: number, y: number, label: string, ly: number, dx = 0) => (
    <g key={label + y}>
      <circle cx={x} cy={y} r={30} fill={palette.slate} />
      <text x={x + dx} y={y + ly} textAnchor={dx ? "start" : "middle"} fontFamily={fonts.typewriter} fontSize={26} letterSpacing={3} fill={palette.ink}>
        {label}
      </text>
    </g>
  );
  const head = (y: number, t: string) => (
    <text x={240} y={y} fontFamily={fonts.typewriter} fontSize={32} letterSpacing={5} fill={palette.slate}>
      {t}
    </text>
  );
  return (
    <AbsoluteFill>
      <Paper />
      <svg width={1920} height={1080} style={{ position: "absolute" }}>
        {head(110, "PUBLIC SESSIONS · AVENUE KLEBER")}
        <circle cx={960} cy={300} r={100} fill="#FBF7EE" stroke={palette.ink} strokeWidth={4} />
        {seat(760, 300, "UNITED STATES", 70)}
        {seat(1160, 300, "HANOI", 70)}
        {seat(960, 160, "SAIGON", 10, 50)}
        {seat(960, 440, "FRONT / PRG", 66)}
        <g opacity={lower}>
          <line x1={240} y1={560} x2={1680} y2={560} stroke={palette.ink} strokeWidth={2} strokeDasharray="10 10" />
          {head(630, "PRIVATE TALKS · OUTSIDE PARIS")}
          <circle cx={960} cy={760} r={80} fill="#FBF7EE" stroke={palette.ink} strokeWidth={4} />
          {seat(780, 760, "UNITED STATES", 70)}
          {seat(1140, 760, "HANOI", 70)}
        </g>
      </svg>
      <div style={{ position: "absolute", left: 60, bottom: 26, fontFamily: fonts.body, fontSize: 20, color: "rgba(30,27,24,0.5)" }}>Diagram, not to scale</div>
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- cards ON photos (no full-screen paper or lacquer slides)
// SIDE COUNT: a translucent file card over a photo. Same rules as SideCountCard: four lines, same size, same ink, no red,
// typewriter only for ASCII text.
const SideCountOnPhoto: React.FC<{ bg: Shot; heading: string; lines: SideLine[]; framesPerLine?: number }> = ({ bg, heading, lines, framesPerLine = 14 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill>
      <PhotoSequence shots={[{ ...bg, onScreen: false }]} />
      <AbsoluteFill style={{ background: "rgba(14,12,10,0.4)" }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center" }}>
        <div style={{ width: 1440, background: "rgba(251,247,238,0.86)", boxShadow: "0 24px 60px rgba(0,0,0,0.45)", padding: "52px 90px 56px", transform: "rotate(-0.4deg)" }}>
          <div style={{ fontFamily: fonts.typewriter, fontSize: 30, letterSpacing: 8, color: palette.slate, borderBottom: `2px solid ${palette.ink}`, paddingBottom: 16, marginBottom: 24 }}>{heading}</div>
          {lines.map((l, i) => {
            const t0 = 6 + i * framesPerLine;
            const op = interpolate(frame, [t0, t0 + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={l.party} style={{ display: "flex", alignItems: "baseline", gap: 36, padding: "16px 0", borderBottom: i < lines.length - 1 ? "1px dashed rgba(30,27,24,0.3)" : undefined, opacity: op }}>
                <div style={{ width: 430, fontFamily: hasNonAscii(l.party) ? fonts.body : fonts.typewriter, fontSize: 40, letterSpacing: 4, color: palette.ink }}>{l.party}</div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontFamily: hasNonAscii(l.answer) ? fonts.body : fonts.typewriter, fontSize: 40, letterSpacing: 2, color: palette.ink }}>{l.answer}</div>
                  {l.note ? <div style={{ fontFamily: fonts.body, fontSize: 22, color: "rgba(30,27,24,0.65)", marginTop: 6 }}>{l.note}</div> : null}
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Chapter / title card over a dimmed photo (lacquer gold frame and type; red is never used here).
const ChapterOnPhoto: React.FC<{ bg: Shot; kicker?: string; title: string; date?: string }> = ({ bg, kicker, title, date }) => {
  const p = useIn(0);
  return (
    <AbsoluteFill>
      <PhotoSequence shots={[{ ...bg, onScreen: false }]} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at center, rgba(20,17,15,0.62) 0%, rgba(20,17,15,0.85) 80%)" }} />
      <div style={{ position: "absolute", inset: 40, border: `3px solid ${palette.gold}`, opacity: 0.8 }} />
      <AbsoluteFill style={{ justifyContent: "center", alignItems: "center", textAlign: "center", opacity: p }}>
        {kicker ? <div style={{ fontFamily: fonts.body, fontWeight: 600, fontSize: 30, letterSpacing: 12, color: palette.gold, marginBottom: 24 }}>{kicker}</div> : null}
        <div style={{ fontFamily: fonts.title, fontWeight: 900, fontSize: 104, color: "#F3E7CF", lineHeight: 1.08, maxWidth: 1500, textShadow: shadow }}>{title}</div>
        {date ? <div style={{ fontFamily: hasNonAscii(date) ? fonts.body : fonts.typewriter, fontSize: 34, letterSpacing: 6, color: palette.gold, marginTop: 28 }}>{date}</div> : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// A diagram drawn on paper, laid over a photo with multiply blending (the photo shows through the "paper").
const OnPhoto: React.FC<{ bg: Shot; children: React.ReactNode }> = ({ bg, children }) => (
  <AbsoluteFill>
    <PhotoSequence shots={[{ ...bg, onScreen: false }]} />
    {/* a pale wash first, so the ink of the diagram stays readable over a busy photo */}
    <AbsoluteFill style={{ background: "rgba(242,232,213,0.6)" }} />
    <AbsoluteFill style={{ mixBlendMode: "multiply" }}>{children}</AbsoluteFill>
  </AbsoluteFill>
);

// ---------------------------------------------------------------- section ends: SIDE COUNT + chapter card
// The cards sit in the pauses made by pauses.json (SectionEnd below). Chapter cards are short (2 s): the photo runs on.
const SIDE_F = 210; // 7 s
const CARD_F = 60; // 2 s
const sideCount = (bg: Shot, heading: string, lines: SideLine[]) => ({ len: SIDE_F, node: <SideCountOnPhoto bg={bg} heading={heading} lines={lines} /> });
const chapter = (bg: Shot, kicker: string | undefined, title: string, date?: string) => ({ len: CARD_F, node: <ChapterOnPhoto bg={bg} kicker={kicker} title={title} date={date} /> });

const SectionEnd: React.FC<{ cards: { len: number; node: React.ReactNode }[]; children: React.ReactNode }> = ({ cards, children }) => {
  // Cards sit in the silence after the last spoken word (episodes/02-nguyen-thi-binh/pauses.json makes room for them).
  const seg = React.useContext(((SegmentTiming as unknown as { _context?: React.Context<SegTiming | null> })._context ??
    (SegmentTiming as unknown as React.Context<SegTiming | null>)));
  const { fps } = useVideoConfig();
  const sceneLen = useSceneFrames();
  const last = seg?.charStart[seg.charStart.length - 1];
  const speechEnd = seg && last !== undefined ? Math.round((last - seg.start) * fps) + 12 : Math.round(sceneLen * 0.5);
const total = cards.reduce((a, c) => a + c.len, 0);
  const start = Math.min(speechEnd, Math.max(0, sceneLen - total));
  const k = Math.min(1, (sceneLen - start) / total); // < 1 only if the pause is shorter than the cards
  let from = start;
  return (
    <AbsoluteFill>
      {children}
      {cards.map((c, i) => {
        const f = Math.round(from);
        from += c.len * k;
        return (
          <Sequence key={i} from={f}>
            <Fade inFrames={8} outFrames={0}>
              {c.node}
            </Fade>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

// ---------------------------------------------------------------- scenes
// Round 4: full-screen photos, short phrases in the lower third. Real record pages (≤ 6 s each): signature close-up (2),
// FRUS "Madame Binh" (5), FRUS "You mean you accept your own points" (70), the two signature pages (87).
// Quotes printed in full (marked FULL): 82, 84, 90, 100, 112 (Tảng card); every other quote shows its key phrase only.
const RAW: Record<number, React.ReactNode> = {
  // ---------- Cold open (no war photos in the first 30 seconds; a new picture every ≤ 4–5 s) ----------
  1: sp((at) => (
    <PhotoSequence
      shots={[
        A01(0, { x: 0.4, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.45, zoom: 1.12 }),
        A19(at("four foreign", 110) - 8, { x: 0.4, y: 0.5, zoom: 1.05 }, { x: 0.55, y: 0.5, zoom: 1.12 }, CAP),
        A02(at("the Agreement", 220) - 8, { x: 0.6, y: 0.5, zoom: 1.0 }, { x: 0.62, y: 0.5, zoom: 1.1 }),
      ]}
    >
      {/* the dateline belongs to the signing photo only */}
      <Low kicker="PARIS · 27 JANUARY 1973" until={at("four foreign", 110) - 8} />
    </PhotoSequence>
  )),
  2: <Signature />, // evidence 1/4
  3: photo(A03(0, { x: 0.55, y: 0.6, zoom: 1.15 }, { x: 0.6, y: 0.65, zoom: 1.3 })),
  4: <PhotoQuote shot={A14(0, { x: 0.3, y: 0.35, zoom: 1.2 }, { x: 0.32, y: 0.35, zoom: 1.28 }, CAP)} kicker="PRG PROPOSAL · 1971" lines={["“the bellicose group headed by Nguyen Van Thieu”"]} source={SEVEN_SRC} size={56} />,
  5: sp((at) => {
    const c = at("To the Western", 90);
    return (
      <Beats cuts={[c]}>
        {[
          photo(BINH_1971(0, CAP), <Low title="Nguyễn Thị Bình" sub="say “Nwen Tee Bing”" size={100} narrow />),
          // evidence 2/4
          frus("FRUS 1969–1976, Vol. XLII, List of Persons", { text: BINH_V42, marks: [{ text: "often referred to as Madame Binh", red: true, at: Math.max(16, at("Madame", c + 30) - c) }] }),
        ]}
      </Beats>
    );
  }),
  6: sp((at) => (
    <SectionEnd cards={[{ len: 90, node: <ChapterOnPhoto bg={A01(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.16 })} kicker="THE WEAKER HAND" title="The Only Woman at the Table" /> }, chapter(B02(0, { x: 0.5, y: 0.45, zoom: 1.05 }, { x: 0.5, y: 0.45, zoom: 1.1 }), "PART I", "The Granddaughter", "1927 – 1965")]}>
      <Beats cuts={[at("The question", 120)]}>
        {[
          photo(A19(0, { x: 0.3, y: 0.6, zoom: 1.05 }, { x: 0.6, y: 0.55, zoom: 1.12 }, CAP), <Low kicker="AVENUE KLÉBER, PARIS" narrow />),
          photo(A50(0, { x: 0.5, y: 0.35, zoom: 1.2 }, { x: 0.5, y: 0.3, zoom: 1.28 }, CAP)),
        ]}
      </Beats>
    </SectionEnd>
  )),

  // ---------- Part 1 · The Granddaughter ----------
  7: sp((at) => (
    <Beats cuts={[at("in the south", 150)]}>
      {[
        map(SOUTH, [{ ...P.sadec, red: true, note: "say 'Sa Dek'" }], { kicker: "1927" }),
        map(BOUNDS.indochina, [P.sadec], { title: "French Indochina", highlight: ["Vietnam", "Laos", "Cambodia"] }),
      ]}
    </Beats>
  )),
  8: sp((at) => (
    <Beats cuts={[at("Yen Sa", 120) - 30]}>
      {[
        photo(B06(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 }, CAP), <Low title="Châu Sa" sub="say “Chow Sa” · birth name" size={96} narrow />),
        photo(B04(0, { x: 0.5, y: 0.4, zoom: 1.2 }, { x: 0.5, y: 0.45, zoom: 1.26 }, CAP), <Low title="Yến Sa" sub="say “Yen Sa” · in the war against France" size={96} narrow />),
      ]}
    </Beats>
  )),
  9: sp((at) => (
    <Beats cuts={[at("Bing is peace", 150) - 4, at("It would also", 260) - 6]}>
      {[
        photo(A08(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.4, y: 0.45, zoom: 1.1 })),
        <PhotoQuote
          key="q"
          shot={A08(0, { x: 0.02, y: 0.5, zoom: 1.5 }, { x: 0.02, y: 0.45, zoom: 1.6 })}
          lines={["BÌNH LÀ HÒA BÌNH"]}
          red="HÒA BÌNH"
          size={110}
          note="our translation: “Bình is peace”"
          source="Nguyễn Thị Bình, memoir (2012), quoted in Sài Gòn Giải Phóng, 27 Jan 2023"
        />,
        photo(A50(0, { x: 0.5, y: 0.42, zoom: 1.55 }, { x: 0.5, y: 0.38, zoom: 1.62 }, CAP)),
      ]}
    </Beats>
  )),
  10: sp((at) => (
    <PhotoSequence
      shots={[
        A10(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 }),
        A10(at("died", 220) - 8, { x: 0.35, y: 0.55, zoom: 1.3 }, { x: 0.3, y: 0.55, zoom: 1.4 }, CAP),
      ]}
    >
      <Low title="Phan Châu Trinh" sub="say “Fan Chow Chin” · her grandfather" size={96} until={at("died", 220) - 8} />
      <Sequence from={at("died", 220)}>
        <Big title="1926" />
      </Sequence>
    </PhotoSequence>
  )),
  11: sp((at) => (
    <Beats cuts={[at("There, she went", 200)]}>
      {[
        map(BOUNDS.indochina, [P.sadec, { ...P.phnompenh, red: true, note: "CAMBODIA", at: 30 }], { routes: [{ from: P.sadec, to: P.phnompenh }] }),
        photo(A11(0, { x: 0.3, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.1 }, CAP)),
      ]}
    </Beats>
  )),
  12: photo(B04(0, { x: 0.5, y: 0.6, zoom: 1.0 }, { x: 0.5, y: 0.55, zoom: 1.08 }, CAP), <Big title="1948" />),
  13: photo(B40(0, { x: 0.4, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.1 }, CAP), <Low kicker="1951 · SAIGON" narrow />),
  14: photo(B24(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.08 }, CAP), <Low kicker="ACCORDING TO LATER ACCOUNTS" title="Chí Hòa prison" sub="say “Chee Hwa” · not pictured" size={84} narrow />),
  15: photo(B02(0, { x: 0.3, y: 0.5, zoom: 1.15 }, { x: 0.35, y: 0.5, zoom: 1.22 }, CAP), <Big kicker="RELEASED" title="1953 or 1954?" size={140} />),
  16: sp((at) => (
    <Beats cuts={[at("she went north", 150) - 6]}>
      {[
        photo(B01(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }, CAP), <Low kicker="GENEVA · 1954" narrow />),
        map(BOUNDS.vietnam, [P.saigon, { ...P.hanoi, red: true, at: 30 }], { routes: [{ from: P.saigon, to: P.hanoi, delay: 10 }] }, <Parallel17 bounds={BOUNDS.vietnam} />),
      ]}
    </Beats>
  )),
  17: sp((at) => (
    <Beats cuts={[at("My husband", 100) - 6]}>
      {[
        photo(B02(0, { x: 0.7, y: 0.5, zoom: 1.0 }, { x: 0.65, y: 0.5, zoom: 1.06 })),
        <PhotoQuote key="q" shot={B02(0, { x: 0.65, y: 0.5, zoom: 1.06 }, { x: 0.6, y: 0.5, zoom: 1.12 })} lines={["“nine years apart”"]} red="nine years apart" size={84} source="Nguyễn Thị Bình, VietNamNet, 26 May 2025" />,
      ]}
    </Beats>
  )),
  18: sp((at) => {
    const c2 = at("Its programme", 480);
    return (
      <Beats cuts={[at("No Ding", 250) - 10, c2]}>
        {[
          photo(B05(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, CAP), <Low kicker="DECEMBER 1960" title="National Liberation Front" titleAt={at("National Liberation", 60)} size={90} narrow />),
          photo(A26(0, { x: 0.5, y: 0.25, zoom: 1.0 }, { x: 0.5, y: 0.22, zoom: 1.08 }, CAP), <Low title="Ngô Đình Diệm" sub="say “No Ding Zee-em” · President of South Vietnam" size={96} narrow />),
          photo(
            B06(0, { x: 0.3, y: 0.45, zoom: 1.15 }, { x: 0.35, y: 0.5, zoom: 1.22 }),
            <Low kicker="NLF PROGRAMME · DECEMBER 1960" lines={["“peace and neutrality”"]} lineAt={[Math.max(20, at("a foreign policy", c2 + 120) - c2)]} source="English text: Vassar College, translator not stated" size={76} />,
          ),
        ]}
      </Beats>
    );
  }),
  19: photo(B12(0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.6, y: 0.5, zoom: 1.12 }, CAP), <Big title="“Viet Cong”" size={150} />),
  20: sp((at) => (
    <Beats cuts={[at("the front was", 140) - 30]}>
      {[
        photo(B08(0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.06 }, CAP)),
        <PhotoQuote key="q" shot={B08(0, { x: 0.5, y: 0.3, zoom: 1.06 }, { x: 0.5, y: 0.3, zoom: 1.12 })} caption lines={["“formed at Hanoi's order”"]} red="formed at Hanoi's order" size={80} source={SRC.wp} />,
      ]}
    </Beats>
  )),
  21: sp((at) => (
    <SectionEnd cards={[chapter(A50(0, { x: 0.5, y: 0.42, zoom: 1.55 }), "PART II", "The Shape of the Table", "PARIS · 1968 – 1969")]}>
      {/* No free photo of the Jakarta meeting: show WHERE (map), never a photo from another place (CLAUDE.md). */}
      {map(
        { lon0: 94, lon1: 126, lat0: -12, lat1: 20 },
        [{ ...P.jakarta, red: true }, { ...P.saigon }],
        { kicker: "JAKARTA · JULY 1965" },
        <Sequence from={at("American women", 200)}>
          <Low title="Women Strike for Peace" sub="American peace movement · not pictured" size={84} narrow />
        </Sequence>,
      )}
    </SectionEnd>
  )),

  // ---------- Part 2 · The Shape of the Table ----------
  22: sp((at) => (
    <PhotoSequence
      shots={[
        B11(0, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.35, zoom: 1.08 }, CAP),
        A12(at("President Johnson", 60) - 8, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.35, zoom: 1.08 }),
        A50(at("The talks in Paris", 200) - 8, { x: 0.5, y: 0.42, zoom: 1.55 }, { x: 0.5, y: 0.38, zoom: 1.65 }),
      ]}
    />
  )),
  23: photo(A50(0, { x: 0.45, y: 0.6, zoom: 1.7 }, { x: 0.5, y: 0.55, zoom: 1.8 }, CAP), <Big title="4 November 1968" size={140} />),
  24: sp((at) =>
    photo(A19(0, { x: 0.75, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.28 }), (
      <Sequence from={at("The head", 60)}>
        <Lower name="Trần Bửu Kiếm" sub="say “Chun Boo Kee-em” · head of the Front's delegation · not pictured" />
      </Sequence>
    )),
  ),
  25: sp((at) => (
    <Beats cuts={[at("Finally", 380) - 6]}>
      {[
        map({ lon0: -6, lon1: 46, lat0: 40, lat1: 62 }, [{ ...P.moscow }, { ...P.paris, red: true }], { routes: [{ from: P.moscow, to: P.paris, dashed: true }] }),
        <PhotoQuote key="q" shot={A50(0, { x: 0.5, y: 0.7, zoom: 1.6 }, { x: 0.5, y: 0.65, zoom: 1.7 })} lines={["“I just bought a fur collar”"]} size={76} source={VNA_2013 + " via VietNamNet"} />,
      ]}
    </Beats>
  )),
  26: sp((at) => (
    <PhotoSequence
      shots={[
        A52(0, { x: 0.5, y: 0.6, zoom: 1.0 }, { x: 0.5, y: 0.55, zoom: 1.08 }, CAP),
        A19(at("When reporters", 220) - 8, { x: 0.25, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.28 }),
      ]}
    >
      <Sequence from={at("ow zai", 60)}>
        <Low title="áo dài" sub="say “ow zai” · the Vietnamese long dress" size={84} narrow until={at("When reporters", 220) - at("ow zai", 60) - 8} />
      </Sequence>
    </PhotoSequence>
  )),
  27: sp((at) => (
    <Beats cuts={[at("At the time", 120) - 6, at("If I had", 260) - 6]}>
      {[
        photo(A11(0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.4, y: 0.5, zoom: 1.12 })),
        photo(A19(0, { x: 0.55, y: 0.75, zoom: 1.4 }, { x: 0.6, y: 0.75, zoom: 1.5 })),
        <PhotoQuote key="q" shot={A11(0, { x: 0.55, y: 0.45, zoom: 1.3 }, { x: 0.55, y: 0.45, zoom: 1.38 })} lines={["“I could have done better”"]} size={80} source="Nguyễn Thị Bình, Pháp Luật TP.HCM, 13 June 2012 · our translation" />,
      ]}
    </Beats>
  )),
  28: sp((at) => {
    const c1 = at("the Republic of Vietnam", 120) - 20;
    return (
      <Beats cuts={[c1, at("and the Front", 420) - 4]}>
        {[
          photo(A13(0, { x: 0.5, y: 0.4, zoom: 1.15 }, { x: 0.55, y: 0.4, zoom: 1.2 }), <Low kicker="FOUR DELEGATIONS" title="The United States" size={84} />),
          map(
            WIDE,
            [
              { ...P.washington, note: "UNITED STATES", at: 0 },
              { ...P.saigon, note: "RVN · SOUTH VIETNAM", dy: 48, at: 10 },
              { ...P.hanoi, note: "DRV · NORTH VIETNAM", dy: -64, at: Math.max(20, at("the Democratic", 260) - c1) },
              P.paris,
            ],
            {
              routes: [
                { from: P.washington, to: P.paris, delay: 0 },
                { from: P.saigon, to: P.paris, delay: 10 },
                { from: P.hanoi, to: P.paris, delay: Math.max(20, at("the Democratic", 260) - c1) },
              ],
            },
          ),
          photo(B30(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 }, CAP), <Low kicker="AND THE NATIONAL LIBERATION FRONT" narrow />),
        ]}
      </Beats>
    );
  }),
  29: photo(B34(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }, CAP), <Low kicker="THE TABLE · NOV 1968 – JAN 1969" narrow />),
  30: photo(B37(0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.4, zoom: 1.08 }, CAP), <Big kicker="NOVEMBER 1968 – JANUARY 1969" title="≈ 2 months" size={150} />),
  // diagram 1/2: the table, two sides or four, drawn over Avenue Kléber
  31: sp((at) => {
    const c = at("The American formula", 100) - 6;
    return (
      <Beats cuts={[c]}>
        {[
          <OnPhoto key="t" bg={A19(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 })}>
            <TableDiagram variant="two-sides" />
          </OnPhoto>,
          <PhotoQuote
            key="q"
            shot={A50(0, { x: 0.6, y: 0.4, zoom: 1.6 }, { x: 0.55, y: 0.4, zoom: 1.7 })}
            lines={["“our side, your side”", "“purposely ambiguous”"]}
            lineAt={[Math.max(16, at("our side", c + 30) - c), Math.max(30, at("purposely", 480) - c)]}
            red="purposely ambiguous"
            size={76}
            source={SRC.d241}
          />,
        ]}
      </Beats>
    );
  }),
  32: (
    <OnPhoto bg={A19(0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.5, y: 0.5, zoom: 1.1 })}>
      <TableDiagram variant="four-parties" />
    </OnPhoto>
  ),
  33: (
    <OnPhoto bg={A19(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.14 })}>
      <TableDiagram variant="morph" />
    </OnPhoto>
  ),
  34: sp((at) => (
    <PhotoQuote shot={B15(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 })} caption lines={["“unmarked and continuous round table”"]} lineAt={[Math.max(16, at("unmarked", 100))]} red="unmarked and continuous round table" size={72} source={SRC.d272} />
  )),
  35: sp((at) => {
    const c = at("according to the ambassador", 300) - 6;
    return (
      <Beats cuts={[at("told the American", 160) - 6, c]}>
        {[
          photo(A14(0, { x: 0.55, y: 0.4, zoom: 1.0 }, { x: 0.35, y: 0.38, zoom: 1.1 }, CAP), <Low title="Nguyễn Văn Thiệu" sub="say “Nwen Van Tyew” · President of South Vietnam" size={90} narrow titleAt={Math.max(16, at("Nwen", 30))} />),
          photo(B23(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, CAP)),
          <PhotoQuote key="q" shot={A14(0, { x: 0.3, y: 0.36, zoom: 1.2 }, { x: 0.3, y: 0.36, zoom: 1.26 })} lines={["“accepted as an equal”"]} lineAt={[Math.max(16, at("the impression", c + 90) - c)]} red="accepted as an equal" size={84} source={SRC.d277} />,
        ]}
      </Beats>
    );
  }),
  36: sp((at) => (
    <PhotoSequence
      shots={[
        A50(0, { x: 0.3, y: 0.4, zoom: 1.6 }, { x: 0.35, y: 0.45, zoom: 1.7 }),
        B34(at("a round table", 80) - 8, { x: 0.5, y: 0.75, zoom: 1.4 }, { x: 0.5, y: 0.8, zoom: 1.5 }),
      ]}
    >
      <Low source={"A Soviet diplomat's suggestion · " + SRC.d280} />
    </PhotoSequence>
  )),
  37: sp((at) => (
    <PhotoSequence
      shots={[
        B37(0, { x: 0.5, y: 0.6, zoom: 1.2 }, { x: 0.45, y: 0.65, zoom: 1.28 }),
        A19(at("the table", 150) - 8, { x: 0.4, y: 0.4, zoom: 1.3 }, { x: 0.45, y: 0.4, zoom: 1.38 }),
      ]}
    >
      <Big title="16 January 1969" size={140} until={at("the table", 150) - 10} />
    </PhotoSequence>
  )),
  38: sp((at) => (
    <Beats cuts={[at("to stress", 150) - 6]}>
      {[
        <PhotoQuote key="q" shot={B23(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.45, zoom: 1.26 })} lines={["“your side” or “the other side”"]} lineAt={[Math.max(16, at("your side", 40))]} red="“your side” or “the other side”" size={72} source="FRUS 1964–68, vol. VII, doc. 277 · U.S. cable, 10 Jan 1969" />,
        photo(A13(0, { x: 0.4, y: 0.5, zoom: 1.1 }, { x: 0.45, y: 0.5, zoom: 1.16 }, CAP)),
      ]}
    </Beats>
  )),
  39: (
    <SectionEnd
      cards={[
        sideCount(A19(0, { x: 0.5, y: 0.7, zoom: 1.3 }), "SIDE COUNT · JANUARY 1969", [
          { party: "WASHINGTON", answer: "2 SIDES" },
          { party: "SAIGON", answer: "2 SIDES" },
          { party: "HANOI", answer: "4 PARTIES" },
          { party: "THE FRONT", answer: "4 PARTIES" },
        ]),
        chapter(B05(0, { x: 0.5, y: 0.5, zoom: 1.1 }), "PART III", "A New Name", "JUNE 1969"),
      ]}
    >
      {photo(B37(0, { x: 0.5, y: 0.3, zoom: 1.1 }, { x: 0.45, y: 0.35, zoom: 1.16 }), <Big title="25 January 1969" size={140} />)}
    </SectionEnd>
  ),

  // ---------- Part 3 · A New Name ----------
  40: sp((at) => (
    <PhotoSequence
      shots={[
        B05(0, { x: 0.45, y: 0.5, zoom: 1.15 }, { x: 0.5, y: 0.5, zoom: 1.25 }, CAP),
        B06(at("the Provisional", 150) - 8, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 }),
      ]}
    >
      <Low kicker="JUNE 1969 · A CONGRESS IN THE SOUTH" until={at("the Provisional", 150) - 8} />
      <Sequence from={at("the Provisional", 150)}>
        <Low title="Provisional Revolutionary Government of the Republic of South Vietnam" size={64} until={at("the PRG", 400) - at("the Provisional", 150)} />
      </Sequence>
      <Sequence from={at("the PRG", 400) + 10}>
        <Big title="PRG" size={200} />
      </Sequence>
    </PhotoSequence>
  )),
  41: photo(A08(0, { x: 0.02, y: 0.4, zoom: 1.5 }, { x: 0.04, y: 0.38, zoom: 1.6 }), <Low kicker="FOREIGN MINISTER · HEAD OF THE PRG DELEGATION" source="FRUS 1969–76, vols. VI and XLII, Lists of Persons" />),
  42: photo(B15(0, { x: 0.3, y: 0.5, zoom: 1.15 }, { x: 0.35, y: 0.5, zoom: 1.22 }, CAP), <Low kicker="12 JUNE 1969 · HANOI'S STATEMENT" source="DRV statement, 12 June 1969 (Government of Vietnam portal)" />),
  43: (
    <PhotoQuote
      shot={B27(0, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.45, y: 0.4, zoom: 1.06 })}
      caption
      kicker="THE PRG ON ITSELF · 1973"
      lines={["« le représentant authentique »"]}
      red="représentant authentique"
      note="our translation: “the authentic representative”"
      noteAt={40}
      source={GRP_SRC}
      size={72}
    />
  ),
  44: sp((at) => (
    <Beats cuts={[at("the patriotic", 380) - 6]}>
      {[
        photo(A52(0, { x: 0.4, y: 0.5, zoom: 1.2 }, { x: 0.45, y: 0.5, zoom: 1.26 })),
        <PhotoQuote key="q" shot={A51(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 })} caption lines={["“the patriotic party”"]} size={90} source={VNA_2013} />,
      ]}
    </Beats>
  )),
  45: sp((at) => (
    <Beats cuts={[at("simply", 270) - 30]}>
      {[
        photo(A13(0, { x: 0.6, y: 0.5, zoom: 1.0 }, { x: 0.8, y: 0.5, zoom: 1.12 }, CAP)),
        <PhotoQuote key="q" shot={A13(0, { x: 0.8, y: 0.5, zoom: 1.12 }, { x: 0.85, y: 0.5, zoom: 1.18 })} kicker="NIXON · 19 JUNE 1969" lines={["“simply a new name”"]} red="simply a new name" size={96} source={SRC.nixon} />,
      ]}
    </Beats>
  )),
  46: <PhotoQuote shot={A16(0, { x: 0.5, y: 0.7, zoom: 1.25 }, { x: 0.5, y: 0.65, zoom: 1.3 })} lines={["“no new blood”", "“no capital”"]} size={84} source={SRC.nixon} />,
  47: photo(B23(0, { x: 0.4, y: 0.5, zoom: 1.15 }, { x: 0.45, y: 0.45, zoom: 1.22 }), <Low kicker="SAIGON · DID NOT RECOGNISE IT" />),
  48: sp((at) => (
    <SectionEnd
      cards={[
        sideCount(A14(0, { x: 0.5, y: 0.45, zoom: 1.0 }), "SIDE COUNT · JUNE 1969", [
          { party: "WASHINGTON", answer: "'SIMPLY A NEW NAME'" },
          { party: "SAIGON", answer: '"NLF" IN QUOTATION MARKS' },
          { party: "HANOI", answer: "A GOVERNMENT" },
          { party: "THE PRG", answer: "'THE AUTHENTIC REPRESENTATIVE'", note: "PRG statement, 1973" },
        ]),
        chapter(A19(0, { x: 0.5, y: 0.5, zoom: 1.0 }), "PART IV", "Seven Points", "PARIS · 1970 – 1971"),
      ]}
    >
      <Beats cuts={[at("their joint", 200) - 6]}>
        {[
          photo(A14(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.42, zoom: 1.06 })),
          <PhotoQuote key="q" shot={A14(0, { x: 0.7, y: 0.4, zoom: 1.2 }, { x: 0.7, y: 0.4, zoom: 1.26 })} kicker="JOINT STATEMENT · MIDWAY · 8 JUNE 1969" lines={["“National Liberation Front”"]} red="“National Liberation Front”" note="twice, both times in quotation marks" noteAt={30} size={80} source={SRC.midway} />,
        ]}
      </Beats>
    </SectionEnd>
  )),

  // ---------- Part 4 · Seven Points ----------
  49: photo(A19(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 }), <Low kicker="AVENUE KLÉBER" />),
  50: sp((at) => (
    <Beats cuts={[at("He told her", 270) - 6]}>
      {[
        photo(B17(0, { x: 1.0, y: 1.0, zoom: 1.8 }, { x: 1.0, y: 1.0, zoom: 1.88 }, CAP), <Low kicker="ONCE" narrow />),
        <PhotoQuote key="q" shot={B14(0, { x: 0.8, y: 0.5, zoom: 1.2 }, { x: 0.75, y: 0.5, zoom: 1.26 })} caption lines={["“My illness is just a minor thing.”"]} size={72} source={VNA_2013} />,
      ]}
    </Beats>
  )),
  51: sp((at) => (
    <Beats cuts={[at("If the United", 150) - 6]}>
      {[photo(A19(0, { x: 0.2, y: 0.6, zoom: 1.3 }, { x: 0.25, y: 0.6, zoom: 1.36 }), <Big kicker="17 SEPTEMBER 1970" title="8 points" size={170} />), photo(B12(0, { x: 0.2, y: 0.5, zoom: 1.25 }, { x: 0.3, y: 0.5, zoom: 1.32 }), <Big kicker="U.S. FORCES OUT BY" title="30 June 1971" size={130} />)]}
    </Beats>
  )),
  52: sp((at) => {
    const c = Math.max(60, at("still not", 60) - 40);
    return (
      <Beats cuts={[c]}>
        {[
          photo(A16(0, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.38, zoom: 1.08 })),
          <PhotoQuote key="q" shot={A17(0, { x: 0.5, y: 0.5, zoom: 1.15 }, { x: 0.5, y: 0.5, zoom: 1.22 })} caption lines={["“still not in acceptable form”", "“… a proposal is good”"]} lineAt={[30, at("The fact", 330) - c]} red="is good" size={70} source={SRC.d41} />,
        ]}
      </Beats>
    );
  }),
  53: photo(A20(0, { x: 0.4, y: 0.6, zoom: 1.0 }, { x: 0.55, y: 0.55, zoom: 1.08 })),
  54: sp((at) => (
    <Beats cuts={[at("Hanoi's senior", 150) - 6, at("Bing's government", 380) - 6]}>
      {[
        photo(A15(0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.06 }, CAP), <Low title="Henry Kissinger" sub="National Security Adviser" size={96} narrow />),
        photo(A18(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 }, CAP), <Low title="Lê Đức Thọ" sub="say “Lay Dook Taw”" titleAt={Math.max(16, at("Lay Dook", 200) - at("Hanoi's senior", 150))} size={96} narrow />),
        photo(A20(0, { x: 0.7, y: 0.5, zoom: 1.15 }, { x: 0.6, y: 0.5, zoom: 1.2 }, CAP)),
      ]}
    </Beats>
  )),
  55: photo(A20(0, { x: 0.3, y: 0.7, zoom: 1.3 }, { x: 0.35, y: 0.7, zoom: 1.38 }, CAP), <Big kicker="26 JUNE 1971 · IN SECRET" title="9 points" size={170} />),
  56: photo(A19(0, { x: 0.3, y: 0.55, zoom: 1.2 }, { x: 0.25, y: 0.55, zoom: 1.28 }), <Big kicker="1 JULY 1971 · IN PUBLIC" title="7 points" size={170} />),
  57: sp((at) => (
    <PhotoQuote shot={B29(0, { x: 0.5, y: 0.55, zoom: 1.0 }, { x: 0.5, y: 0.55, zoom: 1.06 })} caption kicker="THE PRG'S SEVEN POINTS" lines={["“begin on the same date”"]} lineAt={[Math.max(20, at("the release", 120))]} source={SEVEN_SRC} size={76} />
  )),
  58: <PhotoQuote shot={B31(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 })} caption lines={["“the bellicose group”"]} source={SEVEN_SRC} size={84} />,
  59: <PhotoQuote shot={B26(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 })} caption lines={["“a broad three-segment government”"]} source={SEVEN_SRC} size={72} />,
  60: photo(A17(0, { x: 0.5, y: 0.65, zoom: 1.0 }, { x: 0.45, y: 0.7, zoom: 1.08 }, CAP)),
  61: sp((at) => {
    const c2 = at("obviously", 250) - 8;
    return (
      <Beats cuts={[c2]}>
        {[
          photo(A51(0, { x: 0.45, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 }, CAP), <Lower name="Richard Smyser" sub="National Security Council staff · not pictured" at={Math.max(16, at("Richard", 30))} />),
          <PhotoQuote key="q" shot={A53(0, { x: 0.6, y: 0.3, zoom: 1.05 }, { x: 0.7, y: 0.3, zoom: 1.12 })} caption lines={["“largely for public impact”"]} red="largely for public impact" size={80} source={SRC.d226} />,
        ]}
      </Beats>
    );
  }),
  62: sp((at) => (
    <PhotoQuote shot={A13(0, { x: 0.5, y: 0.4, zoom: 1.25 }, { x: 0.55, y: 0.4, zoom: 1.3 })} lines={["“some way toward our position”", "“considered positive”"]} lineAt={[Math.max(16, at("some way", 70)), at("can thus", 170)]} red="considered positive" size={72} source={SRC.d226} />
  )),
  63: photo(
    A16(0, { x: 0.5, y: 0.6, zoom: 1.15 }, { x: 0.5, y: 0.55, zoom: 1.22 }),
    <Low lines={["“should not reject it publicly”"]} source="FRUS 1969–76, vol. VII, doc. 226, note 7 · Nixon, Kissinger and Haig (Haig not pictured)" size={72} />,
  ),
  64: sp((at) => {
    const c = at("According to the American", 120) - 6;
    return (
      <Beats cuts={[c]}>
        {[
          photo(B23(0, { x: 0.6, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.18 }, CAP), <Low kicker="SAIGON · 4 JULY 1971" />),
          <PhotoQuote key="q" shot={B22(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 })} caption kicker="THIỆU, IN THE U.S. RECORD" lines={["“aimed at the U.S. public”"]} lineAt={[Math.max(16, at("aimed at", c + 150) - c)]} red="aimed at the U.S. public" size={80} source={SRC.d231} />,
        ]}
      </Beats>
    );
  }),
  65: photo(A18(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.45, y: 0.5, zoom: 1.06 }, CAP), <Low kicker="12 JULY 1971 · IN SECRET" />),
  66: sp((at) => {
    const c1 = at("cover most", 150) - 10;
    return (
      <Beats cuts={[c1, at("propaganda", 330) - 6]}>
        {[
          photo(A15(0, { x: 0.5, y: 0.35, zoom: 1.25 }, { x: 0.5, y: 0.32, zoom: 1.3 })),
          <PhotoQuote key="a" shot={A20(0, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.55, y: 0.5, zoom: 1.24 })} lines={["“most of the substance of the nine points”"]} red="most of the substance of the nine points" size={64} source={SRC.x10} />,
          <PhotoQuote key="b" shot={A18(0, { x: 0.3, y: 0.5, zoom: 1.12 }, { x: 0.35, y: 0.5, zoom: 1.15 }, CAP)} lines={["“propaganda and serious negotiations”"]} red="propaganda and serious negotiations" size={70} source={SRC.x10} />,
        ]}
      </Beats>
    );
  }),
  67: sp((at) => (
    <PhotoQuote shot={A19(0, { x: 0.15, y: 0.6, zoom: 1.3 }, { x: 0.2, y: 0.6, zoom: 1.36 })} kicker="LÊ ĐỨC THỌ, IN THE U.S. TRANSCRIPT" lines={["“we fully support her”"]} lineAt={[Math.max(16, at("we fully", 100) - 10)]} red="we fully support her" size={90} source={SRC.x10} />
  )),
  68: sp((at) => {
    const c = at("her seven points dealt", 260) - 6;
    return (
      <Beats cuts={[c, at("Hanoi's nine", 340) - 6]}>
        {[
          <AbsoluteFill key="x">
            <PhotoQuote shot={B15(0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 })} lines={["“a great deal of difference”"]} lineAt={[Math.max(40, at("a great deal", 130))]} red="a great deal of difference" size={84} source={SRC.x10} />
            <Sequence durationInFrames={Math.max(40, at("a great deal", 130) - 4)}>
              <Lower name="Xuân Thủy" sub="say “Swun Twee” · head of the DRV delegation · not pictured" />
            </Sequence>
          </AbsoluteFill>,
          photo(B14(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.55, y: 0.5, zoom: 1.16 }), <Big kicker="HER SEVEN" title="Vietnam" size={140} />),
          photo(B18(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.55, y: 0.5, zoom: 1.16 }), <Big kicker="HANOI'S NINE" title="Indochina" size={140} />),
        ]}
      </Beats>
    );
  }),
  69: sp((at) => (
    <Beats cuts={[at("in effect", 120) - 10]}>
      {[photo(A16(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.26 })), <PhotoQuote key="q" shot={A17(0, { x: 0.5, y: 0.5, zoom: 1.2 }, { x: 0.5, y: 0.55, zoom: 1.26 })} kicker="KISSINGER'S REPORT TO NIXON" lines={["“dismissed Mme. Binh's seven points”"]} red="dismissed" size={76} source={SRC.d233} />]}
    </Beats>
  )),
  70: sp((at) => {
    const c1 = at("You mean", 280) - 14;
    return (
      <Beats cuts={[at("Kissinger cut in", 200) - 30, c1, at("We said", 400) - 4]} xf={1}>
        {[
          photo(A20(0, { x: 0.55, y: 0.6, zoom: 1.1 }, { x: 0.5, y: 0.6, zoom: 1.16 }, CAP), <Low kicker="26 JULY 1971 · 11 RUE DARTHÉ" />),
          photo(A15(0, { x: 0.5, y: 0.3, zoom: 1.4 }, { x: 0.5, y: 0.3, zoom: 1.45 })),
          // evidence 3/4
          X11({ marks: [{ text: "You mean you accept your own points.", red: true, at: 10 }] }),
          X11({ marks: [{ text: "You mean you accept your own points.", at: -30 }, { text: "We said they could be considered.", red: true, at: 4 }] }),
        ]}
      </Beats>
    );
  }),
  71: photo(B15(0, { x: 0.3, y: 0.55, zoom: 1.2 }, { x: 0.4, y: 0.55, zoom: 1.28 }), <Low kicker="VIETNAMESE ACCOUNTS · 2005 – 2019" />),
  // diagram 2/2: the two channels, drawn over Avenue Kléber
  72: sp((at) => {
    const c1 = at("in the public sessions", 230) - 6;
    const cap = (text: string) => (
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 110, textAlign: "center", fontFamily: fonts.body, fontSize: 34, color: palette.ink }}>{text}</div>
    );
    return (
      <Beats cuts={[c1]}>
        {[
          photo(B14(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 }, CAP), <Lower name="Hà Đăng" sub="say “Ha Dang” · Nhân Dân journalist, Front delegation, 1969 · not pictured" />),
          <OnPhoto key="d" bg={A19(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 })}>
            <Channels />
            <Beats cuts={[at("In the private", 520) - c1, at("The aim", 720) - c1]}>
              {[
                cap("Public sessions: most proposals from the Front and its government, with Hanoi's support"),
                cap("Private talks with the Americans: the key proposals from Hanoi"),
                cap("Hà Đăng, Nhân Dân, 26 April 2005 · our translation"),
              ]}
            </Beats>
          </OnPhoto>,
        ]}
      </Beats>
    );
  }),
  73: sp((at) => (
    <PhotoQuote shot={B18(0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.28 })} lines={["TUY HAI MÀ MỘT, TUY MỘT MÀ HAI"]} size={76} note="our translation: “two, yet one; one, yet two”" noteAt={at("two, yet one", 150)} source="Hà Đăng, Nhân Dân, 2005 · Nguyễn Thị Bình, Đại Đoàn Kết, 2015" />
  )),
  74: (
    <SectionEnd
      cards={[
        sideCount(A20(0, { x: 0.5, y: 0.5, zoom: 1.0 }), "SIDE COUNT · JULY 1971", [
          { party: "WASHINGTON, IN PRIVATE", answer: "'YOU MEAN YOU ACCEPT YOUR OWN POINTS'" },
          { party: "SAIGON", answer: "'AIMED AT THE U.S. PUBLIC'" },
          { party: "HANOI, IN PRIVATE", answer: "'WE FULLY SUPPORT HER'" },
          { party: "THE PRG, IN PUBLIC", answer: "ITS OWN PROPOSAL" },
        ]),
        chapter(B38(0, { x: 0.5, y: 0.45, zoom: 1.0 }), "PART V", "Two Signature Pages", "OCTOBER 1972 – JANUARY 1973"),
      ]}
    >
      {photo(
        B10(0, { x: 0.6, y: 0.5, zoom: 1.15 }, { x: 0.65, y: 0.5, zoom: 1.2 }, CAP),
        <Low narrow source="Her account of the support: Nguyễn Thị Bình, Đại Đoàn Kết, 23 August 2015" />,
      )}
    </SectionEnd>
  ),

  // ---------- Part 5 · Two Signature Pages ----------
  75: photo(B38(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.55, y: 0.45, zoom: 1.1 }, CAP), <Low kicker="OCTOBER 1972 · A DRAFT" narrow />),
  76: sp((at) =>
    photo(
      B20(0, { x: 0.35, y: 0.6, zoom: 1.0 }, { x: 0.3, y: 0.6, zoom: 1.06 }, CAP),
      <Sequence from={at("North Vietnamese troops", 230) - 10}>
        <Low kicker="THIỆU'S OBJECTION · U.S. CABLES" title="North Vietnamese troops stay in the South" red="North Vietnamese troops" size={70} narrow />
      </Sequence>,
    ),
  ),
  77: photo(A21(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.6, y: 0.45, zoom: 1.1 })),
  78: sp((at) => (
    <Beats cuts={[at("We were extremely", 250) - 6]}>
      {[
        photo(B18(0, { x: 0.3, y: 0.5, zoom: 1.0 }, { x: 0.35, y: 0.5, zoom: 1.08 }, CAP)),
        <PhotoQuote key="q" shot={B14(0, { x: 0.4, y: 0.5, zoom: 1.1 }, { x: 0.4, y: 0.5, zoom: 1.16 })} lines={["“extremely worried about Hanoi”"]} size={80} source="Nguyễn Thị Bình, Tuổi Trẻ, 18 Jan 2013; our translation" />,
      ]}
    </Beats>
  )),
  79: photo(B13(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 }, CAP), <Low kicker="JANUARY 1973" narrow />),
  80: photo(A50(0, { x: 0.5, y: 0.3, zoom: 1.6 }, { x: 0.5, y: 0.35, zoom: 1.7 }, CAP), <Low kicker="TIME · 4 DECEMBER 1972" title="“The Talks: A Viet Cong View”" size={72} />),
  81: <PhotoQuote shot={B31(0, { x: 0.4, y: 0.5, zoom: 1.2 }, { x: 0.45, y: 0.5, zoom: 1.26 })} lines={["“not … impose a Communist regime”"]} size={76} source="Nguyễn Thị Bình, as reported by TIME, 4 December 1972" />,
  // FULL 1/5
  82: sp((at) => (
    <PhotoQuote shot={B33(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 })} caption lines={["“there exist two administrations, two armies", "and other political forces.”"]} lineAt={[Math.max(16, at("there exist", 90)), Math.max(28, at("there exist", 90) + 12)]} red="two administrations" size={60} source="Nguyễn Thị Bình, as reported by TIME, 4 December 1972" />
  )),
  83: photo(B22(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 })),
  // FULL 2/5
  84: sp((at) => (
    <Beats cuts={[at("In no country", 330) - 40]}>
      {[
        photo(B41(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, CAP)),
        <PhotoQuote key="q" shot={B23(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 })} kicker="THIỆU, DECEMBER 1972" lines={["“In no country in the world", "are there two coexisting governments.”"]} red="two coexisting governments" size={68} source={SRC.d153} />,
      ]}
    </Beats>
  )),
  85: sp((at) => (
    <PhotoQuote shot={B25(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 })} caption lines={["“No mention of the PRG”"]} lineAt={[Math.max(16, at("not be named", 40) - 20)]} red="No mention of the PRG" size={84} source={SRC.d131} />
  )),
  86: photo(A49(0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.1 }, CAP)),
  87: sp((at) => (
    <Beats cuts={[at("The United States and", 200) - 6, at("The Democratic Republic", 380) - 6]}>
      {[
        <PhotoQuote key="q" shot={A49(0, { x: 0.5, y: 0.6, zoom: 1.2 }, { x: 0.5, y: 0.65, zoom: 1.28 })} lines={["“appear nowhere in the text”"]} red="appear nowhere in the text" size={84} source={SRC.d340} />,
        photo(A03(0, { x: 0.5, y: 0.55, zoom: 1.1 }, { x: 0.55, y: 0.6, zoom: 1.18 })),
        // evidence 4/4: the two signature pages
        <TwoPages key="t" />,
      ]}
    </Beats>
  )),
  88: photo(A01(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 }, CAP)),
  // TODO a07: shots.md opens with the NARA treaty file (two-party text) once its catalog entry is confirmed; not in img/ yet.
  89: sp((at) => (
    <PhotoQuote shot={A02(0, { x: 0.6, y: 0.5, zoom: 1.15 }, { x: 0.65, y: 0.5, zoom: 1.22 })} lines={["“with the concurrence of”"]} lineAt={[Math.max(16, at("concurring", 200) - 20)]} note="twice: Saigon's government, and the PRG" noteAt={Math.max(30, at("concurring", 200))} size={80} source={SRC.dsb} />
  )),
  90: sp((at) => (
    <SectionEnd
      cards={[
        sideCount(A01(0, { x: 0.5, y: 0.5, zoom: 1.0 }), "SIDE COUNT · JANUARY 1973", [
          { party: "WASHINGTON & SAIGON", answer: "ONE PAGE" },
          { party: "SAIGON", answer: "'PRG' NOWHERE IN THE ARTICLES" },
          { party: "HANOI & THE PRG", answer: "ANOTHER PAGE" },
          { party: "THE PRG", answer: "'TWO ADMINISTRATIONS'" },
        ]),
        chapter(B41(0, { x: 0.5, y: 0.5, zoom: 1.0 }), "PART VI", "The Answers That Came Later", "1973 – 2019"),
      ]}
    >
      <Beats cuts={[at("two administrations", 220) - 6]}>
        {[
          <PhotoQuote key="f" shot={B33(0, { x: 0.3, y: 0.45, zoom: 1.15 }, { x: 0.3, y: 0.45, zoom: 1.2 })} lines={["« la réalité »"]} note="“the reality” · our translation from the French" size={84} source={GRP_SRC} />,
          // FULL 3/5
          <PhotoQuote key="b" shot={B30(0, { x: 0.5, y: 0.45, zoom: 1.05 }, { x: 0.5, y: 0.45, zoom: 1.1 })} caption lines={["“two administrations, two armies,", "two zones of control and three political forces”"]} red="two administrations" size={60} source={`${GRP_SRC} · our translation`} />,
        ]}
      </Beats>
    </SectionEnd>
  )),

  // ---------- Part 6 · The Answers That Came Later ----------
  91: sp((at) => (
    <PhotoSequence
      shots={[
        B28(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 }, CAP),
        A23(at("Each side", 70) - 8, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.35, zoom: 1.08 }, CAP),
      ]}
    />
  )),
  92: sp((at) => (
    <PhotoSequence
      shots={[
        B41(0, { x: 0.4, y: 0.5, zoom: 1.15 }, { x: 0.45, y: 0.45, zoom: 1.2 }, CAP),
        A24(at("and the Republic", 230) - 8, { x: 0.85, y: 0.5, zoom: 1.6 }, { x: 0.85, y: 0.5, zoom: 1.7 }, CAP),
      ]}
    >
      <Big title="30 April 1975" size={140} until={at("and the Republic", 230) - 8} />
    </PhotoSequence>
  )),
  93: sp((at) => (
    <PhotoSequence
      shots={[
        B03(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, CAP),
        B29(at("The PRG came", 240) - 8, { x: 0.3, y: 0.5, zoom: 1.15 }, { x: 0.35, y: 0.5, zoom: 1.22 }),
      ]}
    >
      <Big title="1976" lines={["Socialist Republic of Vietnam"]} lineAt={[at("the Socialist", 120)]} until={at("The PRG came", 240) - 8} />
      <Sequence from={at("The PRG came", 240)}>
        <Big title="PRG · 1969 – 1976" size={110} />
      </Sequence>
    </PhotoSequence>
  )),
  94: photo(B16(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.16 }, CAP), <Big title="1977" lines={["Vietnam Fatherland Front"]} />),
  95: sp((at) =>
    photo(
      A09(0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.4, zoom: 1.08 }, CAP),
      <>
        <Low kicker="MINISTER OF EDUCATION · 1976 – 1987" narrow until={at("From 1992", 180) - 6} />
        <Sequence from={at("From 1992", 180)}>
          <Low kicker="VICE PRESIDENT · 1992 – 2002" narrow />
        </Sequence>
      </>,
    ),
  ),
  96: photo(BINH_1971(0)),
  97: photo(B10(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.26 }), <Low source="Sources: NYRB 1982 · Nhân Dân 2005 · Đại Đoàn Kết 2015 · Lý luận chính trị 2019" />),
  98: sp((at) => (
    <Beats cuts={[at("By then", 250) - 6]}>
      {[
        photo(B25(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.08 }, CAP), <Lower name="Trương Như Tảng" sub="say “Chuong Nyoo Tang” · Minister of Justice, PRG · not pictured" />),
        photo(B39(0, { x: 0.5, y: 0.6, zoom: 1.0 }, { x: 0.5, y: 0.65, zoom: 1.08 }, CAP), <Low kicker="1979" narrow />),
      ]}
    </Beats>
  )),
  99: sp((at) => (
    <Beats cuts={[at("which was preparing", 200) - 6, at("we formed", 330) - 6]}>
      {[
        <PhotoQuote key="q" shot={B40(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.55, y: 0.5, zoom: 1.16 })} lines={["“in response to a request by the Communist Party”"]} red="in response to a request by the Communist Party" size={60} source={NYRB} />,
        photo(A19(0, { x: 0.8, y: 0.5, zoom: 1.3 }, { x: 0.75, y: 0.5, zoom: 1.36 })),
        photo(B05(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.26 })),
      ]}
    </Beats>
  )),
  // FULL 4/5
  100: sp((at) => (
    <Beats cuts={[at("He named", 200) - 6]}>
      {[
        <PhotoQuote key="q" shot={B22(0, { x: 0.4, y: 0.5, zoom: 1.2 }, { x: 0.45, y: 0.5, zoom: 1.26 })} lines={["“Only a few of the PRG cabinet members were communists …”"]} size={60} source={NYRB} />,
        photo(A08(0, { x: 0.02, y: 0.45, zoom: 1.6 }, { x: 0.02, y: 0.4, zoom: 1.7 })),
      ]}
    </Beats>
  )),
  101: sp((at) => (
    <Beats cuts={[at("the Hanoi leadership", 200) - 6]}>
      {[
        photo(B24(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.26 })),
        <PhotoQuote key="q" shot={B15(0, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 })} lines={["“orchestrated their position toward us”"]} size={68} source={NYRB} />,
      ]}
    </Beats>
  )),
  102: sp((at) => (
    <Beats cuts={[at("Victory Day", 160) - 6]}>
      {[
        photo(A25(0, { x: 0.4, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.18 }, CAP)),
        <PhotoQuote key="q" shot={B41(0, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 })} lines={["“no victory for the NLF, or for the South”"]} size={64} source={NYRB} />,
      ]}
    </Beats>
  )),
  103: photo(B14(0, { x: 0.2, y: 0.5, zoom: 1.2 }, { x: 0.25, y: 0.5, zoom: 1.26 }), <Low kicker="VIETNAM'S OFFICIAL HISTORIANS" />),
  104: sp((at) => {
    const c2 = at("pushed ahead", 560) - 6;
    return (
      <Beats cuts={[at("the Politburo", 240) - 6, c2]}>
        {[
          photo(B16(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.35, y: 0.5, zoom: 1.26 }), <Lower name="Trịnh Thị Hồng Hạnh" sub="Institute of Party History · Lý luận chính trị, no. 6/2019 · not pictured" />),
          photo(B05(0, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.55, y: 0.5, zoom: 1.26 }, CAP), <Low kicker="JANUARY 1969 · POLITBURO → COSVN" sub="Central Office for South Vietnam" />),
          <PhotoQuote key="q" shot={B06(0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 })} lines={["“pushed ahead with forming”"]} red="pushed ahead with forming" size={84} note="our translation" source="Trịnh Thị Hồng Hạnh, Lý luận chính trị, no. 6/2019" />,
        ]}
      </Beats>
    );
  }),
  105: <PhotoQuote shot={B16(0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.65, y: 0.5, zoom: 1.26 })} lines={["“from one centre”"]} red="from one centre" size={96} note="our translation" source="Hà Đăng, Nhân Dân, 2005" />,
  106: sp((at) => (
    <Beats cuts={[at("a strategic", 220) - 6]}>
      {[
        photo(A08(0, { x: 0.05, y: 0.3, zoom: 2.0 }, { x: 0.05, y: 0.28, zoom: 2.1 })),
        <PhotoQuote key="q" shot={B27(0, { x: 0.6, y: 0.4, zoom: 1.2 }, { x: 0.65, y: 0.4, zoom: 1.26 })} lines={["“a strategic initiative of the Party”"]} red="a strategic initiative of the Party" size={76} note="our translation" source="Nguyễn Thị Bình, Đại Đoàn Kết, 23 August 2015" />,
      ]}
    </Beats>
  )),
  107: photo(A25(0, { x: 0.6, y: 0.5, zoom: 1.2 }, { x: 0.55, y: 0.5, zoom: 1.26 })),
  108: photo(B22(0, { x: 0.7, y: 0.5, zoom: 1.25 }, { x: 0.65, y: 0.5, zoom: 1.3 })), // Tảng's view: narration only
  109: sp((at) => (
    <Beats cuts={[at("Two, yet one", 200) - 10]}>
      {[photo(B17(0, { x: 1.0, y: 1.0, zoom: 1.8 }, { x: 1.0, y: 1.0, zoom: 1.86 })), <PhotoQuote key="q" shot={B14(0, { x: 0.5, y: 0.5, zoom: 1.2 }, { x: 0.5, y: 0.5, zoom: 1.26 })} lines={["TUY HAI MÀ MỘT"]} note="“two, yet one” · our translation" source="Hà Đăng, Nhân Dân, 2005 · Nguyễn Thị Bình, Đại Đoàn Kết, 2015" size={90} />]}
    </Beats>
  )),
  110: <PhotoQuote shot={B12(0, { x: 0.8, y: 0.5, zoom: 1.25 }, { x: 0.75, y: 0.5, zoom: 1.32 })} kicker="WASHINGTON · 1965" lines={["“formed at Hanoi's order”"]} size={80} source={SRC.wp} />,
  111: <PhotoQuote shot={B41(0, { x: 0.2, y: 0.5, zoom: 1.25 }, { x: 0.25, y: 0.5, zoom: 1.3 })} kicker="SAIGON · DECEMBER 1972" lines={["“two coexisting governments”"]} size={80} source={"Thiệu · " + SRC.d153} />,
  112: (
    <SectionEnd
      cards={[
        { len: SIDE_F, node: (
          <SideCountOnPhoto
            bg={B30(0, { x: 0.5, y: 0.45, zoom: 1.0 })}
            heading="SIDE COUNT · LATER"
            framesPerLine={12}
            lines={[
              { party: "WASHINGTON", answer: "'FORMED AT HANOI'S ORDER'" },
              { party: "SAIGON", answer: "'NO COUNTRY ... TWO COEXISTING GOVERNMENTS'" },
              { party: "HANOI", answer: "'TWO, YET ONE'" },
              { party: "THE PRG", answer: "'THE AUTHENTIC REPRESENTATIVE'", note: "PRG statement, 1973 · our translation" },
            ]}
          />
        ) },
        // FULL 5/5 · Tảng's line, separate from the four parties (script). TODO: chủ kênh chọn câu (shots.md cảnh 187).
        { len: 120, node: <PhotoQuote shot={B25(0, { x: 0.7, y: 0.5, zoom: 1.2 })} lines={["“Only a few of the PRG cabinet members were communists …”"]} size={60} source="Trương Như Tảng, former PRG justice minister, 1982" /> },
        chapter(B34(0, { x: 0.5, y: 0.5, zoom: 1.1 }), undefined, "How Many Sides"),
      ]}
    >
      <PhotoQuote shot={B33(0, { x: 0.7, y: 0.45, zoom: 1.2 }, { x: 0.7, y: 0.45, zoom: 1.26 })} caption lines={["« le représentant authentique »"]} note="“the authentic representative” · our translation" size={72} source={GRP_SRC} />
    </SectionEnd>
  ),

  // ---------- Ending · How Many Sides ----------
  113: photo(A09(0, { x: 0.5, y: 0.4, zoom: 1.05 }, { x: 0.5, y: 0.4, zoom: 1.1 }, CAP), <Low kicker="AUGUST 2025 · HERO OF LABOUR" />),
  114: photo(B30(0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 })),
  115: photo(BINH_1971(0)),
  116: photo(A49(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.45, zoom: 1.2 })),
  117: (
    <SectionEnd cards={[{ len: 150, node: <ChapterOnPhoto bg={B34(0, { x: 0.5, y: 0.5, zoom: 1.12 })} title="The Weaker Hand" /> }]}>
      {photo(B34(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }))}
    </SectionEnd>
  ),
};

// Every scene gets the scene-level clock that TextLayer uses to keep text out of the dissolves.
export const EP02_SCENES: Record<number, React.ReactNode> = Object.fromEntries(
  Object.entries(RAW).map(([n, node]) => [n, <SceneRoot key={n}>{node}</SceneRoot>]),
);
