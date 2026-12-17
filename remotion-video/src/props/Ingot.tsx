import { useMemo } from "react";
import { LatheGeometry, MeshStandardMaterial, Vector2 } from "three";

type V3 = [number, number, number];

/**
 * A finished Czochralski ingot ("boule"), hanging nose-down: rounded tail
 * at y = 0, cylindrical body, shoulder cone and the thin seed neck on top.
 * The four faint growth lines run along the body, as on real ingots.
 */
export const Ingot: React.FC<{ p?: V3; rot?: V3; len?: number; r?: number; shine?: number }> = ({
  p,
  rot,
  len = 1.7,
  r = 0.15,
  shine = 0,
}) => {
  const geo = useMemo(() => {
    const pts = [
      [0.0001, 0],
      [r * 0.55, 0.012],
      [r * 0.9, 0.05],
      [r, 0.1],
      [r, len],
      [r * 0.75, len + 0.06],
      [r * 0.35, len + 0.14],
      [0.016, len + 0.2],
      [0.014, len + 0.34],
      [0.0001, len + 0.34],
    ].map(([x, y]) => new Vector2(x, y));
    return new LatheGeometry(pts, 96);
  }, [len, r]);
  const mat = useMemo(() => new MeshStandardMaterial({ color: "#6f7884", metalness: 0.95, roughness: 0.26 }), []);
  mat.emissive.set("#9fb7ff");
  mat.emissiveIntensity = 0.15 * shine;
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={geo} material={mat} />
      {[0, 1, 2, 3].map((k) => (
        <mesh
          key={k}
          position={[Math.sin((k * Math.PI) / 2 + 0.3) * r, 0.1 + (len - 0.1) / 2, Math.cos((k * Math.PI) / 2 + 0.3) * r]}
          rotation={[0, (k * Math.PI) / 2 + 0.3, 0]}
        >
          <boxGeometry args={[0.014, len - 0.1, 0.008]} />
          <meshStandardMaterial color="#7d8794" metalness={0.9} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};
