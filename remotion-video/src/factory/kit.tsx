import { useMemo } from "react";
import {
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CurvePath,
  CylinderGeometry,
  DoubleSide,
  InstancedMesh,
  LineCurve3,
  Material,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  QuadraticBezierCurve3,
  Quaternion,
  SRGBColorSpace,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { seeded } from "../lib/anim";

/**
 * Building blocks for the factory machines, modelled after the user's
 * reference illustrations. Soft "clay" look: every box has rounded edges.
 * Units: 1 = 1 m, y up, machines stand on y = 0 and face +Z.
 */

export type V3 = [number, number, number];

const std = (color: string, roughness: number, metalness = 0) =>
  new MeshStandardMaterial({ color, roughness, metalness });

/** Shared materials (one instance each, reused by every mesh). */
export const M = {
  white: std("#e4e7eb", 0.55, 0.02),
  panel: std("#d2d7dd", 0.5, 0.05),
  steel: std("#c9cdd2", 0.3, 0.78),
  steelDark: std("#8d939b", 0.35, 0.75),
  alu: std("#bfc5cc", 0.38, 0.6),
  dark: std("#33373e", 0.5, 0.2),
  black: std("#17191d", 0.55, 0.1),
  rubber: std("#1f2125", 0.85, 0),
  yellow: std("#f2c21b", 0.45, 0.1),
  blue: std("#3e8ddb", 0.4, 0),
  orange: std("#e58a3a", 0.45, 0),
  red: std("#e04848", 0.4, 0),
  green: std("#3fbf6a", 0.4, 0),
  copper: std("#c98458", 0.3, 0.85),
  inner: new MeshStandardMaterial({ color: "#7a8089", roughness: 0.5, metalness: 0.55, side: DoubleSide }),
  felt: new MeshStandardMaterial({ color: "#45403d", roughness: 0.95, metalness: 0, side: DoubleSide }),
  brass: std("#c9a352", 0.3, 0.85),
  glass: new MeshPhysicalMaterial({
    color: "#d9ecf5",
    transparent: true,
    opacity: 0.1,
    roughness: 0.05,
    metalness: 0,
    depthWrite: false,
    envMapIntensity: 0.35,
  }),
};

// ---- geometry cache: identical sizes share one geometry ------------------

const cache = new Map<string, BufferGeometry>();
const cached = <G extends BufferGeometry>(key: string, make: () => G): G => {
  let g = cache.get(key);
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g as G;
};

export const rbox = (w: number, h: number, d: number, r = 0.015) => {
  const rr = Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4);
  return cached(`rb${w}|${h}|${d}|${rr}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.max(1e-4, rr)));
};

export const cyl = (r1: number, r2: number, h: number, seg = 40, open = false, t0 = 0, tl = Math.PI * 2) =>
  cached(`cy${r1}|${r2}|${h}|${seg}|${open}|${t0}|${tl}`, () => new CylinderGeometry(r1, r2, h, seg, 1, open, t0, tl));

// ---- primitives ------------------------------------------------------------

type MeshProps = { p?: V3; rot?: V3; m?: Material; castShadow?: boolean };

/** Rounded box. */
export const B: React.FC<MeshProps & { s: V3; r?: number }> = ({ s, r, p, rot, m = M.white }) => (
  <mesh geometry={rbox(s[0], s[1], s[2], r)} position={p} rotation={rot} material={m} />
);

const axisRot = (axis: "x" | "y" | "z"): V3 =>
  axis === "x" ? [0, 0, Math.PI / 2] : axis === "z" ? [Math.PI / 2, 0, 0] : [0, 0, 0];

/** Cylinder along an axis (default y). r2 = bottom radius for cones. */
export const C: React.FC<
  MeshProps & { r: number; h: number; r2?: number; axis?: "x" | "y" | "z"; seg?: number; open?: boolean }
> = ({ r, h, r2, axis = "y", seg = 40, open, p, rot, m = M.steel }) => (
  <group position={p} rotation={rot}>
    <mesh geometry={cyl(r, r2 ?? r, h, seg, open)} rotation={axisRot(axis)} material={m} />
  </group>
);

/** Flanged ring (bolted flange look) around an axis. */
export const Flange: React.FC<MeshProps & { r: number; t?: number; axis?: "x" | "y" | "z"; bolts?: number }> = ({
  r,
  t = 0.03,
  axis = "y",
  bolts = 12,
  p,
  rot,
  m = M.steel,
}) => (
  <group position={p} rotation={rot}>
    <group rotation={axisRot(axis)}>
      <mesh geometry={cyl(r, r, t, 48)} material={m} />
      {Array.from({ length: bolts }, (_, i) => {
        const a = (i / bolts) * Math.PI * 2;
        return (
          <mesh
            key={i}
            geometry={cyl(0.012, 0.012, t + 0.02, 8)}
            position={[Math.cos(a) * (r - 0.025), 0, Math.sin(a) * (r - 0.025)]}
            material={M.steelDark}
          />
        );
      })}
    </group>
  </group>
);

/** Pipe through points with rounded bends (for plumbing and cables). */
export const Pipe: React.FC<{ pts: V3[]; r?: number; bend?: number; m?: Material; smooth?: boolean }> = ({
  pts,
  r = 0.02,
  bend = 0.08,
  m = M.steel,
  smooth = false,
}) => {
  const geo = useMemo(() => {
    const v = pts.map((q) => new Vector3(...q));
    if (smooth) return new TubeGeometry(new CatmullRomCurve3(v, false, "catmullrom", 0.3), 64, r, 10, false);
    const path = new CurvePath<Vector3>();
    let start = v[0].clone();
    for (let i = 1; i < v.length; i++) {
      const cur = v[i];
      if (i === v.length - 1) {
        path.add(new LineCurve3(start, cur));
        break;
      }
      const next = v[i + 1];
      const dIn = cur.clone().sub(v[i - 1]);
      const dOut = next.clone().sub(cur);
      const b = Math.min(bend, dIn.length() / 2, dOut.length() / 2);
      const a = cur.clone().sub(dIn.normalize().multiplyScalar(b));
      const c = cur.clone().add(dOut.normalize().multiplyScalar(b));
      path.add(new LineCurve3(start, a));
      path.add(new QuadraticBezierCurve3(a, cur.clone(), c));
      start = c;
    }
    return new TubeGeometry(path, 24 * v.length, r, 10, false);
  }, [pts, r, bend, smooth]);
  return <mesh geometry={geo} material={m} />;
};

/**
 * Aluminium extrusion beam (axis-aligned) with its T-slot grooves drawn as
 * dark stripes along the four long faces.
 */
export const Beam: React.FC<{ p: V3; len: number; axis?: "x" | "y" | "z"; size?: number; m?: Material }> = ({
  p,
  len,
  axis = "y",
  size = 0.045,
  m = M.alu,
}) => {
  const s: V3 = axis === "x" ? [len, size, size] : axis === "y" ? [size, len, size] : [size, size, len];
  const g = size * 0.16;
  const grooves: { s: V3; o: V3 }[] =
    axis === "y"
      ? [
          { s: [g, len * 0.98, 0.004], o: [0, 0, size / 2] },
          { s: [g, len * 0.98, 0.004], o: [0, 0, -size / 2] },
          { s: [0.004, len * 0.98, g], o: [size / 2, 0, 0] },
          { s: [0.004, len * 0.98, g], o: [-size / 2, 0, 0] },
        ]
      : axis === "x"
        ? [
            { s: [len * 0.98, g, 0.004], o: [0, 0, size / 2] },
            { s: [len * 0.98, g, 0.004], o: [0, 0, -size / 2] },
            { s: [len * 0.98, 0.004, g], o: [0, size / 2, 0] },
            { s: [len * 0.98, 0.004, g], o: [0, -size / 2, 0] },
          ]
        : [
            { s: [g, 0.004, len * 0.98], o: [0, size / 2, 0] },
            { s: [g, 0.004, len * 0.98], o: [0, -size / 2, 0] },
            { s: [0.004, g, len * 0.98], o: [size / 2, 0, 0] },
            { s: [0.004, g, len * 0.98], o: [-size / 2, 0, 0] },
          ];
  return (
    <group position={p}>
      <mesh geometry={rbox(s[0], s[1], s[2], size * 0.12)} material={m} />
      {grooves.map((q, i) => (
        <mesh key={i} geometry={rbox(q.s[0], q.s[1], q.s[2], 0.0005)} position={q.o} material={M.steelDark} />
      ))}
    </group>
  );
};

/** Leveling foot. */
export const Foot: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <C r={0.008} h={0.06} p={[0, 0.03, 0]} m={M.steel} />
    <C r={0.035} h={0.018} p={[0, 0.009, 0]} m={M.rubber} />
  </group>
);

/** Light-grey floor plate each machine stands on, like the references. */
export const Floor: React.FC<{ w: number; d: number; p?: V3 }> = ({ w, d, p = [0, 0, 0] }) => (
  <B s={[w, 0.05, d]} r={0.02} p={[p[0], p[1] - 0.025, p[2]]} m={M.panel} />
);

/** Stack light with red/amber/green; `lit` picks the glowing segment. */
export const SignalTower: React.FC<{ p: V3; lit?: "red" | "amber" | "green" | null; h?: number }> = ({
  p,
  lit = "green",
  h = 0.3,
}) => {
  const seg = (color: string, on: boolean) =>
    new MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: on ? 2.2 : 0.08,
      roughness: 0.3,
      transparent: true,
      opacity: on ? 1 : 0.75,
    });
  const mats = useMemo(
    () => ({
      red: seg("#ff3b3b", lit === "red"),
      amber: seg("#ffb020", lit === "amber"),
      green: seg("#35e06a", lit === "green"),
    }),
    [lit],
  );
  return (
    <group position={p}>
      <C r={0.012} h={h} p={[0, h / 2, 0]} m={M.steel} />
      <C r={0.03} h={0.02} p={[0, h + 0.01, 0]} m={M.black} />
      <C r={0.028} h={0.05} p={[0, h + 0.045, 0]} m={mats.green} />
      <C r={0.028} h={0.05} p={[0, h + 0.097, 0]} m={mats.amber} />
      <C r={0.028} h={0.05} p={[0, h + 0.149, 0]} m={mats.red} />
      <C r={0.03} h={0.016} p={[0, h + 0.182, 0]} m={M.black} />
    </group>
  );
};

// ---- canvas textures (UI screens, wafers) ----------------------------------

export const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Generic machine HMI: chart, bars and status tiles. No text. */
export const makeScreen = (seed: number, accent = "#38bdf8", kind: "chart" | "hmi" | "map" = "chart") =>
  canvasTex(512, 320, (g) => {
    const rnd = seeded(seed);
    g.fillStyle = "#0e1724";
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = "#1b2a3d";
    g.fillRect(0, 0, 512, 28);
    for (let i = 0; i < 4; i++) {
      g.fillStyle = i === 0 ? accent : "#2f4760";
      g.fillRect(12 + i * 70, 8, 56, 12);
    }
    if (kind === "map") {
      // wafer map
      const cx = 150;
      const cy = 175;
      const R = 125;
      for (let x = -R; x < R; x += 16) {
        for (let y = -R; y < R; y += 16) {
          if (Math.hypot(x + 8, y + 8) > R - 6) continue;
          const v = rnd();
          g.fillStyle = v < 0.08 ? "#ef4444" : v < 0.3 ? "#f59e0b" : "#22c55e";
          g.fillRect(cx + x + 1, cy + y + 1, 14, 14);
        }
      }
      g.strokeStyle = "#7dd3fc";
      g.lineWidth = 3;
      g.beginPath();
      g.arc(cx, cy, R, 0, Math.PI * 2);
      g.stroke();
    } else {
      g.strokeStyle = "#1f3247";
      g.lineWidth = 1;
      for (let x = 20; x < 330; x += 30) {
        g.beginPath();
        g.moveTo(x, 44);
        g.lineTo(x, 300);
        g.stroke();
      }
      g.strokeStyle = accent;
      g.lineWidth = 4;
      g.beginPath();
      let y = 220;
      for (let x = 20; x <= 320; x += 10) {
        y = Math.max(70, Math.min(290, y + (rnd() - 0.55) * 40));
        if (x === 20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = accent + "44";
      g.lineTo(320, 300);
      g.lineTo(20, 300);
      g.fill();
    }
    for (let i = 0; i < 5; i++) {
      g.fillStyle = "#16263a";
      g.fillRect(350, 44 + i * 52, 148, 42);
      g.fillStyle = i === 1 ? "#22c55e" : i === 3 ? "#f59e0b" : accent;
      g.fillRect(360, 58 + i * 52, 30 + rnd() * 98, 12);
    }
    if (kind === "hmi") {
      g.fillStyle = "#22c55e";
      g.beginPath();
      g.roundRect(360, 262, 60, 40, 8);
      g.fill();
      g.fillStyle = "#ef4444";
      g.beginPath();
      g.roundRect(432, 262, 60, 40, 8);
      g.fill();
    }
  });

/** Monitor on a stand or arm; screen faces +Z. */
export const Monitor: React.FC<{ p: V3; rot?: V3; w?: number; h?: number; screen: CanvasTexture; glow?: number }> = ({
  p,
  rot,
  w = 0.42,
  h = 0.27,
  screen,
  glow = 1.1,
}) => (
  <group position={p} rotation={rot}>
    <B s={[w + 0.03, h + 0.03, 0.03]} r={0.008} m={M.black} />
    <mesh position={[0, 0, 0.0155]}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial color="#000" emissive="#ffffff" emissiveMap={screen} emissiveIntensity={glow} roughness={0.25} />
    </mesh>
  </group>
);

export const Keyboard: React.FC<{ p: V3; rot?: V3 }> = ({ p, rot }) => (
  <group position={p} rotation={rot}>
    <B s={[0.36, 0.018, 0.13]} r={0.006} m={M.dark} />
    {Array.from({ length: 5 }, (_, row) =>
      Array.from({ length: 14 }, (_, col) => (
        <mesh
          key={`${row}-${col}`}
          geometry={rbox(0.019, 0.008, 0.017, 0.003)}
          position={[-0.155 + col * 0.0238, 0.012, -0.045 + row * 0.0225]}
          material={M.black}
        />
      )),
    )}
  </group>
);

/** Push buttons / e-stop on a panel face (+Z). */
export const Button: React.FC<{ p: V3; color: "red" | "green" | "yellow" | "dark"; r?: number; estop?: boolean }> = ({
  p,
  color,
  r = 0.018,
  estop,
}) => (
  <group position={p}>
    {estop ? <C r={r * 1.6} h={0.01} axis="z" p={[0, 0, 0.005]} m={M.yellow} /> : null}
    <C r={r} h={0.022} axis="z" p={[0, 0, 0.016]} m={M[color === "dark" ? "dark" : color]} />
  </group>
);

/** Vent slots on a panel face (+Z). */
export const Vents: React.FC<{ p: V3; w: number; n?: number }> = ({ p, w, n = 6 }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, i) => (
      <mesh key={i} geometry={rbox(w, 0.008, 0.006, 0.003)} position={[0, i * 0.018, 0]} material={M.steelDark} />
    ))}
  </group>
);

/** Cabinet door outline + handle on a +Z face. */
export const Door: React.FC<{ p: V3; w: number; h: number; handle?: "left" | "right" }> = ({ p, w, h, handle = "right" }) => (
  <group position={p}>
    <mesh geometry={rbox(w, h, 0.008, 0.004)} material={M.white} />
    <mesh geometry={rbox(w - 0.012, 0.004, 0.009, 0.001)} position={[0, h / 2 - 0.004, 0]} material={M.panel} />
    <mesh
      geometry={rbox(0.014, 0.09, 0.02, 0.006)}
      position={[(handle === "right" ? 1 : -1) * (w / 2 - 0.035), 0, 0.012]}
      material={M.dark}
    />
  </group>
);

// ---- wafer -----------------------------------------------------------------

const DIE = 0.021; // 21 mm dies on a 300 mm wafer

/** Die centres inside a 300 mm wafer (local XZ plane), in a stable order. */
export const waferDies = (() => {
  const out: [number, number][] = [];
  const n = 14;
  for (let j = 0; j < n; j++) {
    const row: [number, number][] = [];
    for (let i = 0; i < n; i++) {
      const x = (i - n / 2 + 0.5) * DIE;
      const z = (j - n / 2 + 0.5) * DIE;
      if (Math.hypot(Math.abs(x) + DIE / 2, Math.abs(z) + DIE / 2) < 0.146) row.push([x, z]);
    }
    // serpentine order, like a prober stepping across the wafer
    out.push(...(j % 2 ? row.reverse() : row));
  }
  return out;
})();

let waferTexture: CanvasTexture | null = null;
const getWaferTexture = () => {
  if (waferTexture) return waferTexture;
  waferTexture = canvasTex(1024, 1024, (g) => {
    const cx = 512;
    const grad = g.createConicGradient(0, cx, cx);
    ["#7dd3fc", "#a78bfa", "#f472b6", "#fbbf24", "#34d399", "#60a5fa", "#7dd3fc"].forEach((c, i, a) =>
      grad.addColorStop(i / (a.length - 1), c),
    );
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 1024);
    const radial = g.createRadialGradient(cx, cx, 0, cx, cx, 512);
    radial.addColorStop(0, "rgba(255,255,255,0.35)");
    radial.addColorStop(1, "rgba(40,40,70,0.25)");
    g.fillStyle = radial;
    g.fillRect(0, 0, 1024, 1024);
    // die streets
    const px = (DIE / 0.3) * 1024;
    g.strokeStyle = "rgba(30,30,50,0.55)";
    g.lineWidth = 3;
    for (let k = -7; k <= 7; k++) {
      const v = cx + k * px;
      g.beginPath();
      g.moveTo(v, 0);
      g.lineTo(v, 1024);
      g.moveTo(0, v);
      g.lineTo(1024, v);
      g.stroke();
    }
  });
  return waferTexture;
};

/**
 * 300 mm silicon wafer lying flat (top face +Y), iridescent with a die grid.
 * `tested` (0..1) colours dies green in serpentine order (a few fail red);
 * `diced` shows the cut gaps between dies.
 */
export const Wafer: React.FC<{ p?: V3; rot?: V3; tested?: number; scale?: number }> = ({
  p,
  rot,
  tested = 0,
  scale = 1,
}) => {
  const tex = getWaferTexture();
  const mat = useMemo(
    () =>
      new MeshPhysicalMaterial({
        map: tex,
        metalness: 0.55,
        roughness: 0.18,
        iridescence: 0.8,
        iridescenceIOR: 1.5,
        clearcoat: 1,
      }),
    [tex],
  );
  const count = Math.round(tested * waferDies.length);
  const marks = useMemo(() => {
    const im = new InstancedMesh(
      rbox(DIE * 0.86, 0.0012, DIE * 0.86, 0.0004),
      new MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.5 }),
      waferDies.length,
    );
    return im;
  }, []);
  useMemo(() => {
    const o = new Object3D();
    const rnd = seeded(5);
    const col = new Color();
    waferDies.forEach(([x, z], i) => {
      const bad = rnd() < 0.07;
      o.position.set(x, 0.0012, z);
      o.scale.setScalar(i < count ? 1 : 0.0001);
      o.updateMatrix();
      marks.setMatrixAt(i, o.matrix);
      marks.setColorAt(i, col.set(bad ? "#ef4444" : "#22c55e"));
    });
    marks.instanceMatrix.needsUpdate = true;
    if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
    marks.count = waferDies.length;
  }, [count, marks]);
  return (
    <group position={p} rotation={rot} scale={scale}>
      <mesh geometry={cyl(0.15, 0.15, 0.0016, 96)} material={mat} />
      <mesh geometry={cyl(0.1502, 0.1502, 0.0012, 96, true)} material={M.steelDark} />
      {count > 0 ? <primitive object={marks} /> : null}
    </group>
  );
};

/**
 * Cylindrical (or conical) wall with a wedge cut away so the inside shows.
 * The cut is centred on `cut` radians (0 = facing +Z, positive toward +X)
 * and is `open` radians wide. Thickness t; both cut faces are closed.
 */
export const CutShell: React.FC<{
  r: number;
  r2?: number;
  h: number;
  t?: number;
  y: number;
  cut?: number;
  open?: number;
  m?: Material;
  mi?: Material;
}> = ({ r, r2, h, t = 0.02, y, cut = 0.4, open = 1.9, m = M.steel, mi = M.inner }) => {
  const rb = r2 ?? r;
  const t0 = cut + open / 2;
  const tl = Math.PI * 2 - open;
  const face = (theta: number, key: string) => {
    const rm = (r + rb) / 2 - t / 2;
    return (
      <mesh
        key={key}
        geometry={rbox(0.004, h, t, 0.001)}
        position={[Math.sin(theta) * rm, 0, Math.cos(theta) * rm]}
        rotation={[0, theta, 0]}
        material={m}
      />
    );
  };
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={cyl(r, rb, h, 64, true, t0, tl)} material={m} />
      <mesh geometry={cyl(r - t, rb - t, h, 64, true, t0, tl)} material={mi} />
      {face(t0, "a")}
      {face(t0 + tl, "b")}
    </group>
  );
};

/** Solid cylinder with the same wedge removed (e.g. a melt pool or block), cut faces closed. */
export const CutSolid: React.FC<{
  r: number;
  h: number;
  y: number;
  cut?: number;
  open?: number;
  m?: Material;
  /** Material for the top cap (e.g. a textured melt surface). */
  mTop?: Material;
}> = ({ r, h, y, cut = 0.4, open = 1.9, m = M.steel, mTop }) => {
  const t0 = cut + open / 2;
  const tl = Math.PI * 2 - open;
  return (
    <group position={[0, y, 0]}>
      <mesh geometry={cyl(r, r, h, 64, false, t0, tl)} material={mTop ? [m, mTop, m] : m} />
      {[t0, t0 + tl].map((th, i) => (
        <mesh
          key={i}
          geometry={rbox(0.003, h, r, 0.001)}
          position={[(Math.sin(th) * r) / 2, 0, (Math.cos(th) * r) / 2]}
          rotation={[0, th, 0]}
          material={m}
        />
      ))}
    </group>
  );
};

/** Torus ring with the wedge removed, lying flat (axis y). */
export const CutRing: React.FC<{ r: number; tube: number; y: number; cut?: number; open?: number; m?: Material }> = ({
  r,
  tube,
  y,
  cut = 0.4,
  open = 1.9,
  m = M.steel,
}) => (
  <group position={[0, y, 0]} rotation={[0, cut - (Math.PI / 2 + open / 2), 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={m}>
      <torusGeometry args={[r, tube, 10, 64, Math.PI * 2 - open]} />
    </mesh>
  </group>
);

/** Straight rod/ray from a to b; t (0..1) grows it from a. For light beams and rods. */
export const Ray: React.FC<{ a: V3; b: V3; r?: number; m?: Material; t?: number }> = ({ a, b, r = 0.006, m = M.steel, t = 1 }) => {
  if (t <= 0.001) return null;
  const va = new Vector3(...a);
  const vb = va.clone().lerp(new Vector3(...b), t);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), dir.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} scale={[1, len, 1]} material={m}>
      <cylinderGeometry args={[r, r, 1, 12]} />
    </mesh>
  );
};
