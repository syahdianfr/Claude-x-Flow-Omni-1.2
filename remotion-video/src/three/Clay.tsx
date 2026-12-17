import { useMemo } from "react";
import { AdditiveBlending, CanvasTexture, Color, SRGBColorSpace, SpriteMaterial } from "three";
import { Stage } from "./Stage";

type V3 = [number, number, number];

let shadowTex: CanvasTexture | null = null;
const getShadowTex = () => {
  if (shadowTex) return shadowTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(0,0,0,0.55)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.28)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  shadowTex = new CanvasTexture(c);
  return shadowTex;
};

/** Soft blob shadow on the floor: the cheap "clay diorama" contact shadow. */
export const ContactShadow: React.FC<{ p?: V3; s: [number, number]; opacity?: number }> = ({
  p = [0, 0.001, 0],
  s,
  opacity = 1,
}) => (
  <mesh position={p} rotation={[-Math.PI / 2, 0, 0]} scale={[s[0], s[1], 1]} renderOrder={1}>
    <planeGeometry args={[1, 1]} />
    <meshBasicMaterial map={getShadowTex()} transparent opacity={opacity} depthWrite={false} />
  </mesh>
);

let starTex: CanvasTexture | null = null;
const getStarTex = () => {
  if (starTex) return starTex;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const glow = g.createRadialGradient(128, 128, 0, 128, 128, 70);
  glow.addColorStop(0, "rgba(255,255,255,1)");
  glow.addColorStop(0.25, "rgba(255,255,255,0.45)");
  glow.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = glow;
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#ffffff";
  // four-point star
  g.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4;
    const r = k % 2 === 0 ? 124 : 10;
    g.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
  starTex = new CanvasTexture(c);
  starTex.colorSpace = SRGBColorSpace;
  return starTex;
};

/** Camera-facing glint (sprite) whose HDR colour feeds the bloom. */
export const Sparkle: React.FC<{ p: V3; size: number; amount: number; color?: string; rot?: number }> = ({
  p,
  size,
  amount,
  color = "#fff3cf",
  rot = 0,
}) => {
  const mat = useMemo(
    () => new SpriteMaterial({ map: getStarTex(), transparent: true, depthWrite: false, blending: AdditiveBlending, fog: false }),
    [],
  );
  mat.color.copy(new Color(color).multiplyScalar(1 + 3 * amount));
  mat.opacity = Math.min(1, amount * 1.5);
  mat.rotation = rot;
  if (amount <= 0.001) return null;
  return <sprite position={p} scale={[size * amount, size * amount, 1]} material={mat} />;
};

/**
 * A clay diorama set: Stage + soft sky/ground light + key light + a floor
 * that fades into the background colour, so there is no visible horizon.
 */
export const ClaySet: React.FC<{
  bg: string;
  floor?: string;
  floorY?: number;
  fog?: [number, number];
  env?: number;
  envRotation?: number;
  bloom?: number;
  threshold?: number;
  keyLight?: number;
  keyPos?: V3;
  hemi?: number;
  sky?: string;
  exposure?: number;
  noFloor?: boolean;
  children: React.ReactNode;
}> = ({
  bg,
  floor,
  floorY = 0,
  fog = [12, 40],
  env = 0.9,
  envRotation = 0,
  bloom = 0.5,
  threshold = 1.6,
  keyLight = 1.2,
  keyPos = [4, 9, 6],
  hemi = 0.55,
  sky = "#ffffff",
  exposure = 1,
  noFloor,
  children,
}) => (
  <Stage
    background={bg}
    fog={[bg, fog[0], fog[1]]}
    envIntensity={env}
    envRotation={envRotation}
    bloom={bloom}
    bloomThreshold={threshold}
    bloomRadius={0.45}
    exposure={exposure}
  >
    <hemisphereLight args={[sky, floor ?? bg, hemi]} />
    <directionalLight position={keyPos} intensity={keyLight} />
    {noFloor ? null : (
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, floorY, 0]}>
        <circleGeometry args={[80, 64]} />
        <meshStandardMaterial color={floor ?? bg} roughness={0.95} />
      </mesh>
    )}
    {children}
  </Stage>
);
