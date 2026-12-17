import { Audio } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { S01Hook } from "../scenes/S01Hook";
import { S02Purify } from "../scenes/S02Purify";
import { S03Grow } from "../scenes/S03Grow";
import { S04Slice } from "../scenes/S04Slice";
import { S05Clean } from "../scenes/S05Clean";
import { S06Print } from "../scenes/S06Print";
import { S07Build } from "../scenes/S07Build";
import { S08Test } from "../scenes/S08Test";
import { S09Package } from "../scenes/S09Package";
import { S10Outro } from "../scenes/S10Outro";
import { ChapterTag } from "../ui/Overlay";
import { Captions } from "./Captions";
import { FPS, SCENES, sceneStart } from "./timeline";

export const SCENE_COMPONENTS: React.FC[] = [
  S01Hook,
  S02Purify,
  S03Grow,
  S04Slice,
  S05Clean,
  S06Print,
  S07Build,
  S08Test,
  S09Package,
  S10Outro,
];

/** The full short: scenes back to back, the voiceover cut per scene, captions on top. */
export const ChipVideo: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#000" }}>
    {SCENES.map((s, i) => {
      const Scene = SCENE_COMPONENTS[i];
      return (
        <Sequence key={s.id} from={sceneStart(i)} durationInFrames={s.dur} name={s.id}>
          <Scene />
          {s.step ? <ChapterTag num={s.step.num} label={s.step.label} accent={s.step.accent} duration={s.dur} /> : null}
        </Sequence>
      );
    })}
    {SCENES.map((s, i) => (
      <Sequence key={`vo-${s.id}`} from={sceneStart(i) + s.lead} name={`VO ${s.id}`} layout="none">
        <Audio
          src={staticFile("audio/voiceover.mp3")}
          trimBefore={Math.round(s.seg[0] * FPS)}
          trimAfter={Math.round(s.seg[1] * FPS)}
        />
      </Sequence>
    ))}
    <Captions />
  </AbsoluteFill>
);
