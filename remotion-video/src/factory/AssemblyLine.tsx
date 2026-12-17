import { useMemo } from "react";
import { MeshStandardMaterial } from "three";
import { B, Beam, Button, C, Floor, Foot, M, makeScreen, Monitor, Pipe, Ray, SignalTower, V3 } from "./kit";

/** 6-axis collaborative robot arm. Angles in radians; `children` ride in the gripper. */
export const Cobot: React.FC<{
  p: V3;
  j1?: number;
  j2?: number;
  j3?: number;
  j4?: number;
  j5?: number;
  grip?: number;
  children?: React.ReactNode;
}> = ({ p, j1 = 0, j2 = 0.5, j3 = 1.4, j4 = 0.9, j5 = 0, grip = 0.5, children }) => {
  const L1 = 0.34;
  const L2 = 0.3;
  return (
    <group position={p} rotation={[0, j1, 0]}>
      <C r={0.085} h={0.04} p={[0, 0.02, 0]} m={M.steelDark} />
      <C r={0.07} h={0.12} p={[0, 0.1, 0]} m={M.white} />
      <C r={0.072} h={0.02} p={[0, 0.17, 0]} m={M.dark} />
      <group position={[0, 0.2, 0]} rotation={[0, 0, j2]}>
        <C r={0.065} h={0.13} axis="z" m={M.white} />
        <C r={0.04} h={0.135} axis="z" m={M.steel} />
        <B s={[0.085, L1, 0.085]} r={0.04} p={[0, L1 / 2, 0.02]} m={M.steel} />
        <group position={[0, L1, 0]} rotation={[0, 0, j3]}>
          <C r={0.055} h={0.13} axis="z" m={M.white} />
          <C r={0.032} h={0.135} axis="z" m={M.steel} />
          <B s={[0.07, L2, 0.07]} r={0.034} p={[0, L2 / 2, -0.02]} m={M.steel} />
          <group position={[0, L2, -0.02]} rotation={[0, 0, j4]}>
            <C r={0.042} h={0.1} axis="z" m={M.white} />
            <C r={0.035} h={0.08} p={[0, 0.06, 0]} m={M.steel} />
            <group position={[0, 0.11, 0]} rotation={[0, j5, 0]}>
              <C r={0.04} h={0.02} m={M.dark} />
              <B s={[0.1, 0.03, 0.05]} p={[0, 0.025, 0]} m={M.steelDark} />
              {[-1, 1].map((sx) => (
                <B key={sx} s={[0.015, 0.06, 0.035]} p={[sx * (0.012 + 0.03 * grip), 0.065, 0]} m={M.dark} />
              ))}
              <group position={[0, 0.1, 0]}>{children}</group>
            </group>
          </group>
        </group>
      </group>
    </group>
  );
};

/**
 * Automated assembly cell (the reference with conveyor, bowl feeder, XYZ
 * gantry, cobot, vision camera, control cabinet, valve bank).
 *
 * belt: conveyor travel (metres). gantryX: carriage X (-0.5..0.5).
 * gantryZ: Z-axis drop 0..1. arm: cobot joint angles. held: node in gripper.
 */
export const AssemblyLine: React.FC<{
  belt?: number;
  gantryX?: number;
  gantryZ?: number;
  arm?: { j1?: number; j2?: number; j3?: number; j4?: number; j5?: number; grip?: number };
  held?: React.ReactNode;
  tower?: "red" | "amber" | "green";
}> = ({ belt = 0, gantryX = 0, gantryZ = 0.3, arm = {}, held, tower = "green" }) => {
  const mats = useMemo(
    () => ({
      ring: new MeshStandardMaterial({ color: "#ffffff", emissive: "#e8f4ff", emissiveIntensity: 3 }),
      laser: new MeshStandardMaterial({ color: "#ff6b6b", emissive: "#ff2a2a", emissiveIntensity: 6 }),
      bowl: new MeshStandardMaterial({ color: "#c9cdd2", metalness: 0.8, roughness: 0.28, side: 2 }),
    }),
    [],
  );

  const legs: V3[] = [
    [-1.1, 0, 0.55],
    [0, 0, 0.55],
    [1.1, 0, 0.55],
    [-1.1, 0, -0.5],
    [1.1, 0, -0.5],
  ];
  const conveyorZ = 0.45;
  const beltY = 0.95;
  const slatPitch = 0.045;
  const slatN = 46;
  const shift = ((belt % slatPitch) + slatPitch) % slatPitch;
  const palletPitch = 0.36;
  const palletShift = ((belt % palletPitch) + palletPitch) % palletPitch;

  // Drag chain: fixed at mid-beam, U-bend, upper run to the carriage.
  const chain = useMemo(() => {
    const x0 = 0.1;
    const xc = -0.15 + gantryX;
    const xb = Math.min(x0, xc) - 0.12;
    const R = 0.06;
    const y0 = 1.95;
    const pts: { x: number; y: number; a: number }[] = [];
    for (let x = x0; x > xb; x -= 0.04) pts.push({ x, y: y0, a: 0 });
    for (let k = 0; k <= 4; k++) {
      const a = Math.PI / 2 + (k / 4) * Math.PI;
      pts.push({ x: xb + Math.cos(a) * R, y: y0 + R + Math.sin(a) * R * -1, a: a - Math.PI / 2 });
    }
    for (let x = xb + 0.04; x < xc; x += 0.04) pts.push({ x, y: y0 + 2 * R, a: 0 });
    return pts;
  }, [gantryX]);

  return (
    <group>
      <Floor w={2.9} d={1.9} p={[0.05, 0, 0.05]} />

      {/* extrusion frame + yellow corner brackets */}
      {legs.map(([x, , z], i) => (
        <group key={i}>
          <Beam p={[x, 0.45, z]} len={0.84} axis="y" size={0.06} />
          <Foot p={[x, 0, z]} />
        </group>
      ))}
      {[0.12, 0.84].map((y) => (
        <group key={y}>
          <Beam p={[0, y, 0.55]} len={2.14} axis="x" size={0.06} />
          <Beam p={[0, y, -0.5]} len={2.14} axis="x" size={0.06} />
          <Beam p={[-1.1, y, 0.025]} len={0.99} axis="z" size={0.06} />
          <Beam p={[1.1, y, 0.025]} len={0.99} axis="z" size={0.06} />
        </group>
      ))}
      {[-1.1, 0, 1.1].map((x) =>
        [0.12, 0.84].map((y) =>
          [-1, 1].map((sx) =>
            x + sx * 0.07 > -1.15 && x + sx * 0.07 < 1.15 ? (
              <group key={`${x}${y}${sx}`} position={[x + sx * 0.075, y + (y < 0.5 ? 0.075 : -0.075), 0.585]}>
                <B s={[0.09, 0.09, 0.012]} r={0.006} m={M.yellow} />
                <C r={0.008} h={0.016} axis="z" p={[sx * -0.02, 0.02, 0.006]} m={M.steelDark} />
              </group>
            ) : null,
          ),
        ),
      )}
      <B s={[2.2, 0.03, 0.85]} p={[0, 0.88, -0.08]} m={M.steel} />

      {/* lower front: valve bank and air-prep unit on a panel */}
      <B s={[1.0, 0.62, 0.02]} p={[0.55, 0.48, 0.54]} m={M.panel} />
      <group position={[0.35, 0.5, 0.57]}>
        <B s={[0.34, 0.05, 0.05]} p={[0, 0, 0]} m={M.steel} />
        {[-0.1, 0, 0.1].map((x) => (
          <group key={x} position={[x, 0.07, 0]}>
            <B s={[0.07, 0.1, 0.05]} m={M.white} />
            <B s={[0.05, 0.05, 0.04]} p={[0, 0.07, 0]} m={M.black} />
            <C r={0.01} h={0.04} axis="z" p={[0, -0.02, 0.04]} m={M.brass} />
          </group>
        ))}
        <C r={0.012} h={0.06} axis="x" p={[-0.2, 0, 0]} m={M.brass} />
      </group>
      <group position={[0.78, 0.42, 0.58]}>
        {[0, 0.09].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <B s={[0.06, 0.06, 0.05]} m={M.white} />
            <C r={0.022} h={0.1} p={[0, -0.08, 0]} m={M.glass} />
            <C r={0.018} h={0.03} p={[0, -0.14, 0]} m={M.steel} />
          </group>
        ))}
        <C r={0.03} h={0.015} axis="z" p={[0.0, 0.08, 0.0]} m={M.white} />
        <C r={0.025} h={0.017} axis="z" p={[0.0, 0.08, 0.001]} m={M.dark} />
        <C r={0.012} h={0.05} axis="x" p={[-0.06, 0, 0]} m={M.brass} />
        <C r={0.012} h={0.05} axis="x" p={[0.15, 0, 0]} m={M.brass} />
      </group>
      <Pipe pts={[[0.15, 0.5, 0.58], [0.05, 0.5, 0.58], [0.05, 0.25, 0.58], [0.4, 0.22, 0.58]]} r={0.008} m={M.blue} smooth />
      <Pipe pts={[[0.45, 0.6, 0.6], [0.45, 0.75, 0.6], [0.55, 0.83, 0.5]]} r={0.008} m={M.blue} smooth />
      <Pipe pts={[[0.95, 0.42, 0.6], [1.02, 0.42, 0.6], [1.02, 0.8, 0.55]]} r={0.008} m={M.blue} smooth />

      {/* conveyor */}
      <group position={[0, 0, conveyorZ]}>
        <Beam p={[0, beltY - 0.03, -0.1]} len={2.1} axis="x" size={0.05} />
        <Beam p={[0, beltY - 0.03, 0.1]} len={2.1} axis="x" size={0.05} />
        <B s={[2.08, 0.012, 0.012]} p={[0, beltY + 0.006, -0.1]} m={M.green} />
        {Array.from({ length: slatN }, (_, i) => {
          const x = -1.02 + i * slatPitch + shift;
          return x > 1.03 ? null : <B key={i} s={[0.04, 0.012, 0.16]} r={0.004} p={[x, beltY, 0]} m={M.dark} />;
        })}
        {Array.from({ length: 20 }, (_, i) => (
          <B key={`r${i}`} s={[0.04, 0.012, 0.16]} r={0.004} p={[-1 + i * 0.105, beltY - 0.09, 0]} m={M.dark} />
        ))}
        {[-1.05, 1.05].map((x) => (
          <group key={x}>
            <C r={0.045} h={0.18} axis="z" p={[x, beltY - 0.045, 0]} m={M.steel} />
            <B s={[0.12, 0.12, 0.1]} r={0.02} p={[x + (x < 0 ? -0.06 : 0.06), beltY - 0.12, 0.16]} m={M.steelDark} />
            <C r={0.05} h={0.16} p={[x + (x < 0 ? -0.06 : 0.06), beltY - 0.26, 0.16]} m={M.steel} />
          </group>
        ))}
        {Array.from({ length: 6 }, (_, i) => {
          const x = -1.0 + i * palletPitch + palletShift;
          return x > 1.0 ? null : (
            <group key={`p${i}`} position={[x, beltY + 0.02, 0]}>
              <B s={[0.13, 0.03, 0.13]} r={0.008} m={M.steel} />
              <B s={[0.06, 0.03, 0.06]} r={0.008} p={[0, 0.03, 0]} m={M.alu} />
            </group>
          );
        })}
        {[-0.6, 0.55].map((x) => (
          <group key={x} position={[x, beltY + 0.05, -0.13]}>
            <B s={[0.04, 0.06, 0.03]} m={M.black} />
            <C r={0.008} h={0.05} axis="z" p={[0, 0, 0.03]} m={M.brass} />
          </group>
        ))}
      </group>

      {/* vibratory bowl feeder on its stand, with the chute */}
      <group position={[-0.72, 0.9, -0.2]}>
        {[
          [-0.14, -0.14],
          [0.14, -0.14],
          [-0.14, 0.14],
          [0.14, 0.14],
        ].map(([x, z], i) => (
          <Beam key={i} p={[x, 0.15, z]} len={0.3} axis="y" size={0.035} />
        ))}
        <B s={[0.36, 0.03, 0.36]} p={[0, 0.31, 0]} m={M.steel} />
        <C r={0.15} h={0.12} p={[0, 0.39, 0]} m={M.steelDark} />
        <C r={0.16} h={0.02} p={[0, 0.46, 0]} m={M.dark} />
        <mesh position={[0, 0.53, 0]} material={mats.bowl}>
          <cylinderGeometry args={[0.24, 0.19, 0.12, 48, 1, true]} />
        </mesh>
        <C r={0.19} h={0.012} p={[0, 0.475, 0]} m={M.steel} />
        <C r={0.04} h={0.08} p={[0, 0.51, 0]} m={M.steel} />
        <Pipe
          pts={Array.from({ length: 30 }, (_, i) => {
            const a = (i / 30) * Math.PI * 3.6;
            const r = 0.17 + (i / 30) * 0.05;
            return [Math.cos(a) * r, 0.49 + (i / 30) * 0.1, Math.sin(a) * r] as V3;
          })}
          r={0.006}
          smooth
        />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 3.2 + 0.2;
          const r = 0.17 + (i / 10) * 0.045;
          return <C key={i} r={0.014} h={0.016} p={[Math.cos(a) * r, 0.5 + (i / 10) * 0.09, Math.sin(a) * r]} m={M.steel} />;
        })}
      </group>
      <group position={[-0.4, 1.33, -0.12]} rotation={[0, -0.35, -0.42]}>
        <B s={[0.5, 0.012, 0.07]} m={M.steel} />
        <B s={[0.5, 0.03, 0.006]} p={[0, 0.012, 0.035]} m={M.steel} />
        <B s={[0.5, 0.03, 0.006]} p={[0, 0.012, -0.035]} m={M.steel} />
        {[-0.15, -0.05, 0.05, 0.15].map((x) => (
          <C key={x} r={0.013} h={0.014} p={[x, 0.014, 0]} m={M.steelDark} />
        ))}
      </group>

      {/* workstation fixtures: pneumatic press + clamp */}
      <group position={[-0.12, 0.9, 0.05]}>
        <B s={[0.24, 0.05, 0.2]} m={M.steelDark} />
        <Beam p={[-0.09, 0.15, -0.06]} len={0.25} axis="y" size={0.03} m={M.steel} />
        <Beam p={[0.09, 0.15, -0.06]} len={0.25} axis="y" size={0.03} m={M.steel} />
        <B s={[0.24, 0.04, 0.1]} p={[0, 0.29, -0.04]} m={M.steel} />
        <C r={0.03} h={0.12} p={[0, 0.36, -0.04]} m={M.alu} />
        <B s={[0.1, 0.06, 0.1]} p={[0, 0.06, 0.02]} m={M.alu} />
      </group>
      <group position={[0.15, 0.93, 0.15]}>
        <B s={[0.16, 0.06, 0.06]} m={M.steel} />
        <B s={[0.1, 0.035, 0.04]} p={[0.11, 0, 0]} m={M.yellow} />
        <C r={0.01} h={0.1} axis="x" p={[0.2, 0, 0]} m={M.steel} />
      </group>

      {/* XYZ gantry with drag chain */}
      {[-0.62, 0.2].map((x) => (
        <group key={x}>
          <Beam p={[x, 1.37, -0.38]} len={0.95} axis="y" size={0.08} />
          <B s={[0.16, 0.12, 0.012]} p={[x, 1.02, -0.33]} m={M.steel} />
        </group>
      ))}
      <Beam p={[0.05, 1.88, -0.38]} len={1.5} axis="x" size={0.08} />
      <Beam p={[0.8, 1.88, -0.05]} len={0.65} axis="z" size={0.06} />
      <Beam p={[0.8, 1.88 - 0.4, 0.28]} len={0.8} axis="y" size={0.05} />
      <B s={[0.1, 0.08, 0.06]} p={[-0.72, 1.88, -0.38]} m={M.black} />
      <B s={[0.1, 0.08, 0.06]} p={[0.86, 1.88, -0.38]} m={M.black} />
      <group position={[-0.15 + gantryX, 1.88, -0.3]}>
        <B s={[0.16, 0.14, 0.06]} m={M.steel} />
        <B s={[0.07, 0.07, 0.07]} p={[0, 0.12, 0]} m={M.black} />
        <group position={[0, -0.2 - gantryZ * 0.25, 0.07]}>
          <Beam p={[0, 0, 0]} len={0.42} axis="y" size={0.05} m={M.steel} />
          <B s={[0.06, 0.08, 0.06]} p={[0, -0.24, 0]} m={M.white} />
          <C r={0.008} h={0.06} p={[0, -0.31, 0]} m={M.steelDark} />
          <B s={[0.05, 0.05, 0.05]} p={[0, 0.24, 0]} m={M.black} />
        </group>
      </group>
      {chain.map((q, i) => (
        <B key={i} s={[0.036, 0.025, 0.06]} r={0.005} p={[q.x, q.y, -0.38]} rot={[0, 0, q.a]} m={M.black} />
      ))}

      {/* vision camera with ring light */}
      <group position={[0.8, 1.6, 0.28]}>
        <B s={[0.06, 0.08, 0.06]} p={[-0.05, 0.05, 0]} m={M.black} />
        <C r={0.02} h={0.06} p={[-0.05, -0.02, 0]} m={M.dark} />
        <mesh position={[-0.05, -0.07, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.ring}>
          <torusGeometry args={[0.05, 0.012, 10, 40]} />
        </mesh>
        <C r={0.065} h={0.02} p={[-0.05, -0.06, 0]} m={M.dark} open />
      </group>

      {/* cobot */}
      <Cobot p={[0.42, 0.895, -0.12]} {...arm}>
        {held}
      </Cobot>

      {/* laser sensor pair + output chute + bin */}
      <Beam p={[0.95, 1.2, 0.1]} len={0.6} axis="y" size={0.04} />
      {[1.05, 1.32].map((y) => (
        <group key={y} position={[0.95, y, 0.14]}>
          <B s={[0.06, 0.06, 0.05]} r={0.008} m={M.red} />
          <B s={[0.03, 0.03, 0.01]} p={[0, 0, 0.03]} m={M.black} />
        </group>
      ))}
      <Ray a={[0.95, 1.08, 0.19]} b={[0.95, 1.29, 0.19]} r={0.002} m={mats.laser} />
      <group position={[0.98, 0.86, 0.35]} rotation={[0, 0, -0.5]}>
        <B s={[0.4, 0.01, 0.14]} m={M.steel} />
        <B s={[0.4, 0.06, 0.008]} p={[0, 0.03, 0.07]} m={M.steel} />
        <B s={[0.4, 0.06, 0.008]} p={[0, 0.03, -0.07]} m={M.steel} />
      </group>
      <group position={[1.25, 0.6, 0.4]}>
        <B s={[0.24, 0.02, 0.3]} p={[0, -0.07, 0]} m={M.panel} />
        <B s={[0.24, 0.14, 0.01]} p={[0, 0, 0.15]} m={M.panel} />
        <B s={[0.24, 0.14, 0.01]} p={[0, 0, -0.15]} m={M.panel} />
        <B s={[0.01, 0.14, 0.3]} p={[0.12, 0, 0]} m={M.panel} />
        <B s={[0.01, 0.14, 0.3]} p={[-0.12, 0, 0]} m={M.panel} />
      </group>

      {/* control cabinet with HMI + signal tower */}
      <Beam p={[1.22, 1.4, -0.3]} len={1.05} axis="y" size={0.06} />
      <group position={[1.22, 1.42, -0.15]} rotation={[0, -0.4, 0]}>
        <B s={[0.4, 0.62, 0.22]} r={0.02} m={M.panel} />
        <Monitor p={[0, 0.08, 0.115]} w={0.24} h={0.17} screen={makeScreen(51, "#38bdf8", "hmi")} />
        <Button p={[-0.12, -0.2, 0.11]} color="green" r={0.014} />
        <Button p={[-0.04, -0.2, 0.11]} color="dark" r={0.014} />
        <Button p={[0.1, -0.2, 0.11]} color="red" r={0.02} estop />
        {[0.22, -0.22].map((y) => (
          <B key={y} s={[0.12, 0.08, 0.01]} p={[0, y + (y > 0 ? 0.0 : 0), -0.0]} m={M.panel} />
        ))}
      </group>
      <SignalTower p={[1.3, 1.92, -0.3]} lit={tower} />
      <Pipe pts={[[1.15, 1.12, -0.18], [1.05, 0.95, -0.25], [0.95, 0.9, -0.3]]} r={0.012} m={M.black} smooth />
      <B s={[0.02, 0.7, 0.9]} p={[1.13, 0.48, 0.02]} m={M.panel} />
    </group>
  );
};
