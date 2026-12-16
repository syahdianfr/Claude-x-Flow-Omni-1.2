// Props for "The Tower Built in 410 Days", modelled from period photographs and published dimensions (not from any
// film): the Empire State Building (setback massing, the 86th-floor deck and the mooring mast, 381 m to the tip as
// built in 1931) whole, as a climbing steel frame or lit at night; the Chrysler Building with its terraced crown and the
// spire that was raised from inside; generic 1920s Manhattan blocks with rooftop water tanks; structural steel (I-beams,
// columns, a guy derrick); 1929 cars and a 1930 steel truck; a board fence with its gate; the moored airship.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal, quad, V, extrude } from "./geo";
import { m4, frustum4 } from "./props";
import { phMat, litMat, TexName } from "./assets";
export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

export const STEEL = "#9a5244"; // red-oxide primer on the structural steel
export const LIME = "#ece6d8";  // Indiana limestone
const steelM = () => col(STEEL);

// ---------------- walls with facade textures (windows line up with the real storey height) ----------------
/** four textured walls of an axis box (no top, no bottom): u in metres / tile from offset u0, v = height / tile */
export const walls = (b: Batch, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, m: THREE.Material, tile = 32, u0 = 0) => {
  const v0 = y0 / tile, v1 = y1 / tile, w = (x1 - x0) / tile, d = (z1 - z0) / tile;
  b.add(quad(V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1), u0 + w, v1, u0, v0), m);
  b.add(quad(V(x1, y0, z0), V(x0, y0, z0), V(x0, y1, z0), V(x1, y1, z0), u0 + 0.5 + w, v1, u0 + 0.5, v0), m);
  b.add(quad(V(x0, y0, z0), V(x0, y0, z1), V(x0, y1, z1), V(x0, y1, z0), u0 + 0.25 + d, v1, u0 + 0.25, v0), m);
  b.add(quad(V(x1, y0, z1), V(x1, y0, z0), V(x1, y1, z0), V(x1, y1, z1), u0 + 0.75 + d, v1, u0 + 0.75, v0), m);
};
/** a flat roof slab with a parapet coping */
const roof = (b: Batch, x0: number, y: number, z0: number, x1: number, z1: number, c = "#8a8580") => {
  b.add(box((x0 + x1) / 2, y + 0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0), col(c));
  b.add(box((x0 + x1) / 2, y + 0.55, z0 + 0.2, x1 - x0, 0.5, 0.4), col("#cfc8b8"));
  b.add(box((x0 + x1) / 2, y + 0.55, z1 - 0.2, x1 - x0, 0.5, 0.4), col("#cfc8b8"));
  b.add(box(x0 + 0.2, y + 0.55, (z0 + z1) / 2, 0.4, 0.5, z1 - z0), col("#cfc8b8"));
  b.add(box(x1 - 0.2, y + 0.55, (z0 + z1) / 2, 0.4, 0.5, z1 - z0), col("#cfc8b8"));
};
/** a New York rooftop water tank: wooden tub on steel legs with a conical cap */
export const waterTank = (b: Batch, x: number, y: number, z: number, s = 1) => {
  const M = m4(x, y, z, 0, 0, 0, s);
  for (const [dx, dz] of [[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]]) b.add(box(dx, 2.2, dz, 0.22, 4.4, 0.22), col("#4a4440"), M);
  b.add(box(0, 4.45, 0, 4.0, 0.2, 4.0), col("#4a4440"), M);
  b.add(cyl(2.1, 2.1, 4.6, 14).translate(0, 6.85, 0), phMat("wood", 1, 1, "#b08a62"), M);
  for (const yy of [5.2, 6.6, 8.0]) b.add(cyl(2.14, 2.14, 0.12, 14).translate(0, yy, 0), col("#3a3436"), M);
  b.add(new THREE.ConeGeometry(2.3, 1.6, 14).toNonIndexed().translate(0, 9.95, 0), col("#5a5048"), M);
};
const FAC: [TexName, string][] = [["win", "#e6dccb"], ["brick", "#c9907a"], ["win", "#d7c3a3"], ["brick2", "#d6b49a"], ["win", "#c9b8a4"], ["win", "#efe8dc"], ["brick", "#b98a74"]];
/** one Manhattan building: a base block and (if tall) one or two setbacks, coping, a water tank on lower roofs,
 *  a derrick on top while it is still going up (racing = true) */
export const nyBuilding = (b: Batch, x: number, z: number, w: number, d: number, h: number, seed: number, racing = false) => {
  const [tex, tint] = FAC[seed % FAC.length], m = tex === "win" ? phMat("win", 1, 1, tint) : phMat(tex, 1, 1, tint), tile = tex === "win" ? 32 : 3;
  const tiers: [number, number, number, number][] = [[w, d, 0, h]];
  if (h > 60) { const h1 = h * (0.45 + 0.15 * hash(seed, 3)); tiers[0][3] = h1; tiers.push([w * 0.7, d * 0.7, h1, h > 120 ? h * 0.82 : h]); if (h > 120) tiers.push([w * 0.45, d * 0.45, h * 0.82, h]); }
  const u0 = hash(seed, 5);
  for (const [tw, td, y0, y1] of tiers) {
    walls(b, x - tw / 2, y0, z - td / 2, x + tw / 2, y1, z + td / 2, m, tile, u0);
    roof(b, x - tw / 2, y1, z - td / 2, x + tw / 2, z + td / 2);
  }
  const top = tiers[tiers.length - 1];
  if (racing) { // still climbing: open steel on top and a derrick
    const tw = top[0] * 0.8, td = top[1] * 0.8;
    b.add(box(x, top[3] + 6, z, tw, 12, td), phMat("girder", 1 / 8, 1 / 8, "#ffffff"));
    derrick(b, m4(x + tw * 0.3, top[3] + 12, z), 14, 18, 0.9);
  } else if (h < 70 && hash(seed, 9) > 0.35) waterTank(b, x + (hash(seed, 10) - 0.5) * w * 0.4, top[3] + 0.3, z + (hash(seed, 11) - 0.5) * d * 0.4, 0.9 + 0.3 * hash(seed, 12));
};
/** a city of blocks around (cx, cz): avenues along z every 100 m, streets along x every 60 m (ground y = 0); skip()
 *  keeps lots clear; near = buildings closer than this get windows, the rest get plain fogged blocks */
export const city = (b: Batch, cx: number, cz: number, R: number, seed: number, skip: (x: number, z: number) => boolean, hMin = 18, hMax = 90, racing = 0) => {
  let n = 0;
  for (let ax = Math.floor((cx - R) / 100) * 100; ax < cx + R; ax += 100) for (let sz = Math.floor((cz - R) / 60) * 60; sz < cz + R; sz += 60) {
    const bx = ax + 50, bz = sz + 30;
    if (Math.hypot(bx - cx, bz - cz) > R) continue;
    for (let k = 0; k < 3; k++) {
      const i = seed * 997 + n++, w = 22 + 6 * hash(i, 1), x = bx - 26 + k * 26, d = 38 + 6 * hash(i, 2);
      if (skip(x, bz)) continue;
      const tall = hash(i, 3), h = hMin + (hMax - hMin) * tall ** 2.2 + (tall > 0.94 ? 70 : 0);
      nyBuilding(b, x, bz, w, d, h, i, racing > 0 && hash(i, 4) < racing && h > 60);
    }
  }
};
/** street grid: asphalt ground plus raised pavements around every block of the city */
export const streets = (b: Batch, cx: number, cz: number, R: number, y = 0) => {
  const g = phMat("asphalt", 1, 1, "#6c6e74"), s = phMat("pave", 1, 1, "#c9c6be");
  const gg = box(cx, y - 0.5, cz, 2 * R + 400, 1, 2 * R + 400, 6); b.add(gg, g);
  for (let ax = Math.floor((cx - R) / 100) * 100; ax < cx + R; ax += 100) for (let sz = Math.floor((cz - R) / 60) * 60; sz < cz + R; sz += 60) {
    if (Math.hypot(ax + 50 - cx, sz + 30 - cz) > R + 60) continue;
    b.add(box(ax + 50, y + 0.08, sz + 30, 82, 0.16, 46, 3), s);
  }
};

// ---------------- structural steel ----------------
/** an I-beam (wide flange) along x from x0 to x1, top of the top flange at y = 0 (local), depth dh, flange width fw */
export const iBeam = (b: Batch, M: THREE.Matrix4, L: number, fw = 0.3, dh = 0.45, m: THREE.Material = steelM()) => {
  const tf = 0.03, tw = 0.025;
  b.add(box(L / 2, -tf / 2, 0, L, tf, fw), m, M);
  b.add(box(L / 2, -dh + tf / 2, 0, L, tf, fw), m, M);
  b.add(box(L / 2, -dh / 2, 0, L, dh - 2 * tf, tw), m, M);
};
/** a column (H section) from y0 to y1 at (x, z) */
export const column = (b: Batch, M: THREE.Matrix4, x: number, z: number, y0: number, y1: number, s = 0.36, m: THREE.Material = steelM()) => {
  b.add(box(x, (y0 + y1) / 2, z - s / 2 + 0.015, s, y1 - y0, 0.03), m, M);
  b.add(box(x, (y0 + y1) / 2, z + s / 2 - 0.015, s, y1 - y0, 0.03), m, M);
  b.add(box(x, (y0 + y1) / 2, z, 0.025, y1 - y0, s), m, M);
  for (let y = y0 + 3.8; y < y1; y += 3.8) b.add(box(x, y, z, s + 0.06, 0.06, s + 0.06), m, M); // splice plates
};
/** a guy derrick: mast, a boom raised at ang (rad), guy lines, the hook line */
export const derrick = (b: Batch, M: THREE.Matrix4, mastH: number, boomL: number, ang: number) => {
  const wood = col("#8a6a48"), cable = col("#2a2a2e");
  b.add(box(0, mastH / 2, 0, 0.45, mastH, 0.45), wood, M);
  const bm = new THREE.Matrix4().multiplyMatrices(M, m4(0, 1.2, 0, 0, 0, -(Math.PI / 2 - ang)));
  b.add(box(0, boomL / 2, 0, 0.36, boomL, 0.36), wood, bm);
  const tip = new THREE.Vector3(Math.cos(ang) * boomL, 1.2 + Math.sin(ang) * boomL, 0);
  const line = (a: THREE.Vector3, c: THREE.Vector3) => { const dd = c.clone().sub(a), L = dd.length(), g = cyl(0.025, 0.025, L, 4); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), dd.normalize()), V(1, 1, 1))); b.add(g, cable, M); };
  line(V(0, mastH, 0), tip);
  for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.6; line(V(0, mastH, 0), V(Math.cos(a) * mastH * 1.1, 0, Math.sin(a) * mastH * 1.1)); }
  line(tip, V(tip.x, tip.y - 6, 0));
  b.add(box(tip.x, tip.y - 6.2, 0, 0.3, 0.4, 0.12), col("#3a3a3e"), M);
};
/** open steel frame of a tower section (columns on a 6 m grid, floor beams every 3.8 m) seen from afar: girder-textured
 *  shell + grey floor slabs inside where the concrete is already poured */
export const frameShell = (b: Batch, x: number, z: number, w: number, d: number, y0: number, y1: number, slabsTo = y0) => {
  b.add(box(x, (y0 + y1) / 2, z, w, y1 - y0, d), phMat("girder", 1 / 8, 1 / 8, "#ffffff"));
  for (let y = y0 + 3.8; y < Math.min(y1, slabsTo); y += 3.8) b.add(box(x, y, z, w - 0.6, 0.25, d - 0.6), col("#9a9c9e"));
};

/** a steel frame of real members (for frames seen from the street): columns every ~6 m round the outside, a beam
 *  round each 4 m storey, floor plates up to slabsTo */
export const steelFrame = (b: Batch, x: number, z: number, w: number, d: number, y0: number, y1: number, slabsTo = y0, step = 4, cs = 0.42) => {
  const m = steelM(), h = y1 - y0, nx = Math.max(1, Math.round(w / 6)), nz = Math.max(1, Math.round(d / 6));
  for (let i = 0; i <= nx; i++) for (const s of [-1, 1]) b.add(box(x - w / 2 + (i * w) / nx, (y0 + y1) / 2, z + (s * d) / 2, cs, h, cs), m);
  for (let j = 1; j < nz; j++) for (const s of [-1, 1]) b.add(box(x + (s * w) / 2, (y0 + y1) / 2, z - d / 2 + (j * d) / nz, cs, h, cs), m);
  for (let y = y0 + Math.min(step, h); y <= y1 + 0.01; y += step) {
    for (const s of [-1, 1]) { b.add(box(x, y - cs * 0.6, z + (s * d) / 2, w, cs * 1.2, cs * 0.8), m); b.add(box(x + (s * w) / 2, y - cs * 0.6, z, cs * 0.8, cs * 1.2, d), m); }
    if (y < slabsTo) b.add(box(x, y - cs * 1.4, z, w - 2 * cs, 0.2, d - 2 * cs), col("#9a9c9e"));
  }
};

// ---------------- the Empire State Building ----------------
/** massing (centre x, z; ground y = 0): [width x, depth z, y0, y1]; 86th-floor deck at 320 m, mast to 381 m */
export const ESB_TIERS: [number, number, number, number][] = [
  [120, 58, 0, 24], [96, 48, 24, 30], [60, 30, 30, 262], [38, 46, 30, 262], [46, 26, 262, 292], [30, 34, 262, 292], [34, 24, 292, 320],
];
export const ESB_DECK = 320, ESB_TIP = 381;
/** the mast above the deck: octagonal drums with fins, the 102nd-floor lantern, the dome and the mooring point */
const esbMast = (b: Batch, M: THREE.Matrix4, lit = false) => {
  const al = lit ? litMat("esblit", 0.6) : metal("#d9dce2", "#8a8a8a", 60), lite = lit ? unlit("#ffe2a0", 1.2) : col("#c4c8d0");
  b.add(cyl(9, 8, 16, 8).rotateY(Math.PI / 8).translate(0, ESB_DECK + 8, 0), lite, M);
  b.add(cyl(6.6, 6.6, 18, 8).rotateY(Math.PI / 8).translate(0, ESB_DECK + 25, 0), al, M);
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; b.add(box(Math.cos(a) * 6.9, ESB_DECK + 25, Math.sin(a) * 6.9, 0.8, 18, 0.8).rotateY(0), lite, M); }
  b.add(cyl(5.2, 5.2, 14, 8).rotateY(Math.PI / 8).translate(0, ESB_DECK + 41, 0), al, M);
  b.add(cyl(4.4, 4.4, 5, 8).rotateY(Math.PI / 8).translate(0, ESB_DECK + 50.5, 0), lit ? unlit("#ffe9b8", 1.3) : col("#3e4350"), M); // the 102nd-floor windows
  b.add(new THREE.ConeGeometry(4.0, 7.5, 8).toNonIndexed().rotateY(Math.PI / 8).translate(0, ESB_DECK + 56.75, 0), al, M);
  b.add(cyl(0.4, 0.15, 3, 6).translate(0, ESB_TIP - 1.5, 0), col("#8d949c"), M);
};
/** the whole tower; floors = how many 3.8 m storeys stand (frame above clad), mode = day / night (lit windows) */
export const empireState = (b: Batch, x: number, z: number, mode: "day" | "night" = "day", upTo = ESB_TIP, cladTo = ESB_TIP) => {
  const M = m4(x, 0, z), day = mode === "day";
  const fac = day ? phMat("esb", 1, 1, "#ffffff") : litMat("esblit", 1.0);
  for (const [w, d, y0, y1] of ESB_TIERS) {
    if (y0 >= upTo) continue;
    const yc = Math.min(y1, cladTo), yf = Math.min(y1, upTo);
    if (yc > y0) {
      walls(b, x - w / 2, y0, z - d / 2, x + w / 2, yc, z + d / 2, y0 < 24 && day ? phMat("deco", 1, 1, "#ffffff") : fac, y0 < 24 ? 4 : 32, 0);
      if (yc === y1) b.add(box(x, y1 + 0.2, z, w, 0.4, d), col(day ? "#d8d2c4" : "#2a2c38"));
    }
    if (yf > yc) steelFrame(b, x, z, w, d, Math.max(y0, yc), yf, Math.max(y0, yc) + (yf - yc) * 0.6, 4, y0 < 30 ? 0.42 : 0.6);
  }
  if (upTo >= ESB_TIP) esbMast(b, M, !day);
  else if (upTo > 60) for (const s of [-1, 1]) derrick(b, m4(x + s * 12, Math.min(upTo, 320), z + 4), 16, 20, 0.95);
  if (day && cladTo >= ESB_TIP) { // the Fifth Avenue entrance (finished tower only): a tall bay of metal and glass, doors, a canopy
    b.add(box(x, 7, z - 29.05, 14, 14, 0.2), col("#c9ced6"));
    for (let k = 0; k <= 7; k++) b.add(box(x - 7 + k * 2, 7, z - 29.2, 0.28, 14, 0.12), col("#7a7e88"));
    for (const yy of [4.6, 9.2, 13.8]) b.add(box(x, yy, z - 29.2, 14, 0.32, 0.12), col("#7a7e88"));
    b.add(box(x, 2.15, z - 29.18, 10, 4.3, 0.1), col("#3a4048"));
    b.add(box(x, 6.2, z - 30.2, 16, 0.5, 2.4), col("#4a4c54"));
  }
};
/** the 86th-floor terrace around the mast base: floor, a chest-high limestone parapet, the lantern drum above */
export const esbDeck = (b: Batch, x: number, z: number) => {
  const y = ESB_DECK, stone = phMat("stucco", 1, 1, LIME);
  b.add(box(x, y - 0.2, z, 34, 0.4, 24, 3), phMat("pave", 1, 1, "#cfcac0"));
  for (const s of [-1, 1]) { b.add(box(x, y + 0.65, z + s * 11.8, 34, 1.3, 0.4, 2), stone); b.add(box(x + s * 16.8, y + 0.65, z, 0.4, 1.3, 24, 2), stone); }
  for (const s of [-1, 1]) { b.add(box(x, y + 1.36, z + s * 11.8, 34.4, 0.12, 0.6), col("#d8d2c4")); b.add(box(x + s * 16.8, y + 1.36, z, 0.6, 0.12, 24.4), col("#d8d2c4")); }
  walls(b, x - 9, y, z - 7, x + 9, y + 16, z + 7, phMat("esb", 1, 1, "#ffffff"), 32, 0.3); // the mast base storeys
  for (let k = 0; k < 6; k++) b.add(box(x - 7.5 + k * 3, y + 1.1, z - 7.05, 1.4, 2.2, 0.1), col("#2e3440")); // doors / windows onto the terrace
  b.add(box(x, y + 16.2, z, 18, 0.4, 14), col("#d8d2c4"));
};

// ---------------- the Chrysler Building ----------------
/** shaft (white brick with grey bands) to 236 m, the terraced stainless crown with sunburst windows, the spire
 *  (optional: the CROWN set raises its own spire) */
export const chrysler = (b: Batch, x: number, z: number, spire = true, y0 = 0) => {
  const M = m4(x, y0, z), brickW = phMat("win", 1, 1, "#ecebe6");
  const T: [number, number, number][] = [[62, 0, 60], [48, 60, 120], [40, 120, 200], [34, 200, 236]];
  for (const [w, a, c] of T) { walls(b, x - w / 2, y0 + a, z - w / 2, x + w / 2, y0 + c, z + w / 2, brickW, 32, 0.1); b.add(box(x, y0 + c + 0.2, z, w, 0.4, w), col("#9a9ca2")); }
  for (const yy of [118, 198]) b.add(box(x, y0 + yy, z, 49, 1.6, 49), col("#6a6c72"));
  chryslerCrown(b, M, spire);
};
/** the crown alone in local coordinates (its floor at y = base in M): five terraces, each a short square neck under a
 *  cross vault, so every face ends in a round arch, each arch nested in the one below; dark triangular windows radiate
 *  round every arch (the sunburst). The top reaches base + 45 (the spire hides inside it until it is raised). */
export const chryslerCrown = (b: Batch, M: THREE.Matrix4, spire = true, base = 236) => {
  const ss = metal("#bcc2ca", "#8a8a8a", 70), win = col("#2a2f3c"), rib = col("#8e949c");
  const Wd = [30, 24, 18.5, 13.5, 9], NECK = 3;
  let y = base;
  Wd.forEach((w, k) => {
    const r = w / 2, sp = y + NECK; // spring line of the arches
    b.add(box(0, y + NECK / 2, 0, w, NECK, w), ss, M);
    for (const ry of [0, Math.PI / 2]) b.add(new THREE.CylinderGeometry(r, r, w, 28, 1, false, 0, Math.PI).toNonIndexed().rotateZ(Math.PI / 2).rotateY(ry).translate(0, sp, 0), ss, M);
    for (let f = 0; f < 4; f++) {
      const face = new THREE.Matrix4().multiplyMatrices(M, m4(0, 0, 0, (f * Math.PI) / 2)).multiply(new THREE.Matrix4().makeTranslation(0, 0, r + 0.05));
      b.add(new THREE.TorusGeometry(r * 0.97, 0.18 + 0.03 * (4 - k), 4, 28, Math.PI).toNonIndexed().translate(0, sp, 0), rib, face); // the arch rim
      const n = k < 2 ? 9 : k < 4 ? 7 : 5;
      for (let j = 0; j < n; j++) { // sunburst windows round the arch
        const ph = (Math.PI * (j + 0.5)) / n, dl = 0.42 / n * 2.2, r1 = r * 0.5, r2 = r * 0.86;
        const a = V(Math.cos(ph - dl) * r1, sp + Math.sin(ph - dl) * r1, 0), c = V(Math.cos(ph + dl) * r1, sp + Math.sin(ph + dl) * r1, 0), tip = V(Math.cos(ph) * r2, sp + Math.sin(ph) * r2, 0);
        const tri = new THREE.BufferGeometry().setFromPoints([c, a, tip]); tri.computeVertexNormals(); b.add(tri, win, face);
      }
    }
    y = sp + 0.6 * r;
  });
  if (spire) b.add(new THREE.ConeGeometry(2.2, 37, 8).toNonIndexed().translate(0, base + 42 + 18.5, 0), ss, M);
};

// ---------------- street furniture and vehicles ----------------
/** a 1929 car (Model A proportions): body, black fenders, cabin, spoked wheels as discs; era 45 / 55 / 65 = later cars */
export const car = (b: Batch, M: THREE.Matrix4, c: string, era = 29) => {
  const k = col("#1e1d22"), body = metal(c, "#5a5a5a", 50), glass = col("#4a5568"), chrome = metal("#c9ccd2", "#ffffff", 80);
  if (era < 40) {
    b.add(box(0, 0.75, 0, 1.6, 0.55, 3.6), body, M);
    b.add(box(0, 1.35, -0.25, 1.5, 0.75, 1.9), k, M);
    for (const s of [-1, 1]) b.add(box(s * 0.76, 1.35, -0.25, 0.04, 0.5, 1.6), glass, M);
    b.add(box(0, 0.95, 1.45, 1.0, 0.5, 0.8), body, M); // hood
    b.add(box(0, 1.0, 1.88, 0.7, 0.6, 0.08), chrome, M); // radiator
    for (const s of [-1, 1]) { b.add(cyl(0.12, 0.12, 0.14, 10).rotateX(Math.PI / 2).translate(s * 0.55, 1.15, 1.95), chrome, M); b.add(box(s * 0.9, 0.62, 0, 0.3, 0.12, 3.9), k, M); }
  } else {
    const L = era < 50 ? 4.6 : era < 60 ? 5.2 : 5.0;
    b.add(box(0, 0.72, 0, 1.85, era < 50 ? 0.7 : 0.6, L), body, M);
    b.add(box(0, 1.3, -0.2, 1.6, era < 50 ? 0.62 : 0.5, L * 0.42), era < 60 ? body : col("#f2f0ea"), M);
    for (const s of [-1, 1]) b.add(box(s * 0.81, 1.3, -0.2, 0.04, 0.4, L * 0.36), glass, M);
    b.add(box(0, 0.6, L / 2, 1.8, 0.18, 0.1), chrome, M); b.add(box(0, 0.6, -L / 2, 1.8, 0.18, 0.1), chrome, M);
    if (era > 50 && era < 60) for (const s of [-1, 1]) b.add(box(s * 0.85, 1.12, -L / 2 + 0.4, 0.1, 0.35, 0.9), body, M); // tail fins
  }
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    b.add(cyl(0.38, 0.38, 0.18, 14).rotateZ(Math.PI / 2).translate(sx * 0.82, 0.38, sz * 1.2), k, M);
    b.add(cyl(0.16, 0.16, 0.2, 10).rotateZ(Math.PI / 2).translate(sx * 0.84, 0.38, sz * 1.2), era < 40 ? col("#d8c8a0") : chrome, M);
  }
};
/** a 1930 flatbed steel truck with a load of I-beams (local front = +z) */
export const truck = (b: Batch, M: THREE.Matrix4, beams = 4) => {
  const k = col("#1e1d22"), cab = col("#2f4a3a");
  b.add(box(0, 1.0, 0, 2.2, 0.3, 8), k, M);
  b.add(box(0, 1.25, -1.0, 2.3, 0.2, 6), phMat("wood", 1, 1, "#9a7a58"), M);
  b.add(box(0, 1.8, 3.0, 2.1, 1.6, 1.6), cab, M);
  b.add(box(0, 1.35, 4.3, 1.6, 0.9, 1.4), cab, M);
  b.add(box(0, 2.1, 3.81, 1.7, 0.6, 0.04), col("#4a5568"), M);
  for (const [sx, sz] of [[-1, -3.2], [1, -3.2], [-1, -2.0], [1, -2.0], [-1, 3.6], [1, 3.6]]) { b.add(cyl(0.5, 0.5, 0.3, 14).rotateZ(Math.PI / 2).translate(sx * 1.0, 0.5, sz), k, M); b.add(cyl(0.2, 0.2, 0.34, 10).rotateZ(Math.PI / 2).translate(sx * 1.0, 0.5, sz), col("#9a9ca2"), M); }
  for (let i = 0; i < beams; i++) iBeam(b, new THREE.Matrix4().multiplyMatrices(M, m4(-0.75 + (i % 3) * 0.75, 1.82 + Math.floor(i / 3) * 0.47, -4.0, -Math.PI / 2)), 6.4, 0.3, 0.45);
};
/** a board fence (hoarding) along x from x0 to x1 at z, height h, with a gate gap [g0, g1] and a poster */
export const hoarding = (b: Batch, x0: number, x1: number, z: number, h: number, g0: number, g1: number, poster = true) => {
  const plank = phMat("wood", 1, 1, "#b49a78"), post = col("#5a4a3a");
  for (const [a, c] of [[x0, g0], [g1, x1]]) {
    if (c - a < 0.1) continue;
    b.add(box((a + c) / 2, h / 2, z, c - a, h, 0.08, 2.4), plank);
    for (let x = a; x <= c; x += 3) b.add(box(x, h / 2, z + 0.1, 0.16, h + 0.1, 0.16), post);
  }
  for (const gx of [g0, g1]) b.add(box(gx, h / 2 + 0.3, z, 0.3, h + 0.6, 0.3), post);
  if (poster) b.add(box((x0 + g0) / 2, h * 0.55, z - 0.06, 3.6, 3.6, 0.02), phMat("poster", 1, 1, "#ffffff"));
};
/** the airship moored by its nose: an envelope 60 m long, four fins, a gondola (local nose at the origin, tail +x) */
export const airship = (b: Batch, M: THREE.Matrix4) => {
  const env = col("#b9bcc4"), dark = col("#6a6e78");
  const g = new THREE.SphereGeometry(1, 28, 14).toNonIndexed(); g.scale(30, 7.5, 7.5); g.translate(30, 0, 0); b.add(g, env, M);
  for (let k = 0; k < 4; k++) b.add(box(55, 5.5, 0, 9, 8, 0.3), dark, new THREE.Matrix4().multiplyMatrices(M, new THREE.Matrix4().makeRotationX((k * Math.PI) / 2)));
  b.add(box(22, -8.2, 0, 7, 1.6, 2.2), dark, M);
  b.add(cyl(0.6, 0.6, 0.6, 10).rotateZ(Math.PI / 2).translate(0.2, 0, 0), dark, M);
};
export { extrude };
