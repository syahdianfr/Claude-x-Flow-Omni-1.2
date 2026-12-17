import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { WaferProber } from "../factory/WaferProber";
import { WaferSaw } from "../factory/WaferSaw";
import { easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { PrintedWafer, TapeFrame } from "../props/WaferBits";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(7);
const CUT = Math.round(at(41.6)); // "Then the wafer is cut"
const SQUARES = Math.round(at(43.0)); // "into little squares"

/** "Every chip gets a quick checkup." */
const Probe: React.FC = () => {
  const f = useCurrentFrame();
  const tested = prog(f, 8, CUT - 4, easeInOut);
  const contact = 0.5 + 0.5 * Math.sin(f * 1.3);
  const k = prog(f, 0, CUT, easeOut);
  return (
    <ClaySet bg="#e8eef3" floor="#d9e2ea" env={0.9} bloom={0.45} threshold={1.8} keyLight={1.1}>
      <CameraRig position={lerp3([1.35, 2.15, 2.3], [0.75, 1.65, 1.25], k)} target={lerp3([0.05, 0.95, 0], [0.08, 0.98, 0], k)} fov={38} />
      <ContactShadow p={[0, 0.002, 0]} s={[2.6, 1.8]} opacity={0.5} />
      <WaferProber tested={tested} contact={contact} />
    </ClaySet>
  );
};

/** "Then the wafer is cut..." the dicing blade under the water spray. */
const Dice: React.FC = () => {
  const f = useCurrentFrame();
  const k = prog(f, 0, SQUARES - CUT, easeInOut);
  return (
    <ClaySet bg="#e6eef6" floor="#d6e1ec" env={0.9} bloom={0.45} threshold={1.8} keyLight={1.1}>
      <CameraRig position={lerp3([1.0, 1.12, 0.85], [0.82, 0.98, 0.62], k)} target={[0.42, 0.7, 0.08]} fov={36} />
      <WaferSaw wireCut={0.6} wireRun={f * 0.2} bladeSpin={f * 0.9} dice={lerp(0.1, 1, k)} t={f / 30} />
    </ClaySet>
  );
};

/** "...into little squares": the diced dies pull apart on the tape. */
const Squares: React.FC = () => {
  const f = useCurrentFrame();
  const spread = prog(f, 4, 34, easeOut) * 0.38;
  const a = f * 0.006;
  return (
    <ClaySet bg="#e3ecf6" floor="#d3dfeb" floorY={-0.01} env={0.9} bloom={0.4} threshold={1.6} keyLight={1.2} fog={[3, 8]}>
      <CameraRig position={[Math.sin(a) * 0.12, lerp(0.62, 0.56, prog(f, 0, 40)), 0.16 + Math.cos(a) * 0.12]} target={[0, 0, 0]} fov={40} />
      <TapeFrame />
      <PrintedWafer printed={1} glow={0} spread={spread} base={false} />
    </ClaySet>
  );
};

export const S08Test: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#e8eef3" }}>
    <Sequence durationInFrames={CUT} name="Probe test">
      <Probe />
    </Sequence>
    <Sequence from={CUT} durationInFrames={SQUARES - CUT} name="Dicing saw">
      <Dice />
    </Sequence>
    <Sequence from={SQUARES} name="Little squares">
      <Squares />
    </Sequence>
    <Callout from={14} to={CUT - 2} top={470} align="left" inset={110} text="Pass" color="#22c55e" />
    <Callout from={22} to={CUT - 2} top={470} align="right" inset={110} text="Fail" color="#ef4444" />
  </AbsoluteFill>
);
