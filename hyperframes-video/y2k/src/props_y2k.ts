// Props of "The Two Missing Digits" (our own low-poly models, Poly Haven CC0 textures and procedural tiles through
// assets.ts): a 1960s computer room (tape drives with turning reels, a lamp console, a keypunch, a line printer), a
// wood-panelled station wagon with a dashboard, office cubicles, wooden power poles and sagging wires, a supermarket
// with its trolleys, airstairs and an airport terminal, video-store shelves and a counter, slot machines, server racks.
// Everything is generic: no logos, no lettering. Local frames: front faces -z, origin at the ground.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal, V } from "./geo";
import { rod } from "./props";
import { hash } from "./props_ny";
import { phMat, litMat } from "./assets";

export const T = (x: number, y: number, z: number, yaw = 0) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0)), V(1, 1, 1));
const at = (M: THREE.Matrix4, x: number, y: number, z: number) => V(x, y, z).applyMatrix4(M);

// ---------------- the 1960s computer room ----------------
/** a tape drive cabinet 0.8 x 1.9 x 0.7: a reel window up top (the two reels are separate, turning groups: see reel()),
 *  vacuum-column slits and a row of buttons below. Returns the world centres of its two reels. */
export const tapeDrive = (b: Batch, M: THREE.Matrix4): THREE.Vector3[] => {
  const grey = col("#c9ccd0"), dk = col("#2a2e36"), blue = col("#6a7e98");
  b.add(box(0, 0.95, 0, 0.8, 1.9, 0.7), grey, M);
  b.add(box(0, 1.42, -0.352, 0.7, 0.72, 0.01), dk, M);                       // the reel window
  b.add(box(0, 1.9, 0, 0.82, 0.06, 0.72), blue, M);                           // top trim
  for (const x of [-0.17, 0.17]) b.add(box(x, 0.68, -0.352, 0.1, 0.62, 0.01), col("#3a3e48"), M); // vacuum columns
  b.add(box(0, 0.98, -0.355, 0.64, 0.1, 0.01), blue, M);
  for (let k = 0; k < 5; k++) b.add(box(-0.22 + k * 0.11, 0.98, -0.362, 0.06, 0.05, 0.01), unlit(["#f2f2e8", "#e8b83a", "#f2f2e8", "#d84a3a", "#7ad06a"][k], 1.1), M);
  b.add(box(0, 0.06, -0.33, 0.8, 0.12, 0.06), col("#3a3e48"), M);             // kick plate
  return [at(M, -0.17, 1.42, -0.37), at(M, 0.17, 1.42, -0.37)];
};
/** a tape reel (radius 0.15) facing -z at the origin: metal flange, brown tape pack, three dark windows (so it reads as
 *  turning) */
export const reel = (b: Batch) => {
  b.add(cyl(0.15, 0.15, 0.02, 20).rotateX(Math.PI / 2), metal("#b8bec6", "#ffffff", 40));
  b.add(cyl(0.11, 0.11, 0.024, 18).rotateX(Math.PI / 2), col("#5a3a26"));
  b.add(cyl(0.035, 0.035, 0.03, 10).rotateX(Math.PI / 2), col("#d8dce0"));
  for (let k = 0; k < 3; k++) { const a = (k * Math.PI * 2) / 3; b.add(box(Math.cos(a) * 0.07, Math.sin(a) * 0.07, -0.016, 0.045, 0.03, 0.004).rotateZ(a), col("#1e2026")); }
};
/** the operator's console: a long desk with a sloped panel of lamps (two lamp materials, so they can blink), switches */
export const console60 = (b: Batch, M: THREE.Matrix4, lampA: THREE.Material, lampB: THREE.Material) => {
  const grey = col("#c9ccd0"), blue = col("#5a6e88");
  b.add(box(0, 0.38, 0, 2.4, 0.76, 0.8), grey, M);
  b.add(box(0, 0.78, 0, 2.5, 0.04, 0.86), col("#e8e4da"), M);
  const pan = box(0, 0, 0, 2.3, 0.5, 0.06); pan.rotateX(-0.6); pan.translate(0, 1.0, 0.25); b.add(pan, blue, M);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 16; k++) {
    const g = box(-1.0 + k * 0.133, 0, 0, 0.05, 0.05, 0.02); g.translate(0, -0.15 + r * 0.1, -0.035); g.rotateX(-0.6); g.translate(0, 1.0, 0.25);
    b.add(g, (r * 16 + k) % 3 === 0 ? lampA : (r * 16 + k) % 3 === 1 ? lampB : unlit(hash(r, k) < 0.5 ? "#f2f2e8" : "#e8a03a", 0.9), M);
  }
  for (let k = 0; k < 10; k++) b.add(box(-0.9 + k * 0.2, 0.81, -0.3, 0.04, 0.04, 0.08), col("#2a2a30"), M); // switches
  b.add(box(0.7, 0.88, -0.1, 0.5, 0.16, 0.36), col("#8a9098"), M);           // the console typewriter
};
/** a keypunch (front -z): a grey desk, a sloped machine with a card hopper at the top right, a keyboard */
export const keypunch = (b: Batch, M: THREE.Matrix4) => {
  const gp = col("#b8c2ca"), dk = col("#5a6878");
  b.add(box(0, 0.36, 0, 1.3, 0.72, 0.7), gp, M);
  b.add(box(0, 0.74, 0, 1.36, 0.04, 0.74), col("#e8e4da"), M);
  b.add(box(0, 0.98, 0.12, 1.2, 0.44, 0.38), gp, M);
  b.add(box(0.4, 1.28, 0.1, 0.36, 0.18, 0.2), dk, M);                       // card hopper
  b.add(box(0.4, 1.38, 0.1, 0.2, 0.02, 0.09), col("#f2ead2"), M);           // cards in it
  b.add(box(-0.4, 1.28, 0.1, 0.36, 0.18, 0.2), dk, M);                      // stacker
  b.add(box(0, 1.02, -0.08, 1.1, 0.06, 0.02), col("#2a2e36"), M);           // the card track
  b.add(box(0, 0.8, -0.2, 0.6, 0.06, 0.24), dk, M);                         // keyboard
  for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) b.add(box(-0.24 + k * 0.06, 0.84, -0.28 + r * 0.06, 0.04, 0.02, 0.04), col("#e8e4da"), M);
};
/** a line printer: a big box with a lid, a stack of fan-fold paper spilling out of the back */
export const linePrinter = (b: Batch, M: THREE.Matrix4) => {
  b.add(box(0, 0.55, 0, 1.4, 1.1, 0.8), col("#c9ccd0"), M);
  b.add(box(0, 1.15, 0.05, 1.42, 0.1, 0.7), col("#6a7e98"), M);
  b.add(box(0, 1.0, -0.405, 1.1, 0.12, 0.01), col("#2a2e36"), M);
  for (let k = 0; k < 6; k++) b.add(box(0, 0.06 + k * 0.05, 0.75, 1.0, 0.04, 0.38), col(k % 2 ? "#e8f0e0" : "#f4f4ec"), M);
  b.add(box(0, 0.7, 0.45, 1.0, 0.9, 0.02).rotateX(0.35), col("#eef2e6"), M);
};

// ---------------- the station wagon ----------------
/** a late-1970s station wagon (local nose -z, 5.4 m long): cream body, wood-grain side panels, chrome bumpers, roof rack,
 *  open windows (pillars only) and an interior with bench seats, a dashboard and a steering wheel on the driver's side
 *  (local -x: the car's left when it faces -z). Returns the world point of the odometer (the instrument cluster). */
export const wagon = (b: Batch, M: THREE.Matrix4) => {
  const body = metal("#e8dcc0", "#8a8a8a", 40), wood = phMat("wood", 1, 1, "#9a6438"), trim = col("#e2cc94"), chrome = metal("#d8dce0", "#ffffff", 60);
  const k = col("#1e1d22"), vinyl = col("#b8865a"), dash = col("#4a3a30");
  b.add(box(0, 0.62, 0, 1.95, 0.56, 5.4), body, M);
  for (const s of [-1, 1]) { b.add(box(s * 0.985, 0.62, 0.3, 0.02, 0.4, 3.9), wood, M); b.add(box(s * 0.99, 0.84, 0.3, 0.025, 0.04, 3.9), trim, M); b.add(box(s * 0.99, 0.42, 0.3, 0.025, 0.04, 3.9), trim, M); }
  b.add(box(0, 0.92, -2.15, 1.9, 0.04, 1.1), body, M);                        // the hood
  b.add(box(0, 1.46, 0.75, 1.82, 0.06, 3.3), body, M);                        // the roof
  for (const z of [-0.9, 0.0, 1.05, 2.38]) for (const s of [-1, 1]) b.add(box(s * 0.88, 1.18, z, 0.07, 0.56, 0.08), body, M); // pillars
  b.add(box(0, 1.18, -0.92, 1.76, 0.5, 0.03), new THREE.MeshBasicMaterial({ color: "#a8c4d8", transparent: true, opacity: 0.18, depthWrite: false }), M); // the windscreen (faint)
  for (const s of [-1, 1]) b.add(box(s * 0.7, 1.52, 0.75, 0.04, 0.04, 2.8), chrome, M);
  for (let k2 = 0; k2 < 4; k2++) b.add(box(0, 1.52, -0.3 + k2 * 0.7, 1.4, 0.03, 0.04), chrome, M);
  b.add(box(0, 0.46, -2.73, 2.0, 0.14, 0.1), chrome, M); b.add(box(0, 0.46, 2.73, 2.0, 0.14, 0.1), chrome, M);
  b.add(box(0, 0.66, -2.71, 1.5, 0.22, 0.02), col("#3a3a40"), M);             // grille
  for (const s of [-1, 1]) { b.add(box(s * 0.72, 0.68, -2.715, 0.24, 0.18, 0.02), unlit("#f4f0dc", 1.0), M); b.add(box(s * 0.78, 0.68, 2.715, 0.2, 0.22, 0.02), unlit("#c8302a", 0.9), M); }
  for (const [sx, sz] of [[-1, -1.6], [1, -1.6], [-1, 1.7], [1, 1.7]]) { b.add(cyl(0.34, 0.34, 0.24, 14).rotateZ(Math.PI / 2).translate(sx * 0.9, 0.34, sz), k, M); b.add(cyl(0.16, 0.16, 0.25, 10).rotateZ(Math.PI / 2).translate(sx * 0.9, 0.34, sz), chrome, M); }
  // inside
  b.add(box(0, 0.62, 0.3, 1.8, 0.06, 4.0), col("#5a4636"), M);               // floor
  for (const z of [0.2, 1.3]) { b.add(box(0, 0.78, z, 1.7, 0.2, 0.55), vinyl, M); b.add(box(0, 1.02, z + 0.3, 1.7, 0.5, 0.12), vinyl, M); }
  b.add(box(0, 0.98, -0.72, 1.8, 0.22, 0.32), dash, M);                       // dashboard
  b.add(box(-0.42, 1.04, -0.56, 0.5, 0.16, 0.02), col("#16141a"), M);         // instrument cluster
  const wh = new THREE.TorusGeometry(0.19, 0.025, 6, 18).toNonIndexed(); wh.rotateX(-0.5); wh.translate(-0.42, 1.0, -0.42); b.add(wh, col("#2a2420"), M);
  b.add(box(-0.42, 0.98, -0.5, 0.04, 0.04, 0.2).rotateX(-0.5), col("#2a2420"), M);
  return at(M, -0.42, 1.04, -0.538);
};

// ---------------- the 1999 office ----------------
/** a two-desk cubicle facing -z: fabric partitions 1.4 m tall on three sides, a desk, a beige computer (screen material
 *  per desk), a chair, a stack of paper. Returns the world centre of the screen. */
export const cubicle = (b: Batch, M: THREE.Matrix4, screen: THREE.Material, seed: number, walls = true) => {
  const fab = col(["#8a96a8", "#9aa0a0", "#8a8ea8"][seed % 3]), rim = col("#5a5e66"), lam = col("#d8d0bc"), beige = col("#d8d0bc");
  if (walls) {
    b.add(box(0, 0.7, 1.0, 2.0, 1.4, 0.06), fab, M); for (const s of [-1, 1]) b.add(box(s * 1.0, 0.7, 0.3, 0.06, 1.4, 1.4), fab, M);
    b.add(box(0, 1.41, 1.0, 2.02, 0.03, 0.08), rim, M); for (const s of [-1, 1]) b.add(box(s * 1.0, 1.41, 0.3, 0.08, 0.03, 1.42), rim, M);
  }
  b.add(box(0, 0.74, 0.62, 1.9, 0.04, 0.7), lam, M); b.add(box(0.85, 0.37, 0.62, 0.04, 0.74, 0.68), lam, M);
  b.add(box(0.3, 0.82, 0.7, 0.42, 0.12, 0.4), beige, M);                      // desktop case
  b.add(box(0.3, 1.14, 0.74, 0.58, 0.5, 0.44), beige, M); b.add(box(0.3, 1.12, 1.0, 0.4, 0.34, 0.2), beige, M); // a big CRT
  b.add(box(0.3, 1.15, 0.515, 0.5, 0.38, 0.01), screen, M);
  b.add(box(0.3, 0.77, 0.34, 0.44, 0.03, 0.16), beige, M);
  b.add(box(-0.5, 0.79, 0.62, 0.3, 0.06, 0.38), col("#f4f4ec"), M);           // paper
  b.add(box(-0.45, 0.81, 0.85, 0.08, 0.12, 0.08), col(["#c8302a", "#2a5aa8", "#e8b83a"][seed % 3]), M); // a mug
  b.add(box(-0.55, 0.46, 0.0, 0.48, 0.07, 0.46), col("#3a3c44"), M); b.add(box(-0.55, 0.78, 0.2, 0.46, 0.56, 0.07), col("#3a3c44"), M); // the chair, pushed aside
  b.add(cyl(0.025, 0.025, 0.42, 6).translate(-0.55, 0.21, 0), col("#2a2a30"), M);
  return at(M, 0.3, 1.15, 0.508);
};

// ---------------- power lines ----------------
/** a wooden utility pole with a crossarm and three insulators; returns the three wire attachment points (world) */
export const pole = (b: Batch, x: number, z: number, h = 9.5, yaw = 0): THREE.Vector3[] => {
  const M = T(x, 0, z, yaw), wood = col("#6a4e36");
  b.add(cyl(0.13, 0.11, h, 8).translate(0, h / 2, 0), wood, M);
  b.add(box(0, h - 0.6, 0, 2.2, 0.12, 0.12), wood, M);
  const pts: THREE.Vector3[] = [];
  for (const dx of [-0.95, 0, 0.95]) { b.add(cyl(0.05, 0.04, 0.16, 6).translate(dx, h - 0.46, 0), col("#4a5a3a"), M); pts.push(at(M, dx, h - 0.38, 0)); }
  b.add(cyl(0.22, 0.22, 0.6, 10).translate(0.45, h - 1.6, 0.25), col("#8a8e94"), M); // a transformer can
  return pts;
};
/** a sagging wire from a to b (catenary-ish, n segments) */
export const wire = (b: Batch, a: THREE.Vector3, c: THREE.Vector3, sag = 0.7, n = 10) => {
  const m = col("#1e1d22");
  let prev = a.clone();
  for (let k = 1; k <= n; k++) { const u = k / n, p = a.clone().lerp(c, u); p.y -= sag * 4 * u * (1 - u); b.add(rod(prev, p, 0.012, 4), m); prev = p; }
};

// ---------------- the supermarket ----------------
/** a big-box supermarket, front -z, w wide: rendered walls, a red canopy band over a run of glass (the lit aisles behind),
 *  a blank sign panel of coloured stripes (no words), a flat roof with rooftop units */
export const supermarket = (b: Batch, M: THREE.Matrix4, w = 60) => {
  const wall = phMat("stucco", 1, 1, "#e6dccc"), d = 40, h = 8;
  b.add(box(0, h / 2, d / 2, w, h, d, 6), wall, M);
  b.add(box(0, h + 0.3, d / 2, w + 0.4, 0.6, d + 0.4), col("#b8b0a2"), M);
  b.add(box(0, 2.0, -0.04, w * 0.6, 3.6, 0.04), litMat("aisle", 0.95), M);   // the glass front
  for (let k = 0; k <= 12; k++) b.add(box(-w * 0.3 + (k * w * 0.6) / 12, 2.0, -0.08, 0.1, 3.6, 0.08), col("#8a9098"), M);
  b.add(box(0, 4.2, -1.6, w * 0.64, 0.5, 3.4), col("#c8302a"), M);           // canopy
  b.add(box(0, 3.92, -1.6, w * 0.64, 0.06, 3.4, 0, true), col("#e8e2d6"), M);
  for (let k = 0; k <= 8; k++) b.add(box(-w * 0.31 + (k * w * 0.62) / 8, 1.96, -3.1, 0.2, 3.92, 0.2), col("#e8e2d6"), M);
  b.add(box(0, 6.2, -0.1, 18, 2.6, 0.2), col("#f4f2ec"), M);                 // sign panel: plain, one colour, no words
  b.add(box(0, 6.2, -0.21, 17, 2.1, 0.04), col("#2a8a7a"), M);
  for (let k = 0; k < 5; k++) b.add(box(-w * 0.35 + k * 9, h + 1.0, 14 + hash(k, 2) * 10, 3, 1.4, 2.4), col("#9aa0a8"), M);
  b.add(box(0, 0.08, -2.0, w * 0.64, 0.16, 4.2), phMat("pave", 1, 1, "#d2cec4"), M);
};
/** a shopping trolley (front -z: the basket ahead of the handle at local z = +0.5), 1 m long, wire basket as frame bars */
export const trolley = (b: Batch, M = new THREE.Matrix4()) => {
  const st = metal("#c8ccd2", "#ffffff", 50), red = col("#c8302a");
  const x0 = -0.28, x1 = 0.28, z0 = -0.5, z1 = 0.4, y0 = 0.42, y1 = 0.92;
  for (const y of [y0, (y0 + y1) / 2, y1]) { b.add(box(0, y, z0, x1 - x0, 0.02, 0.02), st, M); b.add(box(0, y, z1, x1 - x0, 0.02, 0.02), st, M); for (const x of [x0, x1]) b.add(box(x, y, (z0 + z1) / 2, 0.02, 0.02, z1 - z0), st, M); }
  for (const x of [x0, x1]) for (const z of [z0, z1]) b.add(box(x, (y0 + y1) / 2, z, 0.02, y1 - y0, 0.02), st, M);
  for (let k = 1; k < 6; k++) { b.add(box(x0 + (k * (x1 - x0)) / 6, (y0 + y1) / 2, z0, 0.012, y1 - y0, 0.012), st, M); b.add(box(x0, (y0 + y1) / 2, z0 + (k * (z1 - z0)) / 6, 0.012, y1 - y0, 0.012), st, M); b.add(box(x1, (y0 + y1) / 2, z0 + (k * (z1 - z0)) / 6, 0.012, y1 - y0, 0.012), st, M); }
  b.add(box(0, y0, (z0 + z1) / 2, x1 - x0, 0.02, z1 - z0), st, M);
  b.add(box(0, 1.0, z1 + 0.12, 0.62, 0.05, 0.05), red, M);                    // the handle
  for (const x of [x0, x1]) b.add(box(x, 0.96, z1 + 0.06, 0.02, 0.1, 0.14), st, M);
  for (const x of [x0 + 0.04, x1 - 0.04]) for (const z of [z0 + 0.05, z1 - 0.02]) { b.add(box(x, 0.24, z, 0.02, 0.36, 0.02), st, M); b.add(cyl(0.06, 0.06, 0.04, 8).rotateZ(Math.PI / 2).translate(x, 0.06, z), col("#2a2a30"), M); }
  b.add(box(0, 0.16, (z0 + z1) / 2, 0.5, 0.02, 0.8), st, M);                  // the bottom rack
};
/** the trolley's load: gallon jugs of water and stacked tins, plus a case of water on the bottom rack */
export const trolleyLoad = (b: Batch, M = new THREE.Matrix4()) => {
  const jug = new THREE.MeshLambertMaterial({ color: "#b8d8f0", transparent: true, opacity: 0.85 }), cap = col("#2a5aa8");
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const x = -0.14 + i * 0.28, z = -0.36 + j * 0.27;
    b.add(box(x, 0.6, z, 0.2, 0.3, 0.2), jug, M); b.add(cyl(0.035, 0.035, 0.05, 8).translate(x, 0.78, z), cap, M); }
  for (let k = 0; k < 7; k++) b.add(cyl(0.05, 0.05, 0.11, 10).translate(-0.18 + (k % 4) * 0.12, 0.84 + Math.floor(k / 4) * 0.11, -0.3 + (k % 2) * 0.08), col(["#c8302a", "#e8b83a", "#3a8a4a", "#c8c8c8"][k % 4]), M);
  b.add(box(0, 0.26, -0.05, 0.42, 0.18, 0.5), col("#4a88c8"), M);
};

// ---------------- the airport ----------------
/** wheeled airstairs (front -z = the foot): n steps rising toward +z, side rails, a top platform, a small truck base */
export const airstairs = (b: Batch, M: THREE.Matrix4, n: number, rise = 0.18, run = 0.28, w = 1.2) => {
  const st = col("#d8dce0"), yel = col("#e8b82a"), dk = col("#3a3e46");
  for (let k = 0; k < n; k++) b.add(box(0, (k + 1) * rise - 0.03, k * run + run / 2, w, 0.06, run), st, M);
  const H = n * rise, L = n * run;
  for (const s of [-1, 1]) {
    const side = box(0, 0, 0, 0.06, 0.3, Math.hypot(H, L)); side.rotateX(-Math.atan2(H, L)); side.translate(s * (w / 2 + 0.03), H / 2, L / 2); b.add(side, yel, M);
    const rail = box(0, 0, 0, 0.04, 0.04, Math.hypot(H, L)); rail.rotateX(-Math.atan2(H, L)); rail.translate(s * (w / 2 + 0.03), H / 2 + 0.95, L / 2); b.add(rail, yel, M);
    for (let k = 0; k <= 4; k++) b.add(box(s * (w / 2 + 0.03), (k / 4) * H + 0.48, (k / 4) * L, 0.04, 0.95, 0.04), yel, M);
  }
  b.add(box(0, H, L + 0.6, w + 0.2, 0.08, 1.2), st, M);
  for (const f of [0.3, 0.6, 0.92]) { const top = f * H - 0.12; b.add(box(0, (0.8 + top) / 2, f * L, w * 0.6, top - 0.8, 0.18), dk, M); } // the support posts under the treads
  b.add(box(0, 0.5, L * 0.5, 1.8, 0.6, L + 1.2), yel, M);                      // the truck base
  for (const [sx, sz] of [[-1, 0.4], [1, 0.4], [-1, L], [1, L]]) b.add(cyl(0.32, 0.32, 0.24, 12).rotateZ(Math.PI / 2).translate(sx * 0.9, 0.32, sz), col("#1e1d22"), M);
};
/** an airport terminal (front -z): a long low box with a glass curtain wall, a control tower at one end */
export const terminal = (b: Batch, M: THREE.Matrix4, w = 180) => {
  b.add(box(0, 7, 15, w, 14, 30, 8), phMat("concrete", 1, 1, "#c8c4bc"), M);
  b.add(box(0, 7, -0.06, w * 0.96, 10, 0.06), litMat("win", 0.9), M);
  b.add(box(0, 14.4, 15, w + 2, 0.8, 32), col("#8a8e94"), M);
  b.add(cyl(3, 3.4, 34, 12).translate(w * 0.4, 17, 10), phMat("concrete", 1, 1, "#d8d4cc"), M);
  b.add(cyl(5.4, 4.6, 4, 12).translate(w * 0.4, 36, 10), litMat("win", 1.1), M);
  b.add(cyl(5.8, 5.8, 0.6, 12).translate(w * 0.4, 38.3, 10), col("#8a8e94"), M);
};

// ---------------- the video store ----------------
/** a wall of tape shelves (front -z), w wide, 2.2 m tall, a header band (colour only) */
export const tapeWall = (b: Batch, M: THREE.Matrix4, w: number) => {
  b.add(box(0, 1.1, 0.15, w, 2.2, 0.3), col("#8a6a4a"), M);
  b.add(box(0, 1.1, -0.01, w - 0.1, 2.1, 0.02), phMat("tapes", w / 4, 1), M);
  b.add(box(0, 2.35, 0.1, w, 0.3, 0.2), col("#2a4a9a"), M);
};
/** a freestanding double-sided tape rack (along z), 1.6 m tall */
export const tapeRack = (b: Batch, M: THREE.Matrix4, L: number) => {
  b.add(box(0, 0.8, 0, 0.5, 1.6, L), col("#8a6a4a"), M);
  for (const s of [-1, 1]) b.add(box(s * 0.26, 0.82, 0, 0.02, 1.5, L - 0.1).rotateY(0), phMat("tapes", L / 4, 0.75), M);
  b.add(box(0, 1.62, 0, 0.56, 0.04, L + 0.06), col("#c83a32"), M);
};
/** the rental counter (front -z, the customer's side), 3 m long, a register with a small receipt printer on top */
export const counter = (b: Batch, M: THREE.Matrix4, L = 3) => {
  b.add(box(0, 0.5, 0, L, 1.0, 0.7), col("#2a4a9a"), M);
  b.add(box(0, 1.02, 0, L + 0.1, 0.05, 0.8), col("#e8e2d2"), M);
  b.add(box(-0.6, 1.16, 0.1, 0.42, 0.22, 0.36), col("#d8d0bc"), M);          // the register
  b.add(box(-0.6, 1.33, 0.18, 0.36, 0.14, 0.04).rotateX(-0.3), col("#1e3a2a"), M);
  b.add(box(-0.32, 1.12, 0.0, 0.14, 0.14, 0.16), col("#c8c4b8"), M);         // the receipt printer
  b.add(box(0.6, 1.08, 0.05, 0.6, 0.08, 0.3), col("#3a3a40"), M);            // the rewinder
};

// ---------------- the slot hall ----------------
/** a slot machine (front -z): cabinet, the reel screen (its material switches to dark when it stops), a lit topper, a
 *  button deck, a coin tray; a round stool in front */
export const slotMachine = (b: Batch, M: THREE.Matrix4, screen: THREE.Material, top: THREE.Material) => {
  const cab = col("#2a2a34"), gold = metal("#d8b04a", "#ffffff", 60);
  b.add(box(0, 0.75, 0, 0.66, 1.5, 0.6), cab, M);
  b.add(box(0, 1.18, -0.322, 0.5, 0.42, 0.01), screen, M);                  // the reel window (in front of the gold frame: no z-fight)
  b.add(box(0, 1.18, -0.31, 0.56, 0.48, 0.005), gold, M);
  b.add(box(0, 1.72, 0.0, 0.62, 0.36, 0.5), top, M);
  b.add(box(0, 0.86, -0.38, 0.6, 0.06, 0.2).rotateX(0.25), col("#3a3a44"), M);
  for (let k = 0; k < 4; k++) b.add(box(-0.2 + k * 0.13, 0.9, -0.42, 0.08, 0.03, 0.05), unlit(["#e8302a", "#f2c43a", "#3ac84a", "#3a7ad8"][k], 1.1), M);
  b.add(box(0, 0.5, -0.33, 0.46, 0.1, 0.1), gold, M);
  b.add(cyl(0.2, 0.2, 0.08, 12).translate(0, 0.66, -0.75), col("#a8202a"), M); b.add(cyl(0.03, 0.03, 0.62, 6).translate(0, 0.31, -0.75), gold, M);
  b.add(cyl(0.18, 0.18, 0.03, 10).translate(0, 0.015, -0.75), gold, M);
};

// ---------------- the server room ----------------
/** a server rack 0.6 x 2.1 x 1.0 (front -z) with the rack-front tile and rows of LEDs in the given materials */
export const serverRack = (b: Batch, M: THREE.Matrix4, leds: THREE.Material[], seed: number) => {
  b.add(box(0, 1.05, 0, 0.6, 2.1, 1.0), col("#1a1c22"), M);
  b.add(box(0, 1.05, -0.505, 0.58, 2.05, 0.01), litMat("rack", 0.9), M);
  for (let u = 0; u < 12; u++) for (let k = 0; k < 3; k++) if (hash(seed * 12 + u, k) < 0.7)
    b.add(box(0.12 + k * 0.05, 0.12 + u * 0.168, -0.512, 0.022, 0.016, 0.004), leds[Math.floor(hash(seed + k, u * 3) * leds.length)], M);
};
