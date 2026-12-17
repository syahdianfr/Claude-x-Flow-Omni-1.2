import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, CylinderGeometry, InstancedMesh, MeshPhysicalMaterial, Object3D } from "three";
import { seeded } from "../lib/anim";

type V3 = [number, number, number];

export const SAND_TINTS = ["#ecd3a3", "#dcb47c", "#c9925a", "#e9cf9f", "#b07a45", "#e8c48e", "#d9a86c", "#f2dcb0"];

/** Rolling dunes, used by the sand field and anything that sits on it. */
export const duneHeight = (x: number, z: number) =>
  Math.sin(x * 0.55) * 0.22 + Math.cos(z * 0.45 + x * 0.25) * 0.18;

/** A macro field of soft clay sand grains covering the dunes. */
export const SandField: React.FC<{ count?: number; w?: number; d?: number; z0?: number; seed?: number }> = ({
  count = 15000,
  w = 10,
  d = 12,
  z0 = 3,
  seed = 7,
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rnd = seeded(seed);
    const o = new Object3D();
    const col = new Color();
    for (let i = 0; i < count; i++) {
      const x = (rnd() - 0.5) * w;
      const z = z0 - rnd() * d;
      const s = 0.025 + rnd() * rnd() * 0.06;
      o.position.set(x, duneHeight(x, z) + rnd() * 0.04, z);
      o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      o.scale.set(s * (0.75 + rnd() * 0.5), s * (0.65 + rnd() * 0.4), s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(SAND_TINTS[Math.floor(rnd() * SAND_TINTS.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, w, d, z0, seed]);
  return (
    <group>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.75} metalness={0} />
      </instancedMesh>
      {/* the dune skin under the grains */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, z0 - d / 2]}>
        <planeGeometry args={[w * 1.6, d * 1.4]} />
        <meshStandardMaterial color="#c99a62" roughness={1} />
      </mesh>
    </group>
  );
};

/** A conical heap of grains (radius r, height h). */
export const SandHeap: React.FC<{ p?: V3; r: number; h: number; count?: number; grain?: number; seed?: number }> = ({
  p = [0, 0, 0],
  r,
  h,
  count = 1800,
  grain = 0.03,
  seed = 3,
}) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const rnd = seeded(seed);
    const o = new Object3D();
    const col = new Color();
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2;
      const q = Math.sqrt(rnd());
      const y = h * (1 - q) * (0.92 + rnd() * 0.08);
      o.position.set(Math.cos(a) * q * r, y, Math.sin(a) * q * r);
      o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
      const s = grain * (0.6 + rnd() * 0.8);
      o.scale.set(s, s * 0.8, s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(SAND_TINTS[Math.floor(rnd() * SAND_TINTS.length)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [count, r, h, grain, seed]);
  return (
    <group position={p}>
      <instancedMesh ref={ref} args={[undefined, undefined, count]}>
        <icosahedronGeometry args={[1, 1]} />
        <meshStandardMaterial roughness={0.75} />
      </instancedMesh>
      <mesh position={[0, h * 0.45, 0]}>
        <coneGeometry args={[r * 0.97, h * 0.9, 48, 1, true]} />
        <meshStandardMaterial color="#d6ac74" roughness={1} />
      </mesh>
    </group>
  );
};

/**
 * Hero quartz crystal (sand is mostly quartz, SiO2): hexagonal prism with
 * a pointed termination, glassy and faintly golden.
 */
export const Quartz: React.FC<{ p?: V3; rot?: V3; scale?: number; glow?: number }> = ({
  p,
  rot,
  scale = 1,
  glow = 0,
}) => {
  const geo = useMemo(() => {
    const prism = new CylinderGeometry(0.5, 0.5, 1.2, 6, 1);
    const tip = new CylinderGeometry(0, 0.5, 0.6, 6, 1);
    tip.translate(0, 0.9, 0);
    const base = new CylinderGeometry(0.5, 0.18, 0.35, 6, 1);
    base.translate(0, -0.775, 0);
    return [prism, tip, base];
  }, []);
  const mat = useMemo(
    () =>
      new MeshPhysicalMaterial({
        color: "#fff1d6",
        roughness: 0.08,
        metalness: 0,
        transmission: 0.55,
        thickness: 0.6,
        ior: 1.54,
        clearcoat: 1,
        flatShading: true,
        emissive: "#ffb347",
      }),
    [],
  );
  mat.emissiveIntensity = glow * 1.4;
  return (
    <group position={p} rotation={rot} scale={scale}>
      {geo.map((g, i) => (
        <mesh key={i} geometry={g} material={mat} />
      ))}
    </group>
  );
};
