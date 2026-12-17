import { Composition, Folder } from "remotion";
import { MainboardPreview } from "./preview/MainboardPreview";
import { FactoryPreview } from "./preview/FactoryPreview";
import { PhonePreview } from "./preview/PhonePreview";
import { ChipVideo, SCENE_COMPONENTS } from "./video/ChipVideo";
import { SCENES, TOTAL_FRAMES } from "./video/timeline";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="ChipVideo" component={ChipVideo} width={1080} height={1920} fps={30} durationInFrames={TOTAL_FRAMES} />
      <Folder name="Scenes">
        {SCENES.map((s, i) => (
          <Composition key={s.id} id={s.id} component={SCENE_COMPONENTS[i]} width={1080} height={1920} fps={30} durationInFrames={s.dur} />
        ))}
      </Folder>
      <Folder name="Previews">
        <Composition id="Preview-Phone" component={PhonePreview} width={1080} height={1920} fps={30} durationInFrames={6} />
        <Composition id="Preview-Factory" component={FactoryPreview} width={1080} height={1920} fps={30} durationInFrames={6} />
        <Composition id="Preview-Mainboard" component={MainboardPreview} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>
    </>
  );
};
