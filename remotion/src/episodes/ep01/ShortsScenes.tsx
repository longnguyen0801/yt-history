import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { TelegramCard } from "../../components/documents/TelegramCard";
import { Spoken } from "../../components/scene/SpokenTiming";
import { UnverifiedBadge, VPhotoSequence, VShot, VText, VTwoAccounts } from "./ShortsKit";
import type { ShortDef } from "./Shorts";

// Vertical scenes for the episode 01 Shorts, one per narration segment n, re-laid out from EP01_SCENES (scenes.tsx).
// Same photos, captions, credits and on-screen facts as the long video. Rules kept (CLAUDE.md):
// - caption on screen when the photo's date or place differs from what is narrated;
// - the 1973 table photo is always shown whole across the width, zoom ≤ 1.3 (the source does not say who sits where);
// - the 1949 museum photo is always shown whole, with the museum's caption;
// - at most one red element per frame; every quotation carries its source.
// Shorts start with no context, so a name gets its pronunciation the first time it appears in each Short.
// Each Short's block starts with a "// ===== SHORT n" marker (used to split image credits per Short).

const IMG = "episodes/01-le-duc-tho-nobel/img/";
const NARA_NIXON = "Nixon White House Photographs · National Archives (NARA) · public domain";
const WH_1973 = "White House Photo · U.S. Department of State, Office of the Historian · public domain";
const MUSEUM_1949 = "Vietnam National Museum of History · public domain";

type V = { x: number; y: number; zoom: number };
const shot = (file: string, caption: string, credit: string, at = 0, from?: V, to?: V, extra: Partial<VShot> = {}): VShot => ({
  src: IMG + file,
  caption,
  credit,
  at,
  from,
  to,
  onScreen: true,
  ...extra,
});
const HIDE = { onScreen: false };

const capZoom = (v?: V) => (v ? { ...v, zoom: Math.min(v.zoom, 1.3) } : v);
// Whole frame across the width, never cropped to one face.
const TABLE_1973 = (at = 0, from?: V, to?: V, extra: Partial<VShot> = {}) =>
  shot("a01_wh_kissinger_tho_23jan1973.jpg", "Kissinger and Lê Đức Thọ initial the agreement, Paris, 23 January 1973", WH_1973, at, capZoom(from), capZoom(to), { band: true, ...extra });
// Always whole, always with the museum's caption.
const PHOTO_1949 = (at = 0, extra: Partial<VShot> = {}) =>
  shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Photo: 24 January 1949. Communist Party regional committee in the South. Museum caption names, left to right, Lê Duẩn and Lê Đức Thọ (our translation)", MUSEUM_1949, at, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.04 }, { band: true, bandY: 0.36, aspect: 470 / 480, ...extra, onScreen: true });

const THO_SUB = "“Lay Dook Taw” · Hanoi's negotiator in Paris";
const TELEGRAM_THO = "Declines the Nobel Peace Prize. The Paris agreement is not being respected. Peace has not been restored in South Vietnam.";

const Dim: React.FC<{ v?: number }> = ({ v = 0.55 }) => <AbsoluteFill style={{ background: `rgba(14,12,10,${v})` }} />;

// ===== SHORT 1 · 79–86 · the only person to turn down the Nobel Peace Prize =====
const SHORT1: Record<number, React.ReactNode> = {
  79: (
    <VPhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu, South Vietnam's president, 1969", NARA_NIXON, 0, { x: 0.3, y: 0.45, zoom: 1.0 }, { x: 0.3, y: 0.4, zoom: 1.08 })]}>
      <VText kicker="THE 1973 NOBEL PEACE PRIZE" title="Saigon: yes to Kissinger. Not to Thọ." source="as reported by TIME magazine" size={92} titleAt={-20} />
    </VPhotoSequence>
  ),
  80: (
    <VPhotoSequence shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Hanoi, March 1973", "U.S. Air Force · NARA · public domain", 0, { x: 0.3, y: 0.45, zoom: 1.0 }, { x: 0.28, y: 0.45, zoom: 1.08 })]}>
      <VText kicker="HANOI" title="At first, silence" source="as reported by TIME magazine" size={110} />
    </VPhotoSequence>
  ),
  81: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.04 })]}>
      <VText title="Lê Đức Thọ" sub={THO_SUB} size={100} shade={false} />
    </VPhotoSequence>
  ),
  82: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.04 }, { x: 0.5, y: 0.5, zoom: 1.08 }, HIDE)]}>
      <VText keyword title="Declined" size={190} />
    </VPhotoSequence>
  ),
  83: (
    <VPhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo · photographed 2012", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.08 })]}>
      <Dim />
      <TelegramCard date="OCT 1973" from="HANOI" body={TELEGRAM_THO} style={{ position: "absolute", left: 150, top: 560, transform: "rotate(-1.5deg)" }} />
    </VPhotoSequence>
  ),
  84: (
    <Spoken>
      {(at) => (
        <VPhotoSequence
          shots={[
            TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.12 }, { x: 0.5, y: 0.5, zoom: 1.2 }, HIDE),
            shot("p11_rogers_signing_27jan1973.jpg", "William Rogers signs the agreement, Paris, 27 January 1973", NARA_NIXON, at("Peace", 240) - 14, { x: 0.45, y: 0.45, zoom: 1.0 }, { x: 0.45, y: 0.42, zoom: 1.08 }),
          ]}
        >
          <VText
            kicker="HIS REASONING, IN SUMMARY"
            lines={["The Paris agreement is being violated", "Peace has not been restored in the South", "He would consider the prize when it is"]}
            lineAt={[at("Paris agreement", 60), at("Peace", 240), at("He would", 380)]}
            size={92}
          />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  85: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.2 }, { x: 0.5, y: 0.5, zoom: 1.25 }, HIDE)]}>
      <Dim />
      <TelegramCard date="OCT 1973" from="HANOI" body={TELEGRAM_THO} startFrame={-200} style={{ position: "absolute", left: 150, top: 560, transform: "rotate(-1.5deg)" }} />
    </VPhotoSequence>
  ),
  86: (
    <VPhotoSequence shots={[PHOTO_1949()]}>
      <VText title="Lê Đức Thọ: the only person to turn down the Nobel Peace Prize" size={62} />
    </VPhotoSequence>
  ),
};

// ===== SHORT 2 · 94–99 · Kissinger asks to give the prize back =====
const SHORT2: Record<number, React.ReactNode> = {
  94: (
    <VPhotoSequence shots={[shot("f01_frequent_wind_29apr1975.jpg", "U.S. Marine aboard USS Hancock during the evacuation of Saigon, 29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · public domain", 0, { x: 0.62, y: 0.5, zoom: 1.0 }, { x: 0.66, y: 0.5, zoom: 1.08 })]}>
      <VText keyword kicker="THE FINAL OFFENSIVE" title="March 1975" size={170} titleAt={-20} />
    </VPhotoSequence>
  ),
  95: (
    <VPhotoSequence shots={[PHOTO_1949()]}>
      <VText title="Lê Đức Thọ" sub={THO_SUB} size={90} />
    </VPhotoSequence>
  ),
  96: (
    <VPhotoSequence shots={[shot("p14_usmc_okinawa_helicopter_apr1975.jpg", "The evacuation of Saigon, April 1975", "U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.35, zoom: 1.08 }, HIDE)]}>
      <VText keyword kicker="SAIGON" title="30 April 1975" size={150} />
    </VPhotoSequence>
  ),
  97: (
    <Spoken>
      {(at) => (
        <VTwoAccounts
          top={{ label: "OFFICIAL NAME IN VIETNAM", quote: "Liberation Day · Reunification Day", src: IMG + "i03_reunification_palace_2013.jpg", credit: "Reunification Palace, Ho Chi Minh City, photographed 2013 · Diego Delso · CC BY-SA 3.0", at: 6 }}
          bottom={{ label: "MANY WHO LEFT", quote: "Black April", src: IMG + "i02_uss_blue_ridge_refugees_1may1975.jpg", credit: "USS Blue Ridge lowers a boat to help evacuate refugees, 1 May 1975 · U.S. Navy · public domain", at: at("Many", 200) }}
        />
      )}
    </Spoken>
  ),
  98: (
    <Spoken>
      {(at) => (
        <VPhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.08 }, HIDE)]}>
          <Dim />
          <Sequence durationInFrames={Math.max(30, at("has been", 420))}>
            <TelegramCard date="1 MAY 1975" from="KISSINGER" body="Asks the Nobel Committee to take back the Peace Prize." style={{ position: "absolute", left: 150, top: 1020, transform: "rotate(1.5deg)" }} />
          </Sequence>
          <Sequence from={Math.max(30, at("has been", 420))}>
            <VText position="center" kicker="KISSINGER TO THE NOBEL COMMITTEE · 1 MAY 1975" lines={["the peace sought through negotiation", "“has been overturned by force”"]} lineAt={[4, 10]} redLine={1} source="Quoted by Reuters from the cable in the committee's archive" size={100} shade={false} />
          </Sequence>
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  99: (
    <VPhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.08 }, HIDE)]}>
      <VText keyword kicker="THE COMMITTEE" title="Refused" size={180} />
    </VPhotoSequence>
  ),
};

// ===== SHORT 3 · 24–26 · the secret house and Pompidou's jet =====
const SHORT3: Record<number, React.ReactNode> = {
  24: (
    <Spoken>
      {(at) => (
        <VPhotoSequence
          shots={[
            shot("c01_rue_darthe_choisy_2022.jpg", "Rue Darthé, Choisy-le-Roi, photographed 2022", "Chabe01 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.55, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }),
            shot("c02_plaque_rue_darthe_2022.jpg", "Street sign, rue Darthé, Choisy-le-Roi, photographed 2022", "Chabe01 · Wikimedia Commons · CC BY-SA 4.0", at("11 rue", 120) - 8, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.1 }),
          ]}
        >
          <VText
            kicker="PARIS · 21 FEBRUARY 1970"
            title="The secret channel"
            sub="Henry Kissinger meets Lê Đức Thọ (“Lay Dook Taw”), Hanoi's negotiator"
            lines={["11 rue Darthé, Choisy-le-Roi"]}
            lineAt={[at("11 rue", 120)]}
            size={104}
            titleAt={-20}
          />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  25: (
    <Spoken>
      {(at) => (
        <VPhotoSequence
          shots={[
            shot("c08_nixon_kissinger_lawn_aug1971.jpg", "Nixon and Kissinger, White House South Lawn, 10 August 1971", "Oliver F. Atkins · " + NARA_NIXON, 0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, HIDE),
            shot("c03_avord_e3f_2004.jpg", "Avord air base, central France, photographed 2004", "U.S. Air Force · public domain", at("French air force", 220) - 8, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.45, y: 0.5, zoom: 1.08 }),
            shot("c04_pompidou_arrival_24feb1970.jpg", "President Pompidou of France arrives at the White House, 24 February 1970", "Robert L. Knudsen · " + NARA_NIXON, at("Pompidou", 560) - 8, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.08 }),
          ]}
        >
          <VText
            kicker="KISSINGER, WHITE HOUSE YEARS (1979)"
            title="The secret route"
            lines={["Washington → French air base", "Gen. Vernon Walters, U.S. attaché", "President Pompidou's own jet"]}
            lineAt={[at("Washington", 150), at("Vernon", 330), at("Pompidou", 560)]}
            size={96}
          />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  26: (
    <Spoken>
      {(at) => (
        <VPhotoSequence
          shots={[
            TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }),
            shot("c05_nixon_thieu_midway_8jun1969.jpg", "South Vietnam's President Nguyễn Văn Thiệu with President Nixon, Midway Island, 8 June 1969", NARA_NIXON, at("Saigon", 200) - 8, { x: 0.3, y: 0.42, zoom: 1.0 }, { x: 0.3, y: 0.38, zoom: 1.08 }),
          ]}
        >
          <VText kicker="NOT IN THE ROOM" title="Saigon" sub="and the Provisional Revolutionary Government" titleAt={at("Saigon", 200)} size={130} />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
};

// ===== SHORT 4 · 42–45 · 69 changes =====
const SHORT4: Record<number, React.ReactNode> = {
  42: (
    <Spoken>
      {(at) => (
        <VPhotoSequence shots={[shot("c06_gif_place_eglise_2005.jpg", "Gif-sur-Yvette, southwest of Paris, photographed 2005", "Thierry · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.45, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.45, zoom: 1.08 })]}>
          <VText
            kicker="20 NOVEMBER 1972 · GIF-SUR-YVETTE"
            title="69 changes"
            titleAt={-20}
            lines={["Saigon's demands, in the U.S. record", "American demands, in Hanoi's accounts"]}
            lineAt={[at("In the American", 220), at("Hanoi's accounts", 400)]}
            size={150}
          />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  43: (
    <VPhotoSequence shots={[shot("d04_b52d_utapao_30oct1972.jpg", "A B-52D lands at U-Tapao, Thailand, after a mission over Vietnam, 30 October 1972", "U.S. Air Force · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.45, y: 0.5, zoom: 1.08 })]}>
      <VText kicker="13 DECEMBER 1972" title="The talks break down" size={110} />
    </VPhotoSequence>
  ),
  44: (
    <VPhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.08 }, HIDE)]}>
      <VText kicker="KISSINGER · 16 DECEMBER 1972" lines={["“The only thing that is lacking is one decision in Hanoi.”"]} lineAt={[6]} source="Department of State Bulletin, 8 January 1973" size={100} />
    </VPhotoSequence>
  ),
  45: (
    <VPhotoSequence shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Hanoi, March 1973", "U.S. Air Force · NARA · public domain", 0, { x: 0.65, y: 0.5, zoom: 1.0 }, { x: 0.7, y: 0.45, zoom: 1.08 })]}>
      <VText
        kicker="HANOI'S POLITBURO TO LÊ ĐỨC THỌ · 22 NOVEMBER 1972"
        title="“the U.S has changed the content of the Agreement”"
        source="Vietnamese record (Major Events, vol. 4), as cited in FRUS vol. XLII"
        size={84}
      />
    </VPhotoSequence>
  ),
};

// ===== SHORT 5 · 46–48 · Linebacker II / Điện Biên Phủ in the air =====
const SHORT5: Record<number, React.ReactNode> = {
  46: (
    <Spoken>
      {(at) => (
        <VPhotoSequence shots={[shot("d05_b52d_andersen_15dec1972.jpg", "B-52Ds await take-off at Andersen Air Force Base, Guam, before a mission over North Vietnam, 15 December 1972", "U.S. Air Force · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.58, y: 0.5, zoom: 1.08 })]}>
          <VText kicker="18 – 29 DECEMBER 1972" title="Linebacker II" sub="the American name" titleAt={-20} size={140} />
        </VPhotoSequence>
      )}
    </Spoken>
  ),
  47: (
    <Spoken>
      {(at) => (
        <VTwoAccounts
          top={{ label: "WASHINGTON'S AIM · STATE DEPT. HISTORIANS", quote: "“to shock the North Vietnamese back to the negotiations”", source: "U.S. Department of State, Office of the Historian", src: IMG + "d05_b52d_andersen_15dec1972.jpg", credit: "B-52Ds, Guam, 15 December 1972 · U.S. Air Force · public domain", at: 6 }}
          bottom={{ label: "HANOI", quote: "“Điện Biên Phủ in the air”", source: "How Hanoi remembers the 12-day campaign", src: IMG + "d06_b52_wreck_huutiep_2012.jpg", credit: "B-52 wreckage, Hữu Tiệp lake, Hanoi, photographed 2012 · calflier001 · CC BY-SA 2.0", at: at("In Hanoi", 260) }}
        />
      )}
    </Spoken>
  ),
  48: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 })]}>
      <VText kicker="8 – 13 JANUARY 1973" title="The text is finished" size={110} />
    </VPhotoSequence>
  ),
};

// ===== SHORT 6 · 100–106 · two telegrams =====
const TwoTelegramsV: React.FC = () => (
    <VPhotoSequence shots={[shot("p11_rogers_signing_27jan1973.jpg", "Secretary of State William Rogers signs the agreement, Paris, 27 January 1973", NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }, HIDE)]}>
      <Dim v={0.5} />
      <TelegramCard date="OCT 1973" from="HANOI" body="Declines the Nobel Peace Prize. Peace not yet restored." startFrame={-12} style={{ position: "absolute", left: 110, top: 300, transform: "rotate(-2deg)" }} />
      <TelegramCard date="MAY 1975" from="KISSINGER" body="Asks to return the Nobel Peace Prize." startFrame={14} style={{ position: "absolute", left: 250, top: 860, transform: "rotate(1.5deg)" }} />
    </VPhotoSequence>
);

const SHORT6: Record<number, React.ReactNode> = {
  100: <TwoTelegramsV />,
  101: (
    <VTwoAccounts
      top={{ label: "1973 · HANOI", quote: "Peace has not been restored", source: "Lê Đức Thọ's cable, October 1973 (summary)", src: IMG + "b01_gialam_hanoi_mar1973.jpg", credit: "Hanoi, March 1973 · U.S. Air Force · NARA · public domain", at: 6 }}
      bottom={{ label: "1975 · KISSINGER", quote: "“has been overturned by force”", source: "Kissinger's cable, 1 May 1975, via Reuters", src: IMG + "a05_state_dept_kissinger_portrait.jpg", credit: "Henry Kissinger · U.S. Department of State · public domain", at: 99999 }}
    />
  ),
  102: (
    <VTwoAccounts
      top={{ label: "1973 · HANOI", quote: "Peace has not been restored", source: "Lê Đức Thọ's cable, October 1973 (summary)", src: IMG + "b01_gialam_hanoi_mar1973.jpg", credit: "Hanoi, March 1973 · U.S. Air Force · NARA · public domain", at: -60 }}
      bottom={{ label: "1975 · KISSINGER", quote: "“has been overturned by force”", source: "Kissinger's cable, 1 May 1975, via Reuters", src: IMG + "a05_state_dept_kissinger_portrait.jpg", credit: "Henry Kissinger · U.S. Department of State · public domain", at: 6 }}
    />
  ),
  103: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.06 })]}>
      <VText keyword kicker="THE NOBEL PEACE PRIZE 1973" title="For a ceasefire" size={140} />
    </VPhotoSequence>
  ),
  104: (
    <VPhotoSequence shots={[shot("f01_frequent_wind_29apr1975.jpg", "U.S. Marine aboard USS Hancock during the evacuation of Saigon, 29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · public domain", 0, { x: 0.62, y: 0.5, zoom: 1.0 }, { x: 0.66, y: 0.5, zoom: 1.08 }, HIDE)]}>
      <VText keyword title="27 months" lines={["after the signing. Not at a negotiating table."]} lineAt={[60]} size={150} />
    </VPhotoSequence>
  ),
  105: (
    <VPhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.06 }, { x: 0.5, y: 0.5, zoom: 1.12 }, HIDE)]}>
      <VText kicker="1911 – 1990" title="Lê Đức Thọ" sub="“Lay Dook Taw” · never accepted the prize · died in Hanoi, 1990" size={110} />
    </VPhotoSequence>
  ),
  106: (
    <VPhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.25, zoom: 1.0 }, { x: 0.5, y: 0.25, zoom: 1.08 }, HIDE)]}>
      <VText position="center" kicker="YOUR TURN" lines={["Would you have given the prize at all?"]} lineAt={[90]} size={110} />
    </VPhotoSequence>
  ),
};


// ===== SHORT 7 · new narration (episodes/01s-two-records) · one meeting, two records, 21 August 1968 =====
// Segment numbers are this Short's own (1–9), from episodes/01s-two-records/script.md. Segments 7 and 9 were recorded
// but are left out (timeline-1-6,8) to keep the Short near 60 s; segment 7's point is in segment 6's on-screen source.
// No photo is used to point at Xuân Thủy or Lê Đức Thọ (no identified photo of them in 1968).
// The Tiền Phong page is copyrighted: only the quoted words, with the source, never a picture of the page.
const MAJESTIC = (at = 0, from?: V, to?: V, extra: Partial<VShot> = {}) =>
  shot("p15_peninsula_ex_majestic_2014.jpg", "The former Hotel Majestic, Avenue Kléber, Paris, where the official talks were held (photographed 2014)", "PPR 19 · Wikimedia Commons · CC BY-SA 4.0", at, from, to, extra);
const HARRIMAN = (at = 0, extra: Partial<VShot> = {}) =>
  shot("o06_harriman_1965_anefo.jpg", "W. Averell Harriman (photo: The Hague, 1965)", "Joost Evers / Anefo · Nationaal Archief · CC0", at, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.26, zoom: 1.08 }, extra);
const TP_SOURCE = "Tiền Phong (Vietnam), Xuân Ba, 25 January 2013 · our translation";

const SHORT7: Record<number, React.ReactNode> = {
  1: (
    <VPhotoSequence shots={[MAJESTIC(0, { x: 0.35, y: 0.5, zoom: 1.0 }, { x: 0.4, y: 0.5, zoom: 1.08 })]}>
      <VText keyword kicker="PARIS" title="21 August 1968" size={150} titleAt={-20} />
    </VPhotoSequence>
  ),
  2: (
    <VPhotoSequence shots={[HARRIMAN()]}>
      <VText kicker="A VIETNAMESE ACCOUNT · TIỀN PHONG, 2013" title="Averell Harriman" sub="Head of the U.S. delegation in Paris, 1968" size={96} />
      <UnverifiedBadge source="Tiền Phong, 2013" />
    </VPhotoSequence>
  ),
  3: (
    <VPhotoSequence shots={[MAJESTIC(0, { x: 0.6, y: 0.5, zoom: 1.1 }, { x: 0.62, y: 0.5, zoom: 1.16 }, HIDE)]}>
      <VText
        position="center"
        kicker="XUÂN THỦY · “SWUN TWEE” · HEAD OF THE NORTH VIETNAMESE DELEGATION"
        lines={["“Are you threatening us? … We are ready to fight again!”"]}
        lineAt={[8]}
        source={"“Ông dọa đấy à? Ném bom trở lại à? Chúng tôi sẵn sàng đánh lại!” · " + TP_SOURCE}
        size={100}
      />
      <UnverifiedBadge source="Tiền Phong, 2013" />
    </VPhotoSequence>
  ),
  4: (
    <VPhotoSequence shots={[MAJESTIC(0, { x: 0.62, y: 0.5, zoom: 1.16 }, { x: 0.64, y: 0.5, zoom: 1.22 }, HIDE)]}>
      <VText
        position="center"
        kicker="LÊ ĐỨC THỌ · “LAY DOOK TAW” · SPECIAL ADVISER TO THE DELEGATION"
        lines={["“You cannot threaten us with war. We have fought each other for many years…”"]}
        lineAt={[8]}
        source={"“Ông dọa bằng chiến tranh không được đâu! Chúng ta đã đánh nhau nhiều năm rồi còn lạ gì nhau...” · " + TP_SOURCE}
        size={92}
      />
      <UnverifiedBadge source="Tiền Phong, 2013" />
    </VPhotoSequence>
  ),
  5: (
    <VPhotoSequence shots={[HARRIMAN(0, HIDE)]}>
      <UnverifiedBadge source="Tiền Phong, 2013" />
    </VPhotoSequence>
  ),
  6: (
    <VPhotoSequence shots={[MAJESTIC(0, { x: 0.45, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }, HIDE)]}>
      <VText
        position="center"
        kicker="U.S. RECORD · HARRIMAN–VANCE CABLE · 21 AUGUST 1968"
        lines={["“Today's tea break, although short, was one of the most interesting we have had.”"]}
        lineAt={[8]}
        source="Foreign Relations of the United States, 1964–68, vol. VI, doc. 334. Also checked: vol. VII, docs. 7, 54, 58 (Sept.–Oct. 1968)"
        size={92}
      />
    </VPhotoSequence>
  ),
  8: (
    <VTwoAccounts
      top={{ label: "VIETNAMESE ACCOUNT · TIỀN PHONG, 2013", quote: "A threat, and the reply", badge: "UNVERIFIED ACCOUNT", src: IMG + "p15_peninsula_ex_majestic_2014.jpg", credit: "The former Hotel Majestic, Paris, photographed 2014 · PPR 19 · CC BY-SA 4.0", at: 0, pos: "20% 50%" }}
      bottom={{ label: "U.S. RECORD · FRUS", quote: "A tea break, and an invitation", src: IMG + "p15_peninsula_ex_majestic_2014.jpg", credit: "The former Hotel Majestic, Paris, photographed 2014 · PPR 19 · CC BY-SA 4.0", at: 0, pos: "80% 50%" }}
    />
  ),
};

export const EP01_SHORTS: ShortDef[] = [
  { range: "79-86", scenes: SHORT1 },
  { range: "94-99", scenes: SHORT2 },
  { range: "24-26", scenes: SHORT3 },
  { range: "42-45", scenes: SHORT4, endSec: 3.6 },
  { range: "46-48", scenes: SHORT5 },
  { range: "100-106", scenes: SHORT6 },
  // Narration played 6% faster (ffmpeg atempo=1.06, pitch kept; timeline-1-6,8-x106.json has the times scaled) to stay under 60 s.
  { range: "1-6,8", scenes: SHORT7, timelineFile: "episodes/01s-two-records/timeline-1-6,8-x106.json", endSec: 2.2 },
];
