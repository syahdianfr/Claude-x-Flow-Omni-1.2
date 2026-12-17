import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { Crucible, CrucibleFill, Impurities, PolySilicon, SandPour } from "../props/Silicon";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow, Sparkle } from "../three/Clay";
import { Callout, ElementTile } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(1);
const MELT = Math.round(at(4.88)); // "the sand is melted"
const CLEAN = Math.round(at(6.96)); // "and cleaned"
const PURE = Math.round(at(7.9)); // "almost pure silicon"

type V3 = [number, number, number];

/** "First, the sand is melted and cleaned until it's almost pure silicon." */
export const S02Purify: React.FC = () => {
  const f = useCurrentFrame();
  const fill = prog(f, 2, MELT + 8, easeOut);
  const heat = prog(f, MELT - 10, MELT + 10);
  const melt = prog(f, MELT + 4, MELT + 40, easeInOut);
  const cool = prog(f, CLEAN + 20, PURE + 20, easeInOut);
  const rise = prog(f, PURE, PURE + 30, easeOut);
  const level = 0.1 + 0.18 * fill;

  // Three set-ups: pour (eye level), melt (top-down), pure silicon (low orbit).
  let cam: V3;
  let target: V3;
  let fov = 36;
  if (f < MELT + 12) {
    const k = prog(f, 0, MELT + 12);
    cam = lerp3([2.3, 1.7, 3.4], [1.6, 1.6, 3.6], k);
    target = [0, 0.62, 0];
  } else if (f < CLEAN) {
    const k = prog(f, MELT + 12, CLEAN, easeOut);
    cam = lerp3([0.5, 3.4, 1.7], [0.35, 2.75, 1.25], k);
    target = [0, 0.32, 0];
    fov = 38;
  } else {
    const k = prog(f, CLEAN, 173, easeInOut);
    const a = lerp(1.0, 0.35, k);
    const r = lerp(4.2, 3.9, k);
    cam = [Math.sin(a) * r, lerp(2.0, 1.45, k), Math.cos(a) * r];
    target = [0, lerp(0.5, 0.76, k), 0];
    fov = 34;
  }

  const glint = interpolate(f, [PURE + 18, PURE + 26, PURE + 40], [0, 1, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#f5e6cf" }}>
      <ClaySet bg="#f5e6cf" floor="#ecd4b2" floorY={-0.24} env={0.85} bloom={0.5} threshold={1.8} keyLight={1.25}>
        <CameraRig position={cam} target={target} fov={fov} />
        <ContactShadow p={[0, -0.235, 0]} s={[2.3, 2.3]} />
        <Crucible heat={heat * (1 - cool * 0.8)} />
        <CrucibleFill fill={fill} melt={melt} cool={cool} t={f / 30} />
        <SandPour frame={f} start={0} end={MELT} from={[0.02, 2.4, 0]} floor={level + 0.05} />
        {/* scoop tipping sand in */}
        <group position={[0.05, 2.45, 0]} rotation={[0, 0, interpolate(f, [0, 6, MELT - 4, MELT + 6], [0.2, 0.75, 0.75, 0.1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })]}>
          <mesh position={[0.18, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.13, 0.16, 0.36, 32, 1, true]} />
            <meshStandardMaterial color="#ff9d3c" roughness={0.55} side={2} />
          </mesh>
          <mesh position={[0.45, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.035, 0.035, 0.24, 16]} />
            <meshStandardMaterial color="#ffffff" roughness={0.5} />
          </mesh>
        </group>
        <pointLight position={[0, level + 0.35, 0]} color="#ff8a3a" intensity={1.2 * melt * (1 - cool)} distance={1.6} />
        <Impurities t={prog(f, CLEAN - 6, PURE + 10)} y={level + 0.03} />
        <group scale={1.3} position={[0, level + 0.06 + rise * 0.42, 0]}>
          <PolySilicon rise={rise} spin={f * 0.02} />
        </group>
        <Sparkle p={[0.1, level + 0.72, 0.15]} size={0.5} amount={glint} rot={f * 0.04} />
      </ClaySet>
      <ElementTile from={PURE + 6} to={173} top={430} left={110} num="14" sym="Si" name="Silicon" color="#7c8aa5" />
      <Callout from={PURE + 14} to={173} top={520} align="right" inset={70} text="99.9999999%" sub="pure" color="#5cc8ff" />
    </AbsoluteFill>
  );
};
