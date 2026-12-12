// Props for "The Day New York Walked Home", modelled from published dimensions and period photographs (not from any
// film): the Twin Towers (63.4 m square, 417 / 415 m, the North Tower's antenna, the dark mechanical bands, the narrow
// pinstripe columns), the low plaza buildings, a 2001 Lower Manhattan of offices, a generic twin-engine airliner with no
// livery, yellow cabs, a store window of televisions, an office stairwell, a firehouse, a suspension-bridge promenade
// with stone towers, a ferry and tugboats, an airfield, Newfoundland clapboard houses, a debris yard, the Memorial pool
// and One World Trade Center (1,776 ft). Generic everything: no logos, no readable text.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal, quad, V, extrude, plan } from "./geo";
import { m4 } from "./props";
import { phMat, litMat } from "./assets";
import { walls, hash } from "./props_ny";

export const SILVER = "#cfd4da";
/** a flat roof slab with a parapet coping */
export const roofSlab = (b: Batch, x0: number, y: number, z0: number, x1: number, z1: number, c = "#8a8580") => {
  b.add(box((x0 + x1) / 2, y + 0.15, (z0 + z1) / 2, x1 - x0, 0.3, z1 - z0), col(c));
  for (const [cx, cz, sx, sz] of [[(x0 + x1) / 2, z0 + 0.2, x1 - x0, 0.4], [(x0 + x1) / 2, z1 - 0.2, x1 - x0, 0.4], [x0 + 0.2, (z0 + z1) / 2, 0.4, z1 - z0], [x1 - 0.2, (z0 + z1) / 2, 0.4, z1 - z0]])
    b.add(box(cx, y + 0.55, cz, sx, 0.5, sz), col("#cfc8b8"));
};

// ---------------- the Twin Towers ----------------
export const TW = 63.4, NORTH_H = 417, SOUTH_H = 415;
/** one tower, centre (x, z), ground y = 0; antenna = the North Tower's mast. Mechanical floors show as dark louvre
 *  bands; the lowest storeys open into tall narrow arches. Returns nothing; everything goes into the batch. */
export const twinTower = (b: Batch, x: number, z: number, h: number, antenna = false) => {
  const hw = TW / 2, fac = phMat("wtc", 1, 1, "#ffffff"), louvre = col("#6c7480"), arch = col("#e2e6ea"), dark = col("#3e4652");
  walls(b, x - hw, 22, z - hw, x + hw, h, z + hw, fac, 16, 0);
  for (const y0 of [26, 150, 274, 392]) b.add(box(x, y0 + 3.6, z, TW + 0.3, 7.2, TW + 0.3), louvre); // floors 7-8, 41-42, 75-76, 107-108
  // the base: tall Gothic-like arches (three columns joining into one) over a glass lobby
  b.add(box(x, 11, z, TW - 2, 22, TW - 2), dark);
  for (let k = 0; k < 20; k++) for (const s of [-1, 1]) {
    const u = -hw + 1.6 + k * ((TW - 3.2) / 19);
    b.add(box(x + u, 11, z + s * hw, 0.9, 22, 0.9), arch); b.add(box(x + s * hw, 11, z + u, 0.9, 22, 0.9), arch);
  }
  b.add(box(x, h + 0.6, z, TW, 1.2, TW), col("#9aa0a8"));
  if (antenna) {
    b.add(box(x, h + 4, z, 10, 6, 10), col("#8a9098"));
    b.add(cyl(2.2, 1.6, 40, 8).translate(x, h + 27, z), col("#d8dce0"));
    b.add(cyl(1.4, 0.5, 70, 8).translate(x, h + 82, z), col("#e6e8ea"));
    for (const yy of [h + 50, h + 70, h + 95]) b.add(cyl(1.9, 1.9, 1.4, 8).translate(x, yy, z), col("#c84a3a"));
  }
};
/** the World Trade Center as a group of buildings: the two towers (north at z + 70) and dark low plaza blocks round them */
export const wtcSite = (b: Batch, x: number, z: number, opts: { towers?: boolean; low?: boolean } = {}) => {
  const { towers = true, low = true } = opts;
  if (towers) { twinTower(b, x + 36, z + 66, NORTH_H, true); twinTower(b, x - 36, z - 66, SOUTH_H); } // the North Tower to the north-west (+x = west)
  if (low) for (const [dx, dz, w, d, h] of [[-110, -40, 50, 90, 34], [105, 50, 60, 80, 34], [-5, 150, 120, 40, 30], [5, -160, 70, 40, 82]] as [number, number, number, number, number][]) {
    walls(b, x + dx - w / 2, 0, z + dz - d / 2, x + dx + w / 2, h, z + dz + d / 2, phMat("modern", 1, 1, "#5a504a"), 16, hash(dx, dz));
    roofSlab(b, x + dx - w / 2, h, z + dz - d / 2, x + dx + w / 2, z + dz + d / 2, "#6a6662");
  }
};

// ---------------- a 2001 city ----------------
const MFAC: [string, string, number][] = [["modern", "#e4ded2", 16], ["win", "#d8d2c6", 32], ["modern", "#b8c4d0", 16], ["win", "#c9b8a4", 32], ["modern", "#9aa6b4", 16], ["win", "#e6dccb", 32], ["glass", "#ffffff", 12]];
/** one office building: base block, maybe a setback, flat roof with a mechanical box */
export const modBuilding = (b: Batch, x: number, z: number, w: number, d: number, h: number, seed: number) => {
  const [tex, tint, tile] = MFAC[seed % MFAC.length], m = phMat(tex as never, 1, 1, tint);
  const tiers: [number, number, number, number][] = h > 90 && hash(seed, 3) < 0.5 ? [[w, d, 0, h * 0.4], [w * 0.75, d * 0.75, h * 0.4, h]] : [[w, d, 0, h]];
  for (const [tw, td, y0, y1] of tiers) { walls(b, x - tw / 2, y0, z - td / 2, x + tw / 2, y1, z + td / 2, m, tile, hash(seed, 5)); roofSlab(b, x - tw / 2, y1, z - td / 2, x + tw / 2, z + td / 2); }
  const [tw, td, , y1] = tiers[tiers.length - 1];
  b.add(box(x + (hash(seed, 6) - 0.5) * tw * 0.3, y1 + 2.5, z + (hash(seed, 7) - 0.5) * td * 0.3, tw * 0.3, 4.4, td * 0.3), col("#8a8c90"));
};
/** blocks round (cx, cz) on the Manhattan grid (avenues along z every 100 m, streets along x every 60 m) */
export const modCity = (b: Batch, cx: number, cz: number, R: number, seed: number, skip: (x: number, z: number) => boolean, hMin = 20, hMax = 160) => {
  let n = 0;
  for (let ax = Math.floor((cx - R) / 100) * 100; ax < cx + R; ax += 100) for (let sz = Math.floor((cz - R) / 60) * 60; sz < cz + R; sz += 60) {
    const bx = ax + 50, bz = sz + 30;
    if (Math.hypot(bx - cx, bz - cz) > R) continue;
    for (let k = 0; k < 3; k++) {
      const i = seed * 997 + n++, w = 22 + 6 * hash(i, 1), x = bx - 26 + k * 26, d = 38 + 6 * hash(i, 2);
      if (skip(x, bz)) continue;
      const tall = hash(i, 3), h = hMin + (hMax - hMin) * tall ** 2.0 + (tall > 0.93 ? 60 : 0);
      modBuilding(b, x, bz, w, d, h, i);
    }
  }
};
/** Lower Manhattan seen from across the water / far up a street: a skyline of plain blocks (no windows needed) */
export const skyline = (b: Batch, cx: number, cz: number, w: number, d: number, seed: number, hMax = 230, skip: (x: number, z: number) => boolean = () => false) => {
  for (let i = 0; i < 70; i++) {
    const x = cx + (hash(i, seed) - 0.5) * w, z = cz + (hash(i, seed + 1) - 0.5) * d;
    if (skip(x, z)) continue;
    const h = 30 + hMax * hash(i, seed + 2) ** 2.3, bw = 18 + 22 * hash(i, seed + 3), bd = 18 + 22 * hash(i, seed + 4);
    const [tex, tint, tile] = MFAC[(i + seed) % MFAC.length];
    walls(b, x - bw / 2, 0, z - bd / 2, x + bw / 2, h, z + bd / 2, phMat(tex as never, 1, 1, tint), tile, hash(i, 9));
    b.add(box(x, h + 0.3, z, bw, 0.6, bd), col("#8a8c90"));
  }
};

// ---------------- vehicles ----------------
/** a generic twin-engine wide-body airliner (48 m long, 47 m span), no livery: white top, pale grey belly, grey wings.
 *  Local: nose toward +z, wings along x, origin at the wing root on the fuselage axis. */
export const airliner = (b: Batch, M: THREE.Matrix4) => {
  const white = metal("#f2f2ee", "#ffffff", 50), wing = metal("#b8bec6", "#ffffff", 40), win = col("#2a3242"), eng = metal("#a8b0ba", "#ffffff", 50);
  wing.side = THREE.DoubleSide;
  b.add(cyl(2.5, 2.5, 34, 16).rotateX(Math.PI / 2).translate(0, 0, 2), white, M);
  b.add(new THREE.SphereGeometry(2.5, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 2.4, 1).rotateX(Math.PI / 2).translate(0, 0, 19), white, M); // nose
  b.add(cyl(2.5, 0.6, 12, 16).rotateX(-Math.PI / 2).translate(0, 0.9, -21), white, M); // tail cone, swept up
  for (const s of [-1, 1]) {
    b.add(box(s * 2.48, 0.7, 2, 0.06, 0.32, 30), win, M); // the window line
    const wg = new THREE.Shape([new THREE.Vector2(0, 4), new THREE.Vector2(s * 23.5, -9), new THREE.Vector2(s * 23.5, -11.5), new THREE.Vector2(0, -4)].map((v) => v));
    const wgeo = new THREE.ShapeGeometry(wg).toNonIndexed(); wgeo.rotateX(Math.PI / 2); wgeo.translate(0, -1.2, 0); b.add(wgeo, wing, M);
    b.add(cyl(1.25, 1.05, 5, 14).rotateX(Math.PI / 2).translate(s * 8.5, -2.6, 2.5), eng, M); b.add(cyl(1.0, 1.0, 0.1, 14).rotateX(Math.PI / 2).translate(s * 8.5, -2.6, 5.02), col("#3a3e46"), M); b.add(box(s * 8.5, -1.6, 1.5, 0.4, 1.0, 3), wing, M);
    const tg = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, -19), new THREE.Vector2(s * 9, -25), new THREE.Vector2(s * 9, -26.5), new THREE.Vector2(0, -24)])).toNonIndexed();
    tg.rotateX(Math.PI / 2); tg.translate(0, 1.4, 0); b.add(tg, wing, M);
  }
  b.add(extrude([[0, 0], [5.5, 9.5], [8, 9.5], [6.5, 0]], -0.25, 0.25).rotateY(Math.PI / 2).translate(0, 2, -18.5), white, M); // fin
  b.add(box(0, 0.9, 16.8, 2.6, 0.5, 0.06), win, M); // cockpit windows
};
/** a 2001 sedan (yellow = a cab, with a roof light) */
export const car01 = (b: Batch, M: THREE.Matrix4, c: string, cab = false) => {
  const body = metal(c, "#7a7a7a", 50), k = col("#1e1d22"), glass = col("#3e4a5c");
  b.add(box(0, 0.68, 0, 1.85, 0.62, 5.0), body, M);
  b.add(box(0, 1.25, -0.25, 1.65, 0.56, 2.5), body, M);
  for (const s of [-1, 1]) b.add(box(s * 0.83, 1.25, -0.25, 0.04, 0.42, 2.2), glass, M);
  b.add(box(0, 1.25, 1.02, 1.5, 0.44, 0.04), glass, M); b.add(box(0, 1.25, -1.52, 1.5, 0.44, 0.04), glass, M);
  if (cab) b.add(box(0, 1.62, -0.2, 0.7, 0.22, 0.3), col("#f4f0e0"), M);
  for (const [sx, sz] of [[-1, -1.55], [1, -1.55], [-1, 1.55], [1, 1.55]]) b.add(cyl(0.34, 0.34, 0.22, 12).rotateZ(Math.PI / 2).translate(sx * 0.86, 0.34, sz), k, M);
};
/** a fire engine (no lettering): red cab and body, chrome, a ladder on top. Local front +z. */
export const fireEngine = (b: Batch, M: THREE.Matrix4) => {
  const red = metal("#c42a22", "#ffffff", 60), chrome = metal("#d8dce2", "#ffffff", 80), k = col("#1e1d22");
  b.add(box(0, 1.6, -1, 2.5, 2.2, 7.6), red, M); b.add(box(0, 1.9, 3.8, 2.5, 2.6, 2.2), red, M);
  b.add(box(0, 2.5, 4.92, 2.2, 1.0, 0.04), col("#3a4656"), M); b.add(box(0, 1.0, 4.95, 2.3, 0.5, 0.1), chrome, M);
  for (const s of [-1, 1]) { b.add(box(s * 0.9, 3.0, -1, 0.12, 0.12, 8), chrome, M); for (let k2 = 0; k2 < 14; k2++) b.add(box(0, 3.0, -4.6 + k2 * 0.55, 1.9, 0.06, 0.06), chrome, M); }
  b.add(box(0, 3.25, 4.4, 1.6, 0.2, 0.3), unlit("#ff3a2a", 1.2), M);
  for (const [sx, sz] of [[-1, -3.6], [1, -3.6], [-1, -2.2], [1, -2.2], [-1, 3.6], [1, 3.6]]) b.add(cyl(0.55, 0.55, 0.36, 14).rotateZ(Math.PI / 2).translate(sx * 1.15, 0.55, sz), k, M);
};
/** a passenger ferry (local bow +z): white hull and two decks, an orange band, a wheelhouse */
export const ferry = (b: Batch, M: THREE.Matrix4) => {
  const hull = col("#e8e4da"), band = col("#e07a2a"), win = col("#2e3a4c");
  b.add(plan([[-5, -22], [5, -22], [5, 16], [0, 24], [-5, 16]], 0, 3.2), col("#2e3440"), M);
  b.add(plan([[-5.2, -22], [5.2, -22], [5.2, 16], [0, 24.4], [-5.2, 16]], 3.2, 5.2), hull, M);
  b.add(box(0, 4.0, 0, 10.5, 0.5, 38), band, M);
  b.add(box(0, 6.6, -2, 9.4, 2.8, 30), hull, M); b.add(box(0, 9.2, -4, 8.4, 2.4, 22), hull, M);
  for (const s of [-1, 1]) { b.add(box(s * 4.72, 6.8, -2, 0.06, 1.2, 28), win, M); b.add(box(s * 4.22, 9.3, -4, 0.06, 1.0, 20), win, M); }
  b.add(box(0, 11.4, 4, 4, 2, 4), hull, M); b.add(box(0, 11.6, 6.02, 3.6, 0.9, 0.06), win, M);
};
/** a harbour tug (local bow +z): black hull, red rubbing strake, white cabin, a funnel */
export const tug = (b: Batch, M: THREE.Matrix4, c = "#b8342a") => {
  b.add(plan([[-3.4, -9], [3.4, -9], [3.4, 5], [0, 10], [-3.4, 5]], 0, 2.6), col("#1e1d22"), M);
  b.add(box(0, 2.4, 0, 7.2, 0.5, 16), col(c), M);
  b.add(box(0, 4.0, 0.5, 4.4, 2.6, 6), col("#ece8de"), M); b.add(box(0, 6.0, 1.5, 3.4, 1.6, 3.4), col("#ece8de"), M);
  b.add(box(0, 6.1, 3.22, 3.0, 0.7, 0.06), col("#2e3a4c"), M);
  b.add(cyl(0.7, 0.8, 3.2, 10).translate(0, 7.0, -1.8), col("#1e1d22"), M); b.add(cyl(0.82, 0.82, 0.6, 10).translate(0, 6.0, -1.8), col(c), M);
};
/** a small open fishing boat / launch */
export const launch = (b: Batch, M: THREE.Matrix4, c = "#3a5a7a") => {
  b.add(plan([[-2, -5], [2, -5], [2, 3], [0, 6], [-2, 3]], 0, 1.6), col(c), M);
  b.add(box(0, 2.4, -1, 2.6, 1.6, 2.4), col("#ece8de"), M); b.add(box(0, 2.6, 0.22, 2.2, 0.6, 0.06), col("#2e3a4c"), M);
};

// ---------------- buildings and places ----------------
/** the store window of televisions: a shopfront with a deep window, rows of sets all showing the same picture */
export const tvWindow = (b: Batch, x: number, z: number, w: number) => {
  const frame = col("#2a2c30"), screen = litMat("tv", 1.05), cab = col("#3a3c42");
  b.add(box(x, 1.7, z + 1.6, w + 1, 3.4, 0.3), frame); // back wall
  b.add(box(x, 0.35, z + 0.8, w, 0.7, 1.6), col("#4a4a50")); // display shelf
  b.add(box(x, 3.8, z, w + 1.2, 0.8, 0.5), col("#8a2a2a")); // fascia, blank
  for (let r = 0; r < 3; r++) for (let k = 0; k < Math.floor(w / 1.1); k++) {
    const sx = x - w / 2 + 0.55 + k * 1.1, sy = 0.95 + r * 0.82, s = r === 0 ? 0.92 : 0.78;
    b.add(box(sx, sy, z + 1.0 - r * 0.05, s, s * 0.76, 0.6), cab);
    b.add(box(sx, sy, z + 0.69 - r * 0.05, s * 0.84, s * 0.62, 0.02), screen);
  }
  for (const s of [-1, 1]) b.add(box(x + s * (w / 2 + 0.3), 1.7, z + 0.4, 0.6, 3.4, 1.0), frame);
};
/** an office stairwell flight going DOWN along +z from (x, y0, z0): n steps of 0.18 x 0.28 m, width w, walls, rails */
export const STEP_H = 0.18, STEP_D = 0.28;
export const stairFlight = (b: Batch, x: number, y0: number, z0: number, n: number, w = 2.4) => {
  const conc = phMat("concrete", 1, 1, "#b8b6b0"), nose = col("#e8c23a"), wall = phMat("plaster", 1, 1, "#e2d8c0"), rail = metal("#5a6068", "#aaaaaa", 40);
  for (let i = 0; i < n; i++) { const y = y0 - i * STEP_H, z = z0 + i * STEP_D; b.add(box(x, y - 0.4, z + STEP_D / 2, w, 0.8, STEP_D), conc); b.add(box(x, y + 0.005, z + 0.03, w, 0.012, 0.05), nose); }
  const L = n * STEP_D, yb = y0 - n * STEP_H;
  for (const s of [-1, 1]) {
    walls(b, x + s * (w / 2 + 0.1) - 0.1, yb - 0.8, z0 - 4, x + s * (w / 2 + 0.1) + 0.1, y0 + 4.5, z0 + L + 4, wall, 3);
    // a handrail sloping with the flight
    const a = V(x + s * (w / 2 - 0.06), y0 + 0.9, z0), c = V(x + s * (w / 2 - 0.06), yb + 0.9, z0 + L), d = c.clone().sub(a), g = cyl(0.03, 0.03, d.length(), 6);
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(c).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); b.add(g, rail);
  }
  b.add(box(x, y0 - 0.4, z0 - 2, w, 0.8, 4), conc); b.add(box(x, yb - 0.4, z0 + L + 2, w, 0.8, 4), conc); // landings
};
/** a firehouse apparatus bay seen from inside: brick walls, an open roll-up door on the street, a long helmet-and-coat rack */
export const firehouse = (b: Batch, x: number, z: number) => {
  const brick = phMat("brick", 1, 1, "#c48a72"), floor = phMat("concrete", 1, 1, "#a8a6a0");
  b.add(box(x, -0.1, z + 8, 14, 0.2, 26, 3), floor);
  b.add(box(x, 6.2, z + 8, 14, 0.2, 26, 0, true), col("#e8e2d6"));
  walls(b, x - 7.2, 0, z - 5, x - 7, 6.2, z + 21, brick, 3); walls(b, x + 7, 0, z - 5, x + 7.2, 6.2, z + 21, brick, 3);
  walls(b, x - 7, 0, z + 20.8, x + 7, 6.2, z + 21, brick, 3);
  b.add(box(x - 5.5, 3.1, z - 5, 3, 6.2, 0.4), brick); b.add(box(x + 5.5, 3.1, z - 5, 3, 6.2, 0.4), brick); b.add(box(x, 5.6, z - 5, 8, 1.2, 0.4), brick); // the door frame
  for (let k = 0; k < 9; k++) b.add(box(x, 5.0 - k * 0.02, z - 4.9 + k * 0.01, 7.8, 0.1, 0.1), col("#9aa0a8")); // rolled-up door
  // the rack along the left wall: hooks, coats, boots below, helmets on top
  b.add(box(x - 6.6, 2.2, z + 9, 0.3, 0.12, 14), col("#4a4a50"));
  for (let k = 0; k < 12; k++) { const zz = z + 2.6 + k * 1.15;
    b.add(box(x - 6.55, 1.5, zz, 0.36, 1.3, 0.8), col("#5a4a32"));                                 // turnout coat
    for (const yy of [1.95, 1.05]) b.add(box(x - 6.35, yy, zz, 0.42, 0.07, 0.82), col("#d8d43a"));   // its reflective bands
    b.add(box(x - 6.45, 0.25, zz, 0.5, 0.5, 0.7), col("#1e1d22"));                                    // boots
    b.add(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.9, 1.2).translate(x - 6.45, 2.3, zz), col("#1e1d22")); // helmet
    b.add(cyl(0.34, 0.36, 0.03, 12).scale(1, 1, 1.3).translate(x - 6.45, 2.29, zz - 0.05), col("#2a2a2e"));
  }
};
/** a stone bridge tower with two pointed arches (granite), its top at y0 + h, centred on (x, z); the walkway passes
 *  through the arches along z */
export const bridgeTower = (b: Batch, x: number, z: number, h = 84, y0 = 0) => {
  const stone = phMat("granite", 1, 1, "#c9b9a0"), dark = col("#5a5048");
  const W2 = 40, D = 18, aw = 10, ah = 36;
  for (const s of [-1, 0, 1]) b.add(box(x + s * 15, y0 + h / 2, z, s === 0 ? 8 : 10, h, D), stone);
  b.add(box(x, y0 + h - 12, z, W2, 24, D), stone);
  for (const s of [-1, 1]) { // pointed arch heads above the openings
    const g = extrude([[-aw / 2, 0], [aw / 2, 0], [aw / 2, ah - 10], [0, ah], [-aw / 2, ah - 10]], -D / 2 - 0.02, D / 2 + 0.02); g.translate(x + s * 7.5, y0, z);
    b.add(g, dark);
  }
  b.add(box(x, y0 + h + 0.6, z, W2 + 1, 1.2, D + 1), col("#a89880"));
  for (const s of [-1, 1]) b.add(box(x + s * 7.5, y0 + h - 22, z, 7, 4, D + 0.2), col("#b8a890"));
};
/** a Newfoundland clapboard house: two storeys, a pitched roof (ridge along x), windows, a door (front faces -z) */
export const house = (b: Batch, x: number, z: number, w: number, d: number, c: string, seed: number) => {
  const h = 6.2, rh = 3.2, clap = phMat("clap", 1, 1, c), trim = col("#f4f2ec"), roofC = col(["#3a3a40", "#5a3a2a", "#2e3a4a"][seed % 3]);
  walls(b, x - w / 2, 0, z - d / 2, x + w / 2, h, z + d / 2, clap, 4, 0);
  const gable = extrude([[-d / 2, 0], [d / 2, 0], [0, rh]], -0.005, 0.005).rotateY(Math.PI / 2); // gable ends on the x sides (ridge along x)
  b.add(gable.clone().translate(x - w / 2, h, z), clap); b.add(gable.clone().translate(x + w / 2, h, z), clap);
  for (const s of [-1, 1]) { const g = box(0, 0, 0, w + 0.6, 0.16, Math.hypot(d / 2 + 0.3, rh) + 0.2); g.rotateX(s * Math.atan2(rh, d / 2)); g.translate(x, h + rh / 2, z + s * (d / 4)); b.add(g, roofC); }
  for (let k = 0; k < 3; k++) for (const yy of [1.6, 4.6]) { const wx = x - w / 2 + w * (k + 0.5) / 3; if (k === 1 && yy < 3) continue; b.add(box(wx, yy, z - d / 2 - 0.05, 1.0, 1.3, 0.1), trim); b.add(box(wx, yy, z - d / 2 - 0.1, 0.78, 1.08, 0.02), col("#2e3a4c")); }
  b.add(box(x, 1.1, z - d / 2 - 0.05, 1.1, 2.2, 0.1), trim); b.add(box(x, 1.05, z - d / 2 - 0.1, 0.9, 2.0, 0.02), col(["#7a2a2a", "#2a4a6a", "#3a5a3a"][seed % 3]));
  b.add(box(x, 0.12, z - d / 2 - 0.7, 2.2, 0.24, 1.2), col("#8a8278"));
};
/** a spruce: dark green cones on a trunk */
export const spruce = (b: Batch, x: number, z: number, h: number) => {
  b.add(cyl(0.18, 0.12, h * 0.3, 6).translate(x, h * 0.15, z), col("#5a4030"));
  for (let k = 0; k < 3; k++) b.add(new THREE.ConeGeometry(h * (0.28 - k * 0.07), h * 0.45, 9).toNonIndexed().translate(x, h * (0.38 + k * 0.2), z), col(["#2e5a3a", "#346440", "#3a6c46"][k]));
};
/** a broadleaf tree: trunk + a few overlapping canopy balls (c = canopy colour; blossom = white flowers) */
export const leafTree = (b: Batch, x: number, z: number, h: number, c = "#5a8a3e", seed = 0) => {
  b.add(cyl(0.22, 0.16, h * 0.5, 7).translate(x, h * 0.25, z), col("#5a4636"));
  for (let k = 0; k < 4; k++) { const a = k * 2.1 + seed, r = h * (0.22 + 0.06 * hash(k, seed));
    b.add(new THREE.IcosahedronGeometry(r, 1).toNonIndexed().translate(x + Math.cos(a) * h * 0.12, h * (0.62 + 0.1 * (k % 2)), z + Math.sin(a) * h * 0.12), col(k % 2 ? c : shadeHex(c, 0.88))); }
};
const shadeHex = (c: string, k: number) => { const n = parseInt(c.slice(1), 16), ch = (v: number) => Math.min(255, Math.round(v * k)).toString(16).padStart(2, "0"); return `#${ch((n >> 16) & 255)}${ch((n >> 8) & 255)}${ch(n & 255)}`; };
/** debris: a field of broken slabs and twisted beams round (x, z) within radius R (seeded) */
export const debrisField = (b: Batch, x: number, z: number, R: number, seed: number, n = 60) => {
  const conc = phMat("debris", 1, 1, "#a8a49c"), steel = col("#6a5a50");
  for (let i = 0; i < n; i++) {
    const a = hash(i, seed) * Math.PI * 2, r = R * Math.sqrt(hash(i, seed + 1)), px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
    const g = box(0, 0, 0, 1 + 3 * hash(i, seed + 2), 0.3 + 0.8 * hash(i, seed + 3), 1 + 2.5 * hash(i, seed + 4));
    g.rotateX((hash(i, seed + 5) - 0.5) * 0.8); g.rotateY(hash(i, seed + 6) * 3); g.rotateZ((hash(i, seed + 7) - 0.5) * 0.8); g.translate(px, 0.3 + 0.5 * hash(i, seed + 8), pz);
    b.add(g, i % 5 === 0 ? steel : conc);
  }
};
/** the Memorial pool, centre (x, z): a square void 60 m wide, water falling 9 m down every wall into a basin, a
 *  central square void; a bronze parapet round the top with rows of incised names */
export const MEM_W = 60;
export const memorialPool = (b: Batch, x: number, z: number, falls: THREE.Material) => {
  const hw = MEM_W / 2, drop = 9, inner = 9, granite = phMat("granite", 1, 1, "#4a4c52"), bronze = metal("#4a3e30", "#a08a60", 40), names = phMat("names", 1, 1, "#ffffff");
  for (const s of [-1, 1]) { // the waterfall walls (inside faces of the void; the falls material is double-sided)
    b.add(quad(V(x - hw, -drop, z + s * hw), V(x + hw, -drop, z + s * hw), V(x + hw, 0, z + s * hw), V(x - hw, 0, z + s * hw), MEM_W / 4, drop / 4), falls);
    b.add(quad(V(x + s * hw, -drop, z + hw), V(x + s * hw, -drop, z - hw), V(x + s * hw, 0, z - hw), V(x + s * hw, 0, z + hw), MEM_W / 4, drop / 4), falls);
  }
  b.add(box(x, -drop - 0.1, z, MEM_W, 0.2, MEM_W), col("#5a7084")); // the basin's water
  b.add(box(x, -drop - 3, z, 2 * inner, 0.2, 2 * inner), col("#0e1218")); // the central void (dark)
  for (const s of [-1, 1]) { b.add(box(x, -drop - 1.5, z + s * inner, 2 * inner, 3, 0.1), falls); b.add(box(x + s * inner, -drop - 1.5, z, 0.1, 3, 2 * inner), falls); }
  // parapet: a sloped bronze band round the void
  for (const s of [-1, 1]) for (const ax of [0, 1]) {
    const L = MEM_W + 2.4, cx = ax ? x + s * (hw + 0.7) : x, cz = ax ? z : z + s * (hw + 0.7);
    b.add(box(cx, 0.45, cz, ax ? 1.2 : L, 0.9, ax ? L : 1.2), granite);
    const g = box(0, 0, 0, ax ? 1.4 : L, 0.08, ax ? L : 1.4); if (ax) g.rotateZ(s * 0.22); else g.rotateX(-s * 0.22); g.translate(cx, 0.95, cz); b.add(g, bronze);
    const n = box(0, 0, 0, ax ? 1.2 : L - 0.4, 0.01, ax ? L - 0.4 : 1.2); if (ax) n.rotateZ(s * 0.22); else n.rotateX(-s * 0.22); n.translate(cx, 1.0, cz); b.add(n, names);
  }
};
/** One World Trade Center, centre (x, z): a 57 m podium, then eight triangular glass facets twisting a 61 m square at
 *  the bottom into a 45-degree-turned square at the 417 m roof, a parapet, and the spire to 541 m (1,776 ft) */
export const oneWTC = (b: Batch, x: number, z: number) => {
  const glass = phMat("glass", 1, 1, "#ffffff", THREE.DoubleSide), y0 = 57, y1 = 417, h0 = 30.5, a = 31.5;
  walls(b, x - h0, 0, z - h0, x + h0, y0, z + h0, phMat("modern", 1, 1, "#d8dce2"), 16, 0);
  const C = [[h0, h0], [-h0, h0], [-h0, -h0], [h0, -h0]], T = [[0, a], [-a, 0], [0, -a], [a, 0]];
  const tri = (p: number[][], ys: number[]) => {
    const g = new THREE.BufferGeometry(), P = p.map(([px, pz], i) => V(x + px, ys[i], z + pz));
    g.setFromPoints(P); g.computeVertexNormals();
    const span = Math.hypot(P[0].x - P[1].x, P[0].z - P[1].z) || Math.hypot(P[1].x - P[2].x, P[1].z - P[2].z);
    g.setAttribute("uv", new THREE.Float32BufferAttribute([0, ys[0] / 12, span / 12, ys[1] / 12, span / 24, ys[2] / 12], 2));
    b.add(g, glass);
  };
  for (let i = 0; i < 4; i++) {
    const c0 = C[i], c1 = C[(i + 1) % 4], t = T[i], t1 = T[(i + 1) % 4];
    tri([c0, t, c1].reverse(), [y0, y1, y0].reverse()); // the upward triangle on the base edge c0-c1, apex t
    tri([t, c1, t1].reverse(), [y1, y0, y1].reverse()); // the downward triangle between the two apexes, point at c1
  }
  b.add(plan(T.map(([px, pz]) => [x + px, z + pz] as [number, number]), y1, y1 + 4), col("#c8ccd2"));
  b.add(cyl(9, 9, 6, 16).translate(x, y1 + 7, z), col("#d8dce0"));
  b.add(cyl(1.6, 0.4, 118, 8).translate(x, y1 + 10 + 59, z), col("#e6e8ea"));
  for (const yy of [y1 + 40, y1 + 70, y1 + 100]) b.add(cyl(2.4, 2.4, 1.2, 10).translate(x, yy, z), col("#bfc4ca"));
};
export { unlit };
