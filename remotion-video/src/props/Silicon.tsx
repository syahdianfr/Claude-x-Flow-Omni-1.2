import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  IcosahedronGeometry,
  InstancedMesh,
  LatheGeometry,
  MeshStandardMaterial,
  Object3D,
  Vector2,
  Vector3,
} from "three";
import { seeded } from "../lib/anim";
import { SAND_TINTS } from "./Sand";

type V3 = [number, number, number];

/** Clay crucible on a heater puck. Inner floor at y = 0.08, rim at y = 0.5. */
export const Crucible: React.FC<{ heat: number }> = ({ heat }) => {
  const geo = useMemo(() => {
    const pts = [
      [0.0001, 0],
      [0.38, 0],
      [0.46, 0.06],
      [0.5, 0.22],
      [0.52, 0.48],
      [0.55, 0.5],
      [0.5, 0.52],
      [0.46, 0.48],
      [0.44, 0.24],
      [0.38, 0.1],
      [0.0001, 0.08],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(pts, 72);
  }, []);
  const coil = useMemo(
    () => new MeshStandardMaterial({ color: "#ff9a4a", emissive: "#ff5a12", roughness: 0.5 }),
    [],
  );
  coil.emissiveIntensity = 0.2 + 2.6 * heat;
  return (
    <group>
      {/* heater puck with glowing coil ring */}
      <mesh position={[0, -0.12, 0]}>
        <cylinderGeometry args={[0.72, 0.78, 0.24, 64]} />
        <meshStandardMaterial color="#5a6170" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.005, 0]} rotation={[Math.PI / 2, 0, 0]} material={coil}>
        <torusGeometry args={[0.62, 0.035, 16, 72]} />
      </mesh>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#f4efe6" roughness={0.55} />
      </mesh>
    </group>
  );
};

/**
 * What is in the crucible: a sand heap that slumps into a glowing melt,
 * which then cools to silvery silicon. fill 0..1 heap growth while pouring,
 * melt 0..1 sand -> liquid, cool 0..1 liquid -> silicon.
 */
export const CrucibleFill: React.FC<{ fill: number; melt: number; cool: number; t: number }> = ({
  fill,
  melt,
  cool,
  t,
}) => {
  const mat = useMemo(() => new MeshStandardMaterial({ roughness: 0.5 }), []);
  const sand = new Color("#d6ac74");
  const hot = new Color("#ff8a2a");
  const si = new Color("#aab3c0");
  mat.color.copy(sand).lerp(hot, melt).lerp(si, cool);
  mat.emissive.set("#ff4d00");
  mat.emissiveIntensity = 1.1 * melt * (1 - cool);
  mat.metalness = 0.85 * cool;
  mat.roughness = 0.5 - 0.35 * Math.max(melt, cool);
  const heapH = 0.32 * fill * (1 - melt);
  const level = 0.1 + 0.18 * fill;
  return (
    <group>
      {/* liquid / heap body */}
      <mesh position={[0, level, 0]} material={mat}>
        <cylinderGeometry args={[0.43, 0.38, 0.04 + level - 0.1, 64]} />
      </mesh>
      {heapH > 0.005 ? (
        <mesh position={[0, level + heapH / 2, 0]} material={mat}>
          <coneGeometry args={[0.42, heapH, 48]} />
        </mesh>
      ) : null}
      {/* ripples while molten */}
      {melt > 0.6 && cool < 0.9
        ? [0, 1, 2].map((k) => {
            const ph = (t * 0.9 + k / 3) % 1;
            return (
              <mesh key={k} position={[0, level + 0.022, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.05 + ph * 0.36}>
                <torusGeometry args={[1, 0.035, 8, 48]} />
                <meshStandardMaterial
                  color="#ffd29a"
                  emissive="#ff8a2a"
                  emissiveIntensity={1.6 * (1 - ph) * (1 - cool)}
                  transparent
                  opacity={(1 - ph) * (1 - cool)}
                />
              </mesh>
            );
          })
        : null}
    </group>
  );
};

/** A stream of sand grains falling from `from` down to height `floor`. */
export const SandPour: React.FC<{ frame: number; start: number; end: number; from: V3; floor: number; n?: number }> = ({
  frame,
  start,
  end,
  from,
  floor,
  n = 260,
}) => {
  const ref = useRef<InstancedMesh>(null);
  const jit = useMemo(() => {
    const rnd = seeded(11);
    return Array.from({ length: n }, () => [rnd() - 0.5, rnd() - 0.5, rnd(), Math.floor(rnd() * SAND_TINTS.length)]);
  }, [n]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const col = new Color();
    const span = end - start;
    jit.forEach(([jx, jz, js, tint], i) => {
      const born = start + (i / n) * span;
      const age = (frame - born) / 30;
      const y = from[1] - 4.9 * age * age;
      const alive = age >= 0 && y > floor;
      const spread = 0.03 + Math.max(0, age) * 0.12;
      o.position.set(from[0] + jx * spread, y, from[2] + jz * spread);
      o.rotation.set(i, i * 2, age * 6);
      o.scale.setScalar(alive ? 0.018 + js * 0.02 : 0.00001);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set(SAND_TINTS[tint]));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial roughness={0.7} />
    </instancedMesh>
  );
};

/** Dark impurity specks that hop out of the melt and vanish (0..1). */
export const Impurities: React.FC<{ t: number; y: number; n?: number }> = ({ t, y, n = 26 }) => {
  const parts = useMemo(() => {
    const rnd = seeded(23);
    return Array.from({ length: n }, () => ({
      a: rnd() * Math.PI * 2,
      r: 0.05 + rnd() * 0.33,
      delay: rnd() * 0.5,
      h: 0.4 + rnd() * 0.6,
      s: 0.018 + rnd() * 0.022,
    }));
  }, [n]);
  return (
    <group>
      {parts.map((p, i) => {
        const k = Math.min(1, Math.max(0, (t - p.delay) / 0.45));
        if (k <= 0 || k >= 1) return null;
        const out = 1 + k * 0.6;
        return (
          <mesh
            key={i}
            position={[Math.cos(p.a) * p.r * out, y + p.h * Math.sin(k * Math.PI * 0.8), Math.sin(p.a) * p.r * out]}
            scale={p.s * (1 - k * k)}
          >
            <icosahedronGeometry args={[1, 1]} />
            <meshStandardMaterial color="#3b2d25" roughness={0.8} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Lumpy, shiny polysilicon chunks (the purified silicon). */
export const PolySilicon: React.FC<{ p?: V3; rise: number; spin: number }> = ({ p, rise, spin }) => {
  const chunks = useMemo(() => {
    const rnd = seeded(31);
    const mat = new MeshStandardMaterial({ color: "#9aa4b2", metalness: 0.9, roughness: 0.28 });
    return Array.from({ length: 9 }, (_, i) => {
      const g = new IcosahedronGeometry(1, 3);
      const pos = g.attributes.position;
      const v = new Vector3();
      const f1 = 2 + rnd() * 2;
      const f2 = 4 + rnd() * 3;
      for (let k = 0; k < pos.count; k++) {
        v.fromBufferAttribute(pos, k);
        const n = 1 + 0.16 * Math.sin(v.x * f1 + i) * Math.cos(v.y * f2) + 0.08 * Math.sin(v.z * f2 * 1.7 + i);
        v.multiplyScalar(n);
        pos.setXYZ(k, v.x, v.y * 0.85, v.z);
      }
      g.computeVertexNormals();
      const a = (i / 9) * Math.PI * 2 + rnd() * 0.4;
      const r = i === 0 ? 0 : 0.16 + rnd() * 0.12;
      return {
        g,
        mat,
        pos: [Math.cos(a) * r, (i === 0 ? 0.12 : rnd() * 0.1) as number, Math.sin(a) * r] as V3,
        s: i === 0 ? 0.13 : 0.07 + rnd() * 0.05,
        rot: [rnd() * 6, rnd() * 6, rnd() * 6] as V3,
        delay: i === 0 ? 0 : 0.1 + rnd() * 0.35,
      };
    });
  }, []);
  return (
    <group position={p} rotation={[0, spin, 0]}>
      {chunks.map((c, i) => {
        const k = Math.min(1, Math.max(0, (rise - c.delay) / (1 - c.delay)));
        const pop = k < 1 ? Math.sin(k * Math.PI * 0.5) * (1 + 0.15 * Math.sin(k * Math.PI)) : 1;
        if (k <= 0) return null;
        return (
          <mesh key={i} geometry={c.g} material={c.mat} position={c.pos} rotation={c.rot} scale={c.s * pop} />
        );
      })}
    </group>
  );
};
