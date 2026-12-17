import { AbsoluteFill, interpolate, Interactive, Sequence, useCurrentFrame } from "remotion";
import { easeIn, easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { displayFont } from "../lib/theme";
import { ChipCity, LayerStack } from "../props/Nano";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, ContactShadow } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(6);
const CARVE = Math.round(at(32.58));
const ADD = Math.round(at(33.33));
const REPEAT = Math.round(at(34.23));
const CITY = Math.round(at(36.35)); // "Billions of tiny switches"
const STACKED = Math.round(at(38.19)); // "stacked like a city"

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** "Carve, add a layer, repeat hundreds of times." */
const Layers: React.FC = () => {
  const f = useCurrentFrame();
  const carve = prog(f, CARVE - 2, ADD - 6, easeInOut);
  const beam = f > CARVE - 4 && f < ADD - 4 ? 1 : 0;
  const first = prog(f, ADD, ADD + 12, easeIn);
  const rep = prog(f, REPEAT, CITY - 6, easeIn);
  const layers = first + rep * 27;
  const grow = prog(f, REPEAT - 6, CITY, easeInOut);
  const stackTop = 0.37 + Math.min(layers, 28) * 0.033;
  const a = lerp(0.65, 1.25, prog(f, 0, CITY, easeInOut));
  const r = lerp(1.95, 2.8, grow);
  return (
    <ClaySet bg="#e9e5f7" floor="#ddd7f0" env={0.9} bloom={0.5} threshold={1.6} keyLight={1.2} keyPos={[3, 8, 5]}>
      <CameraRig
        position={[Math.sin(a) * r, lerp(0.95, 1.9, grow), Math.cos(a) * r]}
        target={[0, lerp(0.38, stackTop * 0.55 + 0.1, grow), 0]}
        fov={36}
      />
      <ContactShadow p={[0, 0.002, 0]} s={[1.4, 1.4]} opacity={0.6} />
      <LayerStack carve={carve} layers={layers} beam={beam} />
    </ClaySet>
  );
};

/** "Billions of tiny switches stacked like a city." */
const City: React.FC = () => {
  const f = useCurrentFrame();
  const d = 230 - CITY;
  const fly = prog(f, 0, STACKED - CITY, easeOut);
  const rise = prog(f, STACKED - CITY - 6, d, easeInOut);
  const street = lerp3([0, 0.95, 3.6], [0, 0.8, 1.2], fly);
  const cam = lerp3(street, [2.8, 4.4, 4.6], rise);
  const target = lerp3([0, 0.25, -1.6], [0, 0, -0.6], rise);
  return (
    <ClaySet bg="#1f2747" floor="#1f2747" floorY={-0.05} fog={[3, 9]} env={0.55} bloom={0.6} threshold={1.5} keyLight={1.0} keyPos={[-4, 6, 3]} hemi={0.55} sky="#9db4ff">
      <CameraRig position={cam} target={target} fov={lerp(58, 44, rise)} roll={lerp(0.06, 0, rise)} />
      <directionalLight position={[5, 2, -4]} intensity={0.8} color="#ff9e6b" />
      <ChipCity t={f / 30} />
    </ClaySet>
  );
};

const Counter: React.FC = () => {
  const f = useCurrentFrame();
  const k = prog(f, REPEAT, CITY - 8, easeIn);
  const num = Math.max(1, Math.round(k * 99));
  const label = k >= 1 ? "100s" : String(num);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <Interactive.Div
        name="Layer counter"
        style={{
          position: "absolute",
          top: 450,
          left: 0,
          right: 0,
          textAlign: "center",
          fontFamily: displayFont,
          fontWeight: 700,
          fontSize: 150,
          color: "#ffffff",
          textShadow: "0 6px 0 #6d5bd0, 0 14px 30px rgba(40,30,90,0.45)",
          opacity: interpolate(f, [REPEAT, REPEAT + 6, CITY - 2, CITY], [0, 1, 1, 0], clamp),
          scale: interpolate(f % 4, [0, 3], [1.06, 1], clamp),
        }}
      >
        ×{label}
      </Interactive.Div>
    </AbsoluteFill>
  );
};

export const S07Build: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#e9e5f7" }}>
    <Sequence durationInFrames={CITY} name="Layers">
      <Layers />
    </Sequence>
    <Sequence from={CITY} name="Chip city">
      <City />
    </Sequence>
    <Counter />
    <Callout from={CARVE} to={ADD - 2} top={470} text="Carve" color="#b46cff" />
    <Callout from={ADD} to={REPEAT - 2} top={470} text="Add a layer" color="#f59e0b" />
    <Callout from={STACKED} to={230} top={470} text="Transistors" sub="billions" color="#7cc4ff" />
  </AbsoluteFill>
);
