import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { easeInOut, lerp, lerp3, prog } from "../lib/anim";
import { displayFont } from "../lib/theme";
import { Phone } from "../models/Phone";
import { useFeedTexture } from "../props/Feed";
import { Quartz, SandHeap } from "../props/Sand";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, Sparkle } from "../three/Clay";
import { voAt } from "../video/timeline";

const at = voAt(9);
const SCROLLING = Math.round(at(50.1)); // "So next time you're scrolling"
const THANKS = Math.round(at(51.78)); // "say thanks to the sand"
const SAND = Math.round(at(52.55));
const TITLE = Math.round(at(53.1));

type V3 = [number, number, number];

/** Phone (1 = 1 cm) standing in a little sand dune, the feed scrolling on its screen. */
const Outro: React.FC = () => {
  const f = useCurrentFrame();
  const fling = prog(f, SCROLLING - 2, SCROLLING + 40, easeInOut);
  const scroll = 1500 * fling + 4 * Math.max(0, f - SCROLLING - 40);
  const feed = useFeedTexture(scroll);
  const back = prog(f, THANKS - 14, SAND + 8, easeInOut);
  const glint = interpolate(f, [SAND - 4, SAND + 4, SAND + 20, TITLE + 30], [0, 1, 0.5, 0.8], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const orbit = 0.12 * Math.sin(f * 0.02) + 0.22 * back;
  const r = lerp(27, 46, back);
  const cam: V3 = [Math.sin(orbit) * r, lerp(0.6, 4.5, back), Math.cos(orbit) * r];
  const quartz: V3 = [5.0, -8.6, 4.5];
  return (
    <ClaySet bg="#f6e6db" floor="#ecd2bd" floorY={-11.5} fog={[70, 160]} env={0.85} bloom={0.5} threshold={2.4} keyLight={1.35} keyPos={[-6, 10, 8]} hemi={0.55}>
      <CameraRig position={cam} target={lerp3([0, 0.4, 0], [0, 2.0, 0], back)} fov={36} />
      <group rotation={[0, 0.16 * Math.sin(f * 0.025) - 0.1 * back, 0]}>
        <Phone screenOn={2.1} screenMap={feed} />
      </group>
      <SandHeap p={[0, -11.4, 0]} r={16} h={3.3} count={22000} grain={0.17} seed={9} />
      <Quartz p={quartz} rot={[0.35, f * 0.012, -0.3]} scale={1.6} glow={0.15 + 0.4 * glint} />
      <pointLight position={[quartz[0], quartz[1] + 1.2, quartz[2] + 1]} color="#ffc861" intensity={2.5 * glint} distance={8} />
      <Sparkle p={[quartz[0] + 0.3, quartz[1] + 1.5, quartz[2] + 0.6]} size={4} amount={glint} rot={f * 0.03} />
    </ClaySet>
  );
};

const Word: React.FC<{ text: string; delay: number; color: string }> = ({ text, delay, color }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - delay, fps, config: { damping: 13, stiffness: 140 } });
  return (
    <span
      style={{
        display: "inline-block",
        color,
        opacity: interpolate(s, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
        transform: `translateY(${(1 - s) * 40}px) scale(${0.8 + 0.2 * s})`,
        margin: "0 14px",
      }}
    >
      {text}
    </span>
  );
};

export const S10Outro: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#f6e6db" }}>
    <Outro />
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 210,
          left: 40,
          right: 40,
          textAlign: "center",
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 112,
          lineHeight: 1.08,
          textShadow: "0 4px 24px rgba(255,255,255,0.7)",
        }}
      >
        <div>
          <Word text="From" delay={TITLE} color="#2b2140" />
          <Word text="sand" delay={TITLE + 4} color="#e0862b" />
        </div>
        <div>
          <Word text="to" delay={TITLE + 9} color="#2b2140" />
          <Word text="smartphone" delay={TITLE + 13} color="#2b2140" />
        </div>
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);
