// Props for "How America Walked to the Moon", each modelled from period references (dimensions from NASA fact sheets,
// not from any film): the Mercury-Redstone and its service gantry, the Saturn V (110.6 m) on its mobile launcher with the
// red launch umbilical tower, a Saturn IB pad at night, the Statue of Liberty (93 m with pedestal) for scale, the
// Capitol, a rocket plant hangar with a stage on its dolly, 1960s rooms (mainframes, rope-memory looms, sewing tables),
// a crew building and its van, a TV shop, the lunar module, the rover, craters. Front of every building = local +z.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal } from "./geo";
import { m4, frustum4 } from "./props";
import { phMat } from "./assets";

export const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const WHITE = () => col("#f4f4f0"), BLACK = () => col("#24252a"), RED = () => col("#c8352c");
/** a cylinder sector (theta from a0, length da), for painted stage patterns */
const sector = (r: number, h: number, a0: number, da: number, seg = 6) => new THREE.CylinderGeometry(r, r, h, seg, 1, true, a0, da).toNonIndexed();
/** a thin box between two points */
const strut = (a: THREE.Vector3, b: THREE.Vector3, t: number) => {
  const d = b.clone().sub(a), L = d.length(), g = new THREE.BoxGeometry(t, L, t).toNonIndexed();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
};
const V3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** red steel lattice tower: square footprint w, height h, levels every dy (corner posts, rings, X braces) */
export const lattice = (b: Batch, M: THREE.Matrix4, w: number, h: number, dy = 6, t = 0.5, c = "#c8352c") => {
  const m = col(c), hw = w / 2;
  for (const [x, z] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) b.add(box(x, h / 2, z, t * 1.4, h, t * 1.4), m, M);
  for (let y = 0; y <= h; y += dy) {
    for (const s of [-1, 1]) { b.add(box(0, y, s * hw, w, t, t), m, M); b.add(box(s * hw, y, 0, t, t, w), m, M); }
    if (y + dy > h) break;
    for (const s of [-1, 1]) {
      b.add(strut(V3(-hw, y, s * hw), V3(hw, y + dy, s * hw), t * 0.7), m, M); b.add(strut(V3(hw, y, s * hw), V3(-hw, y + dy, s * hw), t * 0.7), m, M);
      b.add(strut(V3(s * hw, y, -hw), V3(s * hw, y + dy, hw), t * 0.7), m, M); b.add(strut(V3(s * hw, y, hw), V3(s * hw, y + dy, -hw), t * 0.7), m, M);
    }
  }
};

/** Mercury-Redstone (25.4 m, 1.78 m wide) on its launch stand, the black Mercury capsule and the red escape tower */
export const redstone = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z);
  b.add(box(0, 1.0, 0, 4.2, 2.0, 4.2), col("#8d949c"), M); // launch stand
  for (const s of [-1, 1]) b.add(box(s * 1.6, 2.4, 0, 0.4, 1.2, 3.6), col("#6a7078"), M);
  b.add(cyl(0.89, 0.89, 17.7, 20).translate(0, 2.0 + 8.85, 0), WHITE(), M);
  for (let k = 0; k < 4; k++) b.add(sector(0.9, 4.0, (k * Math.PI) / 2, Math.PI / 4).translate(0, 4.2, 0), BLACK(), M); // roll pattern
  b.add(cyl(0.9, 0.9, 0.5, 20).translate(0, 13.2, 0), BLACK(), M);
  for (let k = 0; k < 4; k++) b.add(box(0, 2.8, 0, 0.1, 1.6, 3.2).rotateY((k * Math.PI) / 2 + Math.PI / 4), BLACK(), M); // fins
  b.add(cyl(0.89, 0.95, 1.6, 20).translate(0, 20.5, 0), col("#d9dce0"), M); // adapter
  b.add(cyl(0.95, 0.4, 2.9, 20).translate(0, 22.75, 0), BLACK(), M); // capsule
  b.add(cyl(0.4, 0.4, 0.6, 16).translate(0, 24.5, 0), BLACK(), M);
  const t = new THREE.Matrix4().multiplyMatrices(M, m4(0, 24.8, 0));
  lattice(b, t, 0.7, 4.6, 1.15, 0.08, "#d8452e");
  b.add(cyl(0.18, 0.18, 0.9, 10).translate(0, 29.8, 0), col("#d8452e"), M);
};
/** the 1961 service gantry beside the Redstone */
export const gantry = (b: Batch, x: number, y: number, z: number, h = 30) => {
  const M = m4(x, y, z);
  lattice(b, M, 6, h, 3.5, 0.32, "#c84a32");
  for (let y2 = 6; y2 < h; y2 += 7) b.add(box(-4.2, y2, 0, 3, 0.25, 3.4), col("#8d949c"), M); // work platforms toward the rocket
};

/** Saturn V (110.6 m) standing on a base at y: S-IC with its roll pattern and four finned engine fairings, S-II, S-IVB,
 *  the instrument unit, the lunar module adapter, service module, command module and the red escape tower */
export const saturnV = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z), W = WHITE(), K = BLACK(), R = 5.05;
  for (let k = 0; k < 5; k++) { const [ex, ez] = k === 4 ? [0, 0] : [Math.cos((k * Math.PI) / 2 + Math.PI / 4) * 3.0, Math.sin((k * Math.PI) / 2 + Math.PI / 4) * 3.0];
    b.add(cyl(1.85, 0.7, 5.6, 16).translate(ex, -2.2, ez), col("#3a3c42"), M); } // F-1 bells
  b.add(cyl(R, R, 42, 32).translate(0, 21, 0), W, M); // S-IC
  for (let k = 0; k < 4; k++) {
    b.add(sector(R + 0.03, 12, (k * Math.PI) / 2, Math.PI / 4).translate(0, 7, 0), K, M); // lower black panels
    b.add(sector(R + 0.03, 4, (k * Math.PI) / 2 + Math.PI / 4, Math.PI / 4).translate(0, 27, 0), K, M); // intertank band
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    b.add(cyl(1.2, 1.6, 7, 12).translate(Math.cos(a) * (R + 0.6), 3.5, Math.sin(a) * (R + 0.6)), W, M); // engine fairing
    b.add(box(0, 0, 0, 0.25, 6, 3.4).translate(R + 2.2, 2.2, 0).rotateY(-a), W, M); // fin
  }
  b.add(cyl(R, R, 4, 32).translate(0, 44, 0), K, M); // interstage
  b.add(cyl(R, R, 21, 32).translate(0, 56.5, 0), W, M); // S-II
  b.add(cyl(R, 3.3, 6, 32).translate(0, 70, 0), W, M); // taper to the S-IVB
  b.add(cyl(3.3, 3.3, 17.8, 28).translate(0, 81.9, 0), W, M); // S-IVB
  for (let k = 0; k < 4; k++) b.add(sector(3.33, 5, (k * Math.PI) / 2, Math.PI / 4).translate(0, 75.5, 0), K, M);
  b.add(cyl(3.32, 3.32, 0.9, 28).translate(0, 91.25, 0), col("#9aa0a8"), M); // instrument unit
  b.add(cyl(3.3, 1.95, 8.5, 28).translate(0, 95.95, 0), W, M); // LM adapter
  b.add(cyl(1.95, 1.95, 4.0, 24).translate(0, 102.2, 0), metal("#d9dce0"), M); // service module (fairing)
  b.add(cyl(1.95, 0.4, 3.3, 24).translate(0, 105.85, 0), metal("#e6e8ec"), M); // command module + boost cover
  const t = new THREE.Matrix4().multiplyMatrices(M, m4(0, 107.5, 0));
  lattice(b, t, 0.9, 4.0, 1.0, 0.1, "#d8452e");
  b.add(cyl(0.45, 0.45, 4.2, 12).translate(0, 113.6, 0), col("#d8452e"), M); // escape motor
  b.add(cyl(0.45, 0.05, 1.2, 12).translate(0, 116.3, 0), col("#d8452e"), M);
};
/** the mobile launcher: grey platform (49 x 41 x 7.6 m) and the red 120 m launch umbilical tower with swing arms */
export const launcher = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z);
  b.add(box(0, 3.8, 0, 49, 7.6, 41, 4), phMat("concrete", 1, 1, "#b4b8c0"), M);
  for (const s of [-1, 1]) for (const r of [-1, 1]) b.add(box(s * 20, -0.5, r * 15, 6, 1.2, 6), col("#5a5e66"), M); // pedestals
  const tM = new THREE.Matrix4().multiplyMatrices(M, m4(17, 7.6, 0));
  lattice(b, tM, 12, 120, 6, 0.55);
  b.add(box(17, 128, 0, 6, 1.4, 30), RED(), M); // hammerhead crane
  for (const yy of [24, 36, 48, 60, 72, 84, 96, 104]) b.add(box(11, 7.6 + yy, 0, 10, 1.0, 1.4), RED(), M); // swing arms to the rocket
};
/** Saturn IB on its pedestal (68 m), lit for night: the 1967 pad */
export const saturnIB = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z), W = WHITE(), K = BLACK();
  b.add(box(0, 6, 0, 10, 12, 10), phMat("concrete", 1, 1, "#a8acb4"), M); // pedestal
  b.add(cyl(3.3, 3.3, 25, 24).translate(0, 24.5, 0), W, M);
  for (let k = 0; k < 8; k++) b.add(sector(3.33, 25, (k * Math.PI) / 4, Math.PI / 8).translate(0, 24.5, 0), K, M); // the eight-tank stripes
  b.add(cyl(3.3, 3.3, 18, 24).translate(0, 46, 0), W, M);
  b.add(cyl(3.3, 1.95, 8.5, 24).translate(0, 59.3, 0), W, M);
  b.add(cyl(1.95, 0.4, 6, 20).translate(0, 66.5, 0), metal("#d9dce0"), M);
};

/** the Statue of Liberty for scale (93 m with pedestal): granite pedestal, copper-green robe, raised torch, tablet, crown */
export const liberty = (b: Batch, x: number, y: number, z: number, yaw = 0) => {
  const M = m4(x, y, z, yaw), G = phMat("concrete", 1, 1, "#ddd6ca"), C = col("#88c4ad"), C2 = col("#74b29a");
  b.add(box(0, 6, 0, 40, 12, 40, 6), G, M); // star-fort base, simplified
  b.add(frustum4(26, 20, 27).translate(0, 12, 0), G, M); // pedestal
  b.add(box(0, 40, 0, 21, 2.4, 21, 3), G, M);
  b.add(cyl(6.2, 4.4, 24, 18).translate(0, 53, 0), C, M); // robe
  b.add(cyl(4.4, 3.2, 8, 18).translate(0, 69, 0), C2, M); // shoulders
  b.add(cyl(1.2, 1.0, 3, 12).translate(0, 74.2, 0), C, M); // neck
  b.add(new THREE.SphereGeometry(3.0, 16, 12).toNonIndexed().translate(0, 77.6, 0.4), C, M); // head
  for (let k = 0; k < 7; k++) { const a = -1.2 + (k * 2.4) / 6; b.add(new THREE.ConeGeometry(0.5, 3.4, 6).toNonIndexed().translate(0, 1.7, 0).rotateZ(-a).translate(Math.sin(a) * 2.6, 79.6 + Math.cos(a) * 1.6, 0.6), C2, M); }
  b.add(cyl(1.3, 1.0, 13, 12).rotateZ(-0.18).translate(4.5, 77, 0), C, M); // raised right arm
  b.add(cyl(1.4, 0.8, 3, 12).translate(5.7, 85, 0), col("#c9a24a"), M); // torch cup
  b.add(new THREE.ConeGeometry(1.4, 3.6, 10).toNonIndexed().translate(5.7, 88.3, 0), unlit("#ffc94a", 1.05), M); // flame (gilded)
  b.add(box(0, 0, 0, 1.2, 8, 4.2).rotateZ(0.12).translate(-4.6, 62, 2.0), C2, M); // tablet
};

/** the Capitol (simplified): central block with a columned portico, wings, the drum, the dome and its lantern */
export const capitol = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), S = phMat("stucco", 1, 1, "#f6f3ec"), C = col("#f2efe8");
  b.add(box(0, 12, 0, 80, 24, 44, 4), S, M);
  for (const s of [-1, 1]) b.add(box(s * 95, 10, -4, 110, 20, 40, 4), S, M);
  b.add(box(0, 2, 30, 50, 4, 16, 3), S, M); // steps base
  for (let k = 0; k < 10; k++) b.add(cyl(1.0, 1.0, 16, 12).translate(-20 + k * 4.45, 12, 30), C, M);
  b.add(box(0, 21, 30, 46, 2.5, 4), C, M);
  { const g = new THREE.BufferGeometry(), pts = [-24, 22.2, 32, 24, 22.2, 32, 0, 30, 32]; g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3)); g.computeVertexNormals(); b.add(g, C, M); } // pediment
  for (let k = 0; k < 6; k++) for (let w = 0; w < 4; w++) for (const s of [-1, 1]) b.add(box(s * (50 + k * 14), 8 + w * 4, 16.1, 3, 2.2, 0.2), col("#7d8ea4"), M); // windows
  b.add(cyl(18, 18, 6, 36).translate(0, 27, 0), S, M);
  b.add(cyl(15, 15, 12, 36).translate(0, 36, 0), S, M); // drum
  for (let k = 0; k < 28; k++) { const a = (k / 28) * Math.PI * 2; b.add(cyl(0.6, 0.6, 12, 8).translate(Math.cos(a) * 16, 36, Math.sin(a) * 16), C, M); }
  b.add(cyl(13.5, 13.5, 6, 36).translate(0, 45, 0), S, M);
  b.add(new THREE.SphereGeometry(13.5, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 1.25, 1).translate(0, 48, 0), S, M); // dome
  b.add(cyl(2.6, 2.6, 6, 16).translate(0, 68, 0), C, M);
  b.add(new THREE.SphereGeometry(2.8, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(0, 71, 0), C, M);
  b.add(cyl(0.6, 0.4, 4, 8).translate(0, 75, 0), col("#8a8e96"), M); // statue
};

/** rocket plant hangar: corrugated walls, a huge open door with a lit interior, a roof beam */
export const hangar = (b: Batch, x: number, y: number, z: number, yaw: number, w = 64, h = 30, d = 46) => {
  const M = m4(x, y, z, yaw), wall = phMat("corr", 1, 1, "#e4e8ee");
  b.add(box(-w / 2 + 6, h / 2, 0, 12, h, d, 3), wall, M); b.add(box(w / 2 - 6, h / 2, 0, 12, h, d, 3), wall, M);
  b.add(box(0, h - 4, 0, w, 8, d, 3), wall, M);
  b.add(box(0, h / 2, -d / 2 + 0.5, w, h, 1, 3), wall, M);
  b.add(box(0, (h - 8) / 2, -d / 2 + 1.2, w - 24, h - 8, 0.2), unlit("#fff0d0", 0.92), M); // lit interior back wall
  b.add(box(0, h + 0.5, 0, w + 1, 1, d + 1), col("#8d949c"), M);
  b.add(box(0, h - 8.3, d / 2 + 0.2, w - 24, 0.6, 0.6), col("#c8352c"), M); // door header
  for (let k = 0; k < 3; k++) b.add(box(-14 + k * 14, h - 9.5, 0, 6, 0.4, 0.6), unlit("#ffffff", 1.1), M); // hanging lights
};
/** a rocket stage lying on its transporter dolly */
export const stageDolly = (b: Batch, x: number, y: number, z: number, yaw: number, r = 5.05, L = 24) => {
  const M = m4(x, y, z, yaw);
  b.add(cyl(r, r, L, 28).rotateZ(Math.PI / 2).translate(0, r + 1.6, 0), WHITE(), M);
  b.add(cyl(r + 0.02, r + 0.02, 3, 28).rotateZ(Math.PI / 2).translate(-L / 2 + 1.5, r + 1.6, 0), BLACK(), M);
  for (const [dy, dz] of [[0, 0], [2.5, 2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, -2.5]]) b.add(cyl(0.7, 1.75, 3.6, 18).rotateZ(-Math.PI / 2).translate(-L / 2 - 1.8, r + 1.6 + dy, dz), metal("#5a5e68", "#9a9a9a"), M); // five F-1 bells
  for (const s of [-1, 1]) { b.add(box(s * L * 0.3, 1.2, 0, 2, 1.6, r * 2), col("#3a5aa8"), M); for (const r2 of [-1, 1]) b.add(cyl(0.6, 0.6, 0.5, 14).rotateX(Math.PI / 2).translate(s * L * 0.3, 0.6, r2 * r), BLACK(), M); }
};

/** an interior room shell: floor, back wall (z = +zb), side walls, ceiling; walls tinted wallC */
export const room = (b: Batch, x: number, y: number, z: number, w: number, zf: number, zb: number, h: number, wallC: string, floorC = "#d8d2c4") => {
  const M = m4(x, y, z), wall = phMat("plaster", 1, 1, wallC);
  b.add(box(0, -0.1, (zf + zb) / 2, w, 0.2, zb - zf, 2.4), phMat("lino", 1, 1, floorC), M);
  b.add(box(0, h / 2, zb + 0.1, w, h, 0.2, 3), wall, M);
  for (const s of [-1, 1]) b.add(box((s * w) / 2, h / 2, (zf + zb) / 2, 0.2, h, zb - zf, 3), wall, M);
  b.add(box(0, h + 0.1, (zf + zb) / 2, w, 0.2, zb - zf, 0, true), col("#e6e4de"), M);
  b.add(box(0, 0.12, zb - 0.02, w, 0.24, 0.06), col("#4a4440"), M); // skirting
  for (let k = 0; k < Math.floor(w / 4); k++) b.add(box(-w / 2 + 2 + k * 4, h - 0.02, (zf + zb) / 2 + 0.6, 1.2, 0.04, 0.5), unlit("#fffaf0", 1.15), M); // ceiling light panels
};
/** a 1960s mainframe cabinet: grey box, two tape reels behind a glass door, lamp rows */
export const mainframe = (b: Batch, x: number, y: number, z: number, reels = true) => {
  const M = m4(x, y, z);
  b.add(box(0, 1.0, 0, 1.4, 2.0, 0.8), col("#c9ccd2"), M);
  b.add(box(0, 1.97, 0, 1.44, 0.08, 0.84), col("#5a6a8a"), M);
  if (reels) { for (const yy of [1.45, 0.85]) { b.add(cyl(0.3, 0.3, 0.05, 18).rotateX(Math.PI / 2).translate(0, yy, -0.42), col("#3a3d47"), M); b.add(cyl(0.1, 0.1, 0.06, 10).rotateX(Math.PI / 2).translate(0, yy, -0.44), col("#e9e6dc"), M); } }
  else for (let r = 0; r < 5; r++) for (let k = 0; k < 8; k++) b.add(box(-0.5 + k * 0.14, 0.9 + r * 0.16, -0.41, 0.06, 0.06, 0.02), unlit(["#ff5a4a", "#ffd24a", "#7af07a", "#ffffff"][(r * 3 + k) % 4], 1.0), M);
};
/** a rope-memory loom: a table with a slanted frame strung with copper wire through rows of tiny cores */
const ropeTex = (() => { let t: THREE.CanvasTexture | null = null; return () => {
  if (t) return t;
  const cv = document.createElement("canvas"); cv.width = 512; cv.height = 256; const g = cv.getContext("2d")!;
  g.fillStyle = "#e9e2cc"; g.fillRect(0, 0, 512, 256);
  g.strokeStyle = "#c8783a"; g.lineWidth = 2; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo(0, 20 + i * 5.5); g.lineTo(512, 14 + i * 5.7); g.stroke(); }
  g.fillStyle = "#3a3c42"; for (let r = 0; r < 6; r++) for (let k = 0; k < 24; k++) { g.beginPath(); g.arc(24 + k * 20, 40 + r * 34, 5, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#5a4a3a"; g.lineWidth = 10; g.strokeRect(5, 5, 502, 246);
  t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }; })();
export const loom = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z);
  b.add(box(0, 0.74, 0, 1.8, 0.06, 0.8), phMat("wood", 1, 1, "#c9a274"), M);
  for (const s of [-1, 1]) for (const r of [-1, 1]) b.add(box(s * 0.84, 0.37, r * 0.34, 0.06, 0.74, 0.06), col("#5a5e66"), M);
  const g = new THREE.PlaneGeometry(1.6, 0.7); g.rotateX(-0.9); g.translate(0, 1.05, 0.1);
  b.add(g, new THREE.MeshLambertMaterial({ map: ropeTex(), side: THREE.DoubleSide }), M);
};
/** a sewing table with a black machine */
export const sewTable = (b: Batch, x: number, y: number, z: number) => {
  const M = m4(x, y, z);
  b.add(box(0, 0.74, 0, 1.4, 0.06, 0.7), phMat("wood", 1, 1, "#d9b88a"), M);
  for (const s of [-1, 1]) b.add(box(s * 0.62, 0.37, 0, 0.08, 0.74, 0.6), col("#3a3d47"), M);
  b.add(box(0, 0.82, 0, 0.6, 0.1, 0.26), col("#1d1d22"), M);
  b.add(box(0.22, 0.98, 0, 0.12, 0.32, 0.2), col("#1d1d22"), M);
  b.add(box(-0.02, 1.14, 0, 0.56, 0.12, 0.2), col("#1d1d22"), M);
  b.add(box(-0.26, 0.99, 0, 0.1, 0.2, 0.14), col("#1d1d22"), M);
  b.add(cyl(0.07, 0.07, 0.04, 12).rotateZ(Math.PI / 2).translate(0.3, 1.1, 0), col("#c9ccd2"), M);
};
/** a clothes rail (the hanging suits and bras are fx cards placed by the cast) */
export const rail = (b: Batch, x: number, y: number, z: number, w = 3.2) => {
  const M = m4(x, y, z), m = metal("#c9ccd2");
  for (const s of [-1, 1]) { b.add(cyl(0.03, 0.03, 1.9, 8).translate((s * w) / 2, 0.95, 0), m, M); b.add(box((s * w) / 2, 0.03, 0, 0.06, 0.06, 0.6), m, M); }
  b.add(cyl(0.03, 0.03, w, 8).rotateZ(Math.PI / 2).translate(0, 1.9, 0), m, M);
};

/** the crew quarters building front: a long white two-storey wall with ribbon windows and a door canopy */
export const opsBuilding = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw), S = phMat("stucco", 1, 1, "#ece8de");
  b.add(box(0, 5, 0, 90, 10, 14, 3), S, M);
  for (const yy of [2.6, 6.8]) b.add(box(0, yy, 7.02, 88, 1.4, 0.06), col("#4a5a72"), M);
  b.add(box(0, 1.3, 7.06, 3.6, 2.6, 0.06), col("#3a4a62"), M); // glass doors
  b.add(box(0, 3.3, 9, 8, 0.3, 4.2), col("#d9dce0"), M); // canopy
  for (const s of [-1, 1]) b.add(cyl(0.1, 0.1, 3.2, 8).translate(s * 3.6, 1.6, 10.8), col("#8d949c"), M);
};
/** the 1960s crew van: white with a blue stripe */
export const van = (b: Batch, x: number, y: number, z: number, yaw: number) => {
  const M = m4(x, y, z, yaw);
  b.add(box(0, 1.5, 0, 6.4, 2.2, 2.3), col("#f2f2ee"), M);
  b.add(box(0, 1.4, 0, 6.42, 0.3, 2.32), col("#3a5aa8"), M);
  for (let k = 0; k < 4; k++) b.add(box(-2.2 + k * 1.3, 2.05, 1.16, 0.9, 0.6, 0.04), col("#3a4a62"), M);
  b.add(box(3.21, 2.0, 0, 0.04, 0.8, 1.9), col("#3a4a62"), M);
  for (const s of [-1, 1]) for (const r of [-1, 1]) b.add(cyl(0.42, 0.42, 0.3, 14).rotateX(Math.PI / 2).translate(s * 2.1, 0.42, r * 1.1), BLACK(), M);
};
/** a 1969 shopfront with a lit display window (the TVs are placed by the set) */
export const tvShop = (b: Batch, x: number, y: number, z: number, yaw: number, w = 10, wallC = "#c99a84", lit = true) => {
  const M = m4(x, y, z, yaw), wall = phMat("brick", 1, 1, wallC);
  b.add(box(0, 4, 0, w, 8, 8, 1.6), wall, M);
  b.add(box(0, 1.6, 4.0, w - 2, 2.4, 0.08), lit ? unlit("#9a7c60", 0.5) : col("#2a3040"), M); // the dim shop window behind the display
  b.add(box(0, 0.25, 4.1, w - 1.6, 0.5, 0.3), col("#4a4440"), M);
  b.add(box(0, 3.1, 4.3, w - 1.2, 0.5, 0.6), col("#b8352e"), M); // sign band (no letters)
  b.add(box(w / 2 - 1.0, 1.3, 4.05, 1.0, 2.4, 0.06), col("#3a2a22"), M); // door
};

/** the lunar module: gold-foil octagonal descent stage on four legs with footpads, the angular grey ascent stage with
 *  its triangular windows; the forward leg carries the ladder (toward local -z) */
export const lunarModule = (b: Batch, x: number, y: number, z: number, yaw = 0, ascent = true) => {
  const M = m4(x, y, z, yaw), gold = col("#d9a63a"), gold2 = col("#b8862e"), grey = col("#c4c6cc"), dark = col("#3a3c42");
  b.add(cyl(2.1, 2.1, 1.7, 8).rotateY(Math.PI / 8).translate(0, 2.3, 0), gold, M);
  for (let k = 0; k < 4; k++) b.add(box(0, 2.3, 2.1, 1.6, 1.5, 0.05).rotateY((k * Math.PI) / 2 + Math.PI / 4), gold2, M);
  b.add(cyl(0.9, 0.6, 0.8, 14).translate(0, 1.1, 0), dark, M); // descent engine bell
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2, cx = Math.sin(a), cz = -Math.cos(a), top = V3(cx * 1.9, 2.8, cz * 1.9), pad = V3(cx * 4.1, 0.25, cz * 4.1);
    b.add(strut(top, pad, 0.16), grey, M); b.add(strut(V3(cx * 2.0, 1.6, cz * 2.0), pad.clone().lerp(top, 0.35), 0.1), grey, M);
    b.add(cyl(0.48, 0.48, 0.2, 14).translate(pad.x, 0.1, pad.z), gold2, M);
    b.add(cyl(0.04, 0.04, 1.6, 6).translate(pad.x, 0.9, pad.z), grey, M);
  }
  for (let r = 0; r < 9; r++) b.add(box(0, 0.92 + r * 0.24, -3.4 + r * 0.12, 0.7, 0.04, 0.05), grey, M); // ladder rungs on the forward leg
  for (const s of [-1, 1]) b.add(strut(V3(s * 0.36, 0.9, -3.42), V3(s * 0.36, 3.0, -2.35), 0.05), grey, M);
  b.add(box(0, 3.25, -2.35, 1.2, 0.08, 0.9), grey, M); // porch
  if (!ascent) return;
  b.add(box(0, 4.0, 0.1, 3.2, 1.9, 2.6), grey, M); // ascent stage cabin
  b.add(box(0, 4.6, -1.0, 2.4, 1.4, 0.6), grey, M);
  b.add(cyl(0.5, 0.5, 0.4, 12).translate(0, 5.4, 0), grey, M); // docking hatch
  b.add(box(1.75, 4.1, 0.6, 0.4, 1.0, 1.2), dark, M); b.add(box(-1.75, 4.1, 0.6, 0.4, 1.0, 1.2), dark, M); // tanks
  for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute([s * 0.3, 4.9, -1.32, s * 1.1, 4.9, -1.32, s * 0.3, 4.3, -1.32], 3)); g.computeVertexNormals(); b.add(g, col("#1d1f26"), M); } // windows
  b.add(box(0, 3.7, -1.36, 0.8, 0.9, 0.05), dark, M); // hatch
  b.add(cyl(0.02, 0.02, 1.2, 4).translate(0.9, 5.4, 0.6), grey, M); b.add(new THREE.SphereGeometry(0.4, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().rotateX(Math.PI).translate(0.9, 6.0, 0.6), grey, M); // antenna dish
};
/** the lunar roving vehicle (1971-72): frame, four wire wheels with gold fenders, two seats, an umbrella antenna */
export const rover = (b: Batch, x: number, y: number, z: number, yaw = 0) => {
  const M = m4(x, y, z, yaw), grey = col("#c4c6cc"), dark = col("#3a3c42");
  b.add(box(0, 0.75, 0, 3.0, 0.12, 1.4), grey, M);
  for (const s of [-1, 1]) for (const r of [-1, 1]) {
    b.add(cyl(0.41, 0.41, 0.23, 16).rotateX(Math.PI / 2).translate(s * 1.15, 0.41, r * 0.9), dark, M);
    b.add(box(s * 1.15, 0.86, r * 0.9, 0.9, 0.06, 0.3), col("#d9a63a"), M);
  }
  for (const s of [-1, 1]) { b.add(box(-0.1, 1.0, s * 0.35, 0.5, 0.06, 0.5), grey, M); b.add(box(-0.32, 1.25, s * 0.35, 0.06, 0.5, 0.5), grey, M); }
  b.add(cyl(0.02, 0.02, 1.4, 4).translate(1.2, 1.5, 0), grey, M);
  b.add(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().rotateX(Math.PI).translate(1.2, 2.3, 0), col("#e9e6dc"), M);
  b.add(box(1.4, 1.0, 0, 0.3, 0.4, 0.6), grey, M);
};
/** a crater: a raised rim ring and a darker sunk bowl (radius r) */
export const crater = (b: Batch, x: number, z: number, r: number, rim: THREE.Material, bowl: THREE.Material) => {
  const g = new THREE.TorusGeometry(r, r * 0.16, 6, 28).toNonIndexed(); g.rotateX(Math.PI / 2); g.scale(1, 0.35, 1);
  b.add(g, rim, m4(x, 0.0, z));
  const d = new THREE.CircleGeometry(r * 0.96, 28).toNonIndexed(); d.rotateX(-Math.PI / 2);
  b.add(d, bowl, m4(x, 0.012, z));
};
/** the budget pie: a giant cherry pie with one slice cut out, on a table with a white cloth */
export const pie = (b: Batch, x: number, y: number, z: number, r = 1.1) => {
  const M = m4(x, y, z);
  b.add(box(0, 0.45, 0, 4.0, 0.9, 1.8), col("#f4f2ea"), M);
  const gap = 0.22; // the missing slice (radians), toward the camera (-z)
  const crust = new THREE.CylinderGeometry(r, r * 0.92, 0.36, 36, 1, false, Math.PI + gap / 2, Math.PI * 2 - gap).toNonIndexed();
  b.add(crust.translate(0, 1.08, 0), col("#e7b46a"), M);
  const top = new THREE.CircleGeometry(r * 0.94, 36, Math.PI / 2 + gap / 2, Math.PI * 2 - gap).toNonIndexed(); top.rotateX(-Math.PI / 2);
  b.add(top.translate(0, 1.265, 0), col("#c43a4a"), M);
  for (const sd of [-1, 1]) b.add(box(0, 1.08, -r / 2, 0.02, 0.36, r).rotateY((sd * gap) / 2), col("#b8303e"), M); // the cut faces
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.add(box(0, 1.28, 0, 0.12, 0.04, r * 1.7).rotateY(a), col("#e7b46a"), M); } // lattice
};
export { WHITE, BLACK, RED };
