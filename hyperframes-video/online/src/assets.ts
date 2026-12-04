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

const TEX_SRC = { grass, asphalt, stucco, concrete, lino, plaster, brick, brick2, wood, rust, pave, terrazzo, debris, granite };
const MODEL_SRC = { hydrant, bench, desk, clipboard, crate, barrel, ladder, lamp1, toolbox, bucket, cement, chair, cagelamp, sledge };
/** procedural facade / frame textures drawn at init (no fetch): generic office windows, the Empire State facade (limestone
 *  piers, chrome-nickel steel mullion strips, aluminium spandrels), night versions with lit windows, the steel frame grid
 *  (alpha cut-out), a 1930 hoarding poster of the tower (a picture, no lettering) */
const PROC = ["win", "winlit", "esb", "esblit", "girder", "poster", "deco", "wtc", "glass", "tv", "clap", "falls", "modern", "names", "web", "dial", "panel", "bill0", "bill1", "bill2", "board", "shop", "brickwin", "duskwin", "store0", "store1", "store2"] as const;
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
const GREY = new Set(["grass", "asphalt", "concrete", "lino", "pave", "debris", "terrazzo", "rust", "granite"]);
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
/** two-storey brick shopfront upper floor (tile 8 m): sash windows with white frames on brick (tint sets brick colour) */
const brickwinTile = (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#b8b8b8"; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 8) { g.fillStyle = "rgba(60,60,60,0.25)"; g.fillRect(0, y, 256, 1); for (let x = (y / 8) % 2 ? 0 : 8; x < 256; x += 16) g.fillRect(x, y, 1, 8); }
  for (let k = 0; k < 2; k++) { const x = 40 + k * 128; g.fillStyle = "#f2f0e8"; g.fillRect(x - 4, 60, 56, 104); g.fillStyle = "#2e3a4c"; g.fillRect(x, 64, 48, 46); g.fillRect(x, 114, 48, 46); g.fillStyle = "#e8e2d2"; g.fillRect(x - 8, 164, 64, 8); }
};
const makeProc = () => {
  PH.tex.win = canvasTex(512, 512, winTile(false)); PH.tex.winlit = canvasTex(512, 512, winTile(true));
  PH.tex.esb = canvasTex(512, 512, esbTile(false)); PH.tex.esblit = canvasTex(512, 512, esbTile(true));
  PH.tex.girder = canvasTex(256, 256, girderTile); PH.tex.poster = canvasTex(512, 512, posterTile); PH.tex.deco = canvasTex(256, 256, decoTile);
  PH.tex.wtc = canvasTex(512, 512, wtcTile); PH.tex.glass = canvasTex(256, 256, glassTile); PH.tex.tv = canvasTex(256, 256, tvTile); PH.tex.clap = canvasTex(256, 256, clapTile);
  PH.tex.falls = canvasTex(256, 256, fallsTile); PH.tex.modern = canvasTex(512, 512, modernTile); PH.tex.names = canvasTex(512, 128, namesTile);
  PH.tex.web = canvasTex(256, 192, webTile); PH.tex.dial = canvasTex(256, 192, dialTile); PH.tex.panel = canvasTex(256, 256, panelTile);
  PH.tex.bill0 = canvasTex(512, 256, billTile(0)); PH.tex.bill1 = canvasTex(512, 256, billTile(1)); PH.tex.bill2 = canvasTex(512, 256, billTile(2));
  PH.tex.board = canvasTex(512, 256, boardTile); PH.tex.shop = canvasTex(256, 256, shopTile); PH.tex.brickwin = canvasTex(256, 256, brickwinTile); PH.tex.duskwin = canvasTex(256, 256, duskwinTile);
  for (let k = 0; k < 3; k++) PH.tex[("store" + k) as "store0"] = canvasTex(512, 256, storeTile(k));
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
