import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { AssemblyLine } from "../factory/AssemblyLine";
import { easeIn, easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { KicadPart } from "../models/Mainboard";
import { Phone } from "../models/Phone";
import { useFeedTexture } from "../props/Feed";
import { Die, Substrate } from "../props/Package";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow, Sparkle } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { SCENES, voAt } from "../video/timeline";

const at = voAt(8);
const HOME = Math.round(at(45.37)); // "give it a home"
const STACK = Math.round(at(46.26)); // "stack memory on top"
const INTO = Math.round(at(47.88)); // "and click into your phone"
const CLICK = Math.round(at(48.22));
const PHONE_AT = Math.round(at(49.41));

type V3 = [number, number, number];

/** Flat-phone world coordinates → the phone's own frame (screen = +Z). */
const toPhone = (v: V3): V3 => [v[0], -v[2], v[1]];

/** Height above the rest pose while falling from h (frames a..b), with a small rebound. */
const fall = (f: number, a: number, b: number, h: number, bounce = 0.04) =>
  h * (1 - prog(f, a, b, easeIn)) +
  bounce * interpolate(f, [b, b + 4, b + 8], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

/** "Flip one over": the cobot turns a die face down (flip-chip). */
const Flip: React.FC = () => {
  const f = useCurrentFrame();
  const flip = prog(f, 9, 32, easeInOut);
  const reach = prog(f, 0, 12, easeOut);
  const k = prog(f, 0, HOME, easeInOut);
  return (
    <ClaySet bg="#e9eef4" floor="#d8e0e8" env={0.9} bloom={0.4} threshold={2} keyLight={1.2}>
      <CameraRig position={lerp3([1.02, 1.74, 1.1], [0.92, 1.67, 0.98], k)} target={[0.38, 1.5, 0.42]} fov={34} />
      <ContactShadow p={[0, 0.002, 0]} s={[3, 2]} opacity={0.45} />
      <AssemblyLine
        belt={f * 0.004}
        gantryX={-0.3}
        arm={{ j1: Math.PI / 2 + 0.06 * Math.sin(f * 0.08), j2: lerp(0.42, 0.25, reach), j3: 1.0, j4: lerp(0.15, 0.32, reach), j5: Math.PI * flip, grip: 0.85 }}
        held={
          <group position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <Die size={0.06} />
          </group>
        }
      />
    </ClaySet>
  );
};

/** Package macro. 1 = 1 cm. The die lands on its substrate, the package closes and memory stacks on top. */
const PackageMacro: React.FC<{ off: number; cam: [V3, V3]; target: V3 }> = ({ off, cam, target }) => {
  const f = useCurrentFrame() + off;
  // frames below are relative to the start of this macro (= HOME - 3)
  const land = 18;
  const dieY = 0.175 + fall(f, 2, land, 1.6, 0.05);
  const glow = interpolate(f, [land, land + 4, land + 14], [0, 1, 0.15], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const S = STACK - (HOME - 3);
  const lid = fall(f, S - 1, S + 7, 3);
  const memA = fall(f, S + 12, S + 21, 2.4);
  const memB = fall(f, S + 18, S + 27, 2.4);
  const k = prog(f - off, 0, 40, easeInOut);
  const pop = (a: number) => interpolate(f, [a, a + 3, a + 12], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <ClaySet bg="#d9f2e6" floor="#c5e8d7" floorY={-0.02} fog={[10, 30]} env={0.9} bloom={0.45} threshold={1.7} keyLight={1.3} keyPos={[3, 8, 4]}>
      <CameraRig position={lerp3(cam[0], cam[1], k)} target={target} fov={40} />
      <ContactShadow p={[0, -0.01, 0]} s={[3.6, 3.6]} opacity={0.55} />
      <KicadPart name="SoC" rise={{ __0: lid, __1: lid }} hide={lid > 2.9 ? ["__0", "__1"] : []} />
      <Substrate glow={glow} />
      {lid > 0.05 ? <Die p={[0, dieY, 0]} flip={1} /> : null}
      {f >= S + 10 ? (
        <>
          <KicadPart name="Memory_A" p={[-0.47, 0.246 + memA, 0]} />
          <KicadPart name="Memory_B" p={[0.47, 0.246 + memB, 0]} />
        </>
      ) : null}
      <Sparkle p={[0.5, 0.4, 0.6]} size={1.1} amount={glow * 0.8} />
      <Sparkle p={[0.7, 0.55, 0.5]} size={0.9} amount={pop(S + 27) * 0.8} rot={0.4} />
    </ClaySet>
  );
};

/** "...and click into your phone." The package drops onto the logic board, the phone closes and wakes. */
const IntoPhone: React.FC = () => {
  const f = useCurrentFrame();
  const land = CLICK - INTO;
  const fly = prog(f, 0, land - 6, easeOut);
  const sit = prog(f, land - 6, land, easeIn);
  const placed = f >= land;
  const close = prog(f, land + 4, land + 30, easeInOut);
  const tip = prog(f, land + 14, land + 42, easeInOut);
  const wake = prog(f, PHONE_AT - INTO - 4, PHONE_AT - INTO + 6, easeOut);
  const k = prog(f, land + 2, land + 44, easeInOut);
  const spread = 1.5;
  // SoC footprint on the board with the phone lying flat (see Mainboard / Phone)
  const soc: V3 = [1.45, -0.16, -1.7];
  const start: V3 = [6, 1.4, -7];
  const hover: V3 = [soc[0], soc[1] + 0.9, soc[2]];
  const pkg = lerp3(lerp3(start, hover, fly), soc, sit);
  const A: V3 = [7.6, 2.4, 4.4];
  const Mid: V3 = [12, 9, 22];
  const E: V3 = [0, 0.4, 31];
  // after the turn, a slow push-in that hands over to the outro's first frame
  const push = prog(f, land + 44, SCENES[8].dur - INTO - 1, (t) => t);
  const cam = lerp3(lerp3(lerp3(A, Mid, k), lerp3(Mid, E, k), k), [0, 0.6, 27], push);
  const tgt = lerp3(lerp3([1.3, 0.1, -1.3], [0, 0, 0], k), [0, 0.4, 0], push);
  const click = interpolate(f, [land, land + 3, land + 14], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const feed = useFeedTexture(0);
  return (
    <ClaySet bg="#f6e6db" floor="#efd6c4" floorY={-14} fog={[90, 200]} env={0.85} bloom={0.5} threshold={2.4} keyLight={1.3} hemi={0.5}>
      <CameraRig position={cam} target={tgt} fov={36} />
      <group rotation={[(-Math.PI / 2) * (1 - tip), 0, 0]}>
        <Phone explode={1 - close} spread={spread} screenOn={2.1 * wake} boardLift={0} boardHide={placed ? [] : ["SoC", "Memory"]} screenMap={feed} />
        {!placed ? (
          <group position={toPhone(pkg)} rotation={[Math.PI / 2, 0, 0]}>
            <group rotation={[0, 0.8 * (1 - fly), 0]}>
              <KicadPart name="SoC" />
              <Substrate />
              <KicadPart name="Memory_A" p={[-0.47, 0.246, 0]} />
              <KicadPart name="Memory_B" p={[0.47, 0.246, 0]} />
            </group>
          </group>
        ) : null}
        {placed ? (
          <group position={toPhone(soc)} rotation={[Math.PI / 2, 0, 0]}>
            <Substrate />
          </group>
        ) : null}
        <Sparkle p={toPhone([soc[0], soc[1] + 0.6, soc[2]])} size={3.2} amount={click} />
      </group>
    </ClaySet>
  );
};

export const S09Package: React.FC = () => {
  const f = useCurrentFrame();
  const flash = interpolate(f, [CLICK - 1, CLICK + 1, CLICK + 7], [0, 0.35, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const M0 = HOME - 3;
  return (
    <AbsoluteFill style={{ backgroundColor: "#e9eef4" }}>
      <Sequence durationInFrames={M0} name="Flip">
        <Flip />
      </Sequence>
      <Sequence from={M0} durationInFrames={STACK - 1 - M0} name="Home">
        <PackageMacro off={0} cam={[[0.6, 4.2, 6.4], [0.4, 3.4, 5.4]]} target={[0, 0.3, 0]} />
      </Sequence>
      <Sequence from={STACK - 1} durationInFrames={INTO - STACK + 1} name="Stack memory">
        <PackageMacro off={STACK - 1 - M0} cam={[[-3.4, 2.7, 6.4], [-3.9, 3.0, 7.2]]} target={[0, 0.45, 0]} />
      </Sequence>
      <Sequence from={INTO} name="Into the phone">
        <IntoPhone />
      </Sequence>
      <AbsoluteFill style={{ backgroundColor: "#fff6e8", opacity: flash, pointerEvents: "none" }} />
      <Callout from={HOME + 4} to={STACK - 2} top={1560} align="right" inset={90} text="Package" sub="the chip's home" color="#ff6fb5" />
      <Callout from={STACK + 14} to={INTO - 2} top={470} align="left" inset={90} text="Memory" sub="stacked on top" color="#7c6cff" />
    </AbsoluteFill>
  );
};
