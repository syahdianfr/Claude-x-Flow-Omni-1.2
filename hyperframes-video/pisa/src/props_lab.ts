// Low-poly furniture shared with the microwave short (props_wave.ts there): a lab bench, kitchen counters and a fridge.
import { Batch, box, col } from "./geo";

/** a 1940s lab bench along x: a dark linoleum top on steel legs, a drawer block */
export const labBench = (b: Batch, x: number, z: number, w = 3.0) => {
  const top = col("#3a4a44"), steel = col("#6a6e72");
  b.add(box(x, 0.9, z, w, 0.06, 0.8), top);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(x + sx * (w / 2 - 0.08), 0.44, z + sz * 0.34, 0.06, 0.88, 0.06), steel);
  b.add(box(x + w / 2 - 0.4, 0.55, z, 0.6, 0.6, 0.7), col("#7a7e82"));
  for (let k = 0; k < 3; k++) b.add(box(x + w / 2 - 0.4, 0.35 + k * 0.2, z - 0.36, 0.2, 0.025, 0.02), col("#c8c4b8"));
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
