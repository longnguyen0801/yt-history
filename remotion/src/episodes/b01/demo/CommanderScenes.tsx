// Điện Biên Phủ demo: three commander cards in sequence (~3.5 s each).
// Facts, photo licences and the quote are logged in episodes/b01-dien-bien-phu/commanders-notes.md
// (proposed rows for assets.csv and sources.md). Only Giáp has a photo with a verified open licence so far;
// Navarre and de Castries use the neutral "photo not yet licensed" slot until a clean photo is found.
import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { CommanderCard, CommanderCardProps } from "../../../components/battle3d/cards/CommanderCard";

export const COMMANDER_CARD_FRAMES = 105; // 3.5 s at 30 fps
const OVERLAP = 8; // cross-fade between cards

export const COMMANDERS: CommanderCardProps[] = [
  {
    side: "Việt Minh · Democratic Republic of Vietnam",
    name: "Võ Nguyên Giáp",
    say: "“Vaw Nwen Zahp”",
    rank: "General",
    role: "Commander-in-chief, Vietnam People's Army",
    photo: {
      // Ricardo Stuckert, PR/Agência Brasil, 10 July 2008, CC BY (Agência Brasil site licence); see notes
      src: "battle3d/photos/giap_2008_agenciabrasil_stuckert.jpg",
      focus: { x: 0.6, y: 0.22 },
      zoom: [1.35, 1.42],
      caption: "Photographed in 2008",
      credit: "Ricardo Stuckert / PR / Agência Brasil, CC BY 2.5 BR",
    },
    // quote held back until the French commanders' cards also have one (balance); see commanders-notes.md
    fileNo: "01 / 03",
  },
  {
    side: "French Union forces · France",
    name: "Henri Navarre",
    rank: "General",
    role: "Commander-in-chief, French Union forces in Indochina",
    fileNo: "02 / 03",
  },
  {
    side: "French Union forces · France",
    name: "Christian de Castries",
    rank: "Colonel (later general)",
    role: "Commander, Điện Biên Phủ garrison",
    fileNo: "03 / 03",
  },
];

export const COMMANDER_FRAMES = COMMANDERS.length * COMMANDER_CARD_FRAMES - (COMMANDERS.length - 1) * OVERLAP;

export const CommanderScenes: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: "#F2E8D5" }}>
      {COMMANDERS.map((c, i) => (
        <Sequence
          key={c.name}
          from={i * (COMMANDER_CARD_FRAMES - OVERLAP)}
          durationInFrames={COMMANDER_CARD_FRAMES}
          name={c.name}
        >
          <CommanderCard {...c} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};
