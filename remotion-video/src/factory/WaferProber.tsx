import { useMemo } from "react";
import { MeshStandardMaterial } from "three";
import { B, Beam, Button, C, Door, Floor, Foot, Keyboard, M, makeScreen, Monitor, Pipe, SignalTower, V3, Vents, Wafer, waferDies } from "./kit";

/**
 * Wafer prober ("Alat Uji Wafer" in the reference): white base cabinet,
 * aluminium-framed glass enclosure, XY stage with the wafer under a probe
 * head, two load ports in front, signal tower and twin monitors.
 *
 * tested: 0..1 dies tested so far (they turn green / a few red).
 * contact: 0..1 probe touch-down (lowers the head, lights the contact spark).
 */
export const WaferProber: React.FC<{ tested?: number; contact?: number }> = ({ tested = 0.5, contact = 1 }) => {
  const spark = useMemo(
    () => new MeshStandardMaterial({ color: "#fff1c2", emissive: "#ffb020", emissiveIntensity: 6, roughness: 0.4 }),
    [],
  );
  spark.emissiveIntensity = 3 * contact;

  // Stage moves so the die under test sits below the probe.
  const idx = Math.min(waferDies.length - 1, Math.floor(tested * waferDies.length));
  const [dx, dz] = waferDies[idx];
  const chuck: V3 = [0.05 - dx, 0.98, 0.0 - dz];
  const headY = 1.2 - contact * 0.06;

  const frame: [V3, number, "x" | "y" | "z"][] = [
    [[-0.66, 1.22, 0.46], 0.9, "y"],
    [[0.66, 1.22, 0.46], 0.9, "y"],
    [[-0.66, 1.22, -0.46], 0.9, "y"],
    [[0.66, 1.22, -0.46], 0.9, "y"],
    [[0, 1.67, 0.46], 1.36, "x"],
    [[0, 1.67, -0.46], 1.36, "x"],
    [[-0.66, 1.67, 0], 0.96, "z"],
    [[0.66, 1.67, 0], 0.96, "z"],
    [[0, 1.67, 0], 1.36, "x"],
    [[0, 1.2, 0.46], 1.36, "x"],
    [[0.0, 1.22, 0.46], 0.9, "y"],
  ];
  const panes: [V3, V3][] = [
    [[-0.33, 1.44, 0.46], [0.62, 0.44, 0.01]],
    [[0.33, 1.44, 0.46], [0.62, 0.44, 0.01]],
    [[-0.33, 0.98, 0.46], [0.62, 0.42, 0.01]],
    [[-0.66, 1.22, 0], [0.01, 0.88, 0.9]],
    [[0, 1.67, -0.23], [1.3, 0.01, 0.44]],
  ];

  return (
    <group>
      <Floor w={2.4} d={2.0} p={[-0.1, 0, 0.2]} />

      {/* base cabinet */}
      <B s={[1.4, 0.76, 1.0]} r={0.03} p={[0, 0.4, 0]} m={M.white} />
      <Door p={[-0.33, 0.4, 0.505]} w={0.6} h={0.62} handle="right" />
      <Door p={[0.33, 0.4, 0.505]} w={0.6} h={0.62} handle="left" />
      {[-0.62, 0.62].map((x) => [-0.42, 0.42].map((z) => <Foot key={`${x}${z}`} p={[x, 0, z]} />))}
      <Button p={[0.45, 0.68, 0.5]} color="red" estop />
      <Button p={[0.34, 0.68, 0.5]} color="yellow" r={0.012} />

      {/* right service column with signal tower */}
      <B s={[0.16, 1.62, 1.0]} r={0.02} p={[0.78, 0.83, 0]} m={M.white} />
      <Vents p={[0.78, 0.25, 0.505]} w={0.1} n={8} />
      <SignalTower p={[0.78, 1.64, 0.36]} lit={tested >= 1 ? "green" : "amber"} />

      {/* aluminium frame + glass */}
      {frame.map(([p, len, axis], i) => (
        <Beam key={i} p={p} len={len} axis={axis} size={0.04} />
      ))}
      {panes.map(([p, s], i) => (
        <mesh key={i} position={p} material={M.glass}>
          <boxGeometry args={s} />
        </mesh>
      ))}

      {/* XY stage, chuck and wafer */}
      <B s={[0.95, 0.05, 0.75]} p={[0.0, 0.8, -0.02]} m={M.steelDark} />
      <Beam p={[0, 0.84, -0.3]} len={0.85} axis="x" size={0.03} m={M.steel} />
      <Beam p={[0, 0.84, 0.26]} len={0.85} axis="x" size={0.03} m={M.steel} />
      <B s={[0.5, 0.05, 0.7]} p={[chuck[0], 0.88, -0.02]} m={M.steel} />
      <B s={[0.42, 0.04, 0.42]} p={[chuck[0], 0.925, chuck[2]]} m={M.alu} />
      <C r={0.165} h={0.03} p={[chuck[0], 0.955, chuck[2]]} m={M.dark} />
      <Wafer p={[chuck[0], 0.972, chuck[2]]} tested={tested} />

      {/* probe head gantry */}
      <B s={[0.06, 0.5, 0.06]} p={[-0.32, 1.1, -0.36]} m={M.steel} />
      <B s={[0.06, 0.5, 0.06]} p={[0.42, 1.1, -0.36]} m={M.steel} />
      <B s={[0.82, 0.08, 0.1]} p={[0.05, 1.38, -0.36]} m={M.white} />
      <B s={[0.12, 0.22, 0.3]} p={[0.05, 1.34, -0.2]} m={M.white} />
      <group position={[0.05, headY, 0]}>
        <B s={[0.14, 0.18, 0.14]} p={[0, 0.06, -0.02]} m={M.black} />
        <C r={0.09} h={0.02} p={[0, -0.04, 0]} m={M.brass} />
        <C r={0.07} h={0.012} p={[0, -0.055, 0]} m={M.dark} />
        <C r={0.035} h={0.12} p={[0.13, 0.05, 0]} m={M.steel} />
        <C r={0.025} h={0.05} p={[0.13, -0.03, 0]} m={M.dark} />
      </group>
      <mesh position={[0.05, 0.99, 0]} material={spark}>
        <sphereGeometry args={[0.006 + 0.006 * contact, 16, 12]} />
      </mesh>
      {contact > 0.2 ? <pointLight position={[0.05, 1.02, 0.02]} color="#ffb020" intensity={0.25 * contact} distance={0.5} /> : null}
      <Pipe pts={[[0.05, headY + 0.15, -0.02], [0.05, 1.5, -0.02], [0.2, 1.56, -0.2], [0.4, 1.56, -0.4]]} r={0.012} m={M.dark} smooth />
      <Pipe pts={[[0.0, headY + 0.15, -0.05], [-0.05, 1.52, -0.1], [-0.25, 1.55, -0.35]]} r={0.009} m={M.orange} smooth />

      {/* small handling robot (back right) */}
      <group position={[0.45, 0.83, 0.25]}>
        <C r={0.05} h={0.1} p={[0, 0.05, 0]} m={M.white} />
        <B s={[0.18, 0.04, 0.05]} p={[-0.06, 0.12, 0]} rot={[0, 0.5, 0]} m={M.white} />
        <B s={[0.15, 0.035, 0.045]} p={[-0.15, 0.15, 0.06]} rot={[0, -0.6, 0]} m={M.white} />
      </group>

      {/* load ports in front */}
      {[-0.72, -0.28].map((x, i) => (
        <group key={i} position={[x, 0, 0.78]}>
          <B s={[0.4, 0.62, 0.32]} r={0.03} p={[0, 0.31, 0]} m={M.white} />
          <B s={[0.12, 0.08, 0.01]} p={[0, 0.22, 0.165]} m={M.panel} />
          <B s={[0.44, 0.05, 0.4]} r={0.02} p={[0, 0.645, 0]} m={M.panel} />
          <B s={[0.36, 0.02, 0.34]} r={0.01} p={[0, 0.68, 0]} m={M.dark} />
          <Wafer p={[0, 0.695, 0]} scale={0.95} />
          <Foot p={[0.15, 0, 0.12]} />
          <Foot p={[-0.15, 0, 0.12]} />
        </group>
      ))}

      {/* twin monitors on an arm + keyboard tray */}
      <group position={[0.92, 0, 0.42]} rotation={[0, -0.5, 0]}>
        <C r={0.02} h={0.4} p={[0, 1.18, 0]} m={M.steel} />
        <Monitor p={[0.05, 1.47, 0.06]} w={0.36} h={0.24} screen={makeScreen(31, "#22c55e", "map")} />
        <Monitor p={[0.05, 1.18, 0.06]} w={0.36} h={0.24} screen={makeScreen(32, "#38bdf8")} />
        <B s={[0.44, 0.02, 0.2]} p={[0.05, 0.95, 0.18]} m={M.panel} />
        <Keyboard p={[0.03, 0.97, 0.18]} />
      </group>
    </group>
  );
};
