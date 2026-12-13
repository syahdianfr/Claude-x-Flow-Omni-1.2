// The places of "The Glue That Failed", each built once into its own group, far apart in one scene and shown only in
// their own shots: the interiors (a 1968 adhesives lab with benches, glassware, shelves of bottles and a stack of yellow
// scrap paper; a kitchen today with a fridge; a church with pews, coloured windows, organ pipes and the choir riser; a
// playroom with a ball pit; the dark box for the close-up of the glue); a 1970s town street of tall houses and shop
// awnings. Poly Haven CC0 textures (assets.ts), our own low-poly props (props_note.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, lam, unlit, V } from "./geo";
import { hash } from "./props_ny";
import { room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse } from "./props_electric";
import { labBench, counter, fridge } from "./props_lab";
import { glassware, bottleShelf, yellowStack, pew, churchWindow, organPipes, ballPit, toyBlocks, padTable, notesOn } from "./props_note";
import { phMat } from "./assets";
import { LAB, KITCHEN, CHURCH, PLAY, SCOPE, TOWN, FRIDGE, PIT } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a flat pane on a +z wall, facing into the room (-z) */
const flat = (b: Batch, x: number, y: number, z: number, w: number, h: number, m: THREE.Material) => b.add(new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(x, y, z), m);
/** a tall window on the north wall (+z) of a room: frame, bright glass, glazing bars */
const northWindow = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  flat(b, x, y, z - 0.004, w + 0.14, h + 0.14, col("#f2eee4")); flat(b, x, y, z - 0.006, w, h, unlit("#cfe2f2", 1.12));
  flat(b, x, y, z - 0.008, 0.05, h, col("#f2eee4")); for (const f of [-0.17, 0.17]) flat(b, x, y + f * h, z - 0.008, w, 0.05, col("#f2eee4"));
  b.add(box(x, y - h / 2 - 0.06, z - 0.08, w + 0.24, 0.06, 0.16), col("#f2eee4"));
};
void lam;

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const cob = texM("cobHD", cobbleHD, 1, 1);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- the adhesives lab, 1968: benches with glassware along the north wall, bottle shelves, windows, the yellow paper ----
  {
    const [X, , Z] = LAB;
    room(bi, X - 8, X + 8, Z - 5, Z + 5, 3.2, phMat("plaster", 1, 1, "#dce2d4"), phMat("wood", 1, 1, "#8a7a62"), unlit("#e8e8de", 1));
    for (const x of [-5.6, -1.9, 2.0, 5.6]) northWindow(bi, X + x, 2.1, Z + 5, 1.5, 1.2);
    for (const x of [-5.0, -1.6, 1.8, 5.0]) { labBench(bi, X + x, Z + 3.6, 3.0); glassware(bi, X + x - 0.3, 0.93, Z + 3.65, Math.round(x)); }
    for (const x of [-3.7, 3.5]) bottleShelf(bi, X + x, 1.55, Z + 4.98, 1.6);
    for (let k = 0; k < 5; k++) { bi.add(cyl(0.3, 0.36, 0.12, 14).translate(X - 6 + k * 3, 2.95, Z + 2.0), col("#e8e2d4")); bi.add(new THREE.SphereGeometry(0.12, 8, 6).toNonIndexed().translate(X - 6 + k * 3, 2.86, Z + 2.0), unlit("#fff6e0", 1.3)); }
    for (let k = 0; k < 4; k++) bi.add(box(X - 3 + k * 0.6, 2.75, Z + 4.96, 0.44, 0.34, 0.02), col(["#e2dcc8", "#c8d4dc", "#e2d0b0", "#d8e2d0"][k]));   // pinned charts (no writing)
    bi.add(box(X - 7.8, 1.0, Z + 0.5, 0.4, 2.0, 2.4), col("#7a8a84"));                                          // a tall cabinet on the west wall
    for (const [x, z, n] of [[-6.8, 4.4, 7], [-6.3, 4.5, 5], [6.6, 0.4, 6], [7.1, 0.5, 8]] as const) yellowStack(bi, X + x, Z + z, n);   // the lab next door's yellow scrap paper
    bi.add(box(X + 6.85, 0.46, Z - 0.6, 1.2, 0.92, 0.6), col("#8a6a4a"));                                       // a side table by the paper
  }
  // ---- the kitchen today: counters, a fridge, a window over the sink, a table ----
  {
    const [X, , Z] = KITCHEN;
    room(bi, X - 5, X + 5, Z - 3, Z + 3, 2.7, phMat("plaster", 1, 1, "#f0ece2"), phMat("wood", 1, 1, "#b88a5a"), unlit("#f2f0ea", 1));
    counter(bi, X - 0.5, Z + 2.7, 4.8);
    fridge(bi, FRIDGE[0], FRIDGE[2] + 0.335);
    northWindow(bi, X - 1.8, 1.55, Z + 2.99, 1.0, 0.7);
    bi.add(box(X - 1.8, 0.92, Z + 2.62, 0.6, 0.03, 0.4), col("#c8ccd0"));
    bi.add(box(X - 4.4, 0.72, Z + 0.6, 1.2, 0.05, 0.8), col("#d8b88a")); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bi.add(box(X - 4.4 + sx * 0.5, 0.36, Z + 0.6 + sz * 0.32, 0.05, 0.72, 0.05), col("#d8b88a"));
    for (let k = 0; k < 3; k++) bi.add(cyl(0.06, 0.05, 0.14, 10).translate(X - 2.6 + k * 0.2, 0.99, Z + 2.8), col(["#e8483a", "#f2c43a", "#4ab86a"][k]));
    bi.add(cyl(0.38, 0.4, 0.2, 16).translate(X + 3.8, 0.1, Z + 1.8), col("#a83a3a"));
    notesOn(bi, FRIDGE[0], 1.45, FRIDGE[2], 0.5, 0.5, 3, 1);                                                    // a few notes already on the fridge
  }
  // ---- the church: pews, tall coloured windows, organ pipes behind the choir riser ----
  {
    const [X, , Z] = CHURCH;
    room(bi, X - 7, X + 7, Z - 6, Z + 4.4, 6.0, phMat("plaster", 1, 1, "#ece4d4"), phMat("wood", 1, 1, "#8a5a3a"), unlit("#e2d8c4", 1));
    bi.add(box(X, 0.15, Z + 3.4, 6.0, 0.3, 1.8), col("#7a4a2e"));                                              // the riser
    bi.add(box(X, 0.31, Z + 3.4, 6.0, 0.02, 1.8), col("#a83a3a"));                                             // its red carpet
    organPipes(bi, X, Z + 4.4);
    for (const x of [-5.4, -3.4, 3.4, 5.4]) churchWindow(bi, X + x, 3.0, Z + 4.4, 1.0, 2.6);
    for (const x of [-4.6, -2.2, 0, 2.2, 4.6]) churchWindow(bi, X + x, 3.2, Z - 6, 1.0, 2.8, true);              // the back wall, behind the aisle
    bi.add(box(X, 1.2, Z - 5.9, 1.6, 2.4, 0.1), col("#6a3e26"));                                                // the doors
    for (let r = 0; r < 4; r++) for (const s of [-1, 1]) pew(bi, X + s * 3.6, Z + 1.6 - r * 1.1, 4.4);
    bi.add(box(X, 0.005, Z - 1, 1.6, 0.01, 10), col("#a83a3a"));                                               // the aisle runner
    for (const x of [-6.6, 6.6]) for (let k = 0; k < 3; k++) bi.add(box(X + x, 3.6, Z - 4 + k * 3, 0.3, 7.2, 0.3), col("#d8ceb8"));   // pillars
  }
  // ---- the playroom: a rug, a ball pit, toy blocks, a low shelf ----
  {
    const [X, , Z] = PLAY;
    room(bi, X - 5, X + 5, Z - 3, Z + 3.2, 2.7, phMat("plaster", 1, 1, "#e4eef2"), phMat("wood", 1, 1, "#c89a6a"), unlit("#f2f0ea", 1));
    bi.add(cyl(1.9, 1.9, 0.01, 32).translate(X - 0.6, 0.005, Z + 1.4), col("#f2c4a8"));
    ballPit(bi, PIT[0], PIT[2]);
    toyBlocks(bi, X - 2.4, Z + 2.6);
    bi.add(box(X + 2.6, 0.45, Z + 3.0, 2.0, 0.9, 0.36), col("#f6f4ee")); for (let k = 0; k < 4; k++) bi.add(box(X + 1.9 + k * 0.45, 1.05, Z + 3.0, 0.3, 0.3, 0.3), col(["#e8483a", "#3a8ad8", "#f2c43a", "#4ac87a"][k]));
    northWindow(bi, X - 1.8, 1.6, Z + 3.19, 1.4, 1.0);
  }
  // ---- the close-up of the glue: a dark box (the card itself is cast.ts's) ----
  { const [X, , Z] = SCOPE; room(bi, X - 6, X + 6, Z - 6, Z + 6, 8, col("#0a090c"), col("#0a090c"), unlit("#0a090c", 1)); }
  bi.build(inside);
  // the pile of notes that grows on the fridge (shot 16)
  const fridgeNotes = new THREE.Group(); inside.add(fridgeNotes);
  { const fb = new Batch(); notesOn(fb, FRIDGE[0], 1.15, FRIDGE[2] - 0.002, 0.66, 1.3, 26, 7); fb.build(fridgeNotes); }

  // ======== THE TOWN, 1970s: TALL HOUSES, SHOP FRONTS WITH AWNINGS ========
  const town = mk(), bl = new Batch(), [LX, , LZ] = TOWN;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), cob);
  for (const s of [-1, 1]) bl.add(box(LX + 10, 0.06, LZ + s * 6.0, 300, 0.12, 4.0, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const LH = [{ wall: "#b8584a", shutter: "#2a3a2a", roof: "#5a4a4a" }, { wall: "#e8dcc0", shutter: "#3a4a5a", roof: "#6a4a3a" }, { wall: "#a8644a", shutter: "#2a3a4a", roof: "#5a4a42" }, { wall: "#d8c8a8", shutter: "#4a5a3a", roof: "#6a5040" }];
  const fronts: [number, number][] = [];
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 41), h = 9 + 4 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 12), w, 8, h, { ...LH[k % 4], key: "tn" + k });
    bl.add(box(LX + x + w / 2, 2.7, LZ + 7.5, w * 0.8, 0.06, 1.1), col(["#2a5a4a", "#c8352c", "#2a4a6a", "#e8c040"][k % 4])); fronts.push([LX + x + w / 2, w]); x += w; }
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 43), h = 9 + 4 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 12, Math.PI), w, 8, h, { ...LH[(k + 2) % 4], key: "ts" + k }); x += w; }
  for (let k = 0; k < 10; k++) { const x = LX - 30 + k * 10; bl.add(box(x, 3.4, LZ + 7.75, 0.08, 0.08, 0.5), col("#2a2a2e")); bl.add(box(x, 3.2, LZ + 7.5, 0.3, 0.4, 0.3), col("#e8e2c8")); }
  padTable(bl, LX + 3.9, LZ + 6.9);                                                                             // the test sale's display (shot 12)
  bl.build(town);
  // 1980: yellow notes on every shop front (shot 15)
  const townNotes = new THREE.Group(); town.add(townNotes);
  { const nb = new Batch(); fronts.forEach(([x, w], k) => notesOn(nb, x, 1.7, LZ + 7.99, w * 0.85, 2.2, 22, k, 0.26)); nb.build(townNotes); }

  // ---- per-frame posing ----
  const all: Sets = { inside, town };
  root.userData.pose = (id: number, _t: number) => {
    fridgeNotes.visible = id === 16; townNotes.visible = id === 15;
    (cob as unknown as { color: THREE.Color }).color.setScalar(1);
  };
  void cyl; void lam; void V; void hash;
  return all;
};
