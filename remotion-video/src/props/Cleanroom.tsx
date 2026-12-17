import { useLayoutEffect, useMemo, useRef } from "react";
import { InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Object3D, RepeatWrapping } from "three";
import { EuvMachine } from "../factory/EuvMachine";
import { canvasTex } from "../factory/kit";
import { WaferProber } from "../factory/WaferProber";
import { WaferSaw } from "../factory/WaferSaw";
import { seeded } from "../lib/anim";

const W = 9;
const L = 16;
const H = 4.2;

/** Downward laminar airflow: faint streaks falling from the ceiling filters. */
const Airflow: React.FC<{ t: number; n?: number }> = ({ t, n = 420 }) => {
  const ref = useRef<InstancedMesh>(null);
  const seeds = useMemo(() => {
    const rnd = seeded(41);
    return Array.from({ length: n }, () => [(rnd() - 0.5) * W, -rnd() * L + 3, rnd(), 0.6 + rnd() * 0.6]);
  }, [n]);
  const mat = useMemo(() => new MeshBasicMaterial({ color: "#8fd3ff", transparent: true, opacity: 0.55, depthWrite: false }), []);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    seeds.forEach(([x, z, ph, sp], i) => {
      const y = H - ((t * 0.55 * sp + ph) % 1) * H;
      o.position.set(x, y, z);
      o.scale.set(1, 1, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, mat, n]} frustumCulled={false}>
      <boxGeometry args={[0.012, 0.5, 0.012]} />
    </instancedMesh>
  );
};

/**
 * A cleanroom bay: fan-filter ceiling, perforated raised floor, yellow-lit
 * lithography light, rows of tools facing the aisle, and the downflow that
 * sweeps particles out through the floor.
 */
export const Cleanroom: React.FC<{ t: number; sparkle?: number }> = ({ t }) => {
  const tex = useMemo(() => {
    const floor = canvasTex(256, 256, (g) => {
      g.fillStyle = "#dfe3ea";
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = "#aab2c0";
      for (let y = 8; y < 256; y += 16) for (let x = 8; x < 256; x += 16) g.fillRect(x - 3, y - 3, 6, 6);
      g.strokeStyle = "#b7bcc6";
      g.lineWidth = 4;
      g.strokeRect(0, 0, 256, 256);
    });
    floor.wrapS = floor.wrapT = RepeatWrapping;
    floor.repeat.set(W / 0.6, L / 0.6);
    const ceil = canvasTex(256, 256, (g) => {
      g.fillStyle = "#f7f7f2";
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "#a9adb6";
      g.lineWidth = 16;
      g.strokeRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(180,184,192,0.5)";
      g.lineWidth = 2;
      for (let x = 30; x < 240; x += 12) {
        g.beginPath();
        g.moveTo(x, 20);
        g.lineTo(x, 236);
        g.stroke();
      }
    });
    ceil.wrapS = ceil.wrapT = RepeatWrapping;
    ceil.repeat.set(W / 1.2, L / 1.2);
    return { floor, ceil };
  }, []);
  const mats = useMemo(
    () => ({
      floor: new MeshStandardMaterial({ map: tex.floor, roughness: 0.6, metalness: 0.2 }),
      ceil: new MeshStandardMaterial({ map: tex.ceil, roughness: 0.9, emissiveMap: tex.ceil, emissive: "#fff6cf", emissiveIntensity: 0.55 }),
      wall: new MeshStandardMaterial({ color: "#e6dcb8", roughness: 0.8 }),
      lamp: new MeshStandardMaterial({ color: "#fff2b0", emissive: "#ffe27a", emissiveIntensity: 2.2 }),
    }),
    [tex],
  );
  const zs = [0.5, -3.3, -7.1, -10.9];
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, -L / 2 + 3]} material={mats.floor}>
        <planeGeometry args={[W, L]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, H, -L / 2 + 3]} material={mats.ceil}>
        <planeGeometry args={[W, L]} />
      </mesh>
      {[-W / 2, W / 2].map((x) => (
        <mesh key={x} position={[x, H / 2, -L / 2 + 3]} rotation={[0, x < 0 ? Math.PI / 2 : -Math.PI / 2, 0]} material={mats.wall}>
          <planeGeometry args={[L, H]} />
        </mesh>
      ))}
      <mesh position={[0, H / 2, -L + 3]} material={mats.wall}>
        <planeGeometry args={[W, H]} />
      </mesh>
      {/* yellow light strips down the aisle */}
      {zs.map((z) => (
        <mesh key={z} position={[0, H - 0.03, z - 1.2]} material={mats.lamp}>
          <boxGeometry args={[0.18, 0.04, 2.2]} />
        </mesh>
      ))}
      {/* rows of tools facing the aisle */}
      {zs.map((z, i) => (
        <group key={i}>
          <group position={[-2.75, 0, z - 1.0]} rotation={[0, Math.PI / 2, 0]} scale={0.95}>
            {i % 2 === 0 ? <EuvMachine beam={1} shine={0.6} /> : <WaferProber tested={0.6} />}
          </group>
          <group position={[2.75, 0, z - 1.0]} rotation={[0, -Math.PI / 2, 0]} scale={0.95}>
            {i % 2 === 0 ? <WaferProber tested={0.4} /> : <WaferSaw wireCut={0.6} dice={0.5} t={t} />}
          </group>
        </group>
      ))}
      <Airflow t={t} />
    </group>
  );
};
