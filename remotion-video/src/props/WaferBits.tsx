import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CanvasTexture,
  CircleGeometry,
  Color,
  InstancedMesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  RepeatWrapping,
} from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { canvasTex, cyl, M, rbox, waferDies } from "../factory/kit";
import { seeded } from "../lib/anim";

type V3 = [number, number, number];

/** A bare polished wafer (300 mm, r = 0.15). rough 0..1: lapped grey to mirror. */
export const BlankWafer: React.FC<{ p?: V3; rot?: V3; rough?: number; rainbow?: number; scale?: number }> = ({
  p,
  rot,
  rough = 0.05,
  rainbow = 0,
  scale = 1,
}) => {
  const mat = useMemo(
    () => new MeshPhysicalMaterial({ color: "#c9d0da", metalness: 1, clearcoat: 1, iridescenceIOR: 1.6 }),
    [],
  );
  mat.roughness = rough;
  mat.clearcoat = 1 - rough;
  mat.color.set(rough > 0.3 ? "#9aa1ab" : "#c9d0da");
  mat.iridescence = rainbow;
  // a rainbow wafer shows its colour, a bare one is a full mirror
  mat.metalness = rainbow > 0 ? 0.55 : 1;
  mat.iridescenceThicknessRange = [200, 900];
  return (
    <group position={p} rotation={rot} scale={scale}>
      <mesh geometry={cyl(0.15, 0.15, 0.004, 128)} material={mat} />
      {/* orientation notch */}
      <mesh position={[0, 0, 0.149]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.008, 0.0045, 0.008]} />
        <meshStandardMaterial color="#2c3038" />
      </mesh>
    </group>
  );
};

let padTex: CanvasTexture | null = null;
const getPadTex = () =>
  (padTex ??= canvasTex(512, 512, (g) => {
    g.fillStyle = "#cfe3f2";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(70,110,150,0.35)";
    g.lineWidth = 3;
    for (let r = 12; r < 260; r += 14) {
      g.beginPath();
      g.arc(256, 256, r, 0, Math.PI * 2);
      g.stroke();
    }
    g.strokeStyle = "rgba(70,110,150,0.18)";
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      g.beginPath();
      g.moveTo(256, 256);
      g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256);
      g.stroke();
    }
  }));

/**
 * Wafer polisher (CMP): a spinning pad, a carrier head pressing a wafer onto
 * it, and a slurry arm. spin: radians. lift 0..1 raises the head off the wafer.
 */
export const Polisher: React.FC<{ spin: number; lift: number; rough: number; t: number }> = ({ spin, lift, rough, t }) => {
  const padMat = useMemo(() => new MeshStandardMaterial({ map: getPadTex(), roughness: 0.85 }), []);
  const headY = 0.985 + 0.06 + lift * 0.32;
  const waferPos: V3 = [0.24, 0.986, 0.05];
  return (
    <group>
      {/* cabinet */}
      <mesh geometry={rbox(1.5, 0.86, 1.2, 0.08)} position={[0, 0.43, 0]} material={M.white} />
      <mesh geometry={rbox(1.4, 0.06, 1.1, 0.03)} position={[0, 0.89, 0]} material={M.panel} />
      {/* platen + pad */}
      <group position={[0, 0.94, 0]} rotation={[0, spin * 0.6, 0]}>
        <mesh geometry={cyl(0.56, 0.56, 0.05, 96)} material={M.steel} />
        <mesh geometry={cyl(0.55, 0.55, 0.012, 96)} position={[0, 0.031, 0]} material={[M.steel, padMat, padMat]} />
      </group>
      {/* the wafer under the head */}
      <group position={waferPos} rotation={[0, spin * 1.3, 0]}>
        <BlankWafer rough={0.3} />
        <MirrorDisc r={0.148} y={0.0021} />
        {rough > 0.08 ? (
          <mesh position={[0, 0.0026, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.149, 96]} />
            <meshStandardMaterial color="#8f96a1" roughness={0.9} transparent opacity={Math.min(1, rough / 0.5)} />
          </mesh>
        ) : null}
      </group>
      {/* carrier head on its arm */}
      <group position={[waferPos[0], headY, waferPos[2]]}>
        <group rotation={[0, spin * 1.3, 0]}>
          <mesh geometry={cyl(0.18, 0.18, 0.1, 64)} material={M.white} />
          <mesh geometry={cyl(0.185, 0.185, 0.025, 64)} position={[0, -0.03, 0]} material={M.orange} />
          <mesh geometry={rbox(0.05, 0.02, 0.14, 0.01)} position={[0.1, 0.055, 0]} material={M.panel} />
        </group>
        <mesh geometry={cyl(0.03, 0.03, 0.4, 24)} position={[0, 0.25, 0]} material={M.steel} />
        <mesh geometry={rbox(0.62, 0.1, 0.12, 0.04)} position={[0.3, 0.46, 0]} material={M.white} />
      </group>
      <mesh geometry={rbox(0.16, 1.2, 0.16, 0.05)} position={[0.78, 1.38, 0.05]} material={M.white} />
      {/* slurry arm and drip */}
      <mesh geometry={rbox(0.5, 0.04, 0.04, 0.015)} position={[-0.3, 1.12, -0.35]} rotation={[0, 0.6, 0]} material={M.steel} />
      <mesh geometry={cyl(0.02, 0.02, 0.06, 16)} position={[-0.1, 1.09, -0.2]} material={M.orange} />
      {[0, 1, 2].map((k) => {
        const ph = (t * 1.6 + k / 3) % 1;
        return (
          <mesh key={k} position={[-0.1, 1.06 - ph * 0.1, -0.2]} scale={0.012 * (1 - ph * 0.3)}>
            <sphereGeometry args={[1, 12, 10]} />
            <meshStandardMaterial color="#f7f3ea" roughness={0.2} />
          </mesh>
        );
      })}
      <mesh position={[-0.1, 0.9755, -0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.07, 32]} />
        <meshStandardMaterial color="#f4efe4" roughness={0.3} transparent opacity={0.85} />
      </mesh>
    </group>
  );
};

// ---- printed circuits ------------------------------------------------------

/** One die's circuit drawing (pastel clay palette), reused per die. */
export const makeCircuitTex = (seed: number, bg = "#3a3f63") =>
  canvasTex(256, 256, (g) => {
    const rnd = seeded(seed);
    g.fillStyle = bg;
    g.fillRect(0, 0, 256, 256);
    const cols = ["#7dd3fc", "#c4b5fd", "#fbcfe8", "#fde68a", "#86efac"];
    // blocks
    for (let k = 0; k < 7; k++) {
      g.fillStyle = cols[k % cols.length] + "55";
      const x = 14 + rnd() * 160;
      const y = 14 + rnd() * 160;
      g.fillRect(x, y, 30 + rnd() * 60, 30 + rnd() * 60);
    }
    // wires
    g.lineWidth = 3;
    for (let k = 0; k < 40; k++) {
      g.strokeStyle = cols[Math.floor(rnd() * cols.length)];
      let x = 8 + Math.floor(rnd() * 30) * 8;
      let y = 8 + Math.floor(rnd() * 30) * 8;
      g.beginPath();
      g.moveTo(x, y);
      for (let s = 0; s < 4; s++) {
        if (s % 2 === 0) x = Math.min(248, Math.max(8, x + (rnd() - 0.5) * 140));
        else y = Math.min(248, Math.max(8, y + (rnd() - 0.5) * 140));
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.strokeStyle = "rgba(255,255,255,0.55)";
    g.lineWidth = 6;
    g.strokeRect(3, 3, 250, 250);
  });

const DIE = 0.021;

/**
 * A wafer whose dies get printed one by one (serpentine). printed 0..1,
 * the newest dies glow violet. spread > 0 pulls the diced dies apart.
 */
export const PrintedWafer: React.FC<{ printed: number; spread?: number; glow?: number; base?: boolean }> = ({
  printed,
  spread = 0,
  glow = 1,
  base = true,
}) => {
  const ref = useRef<InstancedMesh>(null);
  const tex = useMemo(() => {
    const t = makeCircuitTex(4);
    t.wrapS = t.wrapT = RepeatWrapping;
    return t;
  }, []);
  const mat = useMemo(
    () =>
      new MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: "#ffffff",
        roughness: 0.35,
        metalness: 0.3,
      }),
    [tex],
  );
  const n = waferDies.length;
  const done = printed * n;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new Object3D();
    const col = new Color();
    const hot = new Color("#d8b4fe");
    waferDies.forEach(([x, z], i) => {
      const k = Math.min(1, Math.max(0, done - i));
      const fresh = Math.min(1, Math.max(0, done - i - 1) / 12);
      o.position.set(x * (1 + spread), 0.0028 + spread * 0.02 * Math.sin(i * 1.7) ** 2, z * (1 + spread));
      o.rotation.set(0, 0, 0);
      o.scale.set(k > 0 ? 1 : 0.0001, 1, k > 0 ? 1 : 0.0001);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
      mesh.setColorAt(i, col.set("#ffffff").lerp(hot, (1 - fresh) * glow));
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  mat.emissiveIntensity = 0.35 + 1.2 * glow;
  return (
    <group>
      {base ? (
        <>
          <mesh geometry={cyl(0.15, 0.15, 0.004, 128)}>
            <meshPhysicalMaterial color="#c4cbd6" metalness={1} roughness={0.08} iridescence={0.6} clearcoat={1} />
          </mesh>
          <mesh position={[0, 0, 0.149]} rotation={[0, Math.PI / 4, 0]}>
            <boxGeometry args={[0.008, 0.0045, 0.008]} />
            <meshStandardMaterial color="#2c3038" />
          </mesh>
        </>
      ) : null}
      <instancedMesh ref={ref} args={[rbox(DIE * 0.9, 0.0012, DIE * 0.9, 0.0004), mat, n]} frustumCulled={false} />
    </group>
  );
};

/** Diced dies sitting on blue dicing tape inside a steel frame ring. */
export const TapeFrame: React.FC = () => (
  <group>
    <mesh geometry={cyl(0.2, 0.2, 0.002, 96)} position={[0, -0.003, 0]}>
      <meshStandardMaterial color="#7cc4f2" roughness={0.5} transparent opacity={0.9} />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.002, 0]}>
      <torusGeometry args={[0.215, 0.012, 12, 96]} />
      <meshStandardMaterial color="#c9ced6" metalness={0.8} roughness={0.3} />
    </mesh>
  </group>
);


/**
 * A true planar mirror disc (lies flat, facing +Y): reflects the scene
 * around it, which reads as "polished like a mirror" far better than an
 * environment map does.
 */
export const MirrorDisc: React.FC<{ r?: number; y?: number; tint?: string }> = ({ r = 0.15, y = 0, tint = "#b9c1cc" }) => {
  const refl = useMemo(
    () =>
      new Reflector(new CircleGeometry(r, 96), {
        color: new Color(tint),
        textureWidth: 1024,
        textureHeight: 1024,
        clipBias: 0.002,
      }),
    [r, tint],
  );
  useEffect(() => () => refl.dispose(), [refl]);
  return <primitive object={refl} position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} />;
};

/**
 * "Slice it like bread": a horizontal ingot cut by a descending wire web,
 * then the slices fan apart like a sliced loaf. cut 0..1, fan 0..1.
 */
export const SliceLoaf: React.FC<{ cut: number; fan: number; n?: number }> = ({ cut, fan, n = 12 }) => {
  const mats = useMemo(
    () => ({
      body: new MeshStandardMaterial({ color: "#6f7884", metalness: 0.9, roughness: 0.3 }),
      face: new MeshStandardMaterial({ color: "#d3d9e2", metalness: 1, roughness: 0.12 }),
      wire: new MeshStandardMaterial({ color: "#fff1c2", emissive: "#ffcf6b", emissiveIntensity: 1.2, metalness: 0.6 }),
    }),
    [],
  );
  const R = 0.15;
  const pitch = 0.064;
  const th = 0.056;
  const base = 0.85;
  const wireY = base + 2 * R + 0.12 - cut * (2 * R + 0.2);
  return (
    <group>
      {/* cradle */}
      <mesh geometry={rbox(1.05, 0.12, 0.42, 0.05)} position={[0, base - 0.06, 0]} material={M.white} />
      {Array.from({ length: n }, (_, i) => {
        const c = i - (n - 1) / 2;
        const a = fan * (c / ((n - 1) / 2)) * -0.32;
        const x = c * (pitch + fan * 0.025);
        return (
          <group key={i} position={[x, base, 0]} rotation={[0, 0, a]}>
            <mesh
              geometry={cyl(R, R, th, 72)}
              position={[0, R, 0]}
              rotation={[0, 0, Math.PI / 2]}
              material={[mats.body, mats.face, mats.face]}
            />
          </group>
        );
      })}
      {/* wire web on its frame */}
      {cut < 1 ? (
        <group position={[0, wireY, 0]}>
          {Array.from({ length: n + 1 }, (_, i) => (
            <mesh key={i} position={[(i - n / 2) * pitch, 0, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.wire}>
              <cylinderGeometry args={[0.0022, 0.0022, 0.7, 6]} />
            </mesh>
          ))}
          {[-0.36, 0.36].map((z) => (
            <mesh key={z} geometry={rbox(0.95, 0.05, 0.05, 0.02)} position={[0, 0, z]} material={M.orange} />
          ))}
        </group>
      ) : null}
    </group>
  );
};
