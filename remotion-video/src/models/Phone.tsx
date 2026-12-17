import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { staticFile } from "remotion";
import {
  CanvasTexture,
  CatmullRomCurve3,
  DoubleSide,
  SRGBColorSpace,
  type Texture,
  TubeGeometry,
  Vector3,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { planarUV, polySlab, slab } from "./geometry";
import { Mainboard } from "./Mainboard";

/**
 * Phone modelled after the user's exploded-view reference (natural titanium),
 * at iPhone 17 Pro Max size: 163.4 x 78.0 x 8.75 mm (Apple spec).
 * Units: 1 = 1 cm. Screen faces +Z, back faces -Z, top is +Y.
 * Layers, front to back: cover glass, OLED, Face ID / front camera,
 * midframe (heat pipes, graphite), battery, KiCad logic board, bottom
 * speaker module with the KiCad USB-C port, rear frame (cameras, MagSafe),
 * back glass, lens protector.
 * No Apple logo and no Apple wallpaper: both are left out on purpose.
 */
export const PHONE = { w: 7.8, h: 16.34, d: 0.875, r: 1.25 } as const;

export const USB_C_URL = staticFile("models/kicad_usb_c.glb");

export type PhoneLayer =
  | "cover"
  | "display"
  | "faceid"
  | "midframe"
  | "battery"
  | "board"
  | "speaker"
  | "rear"
  | "back"
  | "protector";

/** How far each layer travels along Z when fully exploded (cm). */
export const EXPLODE_Z: Record<PhoneLayer, number> = {
  cover: 9.6,
  display: 7.4,
  faceid: 6.0,
  midframe: 4.3,
  battery: 2.2,
  board: 0,
  speaker: -1.2,
  rear: -2.8,
  back: -4.9,
  protector: -6.8,
};

const TITANIUM = { color: "#8e8a84", metalness: 0.8, roughness: 0.35 } as const;
const SILVER = { color: "#b9b7b2", metalness: 0.75, roughness: 0.4 } as const;
const DARK = { color: "#1d1e21", metalness: 0.2, roughness: 0.6 } as const;
const COPPER = { color: "#c98b62", metalness: 0.85, roughness: 0.3 } as const;
const FLEX_ORANGE = { color: "#d58a3a", metalness: 0.15, roughness: 0.45 } as const;

type Mat = { color: string; metalness: number; roughness: number };

const canvas = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

/** Original soft pastel wallpaper (not Apple's) with the Dynamic Island. */
const makeWallpaper = () =>
  canvas(780, 1634, (g) => {
    const W = 780;
    const H = 1634;
    g.fillStyle = "#000";
    g.fillRect(0, 0, W, H);
    g.save();
    g.beginPath();
    g.roundRect(10, 10, W - 20, H - 20, 100);
    g.clip();
    const bg = g.createLinearGradient(0, 0, W * 0.4, H);
    bg.addColorStop(0, "#241f5c");
    bg.addColorStop(0.5, "#5b3a9e");
    bg.addColorStop(1, "#d9826f");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const blob = (x: number, y: number, r: number, col: string) => {
      const grad = g.createRadialGradient(x, y, 0, x, y, r);
      grad.addColorStop(0, col);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = grad;
      g.fillRect(x - r, y - r, 2 * r, 2 * r);
    };
    blob(160, 380, 440, "rgba(56,189,248,0.5)");
    blob(660, 820, 480, "rgba(244,114,182,0.45)");
    blob(240, 1300, 500, "rgba(251,191,36,0.4)");
    blob(640, 1520, 320, "rgba(52,211,153,0.3)");
    // Smooth ribbons
    for (let i = 0; i < 5; i++) {
      const y = 520 + i * 170;
      g.strokeStyle = `rgba(255,255,255,${0.26 - i * 0.035})`;
      g.lineWidth = 26 - i * 3;
      g.lineCap = "round";
      g.beginPath();
      g.moveTo(-40, y + 120);
      g.bezierCurveTo(W * 0.35, y - 160, W * 0.6, y + 260, W + 40, y - 30);
      g.stroke();
    }
    g.restore();
    g.fillStyle = "#000";
    g.beginPath();
    g.roundRect(W / 2 - 64, 40, 128, 38, 19);
    g.fill();
  });

/** Fine print on the battery wrap: dashes only, no real words. */
const makeBatteryLabel = () =>
  canvas(1024, 600, (g) => {
    g.clearRect(0, 0, 1024, 600);
    let seed = 7;
    const rnd = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    g.fillStyle = "rgba(205,205,212,0.6)";
    for (let line = 0; line < 9; line++) {
      let x = 40;
      const y = 60 + line * 46;
      const end = line % 3 === 2 ? 560 : 940;
      while (x < end) {
        const wd = 20 + rnd() * 90;
        g.fillRect(x, y, Math.min(wd, end - x), 12);
        x += wd + 12;
      }
    }
    g.strokeStyle = "rgba(205,205,212,0.6)";
    g.lineWidth = 5;
    g.beginPath();
    g.arc(880, 500, 48, 0, Math.PI * 2);
    g.stroke();
  });

/** Copper coil windings for the MagSafe ring (RingGeometry UVs are planar). */
const makeCoil = () =>
  canvas(1024, 1024, (g) => {
    g.fillStyle = "#6b3f25";
    g.fillRect(0, 0, 1024, 1024);
    for (let r = 100; r < 512; r += 9) {
      g.strokeStyle = (r / 9) % 2 < 1 ? "#e0a074" : "#c47c4e";
      g.lineWidth = 6;
      g.beginPath();
      g.arc(512, 512, r, 0, Math.PI * 2);
      g.stroke();
    }
  });

/** Speaker mesh: dark holes on brushed silver. */
const makeGrille = () =>
  canvas(256, 128, (g) => {
    g.fillStyle = "#bdbbb6";
    g.fillRect(0, 0, 256, 128);
    g.fillStyle = "#3a3a3e";
    for (let y = 10; y < 128; y += 12) {
      for (let x = 10 + ((y / 12) % 2) * 6; x < 256; x += 12) {
        g.beginPath();
        g.arc(x, y, 3.2, 0, Math.PI * 2);
        g.fill();
      }
    }
  });

const Box: React.FC<{
  s: [number, number, number];
  p: [number, number, number];
  m: Mat;
  rz?: number;
}> = ({ s, p, m, rz = 0 }) => (
  <mesh position={p} rotation={[0, 0, rz]}>
    <boxGeometry args={s} />
    <meshStandardMaterial {...m} />
  </mesh>
);

const RBox: React.FC<{
  s: [number, number, number];
  p: [number, number, number];
  m: Mat;
  radius?: number;
}> = ({ s, p, m, radius = 0.06 }) => {
  const [sx, sy, sz] = s;
  const geo = useMemo(() => new RoundedBoxGeometry(sx, sy, sz, 3, radius), [sx, sy, sz, radius]);
  return (
    <mesh geometry={geo} position={p}>
      <meshStandardMaterial {...m} />
    </mesh>
  );
};

/** Disc facing +Z (or -Z with back), for lenses, flash, screws. */
const Disc: React.FC<{
  r: number;
  p: [number, number, number];
  h?: number;
  color: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  glossy?: boolean;
}> = ({ r, p, h = 0.02, color, metalness = 0.2, roughness = 0.3, emissive, glossy }) => (
  <mesh position={p} rotation={[Math.PI / 2, 0, 0]}>
    <cylinderGeometry args={[r, r, h, 48]} />
    <meshPhysicalMaterial
      color={color}
      metalness={metalness}
      roughness={roughness}
      emissive={emissive ?? "#000"}
      emissiveIntensity={emissive ? 0.5 : 0}
      clearcoat={glossy ? 1 : 0}
      clearcoatRoughness={0.05}
    />
  </mesh>
);

/** Rear camera lens as seen through the back glass: titanium ring, black glass. */
const Lens: React.FC<{ x: number; y: number; z: number }> = ({ x, y, z }) => (
  <group position={[x, y, z]}>
    <Disc r={0.72} h={0.16} p={[0, 0, -0.08]} {...TITANIUM} />
    <Disc r={0.6} h={0.02} p={[0, 0, -0.165]} color="#060608" roughness={0.06} glossy />
    <Disc r={0.4} h={0.02} p={[0, 0, -0.17]} color="#0f1a36" metalness={0.6} roughness={0.05} glossy />
    <Disc r={0.15} h={0.01} p={[0, 0, -0.18]} color="#1d2d5c" metalness={0.9} roughness={0.02} glossy />
  </group>
);

/** Rear camera module body on the rear frame (lens facing -Z). */
const CameraModule: React.FC<{ x: number; y: number; sensor?: boolean }> = ({ x, y, sensor }) => (
  <group position={[x, y, -0.25]}>
    <RBox s={[1.25, 1.25, 0.26]} p={[0, 0, 0]} m={{ color: "#2b2c30", metalness: 0.4, roughness: 0.45 }} />
    {sensor ? (
      <mesh position={[0, 0, -0.135]}>
        <boxGeometry args={[0.78, 0.62, 0.02]} />
        <meshPhysicalMaterial
          color="#4a3a86"
          metalness={0.7}
          roughness={0.18}
          iridescence={1}
          iridescenceIOR={1.6}
          clearcoat={1}
        />
      </mesh>
    ) : (
      <>
        <Disc r={0.5} h={0.12} p={[0, 0, -0.17]} color="#1a1b1e" metalness={0.5} roughness={0.35} />
        <Disc r={0.36} h={0.02} p={[0, 0, -0.235]} color="#0e1a38" metalness={0.6} roughness={0.05} glossy />
        <Disc r={0.12} h={0.01} p={[0, 0, -0.245]} color="#2a4a8a" metalness={0.9} roughness={0.02} glossy />
      </>
    )}
  </group>
);

/** Flat flex cable segment (ribbon), visible from both sides. */
const Flex: React.FC<{
  s: [number, number];
  p: [number, number, number];
  m?: Mat;
}> = ({ s, p, m = FLEX_ORANGE }) => (
  <mesh position={p}>
    <boxGeometry args={[s[0], s[1], 0.012]} />
    <meshStandardMaterial {...m} />
  </mesh>
);

const Connector: React.FC<{ p: [number, number, number]; w?: number; h?: number }> = ({
  p,
  w = 0.42,
  h = 0.34,
}) => (
  <group position={p}>
    <Box s={[w, h, 0.06]} p={[0, 0, 0]} m={DARK} />
    <Box s={[w * 0.8, h * 0.35, 0.065]} p={[0, 0, 0]} m={{ color: "#c9a25a", metalness: 0.9, roughness: 0.3 }} />
  </group>
);

const USBC: React.FC = () => {
  const gltf = useLoader(GLTFLoader, USB_C_URL);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  return <primitive object={scene} scale={100} />;
};

/** Plastic antenna breaks across the titanium band. */
const AntennaLines: React.FC<{ depth: number }> = ({ depth }) => {
  const { w, h } = PHONE;
  return (
    <>
      {[
        [-w / 2, 5.9, 0.03, 0.06],
        [w / 2, 5.9, 0.03, 0.06],
        [-w / 2, -6.4, 0.03, 0.06],
        [w / 2, -6.4, 0.03, 0.06],
        [-2.3, h / 2, 0.06, 0.03],
        [2.3, -h / 2, 0.06, 0.03],
      ].map(([x, y, sx, sy], i) => (
        <Box key={i} s={[sx, sy, depth - 0.07]} p={[x, y, 0]} m={{ color: "#3b3c40", metalness: 0.1, roughness: 0.6 }} />
      ))}
    </>
  );
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export const Phone: React.FC<{
  /** 0 = closed phone, 1 = fully exploded along Z. */
  explode?: number;
  /** Screen brightness, 0 = off (black glass). */
  screenOn?: number;
  /** Turn the rear frame, back glass and protector to show their outside (0..1). */
  flipBack?: number;
  /** Chips lifting off the logic board (defaults to explode). */
  boardLift?: number;
  /** Multiplies the exploded distances (catalog-style layouts use ~2). */
  spread?: number;
  hide?: PhoneLayer[];
  /** Replaces the wallpaper (e.g. a scrolling feed). */
  screenMap?: Texture;
  /** Passed to the logic board, e.g. to hide the SoC until it is placed. */
  boardHide?: string[];
}> = ({ explode = 0, screenOn = 0, flipBack = 0, boardLift, spread = 1, hide = [], screenMap, boardHide }) => {
  const { w, h, r } = PHONE;
  const e = explode;
  const wall = 0.16;
  const hole = { w: w - 2 * wall, h: h - 2 * wall, r: r - wall };

  const geo = useMemo(() => {
    const pipe = (sx: number) =>
      new TubeGeometry(
        new CatmullRomCurve3(
          [
            [0.26, -2.2],
            [0.26, 1.2],
            [0.3, 2.8],
            [0.55, 3.55],
            [0.92, 3.5],
            [1.08, 3.05],
          ].map(([x, y]) => new Vector3(x * sx, y, 0)),
        ),
        96,
        0.15,
        12,
        false,
      );
    return {
      cover: slab(w - 0.02, h - 0.02, 0.0525, r - 0.01, 0.02),
      coverBorder: slab(w - 0.04, h - 0.04, 0.006, r - 0.02, 0, {
        w: w - 0.46,
        h: h - 0.46,
        r: r - 0.23,
      }),
      island: slab(1.9, 0.55, 0.008, 0.275, 0),
      display: planarUV(slab(w - 0.34, h - 0.34, 0.045, r - 0.17, 0.01), w - 0.34, h - 0.34),
      ringFront: slab(w, h, 0.265, r, 0.03, hole),
      ringRear: slab(w, h, 0.51, r, 0.03, hole),
      plate: slab(w - 0.3, h - 0.3, 0.04, r - 0.15, 0.01),
      pipeL: pipe(-1),
      pipeR: pipe(1),
      battery: polySlab(
        [
          [-3.3, -6.35],
          [3.25, -6.35],
          [3.25, -2.15],
          [-0.15, -2.15],
          [-0.15, 3.1],
          [-3.3, 3.1],
        ],
        0.3,
        0.4,
        0.04,
      ),
      backGlass: slab(w - 0.02, h - 0.02, 0.0475, r - 0.01, 0.02),
      bump: slab(3.75, 3.95, 0.12, 0.85, 0.04),
      protector: slab(3.85, 4.05, 0.04, 0.9, 0.012),
      button: slab(0.08, 1.0, 0.26, 0.04, 0.025),
    };
  }, [w, h, r]);

  const tex = useMemo(
    () => ({
      wallpaper: makeWallpaper(),
      label: makeBatteryLabel(),
      coil: makeCoil(),
      grille: makeGrille(),
    }),
    [],
  );

  // The lens protector is an accessory: shown only once the phone opens up.
  const show = (l: PhoneLayer) => !hide.includes(l) && (l !== "protector" || e > 0.02);
  const z = (l: PhoneLayer) => e * EXPLODE_Z[l] * spread;
  const flipRot: [number, number, number] = [0, Math.PI * flipBack, 0];
  // Display flex cables unfold once the layers part, so they never poke
  // out of the closed phone.
  const unfold = clamp01((e - 0.05) / 0.25);

  // Camera cluster sits top-left seen from the back, i.e. top-right (+X) in
  // front coordinates.
  const cam = { x: 1.85, y: 5.97 };
  const lenses: [number, number][] = [
    [0.85, 0.95],
    [-0.75, 0],
    [0.85, -0.95],
  ];
  const screws: [number, number][] = [
    [-3.3, 7.55], [3.3, 7.55], [-3.3, -7.55], [3.3, -7.55], [-3.38, 2], [3.38, 2],
    [-3.38, -3], [3.38, -3], [-1.2, -7.35], [1.2, -7.35], [0, 6.25], [-2.4, 0.9], [2.4, -4.8],
  ];

  return (
    <group>
      {/* 1. Cover glass with black border and Dynamic Island cut-out print */}
      {show("cover") ? (
        <group position={[0, 0, 0.41125 + z("cover")]}>
          <mesh geometry={geo.cover} renderOrder={2}>
            <meshPhysicalMaterial
              color="#dbe9ee"
              transparent
              opacity={0.1}
              roughness={0.04}
              metalness={0}
              clearcoat={1}
              clearcoatRoughness={0.02}
              envMapIntensity={0.2}
              depthWrite={false}
            />
          </mesh>
          <mesh geometry={geo.coverBorder} position={[0, 0, -0.02]}>
            <meshBasicMaterial color="#020203" />
          </mesh>
          <mesh geometry={geo.island} position={[0, h / 2 - 0.62, -0.02]}>
            <meshBasicMaterial color="#020203" />
          </mesh>
        </group>
      ) : null}

      {/* 2. OLED display with its flex cables */}
      {show("display") ? (
        <group position={[0, 0, 0.3525 + z("display")]}>
          <mesh geometry={geo.display}>
            <meshPhysicalMaterial
              color="#060608"
              emissiveMap={screenMap ?? tex.wallpaper}
              emissive="#ffffff"
              emissiveIntensity={screenOn * 0.85}
              roughness={0.3}
              metalness={0.1}
              envMapIntensity={0.4}
            />
          </mesh>
          {unfold > 0 ? (
            <>
              <group position={[w / 2 - 0.55, -2.3, -0.03]} scale={[unfold, 1, 1]}>
                <Flex s={[1.35, 0.5]} p={[0.675, 0, 0]} />
                <Connector p={[1.35, 0, -0.03]} w={0.38} h={0.52} />
              </group>
              <group position={[1.7, -h / 2 + 0.6, -0.03]} scale={[1, unfold, 1]}>
                <Flex s={[0.55, 1.6]} p={[0, -0.8, 0]} m={DARK} />
                <Flex s={[1.3, 0.4]} p={[0.5, -1.55, 0.002]} m={DARK} />
                <Connector p={[1.15, -1.55, -0.03]} w={0.36} h={0.46} />
              </group>
            </>
          ) : null}
        </group>
      ) : null}

      {/* 3. Face ID and front camera modules on a bracket */}
      {show("faceid") ? (
        <group position={[0, h / 2 - 0.77, 0.3 + z("faceid")]}>
          <Box s={[2.9, 0.72, 0.03]} p={[0, 0, -0.03]} m={SILVER} />
          <RBox s={[0.6, 0.52, 0.12]} p={[-0.95, 0, 0]} m={DARK} radius={0.04} />
          <Disc r={0.16} p={[-0.95, 0, 0.065]} color="#0d1530" roughness={0.05} glossy />
          <RBox s={[0.44, 0.42, 0.12]} p={[-0.32, 0.02, 0]} m={DARK} radius={0.04} />
          <Disc r={0.1} p={[-0.32, 0.02, 0.065]} color="#141418" roughness={0.1} glossy />
          <RBox s={[0.6, 0.6, 0.12]} p={[0.48, 0, 0]} m={DARK} radius={0.04} />
          <Disc r={0.2} p={[0.48, 0, 0.065]} color="#0d1530" roughness={0.05} glossy />
          <Disc r={0.08} p={[0.48, 0, 0.07]} color="#25407a" metalness={0.9} roughness={0.02} glossy />
          <RBox s={[0.26, 0.22, 0.08]} p={[1.05, 0.08, 0]} m={DARK} radius={0.03} />
          <Flex s={[0.22, 1.15]} p={[0.48, -0.85, -0.04]} m={DARK} />
          <Connector p={[0.48, -1.45, -0.04]} w={0.36} h={0.3} />
        </group>
      ) : null}

      {/* 4. Midframe: front half of the titanium band + inner plate,
          graphite sheet and two copper heat pipes */}
      {show("midframe") ? (
        <group position={[0, 0, z("midframe")]}>
          <group position={[0, 0, 0.2525]}>
            <mesh geometry={geo.ringFront}>
              <meshStandardMaterial {...TITANIUM} />
            </mesh>
            <AntennaLines depth={0.265} />
          </group>
          <mesh geometry={geo.plate} position={[0, 0, 0.24]}>
            <meshStandardMaterial color="#a19e99" metalness={0.65} roughness={0.48} />
          </mesh>
          {/* graphite */}
          <Disc r={2.1} h={0.01} p={[0, -0.7, 0.265]} color="#1b1b1e" metalness={0} roughness={0.8} />
          <Box s={[1.3, 4.1, 0.01]} p={[0, -4.25, 0.265]} m={{ color: "#1b1b1e", metalness: 0, roughness: 0.8 }} />
          <Box s={[1.7, 1.3, 0.01]} p={[-1.6, 4.05, 0.265]} m={{ color: "#1b1b1e", metalness: 0, roughness: 0.8 }} />
          <Box s={[1.1, 0.8, 0.01]} p={[1.55, 2.85, 0.265]} m={{ color: "#1b1b1e", metalness: 0, roughness: 0.8 }} />
          {/* heat pipes, flattened like real vapour pipes */}
          {[geo.pipeL, geo.pipeR].map((g, i) => (
            <mesh key={i} geometry={g} position={[0, 0, 0.3]} scale={[1, 1, 0.38]}>
              <meshStandardMaterial {...COPPER} />
            </mesh>
          ))}
          {screws.map(([x, y], i) => (
            <group key={i}>
              <Disc r={0.1} h={0.06} p={[x, y, 0.29]} {...SILVER} />
              <Disc r={0.045} h={0.062} p={[x, y, 0.292]} color="#2a2a2e" />
            </group>
          ))}
          {/* raised brackets and pads along the edges */}
          {[
            [-3.42, 5.1, 0.22, 1.1], [-3.42, -0.6, 0.22, 1.6], [-3.42, -5.2, 0.22, 1.2],
            [3.42, 4.6, 0.22, 1.4], [3.42, -1.2, 0.22, 1.0], [3.42, -5.6, 0.22, 1.3],
            [-1.9, -6.6, 1.4, 0.35], [1.9, -6.6, 1.4, 0.35], [0, 5.55, 2.6, 0.3],
          ].map(([x, y, sx, sy], i) => (
            <Box key={i} s={[sx, sy, 0.05]} p={[x, y, 0.285]} m={SILVER} />
          ))}
          {/* top: earpiece and sensors; bottom: cut-outs */}
          <RBox s={[1.6, 0.36, 0.08]} p={[-1.5, 7.35, 0.3]} m={DARK} radius={0.03} />
          <RBox s={[0.55, 0.4, 0.08]} p={[1.9, 7.15, 0.3]} m={DARK} radius={0.03} />
          <RBox s={[0.35, 0.35, 0.08]} p={[2.6, 6.6, 0.3]} m={DARK} radius={0.03} />
          <RBox s={[1.7, 0.75, 0.02]} p={[-1.75, -7.15, 0.262]} m={{ color: "#4a4a4f", metalness: 0.3, roughness: 0.6 }} radius={0.008} />
          <RBox s={[1.7, 0.75, 0.02]} p={[1.75, -7.15, 0.262]} m={{ color: "#4a4a4f", metalness: 0.3, roughness: 0.6 }} radius={0.008} />
        </group>
      ) : null}

      {/* 5. L-shaped battery with its flex tab */}
      {show("battery") ? (
        <group position={[0, 0, z("battery")]}>
          <mesh geometry={geo.battery}>
            <meshStandardMaterial color="#1f2023" metalness={0.3} roughness={0.5} />
          </mesh>
          <mesh position={[-1.25, -4.3, 0.202]}>
            <planeGeometry args={[3.6, 2.1]} />
            <meshStandardMaterial map={tex.label} transparent roughness={0.6} />
          </mesh>
          <Flex s={[0.5, 0.65]} p={[0.35, -1.85, 0.19]} m={DARK} />
          <Connector p={[0.35, -1.55, 0.22]} w={0.48} h={0.3} />
        </group>
      ) : null}

      {/* 6. KiCad logic board (components face the screen) */}
      {show("board") ? (
        <group position={[0, 0, -0.16 + z("board")]} rotation={[Math.PI / 2, 0, 0]}>
          <Mainboard lift={boardLift ?? e} hide={boardHide} />
        </group>
      ) : null}

      {/* 7. Bottom module: Taptic engine, KiCad USB-C port, loudspeaker */}
      {show("speaker") ? (
        <group position={[0, 0, z("speaker")]}>
          <Box s={[6.4, 0.95, 0.05]} p={[0, -7.05, -0.2]} m={DARK} />
          <RBox s={[2.5, 0.82, 0.34]} p={[-1.85, -7.0, -0.02]} m={{ color: "#1b1c1f", metalness: 0.3, roughness: 0.45 }} />
          <Box s={[1.1, 0.42, 0.01]} p={[-1.85, -7.0, 0.155]} m={SILVER} />
          <group position={[0, -h / 2 + 0.43, -0.15]}>
            <USBC />
          </group>
          <RBox s={[1.75, 0.8, 0.3]} p={[2.05, -7.0, -0.04]} m={SILVER} radius={0.05} />
          <mesh position={[2.05, -7.0, 0.112]}>
            <planeGeometry args={[1.5, 0.6]} />
            <meshStandardMaterial map={tex.grille} metalness={0.6} roughness={0.45} />
          </mesh>
          <Flex s={[0.9, 0.28]} p={[-0.2, -6.5, -0.17]} m={DARK} />
        </group>
      ) : null}

      {/* 8. Rear frame: back half of the band, buttons, rear cameras,
          flex cables and the MagSafe coil */}
      {show("rear") ? (
        <group position={[0, 0, z("rear")]} rotation={flipRot}>
          <group position={[0, 0, -0.135]}>
            <mesh geometry={geo.ringRear}>
              <meshStandardMaterial {...TITANIUM} />
            </mesh>
            <AntennaLines depth={0.51} />
          </group>
          {/* buttons: Action + volume (left), side button + camera control (right) */}
          <mesh geometry={geo.button} position={[-w / 2 - 0.02, 4.6, -0.03]} scale={[1, 0.55, 1]}>
            <meshStandardMaterial {...TITANIUM} />
          </mesh>
          <mesh geometry={geo.button} position={[-w / 2 - 0.02, 3.1, -0.03]}>
            <meshStandardMaterial {...TITANIUM} />
          </mesh>
          <mesh geometry={geo.button} position={[-w / 2 - 0.02, 1.7, -0.03]}>
            <meshStandardMaterial {...TITANIUM} />
          </mesh>
          <mesh geometry={geo.button} position={[w / 2 + 0.02, 3.3, -0.03]} scale={[1, 1.6, 1]}>
            <meshStandardMaterial {...TITANIUM} />
          </mesh>
          <mesh geometry={geo.button} position={[w / 2 + 0.01, -2.4, -0.03]} scale={[1, 1.4, 1]}>
            <meshPhysicalMaterial color="#6f6c68" metalness={0.4} roughness={0.15} clearcoat={1} />
          </mesh>
          {/* bottom edge: USB-C opening and speaker holes */}
          <RBox s={[0.95, 0.05, 0.3]} p={[0, -h / 2 + 0.005, -0.03]} m={{ color: "#0b0b0c", metalness: 0, roughness: 0.6 }} radius={0.02} />
          {[-2.5, -2.15, -1.8, -1.45, 1.45, 1.8, 2.15, 2.5].map((x) => (
            <mesh key={x} position={[x, -h / 2 + 0.005, -0.03]}>
              <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
              <meshStandardMaterial color="#0b0b0c" roughness={0.6} />
            </mesh>
          ))}
          {/* camera cluster */}
          <group position={[cam.x, cam.y, 0]}>
            <Box s={[3.55, 3.75, 0.04]} p={[0, 0, -0.1]} m={SILVER} />
            <CameraModule x={0.85} y={0.95} />
            <CameraModule x={0.85} y={-0.95} />
            <CameraModule x={-0.75} y={0} sensor />
            <RBox s={[0.62, 0.52, 0.18]} p={[-0.85, 1.25, -0.22]} m={DARK} radius={0.04} />
            <Disc r={0.2} p={[-0.85, 1.25, -0.315]} color="#f1e7cf" emissive="#fff1d6" roughness={0.2} glossy />
            <RBox s={[0.62, 0.55, 0.18]} p={[-0.85, -1.27, -0.22]} m={DARK} radius={0.04} />
            <Disc r={0.12} p={[-0.95, -1.27, -0.315]} color="#09090b" roughness={0.05} glossy />
            <Disc r={0.09} p={[-0.7, -1.27, -0.315]} color="#09090b" roughness={0.05} glossy />
          </group>
          <Flex s={[0.42, 1.25]} p={[2.7, 3.75, -0.3]} />
          <Flex s={[1.15, 0.36]} p={[2.3, 3.15, -0.3]} />
          <Connector p={[1.75, 3.15, -0.33]} w={0.36} h={0.46} />
          <Flex s={[0.32, 0.95]} p={[1.1, 3.95, -0.3]} />
          <Connector p={[1.1, 3.4, -0.33]} w={0.4} h={0.3} />
          <Flex s={[0.36, 2.2]} p={[-0.05, 3.85, -0.3]} m={DARK} />
          <Box s={[0.42, 0.55, 0.05]} p={[-0.05, 2.65, -0.32]} m={SILVER} />
          {/* MagSafe: coil, magnet ring, alignment tab */}
          <group position={[0, -1.3, -0.36]}>
            <mesh position={[0, 0, 0.012]}>
              <circleGeometry args={[2.45, 96]} />
              <meshStandardMaterial color="#77756f" metalness={0.6} roughness={0.5} side={DoubleSide} />
            </mesh>
            <mesh>
              <ringGeometry args={[0.42, 1.85, 128, 1]} />
              <meshStandardMaterial map={tex.coil} metalness={0.85} roughness={0.32} side={DoubleSide} />
            </mesh>
            {Array.from({ length: 16 }, (_, i) => (
              <mesh key={i} position={[0, 0, -0.004]}>
                <ringGeometry args={[1.98, 2.36, 8, 1, (i / 16) * Math.PI * 2 + 0.02, (Math.PI * 2) / 16 - 0.04]} />
                <meshStandardMaterial color="#a8a6a1" metalness={0.75} roughness={0.35} side={DoubleSide} />
              </mesh>
            ))}
            <Box s={[0.42, 0.42, 0.03]} p={[0, 0, -0.01]} m={{ color: "#8d8b86", metalness: 0.6, roughness: 0.4 }} />
            <Box s={[0.2, 0.2, 0.035]} p={[0, 0, -0.012]} m={DARK} />
            <Box s={[0.38, 1.75, 0.02]} p={[0, -3.25, 0]} m={{ color: "#8d8b86", metalness: 0.6, roughness: 0.45 }} />
            <Box s={[0.6, 0.42, 0.025]} p={[0, -4.2, 0]} m={{ color: "#8d8b86", metalness: 0.6, roughness: 0.45 }} />
            <Box s={[0.55, 0.38, 0.02]} p={[1.85, 1.65, 0]} rz={-Math.PI / 4} m={{ color: "#8d8b86", metalness: 0.6, roughness: 0.45 }} />
          </group>
        </group>
      ) : null}

      {/* 9. Back glass: frosted natural-titanium glass with the camera bump */}
      {show("back") ? (
        <group position={[0, 0, z("back")]} rotation={flipRot}>
          <mesh geometry={geo.backGlass} position={[0, 0, -0.41375]}>
            <meshPhysicalMaterial color="#a19d97" metalness={0.15} roughness={0.5} clearcoat={0.2} clearcoatRoughness={0.4} />
          </mesh>
          <group position={[cam.x, cam.y, 0]}>
            <mesh geometry={geo.bump} position={[0, 0, -0.4975]}>
              <meshPhysicalMaterial color="#9f9b95" metalness={0.2} roughness={0.32} clearcoat={0.5} clearcoatRoughness={0.2} />
            </mesh>
            {lenses.map(([x, y]) => (
              <Lens key={`${x}${y}`} x={x} y={y} z={-0.5575} />
            ))}
            <Disc r={0.27} p={[-0.85, 1.2, -0.565]} color="#efe6d2" emissive="#fff6e8" roughness={0.15} glossy />
            <Disc r={0.25} p={[-0.85, -1.22, -0.565]} color="#08080a" roughness={0.05} glossy />
            <Disc r={0.05} p={[-0.35, 0.95, -0.562]} color="#08080a" roughness={0.3} />
          </group>
        </group>
      ) : null}

      {/* 10. Clear lens protector with rings */}
      {show("protector") ? (
        <group position={[0, 0, z("protector")]} rotation={flipRot}>
          <group position={[cam.x, cam.y, 0]}>
          <mesh geometry={geo.protector} position={[0, 0, -0.745]} renderOrder={2}>
            <meshPhysicalMaterial
              color="#d6eef5"
              transparent
              opacity={0.2}
              roughness={0.03}
              clearcoat={1}
              depthWrite={false}
            />
          </mesh>
          {lenses.map(([x, y]) => (
            <mesh key={`${x}${y}`} position={[x, y, -0.745]}>
              <torusGeometry args={[0.74, 0.035, 12, 64]} />
              <meshStandardMaterial color="#cfccc6" metalness={0.85} roughness={0.25} />
            </mesh>
          ))}
          <mesh position={[-0.85, 1.2, -0.745]}>
            <torusGeometry args={[0.31, 0.025, 10, 48]} />
            <meshStandardMaterial color="#cfccc6" metalness={0.85} roughness={0.25} />
          </mesh>
          </group>
        </group>
      ) : null}
    </group>
  );
};
