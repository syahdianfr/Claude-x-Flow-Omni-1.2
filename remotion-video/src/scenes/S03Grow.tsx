import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { CrystalFurnace } from "../factory/CrystalFurnace";
import { easeIn, easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { Ingot } from "../props/Ingot";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow, Sparkle } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(2);
const TOUCH = Math.round(at(11.3)); // "dips in"
const SPIN = Math.round(at(11.95)); // "slowly spins its way up"
const GIANT = Math.round(at(14.05)); // "into one giant crystal"

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** Inside the cutaway furnace: the seed dips, then the crystal is drawn up, turning. */
const Puller: React.FC = () => {
  const f = useCurrentFrame();
  const dip = prog(f, 6, TOUCH, easeInOut);
  const pull = prog(f, TOUCH + 6, GIANT, easeIn) * 0.55;
  // spin speeds up once the crystal starts to grow
  const spin = f * 0.015 + Math.max(0, f - SPIN) * 0.03;
  const up = prog(f, SPIN, GIANT, easeInOut);
  const flash = interpolate(f, [TOUCH - 1, TOUCH + 2, TOUCH + 16], [0, 1, 0], clamp);
  const cam = f < SPIN ? lerp3([0.85, 1.25, 1.75], [0.72, 1.12, 1.5], prog(f, 0, SPIN)) : lerp3([0.95, 1.2, 1.75], [1.9, 2.3, 2.9], up);
  const target = f < SPIN ? lerp3([0, 1.02, 0], [0, 0.92, 0], prog(f, 0, TOUCH)) : lerp3([0, 1.0, 0], [0, 1.45, 0], up);
  return (
    <ClaySet bg="#eceef2" floor="#dfe3e9" env={0.85} bloom={0.55} threshold={1.6} keyLight={1}>
      <CameraRig position={cam} target={target} fov={f < SPIN ? 34 : lerp(36, 40, up)} />
      <ContactShadow p={[0, 0.002, 0.05]} s={[3.4, 3]} opacity={0.6} />
      <CrystalFurnace pull={pull} spin={spin} dip={dip} glow={f < SPIN ? 0.7 : 0.85} />
      <Sparkle p={[0, 0.8, 0.05]} size={0.5} amount={flash} color="#ffd7a1" />
    </ClaySet>
  );
};

/** "...into one giant crystal": worm's-eye view of the finished ingot. */
const GiantIngot: React.FC = () => {
  const f = useCurrentFrame();
  const k = prog(f, 0, 60, easeOut);
  const a = lerp(-0.5, 0.35, prog(f, 0, 60, easeInOut));
  const r = lerp(1.6, 1.85, k);
  const glint = interpolate(f, [8, 16, 30], [0, 1, 0], clamp);
  return (
    <ClaySet bg="#dfe6f0" floor="#cfd8e4" env={0.7} bloom={0.45} threshold={2.2} keyLight={1.3} keyPos={[-3, 6, 4]}>
      <CameraRig position={[Math.sin(a) * r, lerp(0.15, 0.25, k), Math.cos(a) * r]} target={[0, 1.15, 0]} fov={lerp(64, 58, k)} />
      <directionalLight position={[3, 2, -4]} intensity={1.2} color="#b7c8ff" />
      <ContactShadow p={[0, 0.002, 0]} s={[1.0, 1.0]} opacity={0.7} />
      <group rotation={[0, f * 0.01, 0]}>
        <Ingot p={[0, 0.32, 0]} len={1.75} shine={0.4} />
      </group>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.004, 0.004, 0.6, 8]} />
        <meshStandardMaterial color="#3b4150" />
      </mesh>
      <Sparkle p={[0.12, 1.4, 0.12]} size={0.5} amount={glint} rot={f * 0.05} />
    </ClaySet>
  );
};

/** "A tiny seed crystal dips in and slowly spins its way up into one giant crystal." */
export const S03Grow: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#eceef2" }}>
    <Sequence durationInFrames={GIANT} name="Puller">
      <Puller />
    </Sequence>
    <Sequence from={GIANT} name="Giant ingot">
      <GiantIngot />
    </Sequence>
    <Callout from={22} to={SPIN} top={470} text="Molten silicon" sub="1,414 °C" color="#ff7a2f" />
  </AbsoluteFill>
);
