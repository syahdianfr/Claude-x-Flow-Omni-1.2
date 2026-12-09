// The places of "One Mouldy Melon", each built once into its own group, far apart in one scene and shown only in
// their own shots: a London street of the 1920s with the hospital's stone portico; the interiors (Fleming's cluttered
// lab, the Oxford lab turned mould farm, a hospital ward, a hall of steel fermentation tanks, the prize hall); a small-
// town market square in Illinois; a front garden and pavement today; a harbour quay with a ship alongside. Poly Haven
// CC0 textures and models (assets.ts), our own low-poly props (props_mould.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, lam, unlit, V } from "./geo";
import { hash } from "./props_ny";
import { leafTree } from "./props_wtc";
import { house90, room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse, marketStall, chandelier, brickRow, strut } from "./props_electric";
import { dish, dishStack, microscope, flask, bunsen, bedpan, tin, rack, rackLevel, bed, bobbyHelmet, rose, tank, melon, glassCase, crate, ship, portico, stage } from "./props_mould";
import { place, phMat } from "./assets";
import { T_PICK } from "./story";
import { LONDON, LABF, OXF, WARD, PLANT, HALLN, PEORIA, STREET, QUAY, BED } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read (the mouldy dish, the melons, the case, ...) */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a flat decal on the floor or a wall (no ink): a canvas drawn once, alpha-cut */
const decal = (key: string, cw: number, ch: number, draw: (g: CanvasRenderingContext2D) => void, w: number, h: number, wall = false) => {
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; draw(cv.getContext("2d")!);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = new THREE.PlaneGeometry(w, h); if (!wall) geo.rotateX(-Math.PI / 2); else geo.rotateY(Math.PI);
  const m = new THREE.Mesh(geo, lam(key, () => ({ map, alphaTest: 0.5, transparent: false }))); m.receiveShadow = true; return m;
};
/** a flat pane on a +z wall, facing into the room (-z) */
const flat = (b: Batch, x: number, y: number, z: number, w: number, h: number, m: THREE.Material) => b.add(new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(x, y, z), m);
/** a tall window on the north wall (+z) of a room: frame, bright glass, glazing bars */
const northWindow = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  flat(b, x, y, z - 0.004, w + 0.14, h + 0.14, col("#f2eee4")); flat(b, x, y, z - 0.006, w, h, unlit("#cfe2f2", 1.12));
  flat(b, x, y, z - 0.008, 0.05, h, col("#f2eee4")); for (const f of [-0.17, 0.17]) flat(b, x, y + f * h, z - 0.008, w, 0.05, col("#f2eee4"));
  b.add(box(x, y - h / 2 - 0.06, z - 0.08, w + 0.24, 0.06, 0.16), col("#f2eee4"));
};
/** cobwebs in a corner: thin pale threads */
const webDraw = (g: CanvasRenderingContext2D) => {
  g.strokeStyle = "rgba(240,240,236,0.95)"; g.lineWidth = 3; g.lineCap = "round";
  for (let k = 0; k < 9; k++) { const a = (k / 8) * (Math.PI / 2); g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); }
  for (let r = 40; r < 250; r += 34) { g.beginPath(); for (let k = 0; k <= 8; k++) { const a = (k / 8) * (Math.PI / 2), rr = r * (k % 2 ? 0.92 : 1); const x = Math.cos(a) * rr, y = Math.sin(a) * rr; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const cob = texM("cobHD", cobbleHD, 1, 1);

  // ======== LONDON, 1928: A STREET OF BRICK ROWS, THE HOSPITAL'S PORTICO ========
  const london = mk(), bl = new Batch(), [LX, , LZ] = LONDON;
  bl.add(box(LX, -0.5, LZ, 500, 1, 60, 4), phMat("asphalt", 1, 1, "#6a6a6e"));
  for (const s of [-1, 1]) { bl.add(box(LX, 0.075, LZ + s * 6.6, 500, 0.15, 2.8, 4), phMat("pave", 1, 1, "#b8b0a2")); bl.add(box(LX, 0.11, LZ + s * 5.2, 500, 0.22, 0.18), col("#8a8478")); }
  for (let k = 0, x = -70; x < 70; k++) { const w = 6 + 2.5 * hash(k, 3), h = 12 + 4 * hash(k, 4);
    if (x > -10 && x < 8) { x = 8; continue; }   // the hospital's front
    brickRow(bl, T(LX + x + w / 2, 0, LZ + 8.0), w, h, k); x += w; }
  bl.add(box(LX - 1, 9, LZ + 14, 18, 18, 12), col("#d8cfbe"));                                             // the hospital block (pale stone)
  for (let f = 0; f < 4; f++) for (let i = 0; i < 6; i++) bl.add(box(LX - 8.5 + i * 3.0, 2.4 + f * 4, LZ + 7.98, 1.2, 2.0, 0.04), unlit("#9ab4c8", 0.9));
  portico(bl, T(LX - 1, 0, LZ + 7.95, 0), 9);
  for (let k = 0, x = -70; x < 70; k++) { const w = 6 + 2.5 * hash(k, 5), h = 12 + 4 * hash(k, 6); brickRow(bl, T(LX + x + w / 2, 0, LZ - 8.0, Math.PI), w, h, k + 20); x += w; }
  for (let k = 0; k < 12; k++) { const x = LX - 60 + k * 11; bl.add(cyl(0.07, 0.09, 3.6, 6).translate(x, 1.95, LZ + 5.4), col("#2a2a2e")); bl.add(box(x, 3.9, LZ + 5.4, 0.36, 0.5, 0.36), col("#e8e2c8")); } // lamp posts at the kerb
  bl.add(box(LX + 22, 0.9, LZ - 1.4, 3.6, 1.2, 1.7), col("#2a3a4a")); bl.add(box(LX + 22.3, 1.75, LZ - 1.4, 2.0, 0.7, 1.6), col("#2a3a4a")); // a parked motor car
  for (const dx of [-1.2, 1.2]) for (const dz of [-0.85, 0.85]) bl.add(cyl(0.35, 0.35, 0.18, 12).rotateX(Math.PI / 2).translate(LX + 22 + dx, 0.35, LZ - 1.4 + dz), col("#1e1d22"));
  bl.build(london);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- Fleming's lab, 1928: a long bench under the windows piled with dishes; ten years on, cobwebs ----
  {
    const [X, , Z] = LABF;
    room(bi, X - 6, X + 6, Z - 5, Z + 5, 3.6, phMat("plaster", 1, 1, "#e6dcc4"), phMat("lino", 1, 1, "#8a6a4a"), unlit("#e2d8c4", 1));
    for (const x of [-2.4, 1.2]) northWindow(bi, X + x, 2.15, Z + 5, 1.5, 1.7);
    const wood = phMat("wood", 1, 1, "#6a4a30");
    bi.add(box(X, 0.88, Z + 3.0, 9, 0.07, 1.0), wood); bi.add(box(X, 0.45, Z + 3.45, 9, 0.8, 0.06), col("#5a3a26"));
    for (let k = 0; k < 6; k++) bi.add(box(X - 4.3 + k * 1.72, 0.42, Z + 2.55, 0.07, 0.84, 0.07), wood);
    const top = 0.915;
    for (let k = 0; k < 14; k++) dishStack(bi, X - 4.0 + k * 0.58 + 0.1 * hash(k, 2), top, Z + 2.85 + 0.25 * hash(k, 3), 3 + Math.floor(5 * hash(k, 4)), k);
    for (let k = 0; k < 10; k++) dish(bi, X - 3.6 + k * 0.7, top, Z + 2.68 + 0.1 * hash(k, 6));
    SPOTS.dish = V(X - 0.6, top, Z + 2.62);
    microscope(bi, X + 0.4, top, Z + 3.1); microscope(bi, X - 3.0, top, Z + 3.2);
    for (let k = 0; k < 6; k++) flask(bi, X + 1.3 + k * 0.22, top, Z + 3.25, ["#e8c040", "#c8e0e8", "#d86a4a"][k % 3]);
    bunsen(bi, X - 1.6, top, Z + 3.2); bunsen(bi, X + 3.2, top, Z + 3.1);
    bi.add(box(X + 4.6, 0.95, Z + 3.0, 0.7, 0.1, 0.5), col("#f2f0ea"));                                      // a sink
    bi.add(box(X - 5.6, 1.6, Z + 0.5, 0.6, 3.2, 2.6), wood);                                                  // a shelf of jars on the west wall
    for (let k = 0; k < 4; k++) for (let j = 0; j < 5; j++) bi.add(cyl(0.06, 0.06, 0.22, 8).translate(X - 5.5, 0.45 + k * 0.75, Z - 0.5 + j * 0.45), unlit(["#c8dce8", "#e8d8a0", "#e8c8a0"][(j + k) % 3], 0.95));
    SPOTS.shelfFlask = V(X - 5.45, 2.7, Z + 1.3);
    bi.add(box(X + 5.7, 1.0, Z - 1.0, 0.5, 2.0, 1.6), col("#5a5048")); place("chair", inside, X + 1.6, 0, Z + 2.0, 1.0, 3.0);  // a coat cupboard; a chair at the bench
  }
  const dusty = new THREE.Group(); inside.add(dusty);
  { const w1 = decal("web", 256, 256, webDraw, 1.0, 1.0, true); w1.position.set(LABF[0] - 5.4, 3.0, LABF[2] + 4.94); dusty.add(w1);
    const w2 = decal("web", 256, 256, webDraw, 0.8, 0.8, true); w2.rotation.y = Math.PI; w2.scale.x = -1; w2.position.set(LABF[0] + 5.5, 3.1, LABF[2] + 4.94); dusty.add(w2);
    const db = new Batch(); for (let k = 0; k < 40; k++) db.add(box(LABF[0] - 4.2 + k * 0.21, 0.93, LABF[2] + 2.62 + 0.4 * hash(k, 9), 0.18, 0.006, 0.14), col("#c8beae")); db.build(dusty); }   // dust sheets over the bench
  // ---- Oxford, 1940: racks of bedpans and biscuit tins, each with its mat of mould ----
  {
    const [X, , Z] = OXF;
    room(bi, X - 10, X + 10, Z - 6, Z + 6, 4.0, phMat("plaster", 1, 1, "#e8e2d0"), phMat("terrazzo", 1, 1, "#b8b0a0"), unlit("#e4dece", 1));
    for (let k = 0; k < 4; k++) northWindow(bi, X - 7 + k * 4.6, 2.5, Z + 6, 1.6, 2.0);
    for (const [rz, n] of [[3.2, 5], [5.2, 5]] as [number, number][]) for (let r = 0; r < n; r++) {
      const rx = X - 8 + r * 4.0; rack(bi, rx, Z + rz, 3.2, 4, 0.5, 1.9);
      for (let lv = 0; lv < 4; lv++) for (let j = 0; j < 7; j++) { const x = rx - 1.38 + j * 0.46, y = rackLevel(lv);
        if ((j + lv + r) % 3 === 0) tin(bi, x, y, Z + rz, ["#c8352c", "#3a6a9a", "#d8a03a", "#4a7a4a"][(j + r) % 4]); else bedpan(bi, x, y, Z + rz, 0); } }
    bi.add(box(X + 4, 0.9, Z - 3.5, 4, 0.07, 1.0), col("#d8d4c8")); for (let k = 0; k < 8; k++) flask(bi, X + 2.4 + k * 0.42, 0.935, Z - 3.5, "#e8c040", 1.3);
  }
  // ---- the ward, 1941: iron beds along the north wall; the policeman's bed with his helmet and a rose ----
  {
    const [X, , Z] = WARD;
    room(bi, X - 8, X + 8, Z - 5, Z + 5, 3.6, phMat("plaster", 1, 1, "#e2e6dc"), phMat("lino", 1, 1, "#a89a84"), unlit("#e6e8e0", 1));
    for (let k = 0; k < 5; k++) northWindow(bi, X - 6.6 + k * 3.3, 2.4, Z + 5, 1.2, 1.9);
    for (let k = -2; k <= 2; k++) bed(bi, T(X + k * 3.3, 0, Z + 3.2, 0));
    for (let k = -2; k <= 2; k++) { const tx = X + k * 3.3 + 0.85; bi.add(box(tx, 0.4, Z + 3.9, 0.45, 0.8, 0.45), col("#e8e4da")); }
    bobbyHelmet(bi, BED[0] + 0.78, 0.8, BED[2] + 0.8); rose(bi, BED[0] + 0.95, 0.8, BED[2] + 0.95);
    for (let k = 0; k < 3; k++) bi.add(box(X - 7.6, 1.0, Z - 2 + k * 2, 0.5, 2.0, 1.4), col("#d8dcd4"));  // screens / cupboards on the west wall
    bi.add(box(X + 6.5, 0.85, Z - 3.0, 1.2, 0.05, 0.6), col("#c8ccc4")); for (let k = 0; k < 4; k++) bi.add(cyl(0.04, 0.04, 0.16, 8).translate(X + 6.1 + k * 0.25, 0.95, Z - 3.0), unlit("#cfe2ea", 1.0)); // a trolley of bottles
  }
  // ---- the tank hall: 1943 at the west end (a bench of flasks), today at the east end (the melon under glass) ----
  {
    const [X, , Z] = PLANT;
    room(bi, X - 34, X + 34, Z - 10, Z + 10, 12, phMat("concrete", 1, 1, "#d8d6d0"), phMat("concrete", 1, 1, "#a8a8a4"), unlit("#cfd0cc", 1));
    for (let k = 0; k < 8; k++) bi.add(box(X - 28 + k * 8, 9.5, Z + 9.95, 5, 2.6, 0.04), unlit("#d8e8f4", 1.15));
    for (let k = 0; k < 7; k++) tank(bi, X - 24 + k * 8, Z + 4.4, 2.0, 5.0, k);
    for (let k = 0; k < 6; k++) bi.add(cyl(0.12, 0.12, 8, 8).rotateZ(Math.PI / 2).translate(X - 20 + k * 8, 7.6, Z + 4.4), col("#7a8088"));
    for (let k = 0; k < 16; k++) bi.add(box(X - 30 + k * 4, 0.002, Z - 0.4, 2.2, 0.004, 0.12), col("#e8c23a"));
    bi.add(box(X - 30, 0.9, Z - 7.0, 4, 0.07, 1.0), col("#d8d4c8")); for (let k = 0; k < 8; k++) flask(bi, X - 31.6 + k * 0.45, 0.935, Z - 7.0, ["#e8c040", "#c8e0e8"][k % 2], 1.3);
    glassCase(bi, X + 28.5, Z - 3.6, 0.6, 0.6, 1.0); melon(bi, X + 28.5, 1.02, Z - 3.6, 0.17, true); SPOTS.case = V(X + 28.5, 1.3, Z - 3.6);
    bi.add(box(X + 20, 1.0, Z + 1.2, 2.4, 2.0, 1.0), col("#5a6a7a")); bi.add(box(X + 20, 1.5, Z + 0.68, 2.0, 0.8, 0.02), unlit("#3a8a6a", 1.0)); // a modern control panel
  }
  // ---- the prize hall, 1945: chandeliers, a red carpet to the stage, rows of chairs ----
  {
    const [X, , Z] = HALLN;
    room(bi, X - 16, X + 16, Z - 8, Z + 8, 9, phMat("plaster", 1, 1, "#efe2c8"), phMat("wood", 1, 1, "#a8743e"), unlit("#e8d8b4", 1));
    const gilt = col("#c8a24a");
    for (let k = 0; k < 7; k++) { const x = X - 13 + k * 4.3; bi.add(box(x, 4.0, Z + 7.9, 0.7, 8.0, 0.2), col("#d8b8a8")); bi.add(box(x, 8.1, Z + 7.85, 0.9, 0.3, 0.3), gilt); }
    bi.add(new THREE.PlaneGeometry(26, 1.8).rotateX(-Math.PI / 2).translate(X + 1, 0.006, Z - 0.5), col("#9a2a2e"));
    for (let k = 0; k < 5; k++) chandelier(bi, X - 12 + k * 6, 8.8, Z + 0.4, 1.1);
    stage(bi, X - 13.5, Z - 0.5, 4, 8); SPOTS.stage = V(X - 13.5, 0.72, Z - 0.5);
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const cx = X - 8 + k * 1.6, cz = Z - 0.5 + s * (2.0 + r * 1.1);
      bi.add(box(cx, 0.45, cz, 0.5, 0.06, 0.5), col("#7a2a2e")); bi.add(box(cx + 0.24, 0.75, cz, 0.06, 0.6, 0.5), col("#7a2a2e")); }
  }
  bi.build(inside);

  // ======== PEORIA, 1943: A MARKET SQUARE OF BRICK SHOPS, FRUIT STALLS ========
  const peoria = mk(), bp = new Batch(), [PX, , PZ] = PEORIA;
  bp.add(box(PX, -0.5, PZ + 30, 140, 1, 160, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const SHOP = [{ wall: "#a8583a", shutter: "#2a4a3a", roof: "#5a4a42" }, { wall: "#b86a48", shutter: "#3a3a4a", roof: "#4a4a4a" }, { wall: "#9a4a3a", shutter: "#4a3a2a", roof: "#5a5a52" }];
  for (let k = 0, x = -24; x < 24; k++) { const w = 6 + 2 * hash(k, 1), h = 7 + 3 * hash(k, 2); townHouse(bp, T(PX + x + w / 2, 0, PZ + 10), w, 8, h, { ...SHOP[k % 3], brick: true, key: "pe" + k }); x += w; }
  for (const s of [-1, 1]) for (let k = 0, z = -14; z < 6; k++) { const w = 6 + 2 * hash(k, 3 + s), h = 7 + 2 * hash(k, 4 + s);
    townHouse(bp, T(PX + s * 16, 0, PZ + z + w / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2), w, 8, h, { ...SHOP[(k + 1) % 3], brick: true, key: "ps" + s + k }); z += w; }
  const stalls: [number, number, string][] = [[-5.0, 2.6, "#2a6a3a"], [0.0, 2.6, "#c8352c"], [5.0, 2.6, "#2a5a8a"]];
  for (const [x, z, c] of stalls) marketStall(bp, T(PX + x, 0, PZ + z), c);
  for (let k = 0; k < 12; k++) melon(bp, PX - 0.9 + (k % 6) * 0.34, 0.9, PZ + 2.45 + Math.floor(k / 6) * 0.3, 0.12, false);
  const mg = new THREE.Group(); peoria.add(mg); { const bm = new Batch(); melon(bm, PX + 0.5, 0.9, PZ + 2.25, 0.12, true); bm.build(mg); } SPOTS.melon = V(PX + 0.5, 1.0, PZ + 2.25);
  for (let k = 0; k < 14; k++) bp.add(new THREE.SphereGeometry(0.07, 8, 6).toNonIndexed().translate(PX - 5.9 + (k % 7) * 0.3, 0.97, PZ + 2.4 + Math.floor(k / 7) * 0.25), col(k % 2 ? "#c8352c" : "#e8a030")); // apples and oranges
  for (let k = 0; k < 10; k++) bp.add(new THREE.SphereGeometry(0.09, 8, 6).toNonIndexed().scale(1, 0.8, 1).translate(PX + 4.2 + (k % 5) * 0.36, 0.97, PZ + 2.4 + Math.floor(k / 5) * 0.28), col("#6a9a3a")); // cabbages
  for (let k = 0; k < 6; k++) crate(bp, PX - 7.5 + k * 3.0, 0, PZ + 3.6, 0.5, 0.2 * k);
  for (let k = 0; k < 6; k++) { const x = PX - 12 + k * 5; bp.add(cyl(0.07, 0.09, 3.6, 6).translate(x, 1.8, PZ + 5.2), col("#2a2a2e")); bp.add(box(x, 3.7, PZ + 5.2, 0.34, 0.46, 0.34), col("#e8e2c8")); }
  bp.build(peoria);

  // ======== TODAY: A FRONT GARDEN AND PAVEMENT (THE BALLOON) ========
  const street = mk(), bs = new Batch(), [SX, , SZ] = STREET;
  const gglass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#a8d0ec").multiplyScalar(1.05) });
  bs.add(box(SX, -0.5, SZ, 800, 1, 800, 8), phMat("grass", 1, 1, "#6e9e48"));
  bs.add(box(SX, 0.02, SZ + 1.0, 200, 0.04, 2.2, 4), phMat("pave", 1, 1, "#c8c4bc"));
  bs.add(box(SX, 0.01, SZ - 3.0, 200, 0.02, 5.0, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (let k = 0; k < 5; k++) house90(bs, T(SX - 24 + k * 12, 0, SZ + 12), ["#e8d8b8", "#b8c8d8", "#d8c8b0", "#e8c8b8", "#c8d8c0"][k], 3 + k, gglass, k % 2 === 0);
  for (let k = 0; k < 60; k++) bs.add(box(SX - 30 + k * 1.0, 0.45, SZ + 2.4, 0.08, 0.9, 0.04), col("#f2f0ea")); bs.add(box(SX, 0.75, SZ + 2.4, 60, 0.06, 0.03), col("#f2f0ea")); // a picket fence
  for (const x of [-14, 2, 16]) leafTree(bs, SX + x, SZ + 6, 6 + 0.1 * x, "#4e8a3a", x);
  bs.build(street);

  // ======== THE QUAY, 1944: CRATES, A SHIP ALONGSIDE ========
  const quay = mk(), bq = new Batch(), [QX, , QZ] = QUAY;
  bq.add(box(QX, -1.0, QZ - 6, 200, 2.0, 16, 6), phMat("concrete", 1, 1, "#b8b2a6"));
  bq.add(box(QX, 0.06, QZ + 1.9, 200, 0.12, 0.3), col("#5a5a58"));
  for (let k = 0; k < 20; k++) bq.add(cyl(0.18, 0.22, 0.5, 10).translate(QX - 60 + k * 6, 0.25, QZ + 1.6), col("#2a2a2e"));  // bollards
  ship(bq, T(QX + 4, -1.6, QZ + 8.0, 0));
  for (let k = 0; k < 9; k++) for (let j = 0; j < 1 + (k % 3); j++) crate(bq, QX - 16 + k * 3.2, j * 0.8, QZ - 3.4 - 0.3 * (k % 2), 0.8, 0.1 * (k % 3));
  for (let k = 0; k < 4; k++) bq.add(box(QX - 30 + k * 18, 6, QZ - 14, 14, 12, 8), col(["#8a6a5a", "#7a7a7a", "#9a7a62", "#6a6a70"][k]));  // warehouses behind
  bq.add(strut(V(QX + 12, 0, QZ - 1), V(QX + 12, 16, QZ - 1), 0.4, 8), col("#5a5048")); bq.add(strut(V(QX + 12, 15, QZ - 1), V(QX + 12, 13, QZ + 9), 0.25, 6), col("#5a5048")); // a crane
  bq.build(quay);

  // ---- per-frame posing ----
  const all: Sets = { london, inside, peoria, street, quay };
  root.userData.pose = (id: number, _t: number) => {
    dusty.visible = id === 6;
    mg.visible = !(id === 12 && _t >= T_PICK);
    (cob as unknown as { color: THREE.Color }).color.setScalar(1);
  };
  void unlit; void cyl;
  return all;
};
