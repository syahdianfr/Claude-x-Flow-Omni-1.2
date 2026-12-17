import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, CylinderGeometry, IcosahedronGeometry, InstancedMesh, MeshStandardMaterial, Object3D, Vector3 } from "three";
import { seeded } from "../lib/anim";

type V3 = [number, number, number];

const fiberGeo = new CylinderGeometry(0.035, 0.02, 1, 6).rotateX(Math.PI / 2);

const PASTEL = ["#7dd3fc", "#c4b5fd", "#fbcfe8", "#fde68a", "#86efac", "#a5f3fc"];

/**
 * A die surface seen up close: raised Manhattan wiring and pads on a deep
 * blue base, like a clay model of a circuit. size = side length.
 * hurt 0..1 tints the area around `hurtAt` red.
 */
export const DieMacro: React.FC<{ size?: number; hurt?: number; hurtAt?: [number, number] }> = ({
  size = 2,
  hurt = 0,
  hurtAt = [0, 0],
}) => {
  const ref = useRef<InstancedMesh>(null);
  const segs = useMemo(() => {
    const rnd = seeded(9);
    const out: { p: V3; s: V3; c: string }[] = [];
    const g = 0.05;
    for (let k = 0; k < 220; k++) {
      const horiz = rnd() < 0.5;
      const len = 0.12 + rnd() * 0.5;
      const w = 0.018 + rnd() * 0.02;
      const h = 0.015 + rnd() * 0.03;
      const x = Math.round(((rnd() - 0.5) * size) / g) * g;
      const z = Math.round(((rnd() - 0.5) * size) / g) * g;
      out.push({ p: [x, h / 2, z], s: horiz ? [len, h, w] : [w, h, len], c: PASTEL[Math.floor(rnd() * PASTEL.length)] });
    }
    for (let k = 0; k < 40; k++) {
      const x = Math.round(((rnd() - 0.5) * size) / g) * g;
      const z = Math.round(((rnd() - 0.5) * size) / g) * g;
      const s = 0.05 + rnd() * 0.05;
      out.push({ p: [x, 0.02, z], s: [s, 0.04, s], c: "#e2e8f0" });
    }
    return out;
  }, [size]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const col = new Color();
    const red = new Color("#ef4444");
    segs.forEach((sg, i) => {
      o.position.set(...sg.p);
      o.scale.set(...sg.s);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      const d = Math.hypot(sg.p[0] - hurtAt[0], sg.p[2] - hurtAt[1]);
      const k = hurt * Math.max(0, 1 - d / (0.25 + hurt * 0.9));
      mesh.setColorAt(i, col.set(sg.c).lerp(red, k));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <group>
      <mesh position={[0, -0.03, 0]}>
        <boxGeometry args={[size * 1.3, 0.06, size * 1.3]} />
        <meshStandardMaterial color={new Color("#2c3157").lerp(new Color("#5a1d2a"), hurt * 0.6)} roughness={0.6} />
      </mesh>
      <instancedMesh ref={ref} args={[undefined, undefined, segs.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.45} />
      </instancedMesh>
    </group>
  );
};

/** A fuzzy dust speck: lumpy grey ball with fibres sticking out. */
export const DustSpeck: React.FC<{ p: V3; scale?: number; rot?: V3 }> = ({ p, scale = 1, rot }) => {
  const { geo, mat, fibers } = useMemo(() => {
    const g = new IcosahedronGeometry(1, 3);
    const pos = g.attributes.position;
    const v = new Vector3();
    for (let k = 0; k < pos.count; k++) {
      v.fromBufferAttribute(pos, k);
      const n = 1 + 0.18 * Math.sin(v.x * 5) * Math.cos(v.y * 4) + 0.1 * Math.sin(v.z * 9);
      v.multiplyScalar(n);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    const rnd = seeded(17);
    const fb = Array.from({ length: 26 }, () => {
      const dir = new Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      return { dir, len: 0.5 + rnd() * 0.9 };
    });
    return { geo: g, mat: new MeshStandardMaterial({ color: "#8d8378", roughness: 0.95 }), fibers: fb };
  }, []);
  return (
    <group position={p} scale={scale} rotation={rot}>
      <mesh geometry={geo} material={mat} />
      {fibers.map((fb, i) => {
        const c = fb.dir.clone().multiplyScalar(0.9 + fb.len / 2);
        const q = new Object3D();
        q.lookAt(fb.dir);
        return (
          <mesh key={i} geometry={fiberGeo} position={[c.x, c.y, c.z]} quaternion={q.quaternion} scale={[1, 1, fb.len]} material={mat} />
        );
      })}
    </group>
  );
};
