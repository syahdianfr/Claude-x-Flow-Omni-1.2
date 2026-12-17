import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Phone } from "../models/Phone";
import { CameraRig } from "../three/CameraRig";
import { Stage } from "../three/Stage";

/**
 * Frame 0: front, 1: back, 2: exploded like the reference (back parts turned
 * to show their outside), 3: exploded seen from the front-left, 4: board close-up.
 */
export const PhonePreview: React.FC = () => {
  const f = useCurrentFrame();
  const view = f % 6;
  return (
    <AbsoluteFill style={{ backgroundColor: "#eef0f3" }}>
      <Stage background="#eef0f3" envIntensity={1.1} bloom={0.2} bloomThreshold={1.2}>
        <directionalLight position={[4, 10, 8]} intensity={1.4} />
        {view === 0 ? (
          <>
            <CameraRig position={[6, 3, 26]} target={[0, 0, 0]} fov={45} />
            <group rotation={[0, -0.25, 0]}>
              <Phone screenOn={1} />
            </group>
          </>
        ) : view === 1 ? (
          <>
            <CameraRig position={[-6, 3, -26]} target={[0, 0, 0]} fov={45} />
            <group rotation={[0, 0.25, 0]}>
              <Phone />
            </group>
          </>
        ) : view === 2 ? (
          <>
            <CameraRig position={[47, 39, 52]} target={[0, 0.5, 7]} fov={42} />
            <Phone explode={1} flipBack={1} boardLift={0} spread={2} />
          </>
        ) : view === 3 ? (
          <>
            <CameraRig position={[-26, 14, 34]} target={[0, -1, 1.4]} fov={40} />
            <Phone explode={1} screenOn={1} />
          </>
        ) : view === 5 ? (
          <>
            <CameraRig position={[5, -16, 9]} target={[0, -7.6, -1]} fov={40} />
            <Phone explode={0.5} hide={["cover", "display", "faceid", "midframe", "battery"]} />
          </>
        ) : (
          <>
            <CameraRig position={[7, 6, 10]} target={[1, 2, 0]} fov={40} />
            <Phone explode={0.6} hide={["cover", "display", "faceid", "midframe"]} boardLift={0} />
          </>
        )}
      </Stage>
    </AbsoluteFill>
  );
};
