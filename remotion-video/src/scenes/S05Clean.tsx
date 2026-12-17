import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { Cleanroom } from "../props/Cleanroom";
import { DieMacro, DustSpeck } from "../props/Micro";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, Sparkle } from "../three/Clay";
import { voAt } from "../video/timeline";

const at = voAt(4);
const SPECK = Math.round(at(21.25)); // "one speck of dust"
const RUIN = Math.round(at(22.7)); // "can ruin it"
const ROOM = Math.round(at(23.25)); // "so the factory stays..."
const SUPER1 = Math.round(at(24.66));
const SUPER2 = Math.round(at(25.22));

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** "Careful, one speck of dust can ruin it." A dust boulder lands on the circuitry. */
const Dust: React.FC = () => {
  const f = useCurrentFrame();
  const fall = prog(f, SPECK - 14, RUIN, easeInOut);
  const land = f >= RUIN;
  const hurt = prog(f, RUIN, RUIN + 12, easeOut);
  const bump = land ? Math.sin(Math.min(1, (f - RUIN) / 8) * Math.PI) * 0.05 : 0;
  const push = prog(f, 0, ROOM, easeInOut);
  const pulse = land ? 0.5 + 0.5 * Math.sin((f - RUIN) * 0.5) : 0;
  return (
    <ClaySet bg="#1e2240" floor="#1e2240" floorY={-0.1} fog={[4, 9]} env={0.7} bloom={0.6} threshold={1.4} keyLight={1.4} hemi={0.45}>
      <CameraRig position={lerp3([1.3, 1.25, 1.45], [0.85, 0.95, 1.0], push)} target={[0, 0.12, 0]} fov={38} roll={lerp(0.14, 0.06, push)} />
      <directionalLight position={[-3, 2, -2]} intensity={0.8} color="#9fb4ff" />
      <DieMacro size={2.4} hurt={hurt} hurtAt={[0.05, 0.05]} />
      <DustSpeck p={[0.05 + (1 - fall) * 0.3, lerp(1.25, 0.2, fall) + bump, 0.05 - (1 - fall) * 0.2]} scale={0.17} rot={[f * 0.02, f * 0.03, 0]} />
      {land ? (
        <>
          <mesh position={[0.05, 0.03, 0.05]} rotation={[-Math.PI / 2, 0, 0]} scale={0.25 + hurt * 0.55}>
            <ringGeometry args={[0.85, 1, 64]} />
            <meshBasicMaterial color="#ff4d4d" transparent opacity={(1 - hurt) * 0.9 + 0.1 * pulse} toneMapped={false} />
          </mesh>
          <pointLight position={[0.05, 0.4, 0.05]} color="#ff3b3b" intensity={1.5 * hurt * (0.6 + 0.4 * pulse)} distance={2} />
        </>
      ) : null}
    </ClaySet>
  );
};

/** "...so the factory stays super, super clean." */
const Room: React.FC = () => {
  const f = useCurrentFrame();
  const k = prog(f, 0, 198 - ROOM, easeInOut);
  const s1 = SUPER1 - ROOM;
  const s2 = SUPER2 - ROOM;
  const g1 = interpolate(f, [s1, s1 + 5, s1 + 18], [0, 1, 0], clamp);
  const g2 = interpolate(f, [s2, s2 + 5, s2 + 22], [0, 1, 0], clamp);
  return (
    <ClaySet bg="#e8dcae" floor="#e7e9ee" fog={[26, 60]} env={0.6} bloom={0.5} threshold={1.7} keyLight={0.9} hemi={0.75} sky="#fff0b3" keyPos={[2, 10, 4]} exposure={0.9}>
      <CameraRig position={lerp3([0.3, 3.3, 4.2], [0.7, 2.0, 1.8], k)} target={lerp3([0, 1.0, -3.5], [-0.2, 1.1, -5], k)} fov={56} />
      <Cleanroom t={f / 30} />
      <Sparkle p={[-1.4, 2.6, -1.5]} size={1.2} amount={g1} rot={f * 0.04} />
      <Sparkle p={[1.6, 2.2, -3.2]} size={1.2} amount={g2} rot={-f * 0.04} />
      <Sparkle p={[0.2, 3.0, -0.5]} size={0.9} amount={g2 * 0.8} rot={f * 0.05} />
    </ClaySet>
  );
};

export const S05Clean: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1e2240" }}>
    <Sequence durationInFrames={ROOM} name="Dust">
      <Dust />
    </Sequence>
    <Sequence from={ROOM} name="Cleanroom">
      <Room />
    </Sequence>
  </AbsoluteFill>
);
