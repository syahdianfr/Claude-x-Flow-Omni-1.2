// Low-poly props of "The Spring That Walked" (our own, merged into Batches): a staircase with a banister, a wall shelf,
// a crate, a stack of books, round dial gauges, a parlour sofa, a bookcase, a floor lamp, a shop counter, toy shelves,
// the store's stepped ramp display, plain gift boxes, jungle trees. No words, numbers, logos or brand marks anywhere.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";
import { staticSpring } from "./spring";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** a staircase of n steps going DOWN toward +x from x0 (step i spans x0 + i*run .. +run, top at (n - i) * rise), depth z0..z1;
 *  an upper landing toward -x, a banister on the camera side (z0) */
export const stairs = (b: Batch, x0: number, z0: number, z1: number, n: number, rise: number, run: number, landW = 3) => {
  const wood = col("#a8784a"), riser = col("#f2eee4"), zc = (z0 + z1) / 2, d = z1 - z0;
  for (let i = 0; i < n; i++) { const h = (n - i) * rise; b.add(box(x0 + (i + 0.5) * run, h / 2, zc, run, h, d), riser); b.add(box(x0 + (i + 0.5) * run - 0.01, h - 0.012, zc, run + 0.03, 0.025, d + 0.02), wood); }
  b.add(box(x0 - landW / 2, (n * rise) / 2, zc, landW, n * rise, d), riser); b.add(box(x0 - landW / 2, n * rise - 0.012, zc, landW, 0.025, d + 0.02), wood);
  // banister: posts on the steps at the near edge, a sloped rail
  const L = Math.hypot(n * run, n * rise), ang = Math.atan2(n * rise, n * run);
  for (let i = 0; i <= n; i += 2) { const h = (n - i) * rise; b.add(box(x0 + (i + 0.5) * run, h + 0.45, z1 - 0.05, 0.04, 0.9, 0.04), col("#f2eee4")); }
  const rail = box(0, 0, 0, L + 0.2, 0.06, 0.07); rail.rotateZ(-ang); rail.translate(x0 + (n * run) / 2 + 0.14, (n * rise) / 2 + 0.92, z1 - 0.05); b.add(rail, wood);
  b.add(box(x0 + (n + 0.3) * run, 0.55, z1 - 0.05, 0.1, 1.1, 0.1), wood);
};
/** a wall shelf on a +z wall: board at y, from x0 to x1, depth 0.4, two brackets */
export const wallShelf = (b: Batch, x0: number, x1: number, y: number, z: number) => {
  b.add(box((x0 + x1) / 2, y - 0.02, z - 0.2, x1 - x0, 0.04, 0.4), col("#8a6a4a"));
  for (const x of [x0 + 0.12, x1 - 0.12]) { b.add(box(x, y - 0.16, z - 0.02, 0.04, 0.28, 0.04), col("#5a5a5e")); b.add(box(x, y - 0.06, z - 0.14, 0.04, 0.04, 0.26), col("#5a5a5e")); }
};
/** a wooden crate (top at h) */
export const crate = (b: Batch, x: number, z: number, w: number, h: number) => {
  b.add(box(x, h / 2, z, w, h, w), col("#b08a5a"));
  for (const y of [0.25, 0.75]) b.add(box(x, h * y, z - w / 2 - 0.005, w + 0.01, 0.04, 0.01), col("#8a6a40"));
};
/** a stack of n books (top at about n * 0.1) */
export const books = (b: Batch, x: number, z: number, n: number) => {
  const C = ["#8a2a2a", "#2a4a6a", "#4a6a3a", "#c8a04a", "#6a3a5a", "#3a3a3a"];
  for (let k = 0; k < n; k++) { const bx = x + 0.03 * (hh(k, 1) - 0.5), bz = z + 0.03 * (hh(k, 2) - 0.5), w = 0.34 - 0.04 * hh(k, 3);
    b.add(box(bx, 0.05 + k * 0.1, bz, w, 0.095, 0.26), col(C[k % 6])); b.add(box(bx + 0.012, 0.05 + k * 0.1, bz - 0.006, w - 0.01, 0.07, 0.26), col("#f2ead4")); }   // page edges on the front and side
};
/** a round dial gauge on a +z wall (no numbers: plain ticks) */
export const gauge = (b: Batch, x: number, y: number, z: number, r = 0.16) => {
  b.add(cyl(r, r, 0.06, 20).rotateX(Math.PI / 2).translate(x, y, z - 0.03), col("#3a3e42"));
  b.add(new THREE.CircleGeometry(r * 0.84, 20).toNonIndexed().rotateY(Math.PI).translate(x, y, z - 0.062), unlit("#f2eee0", 1.0));
  const nd = box(0, r * 0.35, 0, 0.012, r * 0.7, 0.005); nd.rotateZ(0.6 * (hh(Math.round(x * 10), 1) - 0.5) * 2); nd.translate(x, y, z - 0.066); b.add(nd, col("#a83a2a"));
};
/** rows of finished springs on a bench top (y) along x */
export const springRows = (b: Batch, x: number, y: number, z: number, w: number, rows = 2) => {
  for (let r = 0; r < rows; r++) for (let k = 0; k < Math.floor(w / 0.18); k++) staticSpring(b, x - w / 2 + 0.09 + k * 0.18, y, z - 0.15 + r * 0.2, 1);
};
/** a 1940s sofa, back toward +z */
export const sofa = (b: Batch, x: number, z: number, c = "#7a8a5a") => {
  b.add(box(x, 0.24, z, 2.0, 0.3, 0.8), col(c)); b.add(box(x, 0.62, z + 0.32, 2.0, 0.55, 0.18), col(c));
  for (const s of [-1, 1]) b.add(box(x + s * 0.94, 0.45, z, 0.16, 0.36, 0.8), col(c, 0.9));
  for (const s of [-1, 1]) b.add(box(x + s * 0.45, 0.43, z - 0.04, 0.86, 0.1, 0.68), col(c, 1.05));
};
/** a bookcase against a +z wall */
export const bookcase = (b: Batch, x: number, z: number, w = 1.4, h = 2.0) => {
  b.add(box(x, h / 2, z - 0.18, w, h, 0.34), col("#7a5434"));
  const C = ["#8a2a2a", "#2a4a6a", "#4a6a3a", "#c8a04a", "#6a3a5a", "#d8d0b8"];
  for (let s = 0; s < 4; s++) { const y = 0.2 + s * 0.46; b.add(box(x, y + 0.2, z - 0.36, w - 0.1, 0.38, 0.01), col("#4a3020"));
    for (let k = 0; k < Math.floor((w - 0.16) / 0.07); k++) { const bh = 0.24 + 0.1 * hh(k, s); b.add(box(x - w / 2 + 0.11 + k * 0.07, y + 0.02 + bh / 2, z - 0.24, 0.06, bh, 0.22), col(C[(k + s * 2) % 6])); } }
};
/** a standing lamp with a glowing shade */
export const floorLamp = (b: Batch, x: number, z: number) => {
  b.add(cyl(0.16, 0.16, 0.04, 14).translate(x, 0.02, z), col("#4a3a2a")); b.add(cyl(0.02, 0.02, 1.5, 8).translate(x, 0.77, z), col("#4a3a2a"));
  b.add(new THREE.CylinderGeometry(0.16, 0.26, 0.3, 16, 1, true).toNonIndexed().translate(x, 1.62, z), unlit("#f8e2b0", 1.25));
};
/** a shop counter along x (front at -z), glass top */
export const shopCounter = (b: Batch, x: number, z: number, w: number, c = "#8a5a3a") => {
  b.add(box(x, 0.45, z, w, 0.9, 0.6), col(c)); b.add(box(x, 0.92, z, w + 0.06, 0.04, 0.66), col("#e8e2d4"));
  for (let k = 0; k < Math.floor(w / 0.8); k++) b.add(box(x - w / 2 + 0.4 + k * 0.8, 0.5, z - 0.305, 0.66, 0.6, 0.01), col(c, 1.12));
};
/** a wall of toy shelves (+z wall): balls, blocks, drums, tops (no words) */
export const toyShelves = (b: Batch, x: number, z: number, w = 3.0) => {
  b.add(box(x, 1.1, z - 0.02, w, 2.2, 0.04), col("#e8d8bc"));
  for (const s of [-1, 1]) b.add(box(x + s * (w / 2 - 0.02), 1.1, z - 0.2, 0.04, 2.2, 0.38), col("#8a6040"));
  const C = ["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a", "#e86a9a", "#8a5ad8"];
  for (let s = 0; s < 4; s++) { const y = 0.3 + s * 0.52; b.add(box(x, y, z - 0.2, w - 0.06, 0.04, 0.38), col("#8a6040"));
    for (let k = 0; k < Math.floor((w - 0.2) / 0.3); k++) { const tx = x - w / 2 + 0.24 + k * 0.3, c = col(C[(k + s) % 6]), kind = (k * 3 + s) % 4;
      if (kind === 0) b.add(new THREE.SphereGeometry(0.11, 12, 8).toNonIndexed().translate(tx, y + 0.13, z - 0.2), c);
      else if (kind === 1) { b.add(box(tx, y + 0.1, z - 0.2, 0.18, 0.18, 0.18), c); b.add(box(tx, y + 0.27, z - 0.2, 0.14, 0.14, 0.14), col(C[(k + s + 2) % 6])); }
      else if (kind === 2) { b.add(cyl(0.11, 0.11, 0.18, 14).translate(tx, y + 0.11, z - 0.2), c); b.add(cyl(0.115, 0.115, 0.025, 14).translate(tx, y + 0.2, z - 0.2), col("#f2eee4")); }
      else b.add(new THREE.ConeGeometry(0.11, 0.22, 12).toNonIndexed().rotateX(Math.PI).translate(tx, y + 0.13, z - 0.2), c); } }
};
/** the stepped ramp display on a draped table: steps going down toward +x from (x0, top) */
export const rampDisplay = (b: Batch, x0: number, z: number, n: number, rise: number, run: number, top: number) => {
  const xl = x0 - 0.5, xr = x0 + n * run + 0.6, base = top - (n - 1) * rise - 0.06;
  b.add(box((xl + xr) / 2, base / 2, z, xr - xl, base, 0.9), col("#c8352c")); b.add(box((xl + xr) / 2, base + 0.01, z, xr - xl + 0.04, 0.02, 0.94), col("#f2ece0"));
  for (let i = 0; i < n; i++) { const h = top - i * rise - base; b.add(box(x0 + (i + 0.5) * run, base + h / 2, z, run, h, 0.36), col(i % 2 ? "#f2e6c8" : "#e8d8b0")); }
  b.add(box(x0 - 0.25, base + (top - base) / 2, z, 0.5, top - base, 0.36), col("#e8d8b0"));
};
/** a plain gift box with a ribbon (no tags or writing) */
export const giftBox = (b: Batch, x: number, y: number, z: number, s: number, c: string, rib = "#f2e6c8") => {
  b.add(box(x, y + s / 2, z, s, s, s), col(c)); b.add(box(x, y + s / 2, z, s + 0.01, s + 0.01, s * 0.16), col(rib)); b.add(box(x, y + s / 2, z, s * 0.16, s + 0.01, s + 0.01), col(rib));
};
/** a tall jungle tree: a straight trunk, a few big leafy clumps (one side branch at bh toward +z) */
export const jungleTree = (b: Batch, x: number, z: number, h: number, seed = 0) => {
  b.add(cyl(0.22, 0.14, h, 10).translate(x, h / 2, z), col("#6a5040"));
  const leaf = [col("#3a7a3a"), col("#4a8a3a"), col("#2e6a36")];
  for (let k = 0; k < 4; k++) { const r = 1.1 + 0.6 * hh(k, seed); b.add(new THREE.IcosahedronGeometry(r, 1).toNonIndexed().translate(x + (hh(k, seed + 1) - 0.5) * 1.6, h - 0.2 + (hh(k, seed + 2) - 0.3) * 1.2, z + (hh(k, seed + 3) - 0.5) * 1.6), leaf[k % 3]); }
};
/** a broad leafy bush */
export const bush = (b: Batch, x: number, z: number, s = 1, seed = 0) => {
  for (let k = 0; k < 3; k++) b.add(new THREE.IcosahedronGeometry(0.5 * s * (0.8 + 0.4 * hh(k, seed)), 1).toNonIndexed().translate(x + (k - 1) * 0.45 * s, 0.35 * s, z + 0.2 * hh(k, seed + 1)), col(["#3a7a3a", "#4a8a3a", "#2e6a36"][k]));
};
