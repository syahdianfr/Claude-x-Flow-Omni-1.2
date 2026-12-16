// Low-poly props of "One Mouldy Melon" (our own, merged into Batches): glass culture dishes and stacks of them, a
// microscope, flasks, a Bunsen burner, enamel bedpans and biscuit tins on racks, iron hospital beds, a constable's
// helmet, a vase with a rose, steel fermentation tanks with pipes and ladders, cantaloupes (one mouldy), a glass case,
// wooden crates, a grey cargo ship, a stone portico. No words, numbers or emblems anywhere.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, V } from "./geo";
import { strut } from "./props_electric";

const glassM = () => unlit("#d8ecf2", 1.04), agarM = () => col("#e8c868");
/** one glass culture dish lying flat: rim, agar, a few colony dots (no mould) */
export const dish = (b: Batch, x: number, y: number, z: number, r = 0.05) => {
  b.add(cyl(r, r, 0.012, 16).translate(x, y + 0.006, z), glassM());
  b.add(cyl(r * 0.92, r * 0.92, 0.008, 16).translate(x, y + 0.007, z), agarM());
};
/** a crooked stack of n dishes */
export const dishStack = (b: Batch, x: number, y: number, z: number, n: number, seed = 0) => {
  for (let k = 0; k < n; k++) { const ox = 0.006 * Math.sin(k * 2.3 + seed), oz = 0.006 * Math.cos(k * 1.7 + seed); dish(b, x + ox, y + k * 0.014, z + oz); }
};
/** a brass microscope on a horseshoe foot */
export const microscope = (b: Batch, x: number, y: number, z: number) => {
  const br = col("#b8903a"), bl = col("#2a2a30");
  b.add(box(x, y + 0.012, z, 0.12, 0.024, 0.1), bl); b.add(box(x, y + 0.1, z + 0.035, 0.03, 0.17, 0.03), bl);
  b.add(box(x, y + 0.11, z - 0.005, 0.09, 0.012, 0.07), bl);
  b.add(cyl(0.018, 0.018, 0.16, 10).rotateX(0.35).translate(x, y + 0.24, z - 0.0), br); b.add(cyl(0.012, 0.012, 0.05, 8).translate(x, y + 0.33, z + 0.03), bl);
};
/** a conical flask with coloured liquid */
export const flask = (b: Batch, x: number, y: number, z: number, liquid = "#e8c040", s = 1) => {
  b.add(cyl(0.06 * s, 0.018 * s, 0.13 * s, 14).translate(x, y + 0.065 * s, z), glassM());
  b.add(cyl(0.05 * s, 0.03 * s, 0.06 * s, 14).translate(x, y + 0.03 * s, z), unlit(liquid, 1.0));
  b.add(cyl(0.018 * s, 0.018 * s, 0.06 * s, 10).translate(x, y + 0.16 * s, z), glassM());
};
/** a Bunsen burner */
export const bunsen = (b: Batch, x: number, y: number, z: number) => { b.add(cyl(0.04, 0.04, 0.01, 12).translate(x, y + 0.005, z), col("#3a3a40")); b.add(cyl(0.012, 0.012, 0.14, 8).translate(x, y + 0.08, z), col("#9aa0a8")); };
/** a white enamel bedpan (a shallow oval pan, a dark rim) with a mat of mould on it */
export const bedpan = (b: Batch, x: number, y: number, z: number, yaw = 0) => {
  const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z);
  b.add(new THREE.CylinderGeometry(0.16, 0.14, 0.07, 18).toNonIndexed().scale(1, 1, 0.7).translate(0, 0.035, 0), col("#f2f0ea"), M);
  b.add(new THREE.TorusGeometry(0.155, 0.012, 4, 22).toNonIndexed().rotateX(Math.PI / 2).scale(1, 1, 0.7).translate(0, 0.07, 0), col("#2a3a5a"), M);
  b.add(new THREE.CircleGeometry(0.14, 18).toNonIndexed().rotateX(-Math.PI / 2).scale(1, 1, 0.7).translate(0, 0.072, 0), col("#d8d8b0"), M);
  b.add(box(0.2, 0.05, 0, 0.1, 0.03, 0.06), col("#f2f0ea"), M);
};
/** a square biscuit tin, painted */
export const tin = (b: Batch, x: number, y: number, z: number, c: string) => { b.add(box(x, y + 0.06, z, 0.2, 0.12, 0.2), col(c)); b.add(box(x, y + 0.122, z, 0.21, 0.012, 0.21), col("#c8b878")); };
/** open steel shelving: legs and `levels` boards, length len along x */
export const rack = (b: Batch, x: number, z: number, len: number, levels = 4, depth = 0.5, top = 1.9) => {
  const m = col("#7a7e84"), wd = col("#a88a62");
  for (const dx of [-len / 2, 0, len / 2]) for (const dz of [-depth / 2, depth / 2]) b.add(box(x + dx, top / 2, z + dz, 0.04, top, 0.04), m);
  for (let k = 0; k < levels; k++) b.add(box(x, 0.25 + k * ((top - 0.3) / (levels - 1)), z, len + 0.06, 0.025, depth), wd);
};
export const rackLevel = (k: number, levels = 4, top = 1.9) => 0.25 + k * ((top - 0.3) / (levels - 1)) + 0.013;
/** an iron hospital bed, head at local -z... head toward +z (the wall), white sheets and a grey blanket */
export const bed = (b: Batch, M: THREE.Matrix4) => {
  const ir = col("#e8e6e0"), sheet = col("#f6f4ee"), blank = col("#8a9aa8");
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.95, 0.95]) b.add(box(sx, 0.3, sz, 0.04, 0.6, 0.04), ir, M);
  b.add(box(0, 0.85, 0.97, 0.94, 0.04, 0.04), ir, M); for (const sx of [-0.45, 0.45]) b.add(box(sx, 0.62, 0.97, 0.04, 0.5, 0.04), ir, M);
  b.add(box(0, 0.45, 0, 0.9, 0.12, 1.9), sheet, M); b.add(box(0, 0.52, -0.25, 0.94, 0.04, 1.3), blank, M);
  b.add(box(0, 0.54, 0.72, 0.6, 0.1, 0.34), sheet, M);
};
/** a constable's dome helmet (dark blue, a small top knob, a narrow brim) */
export const bobbyHelmet = (b: Batch, x: number, y: number, z: number) => {
  const m = col("#1e2440");
  b.add(new THREE.SphereGeometry(0.1, 14, 10).toNonIndexed().scale(0.85, 1.35, 1).translate(x, y + 0.06, z), m);
  b.add(cyl(0.11, 0.11, 0.012, 16).scale(0.85, 1, 1).translate(x, y + 0.006, z), m); b.add(new THREE.SphereGeometry(0.018, 6, 4).toNonIndexed().translate(x, y + 0.2, z), col("#c8c8c8"));
};
/** a glass vase with one red rose */
export const rose = (b: Batch, x: number, y: number, z: number) => {
  b.add(cyl(0.035, 0.03, 0.14, 10).translate(x, y + 0.07, z), unlit("#cfe4ea", 1.0));
  b.add(strut(V(x, y + 0.1, z), V(x + 0.02, y + 0.32, z), 0.004, 4), col("#3a7a3a"));
  b.add(new THREE.IcosahedronGeometry(0.035, 0).toNonIndexed().translate(x + 0.02, y + 0.34, z), col("#c8243a"));
  b.add(new THREE.SphereGeometry(0.02, 5, 3).toNonIndexed().scale(1.6, 0.5, 1).translate(x + 0.04, y + 0.22, z), col("#3a7a3a"));
};
/** a steel fermentation tank: a cylinder on legs with a domed top, bands, a ladder, a pipe off the top */
export const tank = (b: Batch, x: number, z: number, r: number, h: number, seed = 0) => {
  const st = col("#b8bec4"), dk = col("#7a8088");
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.6; b.add(box(x + Math.cos(a) * r * 0.8, 0.4, z + Math.sin(a) * r * 0.8, 0.12, 0.8, 0.12), dk); }
  b.add(cyl(r, r, h, 24).translate(x, 0.8 + h / 2, z), st);
  b.add(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.35, 1).translate(x, 0.8 + h, z), st);
  b.add(new THREE.SphereGeometry(r, 24, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2).toNonIndexed().scale(1, 0.3, 1).translate(x, 0.8, z), st);
  for (const f of [0.25, 0.75]) b.add(cyl(r + 0.03, r + 0.03, 0.08, 24).translate(x, 0.8 + h * f, z), dk);
  for (const s of [-0.2, 0.2]) b.add(box(x + s, 0.8 + h / 2, z - r - 0.08, 0.04, h, 0.04), dk);
  for (let k = 0; k < Math.floor(h / 0.35); k++) b.add(box(x, 0.95 + k * 0.35, z - r - 0.08, 0.4, 0.03, 0.03), dk);
  b.add(strut(V(x, 0.8 + h + r * 0.3, z), V(x + 0.6 + 0.4 * Math.sin(seed), 0.8 + h + r * 0.3 + 1.2, z + 0.4), 0.08, 8), dk);
  b.add(cyl(0.12, 0.12, 0.2, 10).rotateZ(Math.PI / 2).translate(x + r + 0.08, 1.6, z), dk);
};
/** a cantaloupe: a slightly flattened netted orange-tan ball; mouldy = blue-green fuzz patches */
export const melon = (b: Batch, x: number, y: number, z: number, s = 0.1, mouldy = false) => {
  b.add(new THREE.IcosahedronGeometry(s, 2).toNonIndexed().scale(1, 0.92, 1).translate(x, y + s * 0.92, z), col("#d8a860"));
  for (let k = 0; k < 6; k++) { const a = k * 1.05; b.add(new THREE.TorusGeometry(s * 1.0, s * 0.03, 3, 18, Math.PI).toNonIndexed().rotateY(a).scale(1, 0.92, 1).translate(x, y + s * 0.92, z), col("#c8a878")); }
  if (mouldy) for (let k = 0; k < 7; k++) { const a = k * 2.4, e = 0.3 + 0.6 * ((k * 0.37) % 1);
    b.add(new THREE.IcosahedronGeometry(s * (0.22 + 0.12 * (k % 3)), 1).toNonIndexed().scale(1, 0.5, 1).translate(x + Math.cos(a) * s * 0.85 * Math.cos(e), y + s * 0.92 + s * 0.85 * Math.sin(e), z + Math.sin(a) * s * 0.85 * Math.cos(e)), col(k % 2 ? "#5a9a8a" : "#7ab0a0")); }
};
/** a glass display case on a pedestal: the edges as thin bars (no glass panes to flicker) */
export const glassCase = (b: Batch, x: number, z: number, w = 0.6, h = 0.6, ph = 1.0) => {
  b.add(box(x, ph / 2, z, w + 0.1, ph, w + 0.1), col("#2a2a30")); b.add(box(x, ph + 0.01, z, w + 0.14, 0.02, w + 0.14), col("#c8a24a"));
  const e = col("#e8f0f4");
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.add(box(x + sx * w / 2, ph + h / 2, z + sz * w / 2, 0.02, h, 0.02), e);
  for (const sy of [0, 1]) { b.add(box(x, ph + sy * h, z - w / 2, w, 0.02, 0.02), e); b.add(box(x, ph + sy * h, z + w / 2, w, 0.02, 0.02), e); b.add(box(x - w / 2, ph + sy * h, z, 0.02, 0.02, w), e); b.add(box(x + w / 2, ph + sy * h, z, 0.02, 0.02, w), e); }
};
/** a wooden crate (plank bands, no stencils) */
export const crate = (b: Batch, x: number, y: number, z: number, s = 0.8, yaw = 0) => {
  const M = new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y, z), w = col("#a8844e"), d = col("#7a5a32");
  b.add(box(0, s / 2, 0, s, s, s), w, M);
  for (const f of [-1, 1]) { b.add(box(0, s / 2, f * (s / 2 + 0.005), s + 0.02, 0.08, 0.02), d, M); b.add(box(f * (s / 2 + 0.005), s / 2, 0, 0.02, 0.08, s + 0.02), d, M); }
};
/** a grey cargo ship alongside, bow toward +x: hull, a white bridge block, a funnel, two masts and derricks */
export const ship = (b: Batch, M: THREE.Matrix4) => {
  const hull = col("#5a6268"), wh = col("#e8e6e0"), red = col("#8a3a2e");
  b.add(box(0, 2.2, 0, 60, 4.4, 10), hull, M); b.add(box(0, 0.3, 0, 60.2, 0.6, 10.2), red, M);
  const bow = new THREE.CylinderGeometry(5, 5, 4.4, 3, 1, false, -Math.PI / 6, Math.PI).toNonIndexed().scale(1.6, 1, 1).translate(30, 2.2, 0); b.add(bow, hull, M);
  b.add(box(-10, 6.2, 0, 10, 3.6, 8), wh, M); b.add(box(-10, 8.6, 0, 7, 1.4, 6), wh, M);
  for (let k = 0; k < 6; k++) b.add(box(-14.8 + k * 1.7, 6.8, -4.02, 0.9, 0.7, 0.02), col("#3a4a5a"), M);
  b.add(cyl(1.1, 1.2, 4, 14).translate(-16, 9.4, 0), col("#2a2a2e"), M);
  for (const mx of [8, 20]) { b.add(cyl(0.2, 0.25, 12, 8).translate(mx, 10, 0), col("#c8c4b8"), M); b.add(strut(V(mx, 5, 0), V(mx - 5, 9.5, -1.5), 0.12, 6), col("#c8c4b8"), M); }
  for (let k = 0; k < 3; k++) b.add(box(4 + k * 8, 4.6, 0, 5, 0.3, 6), col("#4a5258"), M);
};
/** a stone portico: steps, four columns, a pediment (the hospital's front) */
export const portico = (b: Batch, M: THREE.Matrix4, w = 9) => {
  const st = col("#e4ded0"), sh = col("#cfc8b8");
  for (let k = 0; k < 3; k++) b.add(box(0, 0.08 + k * 0.16, -1.6 + k * 0.35, w + 1 - k * 0.4, 0.16, 1.2), sh, M);
  for (let k = 0; k < 4; k++) b.add(cyl(0.32, 0.36, 5.2, 14).translate(-w / 2 + 0.8 + k * ((w - 1.6) / 3), 3.08, -0.6), st, M);
  b.add(box(0, 5.9, -0.6, w + 0.4, 0.5, 1.4), st, M);
  const tri = new THREE.CylinderGeometry(1, 1, 1.2, 3, 1).toNonIndexed().rotateX(Math.PI / 2).rotateZ(Math.PI / 2).scale(w / 2 + 0.2, 1.3, 1).translate(0, 6.5, -0.6); b.add(tri, st, M);
};
/** a stage with a lectern and banks of flowers (the prize hall) */
export const stage = (b: Batch, x: number, z: number, w = 8, d = 3) => {
  b.add(box(x, 0.35, z, w, 0.7, d), col("#5a3a2a")); b.add(box(x, 0.71, z, w + 0.05, 0.02, d + 0.05), col("#9a2a2e"));
  for (let k = 0; k < 3; k++) b.add(box(x, 0.12 + k * 0.23, z - d / 2 - 0.25 - k * 0.0, 2.0, 0.23, 0.5 - 0.0), col("#9a2a2e"));
  b.add(box(x + 2.2, 1.25, z - 0.4, 0.6, 1.1, 0.4), col("#6a4a32"));
  for (let k = 0; k < 10; k++) b.add(new THREE.IcosahedronGeometry(0.28, 1).toNonIndexed().translate(x - w / 2 + 0.4 + k * ((w - 0.8) / 9), 0.95, z + d / 2 - 0.2), col(["#e8e2d4", "#e8b8c8", "#f2d080", "#4e8a3a"][k % 4]));
};
export { box, cyl, col, unlit };
