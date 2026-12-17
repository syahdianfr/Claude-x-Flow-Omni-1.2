import { useMemo } from "react";
import { DoubleSide, ExtrudeGeometry, MeshPhysicalMaterial, MeshStandardMaterial, RepeatWrapping, Shape } from "three";
import { seeded } from "../lib/anim";
import { B, Beam, Button, C, canvasTex, cyl, Door, Floor, Foot, M, makeScreen, Monitor, Pipe, V3, Vents, Wafer } from "./kit";

/**
 * Wafer saw ("Gergaji Wafer" in the reference): chamfered housing with the
 * lid open; on the left a multi-wire saw slicing an ingot into wafers, on the
 * right a dicing saw whose spinning blade cuts a wafer into chips under a
 * water spray.
 *
 * wireCut: 0..1 ingot pushed down through the wire web (slices open up).
 * wireRun: wire/roller travel (radians of roller turn).
 * bladeSpin: blade angle (radians). dice: 0..1 dicing lines cut. t: seconds (spray).
 */
export const WaferSaw: React.FC<{
  wireCut?: number;
  wireRun?: number;
  bladeSpin?: number;
  dice?: number;
  t?: number;
}> = ({ wireCut = 0.5, wireRun = 0, bladeSpin = 0, dice = 0.5, t = 0 }) => {
  const res = useMemo(() => {
    const grooves = canvasTex(64, 256, (g) => {
      g.fillStyle = "#b7895c";
      g.fillRect(0, 0, 64, 256);
      g.fillStyle = "#6e4c30";
      for (let y = 0; y < 256; y += 8) g.fillRect(0, y, 64, 3);
    });
    grooves.wrapS = grooves.wrapT = RepeatWrapping;
    const blade = canvasTex(256, 256, (g) => {
      const grad = g.createRadialGradient(128, 128, 20, 128, 128, 128);
      grad.addColorStop(0, "#9aa1aa");
      grad.addColorStop(0.85, "#dfe3e8");
      grad.addColorStop(1, "#7c838c");
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      g.strokeStyle = "rgba(60,64,72,0.6)";
      g.lineWidth = 3;
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        g.beginPath();
        g.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40);
        g.lineTo(128 + Math.cos(a) * 110, 128 + Math.sin(a) * 110);
        g.stroke();
      }
    });
    const side = new Shape();
    [
      [-0.6, 0],
      [0.6, 0],
      [0.6, 0.55],
      [0.42, 0.8],
      [-0.42, 0.8],
      [-0.6, 0.6],
    ].forEach(([x, y], i) => (i ? side.lineTo(x, y) : side.moveTo(x, y)));
    const sideGeo = new ExtrudeGeometry(side, { depth: 0.04, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2 });
    return {
      sideGeo,
      roller: new MeshStandardMaterial({ map: grooves, metalness: 0.6, roughness: 0.35 }),
      wire: new MeshStandardMaterial({ color: "#e9d8b5", metalness: 0.9, roughness: 0.25 }),
      ingot: new MeshStandardMaterial({ color: "#9ea7b2", metalness: 0.85, roughness: 0.22 }),
      sliceFace: new MeshPhysicalMaterial({ color: "#b7c0cc", metalness: 0.7, roughness: 0.15, iridescence: 0.7 }),
      blade: new MeshStandardMaterial({ map: blade, metalness: 0.9, roughness: 0.2, side: DoubleSide }),
      water: new MeshStandardMaterial({ color: "#bfe9ff", transparent: true, opacity: 0.35, roughness: 0.05, depthWrite: false }),
      drop: new MeshStandardMaterial({ color: "#e0f6ff", emissive: "#7dd3fc", emissiveIntensity: 0.6, transparent: true, opacity: 0.8 }),
      tank: new MeshPhysicalMaterial({ color: "#a5dcf5", transparent: true, opacity: 0.45, roughness: 0.05, depthWrite: false }),
      cut: new MeshStandardMaterial({ color: "#2b2f36", roughness: 0.6 }),
    };
  }, []);
  res.roller.map!.offset.y = (wireRun / (Math.PI * 2)) * 4;

  // ---- wire saw (left) ------------------------------------------------------
  const rx = [-0.66, -0.2];
  const ry = [0.7, 1.0];
  const rr = 0.07;
  const wires = Array.from({ length: 24 }, (_, i) => -0.27 + i * 0.023);
  const ingotR = 0.12;
  const ingotY = ry[1] + rr + ingotR - wireCut * (2 * ingotR + 0.02);
  const sliceGap = 0.003 + 0.006 * wireCut;

  // ---- dicing saw (right) ---------------------------------------------------
  const chuck: V3 = [0.42, 0.66, 0.08];
  const waferTop = chuck[1] + 0.05;
  const lines = 13;
  const cutCount = Math.round(dice * lines * 2);
  const bladeY = waferTop + 0.115;
  const drops = useMemo(() => {
    const rnd = seeded(9);
    return Array.from({ length: 40 }, () => ({
      a: rnd() * Math.PI - Math.PI / 2,
      s: 0.15 + rnd() * 0.25,
      o: rnd(),
      z: (rnd() - 0.5) * 0.06,
    }));
  }, []);

  return (
    <group>
      <Floor w={2.4} d={1.8} p={[0, 0, 0.1]} />

      {/* lower cabinet */}
      <B s={[1.84, 0.56, 1.24]} r={0.03} p={[0, 0.3, 0]} m={M.white} />
      <B s={[0.82, 0.46, 0.34]} r={0.01} p={[-0.45, 0.3, 0.46]} m={M.dark} />
      <B s={[0.78, 0.02, 0.32]} p={[-0.45, 0.085, 0.47]} m={M.steelDark} />
      <mesh position={[-0.6, 0.235, 0.5]} material={res.tank}>
        <boxGeometry args={[0.36, 0.26, 0.26]} />
      </mesh>
      <B s={[0.3, 0.14, 0.22]} r={0.02} p={[-0.22, 0.17, 0.5]} m={M.steel} />
      <Pipe pts={[[-0.6, 0.37, 0.5], [-0.6, 0.47, 0.5], [-0.22, 0.47, 0.5], [-0.22, 0.25, 0.5]]} r={0.012} m={M.steelDark} />
      <Door p={[0.25, 0.3, 0.625]} w={0.4} h={0.46} handle="right" />
      <Door p={[0.68, 0.3, 0.625]} w={0.4} h={0.46} handle="left" />
      <Vents p={[0.25, 0.42, 0.632]} w={0.2} n={3} />
      {[-0.86, 0.86].map((x) => [-0.55, 0.55].map((z) => <Foot key={`${x}${z}`} p={[x, 0, z]} />))}

      {/* housing: chamfered side walls, back, roof, open lid */}
      <mesh geometry={res.sideGeo} position={[-0.9, 0.58, 0]} rotation={[0, -Math.PI / 2, 0]} material={M.white} />
      <mesh geometry={res.sideGeo} position={[0.94, 0.58, 0]} rotation={[0, -Math.PI / 2, 0]} material={M.white} />
      <B s={[1.84, 0.6, 0.04]} p={[0, 0.88, -0.6]} m={M.white} />
      <B s={[1.84, 0.04, 0.32]} p={[0, 1.36, -0.27]} rot={[0, 0, 0]} m={M.white} />
      <B s={[1.84, 0.04, 0.27]} p={[0, 1.28, -0.51]} rot={[-0.84, 0, 0]} m={M.white} />
      <B s={[1.8, 0.04, 0.04]} p={[0, 0.6, 0.6]} m={M.panel} />
      <group position={[0.35, 1.38, -0.1]} rotation={[-1.1, 0, 0]}>
        <B s={[0.9, 0.03, 0.62]} p={[0, 0, 0.31]} m={M.white} />
        <mesh position={[0, 0.02, 0.31]} material={M.glass}>
          <boxGeometry args={[0.7, 0.01, 0.42]} />
        </mesh>
        <B s={[0.2, 0.03, 0.03]} p={[0, 0.04, 0.58]} m={M.dark} />
      </group>
      <C r={0.012} h={0.5} p={[0.72, 1.55, 0.05]} rot={[0.5, 0, 0]} m={M.steel} />
      <B s={[1.8, 0.03, 1.15]} p={[0, 0.6, -0.02]} m={M.steelDark} />

      {/* ---- multi-wire saw ---- */}
      <B s={[0.62, 0.62, 0.04]} r={0.02} p={[-0.43, 0.88, -0.48]} m={M.steel} />
      {rx.map((x) =>
        ry.map((y) => (
          <group key={`${x}${y}`} position={[x, y, -0.06]}>
            <mesh geometry={cyl(rr, rr, 0.66, 40)} rotation={[Math.PI / 2, 0, 0]} material={[res.roller, M.steel, M.steel]} />
            <C r={0.035} h={0.12} axis="z" p={[0, 0, -0.38]} m={M.steelDark} />
            <C r={rr + 0.012} h={0.02} axis="z" p={[0, 0, 0.32]} m={M.steel} />
            <C r={rr + 0.012} h={0.02} axis="z" p={[0, 0, -0.33]} m={M.steel} />
          </group>
        )),
      )}
      {wires.map((z) => (
        <group key={z} position={[0, 0, z]}>
          <mesh geometry={cyl(0.0018, 0.0018, rx[1] - rx[0], 6)} position={[(rx[0] + rx[1]) / 2, ry[1] + rr, 0]} rotation={[0, 0, Math.PI / 2]} material={res.wire} />
          <mesh geometry={cyl(0.0018, 0.0018, rx[1] - rx[0], 6)} position={[(rx[0] + rx[1]) / 2, ry[0] - rr, 0]} rotation={[0, 0, Math.PI / 2]} material={res.wire} />
          <mesh geometry={cyl(0.0018, 0.0018, ry[1] - ry[0], 6)} position={[rx[0] - rr, (ry[0] + ry[1]) / 2, 0]} material={res.wire} />
          <mesh geometry={cyl(0.0018, 0.0018, ry[1] - ry[0], 6)} position={[rx[1] + rr, (ry[0] + ry[1]) / 2, 0]} material={res.wire} />
        </group>
      ))}
      {/* ingot being pushed down through the web, opening into slices */}
      <group position={[(rx[0] + rx[1]) / 2, ingotY, 0]}>
        {wires.slice(0, -1).map((z, i) => (
          <mesh
            key={i}
            position={[0, 0, (z + wires[i + 1]) / 2]}
            rotation={[Math.PI / 2, 0, 0]}
            material={[res.ingot, res.sliceFace, res.sliceFace]}
          >
            <cylinderGeometry args={[ingotR, ingotR, wires[i + 1] - z - sliceGap, 48]} />
          </mesh>
        ))}
      </group>
      <B s={[0.3, 0.05, 0.6]} p={[(rx[0] + rx[1]) / 2, ingotY + ingotR + 0.03, -0.03]} m={M.steelDark} />
      <Beam p={[(rx[0] + rx[1]) / 2, (ingotY + ingotR + 1.36) / 2 + 0.03, -0.03]} len={Math.max(0.02, 1.36 - ingotY - ingotR - 0.06)} axis="y" size={0.06} m={M.steel} />

      {/* ---- dicing saw ---- */}
      <Beam p={[0.42, 0.635, -0.2]} len={0.7} axis="z" size={0.04} m={M.steel} />
      <Beam p={[0.62, 0.635, -0.2]} len={0.7} axis="z" size={0.04} m={M.steel} />
      <C r={0.2} h={0.04} p={[chuck[0], chuck[1], chuck[2]]} m={M.steelDark} />
      <C r={0.24} h={0.012} p={[chuck[0], chuck[1] + 0.026, chuck[2]]} m={M.dark} />
      <C r={0.205} h={0.014} p={[chuck[0], chuck[1] + 0.027, chuck[2]]} m={M.steel} />
      <Wafer p={[chuck[0], chuck[1] + 0.04, chuck[2]]} />
      {Array.from({ length: cutCount }, (_, k) => {
        const dir = k < lines ? 0 : 1;
        const i = k % lines;
        const off = (i - (lines - 1) / 2) * 0.021;
        const len = 2 * Math.sqrt(Math.max(0, 0.15 * 0.15 - off * off));
        return (
          <mesh
            key={k}
            geometry={cyl(0.0012, 0.0012, len, 4)}
            position={[chuck[0] + (dir ? off : 0), waferTop - 0.008, chuck[2] + (dir ? 0 : off)]}
            rotation={dir ? [Math.PI / 2, 0, 0] : [0, 0, Math.PI / 2]}
            material={res.cut}
          />
        );
      })}
      {/* spindle, blade and guard */}
      <group position={[chuck[0], bladeY, 0]}>
        <C r={0.07} h={0.42} axis="z" p={[0, 0, -0.32]} m={M.steel} />
        <C r={0.09} h={0.12} axis="z" p={[0, 0, -0.5]} m={M.steelDark} />
        <C r={0.04} h={0.06} axis="z" p={[0, 0, -0.08]} m={M.steelDark} />
        <group position={[0, 0, chuck[2] - 0.02]} rotation={[0, 0, bladeSpin]}>
          <mesh geometry={cyl(0.12, 0.12, 0.004, 64)} rotation={[Math.PI / 2, 0, 0]} material={res.blade} />
        </group>
        <mesh geometry={cyl(0.135, 0.135, 0.05, 40, true, -Math.PI / 2, Math.PI)} position={[0, 0, chuck[2] - 0.02]} rotation={[Math.PI / 2, 0, 0]} material={M.white} />
        <B s={[0.3, 0.03, 0.06]} p={[0, 0.135, chuck[2] - 0.02]} m={M.white} />
      </group>
      <Beam p={[chuck[0], (bladeY + 1.36) / 2, -0.52]} len={1.36 - bladeY} axis="y" size={0.08} m={M.steel} />
      {[-1, 1].map((sx) => (
        <Pipe
          key={sx}
          pts={[
            [chuck[0] + sx * 0.05, bladeY + 0.2, -0.35],
            [chuck[0] + sx * 0.06, bladeY + 0.22, chuck[2] - 0.1],
            [chuck[0] + sx * 0.03, waferTop + 0.03, chuck[2] + 0.02],
          ]}
          r={0.008}
          smooth
          m={M.orange}
        />
      ))}
      <mesh position={[chuck[0], waferTop + 0.03, chuck[2] + 0.04]} rotation={[0.3, 0, 0]} material={res.water}>
        <coneGeometry args={[0.07, 0.08, 24, 1, true]} />
      </mesh>
      {drops.map((d, i) => {
        const ph = (t * 1.6 + d.o) % 1;
        const r = d.s * ph;
        return (
          <mesh
            key={i}
            position={[chuck[0] + Math.sin(d.a) * r, waferTop + 0.01 + Math.sin(ph * Math.PI) * 0.06, chuck[2] + 0.02 + Math.cos(d.a) * r * 0.5 + d.z]}
            material={res.drop}
          >
            <sphereGeometry args={[0.005, 6, 5]} />
          </mesh>
        );
      })}

      {/* control pendant + top-right screen */}
      <group position={[1.05, 0, 0.5]}>
        <C r={0.018} h={0.3} p={[-0.08, 0.98, -0.1]} rot={[0, 0, 0.6]} m={M.steel} />
        <B s={[0.3, 0.24, 0.06]} r={0.02} p={[0, 1.1, 0]} rot={[0, -0.4, 0]} m={M.white} />
        <group rotation={[0, -0.4, 0]} position={[0, 1.1, 0]}>
          <Monitor p={[0, 0.03, 0.032]} w={0.2} h={0.12} screen={makeScreen(41, "#22c55e", "hmi")} />
          {(["green", "yellow", "dark", "red"] as const).map((c, i) => (
            <Button key={c} p={[-0.075 + i * 0.05, -0.08, 0.03]} color={c} r={0.01} />
          ))}
        </group>
      </group>
      <Monitor p={[0.92, 1.12, 0.1]} rot={[0, Math.PI / 2, 0]} w={0.16} h={0.12} screen={makeScreen(42, "#38bdf8", "hmi")} />
    </group>
  );
};
