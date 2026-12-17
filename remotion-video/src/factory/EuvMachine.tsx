import { useMemo } from "react";
import { DoubleSide, LatheGeometry, MeshStandardMaterial, Vector2 } from "three";
import { B, Beam, Button, C, Door, Flange, Floor, Foot, M, makeScreen, Monitor, Pipe, Ray, V3, Vents, Wafer } from "./kit";

/**
 * EUV lithography tool ("Mesin EUV" in the reference): a white enclosure
 * with glass walls; inside, the plasma source, the big collector mirror,
 * folding mirrors, the reticle stage and a horizontal optics barrel, with a
 * glowing violet light path down onto the wafer stage.
 *
 * beam: 0..1 reveals the light path segment by segment.
 * stage: wafer stage offset along X (metres). shine: wafer exposure glow 0..1.
 */
export const EuvMachine: React.FC<{ beam?: number; stage?: number; shine?: number }> = ({
  beam = 1,
  stage = 0,
  shine = 0.6,
}) => {
  const mats = useMemo(
    () => ({
      ray: new MeshStandardMaterial({ color: "#d8b4fe", emissive: "#b46cff", emissiveIntensity: 8, roughness: 0.4 }),
      mirror: new MeshStandardMaterial({ color: "#e9edf2", metalness: 1, roughness: 0.04, side: DoubleSide }),
      plasma: new MeshStandardMaterial({ color: "#f5d0fe", emissive: "#e879f9", emissiveIntensity: 6 }),
      glow: new MeshStandardMaterial({
        color: "#c084fc",
        emissive: "#a855f7",
        emissiveIntensity: 3,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      }),
      granite: new MeshStandardMaterial({ color: "#4a4e55", roughness: 0.75 }),
      cables: ["#3e8ddb", "#f2c21b", "#e04848", "#3fbf6a"].map(
        (color) => new MeshStandardMaterial({ color, roughness: 0.5 }),
      ),
    }),
    [],
  );
  mats.glow.opacity = 0.15 + 0.35 * shine;

  const collector = useMemo(() => {
    const pts: Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const r = (i / 16) * 0.3;
      pts.push(new Vector2(r, (r * r) / 0.5));
    }
    return new LatheGeometry(pts, 64);
  }, []);

  // Light path: source -> collector -> folding mirrors -> reticle -> wafer.
  const P: V3[] = [
    [-0.86, 1.2, -0.12],
    [-0.42, 1.24, -0.18],
    [-0.1, 1.64, -0.3],
    [0.44, 1.62, -0.24],
    [0.2, 1.4, -0.02],
  ];
  const waferPos: V3 = [0.05 + stage, 0.92, 0.16];
  const segs = P.length; // segments incl. the final fan onto the wafer
  const segT = (i: number) => Math.min(1, Math.max(0, beam * segs - i));

  const posts: V3[] = [
    [-1.3, 0, 0.9],
    [-0.62, 0, 0.9],
    [0.62, 0, 0.9],
    [1.3, 0, 0.9],
    [-1.3, 0, -0.9],
    [1.3, 0, -0.9],
  ];

  return (
    <group>
      <Floor w={3.2} d={2.4} p={[0, 0, 0.05]} />
      <B s={[2.66, 0.1, 1.86]} r={0.02} p={[0, 0.05, 0]} m={M.black} />
      {posts.map(([x, , z], i) => (
        <Foot key={i} p={[x, 0, z + (z > 0 ? 0.02 : -0.02)]} />
      ))}

      {/* enclosure: white back, left cabinet, posts, roof; glass front and right */}
      <B s={[2.66, 1.8, 0.04]} p={[0, 1.0, -0.91]} m={M.white} />
      <B s={[2.5, 1.0, 0.01]} p={[0, 1.38, -0.885]} m={M.panel} />
      <B s={[0.04, 1.8, 1.86]} p={[-1.31, 1.0, 0]} m={M.white} />
      {posts.map(([x, , z], i) => (
        <B key={i} s={[0.08, 1.82, 0.08]} p={[x, 1.0, z]} m={M.white} />
      ))}
      <B s={[2.7, 0.1, 1.9]} r={0.02} p={[0, 1.94, 0]} m={M.white} />
      <B s={[1.25, 0.16, 0.9]} r={0.02} p={[-0.3, 2.07, -0.4]} m={M.white} />
      <B s={[2.6, 0.06, 0.06]} p={[0, 0.82, 0.9]} m={M.white} />
      <B s={[0.06, 0.06, 1.8]} p={[0.62, 1.88, 0]} m={M.white} />
      <mesh position={[0.95, 1.0, 0.9]} material={M.glass}>
        <boxGeometry args={[0.62, 1.7, 0.01]} />
      </mesh>
      <mesh position={[1.3, 1.0, 0]} material={M.glass}>
        <boxGeometry args={[0.01, 1.7, 1.75]} />
      </mesh>

      {/* left module: closed cabinet with a viewing window */}
      <group position={[-0.96, 0, 0.9]}>
        <B s={[0.62, 0.7, 0.03]} p={[0, 0.46, 0.02]} m={M.panel} />
        <mesh position={[0, 0.48, 0.04]} material={M.glass}>
          <boxGeometry args={[0.46, 0.5, 0.01]} />
        </mesh>
        <C r={0.06} h={0.3} p={[-0.08, 0.45, -0.2]} m={M.steel} />
        <C r={0.05} h={0.2} axis="x" p={[0.1, 0.35, -0.2]} m={M.steelDark} />
        <B s={[0.62, 0.95, 0.03]} p={[0, 1.33, 0.02]} m={M.white} />
        <Monitor p={[0.02, 1.38, 0.05]} w={0.2} h={0.13} screen={makeScreen(21, "#a78bfa", "hmi")} />
        <Button p={[0.18, 1.12, 0.03]} color="red" estop />
      </group>

      {/* lower deck: electronics under the stage table */}
      <B s={[1.24, 0.05, 1.7]} p={[0, 0.82, 0]} m={M.panel} />
      <group position={[0, 0, 0.25]}>
        <B s={[0.36, 0.34, 0.4]} r={0.02} p={[-0.32, 0.3, 0]} m={M.panel} />
        <Vents p={[-0.32, 0.2, 0.205]} w={0.26} n={5} />
        <B s={[0.12, 0.08, 0.01]} p={[-0.4, 0.4, 0.205]} m={M.dark} />
        <B s={[0.4, 0.42, 0.42]} r={0.02} p={[0.18, 0.34, -0.1]} m={M.dark} />
        <Pipe pts={[[0.0, 0.5, 0.05], [0.0, 0.62, 0.05], [-0.25, 0.62, 0.05], [-0.25, 0.48, 0.05]]} r={0.012} m={M.orange} />
        <Pipe pts={[[0.05, 0.5, 0.0], [0.05, 0.7, 0.0], [0.4, 0.7, 0.0], [0.4, 0.52, 0.0]]} r={0.012} m={M.blue} />
      </group>
      <group position={[0.96, 0, 0.1]}>
        <B s={[0.5, 0.6, 0.5]} r={0.02} p={[0, 0.42, -0.2]} m={M.panel} />
        <Vents p={[0, 0.3, 0.055]} w={0.36} n={10} />
        <B s={[0.3, 0.22, 0.3]} r={0.02} p={[0, 0.25, 0.35]} m={M.dark} />
      </group>

      {/* plasma source vessel */}
      <group position={[-0.86, 0, -0.12]}>
        <C r={0.15} h={0.5} p={[0, 1.2, 0]} m={M.steel} />
        <Flange r={0.18} p={[0, 0.96, 0]} bolts={10} />
        <Flange r={0.18} p={[0, 1.45, 0]} bolts={10} />
        <C r={0.08} r2={0.15} h={0.1} p={[0, 1.5, 0]} m={M.steel} />
        <C r={0.04} h={0.12} p={[0, 1.6, 0]} m={M.steelDark} />
        <C r={0.04} h={0.12} axis="x" p={[0.17, 1.2, 0]} m={M.steelDark} />
        <mesh position={[0, 1.2, 0.16]} material={beam > 0 ? mats.plasma : M.dark}>
          <sphereGeometry args={[0.035, 20, 16]} />
        </mesh>
        <C r={0.07} h={0.02} axis="z" p={[0, 1.2, 0.15]} m={M.dark} />
      </group>
      <Pipe pts={[[-0.86, 1.66, -0.12], [-0.86, 1.8, -0.12], [-0.6, 1.8, -0.4], [-0.6, 1.8, -0.85]]} r={0.016} m={M.copper} />
      <Pipe pts={[[-0.7, 1.24, -0.12], [-0.62, 1.24, -0.4], [-0.62, 0.9, -0.6]]} r={0.012} m={M.orange} />

      {/* collector mirror (concave dish facing the source) */}
      <group position={P[1]} rotation={[0, 0, Math.PI / 2 + 0.25]}>
        <mesh geometry={collector} material={mats.mirror} />
        <C r={0.31} h={0.03} p={[0, 0.2, 0]} m={M.steel} open />
        <C r={0.05} h={0.12} p={[0, -0.04, 0]} m={M.steelDark} />
      </group>
      <B s={[0.08, 0.5, 0.08]} p={[-0.32, 0.96, -0.18]} m={M.steelDark} />

      {/* folding mirrors on brackets */}
      {[P[2], P[3]].map((q, i) => (
        <group key={i} position={q}>
          <group rotation={[0.4, i ? -0.5 : 0.5, i ? 0.6 : -0.6]}>
            <B s={[0.16, 0.02, 0.12]} m={M.steelDark} />
            <mesh position={[0, -0.0105, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.mirror}>
              <planeGeometry args={[0.14, 0.1]} />
            </mesh>
          </group>
          <Ray a={[0, 0.03, 0]} b={[0, 0.28, 0]} r={0.012} m={M.steel} />
        </group>
      ))}

      {/* reticle stage (mask) */}
      <group position={[0.2, 1.46, -0.02]}>
        <B s={[0.42, 0.06, 0.36]} m={M.steel} />
        <B s={[0.2, 0.012, 0.2]} p={[0, -0.036, 0]} m={M.dark} />
        <Beam p={[-0.25, 0.1, 0]} len={0.22} axis="y" size={0.05} m={M.steel} />
        <Beam p={[0.25, 0.1, 0]} len={0.22} axis="y" size={0.05} m={M.steel} />
        <B s={[0.56, 0.05, 0.06]} p={[0, 0.22, 0]} m={M.steel} />
      </group>

      {/* horizontal optics barrel (right) */}
      <group position={[0.85, 1.28, -0.22]}>
        {Array.from({ length: 6 }, (_, i) => (
          <C key={i} r={i % 2 ? 0.13 : 0.15} h={0.09} axis="x" p={[-0.3 + i * 0.1, 0, 0]} m={i % 2 ? M.steel : M.steelDark} />
        ))}
        <C r={0.09} h={0.08} axis="x" p={[-0.38, 0, 0]} m={M.dark} />
        <Flange r={0.17} axis="x" p={[0.25, 0, 0]} bolts={10} />
        <C r={0.08} h={0.12} p={[0.0, 0.18, 0]} m={M.steel} />
      </group>
      {mats.cables.map((cm, k) => (
        <Pipe
          key={k}
          pts={[
            [1.1, 1.3 - k * 0.02, -0.2 + k * 0.025],
            [1.2, 1.2, -0.1 + k * 0.03],
            [1.2, 0.9, 0.05 + k * 0.03],
            [1.05, 0.8, 0.2],
          ]}
          r={0.008}
          smooth
          m={cm}
        />
      ))}

      {/* wafer stage: granite block, X/Y stages, chuck, wafer */}
      <B s={[0.9, 0.06, 0.6]} p={[0.05, 0.875, 0.12]} m={mats.granite} />
      <group position={[stage, 0, 0]}>
        <B s={[0.5, 0.04, 0.46]} p={[0.05, 0.925, 0.16]} m={M.steelDark} />
        <B s={[0.42, 0.03, 0.4]} p={[0.05, 0.96, 0.16]} m={M.steel} />
        <C r={0.17} h={0.02} p={[0.05, 0.985, 0.16]} m={M.dark} />
      </group>
      <Wafer p={[waferPos[0], 0.996, waferPos[2]]} />
      <mesh position={[waferPos[0], 0.998, waferPos[2]]} rotation={[-Math.PI / 2, 0, 0]} material={mats.glow}>
        <circleGeometry args={[0.15, 48]} />
      </mesh>

      {/* second station + handling arm (right) */}
      <group position={[0.85, 0.85, 0.38]}>
        <B s={[0.38, 0.05, 0.36]} p={[0, 0, 0]} m={M.steel} />
        <C r={0.16} h={0.03} p={[0, 0.04, 0]} m={M.dark} />
        <Wafer p={[0, 0.058, 0]} scale={0.95} />
      </group>
      <group position={[0.6, 0.85, 0.55]}>
        <C r={0.05} h={0.14} p={[0, 0.07, 0]} m={M.white} />
        <B s={[0.3, 0.04, 0.06]} p={[0.1, 0.16, -0.04]} rot={[0, 0.6, 0]} m={M.white} />
        <B s={[0.24, 0.035, 0.05]} p={[0.2, 0.19, -0.18]} rot={[0, -0.4, 0]} m={M.white} />
      </group>

      {/* light path */}
      {P.slice(0, -1).map((a, i) => (
        <Ray key={i} a={a} b={P[i + 1]} r={0.011} m={mats.ray} t={segT(i)} />
      ))}
      {[
        [-0.1, 0, -0.1],
        [0.1, 0, -0.1],
        [-0.1, 0, 0.1],
        [0.1, 0, 0.1],
      ].map(([dx, , dz], i) => (
        <Ray
          key={`f${i}`}
          a={P[P.length - 1]}
          b={[waferPos[0] + dx * 0.3, 1.0, waferPos[2] + dz * 0.3]}
          r={0.008}
          m={mats.ray}
          t={segT(segs - 1)}
        />
      ))}
      {beam > 0.05 ? <pointLight position={[0.05, 1.15, 0.12]} color="#c084fc" intensity={0.8 * shine} distance={1.2} /> : null}

      {/* front details */}
      <Door p={[-0.35, 0.45, 0.92]} w={0.5} h={0.62} handle="right" />
      <Door p={[0.25, 0.45, 0.92]} w={0.5} h={0.62} handle="left" />
    </group>
  );
};
