import { useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh, MeshStandardMaterial, Object3D } from "three";
import { canvasTex, rbox, V3 } from "../factory/kit";
import { seeded } from "../lib/anim";
import { makeCircuitTex } from "./WaferBits";

const SOLDER = new MeshStandardMaterial({ color: "#d9dde2", metalness: 0.9, roughness: 0.22 });
const SILICON = new MeshStandardMaterial({ color: "#5d6470", metalness: 0.55, roughness: 0.32 });

/** A grid of little balls (solder bumps or BGA balls) in the XZ plane. */
const BallGrid: React.FC<{ n: number; pitch: number; r: number; y: number; skip?: (i: number, j: number) => boolean }> = ({
  n,
  pitch,
  r,
  y,
  skip,
}) => {
  const ref = useRef<InstancedMesh>(null);
  const cells = useMemo(() => {
    const out: [number, number][] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (!skip?.(i, j)) out.push([i, j]);
    return out;
  }, [n, skip]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    const h = ((n - 1) * pitch) / 2;
    cells.forEach(([i, j], k) => {
      o.position.set(i * pitch - h, y, j * pitch - h);
      o.updateMatrix();
      m.setMatrixAt(k, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [cells, n, pitch, y]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, cells.length]} material={SOLDER}>
      <sphereGeometry args={[r, 10, 8]} />
    </instancedMesh>
  );
};

/**
 * The bare silicon die, 1 = 1 cm (drawn about 1 cm square). The circuit face
 * carries solder bumps; `flip` turns it face down (flip-chip).
 */
export const Die: React.FC<{ p?: V3; flip?: number; spin?: number; size?: number }> = ({
  p = [0, 0, 0],
  flip = 0,
  spin = 0,
  size = 1,
}) => {
  const tex = useMemo(() => makeCircuitTex(7, "#3a3f63"), []);
  return (
    <group position={p} rotation={[Math.PI * flip, spin, 0]} scale={size}>
      <mesh geometry={rbox(1, 0.07, 1, 0.012)} material={SILICON} />
      <mesh position={[0, 0.0352, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.97, 0.97]} />
        <meshStandardMaterial map={tex} roughness={0.35} metalness={0.3} emissiveMap={tex} emissive="#ffffff" emissiveIntensity={0.12} />
      </mesh>
      <BallGrid n={12} pitch={0.075} r={0.022} y={0.042} />
    </group>
  );
};

/** Gold landing pads and fan-out traces on the substrate top. */
const makeSubstrateTex = () =>
  canvasTex(512, 512, (g) => {
    g.fillStyle = "#2f8a57";
    g.fillRect(0, 0, 512, 512);
    const rnd = seeded(11);
    g.strokeStyle = "#e5b65a";
    g.lineCap = "round";
    // traces from the die area out to the edge
    for (let k = 0; k < 90; k++) {
      const side = k % 4;
      const a = (rnd() - 0.5) * 220;
      const [x0, y0] = side === 0 ? [256 + a, 150] : side === 1 ? [362, 256 + a] : side === 2 ? [256 + a, 362] : [150, 256 + a];
      const out = 40 + rnd() * 100;
      const [x1, y1] =
        side === 0 ? [x0 + (rnd() - 0.5) * 60, y0 - out] : side === 1 ? [x0 + out, y0 + (rnd() - 0.5) * 60] : side === 2 ? [x0 + (rnd() - 0.5) * 60, y0 + out] : [x0 - out, y0 + (rnd() - 0.5) * 60];
      g.lineWidth = 2 + rnd() * 2;
      g.globalAlpha = 0.75;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
      g.globalAlpha = 1;
      g.fillStyle = "#f0c46a";
      g.beginPath();
      g.arc(x1, y1, 4, 0, Math.PI * 2);
      g.fill();
    }
    // die landing zone with its pad grid
    g.fillStyle = "#256d45";
    g.fillRect(146, 146, 220, 220);
    g.fillStyle = "#f2c66b";
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 12; j++) {
        g.beginPath();
        g.arc(158 + i * 17.8, 158 + j * 17.8, 5, 0, Math.PI * 2);
        g.fill();
      }
    // corner fiducials
    g.fillStyle = "#f6d999";
    [[24, 24], [488, 24], [24, 488], [488, 488]].forEach(([x, y]) => {
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fill();
    });
  });

/** Package substrate: the die's "home", 2.7 cm square; its rim shows around the moulded body. */
export const Substrate: React.FC<{ p?: V3; glow?: number }> = ({ p = [0, 0, 0], glow = 0 }) => {
  const tex = useMemo(makeSubstrateTex, []);
  return (
    <group position={p}>
      <mesh geometry={rbox(2.7, 0.08, 2.7, 0.02)} position={[0, 0.07, 0]}>
        <meshStandardMaterial color="#2c7f51" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.1105, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.66, 2.66]} />
        <meshStandardMaterial map={tex} roughness={0.45} metalness={0.25} emissive="#ffcf70" emissiveIntensity={0.25 * glow} emissiveMap={tex} />
      </mesh>
    </group>
  );
};
