import { useFrame, useLoader, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useLayoutEffect, useMemo } from "react";
import { staticFile, useVideoConfig } from "remotion";
import {
  ACESFilmicToneMapping,
  EquirectangularReflectionMapping,
  HalfFloatType,
  SRGBColorSpace,
  Vector2,
  WebGLRenderTarget,
} from "three";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { VignetteShader } from "three/examples/jsm/shaders/VignetteShader.js";

/** Soft studio lighting from a Poly Haven HDRI (CC0, see CREDITS.md). */
const StudioEnv: React.FC<{ intensity: number; rotation: number }> = ({
  intensity,
  rotation,
}) => {
  const scene = useThree((s) => s.scene);
  const hdr = useLoader(HDRLoader, staticFile("hdri/studio_small_08_1k.hdr"));
  useLayoutEffect(() => {
    hdr.mapping = EquirectangularReflectionMapping;
    scene.environment = hdr;
    scene.environmentIntensity = intensity;
    scene.environmentRotation.set(0, rotation, 0);
  }, [scene, hdr, intensity, rotation]);
  return null;
};

/**
 * Bloom + vignette, built synchronously so the very first frame Remotion
 * captures is already post-processed. The render itself is a pure function
 * of the scene, so it stays deterministic.
 */
const Post: React.FC<{ strength: number; threshold: number; radius: number }> = ({
  strength,
  threshold,
  radius,
}) => {
  const { gl, scene, camera, size } = useThree();
  const { composer, bloom } = useMemo(() => {
    const target = new WebGLRenderTarget(size.width, size.height, {
      type: HalfFloatType,
    });
    const c = new EffectComposer(gl, target);
    c.addPass(new RenderPass(scene, camera));
    const b = new UnrealBloomPass(
      new Vector2(size.width, size.height),
      strength,
      radius,
      threshold,
    );
    c.addPass(b);
    const v = new ShaderPass(VignetteShader);
    v.uniforms.offset.value = 1.05;
    v.uniforms.darkness.value = 1.0;
    c.addPass(v);
    c.addPass(new OutputPass());
    c.setSize(size.width, size.height);
    return { composer: c, bloom: b };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl, scene, camera, size.width, size.height]);
  bloom.strength = strength;
  bloom.threshold = threshold;
  bloom.radius = radius;
  // Rendering only (no animation): priority 1 replaces R3F's default render.
  useFrame(() => composer.render(), 1);
  return null;
};

export const Stage: React.FC<{
  children: React.ReactNode;
  background: string;
  fog?: [string, number, number];
  envIntensity?: number;
  envRotation?: number;
  bloom?: number;
  bloomThreshold?: number;
  bloomRadius?: number;
  exposure?: number;
}> = ({
  children,
  background,
  fog,
  envIntensity = 1,
  envRotation = 0,
  bloom = 0.9,
  bloomThreshold = 0.85,
  bloomRadius = 0.5,
  exposure = 1,
}) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      dpr={1}
      gl={{
        antialias: true,
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: exposure,
        outputColorSpace: SRGBColorSpace,
      }}
      camera={{ fov: 40, near: 0.05, far: 200, position: [0, 0, 10] }}
    >
      <color attach="background" args={[background]} />
      {fog ? <fog attach="fog" args={fog} /> : null}
      <StudioEnv intensity={envIntensity} rotation={envRotation} />
      {children}
      <Post strength={bloom} threshold={bloomThreshold} radius={bloomRadius} />
    </ThreeCanvas>
  );
};
