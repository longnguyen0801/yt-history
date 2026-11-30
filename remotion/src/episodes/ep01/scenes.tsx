import React from "react";
import { AbsoluteFill, Sequence, useVideoConfig } from "remotion";
import { PhotoSequence, Shot } from "../../components/brand/PhotoSequence";
import { TextOverlay } from "../../components/text/TextOverlay";
import { TelegramCard } from "../../components/documents/TelegramCard";
import { ChapterCard } from "../../components/cards/ChapterCard";
import { Spoken } from "../../components/scene/SpokenTiming";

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

const TABLE_1973 = (at = 0, from?: V, to?: V, extra: Partial<Shot> = {}) =>
  shot("a01_wh_kissinger_tho_23jan1973.jpg", "Kissinger and Lê Đức Thọ initial the agreement, Paris, 23 January 1973", WH_1973, at, from, to, extra);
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
            shot("p07_sonla_prison.jpg", "Ruins of the French prison at Sơn La, photographed 2009", "Thái Nhi · Wikimedia Commons · public domain", at("Sun La", 420) - 6, { x: 0.5, y: 0.5, zoom: 1.0 }, { x: 0.55, y: 0.45, zoom: 1.12 }),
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
      shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Party conference in the South, 24 January 1949. Museum caption names, left to right, Lê Duẩn and Lê Đức Thọ", "Vietnam National Museum of History (Bảo tàng Lịch sử Quốc gia) · public domain", 0, { x: 0.5, y: 0.45, zoom: 1.0 }, { x: 0.5, y: 0.45, zoom: 1.06 })]}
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
          shots={[shot("v01_mnhv_le_duan_le_duc_tho_1949.jpg", "Lê Duẩn and Lê Đức Thọ (museum caption), 24 January 1949", "Vietnam National Museum of History · public domain", 0, { x: 0.6, y: 0.5, zoom: 1.1 }, { x: 0.75, y: 0.45, zoom: 1.2 })]}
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
    <PhotoSequence shots={[SIGNING_1973(0, { x: 0.7, y: 0.4, zoom: 1.2 }, { x: 0.55, y: 0.45, zoom: 1.1 })]}>
      <TextOverlay title="Xuân Thủy" sub="say “Swun Twee”" size={110} />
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
};
