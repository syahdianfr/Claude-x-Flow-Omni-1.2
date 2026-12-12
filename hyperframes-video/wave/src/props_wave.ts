// Low-poly props of "The Chocolate Bar That Invented the Microwave" (our own, merged into Batches): a 1940s lab bench,
// a radar console with a round green scope, the magnetron rig (a finned copper tube with a horn), a radar dish on a
// stand, the first giant microwave oven (a tall steel cabinet), a wheeled dolly, a modern countertop microwave, kitchen
// counters and a fridge, a ship's steel galley counter. No words, numbers or emblems anywhere.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";

/** a 1940s lab bench along x: a dark linoleum top on steel legs, a drawer block */
export const labBench = (b: Batch, x: number, z: number, w = 3.0) => {
  const top = col("#3a4a44"), steel = col("#6a6e72");
  b.add(box(x, 0.9, z, w, 0.06, 0.8), top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(x + sx * (w / 2 - 0.08), 0.44, z + sz * 0.34, 0.06, 0.88, 0.06), steel);
  b.add(box(x + w / 2 - 0.4, 0.55, z, 0.6, 0.6, 0.7), col("#7a7e82"));
  for (let k = 0; k < 3; k++) b.add(box(x + w / 2 - 0.4, 0.35 + k * 0.2, z - 0.36, 0.2, 0.025, 0.02), col("#c8c4b8"));
};
/** a radar console on a bench, front facing -z: a grey cabinet, a round green scope, knobs, a sweep line */
export const radarConsole = (b: Batch, x: number, y: number, z: number) => {
  b.add(box(x, y + 0.32, z, 0.62, 0.64, 0.5), col("#6a7470"));
  b.add(new THREE.CircleGeometry(0.17, 24).toNonIndexed().rotateY(Math.PI).translate(x - 0.08, y + 0.38, z - 0.252), col("#1e2422"));
  b.add(new THREE.CircleGeometry(0.14, 24).toNonIndexed().rotateY(Math.PI).translate(x - 0.08, y + 0.38, z - 0.256), unlit("#3ac86a", 1.15));
  b.add(new THREE.PlaneGeometry(0.012, 0.13).toNonIndexed().rotateY(Math.PI).rotateZ(0.7).translate(x - 0.12, y + 0.42, z - 0.258), unlit("#d8ffd8", 1.3));
  for (let k = 0; k < 3; k++) b.add(cyl(0.025, 0.025, 0.03, 10).rotateX(Math.PI / 2).translate(x + 0.2, y + 0.5 - k * 0.12, z - 0.26), col(["#2a2a2e", "#a83a2a", "#2a2a2e"][k]));
};
/** the magnetron rig on a bench, horn pointing -x: a finned copper block, a magnet, a horn, a red lamp */
export const magnetron = (b: Batch, x: number, y: number, z: number) => {
  const cu = col("#c87a3a"), mag = col("#3a3a40");
  b.add(box(x + 0.18, y + 0.14, z, 0.18, 0.28, 0.3), mag);                                    // the magnet
  b.add(cyl(0.11, 0.11, 0.16, 16).rotateZ(Math.PI / 2).translate(x, y + 0.2, z), cu);         // the copper tube
  for (let k = 0; k < 6; k++) b.add(cyl(0.16, 0.16, 0.012, 16).rotateZ(Math.PI / 2).translate(x - 0.07 + k * 0.028, y + 0.2, z), col("#d88a4a")); // cooling fins
  b.add(new THREE.CylinderGeometry(0.05, 0.16, 0.36, 4, 1, true).toNonIndexed().rotateY(Math.PI / 4).rotateZ(Math.PI / 2).translate(x - 0.3, y + 0.2, z), col("#8a8e92")); // the horn
  b.add(cyl(0.012, 0.012, 0.6, 6).rotateX(Math.PI / 2).translate(x + 0.18, y + 0.04, z + 0.4), col("#1e1d22")); // cables
  b.add(new THREE.SphereGeometry(0.04, 10, 6).toNonIndexed().translate(x + 0.18, y + 0.33, z - 0.05), unlit("#ff4a3a", 1.4)); // the warning lamp
  b.add(box(x - 0.6, y + 0.05, z, 0.3, 0.1, 0.3), col("#5a5e62"));                             // the test stand in front of the horn
};
/** a radar dish on a tripod stand, facing -z (r = dish radius) */
export const dish = (b: Batch, x: number, z: number, r = 0.9) => {
  const steel = col("#8a9096");
  for (let k = 0; k < 3; k++) { const a = k * 2.09; const g = cyl(0.025, 0.025, 1.5, 6); g.rotateX(0.25); g.rotateY(a); g.translate(x + Math.sin(a) * 0.18, 0.72, z + Math.cos(a) * 0.18); b.add(g, steel); }
  b.add(new THREE.SphereGeometry(r, 18, 8, 0, Math.PI * 2, 0, 0.75).toNonIndexed().rotateX(-Math.PI / 2 - 0.35).translate(x, 1.6, z + r * 0.4), col("#c8ccd2"));
  b.add(cyl(0.02, 0.02, r * 0.9, 6).rotateX(Math.PI / 2 - 0.35).translate(x, 1.6 + 0.15, z - r * 0.15), steel);
};
/** the first microwave oven (1947): a steel cabinet about 1.8 m tall, front facing -z; door with a small window, a dial */
export const radarange = (b: Batch, M: THREE.Matrix4) => {
  const steel = col("#c8ccc4"), dark = col("#3a3e42");
  b.add(box(0, 0.92, 0, 0.95, 1.8, 0.75), steel, M);
  b.add(box(0, 1.25, -0.38, 0.72, 0.5, 0.02), col("#b4b8b0"), M);
  b.add(box(0, 1.25, -0.395, 0.34, 0.22, 0.01), unlit("#2a2620", 1), M);
  b.add(box(0.28, 1.25, -0.4, 0.04, 0.3, 0.03), dark, M);
  b.add(cyl(0.06, 0.06, 0.03, 14).rotateX(Math.PI / 2).translate(-0.25, 1.62, -0.39), dark, M);
  b.add(new THREE.SphereGeometry(0.025, 8, 6).toNonIndexed().translate(0.25, 1.62, -0.39), unlit("#ffb83a", 1.3), M);
  for (let k = 0; k < 6; k++) b.add(box(0, 0.25 + k * 0.08, -0.38, 0.6, 0.025, 0.01), dark, M);   // vents
  b.add(box(0, 0.04, 0, 0.98, 0.08, 0.78), dark, M);
};
/** a low wheeled dolly, local x along the pull */
export const dolly = (b: Batch, M: THREE.Matrix4) => {
  b.add(box(0, 0.12, 0, 1.2, 0.05, 0.9), col("#7a5a3a"), M);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(cyl(0.07, 0.07, 0.05, 12).rotateX(Math.PI / 2).translate(sx * 0.5, 0.07, sz * 0.4), col("#1e1d22"), M);
  b.add(cyl(0.015, 0.015, 0.9, 6).rotateZ(-0.9).translate(0.95, 0.45, 0), col("#3a3a40"), M);
};
/** a modern countertop microwave on a counter top at y, front facing -z: a white box, a dark glass door, a keypad */
export const microwave = (b: Batch, x: number, y: number, z: number) => {
  b.add(box(x, y + 0.16, z, 0.55, 0.32, 0.4), col("#ece8e2"));
  b.add(box(x - 0.07, y + 0.16, z - 0.205, 0.36, 0.25, 0.01), col("#1e2024"));
  b.add(box(x - 0.07, y + 0.16, z - 0.21, 0.26, 0.17, 0.01), unlit("#2e2a24", 1));
  b.add(box(x + 0.19, y + 0.16, z - 0.205, 0.11, 0.26, 0.01), col("#2a2c30"));
  for (let k = 0; k < 9; k++) b.add(box(x + 0.165 + (k % 3) * 0.025, y + 0.12 + Math.floor(k / 3) * 0.03, z - 0.212, 0.016, 0.016, 0.004), col("#9aa0a8"));
  b.add(box(x + 0.19, y + 0.26, z - 0.212, 0.08, 0.025, 0.004), unlit("#3ad86a", 1.2));
};
/** kitchen counter along x, front at -z: cabinets, a worktop, wall cupboards */
export const counter = (b: Batch, x: number, z: number, w: number, top = "#e8e4dc", door = "#7aa8b8") => {
  b.add(box(x, 0.45, z, w, 0.86, 0.6), col(door));
  b.add(box(x, 0.9, z - 0.02, w + 0.04, 0.05, 0.66), col(top));
  for (let k = 0; k < Math.floor(w / 0.6); k++) { const cx = x - w / 2 + 0.3 + k * 0.6; b.add(box(cx, 0.45, z - 0.305, 0.56, 0.8, 0.01), col(door, 1.04)); b.add(box(cx + 0.2, 0.7, z - 0.32, 0.03, 0.12, 0.02), col("#c8c8cc")); }
  b.add(box(x, 1.95, z + 0.12, w, 0.7, 0.36), col(door));
  for (let k = 0; k < Math.floor(w / 0.6); k++) b.add(box(x - w / 2 + 0.3 + k * 0.6, 1.95, z - 0.065, 0.56, 0.64, 0.01), col(door, 1.04));
  b.add(box(x, 1.3, z + 0.29, w, 0.6, 0.02), col("#f2f0ea"));   // tiled splashback
};
/** a fridge, front at -z */
export const fridge = (b: Batch, x: number, z: number) => {
  b.add(box(x, 0.92, z, 0.75, 1.84, 0.66), col("#e8eaec"));
  b.add(box(x, 1.3, z - 0.335, 0.73, 0.01, 0.01), col("#aab0b6"));
  for (const y of [0.8, 1.55]) b.add(box(x + 0.3, y, z - 0.35, 0.03, 0.3, 0.03), col("#9aa0a6"));
};
/** a ship's galley counter along x: brushed steel with a rail, pots on top, front at -z */
export const galleyCounter = (b: Batch, x: number, z: number, w: number) => {
  const st = col("#aab0b4");
  b.add(box(x, 0.45, z, w, 0.9, 0.7), st); b.add(box(x, 0.92, z, w + 0.04, 0.04, 0.74), col("#c4c8cc"));
  b.add(cyl(0.015, 0.015, w, 6).rotateZ(Math.PI / 2).translate(x, 0.98, z - 0.36), col("#8a9096"));
  for (let k = 0; k < Math.floor(w / 0.9); k++) b.add(cyl(0.16, 0.14, 0.22, 14).translate(x - w / 2 + 0.5 + k * 0.9, 1.05, z + 0.1), col(k % 2 ? "#5a5e62" : "#8a6a4a"));
};
