import { Composition, Folder, Still } from "remotion";
import { Ep01, calculateEp01Metadata } from "./episodes/ep01/Ep01";
import { Ep01Thumbnail } from "./episodes/ep01/Thumbnail";
import { Ep02, calculateEp02Metadata } from "./episodes/ep02/Ep02";
import { Ep02ThumbA, Ep02ThumbB, Ep02ThumbC } from "./episodes/ep02/Thumbnail";
import { Ep01Short, calculateEp01ShortMetadata } from "./episodes/ep01/Shorts";
import { Ep02Short, calculateEp02ShortMetadata } from "./episodes/ep02/Shorts";
import { ChannelAvatar, ChannelBanner } from "./channel/ChannelArt";
import { StyleA } from "./style-tests/StyleA";
import { StyleADF } from "./style-tests/StyleADF";
import { StyleB } from "./style-tests/StyleB";
import { BachDang938 } from "./style-tests/BachDang938";
import { DbpProto, DBP_PROTO_FRAMES } from "./episodes/b01/DbpProto";
import { DbpDemo, demoFrames } from "./episodes/b01/demo/DbpDemo";
import { TroopLineup } from "./episodes/b01/demo/TroopLineup";
import { DevShots } from "./episodes/b01/demo/DevShots";
import { WeaponsLineup } from "./episodes/b01/demo/WeaponsLineup";
import { FaceLab } from "./episodes/b01/demo/FaceLab";
import { AirLab } from "./episodes/b02/lab/AirLab";
import { MapLab } from "./episodes/b02/lab/MapLab";
import { B03P1Lab } from "./episodes/b03/part1/Lab";
import { B03P1Shot } from "./episodes/b03/part1/ShotLab";
import { B03Part1, part1Frames } from "./episodes/b03/part1/Part1";
import { CivLab } from "./episodes/b02/lab/CivLab";
import { AirDemo, airFrames } from "./episodes/b02/demo/AirDemo";
import { B02Part2 } from "./episodes/b02/part2/Part2";
import { P2Lab as B03P2Lab } from "./episodes/b03/part2/P2Lab";
import { B03Part2, P2_FRAMES } from "./episodes/b03/part2/Part2";
import { B02Short1, b02Short1Frames } from "./episodes/b02/shorts/B02Short1";
import { part2Frames } from "./episodes/b02/part2/script";
import { B02ThumbA, B02ThumbB, B02ThumbC } from "./episodes/b02/Thumbnail";
import { B03ThumbA, B03ThumbB, B03ThumbC } from "./episodes/b03/Thumbnail";
import { B03P3Lab } from "./episodes/b03/part3/Lab";
import { B03Part3 } from "./episodes/b03/part3/Part3";
import { TOTAL_P3 } from "./episodes/b03/part3/cuts";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Episodes">
<Still id="Ep01Thumbnail" component={Ep01Thumbnail} width={1280} height={720} />
        <Still id="Ep02ThumbA" component={Ep02ThumbA} width={1280} height={720} />
        <Still id="Ep02ThumbB" component={Ep02ThumbB} width={1280} height={720} />
        <Still id="Ep02ThumbC" component={Ep02ThumbC} width={1280} height={720} />
        <Still id="ChannelAvatar" component={ChannelAvatar} width={800} height={800} />
        <Still id="ChannelBanner" component={ChannelBanner} width={2560} height={1440} />
                <Composition
          id="Ep01Part1"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-1-22.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Part2"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-23-29.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Part3"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-30-49.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Part4"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-50-70.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Part5"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-71-86.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Part6"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-87-92.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Ending"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-93-107.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep01Full"
          component={Ep01}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/01-le-duc-tho-nobel/timeline-1-107.json" }}
          calculateMetadata={calculateEp01Metadata}
        />
        <Composition
          id="Ep02Full"
          component={Ep02}
          durationInFrames={300}
          fps={30}
          width={1920}
          height={1080}
          defaultProps={{ timelineFile: "episodes/02-nguyen-thi-binh/timeline.json" }}
          calculateMetadata={calculateEp02Metadata}
        />
      </Folder>
      {/* Vertical Shorts cut from episode 01 (see episodes/01-le-duc-tho-nobel/shorts.md). */}
      <Folder name="Shorts">
        {[1, 2, 3, 4, 5, 6, 7].map((n) => (
          <Composition
            key={n}
            id={`Ep01Short${n}`}
            component={Ep01Short}
            durationInFrames={300}
            fps={30}
            width={1080}
            height={1920}
            defaultProps={{ short: n, musicLevel: 0.45, musicOpen: 0.9 }}
            calculateMetadata={calculateEp01ShortMetadata}
          />
        ))}
        {/* Episode 02 cold open (see episodes/02-nguyen-thi-binh/shorts.md). */}
        <Composition
          id="Ep02Short1"
          component={Ep02Short}
          durationInFrames={300}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{ musicLevel: 0.45, musicOpen: 0.9 }}
          calculateMetadata={calculateEp02ShortMetadata}
        />
      </Folder>
      {/* Battle series (3D), prototype only: see docs/battle-3d-style.md */}
      <Folder name="Battles3D">
        <Composition id="B03Part3" component={B03Part3} durationInFrames={TOTAL_P3} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, only: "" }} />
        <Composition id="B03P3Lab" component={B03P3Lab} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ shot: "river", quality: "standard" as const, dur: 300 }} calculateMetadata={({ props }) => ({ durationInFrames: props.dur })} />
        <Composition id="DbpProto" component={DbpProto} durationInFrames={DBP_PROTO_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ only: "" }} />
        <Composition id="DbpDemo" component={DbpDemo} durationInFrames={demoFrames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "high" as const, only: "" }} />
        <Composition id="AirLab" component={AirLab} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ part: "b52" as const, shot: "", quality: "standard" as const }} />
        <Composition id="CivLab" component={CivLab} durationInFrames={150} fps={30} width={1920} height={1080} defaultProps={{ shot: "lineup" as const, view: "front" as const, light: "dusk" as const }} />
        <Composition id="B03Part1" component={B03Part1} durationInFrames={part1Frames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "high" as const, only: "" }} />
        <Composition id="B03Part1Standard" component={B03Part1} durationInFrames={part1Frames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, only: "" }} />
        <Composition id="B03P1Shot" component={B03P1Shot} durationInFrames={600} fps={30} width={1920} height={1080} calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.dur)) })} defaultProps={{ id: "p1-gunBreech", dur: 90, quality: "standard" as const }} />
        <Composition id="B03P1Lab" component={B03P1Lab} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ shot: "ring" }} />
        <Composition id="MapLab" component={MapLab} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ shot: "p2" as const }} />
        <Composition id="AirDemo" component={AirDemo} durationInFrames={airFrames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "high" as const, only: "" }} />
        <Composition id="AirDemoStandard" component={AirDemo} durationInFrames={airFrames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, only: "" }} />
        <Still id="B02ThumbA" component={B02ThumbA} width={1280} height={720} />
        <Still id="B03ThumbA" component={B03ThumbA} width={1280} height={720} />
        <Still id="B03ThumbB" component={B03ThumbB} width={1280} height={720} />
        <Still id="B03ThumbC" component={B03ThumbC} width={1280} height={720} />
        <Still id="B02ThumbB" component={B02ThumbB} width={1280} height={720} />
        <Still id="B02ThumbC" component={B02ThumbC} width={1280} height={720} />
        <Composition id="B02Part2" component={B02Part2} durationInFrames={part2Frames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "high" as const, captions: false, only: "" }} />
        <Composition id="B02Short1" component={B02Short1} durationInFrames={b02Short1Frames()} fps={30} width={1080} height={1920} defaultProps={{ quality: "high" as const }} />
        <Composition id="B02Short1Standard" component={B02Short1} durationInFrames={b02Short1Frames()} fps={30} width={1080} height={1920} defaultProps={{ quality: "standard" as const }} />
        <Composition id="B02Part2Standard" component={B02Part2} durationInFrames={part2Frames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, captions: false, only: "" }} />
        <Composition id="FaceLab" component={FaceLab} durationInFrames={30} fps={30} width={1920} height={1080} defaultProps={{ variant: "" }} />
        <Composition id="WeaponsLineup" component={WeaponsLineup} durationInFrames={30} fps={30} width={1920} height={1080} />
        <Composition id="DevShots" component={DevShots} durationInFrames={600} fps={30} width={1920} height={1080} defaultProps={{ id: "", quality: "standard" as const }} />
        <Composition id="TroopLineup" component={TroopLineup} durationInFrames={60} fps={30} width={1920} height={1080} />
        <Composition id="DbpDemoStandard" component={DbpDemo} durationInFrames={demoFrames()} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, only: "" }} />
      </Folder>
      {/* Style comparison stills — "Paris, 1972: the secret channel". Not for publication. */}
      <Folder name="StyleTests">
        <Still id="StyleA" component={StyleA} width={1920} height={1080} />
        <Still id="StyleADF" component={StyleADF} width={1920} height={1080} />
        <Still id="StyleB" component={StyleB} width={1920} height={1080} />
        <Still id="BachDang938" component={BachDang938} width={1920} height={1080} />
      </Folder>
      <Composition id="B03Part2Standard" component={B03Part2} durationInFrames={P2_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ quality: "standard" as const, only: "" }} />
        <Composition id="B03Part2" component={B03Part2} durationInFrames={P2_FRAMES} fps={30} width={1920} height={1080} defaultProps={{ quality: "high" as const, only: "" }} />
        <Composition id="B03RoomLab" lazyComponent={() => import("./episodes/b03/part2/lab/RoomLab")} durationInFrames={300} fps={30} width={1920} height={1080} defaultProps={{ shot: "RoomA" }} />
        <Composition id="B03CoastLab" lazyComponent={() => import("./episodes/b03/part2/lab/CoastLab")} durationInFrames={210} fps={30} width={1920} height={1080} defaultProps={{ shot: "CoastT18" }} />
        <Composition id="B03P2Lab" component={B03P2Lab} durationInFrames={600} fps={30} width={1920} height={1080} defaultProps={{ shot: "parallels" }} />
        <Composition id="B03R19Lab" lazyComponent={() => import("./episodes/b03/part2/lab/R19Lab")} durationInFrames={180} fps={30} width={1920} height={1080} defaultProps={{ shot: "R19Side", quality: "standard" as const }} />
      </>
  );
};
