import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { M, rbox } from "../factory/kit";
import { easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { BlankWafer, MirrorDisc, Polisher, SliceLoaf } from "../props/WaferBits";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow, Sparkle } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(3);
const POLISH = Math.round(at(17.2)); // "Polish it like a mirror"
const MIRROR = Math.round(at(18.17));
const HI = Math.round(at(18.75)); // "Say hi to the wafer"
const WAVE = Math.round(at(19.06));

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** "Slice it like bread." The wire web cuts the ingot into wafers. */
const Slice: React.FC = () => {
  const f = useCurrentFrame();
  const k = prog(f, 0, POLISH, easeInOut);
  const cut = prog(f, 2, 30, easeInOut);
  const fan = prog(f, 30, POLISH - 2, easeOut);
  return (
    <ClaySet bg="#e6eef6" floor="#d6e1ec" floorY={0} env={0.9} bloom={0.4} threshold={1.8} keyLight={1.1}>
      <CameraRig position={lerp3([2.1, 1.75, 1.3], [1.85, 1.6, 1.6], k)} target={[-0.02, 0.98, 0]} fov={34} />
      <ContactShadow p={[0, 0.79, 0]} s={[1.3, 0.6]} opacity={0.5} />
      <mesh geometry={rbox(1.2, 0.78, 0.6, 0.06)} position={[0, 0.39, 0]} material={M.panel} />
      <SliceLoaf cut={cut} fan={fan} />
    </ClaySet>
  );
};

/** "Polish it like a mirror." */
const Polish: React.FC = () => {
  const f = useCurrentFrame();
  const local = MIRROR - POLISH;
  const lift = prog(f, local - 6, local + 6, easeOut);
  const rough = lerp(0.6, 0.04, prog(f, 0, local + 4));
  const k = prog(f, 0, HI - POLISH, easeInOut);
  const glint = interpolate(f, [local + 4, local + 9, local + 18], [0, 1, 0.2], clamp);
  return (
    <ClaySet bg="#e3ecf5" floor="#d3dfeb" env={1} bloom={0.45} threshold={1.8} keyLight={1.1}>
      <CameraRig position={lerp3([0.95, 1.45, 1.0], [0.78, 1.22, 0.78], k)} target={[0.2, 1.02, 0.04]} fov={36} />
      <ContactShadow p={[0, 0.002, 0]} s={[2.2, 1.8]} opacity={0.6} />
      <Polisher spin={f * 0.25} lift={lift} rough={rough} t={f / 30} />
      <Sparkle p={[0.28, 1.02, 0.1]} size={0.25} amount={glint} rot={f * 0.05} />
    </ClaySet>
  );
};

/** "Say hi to the wafer." It rises to face us and wiggles hello. */
const Hello: React.FC = () => {
  const f = useCurrentFrame();
  const rise = prog(f, 0, 18, easeOut);
  const w = WAVE - HI;
  const wave = interpolate(f, [w, w + 6, w + 12, w + 18, w + 24], [0, 0.32, -0.26, 0.2, 0], clamp);
  const glint = interpolate(f, [w + 2, w + 8, w + 20], [0, 1, 0], clamp);
  return (
    <ClaySet bg="#dcebfa" floor="#c9dcef" env={1.1} bloom={0.45} threshold={1.8} keyLight={1.2} fog={[4, 12]}>
      <CameraRig position={[0, lerp(1.25, 1.06, rise), 1.2]} target={[0, 1.0, 0]} fov={36} />
      <directionalLight position={[-2, 2, 2]} intensity={1} color="#ffd6f0" />
      <group position={[0, lerp(0.8, 1.0, rise), 0]} rotation={[lerp(0.25, Math.PI / 2 - 0.18, rise), 0, wave]}>
        <BlankWafer rough={0.3} rot={[0, f * 0.012, 0]} />
        <MirrorDisc r={0.148} y={0.0021} />
      </group>
      {/* pastel set pieces behind the camera: only seen in the mirror */}
      {[
        ["#ffb3d1", -0.9, 1.6, 2.6, 0.9],
        ["#9fd8ff", 0.8, 1.3, 2.8, 1.0],
        ["#ffe08a", 0.1, 0.4, 2.5, 0.8],
        ["#b9a6ff", -0.4, 0.6, 2.9, 0.7],
        ["#9ff0c8", 0.9, 0.3, 2.4, 0.6],
      ].map(([c, x, y, z, r], i) => (
        <mesh key={i} position={[x as number, y as number, z as number]}>
          <sphereGeometry args={[r as number, 32, 24]} />
          <meshStandardMaterial color={c as string} roughness={0.6} />
        </mesh>
      ))}
      <Sparkle p={[0.07, 1.07, 0.03]} size={0.2} amount={glint} rot={f * 0.06} />
    </ClaySet>
  );
};

export const S04Slice: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#e6eef6" }}>
    <Sequence durationInFrames={POLISH} name="Slice">
      <Slice />
    </Sequence>
    <Sequence from={POLISH} durationInFrames={HI - POLISH} name="Polish">
      <Polish />
    </Sequence>
    <Sequence from={HI} name="Hello wafer">
      <Hello />
    </Sequence>
    <Callout from={HI + 16} to={155} top={470} text="Wafer" sub="300 mm wide" color="#5cc8ff" />
  </AbsoluteFill>
);
