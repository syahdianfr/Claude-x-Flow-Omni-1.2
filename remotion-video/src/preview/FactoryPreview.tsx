import { AbsoluteFill, useCurrentFrame } from "remotion";
import { CrystalFurnace } from "../factory/CrystalFurnace";
import { AssemblyLine } from "../factory/AssemblyLine";
import { EuvMachine } from "../factory/EuvMachine";
import { WaferProber } from "../factory/WaferProber";
import { WaferSaw } from "../factory/WaferSaw";
import { CameraRig } from "../three/CameraRig";
import { Stage } from "../three/Stage";

type Shot = { cam: [number, number, number]; target: [number, number, number]; fov: number; node: React.ReactNode };

/** One still per machine, iso-style camera like the reference sheet. */
export const FactoryPreview: React.FC = () => {
  const f = useCurrentFrame();
  const shots: Shot[] = [
    { cam: [3.6, 3.4, 5.2], target: [0, 1.55, 0], fov: 40, node: <CrystalFurnace pull={0.55} spin={0.4} /> },
    { cam: [1.1, 1.6, 2.2], target: [0, 0.95, 0], fov: 40, node: <CrystalFurnace pull={0.35} spin={0.4} /> },
    { cam: [4.0, 3.3, 5.9], target: [0, 0.95, 0], fov: 40, node: <EuvMachine beam={1} /> },
    { cam: [2.7, 2.7, 4.6], target: [-0.2, 0.85, 0.2], fov: 40, node: <WaferProber tested={0.55} /> },
    { cam: [2.8, 2.6, 4.0], target: [0, 0.8, 0], fov: 40, node: <WaferSaw wireCut={0.5} dice={0.6} t={0.3} /> },
    { cam: [3.4, 3.0, 4.6], target: [0.05, 1.0, 0], fov: 40, node: <AssemblyLine belt={0.1} gantryX={0.2} /> },
  ];
  const s = shots[Math.min(f, shots.length - 1)];
  return (
    <AbsoluteFill style={{ backgroundColor: "#eef0f3" }}>
      <Stage background="#eef0f3" envIntensity={0.9} bloom={0.55} bloomThreshold={1.8} bloomRadius={0.4}>
        <directionalLight position={[3, 8, 5]} intensity={1.1} />
        <CameraRig position={s.cam} target={s.target} fov={s.fov} />
        {s.node}
      </Stage>
    </AbsoluteFill>
  );
};
