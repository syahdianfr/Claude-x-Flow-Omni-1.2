// Props for "What If Britain Had Won?", each modelled from period references (not from any film): Georgian brick
// row houses with slate roofs and white sash windows; a State House with a brick tower and a white wooden steeple
// (Philadelphia style); a split-rail fence; Shawnee bark houses (wegiwa) and corn; live oaks; a plantation house with
// a portico, its fence and gate; a red barn; a columned London bank; a modern clapboard house with a porch; a Gothic
// parliament with copper roofs (Ottawa, 1867); main-street shopfronts; a red pillar box and a red telephone box.
// Front of every building = local +z. Poly Haven CC0 textures through phMat (UVs in metres / tile).
import * as THREE from "three";
import { Batch, V, box, cyl, col, lam, unlit, quad } from "./geo";
import { m4, gable, gableEnd, rod } from "./props";
import { phMat } from "./assets";

const GLASS = () => unlit("#33465c", 0.95);
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** a white-framed sash window (Georgian: 6-over-6 muntins) on the plane z = zf of matrix M */
export const sash = (b: Batch, M: THREE.Matrix4, x: number, y: number, zf: number, w = 1.0, h = 1.6, frame = "#f4f1e8", shutter?: string) => {
  const W = col(frame);
  b.add(box(x, y, zf + 0.04, w + 0.18, h + 0.18, 0.08), W, M);
  b.add(box(x, y, zf + 0.085, w, h, 0.02), GLASS(), M);
  b.add(box(x, y, zf + 0.1, 0.05, h, 0.03), W, M);
  for (const k of [-1 / 6, 1 / 6, 1 / 2 - 0.5]) b.add(box(x, y + h * k * 1.0, zf + 0.1, w, 0.05, 0.03), W, M);
  b.add(box(x, y - h / 2 - 0.12, zf + 0.1, w + 0.32, 0.08, 0.18), W, M); // sill
  if (shutter) for (const s of [-1, 1]) b.add(box(x + s * (w / 2 + 0.33), y, zf + 0.06, 0.42, h + 0.1, 0.06), col(shutter), M);
};
/** panelled door with a fanlight */
export const door = (b: Batch, M: THREE.Matrix4, x: number, y0: number, zf: number, c = "#2f4a3a", w = 1.1, h = 2.2, step = true, leaf = true) => {
  b.add(box(x, y0 + h / 2 + 0.2, zf + 0.04, w + 0.4, h + 0.5, 0.08), col("#f4f1e8"), M);
  if (!leaf) b.add(box(x, y0 + h / 2, zf + 0.085, w, h, 0.02), unlit("#2a2228", 0.95), M); // open doorway (the leaf is an fx)
  else { b.add(box(x, y0 + h / 2, zf + 0.09, w, h, 0.04), col(c), M);
  for (const s of [-1, 1]) for (const k of [0.3, 0.72]) b.add(box(x + s * w * 0.22, y0 + h * k, zf + 0.115, w * 0.32, h * 0.3, 0.02), col(c, 0.9), M); }
  b.add(box(x, y0 + h + 0.18, zf + 0.09, w, 0.28, 0.03), GLASS(), M);
  if (step) b.add(box(x, y0 + 0.08, zf + 0.35, w + 0.8, 0.16, 0.7), phMat("stucco", 1, 1, "#d8d0c4"), M); // stone step
};

/** Georgian brick row house: brick walls, white cornice + sash windows, slate gable roof, end chimneys */
export const georgian = (b: Batch, x: number, y: number, z: number, yaw: number, w: number, floors = 3, o: { brick?: string; doorC?: string; shutter?: string; clap?: boolean } = {}) => {
  const M = m4(x, y, z, yaw), d = 9, fh = 3.1, H = floors * fh + 0.6;
  const wall = o.clap ? phMat("clap", 1, 1, o.brick ?? "#f2efe6") : phMat("brick", 1, 1, o.brick ?? "#e8c0a8");
  b.add(box(0, H / 2, 0, w, H, d, 1.6), wall, M);
  b.add(box(0, 0.3, d / 2 + 0.02, w + 0.04, 0.6, 0.06, 1), phMat("stucco", 1, 1, "#c9c0b4"), M); // plinth
  b.add(box(0, H + 0.12, d / 2 + 0.12, w + 0.3, 0.3, 0.3), col("#f4f1e8"), M); // cornice
  const n = Math.max(2, Math.round(w / 2.3));
  for (let f = 0; f < floors; f++) for (let i = 0; i < n; i++) {
    const wx = -w / 2 + (i + 0.5) * (w / n);
    if (f === 0 && i === Math.floor(n / 2)) { door(b, M, wx, 0.6, d / 2, o.doorC ?? "#2f4a3a"); continue; }
    sash(b, M, wx, 0.6 + f * fh + 1.55, d / 2, 0.95, f === floors - 1 ? 1.25 : 1.6, "#f4f1e8", o.shutter);
  }
  b.add(gable(w, d / 2, H, H + 3.2, 0.35), phMat("slate", 1, 1, "#9aa0ae"), M);
  b.add(gableEnd(-w / 2, d / 2, H, H + 3.2, true), wall, M); b.add(gableEnd(w / 2, d / 2, H, H + 3.2), wall, M);
  for (const s of [-1, 1]) { b.add(box(s * (w / 2 - 0.6), H + 3.4, 0, 0.9, 2.4, 1.6, 1), wall, M); b.add(box(s * (w / 2 - 0.6), H + 4.65, 0, 1.05, 0.15, 1.75), col("#f4f1e8"), M); }
  // dormers on tall houses
  if (floors >= 3) for (let i = 0; i < Math.min(3, n - 1); i++) { const dx = -w / 2 + (i + 1) * (w / Math.min(4, n)); b.add(box(dx, H + 1.0, d / 2 - 0.9, 1.3, 1.4, 1.4), col("#f4f1e8"), M); b.add(box(dx, H + 1.0, d / 2 - 0.17, 0.75, 0.9, 0.04), GLASS(), M); }
};

/** State House: wide two-storey brick hall, white trim, central brick tower with a white wooden steeple and a clock */
export const stateHouse = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), W = 30, D = 14, H = 9.6, wall = phMat("brick", 1, 1, "#ecc4ac"), white = col("#f4f1e8");
  b.add(box(0, H / 2, 0, W, H, D, 1.6), wall, M);
  b.add(box(0, H + 0.15, D / 2 + 0.15, W + 0.4, 0.35, 0.35), white, M);
  b.add(box(0, 4.9, D / 2 + 0.04, W + 0.02, 0.22, 0.1), white, M); // belt course
  for (let i = 0; i < 9; i++) {
    const wx = -W / 2 + (i + 0.5) * (W / 9);
    if (i === 4) door(b, M, wx, 0, D / 2, "#3a2a22", 1.5, 2.8); else sash(b, M, wx, 2.3, D / 2, 1.1, 2.0);
    sash(b, M, wx, 7.2, D / 2, 1.1, 1.9);
  }
  b.add(box(0, H + 1.6, 0, W * 0.92, 3.2, D * 0.5, 1), phMat("slate", 1, 1, "#9aa0ae"), M); // hipped roof mass
  b.add(gable(W * 0.92, D / 2, H, H + 3.4, 0.3), phMat("slate", 1, 1, "#9aa0ae"), M);
  for (const s of [-1, 1]) b.add(box(s * (W / 2 - 0.8), H + 3.0, 0, 1.0, 2.6, 4.6, 1), wall, M);
  // tower (behind the centre, as on the south side), brick then white wooden stages
  const tz = -D / 2 - 2.8;
  b.add(box(0, 9.5, tz, 6.4, 19, 6.4, 1.6), wall, M);
  b.add(box(0, 19.2, tz, 6.8, 0.4, 6.8), white, M);
  sash(b, M, 0, 14, tz + 3.2, 1.4, 2.6);
  b.add(box(0, 21.4, tz, 5.2, 4.0, 5.2), white, M);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(box(s * 2.2, 21.4, tz + e * 2.62, 0.3, 3.6, 0.06), col("#e3dfd2"), M);
  b.add(cyl(1.0, 1.0, 0.1, 24).rotateX(Math.PI / 2).translate(0, 21.6, tz + 2.66), unlit("#f7f4ea"), M); // clock face
  b.add(box(0, 21.6, tz + 2.72, 0.06, 0.8, 0.03), col("#2a2420"), M); b.add(box(0.25, 21.75, tz + 2.72, 0.5, 0.06, 0.03), col("#2a2420"), M);
  b.add(cyl(2.3, 2.3, 3.6, 8).translate(0, 25.2, tz), white, M);
  b.add(cyl(2.6, 2.6, 0.3, 8).translate(0, 27.1, tz), white, M);
  b.add(cyl(1.5, 1.5, 2.6, 8).translate(0, 28.5, tz), white, M);
  b.add(new THREE.ConeGeometry(1.7, 6.0, 8).toNonIndexed().translate(0, 32.8, tz), col("#e9e5da"), M);
  b.add(cyl(0.06, 0.06, 2.2, 6).translate(0, 36.8, tz), col("#c9a24a"), M);
  // front steps
  for (let k = 0; k < 3; k++) b.add(box(-W / 2 + 4.5 * (W / 9), 0.12 + k * 0.24, D / 2 + 1.5 - k * 0.4, 4.2, 0.24, 1.2), phMat("stucco", 1, 1, "#d8d0c4"), M);
};

/** split-rail (snake) fence from a to b at height y: zig-zag rails on crossed stakes */
export const railFence = (b: Batch, x0: number, z0: number, x1: number, z1: number, y: number, c = "#8a6a4a") => {
  const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 3)), dx = (x1 - x0) / n, dz = (z1 - z0) / n;
  const nx = -dz / (L / n), nz = dx / (L / n), m = col(c), m2 = col("#6e5238");
  for (let i = 0; i < n; i++) {
    const s = i % 2 ? 0.35 : -0.35, a = V(x0 + dx * i + nx * s, 0, z0 + dz * i + nz * s), e = V(x0 + dx * (i + 1) - nx * s, 0, z0 + dz * (i + 1) - nz * s);
    for (let k = 0; k < 4; k++) b.add(rod(V(a.x, y + 0.2 + k * 0.28, a.z), V(e.x, y + 0.24 + k * 0.28, e.z), 0.07, 5), k % 2 ? m : m2);
    b.add(rod(V(a.x - 0.2, y, a.z), V(a.x + 0.2, y + 1.5, a.z), 0.05, 4), m2); b.add(rod(V(a.x + 0.2, y, a.z), V(a.x - 0.2, y + 1.5, a.z), 0.05, 4), m2);
  }
};

/** Shawnee bark house (wegiwa): an oval dome of bark slabs on a bent-sapling frame, door flap, smoke hole */
export const wegiwa = (b: Batch, x: number, y: number, z: number, yaw: number, s = 1) => {
  const M = m4(x, y, z, yaw);
  const dome = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed();
  dome.scale(3.4 * s, 2.6 * s, 2.4 * s);
  b.add(dome, phMat("planks", 0.5, 0.5, "#b08a66"), M);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI; b.add(rod(V(Math.cos(a) * 3.45 * s, 0.1, Math.sin(a) * 2.45 * s * 0.3), V(Math.cos(a) * 3.0 * s * 0.4, 2.6 * s, 0), 0.05, 4).applyMatrix4(new THREE.Matrix4().makeRotationY(k * 0.6)), col("#5a4430"), M); }
  b.add(box(0, 0.85 * s, 2.32 * s, 0.95 * s, 1.7 * s, 0.1), unlit("#2a2018"), M); // door opening
  b.add(box(0.55 * s, 0.9 * s, 2.3 * s, 0.55 * s, 1.75 * s, 0.06), col("#8a5a3a"), M); // hide flap pulled aside
};
/** a stylised corn plant (two crossed painted cards) */
const cornTex = (() => { let t: THREE.Texture | null = null; return () => {
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = 128; cv.height = 256; const g = cv.getContext("2d")!;
  g.lineCap = "round";
  g.strokeStyle = "#5d8a34"; g.lineWidth = 9; g.beginPath(); g.moveTo(64, 256); g.lineTo(64, 30); g.stroke();
  for (let k = 0; k < 7; k++) { const y = 230 - k * 28, s = k % 2 ? 1 : -1; g.strokeStyle = k % 2 ? "#6f9e3c" : "#5d8a34"; g.lineWidth = 10; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * 40, y - 30, 64 + s * 58, y + 6); g.stroke(); }
  g.fillStyle = "#e3c25a"; g.beginPath(); g.ellipse(76, 120, 9, 22, 0.3, 0, Math.PI * 2); g.fill(); g.fillStyle = "#c9a24a"; g.fillRect(58, 14, 12, 22);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
export const corn = (b: Batch, x: number, y: number, z: number, h = 2.1) => {
  const m = lam("cornM", () => ({ map: cornTex(), alphaTest: 0.5, side: THREE.DoubleSide }));
  for (const a of [0, Math.PI / 2]) b.add(quad(V(-0.45, 0, 0), V(0.45, 0, 0), V(0.45, h, 0), V(-0.45, h, 0)).applyMatrix4(new THREE.Matrix4().makeRotationY(a)), m, m4(x, y, z, hash(x, z) * 3));
};

/** wide-spreading live oak: short thick trunk, low limbs, a broad flat lumpy crown */
export const liveOak = (b: Batch, x: number, y: number, z: number, h: number, seed = 1) => {
  const bark = col("#5e4a3a");
  b.add(cyl(0.7, 0.5, h * 0.4, 8), bark, m4(x, y + h * 0.2, z));
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + seed; b.add(rod(V(x, y + h * 0.35, z), V(x + Math.cos(a) * h * 0.45, y + h * 0.55, z + Math.sin(a) * h * 0.4), 0.28, 6), bark); }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4 + seed, r = h * (0.25 + 0.4 * hash(i, seed));
    b.add(new THREE.IcosahedronGeometry(h * (0.2 + 0.07 * hash(i, seed + 3)), 1).toNonIndexed().scale(1.25, 0.7, 1.25), col(["#4a7a3a", "#3f6e34", "#56873f"][i % 3]),
      m4(x + Math.cos(a) * r, y + h * (0.62 + 0.12 * hash(i, seed + 5)), z + Math.sin(a) * r * 0.9));
  }
};

/** plantation house: white two storeys, six-column portico with a pediment, dark green shutters, slate hip roof */
export const plantationHouse = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), W = 22, D = 13, H = 8.4, white = phMat("clap", 1, 1, "#f6f3ea"), trim = col("#fbf9f2");
  b.add(box(0, H / 2 + 0.6, 0, W, H, D, 1.4), white, M);
  b.add(box(0, 0.3, 0, W + 0.4, 0.6, D + 0.4, 1), phMat("brick", 1, 1, "#d9b09a"), M);
  for (let i = 0; i < 6; i++) for (const f of [0, 1]) { const wx = -W / 2 + (i + 0.5) * (W / 6); if (f === 0 && (i === 2 || i === 3)) continue; sash(b, M, wx, 2.6 + f * 4.0, D / 2, 1.1, 2.0, "#fbf9f2", "#2f4a3a"); }
  door(b, M, 0, 0.6, D / 2, "#2f4a3a", 1.5, 2.6);
  b.add(box(0, 0.65, D / 2 + 2.4, 13, 0.15, 4.8, 1), phMat("wood", 1, 1, "#d8cfc2"), M); // porch floor
  for (let i = 0; i < 6; i++) b.add(cyl(0.32, 0.36, H, 12).translate(-6 + i * 2.4, 0.7 + H / 2, D / 2 + 4.4), trim, M);
  b.add(box(0, H + 1.0, D / 2 + 2.3, 13.6, 0.7, 4.8), trim, M);
  { const ped = new THREE.BufferGeometry(); ped.setAttribute("position", new THREE.Float32BufferAttribute([-6.8, 0, 0, 6.8, 0, 0, 0, 2.4, 0], 3)); ped.computeVertexNormals(); b.add(ped.translate(0, H + 1.35, D / 2 + 4.7), trim, M); }
  b.add(gable(W, D / 2, H + 0.6, H + 4.4, 0.4), phMat("slate", 1, 1, "#8f96a4"), M);
  for (const s of [-1, 1]) { b.add(gableEnd(s * W / 2, D / 2, H + 0.6, H + 4.4, s < 0), white, M); b.add(box(s * (W / 2 - 1.5), H + 4.2, 0, 1.0, 3.2, 1.2, 1), phMat("brick", 1, 1, "#d9b09a"), M); }
};
/** white board fence with brick gate pillars and a gate swung open (gap at x = 0) */
export const gateFence = (b: Batch, x: number, y: number, z: number, half: number) => {
  const brickM = phMat("brick", 1, 1, "#e0b49c"), white = col("#f6f3ea");
  for (const s of [-1, 1]) {
    b.add(box(x + s * 2.3, y + 1.3, z, 0.9, 2.6, 0.9, 1), brickM); b.add(box(x + s * 2.3, y + 2.68, z, 1.1, 0.16, 1.1), white);
    b.add(new THREE.SphereGeometry(0.3, 10, 8).toNonIndexed().translate(x + s * 2.3, y + 3.0, z), white);
    for (let k = 0; k < 3; k++) b.add(box(x + s * (2.75 + (half - 2.75) / 2), y + 0.45 + k * 0.42, z, half - 2.75, 0.16, 0.06), white);
    for (let p = 3; p < half; p += 2.4) b.add(box(x + s * p, y + 0.7, z, 0.14, 1.4, 0.14), white);
    // the gate leaf, swung open toward the road
    const G = m4(x + s * 1.85, y, z, s * 1.35);
    for (let k = 0; k < 4; k++) b.add(box(-s * 0.85, 0.35 + k * 0.34, 0, 1.7, 0.12, 0.05), white, G);
    b.add(box(0, 0, 0, 1.9, 0.1, 0.05).rotateZ(s * 0.62).translate(-s * 0.85, 0.85, 0), white, G);
  }
};
/** red barn with white trim and a gable roof */
export const barn = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), red = phMat("clap", 1, 1, "#c4473a"), white = col("#f4f1e8");
  b.add(box(0, 2.8, 0, 14, 5.6, 10, 1.2), red, M);
  b.add(gable(14, 5, 5.6, 9.4, 0.5), phMat("slate", 1, 1, "#7a6a64"), M);
  b.add(gableEnd(-7, 5, 5.6, 9.4, true), red, M); b.add(gableEnd(7, 5, 5.6, 9.4), red, M);
  b.add(box(0, 1.9, 5.04, 4.2, 3.8, 0.06), col("#a8372e"), M);
  for (const d2 of [1, -1]) b.add(box(0, 0, 0, 5.4, 0.2, 0.05).rotateZ(d2 * 0.72).translate(0, 1.9, 5.1), white, M);
  b.add(box(0, 1.9, 5.1, 4.4, 0.2, 0.05), white, M); b.add(box(0, 3.85, 5.1, 4.6, 0.2, 0.06), white, M);
};
/** London bank: Portland-stone front, six Corinthian-ish columns, a pediment, wide steps, rusticated base */
export const bank = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  // depth (local z, front +z): facade z 2, landing 2..5 at y 3.2, portico columns z 4.2, steps z 5 (top) .. 7.9 (bottom)
  const M = m4(x, y, z, yaw), stone = phMat("stucco", 1, 1, "#e9e2d4"), W = 24, D = 16, H = 13, pale = col("#f1ece2");
  b.add(box(0, H / 2 + 1.6, -6, W, H + 3.2, D, 1.6), stone, M);
  b.add(box(0, 1.6, 3.5, 18, 3.2, 3.0, 1), phMat("stucco", 1, 1, "#d6d0c6"), M); // landing (top y 3.2)
  for (let k = 0; k < 7; k++) b.add(box(0, (k + 1) * 0.457 / 2, 7.9 - k * 0.48, 16, (k + 1) * 0.457, 0.5, 1), phMat("stucco", 1, 1, "#d6d0c6"), M); // steps up to 3.2
  for (let i = 0; i < 6; i++) { const cx = -6.5 + i * 2.6; b.add(cyl(0.48, 0.55, 9.2, 14).translate(cx, 3.2 + 4.6, 4.2), pale, M); b.add(box(cx, 12.6, 4.2, 1.4, 0.4, 1.4), pale, M); b.add(box(cx, 3.4, 4.2, 1.3, 0.3, 1.3), pale, M); }
  b.add(box(0, 13.3, 3.4, 17.6, 1.0, 3.0), pale, M);
  const ped = new THREE.BufferGeometry(); ped.setAttribute("position", new THREE.Float32BufferAttribute([-8.8, 0, 0, 8.8, 0, 0, 0, 3.2, 0], 3)); ped.computeVertexNormals();
  b.add(ped.translate(0, 13.8, 4.8), pale, M);
  b.add(box(0, 5.8, 2.06, 2.6, 5.0, 0.1), col("#3a3430"), M); // bronze doors behind the columns
  for (const s of [-1, 1]) for (const f of [0, 1]) sash(b, M, s * 5.5, 6.0 + f * 4.4, 2.0, 1.3, 2.4, "#efe9dd");
};
/** grey stone London terrace building (neighbours of the bank) */
export const terrace = (b: Batch, x: number, y: number, z: number, yaw: number, w: number, c = "#cfc8bc") => {
  const M = m4(x, y, z, yaw), stone = phMat("stucco", 1, 1, c), H = 15;
  b.add(box(0, H / 2, 0, w, H, 12, 1.6), stone, M);
  b.add(box(0, H + 0.3, 6.15, w + 0.3, 0.6, 0.4), col("#e9e3d8"), M);
  const n = Math.max(2, Math.round(w / 2.6));
  for (let f = 0; f < 4; f++) for (let i = 0; i < n; i++) sash(b, M, -w / 2 + (i + 0.5) * (w / n), 2.6 + f * 3.4, 6, 1.1, 2.0, "#f4f1e8");
};

/** modern American house: clapboard, front porch with posts and railing, steps, shingle gable, chimney */
export const porchHouse = (b: Batch, x: number, y: number, z: number, yaw: number, c = "#e9eef2", swingDoor = false) => {
  const M = m4(x, y, z, yaw), clap = phMat("clap", 1, 1, c), white = col("#fbfbf8"), W = 11, D = 9, H = 5.6;
  b.add(box(0, 0.45, 0, W + 0.2, 0.9, D + 0.2, 1), phMat("brick", 1, 1, "#c9a898"), M);
  b.add(box(0, 0.9 + H / 2, 0, W, H, D, 1.2), clap, M);
  b.add(gable(W, D / 2, 0.9 + H, 0.9 + H + 3.4, 0.5), phMat("slate", 1, 1, "#5f6670"), M);
  for (const s of [-1, 1]) b.add(gableEnd(s * W / 2, D / 2, 0.9 + H, 0.9 + H + 3.4, s < 0), clap, M);
  door(b, M, -1.6, 0.9, D / 2, "#b8352e", 1.0, 2.15, false, !swingDoor); // no step (it would swallow feet on the porch)
  for (const wx of [1.6, 3.6]) sash(b, M, wx, 2.5, D / 2, 1.1, 1.5, "#fbfbf8");
  for (const wx of [-3, 0.4, 3.2]) sash(b, M, wx, 5.0, D / 2, 1.0, 1.25, "#fbfbf8");
  b.add(box(0, 0.86, D / 2 + 1.5, W, 0.12, 3.0, 1), phMat("wood", 1, 1, "#c8b8a4"), M); // porch deck (top y 0.92)
  b.add(box(0, 3.35, D / 2 + 1.5, W + 0.3, 0.2, 3.2), white, M);
  b.add(box(0, 0, 0, W + 0.4, 0.14, 3.6).rotateX(0.18).translate(0, 3.65, D / 2 + 1.6), phMat("slate", 1, 1, "#5f6670"), M);
  for (const px of [-5.3, -2.6, 2.6, 5.3]) b.add(box(px, 2.1, D / 2 + 2.85, 0.2, 2.4, 0.2), white, M);
  for (const [a, e] of [[-5.3, -2.6], [2.6, 5.3]] as const) { b.add(box((a + e) / 2, 1.85, D / 2 + 2.85, e - a, 0.1, 0.1), white, M); for (let k = a + 0.2; k < e; k += 0.25) b.add(box(k, 1.4, D / 2 + 2.85, 0.05, 0.9, 0.05), white, M); }
  for (let k = 0; k < 3; k++) b.add(box(0, 0.15 + k * 0.28, D / 2 + 3.25 + 0.36 * (2 - k), 2.4, 0.28, 0.38, 1), phMat("wood", 1, 1, "#c8b8a4"), M); // steps
  b.add(box(3.6, 0.9 + H + 2.4, -1.4, 0.9, 3.2, 0.9, 1), phMat("brick", 1, 1, "#c9a898"), M);
};
/** a US mailbox on a post */
export const mailbox = (b: Batch, x: number, y: number, z: number) => {
  b.add(box(x, y + 0.55, z, 0.1, 1.1, 0.1), col("#f4f1e8"));
  b.add(box(x, y + 1.2, z, 0.3, 0.3, 0.55), col("#2f3a4a")); b.add(cyl(0.15, 0.15, 0.55, 10).rotateX(Math.PI / 2).translate(x, y + 1.35, z), col("#2f3a4a"));
  b.add(box(x + 0.17, y + 1.38, z - 0.1, 0.03, 0.3, 0.06), col("#c8352c"));
};
/** white picket fence along x from x0 to x1 */
export const picket = (b: Batch, x0: number, x1: number, y: number, z: number) => {
  const w = col("#fbfbf8");
  b.add(box((x0 + x1) / 2, y + 0.55, z, x1 - x0, 0.08, 0.05), w); b.add(box((x0 + x1) / 2, y + 0.25, z, x1 - x0, 0.08, 0.05), w);
  for (let x = x0; x <= x1; x += 0.16) { b.add(box(x, y + 0.45, z + 0.03, 0.08, 0.9, 0.03), w); }
};

/** Gothic parliament (Ottawa, 1867): cream sandstone, pointed windows, green copper roofs, a tall central tower */
export const parliament = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), stone = phMat("stucco", 1, 1, "#e8dcc0"), copper = col("#6fa894"), W = 46, D = 16, H = 13;
  b.add(box(0, H / 2, 0, W, H, D, 1.6), stone, M);
  b.add(gable(W, D / 2, H, H + 6, 0.3), copper, M);
  for (const s of [-1, 1]) b.add(gableEnd(s * W / 2, D / 2, H, H + 6, s < 0), stone, M);
  const arch = (cx: number, cy: number, w: number, h: number, zf: number) => {
    b.add(box(cx, cy, zf + 0.06, w, h, 0.06), GLASS(), M);
    const tri = new THREE.BufferGeometry(); tri.setAttribute("position", new THREE.Float32BufferAttribute([cx - w / 2, cy + h / 2, zf + 0.07, cx + w / 2, cy + h / 2, zf + 0.07, cx, cy + h / 2 + w * 0.7, zf + 0.07], 3)); tri.computeVertexNormals();
    b.add(tri, GLASS(), M); b.add(box(cx, cy - h / 2 - 0.1, zf + 0.1, w + 0.3, 0.16, 0.2), col("#f2ead6"), M);
  };
  for (let i = 0; i < 14; i++) { const cx = -W / 2 + (i + 0.5) * (W / 14); if (Math.abs(cx) < 4) continue; arch(cx, 3.6, 1.2, 2.6, D / 2); arch(cx, 8.8, 1.2, 2.6, D / 2); }
  for (const s of [-1, 1]) for (const px of [W / 2 - 0.6, 9]) { b.add(box(s * px, H / 2 + 1, D / 2 + 0.3, 1.2, H + 2, 1.2), stone, M); b.add(new THREE.ConeGeometry(0.9, 3.2, 4).toNonIndexed().rotateY(Math.PI / 4).translate(s * px, H + 3.6, D / 2 + 0.3), copper, M); }
  // central tower with a steep pyramid roof
  b.add(box(0, 14, D / 2 + 2, 8, 28, 8, 1.6), stone, M);
  arch(0, 3.4, 2.8, 3.6, D / 2 + 6); arch(0, 13, 1.6, 4.2, D / 2 + 6); arch(0, 21, 1.6, 4.2, D / 2 + 6);
  b.add(new THREE.ConeGeometry(6.2, 12, 4).toNonIndexed().rotateY(Math.PI / 4).translate(0, 34, D / 2 + 2), copper, M);
  for (const s of [-1, 1]) for (const e of [-1, 1]) b.add(new THREE.ConeGeometry(0.7, 4.4, 4).toNonIndexed().rotateY(Math.PI / 4).translate(s * 4, 30.2, D / 2 + 2 + e * 4), copper, M);
  b.add(box(0, 28.2, D / 2 + 2, 8.6, 0.5, 8.6), col("#f2ead6"), M);
};

/** main-street shopfront: two storeys, big display window, a striped awning, cornice */
export const shop = (b: Batch, x: number, y: number, z: number, yaw: number, w: number, wallC: string, awning: string, clap = false) => {
  const M = m4(x, y, z, yaw), wall = clap ? phMat("clap", 1, 1, wallC) : phMat("brick", 1, 1, wallC), H = 8;
  b.add(box(0, H / 2, 0, w, H, 10, 1.4), wall, M);
  b.add(box(0, H + 0.35, 5.15, w + 0.2, 0.7, 0.4), col("#f2efe6"), M);
  b.add(box(-w * 0.12, 1.75, 5.04, w * 0.58, 2.3, 0.06), unlit("#7f9bb4", 0.95), M);
  for (const k of [-0.3, 0.05]) b.add(box(-w * 0.12 + k * w * 0.58, 1.9, 5.08, 0.18, 2.0, 0.02).rotateZ(0.5), unlit("#c9dae6", 0.95), M); // reflection streaks
  b.add(box(-w * 0.12, 0.35, 5.06, w * 0.62, 0.7, 0.1), col("#f2efe6"), M);
  b.add(box(w * 0.32, 1.25, 5.05, 1.1, 2.5, 0.08), col("#3a4a5a"), M);
  for (let i = 0; i < 3; i++) sash(b, M, -w / 2 + (i + 0.5) * (w / 3), 5.6, 5, 1.1, 1.7, "#f2efe6");
  const n = 8, aw = lam("awn" + awning, () => ({ color: awning, side: THREE.DoubleSide })), aw2 = lam("awnW", () => ({ color: "#f6f3ea", side: THREE.DoubleSide }));
  for (let k = 0; k < n; k++) b.add(box(0, 0, 0, w / n, 0.06, 1.6).rotateX(0.32).translate(-w / 2 + (k + 0.5) * (w / n), 3.55, 5.75), k % 2 ? aw2 : aw, M);
};
/** Royal Mail pillar box (red cylinder, domed cap, black base) */
export const pillarBox = (b: Batch, x: number, y: number, z: number, yaw = 0) => {
  const M = m4(x, y, z, yaw), red = col("#c8282a");
  b.add(cyl(0.3, 0.3, 1.25, 16).translate(0, 0.72, 0), red, M);
  b.add(new THREE.SphereGeometry(0.33, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 1.33, 0), red, M);
  b.add(cyl(0.34, 0.34, 0.08, 16).translate(0, 1.36, 0), red, M);
  b.add(cyl(0.32, 0.34, 0.12, 16).translate(0, 0.06, 0), col("#1d1a1e"), M);
  b.add(box(0, 1.08, 0.29, 0.34, 0.06, 0.04), col("#1d1a1e"), M);
};
/** red K6 telephone box */
export const phoneBox = (b: Batch, x: number, y: number, z: number, yaw = 0) => {
  const M = m4(x, y, z, yaw), red = col("#c8282a");
  b.add(box(0, 1.25, 0, 0.92, 2.5, 0.92), red, M);
  for (let k = 0; k < 4; k++) { const R = new THREE.Matrix4().makeRotationY((k * Math.PI) / 2);
    for (let r = 0; r < 3; r++) for (let c2 = 0; c2 < 2; c2++) b.add(box(-0.14 + c2 * 0.28, 0.95 + r * 0.42, 0.47, 0.22, 0.34, 0.02).applyMatrix4(R), GLASS(), M);
    b.add(box(0, 2.36, 0.47, 0.6, 0.16, 0.02).applyMatrix4(R), unlit("#f4f1e8", 0.9), M); }
  b.add(cyl(0.62, 0.62, 0.2, 4).rotateY(Math.PI / 4).translate(0, 2.6, 0), red, M);
};
/** flag pole (the flag itself is an animated fx card) */
export const flagPole = (b: Batch, x: number, y: number, z: number, h: number) => {
  b.add(cyl(0.06, 0.08, h, 8).translate(x, y + h / 2, z), col("#e9e5da"));
  b.add(new THREE.SphereGeometry(0.12, 8, 6).toNonIndexed().translate(x, y + h + 0.1, z), col("#c9a24a"));
};

/** a procedural conifer (the Poly Haven pines lose their needles when simplified): trunk + stacked cones, snow caps */
export const pine = (b: Batch, x: number, y: number, z: number, h: number, snow = false, seed = 1) => {
  b.add(cyl(0.22 * h / 10, 0.3 * h / 10, h * 0.3, 7).translate(x, y + h * 0.15, z), col("#5a4232"));
  const g1 = col("#2f5a3e"), g2 = col("#3b6a48"), sn = col("#f4f8ff");
  for (let k = 0; k < 4; k++) {
    const r = h * (0.3 - k * 0.06), hh = h * 0.34, cy = y + h * (0.28 + k * 0.17) + hh / 2;
    b.add(new THREE.ConeGeometry(r, hh, 9).toNonIndexed().rotateY(hash(seed, k) * 3), k % 2 ? g2 : g1, m4(x, cy, z));
    if (snow) b.add(new THREE.ConeGeometry(r * 0.62, hh * 0.42, 9).toNonIndexed(), sn, m4(x, cy + hh * 0.3, z));
  }
};

/** a field gun gone quiet: spoked wheels, a wooden trail carriage (Poly Haven planks), an iron barrel along +x
 *  (muzzle at +x), axle at the origin; scale s */
export const fieldGun = (b: Batch, x: number, y: number, z: number, yaw: number, s = 1) => {
  const M = m4(x, y, z, yaw, 0, 0, s), iron = col("#3c3d44"), wood = phMat("planks", 1, 1, "#9a6a44"), rim = col("#4a3424");
  for (const sz of [-0.62, 0.62]) {
    b.add(cyl(0.62, 0.62, 0.1, 18).rotateX(Math.PI / 2).translate(0, 0.62, sz), rim, M);
    b.add(cyl(0.5, 0.5, 0.12, 18).rotateX(Math.PI / 2).translate(0, 0.62, sz), wood, M);
    for (let k = 0; k < 6; k++) b.add(box(0, 0, 0, 0.07, 0.95, 0.05).rotateZ((k * Math.PI) / 6).translate(0, 0.62, sz + Math.sign(sz) * 0.07), rim, M);
    b.add(cyl(0.1, 0.1, 0.2, 10).rotateX(Math.PI / 2).translate(0, 0.62, sz + Math.sign(sz) * 0.08), iron, M);
  }
  b.add(cyl(0.06, 0.06, 1.3, 8).rotateX(Math.PI / 2).translate(0, 0.62, 0), iron, M); // axle
  for (const sz of [-0.22, 0.22]) b.add(box(0, 0, 0, 2.2, 0.16, 0.12).rotateZ(0.28).translate(-0.95, 0.38, sz), wood, M); // trail cheeks
  b.add(box(-2.0, 0.08, 0, 0.4, 0.16, 0.5), wood, M); // trail end on the ground
  const bar = cyl(0.17, 0.12, 2.1, 14).rotateZ(-Math.PI / 2 + 0.06); // barrel, muzzle toward +x, a little raised
  b.add(bar.translate(0.45, 0.9, 0), iron, M);
  b.add(cyl(0.15, 0.15, 0.1, 14).rotateZ(-Math.PI / 2).translate(1.5, 0.97, 0), iron, M); // muzzle ring
  b.add(new THREE.SphereGeometry(0.19, 12, 8).toNonIndexed().translate(-0.62, 0.86, 0), iron, M); // breech knob
};
