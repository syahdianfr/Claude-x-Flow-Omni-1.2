// Low-poly props of "The Dog Who Invented Velcro" (our own, merged into Batches): burdock clumps with their burr heads,
// snowy rock peaks, a Swiss chalet, a wooden rail fence, a writing desk with a lamp, a workbench with cloth rolls and a
// sewing machine, a red heat lamp, a big hand loom, a fashion runway with gilt chairs, a space cabin's handrails and
// portholes, food pouches. No words, numbers or emblems anywhere.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";
import { T } from "./props_electric";
import { hash } from "./props_ny";

/** a burdock clump: broad dark leaves near the ground, stalks topped with purple-brown burr heads, about s m tall */
export const burdock = (b: Batch, x: number, z: number, s: number, seed: number) => {
  const leaf = col(["#3e6a34", "#46743a", "#36602e"][seed % 3]), stalk = col("#5a6a3a"), head = col("#6e4c3a"), tip = col("#9a5a8a");
  for (let k = 0; k < 5; k++) { const a = k * 1.26 + seed, r = 0.26 * s;
    b.add(new THREE.SphereGeometry(0.3 * s, 8, 5).toNonIndexed().scale(1.1, 0.3, 0.7).rotateY(a).translate(x + Math.cos(a) * r, 0.14 * s, z + Math.sin(a) * r), leaf); }
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + seed * 0.7, ox = Math.cos(a) * 0.14 * s, oz = Math.sin(a) * 0.14 * s, h = s * (0.75 + 0.3 * hash(k, seed));
    b.add(cyl(0.012 * s, 0.02 * s, h, 5).translate(x + ox, h / 2, z + oz), stalk);
    for (let j = 0; j < 4; j++) { const hx = x + ox + 0.09 * s * Math.cos(j * 1.6 + k), hz = z + oz + 0.09 * s * Math.sin(j * 1.6 + k), hy = h - 0.05 * s * j;
      b.add(new THREE.IcosahedronGeometry(0.045 * s, 0).toNonIndexed().translate(hx, hy, hz), head);
      b.add(new THREE.SphereGeometry(0.02 * s, 6, 4).toNonIndexed().translate(hx, hy + 0.04 * s, hz), tip); } }
};
/** a rock peak with a snow cap: r base radius, h height */
export const peak = (b: Batch, x: number, z: number, r: number, h: number, seed: number) => {
  const rock = col(["#8a8c96", "#7a7e8a", "#969aa4"][seed % 3]), snow = col("#f4f6fa"), forest = col("#3a5a3e");
  b.add(new THREE.ConeGeometry(r, h, 7, 1).toNonIndexed().rotateY(seed).translate(x, h / 2 - 2, z), rock);
  b.add(new THREE.ConeGeometry(r * 0.42, h * 0.42, 7, 1).toNonIndexed().rotateY(seed).translate(x, h * 0.79 - 1.6, z), snow);
  b.add(new THREE.CylinderGeometry(r * 0.86, r * 1.04, h * 0.14, 7, 1).toNonIndexed().rotateY(seed).translate(x, h * 0.07 - 2, z), forest);
};
/** a Swiss chalet, front facing local -z: a stone base, a wooden upper storey, a wide low roof, a balcony */
export const chalet = (b: Batch, M: THREE.Matrix4, w = 9, d = 7) => {
  const wood = col("#8a5a34"), dark = col("#5a3a22"), stone = col("#c8c0b0"), roof = col("#4a3a32"), white = col("#f2eee4");
  b.add(box(0, 1.2, 0, w, 2.4, d), stone, M); b.add(box(0, 3.8, 0, w, 2.8, d), wood, M);
  for (const s of [-1, 1]) { const g = box(s * w * 0.27, 0, 0, w * 0.62, 0.22, d + 2.0); g.rotateZ(-s * 0.42); g.translate(0, 6.0, 0); b.add(g, roof, M); }
  b.add(box(0, 2.7, -d / 2 - 0.6, w * 0.8, 0.12, 1.2), dark, M); for (let k = 0; k < 9; k++) b.add(box(-w * 0.4 + k * w * 0.1, 3.15, -d / 2 - 1.15, 0.08, 0.8, 0.08), dark, M);
  b.add(box(0, 3.55, -d / 2 - 1.15, w * 0.8, 0.08, 0.1), dark, M);
  for (const x of [-2.6, 0, 2.6]) { b.add(box(x, 4.0, -d / 2 - 0.02, 1.0, 1.1, 0.04), unlit("#9ab4c8", 0.9), M); for (const s of [-1, 1]) b.add(box(x + s * 0.7, 4.0, -d / 2 - 0.04, 0.36, 1.1, 0.04), col("#3a6a3a"), M); }
  for (const x of [-2.6, 2.6]) b.add(box(x, 1.2, -d / 2 - 0.02, 0.9, 0.9, 0.04), unlit("#9ab4c8", 0.9), M);
  b.add(box(0, 1.0, -d / 2 - 0.02, 1.1, 2.0, 0.05), dark, M); b.add(box(0, 6.6, 0, 0.6, 1.2, 0.6), white, M);
  for (let k = 0; k < 10; k++) b.add(box(-w * 0.45 + k * w * 0.1, 0.6 + (k % 2) * 0.1, -d / 2 - 1.3, 0.6, 0.3, 0.3), col(k % 3 ? "#a8743e" : "#8a5a34"), M); // stacked firewood
};
/** a wooden rail fence from (x0, z0) to (x1, z1) */
export const railFence = (b: Batch, x0: number, z0: number, x1: number, z1: number) => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), yaw = Math.atan2(x1 - x0, z1 - z0), w = col("#8a6a4a");
  for (let i = 0; i <= n; i++) { const u = i / n; b.add(box(0, 0.55, 0, 0.12, 1.1, 0.12), w, T(x0 + (x1 - x0) * u, 0, z0 + (z1 - z0) * u, yaw)); }
  for (const y of [0.5, 0.9]) b.add(box(0, y, 0, 0.06, 0.08, L), w, T((x0 + x1) / 2, 0, (z0 + z1) / 2, yaw));
};
/** a writing desk against a north wall (+z), its top at 0.9 m: drawers, a green-shaded lamp */
export const desk = (b: Batch, x: number, z: number, w = 1.8) => {
  const wood = col("#6a4428"), dark = col("#4a2e1a");
  b.add(box(x, 0.88, z, w, 0.06, 0.8), wood);
  for (const s of [-1, 1]) b.add(box(x + s * (w / 2 - 0.25), 0.43, z, 0.46, 0.84, 0.74), dark);
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.add(box(x + s * (w / 2 - 0.25), 0.2 + k * 0.25, z - 0.375, 0.12, 0.03, 0.02), col("#c8a04a"));
  b.add(cyl(0.08, 0.1, 0.03, 10).translate(x - w / 2 + 0.25, 0.925, z + 0.2), col("#2a3a2a"));
  b.add(cyl(0.012, 0.012, 0.36, 6).translate(x - w / 2 + 0.25, 1.1, z + 0.2), col("#c8a04a"));
  b.add(new THREE.ConeGeometry(0.16, 0.14, 12, 1, true).toNonIndexed().translate(x - w / 2 + 0.25, 1.3, z + 0.12), col("#2e6a3a"));
  for (let k = 0; k < 4; k++) b.add(box(x + 0.5 + k * 0.02, 0.98, z + 0.25, 0.02, 0.14, 0.2), col(["#7a2a2a", "#2a4a6a", "#5a5a2a", "#3a2a4a"][k])); // books
};
/** a workbench along a wall: rolls of cloth, a treadle sewing machine */
export const workbench = (b: Batch, x: number, z: number, w = 3.4) => {
  const wood = col("#8a6242");
  b.add(box(x, 0.86, z, w, 0.08, 0.9), wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(x + sx * (w / 2 - 0.1), 0.42, z + sz * 0.38, 0.08, 0.84, 0.08), wood);
  for (let k = 0; k < 4; k++) b.add(cyl(0.09, 0.09, 0.7, 12).rotateZ(Math.PI / 2).translate(x - w / 2 + 0.5 + k * 0.24, 0.99, z + 0.25 - (k % 2) * 0.18), col(["#e6dcc4", "#c8b898", "#4a4a52", "#d8c8a8"][k]));
  const mx = x + w / 2 - 0.7; b.add(box(mx, 0.95, z, 0.5, 0.1, 0.22), col("#1e1d22")); b.add(box(mx + 0.18, 1.12, z, 0.1, 0.3, 0.16), col("#1e1d22")); b.add(box(mx, 1.24, z, 0.46, 0.08, 0.14), col("#1e1d22"));
  b.add(box(mx - 0.2, 1.12, z, 0.04, 0.18, 0.04), col("#c8c8c8"));
};
/** a red heat lamp on a stand (infrared): the bulb glows */
export const heatLamp = (b: Batch, x: number, y: number, z: number) => {
  b.add(cyl(0.012, 0.012, 0.5, 6).translate(x, y + 0.25, z), col("#2a2a2e")); b.add(cyl(0.08, 0.1, 0.02, 10).translate(x, y + 0.01, z), col("#2a2a2e"));
  b.add(new THREE.ConeGeometry(0.16, 0.16, 12, 1, true).toNonIndexed().rotateX(Math.PI).translate(x, y + 0.56, z), col("#3a3a40"));
  b.add(new THREE.SphereGeometry(0.075, 12, 8).toNonIndexed().translate(x, y + 0.5, z), unlit("#ff3a20", 2.2));
};
/** a big hand loom, front facing local -z: a timber frame, warp threads, the woven cloth on the front beam, a bench */
export const loom = (b: Batch, M: THREE.Matrix4) => {
  const wood = col("#7a5434"), thread = col("#efe6d0"), cloth = col("#d8ccb0");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(sx * 0.9, 0.95, sz * 0.7, 0.1, 1.9, 0.1), wood, M);
  for (const sz of [-1, 1]) b.add(box(0, 1.85, sz * 0.7, 1.9, 0.1, 0.1), wood, M);
  for (const sz of [-0.7, 0.7]) b.add(cyl(0.07, 0.07, 1.8, 10).rotateZ(Math.PI / 2).translate(0, 0.85, sz), wood, M);
  for (let k = 0; k < 26; k++) b.add(box(-0.75 + k * 0.06, 0.92, 0.1, 0.008, 0.01, 1.3), thread, M);
  b.add(box(0, 0.88, -0.45, 1.6, 0.012, 0.4), cloth, M);
  b.add(box(0, 1.35, 0, 1.7, 0.5, 0.04), col("#9a7a54"), M); b.add(box(0, 1.6, 0, 1.75, 0.05, 0.08), wood, M);   // the heddle frame
  b.add(box(0, 0.5, -1.25, 1.4, 0.08, 0.36), wood, M); for (const sx of [-1, 1]) b.add(box(sx * 0.6, 0.25, -1.25, 0.08, 0.5, 0.3), wood, M);       // bench
  for (let k = 0; k < 5; k++) b.add(cyl(0.08, 0.08, 0.2, 10).translate(1.4, 0.1 + k * 0.001, -0.2 + k * 0.22), col(["#c8352c", "#e8c040", "#3a6a9a", "#efe6d0", "#4a7a4a"][k]), M);   // bobbins in a basket
};
/** a fashion runway along x, its top at 0.4 m, with a pale carpet */
export const runway = (b: Batch, x: number, z: number, L = 16, w = 1.6) => {
  b.add(box(x, 0.2, z, L, 0.4, w), col("#2a2a30")); b.add(box(x, 0.405, z, L, 0.01, w - 0.2), col("#f2ece0"));
};
/** a gilt salon chair facing local -z */
export const giltChair = (b: Batch, M: THREE.Matrix4) => {
  const gold = col("#c8a24a"), red = col("#9a2a3a");
  b.add(box(0, 0.45, 0, 0.46, 0.08, 0.44), red, M); b.add(box(0, 0.8, 0.2, 0.46, 0.6, 0.06), red, M);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(sx * 0.2, 0.22, sz * 0.19, 0.04, 0.44, 0.04), gold, M);
  b.add(box(0, 1.12, 0.2, 0.5, 0.05, 0.08), gold, M);
};
/** a space cabin's porthole on a +z wall: a dark round window with the Earth's limb, a ring */
export const porthole = (b: Batch, x: number, y: number, z: number, r = 0.32) => {
  b.add(new THREE.CircleGeometry(r * 1.25, 20).toNonIndexed().rotateY(Math.PI).translate(x, y, z - 0.01), col("#9aa0aa"));
  b.add(new THREE.CircleGeometry(r, 20).toNonIndexed().rotateY(Math.PI).translate(x, y, z - 0.02), unlit("#070a18", 1));
  b.add(new THREE.CircleGeometry(r * 0.7, 20, 0, Math.PI).toNonIndexed().rotateY(Math.PI).translate(x, y - r * 0.7, z - 0.03), unlit("#3a7ad8", 1.1));   // the Earth's limb
};
/** a food pouch stuck flat on a +z wall (silver, a coloured patch) */
export const pouch = (b: Batch, x: number, y: number, z: number, c: string, s = 1) => {
  b.add(box(x, y, z - 0.02 * s, 0.16 * s, 0.22 * s, 0.03 * s), col("#d8dce2")); b.add(box(x, y - 0.01 * s, z - 0.04 * s, 0.09 * s, 0.09 * s, 0.01), col(c));
};
