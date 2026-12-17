import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { easeIn, easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { C } from "../lib/theme";
import { Phone } from "../models/Phone";
import { duneHeight, Quartz, SandField } from "../props/Sand";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, Sparkle } from "../three/Clay";
import { HeroWord } from "../ui/Overlay";
import { voAt } from "../video/timeline";

const at = voAt(0);
const CUT = Math.round(at(2.36)); // "Sand,"

type V3 = [number, number, number];

/** "What's inside your phone's brain?" The phone bursts into its layers and we dive to the chip. */
const PhoneDive: React.FC = () => {
  const f = useCurrentFrame();
  const e = prog(f, 10, 46, easeInOut);
  const tip = prog(f, 6, 40, easeInOut);
  const dive = prog(f, 40, CUT, easeIn);
  const spread = 1.3;
  // SoC on the board, phone lying flat (its +Z becomes world +Y).
  const soc: V3 = [1.45, 0.3, -1.7];
  const wide: V3 = lerp3([4, 1, 27], [26, 24, 30], tip);
  const close: V3 = [2.4, 1.35, 1.2];
  const cam: V3 = [lerp(wide[0], close[0], dive), lerp(wide[1], close[1], Math.pow(dive, 0.6)), lerp(wide[2], close[2], dive)];
  const target = lerp3(lerp3([0, 0, 0], [0, 2, 0], tip), soc, dive);
  return (
    <ClaySet bg="#141626" floor="#1b1e33" floorY={-14} fog={[90, 200]} env={0.85} bloom={0.6} threshold={1.6} keyLight={1.4} hemi={0.35}>
      <CameraRig position={cam} target={target} fov={lerp(38, 26, dive)} />
      <directionalLight position={[-12, 6, -10]} intensity={1.6} color="#9b8cff" />
      <group rotation={[-Math.PI / 2 * tip, 0.3 * (1 - tip) - 0.25 * tip * (1 - dive), 0]}>
        <Phone explode={e} spread={spread} screenOn={1} boardLift={0} />
      </group>
    </ClaySet>
  );
};

/** "Sand, seriously." Match cut from the chip to a glinting quartz grain. */
const SandReveal: React.FC = () => {
  const f = useCurrentFrame();
  const back = prog(f, 22, 62, easeInOut);
  const glint = interpolate(f, [0, 6, 18, 30], [0, 1, 0.45, 0.85], { extrapolateRight: "clamp" });
  const hero: V3 = [0, duneHeight(0, -1) + 0.1, -1];
  return (
    <ClaySet
      bg="#1d1309"
      floor="#3a2612"
      floorY={-0.3}
      fog={[3, 11]}
      env={0.35}
      bloom={0.65}
      threshold={1.4}
      keyLight={2.4}
      keyPos={[-6, 1.8, -4]}
      hemi={0.25}
    >
      <CameraRig
        position={lerp3([0.35, hero[1] + 0.12, -0.15], [0.8, 1.6, 3.4], back)}
        target={lerp3(hero, [0, 0.1, -2.2], back)}
        fov={lerp(32, 40, back)}
      />
      <directionalLight position={[4, 3, 4]} intensity={0.35} color="#6b7cff" />
      <SandField />
      <Quartz p={hero} rot={[0.5, f * 0.015, 0.35]} scale={0.07} glow={0.1 + 0.25 * glint} />
      <pointLight position={[hero[0], hero[1] + 0.15, hero[2] + 0.1]} color={C.gold} intensity={0.25 * glint} distance={0.8} />
      <Sparkle p={[hero[0] + 0.02, hero[1] + 0.06, hero[2] + 0.03]} size={0.14} amount={glint} rot={f * 0.03} />
    </ClaySet>
  );
};

export const S01Hook: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ backgroundColor: "#141626" }}>
      <Sequence durationInFrames={CUT} name="Phone dive">
        <PhoneDive />
      </Sequence>
      <Sequence from={CUT} name="Sand">
        <SandReveal />
      </Sequence>
      {/* flash on the match cut */}
      <AbsoluteFill
        style={{
          backgroundColor: "#fff3d6",
          opacity: interpolate(f, [CUT - 2, CUT, CUT + 5], [0, 0.85, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
            easing: easeOut,
          }),
          pointerEvents: "none",
        }}
      />
      <HeroWord from={CUT + 1} to={134} text="SAND" top={330} size={240} color={C.gold} />
    </AbsoluteFill>
  );
};
