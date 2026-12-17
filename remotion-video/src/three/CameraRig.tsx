import { useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { PerspectiveCamera } from "three";

type Vec3 = [number, number, number];

/**
 * Positions the default camera from frame-driven props.
 * Runs in a layout effect, which fires before @remotion/three advances R3F.
 */
export const CameraRig: React.FC<{
  position: Vec3;
  target: Vec3;
  fov?: number;
  roll?: number;
}> = ({ position, target, fov = 40, roll = 0 }) => {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  useLayoutEffect(() => {
    camera.position.set(...position);
    camera.up.set(Math.sin(roll), Math.cos(roll), 0);
    camera.lookAt(...target);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  });
  return null;
};
