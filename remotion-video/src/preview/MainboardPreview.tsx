import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { AbsoluteFill, staticFile, useCurrentFrame } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CameraRig } from "../three/CameraRig";
import { Stage } from "../three/Stage";

const Board: React.FC = () => {
  const gltf = useLoader(GLTFLoader, staticFile("models/phone_mainboard.glb"));
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  // Model is in metres (80 mm wide); scale so the board is 8 units wide.
  return <primitive object={scene} scale={100} />;
};

export const MainboardPreview: React.FC = () => {
  const frame = useCurrentFrame();
  const a = 0.6 + frame * 0.01;
  return (
    <AbsoluteFill style={{ backgroundColor: "#efe9f6" }}>
      <Stage background="#efe9f6" envIntensity={1} bloom={0.15} bloomThreshold={1.5}>
        <CameraRig position={[Math.sin(a) * 9, 13, Math.cos(a) * 9]} target={[0, 0, 0]} fov={42} />
        <directionalLight position={[3, 8, 4]} intensity={1.2} />
        <Board />
      </Stage>
    </AbsoluteFill>
  );
};
