import { useMemo } from "react";
import { AbsoluteFill, interpolate, Sequence, useCurrentFrame } from "remotion";
import { AdditiveBlending, Color, MeshBasicMaterial, MeshPhysicalMaterial } from "three";
import { EuvMachine } from "../factory/EuvMachine";
import { waferDies } from "../factory/kit";
import { easeIn, easeInOut, easeOut, lerp, lerp3, prog } from "../lib/anim";
import { makeCircuitTex, PrintedWafer } from "../props/WaferBits";
import { CameraRig } from "../three/CameraRig";
import { ClaySet, Sparkle } from "../three/Clay";
import { Callout } from "../ui/Cards";
import { voAt } from "../video/timeline";

const at = voAt(5);
const MAGIC = Math.round(at(26.78)); // "magic trick"
const LIGHT = Math.round(at(27.86)); // "Special light shines"
const STENCIL = Math.round(at(29.0)); // "through a stencil"
const PRINT = Math.round(at(30.25)); // "and prints a circuit map onto the wafer"

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
type V3 = [number, number, number];

const mix = (a: string, b: string, t: number) => "#" + new Color(a).lerp(new Color(b), t).getHexString();

/** "Now the magic trick." The lights go down, the EUV source ignites, the light path lights up. */
const Machine: React.FC = () => {
  const f = useCurrentFrame();
  const dim = prog(f, 8, MAGIC + 6, easeInOut);
  const ignite = f >= MAGIC + 4;
  const beam = ignite ? lerp(0.05, 1, prog(f, LIGHT, STENCIL, easeIn)) : 0;
  const pop = interpolate(f, [MAGIC + 4, MAGIC + 8, MAGIC + 24], [0, 1, 0], clamp);
  const push = prog(f, 0, LIGHT, easeOut);
  const inside = prog(f, LIGHT, STENCIL, easeInOut);
  const cam: V3 = f < LIGHT ? lerp3([3.3, 2.1, 4.8], [1.9, 1.6, 3.0], push) : lerp3([1.05, 1.6, 1.65], [0.6, 1.4, 1.2], inside);
  const target: V3 = f < LIGHT ? [0, 1.15, 0] : lerp3([-0.45, 1.35, -0.15], [0.15, 1.2, 0], inside);
  const bg = mix("#eef0f3", "#1c1533", dim);
  return (
    <ClaySet
      bg={bg}
      floor={mix("#dfe3e9", "#241c40", dim)}
      env={lerp(0.9, 0.35, dim)}
      bloom={lerp(0.5, 0.8, dim)}
      threshold={lerp(1.8, 1.2, dim)}
      keyLight={lerp(1.1, 0.35, dim)}
      hemi={lerp(0.55, 0.25, dim)}
      sky={mix("#ffffff", "#8f7bd6", dim)}
    >
      <CameraRig position={cam} target={target} fov={f < LIGHT ? 40 : 38} />
      <EuvMachine beam={beam} shine={beam} />
      <Sparkle p={[-0.86, 1.2, 0.16]} size={1.1} amount={pop} color="#f0c8ff" />
    </ClaySet>
  );
};

/** Mask -> lens -> wafer: the stencil's pattern is printed die by die. */
const Litho: React.FC = () => {
  const f = useCurrentFrame();
  const p0 = PRINT - STENCIL;
  const printed = prog(f, p0, 206 - STENCIL - 8, easeInOut);
  const n = waferDies.length;
  const done = printed * (n - 1);
  const i = Math.floor(done);
  const fr = done - i;
  const a = waferDies[i];
  const b = waferDies[Math.min(n - 1, i + 1)];
  const S = 1.6; // wafer scale
  const die: V3 = [lerp(a[0], b[0], fr) * S, 0, lerp(a[1], b[1], fr) * S];
  const wafer: V3 = [-die[0], 0.3, -die[2]];
  const top = prog(f, p0 + 10, p0 + 45, easeInOut);
  const cam: V3 = lerp3([1.45, 1.55, 1.75], [wafer[0] + 0.05, 1.12, wafer[2] + 0.66], top);
  const target: V3 = lerp3([0, 1.0, 0], [wafer[0], 0.3, wafer[2]], top);
  const flick = 0.85 + 0.15 * Math.sin(f * 1.7);

  const res = useMemo(() => {
    const tex = makeCircuitTex(12, "#1a1030");
    return {
      mask: new MeshPhysicalMaterial({
        color: "#d8d0ff",
        emissive: "#ffffff",
        emissiveMap: tex,
        emissiveIntensity: 1.4,
        roughness: 0.15,
        metalness: 0.2,
        transparent: true,
        opacity: 0.95,
      }),
      beam: new MeshBasicMaterial({
        color: "#b46cff",
        transparent: true,
        opacity: 0.35,
        blending: AdditiveBlending,
        depthWrite: false,
      }),
      lens: new MeshPhysicalMaterial({ color: "#e9e4ff", roughness: 0.05, transmission: 0.7, thickness: 0.2, clearcoat: 1 }),
    };
  }, []);
  res.beam.opacity = 0.32 * flick;
  return (
    <ClaySet bg="#1c1533" floor="#241c40" floorY={0} env={0.45} bloom={0.6} threshold={1.45} keyLight={0.6} hemi={0.35} sky="#8f7bd6">
      <CameraRig position={cam} target={target} fov={lerp(40, 36, top)} />
      {/* stencil (mask) in its frame */}
      <group position={[0, 1.6, 0]}>
        <mesh material={res.mask}>
          <boxGeometry args={[0.5, 0.012, 0.5]} />
        </mesh>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.6, 0.03, 0.6]} />
          <meshStandardMaterial color="#cfd3dc" metalness={0.6} roughness={0.3} transparent opacity={0.25} />
        </mesh>
      </group>
      {/* light in from above, through the mask, focused by the lens */}
      <mesh position={[0, 1.95, 0]} material={res.beam}>
        <cylinderGeometry args={[0.2, 0.24, 0.7, 48, 1, true]} />
      </mesh>
      <mesh position={[0, 1.3, 0]} material={res.beam}>
        <cylinderGeometry args={[0.24, 0.17, 0.6, 48, 1, true]} />
      </mesh>
      <mesh position={[0, 1.0, 0]} scale={[1, 0.18, 1]} material={res.lens}>
        <sphereGeometry args={[0.24, 48, 24]} />
      </mesh>
      <mesh position={[0, 0.65, 0]} material={res.beam}>
        <cylinderGeometry args={[0.17, 0.02, 0.68, 48, 1, true]} />
      </mesh>
      <pointLight position={[0, 0.42, 0]} color="#c084fc" intensity={0.3 * flick} distance={0.5} />
      {/* the wafer slides under the fixed optics */}
      <group position={wafer} scale={S}>
        <PrintedWafer printed={printed} glow={0.35} />
      </group>
      <mesh position={[wafer[0], 0.28, wafer[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.15 * S + 0.04, 96]} />
        <meshStandardMaterial color="#3b3355" roughness={0.6} />
      </mesh>
    </ClaySet>
  );
};

/** "Special light shines through a stencil and prints a circuit map onto the wafer." */
export const S06Print: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "#1c1533" }}>
    <Sequence durationInFrames={STENCIL} name="EUV machine">
      <Machine />
    </Sequence>
    <Sequence from={STENCIL} name="Mask to wafer">
      <Litho />
    </Sequence>
    <Callout from={LIGHT + 4} to={STENCIL} top={470} text="EUV light" sub="13.5 nm" color="#b46cff" />
    <Callout from={STENCIL + 6} to={PRINT + 10} top={470} text="Stencil" sub="the mask" color="#b46cff" />
    <Callout from={PRINT + 26} to={206} top={470} text="Circuit map" color="#7dd3fc" />
  </AbsoluteFill>
);
