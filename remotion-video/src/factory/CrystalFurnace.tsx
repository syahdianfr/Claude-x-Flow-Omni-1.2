import { useEffect, useMemo } from "react";
import { DoubleSide, LatheGeometry, MeshStandardMaterial, Vector2 } from "three";
import { B, Beam, C, canvasTex, CutRing, CutShell, CutSolid, Flange, Floor, Foot, Keyboard, M, makeScreen, Monitor, Pipe, V3 } from "./kit";

/**
 * Czochralski crystal puller ("Tungku Kristal" in the reference): a cutaway
 * hot zone with a glowing crucible of molten silicon, the pull chamber above,
 * the overhead pulley mast, a vacuum pump skid and a control console.
 *
 * pull: 0..1 how far the ingot has been drawn out of the melt.
 * spin: ingot rotation (radians). glow: heater / melt brightness 0..1.
 */
export const CrystalFurnace: React.FC<{ pull?: number; spin?: number; glow?: number; dip?: number }> = ({
  pull = 0.6,
  spin = 0,
  glow = 1,
  dip = 1,
}) => {
  const meltY = 0.78;
  const bodyLen = 0.05 + pull * 1.25;
  // Before it touches the melt (dip < 1) only the thin seed hangs above it.
  const hang = (1 - Math.min(1, Math.max(0, dip))) * 0.5;
  const topY = meltY + bodyLen + 0.27 + hang;
  // The crystal widens from the seed's neck to full 300 mm diameter.
  const grow = Math.min(1, pull / 0.18);
  const R = 0.012 + 0.138 * grow * grow * (3 - 2 * grow);

  const meltTex = useMemo(
    () =>
      canvasTex(512, 512, (g) => {
        const grad = g.createRadialGradient(256, 256, 0, 256, 256, 256);
        grad.addColorStop(0, "#fff3b0");
        grad.addColorStop(0.35, "#ffb347");
        grad.addColorStop(0.8, "#ff6a1a");
        grad.addColorStop(1, "#c2300f");
        g.fillStyle = grad;
        g.fillRect(0, 0, 512, 512);
        g.strokeStyle = "rgba(255,240,200,0.45)";
        g.lineWidth = 6;
        for (let r = 70; r < 256; r += 34) {
          g.beginPath();
          g.arc(256, 256, r, 0, Math.PI * 2);
          g.stroke();
        }
      }),
    [],
  );
  const mats = useMemo(
    () => ({
      melt: new MeshStandardMaterial({ color: "#ff8a30", emissive: "#ffffff", emissiveMap: meltTex, roughness: 0.3 }),
      meltSide: new MeshStandardMaterial({ color: "#ff7a2a", emissive: "#ff5c14", roughness: 0.4 }),
      heater: new MeshStandardMaterial({ color: "#ff7a2a", emissive: "#ff5a10", roughness: 0.5 }),
      ingot: new MeshStandardMaterial({ color: "#9ea7b2", metalness: 0.85, roughness: 0.22 }),
      hot: new MeshStandardMaterial({ color: "#ffb060", emissive: "#ff7a20", roughness: 0.4 }),
      quartz: new MeshStandardMaterial({ color: "#efe7da", roughness: 0.3, metalness: 0.05, side: DoubleSide }),
      graphite: new MeshStandardMaterial({ color: "#2e3034", roughness: 0.7, side: DoubleSide }),
      chamber: new MeshStandardMaterial({ color: "#4d535c", roughness: 0.55, metalness: 0.5, side: DoubleSide }),
    }),
    [meltTex],
  );
  mats.melt.emissiveIntensity = 2.6 * glow;
  mats.meltSide.emissiveIntensity = 1.4 * glow;
  mats.heater.emissiveIntensity = 4.5 * glow;
  mats.hot.emissiveIntensity = 3 * glow;

  // Ingot profile from the melt up: rounded tail, body, shoulder cone, neck.
  const ingot = useMemo(() => {
    const pts = [
      new Vector2(0.0001, 0),
      new Vector2(R * 0.7, 0.004),
      new Vector2(R, 0.03),
      new Vector2(R, bodyLen),
      new Vector2(Math.max(R * 0.55, 0.013), bodyLen + 0.08),
      new Vector2(0.013, bodyLen + 0.15),
      new Vector2(0.012, bodyLen + 0.27),
      new Vector2(0.0001, bodyLen + 0.27),
    ];
    return new LatheGeometry(pts, 64);
  }, [bodyLen, R]);
  useEffect(() => () => ingot.dispose(), [ingot]);

  const legs: V3[] = [
    [-0.62, 0, -0.56],
    [0.62, 0, -0.56],
    [-0.62, 0, 0.56],
    [0.62, 0, 0.56],
  ];
  const deck = 1.45;

  return (
    <group>
      <Floor w={2.9} d={2.4} p={[0, 0, 0.05]} />

      {/* steel frame, deck and railings */}
      {legs.map(([x, , z], i) => (
        <group key={i}>
          <Beam p={[x, deck / 2, z]} len={deck} axis="y" size={0.07} m={M.steel} />
          <Foot p={[x, 0, z]} />
        </group>
      ))}
      <Beam p={[0, 0.25, -0.56]} len={1.24} axis="x" size={0.06} m={M.steel} />
      <Beam p={[0, 0.25, 0.56]} len={1.24} axis="x" size={0.06} m={M.steel} />
      {[-0.56, 0.56].map((z) => (
        <B key={z} s={[1.42, 0.05, 0.3]} p={[0, deck, z + (z < 0 ? -0.06 : 0.06)]} m={M.panel} />
      ))}
      {[-0.62, 0.62].map((x) => (
        <B key={x} s={[0.3, 0.05, 1.12]} p={[x + (x < 0 ? -0.06 : 0.06), deck, 0]} m={M.panel} />
      ))}
      {[-0.74, 0.74].map((x) =>
        [-0.66, 0, 0.66].map((z) => <C key={`${x}${z}`} r={0.014} h={0.42} p={[x, deck + 0.21, z]} m={M.steel} />),
      )}
      {[-0.74, 0.74].map((x) => (
        <group key={x}>
          <Pipe pts={[[x, deck + 0.42, -0.68], [x, deck + 0.42, 0.68]]} r={0.016} />
          <Pipe pts={[[x, deck + 0.24, -0.68], [x, deck + 0.24, 0.68]]} r={0.012} />
        </group>
      ))}
      <Pipe pts={[[-0.74, deck + 0.42, -0.68], [0.74, deck + 0.42, -0.68]]} r={0.016} />

      {/* base plinth */}
      <B s={[1.0, 0.2, 1.0]} r={0.03} p={[0, 0.1, 0]} m={M.steel} />
      <C r={0.42} h={0.08} p={[0, 0.24, 0]} m={M.steelDark} />

      {/* hot zone: outer shell, insulation, heaters, crucible, melt */}
      <CutShell r={0.5} h={0.95} y={0.76} t={0.025} />
      <CutShell r={0.44} h={0.9} y={0.76} t={0.04} m={M.felt} mi={M.felt} />
      <CutShell r={0.3} r2={0.5} h={0.22} y={1.34} t={0.02} />
      <Flange r={0.53} p={[0, 1.23, 0]} bolts={18} />
      <Flange r={0.53} p={[0, 0.3, 0]} bolts={18} />
      <C r={0.4} h={0.03} p={[0, 0.335, 0]} m={M.felt} />
      {Array.from({ length: 6 }, (_, i) => (
        <CutRing key={i} r={0.365} tube={0.014} y={0.46 + i * 0.07} m={mats.heater} />
      ))}
      {/* cut crucible: graphite susceptor, quartz liner, molten silicon */}
      <CutShell r={0.33} h={0.42} y={0.6} t={0.028} m={mats.graphite} mi={mats.quartz} />
      <CutSolid r={0.33} h={0.03} y={0.405} m={mats.graphite} />
      <CutSolid r={0.302} h={0.36} y={meltY - 0.18} m={mats.meltSide} mTop={mats.melt} />
      <C r={0.12} h={0.1} p={[0, 0.34, 0]} m={M.steelDark} />
      <pointLight position={[0.1, meltY + 0.3, 0.15]} color="#ff8a3a" intensity={1.6 * glow} distance={1.4} decay={2} />

      {/* the growing ingot, seed cable and growth ridges */}
      <group position={[0, meltY + 0.005 + hang, 0]} rotation={[0, spin, 0]}>
        <mesh geometry={ingot} material={mats.ingot} />
        {(grow > 0.6 ? [0, 1, 2, 3] : []).map((k) => (
          <mesh
            key={k}
            position={[Math.sin((k * Math.PI) / 2) * R, 0.03 + bodyLen / 2, Math.cos((k * Math.PI) / 2) * R]}
            material={M.steelDark}
          >
            <boxGeometry args={[0.012, Math.max(0.01, bodyLen - 0.03), 0.012]} />
          </mesh>
        ))}
        {hang === 0 ? (
          <mesh position={[0, 0.018, 0]} material={mats.hot}>
            <cylinderGeometry args={[R + 0.003, R * 0.8, 0.035, 48]} />
          </mesh>
        ) : null}
        <C r={0.03} h={0.06} p={[0, bodyLen + 0.3, 0]} m={M.steelDark} />
      </group>
      <C r={0.004} h={3.32 - topY} p={[0, (3.32 + topY) / 2, 0]} m={M.dark} />

      {/* pull chamber */}
      <CutShell r={0.3} h={1.45} y={2.18} t={0.022} mi={mats.chamber} />
      <Flange r={0.33} p={[0, 1.46, 0]} bolts={14} />
      <Flange r={0.33} p={[0, 2.9, 0]} bolts={14} t={0.04} />
      <C r={0.24} r2={0.31} h={0.12} p={[0, 2.97, 0]} m={M.steel} />
      <C r={0.06} h={0.14} p={[0, 3.09, 0]} m={M.steelDark} />
      {[0.2, -0.2].map((x) => (
        <Flange key={x} r={0.06} axis="x" p={[x < 0 ? -0.31 : 0.31, 2.55, 0]} bolts={6} />
      ))}
      <Pipe pts={[[0.31, 2.55, 0], [0.5, 2.55, 0], [0.5, 3.05, 0], [0.1, 3.05, 0]]} r={0.022} />
      <C r={0.05} h={0.03} axis="z" p={[-0.2, 1.9, 0.27]} m={M.dark} />
      <C r={0.04} h={0.032} axis="z" p={[-0.2, 1.9, 0.272]} m={M.white} />

      {/* overhead mast with pulleys */}
      <Beam p={[-0.55, deck + 1.0, -0.5]} len={2.0} axis="y" size={0.12} m={M.steel} />
      <Beam p={[0.32, 3.34, -0.5]} len={0.2} axis="z" size={0.07} m={M.steel} />
      <Beam p={[-0.12, 3.42, -0.5]} len={0.98} axis="x" size={0.1} m={M.steel} />
      <Beam p={[0, 3.42, -0.25]} len={0.5} axis="z" size={0.08} m={M.steel} />
      {[
        [0, 3.32, 0],
        [-0.55, 3.52, -0.5],
      ].map((q, i) => (
        <group key={i} position={q as V3}>
          <C r={0.1} h={0.04} axis="z" m={M.steelDark} />
          <C r={0.03} h={0.07} axis="z" m={M.dark} />
        </group>
      ))}
      <Pipe pts={[[-0.65, 3.52, -0.5], [-0.65, 1.6, -0.5]]} r={0.005} m={M.dark} />
      <B s={[0.16, 0.22, 0.16]} p={[-0.55, 3.25, -0.36]} m={M.dark} />

      {/* vacuum pump skid (left) */}
      <group position={[-1.12, 0, 0.25]}>
        {[
          [-0.22, -0.28],
          [0.22, -0.28],
          [-0.22, 0.28],
          [0.22, 0.28],
        ].map(([x, z], i) => (
          <Beam key={i} p={[x, 0.42, z]} len={0.84} axis="y" size={0.04} m={M.steel} />
        ))}
        <B s={[0.52, 0.04, 0.64]} p={[0, 0.42, 0]} m={M.panel} />
        <B s={[0.52, 0.04, 0.64]} p={[0, 0.84, 0]} m={M.panel} />
        <C r={0.11} h={0.3} axis="x" p={[0, 0.56, 0.05]} m={M.steel} />
        <C r={0.09} h={0.18} axis="x" p={[0.2, 0.56, 0.05]} m={M.dark} />
        <B s={[0.22, 0.16, 0.2]} p={[-0.05, 0.94, 0.05]} m={M.dark} />
        <C r={0.07} h={0.24} axis="x" p={[0.08, 0.95, 0.05]} m={M.steel} />
        <B s={[0.14, 0.1, 0.02]} p={[-0.05, 0.96, 0.16]} m={M.blue} />
        <C r={0.1} h={0.22} axis="x" p={[0, 0.17, 0.0]} m={M.steelDark} />
        <B s={[0.28, 0.2, 0.22]} p={[0.0, 0.17, 0.0]} m={M.dark} />
      </group>
      <Pipe pts={[[-0.95, 0.95, 0.3], [-0.72, 0.95, 0.3], [-0.72, 0.62, 0.3], [-0.5, 0.62, 0.2]]} r={0.03} />
      <Pipe pts={[[-0.95, 0.56, 0.3], [-0.8, 0.56, 0.4], [-0.8, 1.15, 0.4], [-0.45, 1.15, 0.3]]} r={0.022} />
      <Pipe pts={[[0.5, 0.5, 0.18], [0.72, 0.5, 0.18], [0.72, 1.2, 0.18], [0.72, 1.62, 0.1], [0.3, 1.62, 0.1]]} r={0.02} />

      {/* control console (right) */}
      <group position={[1.12, 0, 0.35]} rotation={[0, -0.35, 0]}>
        <B s={[0.46, 0.9, 0.42]} r={0.03} p={[0, 0.45, 0]} m={M.white} />
        <B s={[0.38, 0.02, 0.36]} p={[0, 0.9, 0.02]} m={M.panel} />
        <B s={[0.42, 0.02, 0.2]} p={[0, 0.78, 0.3]} m={M.panel} />
        <Keyboard p={[0, 0.8, 0.3]} />
        <C r={0.02} h={0.32} p={[0, 1.06, -0.08]} m={M.steel} />
        <Monitor p={[0, 1.3, -0.06]} rot={[-0.1, 0, 0]} screen={makeScreen(11, "#fb923c")} />
        <B s={[0.38, 0.5, 0.01]} p={[0, 0.38, 0.215]} m={M.panel} />
        <C r={0.03} h={0.02} axis="z" p={[0.12, 0.6, 0.222]} m={M.dark} />
      </group>
    </group>
  );
};
