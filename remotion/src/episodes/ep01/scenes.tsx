import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { PhotoSequence, Shot } from "../../components/brand/PhotoSequence";
import { TextOverlay } from "../../components/text/TextOverlay";
import { TelegramCard } from "../../components/documents/TelegramCard";
import { ChapterCard } from "../../components/cards/ChapterCard";
import { Spoken } from "../../components/scene/SpokenTiming";
import { TwoAccounts } from "../../components/text/TwoAccounts";

// One scene per narration segment (segment numbers from timeline.json / script.md order).
// Style: every scene is a full-screen archive photo with text printed on top (no paper cards).
// Facts on screen must match script.md and sources.md. Every photo must have a row in assets.csv,
// and its caption must say when it was taken if that is not the moment being narrated.
// `at("word")` = frame within the scene when that word is spoken (speech text, i.e. ASCII spellings).

const IMG = "episodes/01-le-duc-tho-nobel/img/";
const NARA_NIXON = "Nixon White House Photographs · National Archives (NARA) · public domain";
const BNF_SALLES = "André Salles · Bibliothèque nationale de France (Gallica) · public domain";
const WH_1973 = "White House Photo · U.S. Department of State, Office of the Historian · public domain";

type V = { x: number; y: number; zoom: number };
const shot = (file: string, caption: string, credit: string, at = 0, from?: V, to?: V, extra: Partial<Shot> = {}): Shot => ({
  src: IMG + file,
  caption,
  credit,
  at,
  from,
  to,
  onScreen: true, // default: show; set false where the photo matches what is narrated (see PhotoSequence)
  ...extra,
});
const HIDE = { onScreen: false };

// The source does not say who sits where: never zoom in far enough to single out one face (max 1.3x).
const capZoom = (v?: V) => (v ? { ...v, zoom: Math.min(v.zoom, 1.3) } : v);
const TABLE_1973 = (at = 0, from?: V, to?: V, extra: Partial<Shot> = {}) =>
  shot("a01_wh_kissinger_tho_23jan1973.jpg", "Kissinger and Lê Đức Thọ initial the agreement, Paris, 23 January 1973", WH_1973, at, capZoom(from), capZoom(to), extra);
const SIGNING_1973 = (at = 0, from?: V, to?: V, extra: Partial<Shot> = {}) =>
  shot("p01_knudsen_signing_27jan1973.jpg", "Signing the Paris agreement on Vietnam, Hotel Majestic, Paris, 27 January 1973", "Robert L. Knudsen · " + NARA_NIXON, at, from, to, extra);

const TwoTelegrams: React.FC = () => {
  const { durationInFrames } = useVideoConfig();
  const split = Math.round(durationInFrames * 0.55);
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={split + 12}>
        <PhotoSequence
          shots={[
            shot("p11_rogers_signing_27jan1973.jpg", "Secretary of State William Rogers signs the agreement, Paris, 27 January 1973", NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.5, y: 0.45, zoom: 1.15 }, HIDE),
          ]}
        >
          <AbsoluteFill style={{ background: "rgba(14,12,10,0.45)" }} />
          <TelegramCard date="OCT 1973" from="HANOI" body="Declines the Nobel Peace Prize. Peace not yet restored." style={{ position: "absolute", left: 140, top: 240, transform: "rotate(-2deg)" }} />
          <TelegramCard date="MAY 1975" from="KISSINGER" body="Asks to return the Nobel Peace Prize." startFrame={14} style={{ position: "absolute", right: 140, top: 400, transform: "rotate(1.5deg)" }} />
        </PhotoSequence>
      </Sequence>
      <Sequence from={split}>
        <ChapterCard kicker="THE WEAKER HAND" title="The Man Who Refused the Nobel" />
      </Sequence>
    </AbsoluteFill>
  );
};

export const EP01_SCENES: Record<number, React.ReactNode> = {
  // ---------- Cold open ----------
  1: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[SIGNING_1973(0, { x: 0.35, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.45, zoom: 1.15 }, HIDE)]}>
          <TextOverlay
            kicker="OSLO · OCTOBER 1973"
            title="The Nobel Peace Prize"
            lines={["“for jointly having negotiated a cease fire in Vietnam in 1973”"]}
            lineAt={[at("negotiating", 40)]}
            source="Prize citation · nobelprize.org"
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  2: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.7, y: 0.5, zoom: 1.1 }, HIDE)]}>
    </PhotoSequence>
  ),
  3: (
    <PhotoSequence
      shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger, official portrait as Secretary of State (1973–1977)", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.1 }, HIDE)]}
    >
      <TextOverlay title="Henry Kissinger" size={104} />
    </PhotoSequence>
  ),
  4: (
    <PhotoSequence
      shots={[shot("p14_usmc_okinawa_helicopter_apr1975.jpg", "April 1975: a South Vietnamese helicopter is pushed off USS Okinawa to clear the deck during the evacuation of Saigon", "U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.12 }, HIDE)]}
    >
    </PhotoSequence>
  ),
  5: <TwoTelegrams />,

  // ---------- Part 1 · The man at the table ----------
  6: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.85, y: 0.45, zoom: 1.15 }, { x: 0.65, y: 0.45, zoom: 1.05 })]}>
      <TextOverlay title="Lê Đức Thọ" sub="say “Lay Dook Taw”" size={120} />
    </PhotoSequence>
  ),
  7: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("p02_salles_namdinh_street_1897.jpg", "Shops in the town of Nam Định, 1897", BNF_SALLES, 0, { x: 0.3, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.1 }),
            shot("p04_namdinh_map_1924.jpg", "French plan of the town of Nam Định, 1924", "Service géographique de l'Indochine · public domain", at("Nam Ding", 150) - 6, { x: 0.45, y: 0.5, zoom: 1.3 }, { x: 0.5, y: 0.45, zoom: 1.6 }),
            shot("p03_salles_namdinh_village_1897.jpg", "A village near Nam Định, 1897", BNF_SALLES, at("French", 300) - 10, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.5, y: 0.6, zoom: 1.15 }, { invert: true }),
          ]}
        >
          <TextOverlay
            kicker="1911 · NAM ĐỊNH · FRENCH RULE"
            title="Born Phan Đình Khải"
            sub="say “Fan Ding Kai”"
            titleAt={at("born", 30)}
            size={92}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  8: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("p13_newspaper_tntt_24oct1930.jpg", "“Eradicating the Communist Party”: headline in the colonial-era paper Thanh Nghệ Tịnh Tân Văn, 24 October 1930 (translation: Wikimedia Commons description)", "Public domain", 0, { x: 0.5, y: 0.4, zoom: 1.15 }, { x: 0.9, y: 0.45, zoom: 1.7 }),
          ]}
        >
          <TextOverlay keyword title="1930" titleAt={at("1930", 200)} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  9: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("p05_salles_poulocondore_bagne_1895.jpg", "Côn Đảo (Poulo Condore): entrance to the French penal colony, 1895", BNF_SALLES, 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.35, y: 0.5, zoom: 1.15 }),
            shot("p06_maison_centrale_hanoi.jpg", "Hỏa Lò, the French central prison in Hanoi: memorial relief, photographed 2016", "Guerinf · Wikimedia Commons · CC BY-SA 4.0", at("Hanoi", 330) - 6),
          ]}
        >
          <TextOverlay lines={["Côn Đảo · 1930 – 1936", "Hanoi to Sơn La · 1939 – 1944"]} lineAt={[at("Kon Dow", 60), at("again", 280)]} size={96} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  10: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("b05_hoalo_cells_2012.jpg", "Cells at Hỏa Lò prison, Hanoi, photographed 2012", "Zack Knowles · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.4, zoom: 1.12 })]}>
        </PhotoSequence>
      )}
    </Spoken>
  ),
  11: (
    <PhotoSequence
      shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Communist Party regional committee in the South, 24 January 1949. Museum caption names, left to right, Lê Duẩn and Lê Đức Thọ (our translation)", "Vietnam National Museum of History (Bảo tàng Lịch sử Quốc gia) · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 }, { fit: "contain" })]}
    >
    </PhotoSequence>
  ),
  12: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("b04_drv_government_1946.jpg", "The government of the Democratic Republic of Vietnam elected by the first National Assembly, 1946", "National Archives Centre III, Vietnam (Trung tâm Lưu trữ Quốc gia III) · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.12 }, { x: 0.55, y: 0.3, zoom: 1.2 }),
            shot("b03_ba_dinh_2sep1945.jpg", "Ba Đình Square, Hanoi, 2 September 1945: the Democratic Republic of Vietnam is proclaimed", "Unknown photographer · Wikimedia Commons · public domain", at("officially", 260) - 6, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.12 }),
          ]}
        >
          <TextOverlay
            kicker="1955"
            title="The Politburo"
            titleAt={at("Politburo", 20)}
            size={104}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  13: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Communist Party regional committee in the South, 24 January 1949. Museum caption names, left to right, Lê Duẩn and Lê Đức Thọ (our translation)", "Vietnam National Museum of History · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 }, { fit: "contain" })]}
        >
        </PhotoSequence>
      )}
    </Spoken>
  ),
  14: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("p15_peninsula_ex_majestic_2014.jpg", "The former Hotel Majestic, Avenue Kléber, Paris, where the official talks were held (photographed 2014)", "PPR 19 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.6, zoom: 1.0 }, { x: 0.5, y: 0.55, zoom: 1.1 }),
            shot("p12_nara_views_paris_talks_1968_p1.jpg", "U.S. Information Agency memo, “Preliminary Views on US-NVN Paris Talks”, 28 May 1968", "National Archives (NARA 304291) · public domain", at("talks", 100) - 10, { x: 0.5, y: 0.22, zoom: 1.0 }, { x: 0.45, y: 0.3, zoom: 1.2 }),
          ]}
        >
          <TextOverlay kicker="JUNE 1968" title="Paris" size={130} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  15: (
    <PhotoSequence shots={[shot("p15_peninsula_ex_majestic_2014.jpg", "The former Hotel Majestic, Paris", "PPR 19 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.55, zoom: 1.15 }, { x: 0.5, y: 0.5, zoom: 1.25 }, HIDE)]}>
      <TextOverlay kicker="OFFICIALLY IN CHARGE · NOT PICTURED" title="Xuân Thủy" sub="say “Swun Twee”" size={110} />
    </PhotoSequence>
  ),
  16: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.3, y: 0.45, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.0 }, HIDE)]}>
    </PhotoSequence>
  ),
  17: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.5, y: 0.5, zoom: 1.15 }, HIDE)]}
        >
          <TextOverlay
            position="center"
            kicker="IN THE AMERICAN RECORD"
            lines={["“Special Advisor to and", "de facto Head of the DRV Delegation", "to the negotiations with Kissinger”"]}
            lineAt={[10, at("de facto", 120), at("negotiations", 200)]}
            redLine={1}
            source="FRUS 1969–1976, vol. XLII, List of Persons (U.S. Department of State)"
            size={92}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  18: (
    <PhotoSequence
      shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Gia Lâm airport, Hanoi, 14 March 1973: a released American prisoner and his escort pass a North Vietnamese representative", "TSgt James L. Baker, U.S. Air Force · NARA · public domain", 0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.6, y: 0.45, zoom: 1.12 })]}
    >
    </PhotoSequence>
  ),
  19: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("o04_harriman_1952.jpg", "W. Averell Harriman (photo: 1952)", "Public domain · Wikimedia Commons", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.08 }),
            shot("o05_state_dept_vance_portrait.jpg", "Cyrus Vance, official portrait as Secretary of State (photo: 1977)", "U.S. Department of State · public domain", at("Vance", 80) - 8, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.08 }),
          ]}
        >
          <TextOverlay title="Averell Harriman" lines={["& Cyrus Vance"]} lineAt={[at("Vance", 80)]} size={100} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  20: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("b02_199th_lib_stream_jan1969.jpg", "U.S. soldiers of the 199th Light Infantry Brigade on operation southwest of Saigon, January 1969", "PFC Dwight Carter, U.S. Army · NARA · public domain", 0, { x: 0.5, y: 0.02, zoom: 1.0 }, { x: 0.5, y: 0.12, zoom: 1.08 }),
            shot("p08_nixon_kissinger_15mar1969.jpg", "President Nixon meets Henry Kissinger, William Rogers and Gerard Smith, White House, 15 March 1969", NARA_NIXON, at("Henry", 300) - 8, { x: 0.3, y: 0.6, zoom: 1.0 }, { x: 0.35, y: 0.6, zoom: 1.12 }),
          ]}
        >
          <TextOverlay kicker="AUGUST 1969" title="A secret channel" titleAt={at("Secret", 120)} size={100} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  21: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.75, y: 0.5, zoom: 1.2 }, { x: 0.55, y: 0.5, zoom: 1.05 }, HIDE)]}>
      <TextOverlay keyword title="February 1970" size={150} />
    </PhotoSequence>
  ),
  22: (
    <PhotoSequence
      shots={[shot("p10_nixon_kissinger_window_1971.jpg", "Nixon and Kissinger in the Oval Office, 10 February 1971", NARA_NIXON, 0, { x: 0.5, y: 0.55, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.12 }, HIDE)]}
    >
    </PhotoSequence>
  ),

  // ---------- Part 2 · The houses outside Paris ----------
  23: (
    <PhotoSequence
      shots={[shot("c01_rue_darthe_choisy_2022.jpg", "Rue Darthé, Choisy-le-Roi, photographed 2022", "Chabe01 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.55, zoom: 1.08 })]}
    >
      <TextOverlay kicker="PART 2" title="The houses outside Paris" size={96} />
    </PhotoSequence>
  ),
  24: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("c01_rue_darthe_choisy_2022.jpg", "Rue Darthé, Choisy-le-Roi, photographed 2022", "Chabe01 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.45, y: 0.6, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.2 }, HIDE),
            shot("c02_plaque_rue_darthe_2022.jpg", "Street sign, rue Darthé, Choisy-le-Roi, photographed 2022", "Chabe01 · Wikimedia Commons · CC BY-SA 4.0", at("11 rue", 120) - 8, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.12 }),
          ]}
        />
      )}
    </Spoken>
  ),
  25: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("c08_nixon_kissinger_lawn_aug1971.jpg", "Nixon and Kissinger, White House South Lawn, 10 August 1971", "Oliver F. Atkins · " + NARA_NIXON, 0, { x: 0.5, y: 0.6, zoom: 1.0 }, { x: 0.45, y: 0.65, zoom: 1.12 }, HIDE),
            shot("c03_avord_e3f_2004.jpg", "Avord air base, central France, photographed 2004", "U.S. Air Force · public domain", at("French air force", 220) - 8, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.12 }),
            shot("c04_pompidou_arrival_24feb1970.jpg", "President Pompidou of France arrives at the White House, 24 February 1970", "Robert L. Knudsen · " + NARA_NIXON, at("Pompidou", 560) - 8, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.55, y: 0.3, zoom: 1.12 }),
          ]}
        >
          <TextOverlay
            kicker="KISSINGER, WHITE HOUSE YEARS (1979)"
            title="The secret route"
            lines={["Washington → French air base", "Gen. Vernon Walters, U.S. attaché", "President Pompidou's own jet"]}
            lineAt={[at("Washington", 150), at("Vernon", 330), at("Pompidou", 560)]}
            size={92}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  26: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.1 }, HIDE),
            shot("c05_nixon_thieu_midway_8jun1969.jpg", "South Vietnam's President Nguyễn Văn Thiệu with President Nixon, Midway Island, 8 June 1969", NARA_NIXON, at("Saigon", 200) - 8, { x: 0.4, y: 0.4, zoom: 1.0 }, { x: 0.35, y: 0.35, zoom: 1.1 }),
          ]}
        >
          <TextOverlay kicker="NOT IN THE ROOM" title="Saigon · the PRG" titleAt={at("Saigon", 200)} size={100} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  27: (
    <PhotoSequence
      shots={[shot("c06_gif_place_eglise_2005.jpg", "Gif-sur-Yvette, southwest of Paris, photographed 2005", "Thierry · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.4, zoom: 1.12 })]}
    >
      <TextOverlay kicker="AUTUMN 1972" title="Gif-sur-Yvette" size={120} />
    </PhotoSequence>
  ),
  28: (
    <PhotoSequence
      shots={[shot("c07_leger_les_maisons_1922.jpg", "Fernand Léger, Les Maisons (1922)", "Fernand Léger · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.6, zoom: 1.1 }, { color: true })]}
    >
      <TextOverlay kicker="ONCE THE HOUSE OF" title="Fernand Léger" sub="then owned by the French Communist Party, per U.S. records" size={110} />
    </PhotoSequence>
  ),
  29: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("p10_nixon_kissinger_window_1971.jpg", "Nixon and Kissinger in the Oval Office, 10 February 1971", NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.05 }, { x: 0.5, y: 0.4, zoom: 1.15 }, HIDE)]}>
          <TextOverlay
            keyword
            kicker="AUGUST 1969 – DECEMBER 1973"
            title="68 meetings"
            titleAt={at("sixty-eight", 250)}
            lines={["in 27 rounds"]}
            lineAt={[at("twenty-seven", 320)]}
            source="U.S. Department of State, Office of the Historian"
            size={180}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),

  // ---------- Part 3 · October to December 1972 ----------
  30: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("d01a_anloc_rvn_mfa_1972_02.jpg", "Publicity booklet issued by the Republic of Vietnam's Ministry of Foreign Affairs on the 1972 North Vietnamese offensive; title as published", "Ministry of Foreign Affairs, Republic of Vietnam, 1972 · public domain", 0, { x: 0.3, y: 0.4, zoom: 1.1 }, { x: 0.2, y: 0.5, zoom: 1.3 }),
            shot("d01b_anloc_rvn_mfa_1972_05.jpg", "Captured weapons, as presented in the same booklet, 1972", "Ministry of Foreign Affairs, Republic of Vietnam, 1972 · public domain", at("did not", 180) - 8, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.4, y: 0.5, zoom: 1.35 }),
            shot("d02_nixon_zhou_toast_25feb1972.jpg", "Nixon and Premier Zhou Enlai, Beijing, 25 February 1972", "White House Photo · " + NARA_NIXON, at("Beijing", 300) - 8, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.55, y: 0.35, zoom: 1.1 }),
            shot("d03_nixon_brezhnev_abm_26may1972.jpg", "Nixon and Leonid Brezhnev sign the ABM Treaty, Moscow, 26 May 1972", NARA_NIXON, at("Moscow", 380) - 8, { x: 0.5, y: 0.55, zoom: 1.0 }, { x: 0.6, y: 0.6, zoom: 1.12 }),
          ]}
        >
          <Sequence durationInFrames={100}>
            <TextOverlay keyword title="1972" titleAt={4} size={200} />
          </Sequence>
        </PhotoSequence>
      )}
    </Spoken>
  ),
  31: (
    <PhotoSequence shots={[shot("c06_gif_place_eglise_2005.jpg", "Gif-sur-Yvette, photographed 2005", "Thierry · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.45, zoom: 1.1 }, { x: 0.5, y: 0.4, zoom: 1.2 }, HIDE)]}>
      <TextOverlay kicker="GIF-SUR-YVETTE" title="8 October 1972" size={130} />
    </PhotoSequence>
  ),
  32: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[TABLE_1973(0, { x: 0.6, y: 0.5, zoom: 1.1 }, { x: 0.4, y: 0.5, zoom: 1.2 }, HIDE)]}>
          <TextOverlay
            kicker="8 OCTOBER 1972"
            title="Thọ's new draft"
            lines={["Ceasefire on signing", "U.S. troops out in 60 days", "Prisoners released in step", "A three-part council in the South"]}
            lineAt={[at("ceasefire", 60), at("American troops", 150), at("Prisoners", 240), at("three-part", 330)]}
            size={110}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  33: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu with Nixon, Midway Island, 8 June 1969", NARA_NIXON, 0, { x: 0.3, y: 0.35, zoom: 1.15 }, { x: 0.25, y: 0.3, zoom: 1.3 })]}>
          <AbsoluteFill>
            <Sequence durationInFrames={Math.max(30, at("This draft", 360))}>
              <TextOverlay title="Nguyễn Văn Thiệu" sub="say “Nwen Van Tyew” · President of South Vietnam" titleAt={at("Nwen", 200)} size={100} />
            </Sequence>
            <Sequence from={Math.max(30, at("This draft", 360))}>
              <TextOverlay
                position="center"
                kicker="LÊ ĐỨC THỌ, IN THE U.S. RECORD OF 8 OCTOBER 1972"
                lines={["“we do not demand the formation of a Government of National Concord before the ceasefire”"]}
                lineAt={[4]}
                source="FRUS 1969–1976, vol. XLII, document 21 (U.S. memorandum of conversation)"
                size={100}
              />
            </Sequence>
          </AbsoluteFill>
        </PhotoSequence>
      )}
    </Spoken>
  ),
  34: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Hanoi, March 1973", "U.S. Air Force · NARA · public domain", 0, { x: 0.3, y: 0.5, zoom: 1.15 }, { x: 0.25, y: 0.45, zoom: 1.25 })]}>
          <TextOverlay kicker="4 OCTOBER 1972 · THE POLITBURO TO THỌ" title="“end the war before the US election”" titleAt={at("Four days", 120)} source="Lưu Văn Lợi & Nguyễn Anh Vũ, Le Duc Tho–Kissinger Negotiations in Paris (Hanoi, 1996), as cited in FRUS vol. XLII" size={84} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  35: (
    <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.1 }, { x: 0.5, y: 0.25, zoom: 1.2 }, HIDE)]}>
      <TextOverlay kicker="19 OCTOBER 1972" title="Kissinger to Saigon" size={110} />
    </PhotoSequence>
  ),
  36: (
    <PhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu, 1969", NARA_NIXON, 0, { x: 0.28, y: 0.3, zoom: 1.4 }, { x: 0.28, y: 0.28, zoom: 1.55 }, HIDE)]} />
  ),
  37: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu, 1969", NARA_NIXON, 0, { x: 0.3, y: 0.4, zoom: 1.2 }, { x: 0.35, y: 0.4, zoom: 1.1 }, HIDE)]}>
          <TextOverlay
            kicker="THIỆU'S OBJECTIONS · U.S. CABLES"
            title="“Trojan Horse”"
            titleAt={at("Trojan", 300)}
            lines={["North Vietnamese troops stay in the South", "A council of three equal segments"]}
            lineAt={[at("North Vietnamese", 150), at("council", 400)]}
            source="FRUS 1969–1976, vol. IX, document 42"
            size={110}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  38: (
    <PhotoSequence shots={[shot("d10_hanoi_radio_tower_2015.jpg", "Radio tower, Hanoi, photographed 2015", "Vuong Tri Binh · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.2, zoom: 1.12 })]}>
      <TextOverlay kicker="RADIO HANOI" title="26 October 1972" sub="Hanoi makes the deal public" size={120} />
    </PhotoSequence>
  ),
  39: (
    <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.35, zoom: 1.25 }, { x: 0.5, y: 0.3, zoom: 1.4 }, HIDE)]}>
      <TextOverlay position="center" kicker="KISSINGER · WHITE HOUSE · 26 OCTOBER 1972" lines={["“We believe that peace is at hand.”"]} lineAt={[6]} source="Department of State Bulletin, 13 November 1972" size={120} />
    </PhotoSequence>
  ),
  40: (
    <PhotoSequence shots={[shot("c08_nixon_kissinger_lawn_aug1971.jpg", "Nixon and Kissinger, 1971", NARA_NIXON, 0, { x: 0.5, y: 0.6, zoom: 1.1 }, { x: 0.5, y: 0.6, zoom: 1.2 }, HIDE)]}>
      <TextOverlay keyword title="Almost three more months" size={110} />
    </PhotoSequence>
  ),
  41: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("d08_nixon_desk_23jun1972.jpg", "Nixon in the Oval Office, 23 June 1972", "Oliver F. Atkins · " + NARA_NIXON, 0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.12 })]}>
          <TextOverlay
            position="center"
            kicker="NIXON TO THIỆU · PRIVATE LETTER"
            lines={["“You have my absolute assurance that if Hanoi fails to abide by the terms of this agreement it is my intention to take swift and severe retaliatory action.”"]}
            lineAt={[at("You have", 120)]}
            source="FRUS 1969–1976, vol. IX, document 107"
            size={100}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  42: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("c06_gif_place_eglise_2005.jpg", "Gif-sur-Yvette, photographed 2005", "Thierry · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.4, y: 0.5, zoom: 1.15 }, { x: 0.6, y: 0.45, zoom: 1.25 }, HIDE)]}>
          <TextOverlay kicker="20 NOVEMBER 1972 · GIF-SUR-YVETTE" title="69 changes" titleAt={at("sixty-nine", 100)} lines={["Saigon's demands, in the U.S. record", "American demands, in Hanoi's accounts"]} lineAt={[at("In the American", 220), at("Hanoi's accounts", 400)]} size={130} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  43: (
    <PhotoSequence shots={[shot("d04_b52d_utapao_30oct1972.jpg", "A B-52D lands at U-Tapao, Thailand, after a mission over Vietnam, 30 October 1972", "U.S. Air Force · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.45, y: 0.5, zoom: 1.1 })]}>
      <TextOverlay kicker="13 DECEMBER 1972" title="The talks break down" size={100} />
    </PhotoSequence>
  ),
  44: (
    <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.3 }, { x: 0.5, y: 0.3, zoom: 1.45 }, HIDE)]}>
      <TextOverlay position="center" kicker="KISSINGER · 16 DECEMBER 1972" lines={["“The only thing that is lacking is one decision in Hanoi.”"]} lineAt={[6]} source="Department of State Bulletin, 8 January 1973" size={110} />
    </PhotoSequence>
  ),
  45: (
    <PhotoSequence shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Hanoi, March 1973", "U.S. Air Force · NARA · public domain", 0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.75, y: 0.45, zoom: 1.3 }, HIDE)]}>
      <TextOverlay kicker="THE POLITBURO TO THỌ · 22 NOVEMBER 1972" title="“the U.S has changed the content of the Agreement”" source="Vietnamese record (Major Events, vol. 4), as cited in FRUS vol. XLII" size={84} />
    </PhotoSequence>
  ),
  46: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("d05_b52d_andersen_15dec1972.jpg", "B-52Ds await take-off at Andersen Air Force Base, Guam, before a mission over North Vietnam, 15 December 1972", "U.S. Air Force · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.12 })]}>
          <TextOverlay kicker="18 – 29 DECEMBER 1972" title="Linebacker II" titleAt={at("Linebacker", 200)} size={130} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  47: (
    <Spoken>
      {(at) => (
        <TwoAccounts
          left={{ label: "WASHINGTON'S AIM · STATE DEPT. HISTORIANS", quote: "“to shock the North Vietnamese back to the negotiations”", source: "U.S. Department of State, Office of the Historian", src: IMG + "d05_b52d_andersen_15dec1972.jpg", credit: "B-52Ds, Guam, 15 December 1972 · U.S. Air Force · public domain", at: 6 }}
          right={{ label: "HANOI", quote: "“Điện Biên Phủ in the air”", source: "How Hanoi remembers the 12-day campaign", src: IMG + "d06_b52_wreck_huutiep_2012.jpg", credit: "B-52 wreckage, Hữu Tiệp lake, Hanoi, photographed 2012 · calflier001 · CC BY-SA 2.0", at: at("In Hanoi", 260) }}
        />
      )}
    </Spoken>
  ),
  48: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.5, zoom: 1.1 }, HIDE)]}>
      <TextOverlay kicker="8 – 13 JANUARY 1973" title="The text is finished" size={100} />
    </PhotoSequence>
  ),
  49: (
    <Spoken>
      {(at) => (
        <TwoAccounts
          left={{ label: "STATE DEPT. HISTORIAN", quote: "“remained remarkably similar” to the October draft", src: IMG + "p01_knudsen_signing_27jan1973.jpg", credit: "Paris, 27 January 1973 · Robert L. Knudsen · NARA · public domain", at: at("State Department", 60) }}
          right={{ label: "HANOI'S ACCOUNTS", quote: "“did not differ much”", source: "Thời Đại (VUFO), 2023 · our translation", src: IMG + "c06_gif_place_eglise_2005.jpg", credit: "Gif-sur-Yvette, photographed 2005 · Thierry · CC BY-SA 3.0", at: at("Hanoi's accounts", 500) }}
        />
      )}
    </Spoken>
  ),

  // ---------- Part 4 · The ceasefire ----------
  50: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.1 }, HIDE)]}>
      <TextOverlay kicker="PARIS · 23 JANUARY 1973" title="Initialled" size={120} />
    </PhotoSequence>
  ),
  51: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.75, y: 0.45, zoom: 1.25 }, { x: 0.8, y: 0.45, zoom: 1.35 }, HIDE)]}>
      <TextOverlay position="center" kicker="LÊ ĐỨC THỌ · 23 JANUARY 1973" lines={["“we have been negotiating for almost five years now”"]} lineAt={[8]} source="FRUS 1969–1976, vol. XLII, document 48 (U.S. transcript)" size={110} />
    </PhotoSequence>
  ),
  52: (
    <PhotoSequence shots={[SIGNING_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.45, y: 0.45, zoom: 1.12 }, HIDE)]}>
      <TextOverlay keyword kicker="THE PARIS PEACE ACCORDS" title="27 January 1973" size={150} />
    </PhotoSequence>
  ),
  53: (
    <PhotoSequence shots={[shot("e01_rogers_reading_signatures_27jan1973.jpg", "Secretary of State Rogers reads the signature pages, Paris, 27 January 1973", NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 })]}>
      <TextOverlay keyword title="Four parties" size={150} />
    </PhotoSequence>
  ),
  54: (
    <PhotoSequence shots={[shot("p11_rogers_signing_27jan1973.jpg", "William Rogers signs, Paris, 27 January 1973", NARA_NIXON, 0, { x: 0.45, y: 0.45, zoom: 1.1 }, { x: 0.45, y: 0.45, zoom: 1.2 }, HIDE)]}>
      <TextOverlay kicker="UNITED STATES" title="William Rogers" sub="Secretary of State" size={110} />
    </PhotoSequence>
  ),
  55: (
    <PhotoSequence shots={[shot("e02_signatures_rogers_trinh_1973.jpg", "Signatures of William Rogers and Nguyễn Duy Trinh on the agreement, 27 January 1973", "Wikimedia Commons · public domain", 0, { x: 0.1, y: 0.05, zoom: 1.8 }, { x: 0.15, y: 0.05, zoom: 1.95 }, { fit: "contain" })]}>
      <TextOverlay kicker="DEMOCRATIC REPUBLIC OF VIETNAM" title="Nguyễn Duy Trinh" sub="say “Nwen Zwee Trin” · Foreign Minister" size={100} position="bottom" />
    </PhotoSequence>
  ),
  56: (
    <PhotoSequence shots={[shot("e03_signatures_rogers_lam_1973.jpg", "Signatures of William Rogers and Trần Văn Lắm on the agreement, 27 January 1973", "Wikimedia Commons · public domain", 0, { x: 0.75, y: 0.5, zoom: 1.3 }, { x: 0.75, y: 0.5, zoom: 1.45 }, { fit: "contain" })]}>
      <TextOverlay kicker="REPUBLIC OF VIETNAM" title="Trần Văn Lắm" sub="say “Chun Van Lum” · Foreign Minister" size={100} position="bottom" />
    </PhotoSequence>
  ),
  57: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("e04_binh_ceausescu_1971.jpg", "Nguyễn Thị Bình received by Nicolae Ceaușescu, Bucharest, 1971", "Fototeca online a comunismului românesc · free use with attribution", 0, { x: 0.3, y: 0.4, zoom: 1.2 }, { x: 0.25, y: 0.35, zoom: 1.35 }),
            shot("e05_signature_binh_1973.jpg", "Signature of Nguyễn Thị Bình on the agreement, 27 January 1973", "Wikimedia Commons · public domain", at("signed by", 170) - 6, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.1 }, { fit: "contain" }),
          ]}
        >
          <TextOverlay kicker="PROVISIONAL REVOLUTIONARY GOVERNMENT" title="Nguyễn Thị Bình" sub="say “Nwen Tee Bing” · Foreign Minister" titleAt={at("signed by", 170)} size={100} position="bottom" />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  58: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("e04_binh_ceausescu_1971.jpg", "Nguyễn Thị Bình, Bucharest, 1971", "Fototeca online a comunismului românesc", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.4, y: 0.45, zoom: 1.1 }, HIDE)]}>
          <TextOverlay
            kicker="FORMED IN 1969 · BY THE NLF AND ALLIED GROUPS"
            title="The PRG"
            lines={["Recognised as a government by Hanoi", "Not by Washington or Saigon"]}
            lineAt={[at("Hanoi recognised", 330), at("Washington and Saigon", 420)]}
            size={110}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  59: (
    <PhotoSequence shots={[shot("e02_signatures_rogers_trinh_1973.jpg", "Signatures of Rogers and Nguyễn Duy Trinh, 27 January 1973", "Wikimedia Commons · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.1 }, { fit: "contain", onScreen: false })]}>
      <TextOverlay kicker="ONLY ROGERS AND NGUYỄN DUY TRINH" title="A second, two-party version" size={92} position="bottom" />
    </PhotoSequence>
  ),
  60: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("e04_binh_ceausescu_1971.jpg", "Nguyễn Thị Bình, 1971", "Fototeca online a comunismului românesc", 0, { x: 0.3, y: 0.4, zoom: 1.4 }, { x: 0.3, y: 0.38, zoom: 1.55 }, HIDE)]}>
          <TextOverlay
            position="center"
            kicker="MADAME BÌNH · 25 JANUARY 1973"
            lines={["“prepared to scrupulously respect” the agreement"]}
            lineAt={[at("prepared", 260)]}
            source="Bulletin d'information du GRP, no. 4–5 · our translation from the French"
            size={110}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  61: (
    <PhotoSequence shots={[SIGNING_1973(0, { x: 0.6, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.2 }, HIDE)]}>
      <TextOverlay
        position="center"
        kicker="“THE REALITY” IN SOUTH VIETNAM, ACCORDING TO THE PRG"
        lines={["“two administrations, two armies, two zones of control and three political forces”"]}
        lineAt={[40]}
        source="Bulletin d'information du GRP, no. 4–5 · our translation from the French"
        size={110}
      />
    </PhotoSequence>
  ),
  62: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("e06_pows_c141_to_clark_1973.jpg", "Released American prisoners aboard a C-141 bound for Clark Air Base, 1973", "U.S. Department of Defense · NARA · public domain", 0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.1 }),
            shot("e07_former_pows_hickam_1973.jpg", "Former prisoners of war at Hickam Air Force Base, Hawaii, March 1973", "U.S. Air Force · public domain", at("prisoners", 280) - 8, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.08 }),
          ]}
        >
          <TextOverlay kicker="FOR WASHINGTON" lines={["U.S. troops out within 60 days", "Prisoners of war home"]} lineAt={[at("last American", 150), at("prisoners", 280)]} size={110} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  63: (
    <PhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu, 1969", NARA_NIXON, 0, { x: 0.3, y: 0.4, zoom: 1.2 }, { x: 0.28, y: 0.35, zoom: 1.3 }, HIDE)]}>
      <TextOverlay kicker="FOR SAIGON" title="North Vietnamese troops still in the South" size={84} />
    </PhotoSequence>
  ),
  64: (
    <PhotoSequence shots={[SIGNING_1973(0, { x: 0.3, y: 0.55, zoom: 1.15 }, { x: 0.35, y: 0.55, zoom: 1.25 }, HIDE)]}>
      <TextOverlay keyword title="Ceasefire" size={180} />
    </PhotoSequence>
  ),
  65: (
    <PhotoSequence shots={[shot("p14_usmc_okinawa_helicopter_apr1975.jpg", "April 1975: a South Vietnamese helicopter is pushed off USS Okinawa during the evacuation of Saigon", "U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.15 }, { x: 0.5, y: 0.3, zoom: 1.25 })]} />
  ),
  66: (
    <PhotoSequence shots={[shot("p14_usmc_okinawa_helicopter_apr1975.jpg", "April 1975", "U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.4, zoom: 1.25 }, { x: 0.5, y: 0.45, zoom: 1.35 }, HIDE)]}>
      <TextOverlay position="center" kicker="U.S. STATE DEPARTMENT HISTORIANS" lines={["“fighting continued almost unabated”"]} lineAt={[30]} source="FRUS 1969–1976, vol. XLII, preface (U.S. Department of State)" size={120} />
    </PhotoSequence>
  ),
  67: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.0 }, HIDE)]}>
      <TextOverlay keyword title="Who broke it?" size={170} />
    </PhotoSequence>
  ),
  68: (
    <Spoken>
      {(at) => (
        <TwoAccounts
          left={{ label: "HANOI", quote: "The United States and Saigon are violating the agreement", src: IMG + "b01_gialam_hanoi_mar1973.jpg", credit: "Hanoi, March 1973 · TSgt James L. Baker, U.S. Air Force · NARA · public domain", at: 6 }}
          right={{ label: "WASHINGTON & SAIGON", quote: "North Vietnamese forces are violating it", src: IMG + "c05_nixon_thieu_midway_8jun1969.jpg", credit: "Thiệu and Nixon, Midway, 1969 · NARA · public domain", at: at("Washington and Saigon", 150) }}
        />
      )}
    </Spoken>
  ),
  69: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.5, y: 0.5, zoom: 1.1 }, HIDE)]}>
      <TextOverlay kicker="MAY – JUNE 1973" title="Kissinger and Thọ meet again" size={92} />
    </PhotoSequence>
  ),
  70: (
    <PhotoSequence shots={[shot("f01_frequent_wind_29apr1975.jpg", "A Marine stands guard during the evacuation of Saigon, 29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.1 })]} />
  ),

  // ---------- Part 5 · Oslo, October 1973 ----------
  71: (
    <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo, photographed 2012", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.1 })]}>
      <TextOverlay kicker="PART 5 · OSLO" title="16 October 1973" size={120} />
    </PhotoSequence>
  ),
  72: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }, HIDE)]}>
      <TextOverlay position="center" kicker="THE NOBEL PEACE PRIZE 1973 · HENRY KISSINGER AND LÊ ĐỨC THỌ" lines={["“for jointly having negotiated a cease fire in Vietnam in 1973”"]} lineAt={[60]} source="Prize citation · nobelprize.org" size={110} />
    </PhotoSequence>
  ),
  73: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo, photographed 2012", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.6, y: 0.4, zoom: 1.25 }, { x: 0.7, y: 0.4, zoom: 1.35 }, HIDE)]}>
          <TextOverlay
            position="center"
            kicker="AASE LIONÆS · COMMITTEE CHAIR · 10 DECEMBER 1973"
            lines={["“fully aware that a ceasefire and not a peace agreement was involved”", "“the first but a tremendously important step”"]}
            lineAt={[at("fully aware", 200), at("the first", 420)]}
            source="Award ceremony speech · nobelprize.org"
            size={100}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  74: (
    <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.3, y: 0.3, zoom: 1.4 }, { x: 0.35, y: 0.3, zoom: 1.5 }, HIDE)]} />
  ),
  75: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.15, zoom: 1.3 }, { x: 0.45, y: 0.15, zoom: 1.4 }, HIDE)]}>
          <TextOverlay
            kicker="TWO OF FIVE MEMBERS RESIGN"
            lines={["Helge Rognlien", "Einar Hovdhaugen"]}
            lineAt={[at("Helge", 100), at("Einar", 160)]}
            source="The Harvard Crimson, 20 October 1973"
            size={130}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  76: (
    <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.3, y: 0.5, zoom: 1.2 }, { x: 0.4, y: 0.5, zoom: 1.3 }, HIDE)]} />
  ),
  77: (
    <PhotoSequence shots={[shot("g03_nixon_press_conf_26oct1973.jpg", "President Nixon at a press conference, 26 October 1973", "Bob Moore · " + NARA_NIXON, 0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.4, zoom: 1.12 })]}>
      <TextOverlay position="center" kicker="PRESIDENT NIXON" lines={["“the art of negotiation itself in the process of ending a war and laying the groundwork for peace”"]} lineAt={[30]} source="Nixon, statement of 16 October 1973" size={100} />
    </PhotoSequence>
  ),
  78: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("p15_peninsula_ex_majestic_2014.jpg", "Paris, photographed 2014", "PPR 19 · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.4, y: 0.5, zoom: 1.2 }, { x: 0.6, y: 0.5, zoom: 1.3 }, HIDE)]}>
          <TextOverlay kicker="AS REPORTED BY TIME MAGAZINE" title="The press" lines={["The New York Times: an editorial against", "Le Monde: “masquerade”"]} lineAt={[10, at("Le Monde", 120)]} size={100} />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  79: (
    <PhotoSequence shots={[shot("c05_nixon_thieu_midway_8jun1969.jpg", "Nguyễn Văn Thiệu, 1969", NARA_NIXON, 0, { x: 0.3, y: 0.45, zoom: 1.1 }, { x: 0.3, y: 0.4, zoom: 1.2 }, HIDE)]}>
      <TextOverlay kicker="SAIGON" title="Yes to Kissinger. Not to Thọ." source="as reported by TIME magazine" size={92} />
    </PhotoSequence>
  ),
  80: (
    <PhotoSequence shots={[shot("b01_gialam_hanoi_mar1973.jpg", "Hanoi, March 1973", "U.S. Air Force · NARA · public domain", 0, { x: 0.25, y: 0.45, zoom: 1.3 }, { x: 0.22, y: 0.45, zoom: 1.4 }, HIDE)]}>
      <TextOverlay kicker="HANOI" title="At first, silence" source="as reported by TIME magazine" size={120} />
    </PhotoSequence>
  ),
  81: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.8, y: 0.45, zoom: 1.3 }, { x: 0.82, y: 0.45, zoom: 1.4 }, HIDE)]} />
  ),
  82: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.82, y: 0.45, zoom: 1.4 }, { x: 0.84, y: 0.45, zoom: 1.5 }, HIDE)]}>
      <TextOverlay keyword title="Declined" size={200} />
    </PhotoSequence>
  ),
  83: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.5, zoom: 1.15 }, HIDE)]}>
      <AbsoluteFill style={{ background: "rgba(14,12,10,0.55)" }} />
      <TelegramCard date="OCT 1973" from="HANOI" body="Declines the Nobel Peace Prize. The Paris agreement is not being respected. Peace has not been restored in South Vietnam." style={{ position: "absolute", left: 600, top: 260, transform: "rotate(-1.5deg)" }} />
    </PhotoSequence>
  ),
  84: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.15 }, { x: 0.5, y: 0.5, zoom: 1.25 }, HIDE)]}>
          <TextOverlay
            kicker="HIS REASONING, IN SUMMARY"
            lines={["The Paris agreement is being violated", "Peace has not been restored in the South", "He would consider the prize when it is"]}
            lineAt={[at("Paris agreement", 60), at("Peace", 240), at("He would", 380)]}
            size={88}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  85: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.25 }, { x: 0.5, y: 0.5, zoom: 1.3 }, HIDE)]}>
      <AbsoluteFill style={{ background: "rgba(14,12,10,0.55)" }} />
      <TelegramCard date="OCT 1973" from="HANOI" body="Declines the Nobel Peace Prize. The Paris agreement is not being respected. Peace has not been restored in South Vietnam." style={{ position: "absolute", left: 600, top: 260, transform: "rotate(-1.5deg)" }} />
    </PhotoSequence>
  ),
  86: (
    <PhotoSequence shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Communist Party regional committee in the South, 24 January 1949. Museum caption names, left to right, Lê Duẩn and Lê Đức Thọ (our translation)", "Vietnam National Museum of History · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 }, { fit: "contain" })]}>
      <TextOverlay kicker="LÊ ĐỨC THỌ" title="The only person to turn down the Nobel Peace Prize" size={84} />
    </PhotoSequence>
  ),

  // ---------- Part 6 · The other winner ----------
  87: (
    <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.0 }, { x: 0.5, y: 0.28, zoom: 1.08 }, HIDE)]}>
      <TextOverlay kicker="PART 6 · THE OTHER WINNER" title="Accepted" size={150} />
    </PhotoSequence>
  ),
  88: (
    <PhotoSequence shots={[shot("h03_kissinger_sworn_in_22sep1973.jpg", "Kissinger is sworn in as Secretary of State, with President Nixon, 22 September 1973", "Bob Moore · " + NARA_NIXON, 0, { x: 0.5, y: 0.4, zoom: 1.0 }, { x: 0.45, y: 0.35, zoom: 1.1 })]}>
      <TextOverlay kicker="22 SEPTEMBER 1973" title="Secretary of State" size={110} position="bottom" />
    </PhotoSequence>
  ),
  89: (
    <PhotoSequence shots={[shot("h02_nixon_kissinger_fahmy_31oct1973.jpg", "Nixon and Kissinger meet Egypt's Foreign Minister Ismail Fahmy, 31 October 1973", "Robert L. Knudsen · " + NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.6, y: 0.5, zoom: 1.1 })]}>
      <TextOverlay kicker="AUTUMN 1973" title="He did not go to Oslo" size={100} position="bottom" />
    </PhotoSequence>
  ),
  90: (
    <PhotoSequence shots={[shot("h01_oslo_university_aula_2016.jpg", "The Aula, University of Oslo, photographed 2016 (illustration; not a photo of the 1973 ceremony)", "Tore Sætre · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.12 })]}>
      <TextOverlay kicker="OSLO · 10 DECEMBER 1973" title="Read for him by the U.S. ambassador" size={88} />
    </PhotoSequence>
  ),
  91: (
    <PhotoSequence shots={[shot("h01_oslo_university_aula_2016.jpg", "The Aula, University of Oslo", "Tore Sætre · Wikimedia Commons · CC BY-SA 4.0", 0, { x: 0.5, y: 0.3, zoom: 1.2 }, { x: 0.5, y: 0.25, zoom: 1.3 }, HIDE)]}>
      <TextOverlay position="center" kicker="KISSINGER'S LETTER, QUOTED AT THE CEREMONY" lines={["“morally responsible for turning the ceasefire in Vietnam into a lasting peace”"]} lineAt={[200]} source="Award ceremony speech · nobelprize.org" size={110} />
    </PhotoSequence>
  ),
  92: (
    <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.35, zoom: 1.2 }, { x: 0.5, y: 0.3, zoom: 1.3 }, HIDE)]}>
      <TextOverlay keyword kicker="HIS SHARE OF THE PRIZE MONEY" title="≈ $65,000" lines={["to a scholarship fund for children of U.S. servicemen killed or missing in Indochina"]} lineAt={[90]} source="JTA Daily Bulletin, 3 December 1973" size={130} />
    </PhotoSequence>
  ),

  // ---------- Ending · The second telegram ----------
  93: (
    <Spoken>
      {(at) => (
        <PhotoSequence
          shots={[
            shot("d08_nixon_desk_23jun1972.jpg", "Nixon in the Oval Office, 1972", NARA_NIXON, 0, { x: 0.5, y: 0.45, zoom: 1.1 }, { x: 0.5, y: 0.45, zoom: 1.2 }, HIDE),
            shot("i01_nixon_boards_army_one_9aug1974.jpg", "Nixon leaves the White House after resigning, 9 August 1974", "Oliver F. Atkins · " + NARA_NIXON, at("August 1974", 360) - 8, { x: 0.4, y: 0.3, zoom: 1.0 }, { x: 0.4, y: 0.25, zoom: 1.1 }),
          ]}
        >
          <TextOverlay
            kicker="NIXON'S ASSURANCE TO THIỆU"
            lines={["Never acted on", "From 15 August 1973: no funds for U.S. combat in Indochina", "August 1974: Nixon resigns"]}
            lineAt={[30, at("Congress", 150), at("August 1974", 360)]}
            size={96}
          />
        </PhotoSequence>
      )}
    </Spoken>
  ),
  94: (
    <PhotoSequence shots={[shot("f01_frequent_wind_29apr1975.jpg", "U.S. Marine aboard USS Hancock during the evacuation of Saigon, 29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · public domain", 0, { x: 0.7, y: 0.5, zoom: 1.2 }, { x: 0.75, y: 0.5, zoom: 1.3 })]}>
      <TextOverlay keyword kicker="THE FINAL OFFENSIVE" title="March 1975" size={170} />
    </PhotoSequence>
  ),
  95: (
    <PhotoSequence shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Photo: 1949. Communist Party regional committee in the South (museum caption names Lê Duẩn and Lê Đức Thọ)", "Vietnam National Museum of History · public domain", 0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.05 }, { fit: "contain" })]}>
          </PhotoSequence>
  ),
  96: (
    <PhotoSequence shots={[shot("p14_usmc_okinawa_helicopter_apr1975.jpg", "The evacuation of Saigon, April 1975", "U.S. Marine Corps · public domain", 0, { x: 0.5, y: 0.35, zoom: 1.0 }, { x: 0.5, y: 0.3, zoom: 1.1 }, HIDE)]}>
      <TextOverlay keyword kicker="SAIGON" title="30 April 1975" size={170} />
    </PhotoSequence>
  ),
  97: (
    <Spoken>
      {(at) => (
        <TwoAccounts
          left={{ label: "OFFICIAL NAME IN VIETNAM", quote: "Liberation Day · Reunification Day", src: IMG + "i03_reunification_palace_2013.jpg", credit: "Reunification Palace, Ho Chi Minh City, photographed 2013 · Diego Delso · CC BY-SA 3.0", at: 6 }}
          right={{ label: "MANY WHO LEFT", quote: "Black April", src: IMG + "i02_uss_blue_ridge_refugees_1may1975.jpg", credit: "USS Blue Ridge lowers a boat to help evacuate refugees, 1 May 1975 · U.S. Navy · public domain", at: at("Many", 200) }}
        />
      )}
    </Spoken>
  ),
  98: (
    <Spoken>
      {(at) => (
        <PhotoSequence shots={[shot("a05_state_dept_kissinger_portrait.jpg", "Henry Kissinger", "U.S. Department of State · public domain", 0, { x: 0.5, y: 0.3, zoom: 1.1 }, { x: 0.5, y: 0.3, zoom: 1.2 }, HIDE)]}>
          <AbsoluteFill style={{ background: "rgba(14,12,10,0.55)" }} />
          <Sequence durationInFrames={Math.max(30, at("has been", 420))}>
            <TelegramCard date="1 MAY 1975" from="KISSINGER" body="Asks the Nobel Committee to take back the Peace Prize." style={{ position: "absolute", left: 600, top: 280, transform: "rotate(1.5deg)" }} />
          </Sequence>
          <Sequence from={Math.max(30, at("has been", 420))}>
            <TextOverlay position="center" kicker="KISSINGER TO THE NOBEL COMMITTEE · 1 MAY 1975" lines={["the peace sought through negotiation", "“has been overturned by force”"]} lineAt={[4, 10]} redLine={1} source="Quoted by Reuters from the cable in the committee's archive" size={110} />
          </Sequence>
        </PhotoSequence>
      )}
    </Spoken>
  ),
  99: (
    <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.35, zoom: 1.15 }, { x: 0.5, y: 0.3, zoom: 1.25 }, HIDE)]}>
      <TextOverlay keyword kicker="THE COMMITTEE" title="Refused" size={180} />
    </PhotoSequence>
  ),
  100: (
    <PhotoSequence shots={[shot("p11_rogers_signing_27jan1973.jpg", "Paris, 27 January 1973", NARA_NIXON, 0, { x: 0.5, y: 0.5, zoom: 1.1 }, { x: 0.5, y: 0.45, zoom: 1.18 }, HIDE)]}>
      <AbsoluteFill style={{ background: "rgba(14,12,10,0.5)" }} />
      <TelegramCard date="OCT 1973" from="HANOI" body="Declines the Nobel Peace Prize. Peace not yet restored." style={{ position: "absolute", left: 140, top: 240, transform: "rotate(-2deg)" }} />
      <TelegramCard date="MAY 1975" from="KISSINGER" body="Asks to return the Nobel Peace Prize." startFrame={14} style={{ position: "absolute", right: 140, top: 400, transform: "rotate(1.5deg)" }} />
    </PhotoSequence>
  ),
  101: (
    <TwoAccounts
      left={{ label: "1973 · HANOI", quote: "Peace has not been restored", source: "Thọ's cable, October 1973 (summary)", src: IMG + "b01_gialam_hanoi_mar1973.jpg", credit: "Hanoi, March 1973 · U.S. Air Force · NARA · public domain", at: 6 }}
      right={{ label: "1975 · KISSINGER", quote: "“has been overturned by force”", source: "Kissinger's cable, 1 May 1975, via Reuters", src: IMG + "a05_state_dept_kissinger_portrait.jpg", credit: "Henry Kissinger · U.S. Department of State · public domain", at: 99999 }}
    />
  ),
  102: (
    <TwoAccounts
      left={{ label: "1973 · HANOI", quote: "Peace has not been restored", source: "Thọ's cable, October 1973 (summary)", src: IMG + "b01_gialam_hanoi_mar1973.jpg", credit: "Hanoi, March 1973 · U.S. Air Force · NARA · public domain", at: -60 }}
      right={{ label: "1975 · KISSINGER", quote: "“has been overturned by force”", source: "Kissinger's cable, 1 May 1975, via Reuters", src: IMG + "a05_state_dept_kissinger_portrait.jpg", credit: "Henry Kissinger · U.S. Department of State · public domain", at: 6 }}
    />
  ),
  103: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.5, y: 0.5, zoom: 1.08 }, HIDE)]}>
      <TextOverlay keyword kicker="THE NOBEL PEACE PRIZE 1973" title="For a ceasefire" size={160} />
    </PhotoSequence>
  ),
  104: (
    <PhotoSequence shots={[shot("f01_frequent_wind_29apr1975.jpg", "U.S. Marine aboard USS Hancock during the evacuation of Saigon, 29 April 1975", "Cpl M.A. Abrham, U.S. Marine Corps · public domain", 0, { x: 0.7, y: 0.5, zoom: 1.3 }, { x: 0.7, y: 0.5, zoom: 1.4 }, HIDE)]}>
      <TextOverlay keyword title="27 months" lines={["after the signing. Not at a negotiating table."]} lineAt={[60]} size={140} />
    </PhotoSequence>
  ),
  105: (
    <PhotoSequence shots={[TABLE_1973(0, { x: 0.8, y: 0.45, zoom: 1.2 }, { x: 0.75, y: 0.45, zoom: 1.1 }, HIDE)]}>
      <TextOverlay kicker="1911 – 1990" title="Lê Đức Thọ" sub="Never accepted the prize. Died in Hanoi, 1990." size={120} />
    </PhotoSequence>
  ),
  106: (
    <PhotoSequence shots={[shot("g01_nobel_institute_oslo_2012.jpg", "The Norwegian Nobel Institute, Oslo", "Vidariv · Wikimedia Commons · CC BY-SA 3.0", 0, { x: 0.5, y: 0.2, zoom: 1.3 }, { x: 0.5, y: 0.2, zoom: 1.4 }, HIDE)]}>
      <TextOverlay position="center" kicker="YOUR TURN" lines={["Would you have given the prize at all?"]} lineAt={[90]} size={120} />
    </PhotoSequence>
  ),
  107: <ChapterCard kicker="NEXT TIME" title="Nguyễn Thị Bình" />,
};
