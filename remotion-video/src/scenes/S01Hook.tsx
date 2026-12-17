import { useLayoutEffect, useRef } from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { Color, InstancedMesh, Object3D } from "three";
import { easeIn, easeOut, lerp, lerp3, prog, seeded } from "../lib/anim";
import { C } from "../lib/theme";
import { CameraRig } from "../three/CameraRig";
import { Stage } from "../three/Stage";
import { Caption, HeroWord } from "../ui/Overlay";

const GRAINS = 7000;
const SAND_TINTS = ["#e8d2a6", "#d8b07a", "#c48a4c", "#f2e6cf", "#a8733f", "#6e4a2a", "#ffffff"];

const duneHeight = (x: number, z: number) =>
  Math.sin(x * 0.55) * 0.35 + Math.cos(z * 0.4 + x * 0.2) * 0.3;

/** A macro field of irregular sand grains, built once. */
const SandField: React.FC = () => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rnd = seeded(7);
    const o = new Object3D();
    for (let i = 0; i < GRAINS; i++) {
      const x = (rnd() - 0.5) * 12;
      const z = -rnd() * 14 + 3;
      const s = 0.035 + rnd() * rnd() * 0.09;
      o.position.set(x, duneHeight(x, z) + rnd() * 0.05, z);
      o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      o.scale.set(s * (0.7 + rnd() * 0.6), s * (0.6 + rnd() * 0.5), s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, new Color(SAND_TINTS[Math.floor(rnd() * SAND_TINTS.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, GRAINS]}>
      <icosahedronGeometry args={[1, 0]} />
      <meshStandardMaterial roughness={0.45} metalness={0.05} flatShading />
    </instancedMesh>
  );
};

export const S01Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const push = prog(frame, 0, 120, easeOut);
  const glow = prog(frame, 45, 95, easeIn);
  const pulse = 1 + Math.sin(frame * 0.5) * 0.15 * glow;
  const hero: [number, number, number] = [0, duneHeight(0, -1) + 0.12, -1];


  return (
    <AbsoluteFill style={{ backgroundColor: C.ink }}>
      <Stage
        background="#050302"
        fog={["#050302", 4, 14]}
        envIntensity={0.25}
        bloom={0.55}
        bloomThreshold={0.9}
      >
        <CameraRig
          position={lerp3([0.7, 1.25, 4.2], [0.1, 0.72, 0.75], push)}
          target={lerp3([0, 0.2, -2], hero, push)}
          fov={lerp(40, 32, push)}
        />
        <ambientLight intensity={0.08} />
        {/* Low raking golden sun: long grain shadows feel macro */}
        <directionalLight position={[-6, 1.6, -4]} intensity={2.2} color="#ffb259" />
        <directionalLight position={[4, 3, 4]} intensity={0.35} color="#6b7cff" />
        <SandField />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, -6]}>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#2a1a0c" roughness={1} />
        </mesh>
        {/* Hero quartz grain: the motif glint that returns at the end */}
        <mesh position={hero} rotation={[0.4, frame * 0.02, 0.2]} scale={0.075 * pulse}>
          <icosahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#ffe2a8"
            emissive={C.gold}
            emissiveIntensity={lerp(0.05, 1.1, glow)}
            roughness={0.2}
            metalness={0.1}
            flatShading
          />
        </mesh>
        <pointLight position={hero} color={C.gold} intensity={lerp(0, 0.8, glow)} distance={1.2} />
      </Stage>
      <Caption from={6} to={58} text="Otak HP-mu…" size={84} top={1220} />
      <Caption from={56} to={120} text="…dulunya cuma" size={64} top={1120} />
      <HeroWord from={64} to={120} text="PASIR" top={1200} />
    </AbsoluteFill>
  );
};
