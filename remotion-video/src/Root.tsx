import { Composition, Folder } from "remotion";
import { MainboardPreview } from "./preview/MainboardPreview";
import { S01Hook } from "./scenes/S01Hook";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Previews">
        <Composition id="Preview-Mainboard" component={MainboardPreview} width={1080} height={1920} fps={30} durationInFrames={120} />
      </Folder>
      <Composition id="S01-Hook" component={S01Hook} width={1080} height={1920} fps={30} durationInFrames={120} />
    </>
  );
};
