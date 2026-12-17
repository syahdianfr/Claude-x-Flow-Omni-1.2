import { Composition } from "remotion";
import { S01Hook } from "./scenes/S01Hook";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="S01-Hook" component={S01Hook} width={1080} height={1920} fps={30} durationInFrames={120} />
    </>
  );
};
