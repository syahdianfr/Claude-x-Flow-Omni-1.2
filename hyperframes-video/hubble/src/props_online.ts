// Props and buildings of "The Decade America Logged On" (our own low-poly models, Poly Haven CC0 textures through
// assets.ts): small-town shopfronts, a payphone and newspaper boxes, kerbside mailboxes, suburban houses with garages,
// a beige family computer with its modem, a kitchen wall phone, a wall case of laser pointers, a columned exchange and
// a big board, billboards with pictures only, brick warehouses and a glass office, a snowy campus hall, bare winter
// trees. Everything is generic: no logos, no lettering. Local frames: front faces -z, origin at the ground.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal, extrude, V } from "./geo";
import { hash } from "./props_ny";
import { phMat, litMat, TexName } from "./assets";

const M0 = new THREE.Matrix4();
const T = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1));
const shadeHex = (c: string, k: number) => { const n = parseInt(c.slice(1), 16), ch = (v: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0"); return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`; };

// ---------------- streets ----------------
/** a row of two-storey brick shopfronts along z with their fronts at x = xf, the buildings extending away from the
 *  street (side = +1: toward +x). Display windows (video tapes in one), awnings, cornices; 8-10 m frontages. */
export const shopRow = (b: Batch, xf: number, z0: number, z1: number, side: 1 | -1, seed: number, video?: [number, number]) => {
  const BR = ["#a85a44", "#b8785a", "#8a4a3a", "#c8a07a", "#9a6a52", "#b0b0a4"], AW = ["#2a6a4a", "#a83a32", "#2a4a7a", "#c8902a", "#5a3a5a"];
  let z = z0, k = 0;
  while (z < z1) {
    const w = 8 + 2 * hash(k, seed), i = k + seed * 31, br = BR[i % 6], h = 7.2 + 1.6 * hash(i, 2), xc = xf + side * 9, zc = z + w / 2;
    b.add(box(xc, h / 2, zc, 18, h, w - 0.1, 8), phMat("brickwin" as TexName, 1, 1, br));
    b.add(box(xf + side * 0.3, h + 0.35, zc, 0.6, 0.7, w), col(shadeHex(br, 0.7)));                  // cornice (flush: no sky slit under an overhang)
    b.add(box(xf - side * 0.04, 3.55, zc - 0.5, 0.12, 0.42, w - 2.2), col(shadeHex(AW[(i + 2) % 5], 0.85)));    // painted fascia (no lettering)
    const isVideo = video && zc > video[0] && zc < video[1];
    b.add(box(xf - side * 0.02, 1.75, zc - 0.9, 0.06, 2.3, w - 3.4), isVideo ? litMat("shop" as TexName, 0.95) : litMat(("store" + (i % 3)) as TexName, 0.8)); // display window: a lit interior
    b.add(box(xf - side * 0.03, 1.75, zc - 0.9, 0.1, 2.5, 0.12).translate(0, 0, -(w - 3.4) / 2), col("#e8e2d2"));
    b.add(box(xf - side * 0.03, 1.75, zc - 0.9, 0.1, 2.5, 0.12).translate(0, 0, (w - 3.4) / 2), col("#e8e2d2"));
    b.add(box(xf - side * 0.02, 1.15, zc + w / 2 - 1.1, 0.06, 2.3, 1.1), col("#4a3a2e"));             // door
    b.add(box(xf - side * 0.02, 0.3, zc - 0.9, 0.08, 0.6, w - 3.4), col(shadeHex(br, 0.8)));          // stall riser
    if (hash(i, 4) > 0.3) { // a sloping canvas awning
      const g = box(0, 0, 0, 1.6, 0.08, w - 2.6, 0, true); g.rotateZ(side * 0.32); g.translate(xf - side * 0.75, 3.05, zc - 0.5); b.add(g, col(AW[i % 5]));
      b.add(box(xf - side * 1.5, 2.72, zc - 0.5, 0.04, 0.3, w - 2.6), col(AW[i % 5]));
    }
    z += w; k++;
  }
};
/** a payphone on a post: a steel box with a hood, the handset on its hook (front -z) */
export const payphone = (b: Batch, M: THREE.Matrix4, handset = true) => {
  const st = metal("#9aa0a8", "#cccccc", 40), dk = col("#2a2c30"), blue = col("#2a5aa8");
  b.add(box(0, 0.9, 0.12, 0.1, 1.8, 0.1), st, M);                           // the post
  for (const s of [-1, 1]) b.add(box(s * 0.42, 1.45, -0.05, 0.04, 1.0, 0.5), metal("#b8bec6", "#dddddd", 30), M); // the side wings
  b.add(box(0, 2.08, -0.05, 0.9, 0.36, 0.56), st, M);                       // the hood ...
  b.add(box(0, 2.08, -0.335, 0.86, 0.26, 0.02), unlit("#3a6ad8", 1.05), M);  // ... with its lit blue band (no words)
  b.add(box(0, 1.92, -0.05, 0.84, 0.03, 0.5), blue, M);
  b.add(box(0, 1.42, 0, 0.42, 0.72, 0.24), st, M);                          // the phone
  b.add(box(0, 1.5, -0.125, 0.26, 0.3, 0.02), dk, M);                       // the keypad panel
  for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) b.add(box(-0.07 + c * 0.07, 1.6 - r * 0.065, -0.14, 0.045, 0.04, 0.012), col("#d8dce0"), M);
  b.add(box(0.13, 1.18, -0.13, 0.1, 0.08, 0.04), col("#c8ccd2"), M);       // coin return
  b.add(box(0.13, 1.68, -0.13, 0.08, 0.02, 0.03), dk, M);                   // coin slot
  if (handset) { b.add(box(-0.2, 1.45, -0.15, 0.08, 0.42, 0.08), dk, M); for (let k = 0; k < 6; k++) b.add(box(-0.2, 1.2 - k * 0.04, -0.15, 0.04, 0.025, 0.04), dk, M); }
  else b.add(box(-0.2, 1.45, -0.13, 0.06, 0.3, 0.04), col("#4a4e56"), M);   // the empty cradle
};
/** a newspaper vending box on short legs (front -z) */
export const newsBox = (b: Batch, M: THREE.Matrix4, c: string) => {
  b.add(box(0, 0.75, 0, 0.5, 0.9, 0.42), col(c), M);
  b.add(box(0, 0.86, -0.22, 0.38, 0.4, 0.02), col("#cfd8de"), M);
  b.add(box(0, 0.8, -0.23, 0.3, 0.06, 0.01), col("#9aa4ac"), M);
  for (const s of [-1, 1]) b.add(box(s * 0.18, 0.15, 0, 0.04, 0.3, 0.36), col("#2a2c30"), M);
};
/** a kerbside mailbox on a wooden post, the red flag up (front -z = the street) */
export const mailbox = (b: Batch, M: THREE.Matrix4, c = "#3a3c42", flag = true) => {
  b.add(box(0, 0.55, 0, 0.1, 1.1, 0.1), col("#e8e2d6"), M);
  b.add(box(0, 1.1, 0, 0.26, 0.2, 0.5), col(c), M);
  b.add(cyl(0.13, 0.13, 0.5, 10).rotateX(Math.PI / 2).scale(1, 0.8, 1).translate(0, 1.2, 0), col(c), M);
  if (flag) { b.add(box(0.15, 1.3, 0.1, 0.02, 0.3, 0.04), col("#c8302a"), M); b.add(box(0.15, 1.42, 0.03, 0.02, 0.1, 0.16), col("#c8302a"), M); }
};
/** a 1990s suburban house: two storeys of siding, a pitched roof, white trim, shutters, a porch, a garage at +x.
 *  glass = the window material (switched to a glow at dusk) */
export const house90 = (b: Batch, M: THREE.Matrix4, c: string, seed: number, glass: THREE.Material, garage = true) => {
  const w = 10, d = 8, h = 5.8, rh = 2.8, clap = phMat("clap", 1, 1, c), trim = col("#f6f4ee"), roofC = col(["#4a4a50", "#5a4636", "#3a4250", "#6a5a4a"][seed % 4]);
  const shut = col(["#2a3a4a", "#3a4a2e", "#5a2a2a", "#2e2e34"][(seed + 1) % 4]);
  b.add(box(0, h / 2, 0, w, h, d, 4), clap, M);
  const gable = extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], -0.005, 0.005).rotateY(Math.PI / 2);
  b.add(gable.clone().translate(-w / 2, h, 0), clap, M); b.add(gable.clone().translate(w / 2, h, 0), clap, M);
  for (const s of [-1, 1]) { const g = box(0, 0, 0, w + 0.7, 0.18, Math.hypot(d / 2 + 0.4, rh) + 0.25); g.rotateX(s * Math.atan2(rh, d / 2)); g.translate(0, h + rh / 2, s * (d / 4)); b.add(g, roofC, M); }
  b.add(box(w / 4, h + rh + 0.4, 1.2, 0.8, 1.6, 0.8), phMat("brick", 1, 1, "#9a5a44"), M); // chimney
  for (let k = 0; k < 3; k++) for (const yy of [1.5, 4.3]) {
    const wx = -w / 2 + w * (k + 0.5) / 3;
    if (k === 1 && yy < 3) continue;
    b.add(box(wx, yy, -d / 2 - 0.05, 1.1, 1.4, 0.1), trim, M); b.add(box(wx, yy, -d / 2 - 0.1, 0.86, 1.16, 0.02), glass, M);
    for (const s of [-1, 1]) b.add(box(wx + s * 0.78, yy, -d / 2 - 0.08, 0.36, 1.4, 0.06), shut, M);
  }
  b.add(box(0, 1.1, -d / 2 - 0.05, 1.2, 2.3, 0.1), trim, M); b.add(box(0, 1.05, -d / 2 - 0.1, 0.94, 2.06, 0.02), col(["#7a2a2a", "#2a4a6a", "#3a5a3a", "#f2f0e8"][seed % 4]), M);
  b.add(box(0, 0.12, -d / 2 - 0.9, 3.2, 0.24, 1.6), col("#a8a296"), M);                    // porch slab
  b.add(box(0, 2.75, -d / 2 - 0.9, 3.4, 0.14, 1.8, 0, true), roofC, M);                             // porch roof
  for (const s of [-1, 1]) b.add(box(s * 1.5, 1.4, -d / 2 - 1.6, 0.14, 2.6, 0.14), trim, M);
  if (garage) {
    const gx = w / 2 + 3.2;
    b.add(box(gx, 1.6, 0, 6.4, 3.2, 8, 4), clap, M);
    b.add(box(gx, 3.3, 0, 6.8, 0.2, 8.4), roofC, M);
    b.add(box(gx, 1.15, -4.04, 5, 2.3, 0.06), trim, M);
    for (let r = 0; r < 4; r++) b.add(box(gx, 0.3 + r * 0.56, -4.08, 5, 0.03, 0.02), col("#c8c4bc"), M);
  }
};
/** a one-storey house with an OPEN double garage at local x in [-3.3, 3.3] (opening at z = 0, facing -z), the house at
 *  +x. Inside: shelves of books, stacked cardboard boxes, a desk made of a door on two trestles with a computer. */
export const garageHouse = (b: Batch, M: THREE.Matrix4, o: { wall: string; roof: string; tex?: TexName; books?: boolean; towers?: boolean }) => {
  const W = 6.6, D = 7, H = 3.0, wm = phMat(o.tex ?? "clap", 1, 1, o.wall), rf = col(o.roof), fl = phMat("concrete", 1, 1, "#a8a49c"), inner = col(shadeHex(o.wall, 0.85));
  b.add(box(0, 0.03, D / 2, W, 0.06, D, 3), fl, M);
  for (const s of [-1, 1]) b.add(box(s * (W / 2 + 0.1), H / 2, D / 2, 0.2, H, D, 4), wm, M);
  b.add(box(0, H / 2, D + 0.1, W + 0.4, H, 0.2), inner, M);
  b.add(box(0, H + 0.1, D / 2 - 0.2, W + 0.6, 0.2, D + 0.8, 0, true), col("#d8d2c4"), M); b.add(box(0, H + 0.25, D / 2 - 0.2, W + 0.7, 0.1, D + 0.9), rf, M);
  b.add(box(0, H - 0.25, 0.05, W, 0.5, 0.12), wm, M);                                       // the header over the opening
  b.add(box(0, H - 0.12, 0.6, W - 0.2, 0.06, 1.2, 0, true), col("#e8e4dc"), M);                       // the door rolled up under the ceiling
  // the house beside it
  b.add(box(W / 2 + 6.2, 1.4 + 0.05, D / 2 + 0.5, 12, 2.9, 8, 4), wm, M);
  b.add(box(W / 2 + 6.2, 3.0, D / 2 + 0.5, 12.8, 0.25, 9), rf, M);
  for (const s of [-1, 1]) { const g = box(0, 0, 0, 12.8, 0.18, 5.2); g.rotateX(s * 0.36); g.translate(W / 2 + 6.2, 3.85, D / 2 + 0.5 + s * 2.3); b.add(g, rf, M); }
  for (let k = 0; k < 3; k++) { const wx = W / 2 + 2.2 + k * 3.6; if (k === 1) { b.add(box(wx, 1.1, D / 2 - 3.55, 1.0, 2.1, 0.06), col("#5a3a2a"), M); continue; } b.add(box(wx, 1.6, D / 2 - 3.55, 1.6, 1.1, 0.06), col("#f2f0e8"), M); b.add(box(wx, 1.6, D / 2 - 3.6, 1.4, 0.9, 0.02), col("#2e3a4c"), M); }
  // inside: shelves on the back wall
  const shelf = col("#8a6a48"), BK = ["#a83a32", "#2a4a7a", "#c8902a", "#3a6a4a", "#e8e2d2", "#5a3a5a", "#2a2a30"];
  for (let r = 0; r < 4; r++) {
    b.add(box(0.8, 0.35 + r * 0.6, D - 0.25, 4.6, 0.04, 0.4), shelf, M);
    if (o.books !== false) for (let k = 0; k < 26; k++) { const hb = 0.3 + 0.14 * hash(k, r); b.add(box(-1.35 + k * 0.17, 0.37 + r * 0.6 + hb / 2, D - 0.28, 0.13, hb, 0.26), col(BK[(k * 3 + r) % 7]), M); }
  }
  for (const s of [-1.5, 3.1]) b.add(box(s, 1.2, D - 0.25, 0.06, 2.4, 0.42), shelf, M);
  // cardboard boxes stacked by the left wall
  for (let k = 0; k < 7; k++) { const sx = -2.6 + (k % 2) * 0.62, sy = 0.25 + Math.floor(k / 2) * 0.48, sz = 2.6 + (k % 3) * 0.1; b.add(box(sx, sy, sz, 0.58, 0.46, 0.58), col(k % 3 ? "#c8a070" : "#b8905e"), M); b.add(box(sx, sy + 0.235, sz, 0.6, 0.01, 0.1), col("#d8c8a0"), M); }
  // the door desk on two trestles, a beige computer on it
  b.add(box(1.4, 0.76, 4.6, 2.0, 0.05, 0.85), col("#a8845a"), M);
  for (const s of [-1, 1]) { b.add(box(1.4 + s * 0.8, 0.38, 4.6, 0.08, 0.76, 0.7), col("#6a5034"), M); }
  computer(b, T(1.6, 0.785, 4.75).premultiply(M), col("#2e3a4c"));
  if (o.towers) for (let k = 0; k < 3; k++) b.add(box(-1.0 + k * 0.32, 0.25, 5.6, 0.22, 0.48, 0.46), col("#d8d2c0"), M);
};
/** a beige 1990s desktop computer on a desk top at y = 0 (local): monitor, desktop case, keyboard, mouse, an external
 *  modem with lights (front -z). screen = the screen material */
export const computer = (b: Batch, M: THREE.Matrix4, screen: THREE.Material) => {
  const beige = col("#d8d0bc"), dk = col("#2a2a30");
  b.add(box(0, 0.08, 0.05, 0.48, 0.16, 0.44), beige, M);                       // desktop case
  b.add(box(0.12, 0.1, -0.175, 0.16, 0.025, 0.01), dk, M);                     // floppy slot
  b.add(box(0, 0.39, 0.08, 0.42, 0.38, 0.4), beige, M);                         // monitor
  b.add(box(0, 0.37, 0.32, 0.3, 0.26, 0.2), beige, M);                          // its tube housing
  b.add(box(0, 0.4, -0.125, 0.34, 0.26, 0.012), screen, M);                     // screen
  b.add(box(0, 0.015, -0.34, 0.44, 0.03, 0.16), beige, M);                      // keyboard
  b.add(box(0.33, 0.015, -0.32, 0.06, 0.03, 0.1), beige, M);                    // mouse
  b.add(box(-0.38, 0.03, -0.05, 0.2, 0.05, 0.26), col("#3a3a40"), M);           // the modem
  for (let k = 0; k < 4; k++) b.add(box(-0.44 + k * 0.04, 0.045, -0.185, 0.015, 0.012, 0.01), unlit(k === 1 ? "#ff5040" : "#60ff70", 1.3), M);
};
/** a beige kitchen wall phone with a coiled cord; returns nothing: the handset is built into `hs` so it can hide when
 *  lifted (local front -z, mounted at height y) */
export const wallPhone = (b: Batch, hs: Batch, M: THREE.Matrix4) => {
  b.add(box(0, 0, 0, 0.18, 0.26, 0.07), col("#e2d8c2"), M);
  b.add(box(0, 0.02, -0.04, 0.1, 0.12, 0.01), col("#c8bea8"), M);
  hs.add(box(0.11, 0, -0.03, 0.06, 0.26, 0.07), col("#e2d8c2"), M);
  for (let k = 0; k < 7; k++) hs.add(box(0.11, -0.16 - k * 0.05, -0.05, 0.05, 0.03, 0.03), col("#d2c8b2"), M); // the coiled cord
};

// ---------------- rooms ----------------
/** an interior room x0..x1, z0..z1, height h: floor, ceiling, four walls (thin boxes, so each shows its inner face) */
export const room = (b: Batch, x0: number, x1: number, z0: number, z1: number, h: number, wall: THREE.Material, floor: THREE.Material, ceil = unlit("#d9d0c0", 1)) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0;
  b.add(box(cx, -0.05, cz, w + 0.4, 0.1, d + 0.4, 3), floor);
  b.add(box(cx, h + 0.05, cz, w + 0.4, 0.1, d + 0.4, 0, true), ceil);
  b.add(box(cx, h / 2, z0 - 0.05, w + 0.4, h, 0.1, 2.4), wall); b.add(box(cx, h / 2, z1 + 0.05, w + 0.4, h, 0.1, 2.4), wall);
  b.add(box(x0 - 0.05, h / 2, cz, 0.1, h, d, 2.4), wall); b.add(box(x1 + 0.05, h / 2, cz, 0.1, h, d, 2.4), wall);
  b.add(box(cx, 0.06, z1 - 0.01, w, 0.12, 0.03), col("#f2eee4")); b.add(box(x0 + 0.01, 0.06, cz, 0.03, 0.12, d), col("#f2eee4")); b.add(box(x1 - 0.01, 0.06, cz, 0.03, 0.12, d), col("#f2eee4"));
};
/** a window in a wall facing +z or -x etc: frame + bright sky glass (unlit) + curtains; M places it (front -z) */
export const windowLit = (b: Batch, M: THREE.Matrix4, w = 1.4, h = 1.2, curtain = "#c8a46a") => {
  b.add(box(0, 0, 0, w + 0.16, h + 0.16, 0.06), col("#f2eee4"), M);
  b.add(box(0, 0, -0.03, w, h, 0.02), unlit("#cfe4f6", 1.05), M);
  b.add(box(0, 0, -0.045, 0.05, h, 0.02), col("#f2eee4"), M); b.add(box(0, 0, -0.045, w, 0.05, 0.02), col("#f2eee4"), M);
  for (const s of [-1, 1]) b.add(box(s * (w / 2 + 0.12), -0.1, -0.08, 0.36, h + 0.5, 0.06), col(curtain), M);
};
/** a wall case of small glass-fronted shelves, filled with laser pointers in rows (front -z, width w, height h) */
export const pointerCase = (b: Batch, M: THREE.Matrix4, w: number, h: number, rows = 4) => {
  const wood = col("#6a4a30"), back = col("#c8b48e"), red = col("#c8302a"), steel = col("#9aa0a8"), P = ["#2a2a30", "#1e1e24", "#3a3a42", "#2a2e3a", "#34303a", "#1e1e24"];
  b.add(box(0, h / 2, 0.12, w + 0.12, h + 0.12, 0.06), back, M);
  for (let r = 0; r <= rows; r++) b.add(box(0, (r * h) / rows, 0, w + 0.12, 0.05, 0.3), wood, M);
  for (const s of [-1, 1]) b.add(box((s * (w + 0.12)) / 2, h / 2, 0, 0.06, h + 0.04, 0.3), wood, M);
  for (let k = 1; k < 3; k++) b.add(box(-w / 2 + (k * w) / 3, h / 2, -0.14, 0.04, h, 0.04), wood, M);
  const n = Math.floor(w / 0.42);
  for (let r = 0; r < rows; r++) for (let k = 0; k < n; k++) {
    const x = -w / 2 + 0.26 + k * 0.42, y = (r * h) / rows + 0.1, a = -0.12 + 0.24 * hash(k, r);
    if (r === 2 && k === n - 2) { b.add(box(x, y, 0.085, 0.34, 0.07, 0.01), col("#4a3624"), M); continue; } // the empty slot (a pen-shaped recess in the felt): where the new one goes
    const c = Math.cos(a), sn = Math.sin(a);
    b.add(cyl(0.028, 0.028, 0.3, 8).rotateZ(Math.PI / 2 + a).translate(x, y, -0.02), col(P[(k + r * 2) % 6]), M);      // the pen-shaped body
    b.add(cyl(0.03, 0.03, 0.05, 8).rotateZ(Math.PI / 2 + a).translate(x + 0.15 * c, y + 0.15 * sn, -0.02), steel, M);  // its steel head
    b.add(cyl(0.012, 0.012, 0.012, 6).rotateZ(Math.PI / 2 + a).translate(x + 0.18 * c, y + 0.18 * sn, -0.02), red, M); // the small red lens
  }
};

// ---------------- the city ----------------
/** a neoclassical exchange facade: steps, six columns, an entablature and a pediment, the block behind (front -z) */
export const exchange = (b: Batch, M: THREE.Matrix4, W = 30) => {
  const st = phMat("granite", 1, 1, "#ddd6c8"), lt = col("#e8e2d4");
  b.add(box(0, 14, 9, W + 4, 28, 18, 6), phMat("win", 1, 1, "#d8d0c0"), M);
  for (let k = 0; k < 4; k++) b.add(box(0, 0.15 + k * 0.3, -1.6 + k * 0.35, W + 1 - k * 0.3, 0.3, 3.4 - k * 0.7), st, M);
  const n = 6, sp = (W - 4) / (n - 1);
  for (let k = 0; k < n; k++) {
    const x = -W / 2 + 2 + k * sp;
    b.add(cyl(0.95, 0.85, 15, 16).translate(x, 1.2 + 7.5, -1.2), lt, M);
    b.add(box(x, 1.4, -1.2, 2.2, 0.4, 2.2), st, M); b.add(box(x, 16.4, -1.2, 2.3, 0.6, 2.3), st, M);
  }
  b.add(box(0, 18.0, -1.0, W + 1, 2.6, 3.2), st, M);
  const ped = extrude([[-W / 2 - 0.5, 0], [W / 2 + 0.5, 0], [0, 5]], -2.6, 0.4); ped.translate(0, 19.3, 0); b.add(ped, lt, M);
  b.add(box(0, 9, 0.3, W - 2, 15, 0.2), col("#7a7468"), M); // the recessed wall behind the columns
  for (let k = 0; k < 3; k++) b.add(box(-6 + k * 6, 3.4, 0.15, 2.4, 4.4, 0.1), col("#3a3228"), M);
};
/** a big electronic board on a wall (front -z): a dark frame, the gridded screen (unlit) */
export const bigBoard = (b: Batch, M: THREE.Matrix4, w: number, h: number) => {
  b.add(box(0, 0, 0.2, w + 0.8, h + 0.8, 0.4), col("#1e2024"), M);
  b.add(box(0, 0, -0.02, w, h, 0.02), litMat("board" as TexName, 1.0), M);
};
/** a billboard on two posts (front -z): a picture with no words (unlit, so a side sun can't grey it) */
export const billboard = (b: Batch, M: THREE.Matrix4, tex: TexName, w = 12, h = 6, y = 6) => {
  for (const s of [-1, 1]) b.add(box(s * w * 0.3, y / 2, 0.4, 0.3, y, 0.3), col("#4a4a50"), M);
  b.add(box(0, y + h / 2, 0.15, w + 0.4, h + 0.4, 0.3), col("#e8e8e8"), M);
  b.add(box(0, y + h / 2, -0.02, w, h, 0.02), litMat(tex, 0.96), M);
  b.add(box(0, y - 0.1, -0.5, w, 0.12, 0.9), col("#5a5a60"), M); // the catwalk
};
/** a brick warehouse block (SoMa), front at x = xf facing the street (side: toward +x / -x), along z0..z1 */
export const warehouse = (b: Batch, xf: number, z0: number, z1: number, side: 1 | -1, h: number, tint: string) => {
  b.add(box(xf + side * 10, h / 2, (z0 + z1) / 2, 20, h, z1 - z0 - 0.2, 8), phMat("brickwin" as TexName, 1, 1, tint));
  b.add(box(xf + side * 0.2, h + 0.4, (z0 + z1) / 2, 0.8, 0.8, z1 - z0), col(shadeHex(tint, 0.7)));
  b.add(box(xf - side * 0.02, 1.6, (z0 + z1) / 2, 0.06, 3.0, z1 - z0 - 4), col("#2e3a4c"));
  for (let z = z0 + 4; z < z1 - 3; z += 6) b.add(box(xf - side * 0.04, 1.6, z, 0.1, 3.2, 0.3), col(shadeHex(tint, 0.6)));
};
/** a glass office building front at x = xf along z0..z1 (side as above), lobby windows with blank lease boards */
const PANE = new THREE.MeshBasicMaterial({ color: "#d8e6ee", transparent: true, opacity: 0.16, depthWrite: false });
const unlitPanel = (x: number, y: number, z: number, w: number, d: number) => box(x, y, z, d, 0.04, w);
export const glassOffice = (b: Batch, xf: number, z0: number, z1: number, side: 1 | -1, h: number, leases = true) => {
  const zc = (z0 + z1) / 2, L = z1 - z0;
  b.add(box(xf + side * 12, (h + 4.4) / 2, zc, 24, h - 4.4, L, 12), phMat("glass", 1, 1, "#ffffff"));
  b.add(box(xf + side * 12, h + 0.6, zc, 24.4, 1.2, L + 0.4), col("#8a9098"));
  // the ground floor: an open-plan office behind the glass, 3.4 m deep, its desks all empty
  b.add(box(xf + side * 3.5, 2.2, zc, 0.2, 4.4, L), col("#a8b0b8")); b.add(box(xf + side * 1.7, 0.03, zc, 3.4, 0.06, L), col("#6a7078"));
  b.add(box(xf + side * 1.7, 4.3, zc, 3.4, 0.2, L), unlit("#c8ccd2", 0.95));
  for (const ze of [z0 + 0.1, z1 - 0.1]) b.add(box(xf + side * 1.7, 2.2, ze, 3.4, 4.4, 0.2), col("#a8b0b8"));
  for (let z = z0 + 1.6; z < z1 - 1; z += 2.4) {
    b.add(box(xf + side * 2.2, 0.74, z, 0.8, 0.05, 1.5), col("#d8d4cc"));
    for (const dz of [-0.68, 0.68]) b.add(box(xf + side * 2.2, 0.37, z + dz, 0.7, 0.72, 0.05), col("#8a8e94"));
    b.add(box(xf + side * 1.55, 0.46, z, 0.46, 0.07, 0.46), col("#3a3c44")); b.add(box(xf + side * 1.36, 0.75, z, 0.07, 0.55, 0.44), col("#3a3c44")); // a pushed-back chair
    b.add(cyl(0.025, 0.025, 0.42, 6).translate(xf + side * 1.55, 0.21, z), col("#2a2a30"));
  }
  for (let k = 0; k < 6; k++) b.add(unlitPanel(xf + side * 1.7, 4.18, z0 + 4 + k * (L - 8) / 5, 1.6, 0.6), unlit("#fff6e4", 1.25)); // ceiling lights
  b.add(box(xf - side * 0.03, 2.2, zc, 0.02, 4.4, L), PANE);                                       // the glass (faint, writes no depth)
  b.add(box(xf - side * 0.05, 4.6, zc, 0.6, 0.5, L + 0.2), col("#c8ccd2"));
  for (let z = z0 + 3; z < z1 - 1; z += 3) b.add(box(xf + side * 0.02, 2.2, z, 0.12, 4.4, 0.12), col("#c8ccd2"));
  if (leases) for (let k = 0; k < 4; k++) { const z = z0 + 6 + k * (L - 12) / 3; b.add(box(xf - side * 0.06, 2.2, z, 0.04, 1.1, 1.6), col("#f4f2ec")); b.add(box(xf - side * 0.08, 2.5, z, 0.02, 0.18, 1.3), col("#c8302a")); }
};

// ---------------- the campus in winter ----------------
/** a three-storey brick hall with a white columned portico and steps (front -z), w wide */
export const campusHall = (b: Batch, M: THREE.Matrix4, w = 60) => {
  const br = phMat("brickwin" as TexName, 1, 1, "#a8604a"), lt = col("#f0ece2");
  b.add(box(0, 6.5, 8, w, 13, 16, 8), br, M);
  b.add(box(0, 13.3, 8, w + 0.8, 0.6, 16.8), lt, M);
  for (const s of [-1, 1]) { const g = box(0, 0, 0, w + 1, 0.2, 9); g.rotateX(s * 0.42); g.translate(0, 15.0, 8 + s * 4); b.add(g, col("#eef2f8"), M); } // snow on the roof
  b.add(box(0, 13.65, 8, w + 0.9, 0.12, 16.9), col("#f4f6fa"), M);
  for (let k = 0; k < 3; k++) b.add(box(0, 0.15 + k * 0.3, -3.6 + k * 0.4, 18 - k * 0.4, 0.3, 3 - k * 0.8), col("#d8d4cc"), M);
  for (let k = 0; k < 6; k++) b.add(cyl(0.5, 0.45, 9.5, 14).translate(-7.5 + k * 3, 0.9 + 4.75, -2.6), lt, M);
  b.add(box(0, 11.0, -2.4, 18.4, 1.4, 1.6), lt, M);
  const ped = extrude([[-9.4, 0], [9.4, 0], [0, 3.2]], -3.2, 0.2); ped.translate(0, 11.7, 0); b.add(ped, lt, M);
  b.add(box(0, 2.6, -0.05, 2.4, 3.6, 0.1), col("#3a2a20"), M);
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) b.add(box(s * (13 + k * 4.4), 3.6, -0.06, 1.4, 2.0, 0.06), unlit("#ffe0a0", 1.15), M); // the lab lights on
};
/** a bare winter tree: a trunk forking into a few angled branches with twigs (seeded); snow on the forks */
export const bareTree = (b: Batch, x: number, z: number, h: number, seed: number, snow = true) => {
  const bark = col("#4a3a34"), sn = col("#f4f6fa");
  b.add(cyl(0.2, 0.13, h * 0.45, 7).translate(x, h * 0.225, z), bark);
  for (let k = 0; k < 5; k++) {
    const a = k * 1.26 + hash(seed, k) * 0.8, tilt = 0.3 + 0.3 * hash(k, seed), L = h * (0.34 + 0.14 * hash(seed, k + 5)), y0 = h * (0.4 + 0.08 * k / 5);
    const g = cyl(0.06, 0.13, L, 6); g.translate(0, L / 2, 0); g.rotateZ(-tilt); g.rotateY(a); g.translate(x, y0, z); b.add(g, bark);
    const ex = x + Math.sin(tilt) * L * Math.cos(a), ey = y0 + Math.cos(tilt) * L, ez = z - Math.sin(tilt) * L * Math.sin(a);
    for (let j = 0; j < 3; j++) { const l2 = L * 0.45, t2 = cyl(0.025, 0.055, l2, 5); t2.translate(0, l2 / 2, 0); t2.rotateZ(-(tilt * 0.6 + j * 0.3 - 0.2)); t2.rotateY(a + (j - 1) * 0.7); t2.translate(ex - (Math.sin(tilt) * L * Math.cos(a)) * 0.3, ey - Math.cos(tilt) * L * 0.3, ez + Math.sin(tilt) * L * Math.sin(a) * 0.3); b.add(t2, bark); }
    if (snow) b.add(box(x + Math.sin(tilt) * L * 0.25 * Math.cos(a), y0 + Math.cos(tilt) * L * 0.25 + 0.06, z - Math.sin(tilt) * L * 0.25 * Math.sin(a), 0.22, 0.06, 0.22), sn);
  }
};
/** a spruce under snow: three dark cones, each capped with a white one */
export const snowSpruce = (b: Batch, x: number, z: number, h: number) => {
  b.add(cyl(0.16, 0.11, h * 0.3, 6).translate(x, h * 0.15, z), col("#4a3a2e"));
  for (let k = 0; k < 3; k++) {
    const r = h * (0.26 - k * 0.065), y = h * (0.36 + k * 0.2);
    b.add(new THREE.ConeGeometry(r, h * 0.42, 9).toNonIndexed().translate(x, y, z), col(["#2a4a36", "#2e523a", "#34583e"][k]));
    b.add(new THREE.ConeGeometry(r * 0.78, h * 0.26, 9).toNonIndexed().translate(x, y + h * 0.1, z), col("#f2f5fa"));
  }
};
export { M0, T, shadeHex };
