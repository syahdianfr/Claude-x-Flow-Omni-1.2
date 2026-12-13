// Low-poly props of "The Glue That Failed" (our own, merged into Batches): glassware on a lab bench, a shelf of brown
// bottles, a stack of yellow scrap paper, church pews, a tall window of plain coloured panes, organ pipes, the choir
// riser, a ball pit full of coloured balls, toy blocks, a shop's display table of yellow pads, yellow notes stuck flat on
// a wall. No words, numbers, emblems or religious symbols anywhere.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
export const YEL = "#f6d84a";

/** glassware on a bench top at y: conical flasks, beakers, a rack of test tubes (pale glass, milky glue) */
export const glassware = (b: Batch, x: number, y: number, z: number, seed = 0) => {
  const glass = unlit("#dceef4", 1.0), milk = col("#f2ecd8");
  for (let k = 0; k < 3; k++) { const fx = x - 0.5 + k * 0.42 + 0.1 * hh(k, seed);
    if ((k + seed) % 2) { b.add(new THREE.CylinderGeometry(0.03, 0.1, 0.2, 12).toNonIndexed().translate(fx, y + 0.1, z), glass); b.add(cyl(0.03, 0.03, 0.08, 8).translate(fx, y + 0.24, z), glass); b.add(new THREE.CylinderGeometry(0.06, 0.1, 0.09, 12).toNonIndexed().translate(fx, y + 0.05, z), milk); }
    else { b.add(cyl(0.07, 0.07, 0.16, 12).translate(fx, y + 0.08, z), glass); b.add(cyl(0.065, 0.065, 0.07, 12).translate(fx, y + 0.04, z), milk); } }
  b.add(box(x + 0.75, y + 0.05, z, 0.3, 0.1, 0.1), col("#8a6a4a"));
  for (let k = 0; k < 5; k++) b.add(cyl(0.015, 0.015, 0.18, 6).translate(x + 0.63 + k * 0.06, y + 0.13, z), col(["#f2ecd8", "#e8c86a", "#f2ecd8", "#c8d8e8", "#f2ecd8"][k]));
};
/** a wall shelf of brown and green bottles, against a +z wall at z */
export const bottleShelf = (b: Batch, x: number, y: number, z: number, w = 2.0) => {
  for (const dy of [0, 0.45]) { b.add(box(x, y + dy, z - 0.15, w, 0.04, 0.3), col("#8a6a4a"));
    for (let k = 0; k < Math.floor(w / 0.16); k++) { const bx = x - w / 2 + 0.1 + k * 0.16, h = 0.18 + 0.1 * hh(k, dy * 10); b.add(cyl(0.05, 0.05, h, 8).translate(bx, y + dy + 0.02 + h / 2, z - 0.15), col(["#6a3a1e", "#2e5a3a", "#8a5a2a", "#f2ece0"][(k + Math.round(dy * 10)) % 4])); } }
};
/** a stack of reams of yellow scrap paper on the floor (n reams) */
export const yellowStack = (b: Batch, x: number, z: number, n = 6) => {
  for (let k = 0; k < n; k++) b.add(box(x + 0.02 * hh(k, 1), 0.06 + k * 0.11, z + 0.02 * hh(k, 2), 0.44, 0.1, 0.32), col(k % 2 ? YEL : "#f2d040"));
};
/** a church pew along x (facing +z) */
export const pew = (b: Batch, x: number, z: number, w = 3.0) => {
  const wood = col("#7a4a2e");
  b.add(box(x, 0.45, z, w, 0.06, 0.42), wood); b.add(box(x, 0.8, z - 0.2, w, 0.62, 0.06), wood);
  for (const s of [-1, 1]) b.add(box(x + s * w / 2, 0.5, z - 0.05, 0.08, 1.0, 0.5), col("#6a3e26"));
};
/** a tall arched window of plain coloured panes on a +z wall (no figures or symbols) */
export const churchWindow = (b: Batch, x: number, y: number, z: number, w = 1.0, h = 2.6, south = false) => {
  const R = (g: THREE.BufferGeometry) => (south ? g : g.rotateY(Math.PI)), sz = south ? -1 : 1;
  const fr = col("#d8d0c0"), C = ["#4a8ad8", "#e8b83a", "#c8463a", "#5ab86a", "#8a6ad8", "#e8e2c8"];
  b.add(R(new THREE.PlaneGeometry(w + 0.16, h + 0.16).toNonIndexed()).translate(x, y, z - 0.004 * sz), fr);
  b.add(R(new THREE.CircleGeometry(w / 2 + 0.08, 18, 0, Math.PI).toNonIndexed()).translate(x, y + h / 2, z - 0.004 * sz), fr);
  const nx = 3, ny = 6, pw = w / nx, ph = h / ny;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) b.add(R(new THREE.PlaneGeometry(pw * 0.86, ph * 0.86).toNonIndexed()).translate(x - w / 2 + pw * (i + 0.5), y - h / 2 + ph * (j + 0.5), z - 0.008 * sz), unlit(C[(i * 3 + j * 2 + Math.round(x)) % 6], 1.1));
  b.add(R(new THREE.CircleGeometry(w / 2 * 0.9, 18, 0, Math.PI).toNonIndexed()).translate(x, y + h / 2, z - 0.008 * sz), unlit("#e8b83a", 1.15));
};
/** organ pipes against a +z wall */
export const organPipes = (b: Batch, x: number, z: number, n = 13) => {
  b.add(box(x, 1.0, z - 0.2, n * 0.22 + 0.3, 2.0, 0.4), col("#7a4a2e"));
  for (let k = 0; k < n; k++) { const c = Math.abs(k - (n - 1) / 2), h = 2.6 - c * 0.16; b.add(cyl(0.08, 0.08, h, 12).translate(x - (n - 1) * 0.11 + k * 0.22, 2.0 + h / 2, z - 0.25), col("#c8ac6a")); }
};
/** a ball pit: a round padded wall filled with coloured balls (top of the balls at about 0.34 m) */
export const ballPit = (b: Batch, x: number, z: number, r = 0.75) => {
  b.add(new THREE.CylinderGeometry(r, r, 0.28, 28, 1, true).toNonIndexed().translate(x, 0.14, z), col("#3a8ad8"));
  b.add(new THREE.TorusGeometry(r, 0.07, 8, 28).toNonIndexed().rotateX(Math.PI / 2).translate(x, 0.28, z), col("#e8483a"));
  const C = ["#e8483a", "#f2c43a", "#3a8ad8", "#4ac87a", "#e86a9a", "#f6f4ee"];
  for (let k = 0; k < 200; k++) { const a = k * 2.4, rr = (r - 0.08) * Math.sqrt(hh(k, 1)), y = 0.06 + 0.26 * hh(k, 2);
    b.add(new THREE.SphereGeometry(0.07, 8, 6).toNonIndexed().translate(x + Math.cos(a) * rr, y + 0.04, z + Math.sin(a) * rr), col(C[k % 6])); }
};
/** a few toy blocks scattered on the floor */
export const toyBlocks = (b: Batch, x: number, z: number) => {
  for (let k = 0; k < 7; k++) { const g = box(0, 0, 0, 0.16, 0.16, 0.16); g.rotateY(hh(k, 3) * 3); g.translate(x + (hh(k, 1) - 0.5) * 1.2, 0.08 + (k === 6 ? 0.16 : 0), z + (hh(k, 2) - 0.5) * 0.8); b.add(g, col(["#e8483a", "#f2c43a", "#3a8ad8", "#4ac87a"][k % 4])); }
};
/** a shop's display table outside its door: a cloth, stacks of yellow pads */
export const padTable = (b: Batch, x: number, z: number) => {
  b.add(box(x, 0.4, z, 1.1, 0.8, 0.6), col("#c8352c")); b.add(box(x, 0.81, z, 1.16, 0.03, 0.66), col("#f2ece0"));
  for (let k = 0; k < 6; k++) b.add(box(x - 0.4 + (k % 3) * 0.4, 0.86 + Math.floor(k / 3) * 0.06, z - 0.12 + Math.floor(k / 3) * 0.2, 0.18, 0.06, 0.18), col(YEL));
};
/** n yellow notes stuck flat on a wall facing -z, scattered in a w x h patch centred on (x, y) */
export const notesOn = (b: Batch, x: number, y: number, z: number, w: number, h: number, n: number, seed = 0, sz = 0.14) => {
  for (let k = 0; k < n; k++) { const g = new THREE.PlaneGeometry(sz, sz).toNonIndexed(); g.rotateZ((hh(k, seed + 1) - 0.5) * 0.4); g.rotateY(Math.PI);
    g.translate(x + (hh(k, seed + 2) - 0.5) * w, y + (hh(k, seed + 3) - 0.5) * h, z - 0.01 - 0.001 * k); b.add(g, unlit(["#f6d84a", "#f6d84a", "#fbe07a", "#f2c838"][k % 4], 1.0)); }
};
