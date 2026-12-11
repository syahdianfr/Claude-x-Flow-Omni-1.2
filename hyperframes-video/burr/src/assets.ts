// Poly Haven CC0 assets (and procedural 1930s facade textures) embedded in the bundle (no fetch at render time): texture diffuse maps (data URLs, decoded at
// init), simplified GLB models (scripts/fetch_polyhaven.py + the gltf-transform prep) restyled to the two-tone toon
// material so they sit in the cartoon world, and the HDRI used for the sea reflection.
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { twoTone } from "./shade";
import grass from "../assets/polyhaven/tex/leafy_grass_diff_1k.jpg";
import asphalt from "../assets/polyhaven/tex/asphalt_02_diff_1k.jpg";
import stucco from "../assets/polyhaven/tex/white_stucco_diff_1k.jpg";
import concrete from "../assets/polyhaven/tex/concrete_floor_02_diff_1k.jpg";
import lino from "../assets/polyhaven/tex/old_linoleum_flooring_01_diff_1k.jpg";
import plaster from "../assets/polyhaven/tex/painted_plaster_wall_diff_1k.jpg";
import brick from "../assets/polyhaven/tex/red_brick_03_diff_1k.jpg";
import brick2 from "../assets/polyhaven/tex/brick_wall_001_diff_1k.jpg";
import wood from "../assets/polyhaven/tex/wooden_planks_diff_1k.jpg";
import rust from "../assets/polyhaven/tex/rusty_metal_02_diff_1k.jpg";
import pave from "../assets/polyhaven/tex/concrete_pavement_diff_1k.jpg";
import terrazzo from "../assets/polyhaven/tex/terrazzo_tiles_diff_1k.jpg";
import debris from "../assets/polyhaven/tex/concrete_debris_diff_1k.jpg";
import granite from "../assets/polyhaven/tex/granite_tile_diff_1k.jpg";
import sand from "../assets/polyhaven/tex/coast_sand_01_diff_1k.jpg";
import marble from "../assets/polyhaven/tex/marble_01_diff_1k.jpg";
import tiles from "../assets/polyhaven/tex/floor_tiles_02_diff_1k.jpg";
import hdrDay from "../assets/polyhaven/hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr";
import hydrant from "../assets/models/fire_hydrant.glb";
import bench from "../assets/models/painted_wooden_bench.glb";
import desk from "../assets/models/metal_office_desk.glb";
import clipboard from "../assets/models/clipboard.glb";
import crate from "../assets/models/wooden_crate_01.glb";
import barrel from "../assets/models/Barrel_01.glb";
import ladder from "../assets/models/wooden_ladder.glb";
import lamp1 from "../assets/models/street_lamp_01.glb";
import toolbox from "../assets/models/metal_toolbox.glb";
import bucket from "../assets/models/wooden_bucket_01.glb";
import cement from "../assets/models/cement_bag.glb";
import chair from "../assets/models/WoodenChair_01.glb";
import cagelamp from "../assets/models/caged_hanging_light.glb";
import sledge from "../assets/models/sledgehammer_01.glb";
import stool from "../assets/models/bar_chair_round_01.glb";
import frame from "../assets/models/hanging_picture_frame_01.glb";
import magnifier from "../assets/models/magnifying_glass_01.glb";
import plant from "../assets/models/potted_plant_01.glb";
import vcam from "../assets/models/vintage_video_camera.glb";
import desklamp from "../assets/models/desk_lamp_arm_01.glb";
import shelf from "../assets/models/Shelf_01.glb";

const TEX_SRC = { grass, asphalt, stucco, concrete, lino, plaster, brick, brick2, wood, rust, pave, terrazzo, debris, granite, sand, marble, tiles };
const MODEL_SRC = { hydrant, bench, desk, clipboard, crate, barrel, ladder, lamp1, toolbox, bucket, cement, chair, cagelamp, sledge, stool, frame, magnifier, plant, vcam, desklamp, shelf };
/** procedural facade / frame textures drawn at init (no fetch): generic office windows, the Empire State facade (limestone
 *  piers, chrome-nickel steel mullion strips, aluminium spandrels), night versions with lit windows, the steel frame grid
 *  (alpha cut-out), a 1930 hoarding poster of the tower (a picture, no lettering) */
const PROC = ["win", "winlit", "esb", "esblit", "girder", "poster", "deco", "wtc", "glass", "tv", "clap", "falls", "modern", "names", "web", "dial", "panel", "bill0", "bill1", "bill2", "board", "shop", "brickwin", "brickwinglow", "duskwin", "store0", "store1", "store2", "code", "sepia0", "sepia1", "tapes", "slot", "carpet", "aisle", "floortile", "rack", "calendar", "starsblur", "starssharp", "galblur", "galsharp", "disship", "disair", "disscope", "foil", "solar", "mirror", "earth", "earthnear", "curtain", "frames"] as const;
export type TexName = keyof typeof TEX_SRC | (typeof PROC)[number];
export type ModelName = keyof typeof MODEL_SRC;
export const PH = { tex: {} as Record<TexName, THREE.Texture>, model: {} as Record<ModelName, THREE.Object3D>, env: null as THREE.DataTexture | null };

const u8buf = (u8: Uint8Array) => u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength) as ArrayBuffer;
const toonMats = new Map<THREE.Material, THREE.Material>();
/** restyle a Poly Haven model: two-tone Lambert with the base-colour map (alpha cut-out kept for leaves), shadows on */
const toonify = (root: THREE.Object3D, sat = 1.0) => {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const src = m.material as THREE.MeshStandardMaterial;
    let t = toonMats.get(src);
    if (!t) {
      const cut = !!src.map && (src.alphaTest > 0 || src.transparent || src.alphaMap !== null);
      t = twoTone(new THREE.MeshLambertMaterial({ map: src.map ?? null, color: src.color?.clone().multiplyScalar(sat) ?? new THREE.Color(1, 1, 1),
        alphaTest: cut ? 0.5 : 0, side: cut || src.side === THREE.DoubleSide ? THREE.DoubleSide : THREE.FrontSide }));
      if (src.map) src.map.colorSpace = THREE.SRGBColorSpace;
      toonMats.set(src, t);
    }
    m.material = t; m.castShadow = true; m.receiveShadow = true;
  });
  return root;
};

/** ground textures become neutral detail (luminance around 0.82, contrast eased): the tint alone sets the colour, so
 *  Poly Haven's brown leaf litter and warm concrete can be painted cartoon green, cool grey or lunar grey */
const GREY = new Set(["grass", "asphalt", "concrete", "plaster", "lino", "pave", "debris", "terrazzo", "rust", "granite", "sand", "marble", "tiles"]);
const greyOf = (img: HTMLImageElement) => {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const g = c.getContext("2d")!; g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, c.width, c.height), a = d.data;
  let sum = 0; for (let i = 0; i < a.length; i += 4) sum += 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
  const mean = sum / (a.length / 4) || 1;
  for (let i = 0; i < a.length; i += 4) {
    const l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2], v = Math.max(0, Math.min(255, 255 * (0.82 + 0.82 * 0.6 * (l / mean - 1))));
    a[i] = a[i + 1] = a[i + 2] = v;
  }
  g.putImageData(d, 0, 0);
  return c;
};
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
};
/** one tile = 8 x 8 window bays of 4 m (32 m): a generic 1920s office facade in grey (the material tint sets the wall colour) */
const winTile = (lit: boolean) => (g: CanvasRenderingContext2D) => {
  const C = 64;
  g.fillStyle = lit ? "#2a2c3a" : "#d2d2d2"; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    const x = k * C, y = r * C, on = lit && hh(r * 8 + k, 7) < 0.36;
    g.fillStyle = lit ? (on ? (hh(r * 8 + k, 8) < 0.5 ? "#ffd68a" : "#ffe9b8") : "#161824") : "#3e4350";
    g.fillRect(x + 18, y + 12, 28, 38);
    if (!lit) { g.fillStyle = "#8c8c8c"; g.fillRect(x + 30, y + 12, 4, 38); g.fillRect(x + 18, y + 28, 28, 3); g.fillStyle = "#ececec"; g.fillRect(x + 15, y + 50, 34, 4); }
  }
};
/** the Empire State facade, one tile = 8 bays x 8 storeys (each bay 4 m wide, each storey 4 m): limestone piers, a
 *  bright metal strip down each pier, dark windows over aluminium spandrels */
const esbTile = (lit: boolean) => (g: CanvasRenderingContext2D) => {
  const C = 64;
  g.fillStyle = lit ? "#2b2d38" : "#e9e3d6"; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let k = 0; k < 8; k++) {
    const x = k * C, y = r * C, on = lit && hh(r * 8 + k, 11) < 0.55;
    g.fillStyle = lit ? (on ? "#ffdd94" : "#1a1c26") : "#3b4250"; g.fillRect(x + 20, y + 6, 24, 40);
    g.fillStyle = lit ? "#3a3c48" : "#a9aeb6"; g.fillRect(x + 20, y + 46, 24, 18);
  }
  if (!lit) for (let k = 0; k < 8; k++) { g.fillStyle = "#cfd4da"; g.fillRect(k * C + 14, 0, 4, 512); g.fillRect(k * C + 46, 0, 4, 512); }
};
/** structural steel seen from outside: columns every 6 m, floor beams every 4 m, open between (alpha cut-out) */
const girderTile = (g: CanvasRenderingContext2D) => {
  g.clearRect(0, 0, 256, 256);
  g.fillStyle = "#9a5244";
  for (let k = 0; k < 2; k++) g.fillRect(k * 128, 0, 12, 256);
  for (let r = 0; r < 4; r++) g.fillRect(0, r * 64, 256, 9);
  g.fillStyle = "#7a3e34"; for (let k = 0; k < 2; k++) g.fillRect(k * 128 + 9, 0, 3, 256);
};
/** a hoarding poster: the planned tower in silhouette against a sky, a sunburst behind it (no words) */
const posterTile = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, "#f6c86a"); gr.addColorStop(1, "#e47a4a"); g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  g.fillStyle = "rgba(255,240,200,0.55)"; for (let k = 0; k < 18; k++) { const a0 = (k / 18) * Math.PI * 2; g.beginPath(); g.moveTo(256, 300); g.arc(256, 300, 520, a0, a0 + 0.09); g.fill(); }
  g.fillStyle = "#2b3150";
  const T: [number, number, number][] = [[150, 360, 512], [120, 300, 360], [80, 140, 300], [60, 110, 140], [40, 90, 110], [22, 52, 90], [8, 14, 52]];
  for (const [w, y0, y1] of T) g.fillRect(256 - w, y1 === 512 ? y0 : y0, 2 * w, (y1 === 512 ? 512 : y1) - y0);
  g.fillRect(253, 0, 6, 20);
  g.fillStyle = "#3c8a5c"; g.fillRect(0, 470, 512, 42);
  g.strokeStyle = "#1c1f30"; g.lineWidth = 14; g.strokeRect(7, 7, 498, 498);
};
/** Art Deco banding for the base storeys: cream stone with a dark zigzag frieze */
const decoTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#e3dccb"; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#6a6458"; g.beginPath(); for (let k = 0; k <= 8; k++) g.lineTo(k * 32, k % 2 ? 20 : 44); g.lineTo(256, 56); g.lineTo(0, 56); g.fill();
  g.fillStyle = "#3e4350"; for (let k = 0; k < 4; k++) g.fillRect(k * 64 + 18, 90, 28, 120);
  g.fillStyle = "#b9b0a0"; for (let k = 0; k < 4; k++) g.fillRect(k * 64 + 18, 210, 28, 10);
};
/** the Twin Towers facade, one tile = 16 m x 16 m: aluminium-clad columns every metre with narrow dark windows between,
 *  a thin spandrel line at every storey (3.66 m); bright silver in sun */
const wtcTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#d9dde2"; g.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 16; k++) { g.fillStyle = "#4a5260"; g.fillRect(k * 32 + 12, 0, 13, 512); g.fillStyle = "#f2f4f6"; g.fillRect(k * 32 + 2, 0, 5, 512); }
  for (let r = 0; r < 5; r++) { g.fillStyle = "#b6bcc4"; g.fillRect(0, Math.round(r * 117.1), 512, 7); }
};
/** One World Trade Center's glass: sky reflection banded by storey, faint mullions (tile 12 m) */
const glassTile = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#a9c6e6"); gr.addColorStop(1, "#7f9fc6"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 4; r++) { g.fillStyle = "rgba(230,240,250,0.55)"; g.fillRect(0, r * 64, 256, 3); }
  for (let k = 0; k < 8; k++) { g.fillStyle = "rgba(60,80,110,0.35)"; g.fillRect(k * 32, 0, 2, 256); }
};
/** a television picture of the morning: blue sky, two grey towers, both burning, smoke drifting off (no text) */
const tvTile = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#5f9ad8"); gr.addColorStop(1, "#a9cdef"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#7a8494"; g.fillRect(0, 214, 256, 42);
  for (let k = 0; k < 9; k++) { g.fillStyle = k % 2 ? "#8a93a2" : "#6c7686"; g.fillRect(k * 30, 190 - (k * 37) % 40, 24, 70); }
  g.fillStyle = "#c9ced6"; g.fillRect(96, 46, 26, 180); g.fillRect(132, 60, 26, 166); g.fillRect(108, 20, 3, 28);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(${70 + i * 6},${70 + i * 6},${76 + i * 6},${0.9 - i * 0.05})`; g.beginPath(); g.arc(112 + i * 11, 70 - i * 2 + (i % 3) * 3, 12 + i * 2.2, 0, Math.PI * 2); g.fill(); }
  for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(${64 + i * 6},${64 + i * 6},${70 + i * 6},${0.9 - i * 0.05})`; g.beginPath(); g.arc(148 + i * 10, 98 - i * 3 + (i % 3) * 3, 11 + i * 2.2, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = "#ff9a3a"; g.beginPath(); g.arc(110, 76, 7, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(146, 102, 6, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.08)"; for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1);
};
/** painted clapboard siding (tile 4 m): horizontal boards with shadow lines, a white grey (tint sets the colour) */
const clapTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#e8e8e8"; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 16; r++) { g.fillStyle = "#9a9a9a"; g.fillRect(0, r * 16 + 13, 256, 3); g.fillStyle = "#f8f8f8"; g.fillRect(0, r * 16, 256, 2); }
};
/** the memorial's falling water: white streaks on blue grey, scrolled down the walls (tile 4 m) */
const fallsTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#6f8496"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 64; k++) { const x = k * 4 + (hh(k, 3) * 3) | 0; g.fillStyle = `rgba(240,246,250,${0.45 + 0.5 * hh(k, 4)})`; g.fillRect(x, 0, 2, 256); }
  for (let k = 0; k < 40; k++) { g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect((hh(k, 5) * 256) | 0, (hh(k, 6) * 256) | 0, 3, 18); }
};
/** a 1990s office facade (tile 16 m): ribbon windows, light stone (tint sets the colour) */
const modernTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#dcdcdc"; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 4; r++) { g.fillStyle = "#4a5466"; g.fillRect(0, r * 128 + 30, 512, 70); g.fillStyle = "#7f8aa0"; g.fillRect(0, r * 128 + 30, 512, 10);
    for (let k = 0; k < 8; k++) { g.fillStyle = "#c8c8c8"; g.fillRect(k * 64, r * 128 + 30, 6, 70); } }
};
/** the bronze parapet: rows of tiny incised marks, too small to read as letters */
const namesTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#4a3e30"; g.fillRect(0, 0, 512, 128);
  for (let r = 0; r < 5; r++) for (let x = 6; x < 506;) { const w = 18 + hh(r * 97 + x, 2) * 46; g.fillStyle = "#2a2018"; g.fillRect(x, 14 + r * 22, w, 6); g.fillStyle = "#8a7a60"; g.fillRect(x, 20 + r * 22, w, 1); x += w + 14 + hh(x, r) * 10; }
};
/** a 1990s web page on a CRT, text-free (tile = one screen): grey page, a blue title band, picture blocks, grey bars
 *  where the words would be, a scan-line sheen */
const webTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#c8c8c8"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#1e3a8a"; g.fillRect(0, 0, 256, 18); g.fillStyle = "#e8e8e8"; g.fillRect(6, 24, 244, 160);
  g.fillStyle = "#3a6ad8"; g.fillRect(16, 32, 120, 14);
  g.fillStyle = "#e0b040"; g.fillRect(16, 56, 70, 52); g.fillStyle = "#4aa05a"; g.fillRect(16, 84, 70, 24); g.fillStyle = "#f2e8a0"; g.beginPath(); g.arc(66, 70, 8, 0, Math.PI * 2); g.fill();
  for (let r = 0; r < 6; r++) { g.fillStyle = r === 2 ? "#3a5ad8" : "#8a8a8a"; g.fillRect(96, 58 + r * 9, 140 - (r % 3) * 22, 4); }
  for (let r = 0; r < 6; r++) { g.fillStyle = "#8a8a8a"; g.fillRect(16, 120 + r * 9, 220 - (r % 4) * 30, 4); }
  g.fillStyle = "rgba(255,255,255,0.06)"; for (let y = 0; y < 192; y += 3) g.fillRect(0, y, 256, 1);
};
/** the screen while the modem dials: dark blue, one small grey dialog with two lights (no words) */
const dialTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#18306a"; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#c8c8c8"; g.fillRect(64, 64, 128, 64); g.fillStyle = "#1e3a8a"; g.fillRect(64, 64, 128, 12);
  g.fillStyle = "#3ad84a"; g.beginPath(); g.arc(104, 104, 8, 0, Math.PI * 2); g.fill(); g.fillStyle = "#e0c03a"; g.beginPath(); g.arc(152, 104, 8, 0, Math.PI * 2); g.fill();
  g.fillStyle = "rgba(255,255,255,0.05)"; for (let y = 0; y < 192; y += 3) g.fillRect(0, y, 256, 1);
};
/** 1970s-90s wood panelling (tile 2.4 m): vertical grooved planks, warm brown grain (tint sets the colour) */
const panelTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#c89a6a"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 8; k++) { const x = k * 32;
    for (let j = 0; j < 9; j++) { g.fillStyle = `rgba(90,52,24,${0.12 + 0.12 * hh(k * 9 + j, 1)})`; g.fillRect(x + 3 + hh(k, j) * 24, 0, 1 + hh(j, k) * 2, 256); }
    g.fillStyle = "#6a4426"; g.fillRect(x, 0, 2, 256); }
};
/** billboards with no words: bold abstract pictures (a sunrise, a rocket swoosh, a big dot pattern) */
const billTile = (k: number) => (g: CanvasRenderingContext2D) => {
  const bg = ["#f2c43a", "#3a7ad8", "#e8503a"][k]; g.fillStyle = bg; g.fillRect(0, 0, 512, 256);
  if (k === 0) { g.fillStyle = "#e8503a"; g.beginPath(); g.arc(256, 256, 150, Math.PI, 0); g.fill(); for (let r = 0; r < 9; r++) { g.save(); g.translate(256, 256); g.rotate(Math.PI + (r + 0.5) * Math.PI / 9); g.fillStyle = "#f8e8a0"; g.fillRect(170, -8, 70, 16); g.restore(); } }
  if (k === 1) { g.strokeStyle = "#f2f2f2"; g.lineWidth = 26; g.beginPath(); g.moveTo(40, 220); g.quadraticCurveTo(220, 200, 420, 50); g.stroke(); g.fillStyle = "#f2c43a"; g.beginPath(); g.moveTo(470, 20); g.lineTo(380, 40); g.lineTo(440, 110); g.fill(); }
  if (k === 2) { for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { g.fillStyle = (i + j) % 2 ? "#f8f0e0" : "#2a2a3a"; g.beginPath(); g.arc(60 + i * 78, 60 + j * 70, 26, 0, Math.PI * 2); g.fill(); } }
  g.strokeStyle = "#f8f8f8"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
};
/** the big board: a dark screen with a faint grid (the rising line is an effect card drawn over it) */
const boardTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#16303a"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "rgba(110,190,160,0.5)"; g.lineWidth = 3;
  for (let x = 0; x <= 512; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); }
  for (let y = 0; y <= 256; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
};
/** a window at dusk: a dim warm room, a computer screen glowing blue-white on a desk, a seated silhouette before it */
const duskwinTile = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, "#5a3a2a"); gr.addColorStop(1, "#2a1c18"); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const gl = g.createRadialGradient(150, 120, 6, 150, 120, 120); gl.addColorStop(0, "rgba(170,210,255,0.85)"); gl.addColorStop(0.35, "rgba(110,150,220,0.35)"); gl.addColorStop(1, "rgba(60,80,140,0)");
  g.fillStyle = gl; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "#3a2a22"; g.fillRect(70, 170, 170, 14);                                             // the desk
  g.fillStyle = "#c8c0a8"; g.fillRect(118, 92, 72, 64); g.fillStyle = "#d8ecff"; g.fillRect(126, 100, 56, 46); // the monitor
  g.fillStyle = "#c8c0a8"; g.fillRect(140, 156, 28, 14);
  g.fillStyle = "#140e10"; g.beginPath(); g.ellipse(84, 118, 22, 26, 0, 0, Math.PI * 2); g.fill();      // the silhouette: head, shoulders, chair
  g.beginPath(); g.moveTo(44, 256); g.quadraticCurveTo(46, 150, 84, 146); g.quadraticCurveTo(124, 150, 124, 256); g.fill();
  g.fillStyle = "rgba(255,190,120,0.18)"; g.fillRect(0, 0, 40, 256);                                   // a lamp's warmth at one side
};
/** a shop display window: shelves of video-tape boxes in bright colours (no titles), a dark interior */
const shopTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#2a2a34"; g.fillRect(0, 0, 256, 256);
  const C = ["#e8503a", "#3a7ad8", "#f2c43a", "#4aa05a", "#8a4ac8", "#f2f2f2", "#e87a2a"];
  for (let r = 0; r < 4; r++) { g.fillStyle = "#5a5048"; g.fillRect(0, 50 + r * 60, 256, 6); for (let k = 0; k < 14; k++) { g.fillStyle = C[(k * 3 + r * 5) % 7]; g.fillRect(6 + k * 18, 16 + r * 60, 13, 34); } }
};
/** lit shop interiors behind the display glass (no lettering): 0 clothes racks + two mannequins, 1 shelves of goods,
 *  2 a diner counter with stools under pendant lamps; a faint diagonal reflection over each */
const storeTile = (kind: number) => (g: CanvasRenderingContext2D) => {
  const bg = [["#efe2cc", "#c8b294"], ["#e6e0d2", "#bdb4a2"], ["#f4dcae", "#d0a878"]][kind];
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(0, 0, 512, 256);
  g.fillStyle = "rgba(90,70,50,0.35)"; g.fillRect(0, 214, 512, 42);                                    // the floor
  const C = ["#d8503a", "#3a6ac8", "#e8b83a", "#4a9a5a", "#8a4ab8", "#f4f2ec", "#e8782a", "#2a8a8a"];
  if (kind === 0) {
    for (const [x0, x1] of [[150, 300], [330, 490]]) { g.fillStyle = "#6a5a4a"; g.fillRect(x0, 70, x1 - x0, 5); g.fillRect(x0 + 4, 70, 4, 150); g.fillRect(x1 - 8, 70, 4, 150);
      for (let k = 0; k < 6; k++) { const x = x0 + 14 + k * ((x1 - x0 - 28) / 6); g.fillStyle = C[(k * 3 + x0) % 8]; g.beginPath(); g.moveTo(x, 78); g.lineTo(x + 20, 78); g.lineTo(x + 24, 150); g.lineTo(x - 4, 150); g.fill(); } }
    for (const [x, c] of [[50, "#c8302a"], [100, "#2a4a8a"]] as [number, string][]) { g.fillStyle = "#3a3236"; g.beginPath(); g.ellipse(x, 62, 11, 13, 0, 0, 7); g.fill(); g.fillRect(x - 2, 72, 4, 10);
      g.fillStyle = c; g.beginPath(); g.moveTo(x - 16, 84); g.lineTo(x + 16, 84); g.lineTo(x + 26, 190); g.lineTo(x - 26, 190); g.fill(); g.fillStyle = "#3a3236"; g.fillRect(x - 2, 190, 4, 26); g.fillRect(x - 14, 214, 28, 4); }
  } else if (kind === 1) {
    for (let r = 0; r < 3; r++) { const y = 82 + r * 58; g.fillStyle = "#7a6248"; g.fillRect(0, y, 512, 7);
      for (let k = 0; k < 22; k++) { const w = 12 + (k * 7 + r * 3) % 12, h = 22 + (k * 5 + r) % 22, x = 6 + k * 23; g.fillStyle = C[(k * 5 + r * 3) % 8]; g.fillRect(x, y - h, w, h); } }
  } else {
    for (let k = 0; k < 4; k++) { const x = 70 + k * 120; g.fillStyle = "#3a3030"; g.fillRect(x - 1, 0, 2, 40); const gl = g.createRadialGradient(x, 50, 2, x, 50, 60); gl.addColorStop(0, "rgba(255,240,200,0.9)"); gl.addColorStop(1, "rgba(255,220,160,0)"); g.fillStyle = gl; g.fillRect(x - 60, 0, 120, 120); g.fillStyle = "#e8c050"; g.beginPath(); g.ellipse(x, 44, 16, 9, 0, Math.PI, 0); g.fill(); }
    g.fillStyle = "#c83a32"; g.fillRect(0, 150, 512, 40); g.fillStyle = "#f2efe6"; g.fillRect(0, 142, 512, 10);   // the counter
    for (let k = 0; k < 7; k++) { const x = 40 + k * 72; g.fillStyle = "#b8bcc4"; g.fillRect(x - 2, 196, 4, 20); g.fillStyle = "#c83a32"; g.beginPath(); g.ellipse(x, 194, 16, 6, 0, 0, 7); g.fill(); }
    g.fillStyle = "#f2efe6"; g.beginPath(); g.ellipse(300, 132, 26, 6, 0, 0, 7); g.fill(); g.fillStyle = "#d89a4a"; g.beginPath(); g.ellipse(300, 126, 20, 8, 0, Math.PI, 0); g.fill(); // a pie on its stand
  }
  g.fillStyle = "rgba(255,255,255,0.13)"; g.beginPath(); g.moveTo(120, 0); g.lineTo(200, 0); g.lineTo(100, 256); g.lineTo(20, 256); g.fill(); // reflection
};

// ---------------- Y2K ----------------
/** a 1999 office screen running old code: dark blue, rows of grey bars where the lines of code would be (no words) */
const codeTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#16288a"; g.fillRect(0, 0, 256, 192);
  for (let r = 0; r < 14; r++) { let x = 14 + (r % 3 === 1 ? 16 : r % 5 === 3 ? 32 : 0);
    for (let k = 0; k < 4 && x < 236; k++) { const w = 12 + 34 * hh(r * 5 + k, 3); g.fillStyle = r === 6 && k === 1 ? "#f2e45a" : "#c8c8d8"; g.fillRect(x, 10 + r * 12.5, Math.min(w, 240 - x), 6); x += w + 8; } }
  g.fillStyle = "rgba(255,255,255,0.06)"; for (let y = 0; y < 192; y += 3) g.fillRect(0, y, 256, 1);
};
/** an old photograph of the year 1900 (no words): 0 a horse pulling a buggy along a dirt road, 1 a man in a top hat
 *  beside a penny-farthing; sepia, a vignette, a white border */
const sepiaTile = (k: number) => (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 0, 192); gr.addColorStop(0, "#e8d4a8"); gr.addColorStop(0.62, "#d2b484"); gr.addColorStop(1, "#a88458"); g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  g.fillStyle = "#8a6a44"; g.fillRect(0, 140, 256, 3);
  const ink = "#4a3220";
  g.fillStyle = ink; g.strokeStyle = ink;
  if (k === 0) {
    g.beginPath(); g.ellipse(84, 112, 34, 15, 0, 0, Math.PI * 2); g.fill();                              // the horse
    g.beginPath(); g.moveTo(108, 104); g.lineTo(126, 78); g.lineTo(138, 84); g.lineTo(118, 112); g.fill(); g.beginPath(); g.ellipse(136, 84, 11, 6, 0.5, 0, Math.PI * 2); g.fill();
    g.lineWidth = 5; for (const x of [58, 68, 100, 110]) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x + (x % 20 ? 3 : -3), 141); g.stroke(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(50, 106); g.quadraticCurveTo(40, 112, 44, 128); g.stroke();
    g.fillRect(150, 96, 56, 26); g.fillRect(196, 70, 6, 28); g.fillRect(150, 66, 60, 6);                 // the buggy, its hood
    g.lineWidth = 3; g.beginPath(); g.moveTo(118, 106); g.lineTo(152, 112); g.stroke();
    for (const [x, r] of [[166, 20], [204, 14]] as [number, number][]) { g.beginPath(); g.arc(x, 140 - r, r, 0, Math.PI * 2); g.stroke(); for (let s = 0; s < 6; s++) { g.beginPath(); g.moveTo(x, 140 - r); g.lineTo(x + r * Math.cos(s), 140 - r + r * Math.sin(s)); g.stroke(); } }
    g.beginPath(); g.ellipse(178, 84, 8, 9, 0, 0, Math.PI * 2); g.fill(); g.fillRect(170, 76, 16, 4); g.fillRect(173, 64, 10, 13);   // the driver in a hat
  } else {
    g.fillRect(70, 70, 22, 50); g.beginPath(); g.ellipse(81, 60, 10, 11, 0, 0, Math.PI * 2); g.fill();     // the man
    g.fillRect(70, 47, 22, 4); g.fillRect(74, 26, 14, 22);                                                  // top hat
    g.lineWidth = 6; g.beginPath(); g.moveTo(76, 118); g.lineTo(74, 141); g.moveTo(86, 118); g.lineTo(88, 141); g.stroke();
    g.lineWidth = 4; g.beginPath(); g.arc(160, 98, 42, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(214, 130, 10, 0, Math.PI * 2); g.stroke(); // penny-farthing
    g.lineWidth = 2; for (let s = 0; s < 10; s++) { g.beginPath(); g.moveTo(160, 98); g.lineTo(160 + 42 * Math.cos(s * 0.63), 98 + 42 * Math.sin(s * 0.63)); g.stroke(); }
    g.lineWidth = 4; g.beginPath(); g.moveTo(160, 56); g.quadraticCurveTo(196, 70, 214, 130); g.stroke(); g.fillRect(150, 50, 22, 6);
    g.fillStyle = "#6a5032"; for (let x = 0; x < 256; x += 64) { g.fillRect(x + 4, 20, 40, 60); }  // shopfronts behind, faint
    g.globalAlpha = 0.25; g.fillStyle = "#e8d4a8"; g.fillRect(0, 18, 256, 64); g.globalAlpha = 1;
  }
  const v = g.createRadialGradient(128, 96, 50, 128, 96, 150); v.addColorStop(0, "rgba(60,36,16,0)"); v.addColorStop(1, "rgba(60,36,16,0.55)"); g.fillStyle = v; g.fillRect(0, 0, 256, 192);
  g.strokeStyle = "#f4ead4"; g.lineWidth = 12; g.strokeRect(0, 0, 256, 192);
};
/** a video-store wall: shelves of tape boxes, coloured spines and a few covers face-out (pictures, no titles) */
const tapesTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#e8e2d4"; g.fillRect(0, 0, 512, 256);
  const C = ["#e8503a", "#3a6ad8", "#f2c43a", "#3a9a5a", "#8a4ac8", "#1e1e24", "#e87a2a", "#2a8a9a", "#c8306a"];
  for (let r = 0; r < 4; r++) { const y = r * 64; g.fillStyle = "#8a6a4a"; g.fillRect(0, y + 56, 512, 8);
    for (let x = 4; x < 508;) { const face = hh(r * 40 + x, 5) < 0.14;
      if (face) { const c = C[Math.floor(hh(x, r) * 9)]; g.fillStyle = c; g.fillRect(x, y + 8, 34, 48); g.fillStyle = "#f4f0e4"; g.beginPath(); g.arc(x + 17, y + 26, 9, 0, 7); g.fill(); g.fillStyle = "#1e1e24"; g.fillRect(x + 4, y + 44, 26, 6); x += 38; }
      else { g.fillStyle = C[Math.floor(hh(x * 3, r + 1) * 9)]; g.fillRect(x, y + 10, 10, 46); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + 2, y + 16, 6, 4); x += 12; } } }
};
/** a slot machine's screen: three reels (cherries, a bell, a bar), no words or numbers */
const slotTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#1e1430"; g.fillRect(0, 0, 128, 128);
  for (let k = 0; k < 3; k++) { const x = 8 + k * 40; g.fillStyle = "#f8f4ea"; g.fillRect(x, 24, 32, 80);
    const cy = 64;
    if (k === 0) { g.strokeStyle = "#2a7a2a"; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 10, cy + 6); g.quadraticCurveTo(x + 14, cy - 14, x + 24, cy - 16); g.moveTo(x + 22, cy + 6); g.lineTo(x + 24, cy - 16); g.stroke(); g.fillStyle = "#d8202a"; g.beginPath(); g.arc(x + 10, cy + 8, 6, 0, 7); g.arc(x + 22, cy + 8, 6, 0, 7); g.fill(); }
    if (k === 1) { g.fillStyle = "#e8b82a"; g.beginPath(); g.moveTo(x + 16, cy - 14); g.quadraticCurveTo(x + 28, cy - 12, x + 28, cy + 8); g.lineTo(x + 4, cy + 8); g.quadraticCurveTo(x + 4, cy - 12, x + 16, cy - 14); g.fill(); g.beginPath(); g.arc(x + 16, cy + 10, 4, 0, 7); g.fill(); }
    if (k === 2) { g.fillStyle = "#2a2a34"; g.fillRect(x + 3, cy - 8, 26, 16); g.fillStyle = "#f8f4ea"; g.fillRect(x + 6, cy - 3, 20, 6); }
    g.fillStyle = "rgba(0,0,0,0.18)"; g.fillRect(x, 24, 32, 10); g.fillRect(x, 94, 32, 10); }
  g.fillStyle = "#e8302a"; g.fillRect(0, 62, 128, 3);
  g.strokeStyle = "#f2c43a"; g.lineWidth = 6; g.strokeRect(3, 3, 122, 122);
};
/** casino carpet (tile 2 m): deep red with gold diamonds and teal rings */
const carpetTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#8a1e2a"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = 32 + i * 64, y = 32 + j * 64;
    g.fillStyle = "#d8a83a"; g.beginPath(); g.moveTo(x, y - 18); g.lineTo(x + 18, y); g.lineTo(x, y + 18); g.lineTo(x - 18, y); g.fill();
    g.strokeStyle = "#2a8a8a"; g.lineWidth = 5; g.beginPath(); g.arc(x + 32, y + 32, 12, 0, 7); g.stroke();
    g.fillStyle = "#5a1420"; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
};
/** a supermarket seen through its glass front: bright aisles of shelves with goods, hanging blank aisle signs */
const aisleTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#f4f2ea"; g.fillRect(0, 0, 512, 256); g.fillStyle = "#d8d4c8"; g.fillRect(0, 200, 512, 56);
  const C = ["#e8503a", "#3a6ad8", "#f2c43a", "#3a9a5a", "#e87a2a", "#f4f4f4", "#c8306a", "#8a6a4a"];
  for (let a = 0; a < 5; a++) { const x0 = 10 + a * 102;
    g.fillStyle = "#9aa0a8"; g.fillRect(x0, 70, 84, 134);
    for (let r = 0; r < 4; r++) { const y = 82 + r * 30; g.fillStyle = "#c8ccd2"; g.fillRect(x0, y + 22, 84, 4);
      for (let k = 0; k < 7; k++) { g.fillStyle = C[(a * 3 + r * 5 + k) % 8]; g.fillRect(x0 + 3 + k * 12, y + 4 + (k % 2) * 3, 9, 18 - (k % 2) * 3); } }
    g.fillStyle = "#2a5aa8"; g.fillRect(x0 + 22, 30, 40, 16); g.fillStyle = "#6a6a70"; g.fillRect(x0 + 41, 0, 2, 30); }
  for (let k = 0; k < 6; k++) { g.fillStyle = "rgba(255,255,240,0.9)"; g.fillRect(20 + k * 90, 8, 50, 6); }
  g.fillStyle = "rgba(255,255,255,0.14)"; g.beginPath(); g.moveTo(140, 0); g.lineTo(230, 0); g.lineTo(130, 256); g.lineTo(40, 256); g.fill();
};
/** a raised computer-room floor (tile 2.4 m = 4 x 4 panels of 0.6 m): pale grey panels, dark seams */
const floorTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#dcdcd6"; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = hh(i * 4 + j, 2) < 0.5 ? "#e4e4de" : "#d6d6d0"; g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60); }
  g.fillStyle = "#8a8a86"; for (let k = 0; k <= 4; k++) { g.fillRect(k * 64 - 1, 0, 2, 256); g.fillRect(0, k * 64 - 1, 256, 2); }
};
/** a server rack's front (one rack = one tile): black units, grilles, drive bays (the LEDs are geometry) */
const rackTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#16181e"; g.fillRect(0, 0, 128, 256);
  for (let u = 0; u < 12; u++) { const y = 6 + u * 20.5; g.fillStyle = u % 4 === 0 ? "#2a2e38" : "#22252e"; g.fillRect(6, y, 116, 18);
    g.fillStyle = "#0e1014"; for (let k = 0; k < 10; k++) g.fillRect(10 + k * 7, y + 4, 4, 10);
    g.fillStyle = "#3a3e4a"; g.fillRect(84, y + 4, 30, 10); }
  g.fillStyle = "#3a3e4a"; g.fillRect(0, 0, 6, 256); g.fillRect(122, 0, 6, 256);
};
/** a paper wall calendar: a picture of hills on top, a grid of day boxes below (no words, no numbers) */
const calendarTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#f8f6ee"; g.fillRect(0, 0, 256, 320);
  const gr = g.createLinearGradient(0, 14, 0, 120); gr.addColorStop(0, "#8ac0e8"); gr.addColorStop(1, "#d8ecf8"); g.fillStyle = gr; g.fillRect(14, 14, 228, 106);
  g.fillStyle = "#5a9a4a"; g.beginPath(); g.moveTo(14, 120); g.quadraticCurveTo(80, 60, 150, 104); g.quadraticCurveTo(200, 80, 242, 96); g.lineTo(242, 120); g.fill();
  g.fillStyle = "#f2d04a"; g.beginPath(); g.arc(190, 46, 14, 0, 7); g.fill();
  g.fillStyle = "#c8302a"; g.fillRect(14, 128, 228, 16);
  g.strokeStyle = "#8a8a8a"; g.lineWidth = 2;
  for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) { const x = 14 + c * 32.6, y = 150 + r * 32; g.strokeRect(x, y, 32.6, 32); g.fillStyle = "#b8b8b8"; g.fillRect(x + 4, y + 4, 8, 5); }
  g.fillStyle = "#3a3a40"; g.beginPath(); g.arc(128, 6, 4, 0, 7); g.fill();
};
/** two-storey brick shopfront upper floor (tile 8 m): sash windows with white frames on brick (tint sets brick colour) */
const brickwinTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#b8b8b8"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) { g.fillStyle = "rgba(60,60,60,0.25)"; g.fillRect(0, y, 256, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < 256; x += 16) g.fillRect(x, y, 1, 8); }
  for (let k = 0; k < 2; k++) { const x = 40 + k * 128; g.fillStyle = "#f2f0e8"; g.fillRect(x - 4, 60, 56, 104); g.fillStyle = "#2e3a4c"; g.fillRect(x, 64, 48, 46); g.fillRect(x, 114, 48, 46); g.fillStyle = "#e8e2d2"; g.fillRect(x - 8, 164, 64, 8); }
};
/** the glow of brickwin's windows at night (black wall, warm lit panes, a few left dark), used as an emissive map */
const brickwinGlowTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#000000"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 2; k++) { const x = 40 + k * 128;
    for (const [y, on] of [[64, k === 0], [114, true]] as [number, boolean][]) { if (!on) continue;
      const gr = g.createLinearGradient(0, y, 0, y + 46); gr.addColorStop(0, "#ffd88a"); gr.addColorStop(1, "#f0a050"); g.fillStyle = gr; g.fillRect(x, y, 48, 46);
      g.fillStyle = "#6a4020"; g.fillRect(x + 22, y, 4, 46); } }
};

// ---------------- Hubble ----------------
const hh2 = (i: number, s: number) => { const v = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };
/** a star field as the telescope saw it: blur = every star a soft disc inside a wide halo (spherical aberration), sharp = points */
const starsTile = (blur: boolean) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#05060c"; g.fillRect(0, 0, 512, 320);
  for (let k = 0; k < 46; k++) {
    const x = 20 + hh2(k, 1) * 472, y = 16 + hh2(k, 2) * 288, m = 0.4 + hh2(k, 3) ** 2 * 1.6, c = ["#fff6e0", "#e0ecff", "#ffe2c0"][k % 3];
    if (blur) {
      const r = 10 + m * 9, gr = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
      gr.addColorStop(0, "rgba(255,250,235,0.95)"); gr.addColorStop(0.18, "rgba(240,236,255,0.55)"); gr.addColorStop(0.45, "rgba(200,210,255,0.22)"); gr.addColorStop(0.62, "rgba(220,220,255,0.3)"); gr.addColorStop(1, "rgba(200,210,255,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r * 2.2, 0, 7); g.fill();
    } else { g.fillStyle = c; g.beginPath(); g.arc(x, y, 1.2 + m * 1.6, 0, 7); g.fill(); g.strokeStyle = c; g.globalAlpha = 0.6; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 5 - m * 4, y); g.lineTo(x + 5 + m * 4, y); g.moveTo(x, y - 5 - m * 4); g.lineTo(x, y + 5 + m * 4); g.stroke(); g.globalAlpha = 1; }
  }
};
/** a spiral galaxy photograph: blur = a smeared glow, sharp = arms, knots and dust lanes (for the press conference) */
const galaxyTile = (blur: boolean) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#06070e"; g.fillRect(0, 0, 256, 320);
  const cx = 128, cy = 160;
  if (blur) { const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 120); gr.addColorStop(0, "rgba(255,240,210,0.95)"); gr.addColorStop(0.25, "rgba(220,200,230,0.55)"); gr.addColorStop(0.6, "rgba(150,150,220,0.22)"); gr.addColorStop(1, "rgba(120,130,200,0)"); g.fillStyle = gr; g.fillRect(0, 0, 256, 320); return; }
  for (let arm = 0; arm < 2; arm++) for (let k = 0; k < 140; k++) {
    const t = k / 140, a = arm * Math.PI + t * 4.6, r = 8 + t * 108, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r * 0.62;
    g.fillStyle = k % 9 === 0 ? "rgba(255,150,190,0.9)" : `rgba(${170 + 60 * (1 - t)},${190 + 40 * (1 - t)},255,${0.55 * (1 - t * 0.6)})`;
    g.beginPath(); g.arc(x + (hh2(k, arm) - 0.5) * 10, y + (hh2(k, arm + 3) - 0.5) * 8, 2 + 5 * (1 - t) * hh2(k, 7), 0, 7); g.fill();
  }
  const gr = g.createRadialGradient(cx, cy, 0, cx, cy, 30); gr.addColorStop(0, "rgba(255,248,225,1)"); gr.addColorStop(1, "rgba(255,230,190,0)"); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 30, 0, 7); g.fill();
  for (let k = 0; k < 40; k++) { g.fillStyle = "#fffaf0"; g.fillRect(hh2(k, 11) * 256, hh2(k, 12) * 320, 2, 2); }
};
/** framed pictures for the bar's wall of famous failures (paintings, no words): a liner going down by the bow, a burning
 *  airship at its mast, the telescope among blurry stars */
const disTile = (kind: number) => (g: CanvasRenderingContext2D) => {
  const sky = g.createLinearGradient(0, 0, 0, 200);
  if (kind === 0) { sky.addColorStop(0, "#1e2a48"); sky.addColorStop(1, "#4a5a7a"); g.fillStyle = sky; g.fillRect(0, 0, 256, 200);
    g.fillStyle = "#14223a"; g.fillRect(0, 130, 256, 70);
    g.save(); g.translate(128, 132); g.rotate(-0.38); g.fillStyle = "#1a1a20"; g.fillRect(-90, -18, 180, 26); g.fillStyle = "#e8e4d8"; g.fillRect(-84, -30, 150, 12);
    for (let k = 0; k < 4; k++) { g.fillStyle = "#d8a038"; g.fillRect(-60 + k * 34, -58, 16, 28); g.fillStyle = "#1a1a20"; g.fillRect(-60 + k * 34, -62, 16, 6); }
    g.fillStyle = "#ffe2a0"; for (let k = 0; k < 10; k++) g.fillRect(-78 + k * 15, -12, 5, 4); g.restore();
    g.fillStyle = "#e8eef8"; for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(40 + k * 44, 150 + (k % 2) * 6, 18, 3, 0, 0, 7); g.fill(); }
  } else if (kind === 1) { sky.addColorStop(0, "#2a3858"); sky.addColorStop(1, "#b88a6a"); g.fillStyle = sky; g.fillRect(0, 0, 256, 200);
    g.fillStyle = "#2e2c28"; g.fillRect(0, 172, 256, 28);
    g.fillStyle = "#5a5a5e"; g.fillRect(222, 70, 7, 104); g.fillRect(214, 66, 23, 6);                        // the mooring mast
    g.save(); g.translate(118, 104); g.rotate(0.1);
    g.fillStyle = "#9aa0a8"; g.beginPath(); g.ellipse(0, 0, 98, 22, 0, 0, 7); g.fill();                     // the long silver hull
    g.strokeStyle = "rgba(60,64,72,0.6)"; g.lineWidth = 1.5; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(k * 20, -21); g.lineTo(k * 20, 21); g.stroke(); }
    g.fillStyle = "#7a8088"; for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(-74, s2 * 12); g.lineTo(-100, s2 * 34); g.lineTo(-88, s2 * 8); g.closePath(); g.fill(); }   // tail fins
    g.fillStyle = "#6a6e76"; g.fillRect(-6, 20, 26, 7);                                                       // the gondola
    for (let k = 0; k < 9; k++) { const x = -96 + k * 9, y = -10 - (k % 3) * 6, r = 22 + (k % 2) * 10;       // the fire bursting from the tail half
      const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, "rgba(255,246,190,1)"); gr.addColorStop(0.4, "rgba(255,150,40,0.95)"); gr.addColorStop(1, "rgba(200,60,20,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.restore();
    g.fillStyle = "rgba(34,30,30,0.75)"; for (let k = 0; k < 7; k++) { g.beginPath(); g.arc(40 + k * 12, 50 - k * 6, 14 + k * 3, 0, 7); g.fill(); }   // smoke
  } else { sky.addColorStop(0, "#06070e"); sky.addColorStop(1, "#141a34"); g.fillStyle = sky; g.fillRect(0, 0, 256, 200);
    for (let k = 0; k < 12; k++) { const x = hh2(k, 21) * 256, y = hh2(k, 22) * 200, gr = g.createRadialGradient(x, y, 0, x, y, 16); gr.addColorStop(0, "rgba(255,250,235,0.9)"); gr.addColorStop(0.5, "rgba(200,210,255,0.3)"); gr.addColorStop(1, "rgba(200,210,255,0)"); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); }
    g.save(); g.translate(124, 108); g.rotate(-0.22);
    // one pair of wide solar wings on a mast through the middle of the tube, cells drawn in
    g.fillStyle = "#8a9098"; g.fillRect(-14, -84, 4, 168);
    for (const y0 of [-86, 26]) { g.fillStyle = "#24387a"; g.fillRect(-36, y0, 48, 60); g.strokeStyle = "#a8b0c0"; g.lineWidth = 1.5;
      for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(-36 + k * 12, y0); g.lineTo(-36 + k * 12, y0 + 60); g.stroke(); }
      for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(-36, y0 + k * 12); g.lineTo(12, y0 + k * 12); g.stroke(); } g.strokeStyle = "#e8ecf2"; g.lineWidth = 2; g.strokeRect(-36, y0, 48, 60); }
    // the silver tube, shaded round, with the darker aft section and two rings
    const tg = g.createLinearGradient(0, -20, 0, 20); tg.addColorStop(0, "#f2f4f8"); tg.addColorStop(0.55, "#c8ccd4"); tg.addColorStop(1, "#8a909a");
    g.fillStyle = tg; g.fillRect(-84, -20, 150, 40); g.fillStyle = "#9aa0aa"; g.fillRect(-84, -20, 30, 40);
    g.fillStyle = "#6a707a"; g.fillRect(-56, -20, 3, 40); g.fillRect(20, -20, 3, 40);
    // the open aperture door, hinged at the top of the front end
    g.fillStyle = "#e8ecf2"; g.save(); g.translate(66, -20); g.rotate(-0.9); g.beginPath(); g.ellipse(0, 22, 7, 22, 0, 0, 7); g.fill(); g.strokeStyle = "#6a707a"; g.lineWidth = 2; g.stroke(); g.restore();
    g.fillStyle = "#14161e"; g.beginPath(); g.ellipse(66, 0, 5, 19, 0, 0, 7); g.fill();
    g.restore();
  }
  g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 6; g.strokeRect(3, 3, 250, 194);
};
/** the telescope's multi-layer insulation: silver foil panels with soft crinkles and seams (tint-free, unlit-ish via lambert) */
const foilTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#d8dce2"; g.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(${hh2(k, 4) < 0.5 ? "255,255,255" : "150,158,170"},${0.18 + 0.2 * hh2(k, 5)})`; g.beginPath(); g.ellipse(hh2(k, 6) * 256, hh2(k, 7) * 256, 10 + 30 * hh2(k, 8), 4 + 8 * hh2(k, 9), hh2(k, 10) * 3, 0, 7); g.fill(); }
  g.strokeStyle = "#9aa0aa"; g.lineWidth = 3; for (const x of [0, 128]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 256); g.stroke(); } for (const y of [0, 128]) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
};
/** a solar blanket: dark blue cells in a grid with thin silver bus lines */
const solarTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#a8acb4"; g.fillRect(0, 0, 128, 256);
  for (let r = 0; r < 16; r++) for (let c = 0; c < 4; c++) { const gr = g.createLinearGradient(0, r * 16, 0, r * 16 + 14); gr.addColorStop(0, "#2a3a7a"); gr.addColorStop(1, "#1a2558"); g.fillStyle = gr; g.fillRect(4 + c * 31, 2 + r * 16, 28, 13); }
};
/** the polished mirror face: cool silver with a soft reflected room and a bright diagonal highlight */
const mirrorTile = (g: CanvasRenderingContext2D) => {
  const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#aeb8c8"); gr.addColorStop(0.4, "#e8eef6"); gr.addColorStop(0.5, "#ffffff"); gr.addColorStop(0.58, "#dce4ee"); gr.addColorStop(1, "#8a96aa");
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  g.fillStyle = "rgba(90,100,120,0.35)"; g.fillRect(0, 190, 256, 66);
};
/** the Earth from 600 km (equirectangular): deep blue ocean, green-brown land masses, swirls of white cloud */
const earthTile = (g: CanvasRenderingContext2D) => {
  const W = 1024, H = 512, gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, "#1e4a8a"); gr.addColorStop(0.5, "#2a62a8"); gr.addColorStop(1, "#1e4a8a");
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  for (let k = 0; k < 9; k++) { const x = hh2(k, 31) * W, y = 120 + hh2(k, 32) * 280; g.fillStyle = ["#5a8a4a", "#8a7a52", "#4a7a3e", "#a08a5a"][k % 4];
    g.beginPath(); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, r = (40 + 80 * hh2(k, 33)) * (0.6 + 0.5 * hh2(k * 14 + i, 34)); const px = x + Math.cos(a) * r * 1.4, py = y + Math.sin(a) * r * 0.8; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); }
  for (let k = 0; k < 120; k++) { const x = hh2(k, 41) * W, y = hh2(k, 42) * H, w = 30 + 90 * hh2(k, 43); g.fillStyle = `rgba(255,255,255,${0.35 + 0.5 * hh2(k, 44)})`;
    g.beginPath(); g.ellipse(x, y, w, w * (0.12 + 0.2 * hh2(k, 45)), (hh2(k, 46) - 0.5) * 0.8, 0, 7); g.fill(); }
  g.fillStyle = "#f2f6fa"; g.fillRect(0, 0, W, 26); g.fillRect(0, H - 26, W, 26);
};
/** the Earth seen from just above (tileable): ocean blues with faint swells, a few coast-and-land shapes, and white
 *  cloud bands and swirls; every shape is drawn with its wrapped copies so the tile repeats without seams */
const earthNearTile = (g: CanvasRenderingContext2D) => {
  const S = 1024; g.fillStyle = "#24589c"; g.fillRect(0, 0, S, S);
  const wrap = (f: (dx: number, dy: number) => void) => { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) f(dx, dy); };
  for (let k = 0; k < 40; k++) { const x = hh2(k, 51) * S, y = hh2(k, 52) * S, r = 60 + 160 * hh2(k, 53); g.fillStyle = `rgba(${hh2(k, 54) < 0.5 ? "40,110,170" : "20,64,128"},0.35)`;
    wrap((dx, dy) => { g.beginPath(); g.ellipse(x + dx, y + dy, r, r * 0.6, hh2(k, 55) * 3, 0, 7); g.fill(); }); }
  for (let k = 0; k < 3; k++) { const x = hh2(k, 61) * S, y = hh2(k, 62) * S, c = ["#6a8a52", "#9a8a5e", "#5a7a46"][k];
    wrap((dx, dy) => { g.fillStyle = "#3a8ab0"; g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = (90 + 70 * hh2(k * 18 + i, 63)) * 1.12; const px = x + dx + Math.cos(a) * r * 1.5, py = y + dy + Math.sin(a) * r; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill();
      g.fillStyle = c; g.beginPath(); for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 90 + 70 * hh2(k * 18 + i, 63); const px = x + dx + Math.cos(a) * r * 1.5, py = y + dy + Math.sin(a) * r; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.closePath(); g.fill(); }); }
  for (let k = 0; k < 140; k++) { const x = hh2(k, 71) * S, y = hh2(k, 72) * S, w = 30 + 140 * hh2(k, 73), a = 0.3 + 0.55 * hh2(k, 74), rot = (hh2(k, 75) - 0.5) * 0.9;
    wrap((dx, dy) => { const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, w); gr.addColorStop(0, `rgba(255,255,255,${a})`); gr.addColorStop(0.6, `rgba(250,252,255,${a * 0.6})`); gr.addColorStop(1, "rgba(250,252,255,0)");
      g.fillStyle = gr; g.save(); g.translate(x + dx, y + dy); g.rotate(rot); g.scale(1, 0.32 + 0.3 * hh2(k, 76)); g.beginPath(); g.arc(0, 0, w, 0, 7); g.fill(); g.restore(); }); }
};
/** a heavy stage curtain in deep blue with vertical folds */
const curtainTile = (g: CanvasRenderingContext2D) => {
  for (let x = 0; x < 256; x++) { const v = 0.5 + 0.5 * Math.sin(x / 256 * Math.PI * 8); g.fillStyle = `rgb(${30 + 20 * v},${46 + 26 * v},${96 + 40 * v})`; g.fillRect(x, 0, 1, 256); }
};
/** an optician's wall of frames: rows of small spectacles on a pale board (geometry-free) */
const framesTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#f2ece0"; g.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) { const x = 34 + c * 62, y = 24 + r * 40, col2 = ["#1e1d22", "#8a3a2a", "#2a4a8a", "#6a4a2a", "#c8a04a"][(r + c) % 5];
    g.fillStyle = "#e0d8c8"; g.fillRect(x - 28, y + 12, 56, 4);
    g.strokeStyle = col2; g.lineWidth = 3.5; for (const s of [-1, 1]) { g.beginPath(); if ((r + c) % 2) g.arc(x + s * 12, y, 9, 0, 7); else g.rect(x + s * 12 - 10, y - 7, 20, 14); g.stroke(); }
    g.beginPath(); g.moveTo(x - 3, y - 2); g.lineTo(x + 3, y - 2); g.stroke(); }
};
const makeProc = () => {
  PH.tex.win = canvasTex(512, 512, winTile(false)); PH.tex.winlit = canvasTex(512, 512, winTile(true));
  PH.tex.esb = canvasTex(512, 512, esbTile(false)); PH.tex.esblit = canvasTex(512, 512, esbTile(true));
  PH.tex.girder = canvasTex(256, 256, girderTile); PH.tex.poster = canvasTex(512, 512, posterTile); PH.tex.deco = canvasTex(256, 256, decoTile);
  PH.tex.wtc = canvasTex(512, 512, wtcTile); PH.tex.glass = canvasTex(256, 256, glassTile); PH.tex.tv = canvasTex(256, 256, tvTile); PH.tex.clap = canvasTex(256, 256, clapTile);
  PH.tex.falls = canvasTex(256, 256, fallsTile); PH.tex.modern = canvasTex(512, 512, modernTile); PH.tex.names = canvasTex(512, 128, namesTile);
  PH.tex.web = canvasTex(256, 192, webTile); PH.tex.dial = canvasTex(256, 192, dialTile); PH.tex.panel = canvasTex(256, 256, panelTile);
  PH.tex.bill0 = canvasTex(512, 256, billTile(0)); PH.tex.bill1 = canvasTex(512, 256, billTile(1)); PH.tex.bill2 = canvasTex(512, 256, billTile(2));
  PH.tex.board = canvasTex(512, 256, boardTile); PH.tex.shop = canvasTex(256, 256, shopTile); PH.tex.brickwin = canvasTex(256, 256, brickwinTile); PH.tex.brickwinglow = canvasTex(256, 256, brickwinGlowTile); PH.tex.duskwin = canvasTex(256, 256, duskwinTile);
  for (let k = 0; k < 3; k++) PH.tex[("store" + k) as "store0"] = canvasTex(512, 256, storeTile(k));
  PH.tex.code = canvasTex(256, 192, codeTile); PH.tex.sepia0 = canvasTex(256, 192, sepiaTile(0)); PH.tex.sepia1 = canvasTex(256, 192, sepiaTile(1));
  PH.tex.tapes = canvasTex(512, 256, tapesTile); PH.tex.slot = canvasTex(128, 128, slotTile); PH.tex.carpet = canvasTex(256, 256, carpetTile);
  PH.tex.aisle = canvasTex(512, 256, aisleTile); PH.tex.floortile = canvasTex(256, 256, floorTile); PH.tex.rack = canvasTex(128, 256, rackTile);
  PH.tex.calendar = canvasTex(256, 320, calendarTile);
  PH.tex.starsblur = canvasTex(512, 320, starsTile(true)); PH.tex.starssharp = canvasTex(512, 320, starsTile(false));
  PH.tex.galblur = canvasTex(256, 320, galaxyTile(true)); PH.tex.galsharp = canvasTex(256, 320, galaxyTile(false));
  PH.tex.disship = canvasTex(256, 200, disTile(0)); PH.tex.disair = canvasTex(256, 200, disTile(1)); PH.tex.disscope = canvasTex(256, 200, disTile(2));
  PH.tex.foil = canvasTex(256, 256, foilTile); PH.tex.solar = canvasTex(128, 256, solarTile); PH.tex.mirror = canvasTex(256, 256, mirrorTile);
  PH.tex.earth = canvasTex(1024, 512, earthTile); PH.tex.earthnear = canvasTex(1024, 1024, earthNearTile); PH.tex.earthnear.wrapS = PH.tex.earthnear.wrapT = THREE.RepeatWrapping; PH.tex.curtain = canvasTex(256, 256, curtainTile); PH.tex.frames = canvasTex(256, 256, framesTile);
};
export const loadAssets = async () => {
  makeProc();
  await Promise.all(Object.entries(TEX_SRC).map(([k, url]) => new Promise<void>((res) => {
    const img = new Image();
    img.onload = () => { const t = new THREE.Texture(GREY.has(k) ? greyOf(img) : img); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; PH.tex[k as TexName] = t; res(); };
    img.onerror = () => res();
    img.src = url as unknown as string;
  })));
  const gl = new GLTFLoader();
  await Promise.all(Object.entries(MODEL_SRC).map(async ([k, bin]) => {
    try { const g = await gl.parseAsync(u8buf(bin as unknown as Uint8Array), ""); PH.model[k as ModelName] = toonify(g.scene); }
    catch (e) { console.warn("model", k, (e as Error).message); PH.model[k as ModelName] = new THREE.Group(); }
  }));
  try {
    const tex = new HDRLoader().parse(u8buf(hdrDay as unknown as Uint8Array));
    const dt = new THREE.DataTexture(tex.data as Uint16Array, tex.width, tex.height, THREE.RGBAFormat, tex.type);
    dt.mapping = THREE.EquirectangularReflectionMapping; dt.minFilter = THREE.LinearFilter; dt.magFilter = THREE.LinearFilter; dt.generateMipmaps = false; dt.needsUpdate = true;
    PH.env = dt;
  } catch { PH.env = null; }
};
/** a placed copy of a Poly Haven model (shares geometry + materials), uniform scale s, yaw */
export const place = (name: ModelName, parent: THREE.Object3D, x: number, y: number, z: number, s = 1, yaw = 0) => {
  const c = PH.model[name].clone(true);
  c.position.set(x, y, z); c.scale.setScalar(s); c.rotation.y = yaw; parent.add(c);
  return c;
};
/** unlit textured material (lit night windows): the texture shows as painted, fog applies */
const litMats = new Map<string, THREE.Material>();
export const litMat = (name: TexName, k = 1) => {
  const key = `${name}|${k}`;
  let m = litMats.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ map: PH.tex[name] ?? null, color: new THREE.Color(k, k, k) }); litMats.set(key, m); }
  return m;
};
/** tiled two-tone material from a Poly Haven texture (repeat in world metres via geometry UVs / rep) */
const texMats = new Map<string, THREE.Material>();
export const phMat = (name: TexName, rx = 1, ry = 1, tint = "#ffffff", side: THREE.Side = THREE.FrontSide) => {
  const key = `${name}|${rx}|${ry}|${tint}|${side}`;
  let m = texMats.get(key);
  if (!m) {
    const t = PH.tex[name]?.clone(); if (t) { t.repeat.set(rx, ry); t.needsUpdate = true; }
    const cut = name === "girder";
    m = twoTone(new THREE.MeshLambertMaterial({ map: t ?? null, color: tint, side: cut ? THREE.DoubleSide : side, alphaTest: cut ? 0.5 : 0 }));
    texMats.set(key, m);
  }
  return m;
};
