import { Composition, Folder, Still } from "remotion";
import { Ep01, calculateEp01Metadata } from "./episodes/ep01/Ep01";
import { StyleA } from "./style-tests/StyleA";
import { StyleADF } from "./style-tests/StyleADF";
import { StyleB } from "./style-tests/StyleB";
import { BachDang938 } from "./style-tests/BachDang938";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Episodes">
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
      </Folder>
      {/* Style comparison stills — "Paris, 1972: the secret channel". Not for publication. */}
      <Folder name="StyleTests">
        <Still id="StyleA" component={StyleA} width={1920} height={1080} />
        <Still id="StyleADF" component={StyleADF} width={1920} height={1080} />
        <Still id="StyleB" component={StyleB} width={1920} height={1080} />
        <Still id="BachDang938" component={BachDang938} width={1920} height={1080} />
      </Folder>
    </>
  );
};
