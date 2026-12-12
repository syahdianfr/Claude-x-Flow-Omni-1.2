// The places of "The Chocolate Bar That Invented the Microwave", each built once into its own group, far apart in one
// scene and shown only in their own shots: the interiors (a 1945 radar lab with benches, radar consoles, a radar dish and
// the magnetron rig; a kitchen today with a microwave; a ship's galley with the first giant microwave oven; the dark box
// for the water-molecule close-up); a 1940s town street of tall houses and shop awnings; a street of houses today.
// Poly Haven CC0 textures (assets.ts), our own low-poly props (props_wave.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, lam, unlit, V } from "./geo";
import { hash } from "./props_ny";
import { leafTree } from "./props_wtc";
import { house90, room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse } from "./props_electric";
import { porthole } from "./props_burr";
import { labBench, radarConsole, magnetron, dish, radarange, dolly, microwave, counter, fridge, galleyCounter } from "./props_wave";
import { phMat } from "./assets";
import { LAB, KITCHEN, GALLEY, SCOPE, TOWN, STREET, RIG, MICRO, walkAt } from "./story";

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
  // ---- the radar lab, 1945: benches along the north wall with radar consoles, the magnetron rig, a dish, windows ----
  {
    const [X, , Z] = LAB;
    room(bi, X - 8, X + 8, Z - 5, Z + 5, 3.4, phMat("plaster", 1, 1, "#d8dccc"), phMat("wood", 1, 1, "#7a6a58"), unlit("#e2e2d6", 1));
    for (const x of [-5.6, -1.9, 2.0, 5.6]) northWindow(bi, X + x, 2.3, Z + 5, 1.5, 1.3);
    for (const x of [-5.0, -1.6, 1.8, 5.0]) labBench(bi, X + x, Z + 3.6, 3.0);
    for (const x of [-5.6, -4.2, -2.4, 3.0, 4.6]) radarConsole(bi, X + x, 0.93, Z + 3.7);
    magnetron(bi, RIG[0], RIG[1], RIG[2]);
    dish(bi, X + 7.0, Z + 3.2, 0.8);
    for (let k = 0; k < 6; k++) bi.add(box(X - 7 + k * 2.8, 3.3, Z + 1.5, 0.12, 0.08, 6.0), col("#5a5e62"));     // ceiling cable trays
    for (let k = 0; k < 5; k++) { bi.add(cyl(0.22, 0.3, 0.16, 12).translate(X - 6 + k * 3, 3.0, Z + 2.0), col("#2e3a34")); bi.add(new THREE.SphereGeometry(0.1, 8, 6).toNonIndexed().translate(X - 6 + k * 3, 2.9, Z + 2.0), unlit("#fff2d0", 1.3)); } // hanging lamps
    bi.add(box(X - 7.8, 1.1, Z + 0.5, 0.4, 2.2, 2.4), col("#5a6460"));                                           // a tall rack of equipment on the west wall
    for (let k = 0; k < 6; k++) bi.add(box(X - 7.58, 0.4 + k * 0.32, Z + 0.5, 0.02, 0.18, 2.0), col(k % 2 ? "#3a4440" : "#4a5450"));
    for (let k = 0; k < 4; k++) bi.add(box(X - 3 + k * 0.6, 2.95, Z + 4.96, 0.44, 0.34, 0.02), col(["#e2dcc8", "#c8d4dc", "#e2d0b0", "#d8e2d0"][k]));   // pinned diagrams (no writing)
    for (let k = 0; k < 3; k++) bi.add(box(X + 5.6 + k * 0.5, 0.95 + 0.12, Z + 3.5, 0.3, 0.24, 0.3), col(["#6a5a4a", "#4a5a6a", "#7a6a4a"][k]));   // boxes of spare tubes
  }
  // ---- the kitchen today: counters, a microwave, a fridge, a window over the sink, a table ----
  {
    const [X, , Z] = KITCHEN;
    room(bi, X - 5, X + 5, Z - 3, Z + 3, 2.7, phMat("plaster", 1, 1, "#f0ece2"), phMat("wood", 1, 1, "#b88a5a"), unlit("#f2f0ea", 1));
    counter(bi, X - 0.5, Z + 2.7, 4.8);
    microwave(bi, MICRO[0], MICRO[1], MICRO[2]);
    fridge(bi, X + 2.6, Z + 2.62);
    northWindow(bi, X - 1.8, 1.55, Z + 2.99, 1.0, 0.7);
    bi.add(box(X - 1.8, 0.92, Z + 2.62, 0.6, 0.03, 0.4), col("#c8ccd0"));                                         // the sink
    bi.add(box(X - 4.4, 0.72, Z + 0.6, 1.2, 0.05, 0.8), col("#d8b88a")); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bi.add(box(X - 4.4 + sx * 0.5, 0.36, Z + 0.6 + sz * 0.32, 0.05, 0.72, 0.05), col("#d8b88a"));
    for (let k = 0; k < 3; k++) bi.add(cyl(0.06, 0.05, 0.14, 10).translate(X - 2.6 + k * 0.2, 0.99, Z + 2.8), col(["#e8483a", "#f2c43a", "#4ab86a"][k]));   // jars
    bi.add(cyl(0.38, 0.4, 0.2, 16).translate(X + 3.8, 0.1, Z + 1.8), col("#a83a3a"));                                // the dog's bed
  }
  // ---- the ship's galley, late 1940s: steel walls, portholes, steel counters, the giant oven ----
  {
    const [X, , Z] = GALLEY;
    room(bi, X - 6, X + 6, Z - 3, Z + 2.4, 2.6, col("#c8ccc8"), col("#8a3a32"), unlit("#e2e6e2", 1));
    for (const x of [-4.2, -1.4, 3.6]) { bi.add(new THREE.CircleGeometry(0.42, 20).toNonIndexed().rotateY(Math.PI).translate(X + x, 1.6, Z + 2.39), col("#b8862a")); bi.add(new THREE.CircleGeometry(0.33, 20).toNonIndexed().rotateY(Math.PI).translate(X + x, 1.6, Z + 2.38), unlit("#9ac8e8", 1.05)); bi.add(new THREE.CircleGeometry(0.33, 20, Math.PI, Math.PI).toNonIndexed().rotateY(Math.PI).translate(X + x, 1.6, Z + 2.37), unlit("#2a6a9a", 1)); }
    galleyCounter(bi, X - 3.0, Z + 1.8, 3.4); galleyCounter(bi, X + 3.4, Z + 1.8, 2.6);
    SPOTS.galleyOven = V(X + 1.0, 0, Z + 1.75);
    for (let k = 0; k < 8; k++) bi.add(cyl(0.03, 0.03, 0.4, 6).translate(X - 5 + k * 1.3, 2.4, Z + 2.2), col("#6a6e72"));   // pipes
    bi.add(cyl(0.05, 0.05, 11.6, 8).rotateZ(Math.PI / 2).translate(X, 2.35, Z + 2.25), col("#6a6e72"));
    for (let k = 0; k < 6; k++) bi.add(cyl(0.12, 0.1, 0.18, 12).translate(X - 4.4 + k * 0.4, 2.05, Z + 2.25), col(["#8a6a4a", "#5a5e62"][k % 2]));   // hanging pans
  }
  void porthole;
  // ---- the molecule close-up: a dark box (the card itself is cast.ts's) ----
  { const [X, , Z] = SCOPE; room(bi, X - 6, X + 6, Z - 6, Z + 6, 8, col("#0a090c"), col("#0a090c"), unlit("#0a090c", 1)); }
  bi.build(inside);
  // the giant oven on its dolly, wheeled through the lab (shot 12; posed per frame)
  { const g2 = new THREE.Group(), gb = new Batch(); radarange(gb, T(0, 0, 0, 0)); gb.build(g2); g2.scale.setScalar(1.25); g2.position.copy(SPOTS.galleyOven); inside.add(g2); }
  const oven = new THREE.Group(); inside.add(oven);
  { const ob = new Batch(); dolly(ob, T(0, 0, 0, 0)); radarange(ob, T(0, 0.15, 0, 0)); ob.build(oven); oven.scale.setScalar(1.4); }

  // ======== THE TOWN, 1940s: TALL HOUSES, SHOP FRONTS WITH AWNINGS ========
  const town = mk(), bl = new Batch(), [LX, , LZ] = TOWN;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), cob);
  for (const s of [-1, 1]) bl.add(box(LX + 10, 0.06, LZ + s * 6.0, 300, 0.12, 4.0, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const LH = [{ wall: "#b8584a", shutter: "#2a3a2a", roof: "#5a4a4a" }, { wall: "#e8dcc0", shutter: "#3a4a5a", roof: "#6a4a3a" }, { wall: "#a8644a", shutter: "#2a3a4a", roof: "#5a4a42" }, { wall: "#d8c8a8", shutter: "#4a5a3a", roof: "#6a5040" }];
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 41), h = 9 + 4 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 12), w, 8, h, { ...LH[k % 4], key: "tn" + k });
    bl.add(box(LX + x + w / 2, 2.7, LZ + 7.5, w * 0.8, 0.06, 1.1), col(["#2a5a4a", "#c8352c", "#2a4a6a", "#e8c040"][k % 4])); x += w; }   // shop awnings
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 43), h = 9 + 4 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 12, Math.PI), w, 8, h, { ...LH[(k + 2) % 4], key: "ts" + k }); x += w; }
  for (let k = 0; k < 10; k++) { const x = LX - 30 + k * 10; bl.add(box(x, 3.4, LZ + 7.75, 0.08, 0.08, 0.5), col("#2a2a2e")); bl.add(box(x, 3.2, LZ + 7.5, 0.3, 0.4, 0.3), col("#e8e2c8")); }
  // a striped popcorn cart by a shop door
  { const cx = LX + 2.0, cz = LZ + 7.2; bl.add(box(cx, 0.8, cz, 1.2, 0.8, 0.6), col("#c8352c")); bl.add(box(cx, 1.5, cz, 1.1, 0.6, 0.55), unlit("#fff2c8", 1.05)); bl.add(box(cx, 1.85, cz, 1.3, 0.1, 0.7), col("#f2ece0"));
    for (const sx of [-1, 1]) bl.add(cyl(0.18, 0.18, 0.05, 12).rotateX(Math.PI / 2).translate(cx + sx * 0.45, 0.25, cz - 0.32), col("#2a2a2e")); }
  bl.build(town);

  // ======== TODAY: A STREET OF HOUSES ========
  const street = mk(), bs = new Batch(), [SX, , SZ] = STREET;
  const gglass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#a8d0ec").multiplyScalar(1.05) });
  bs.add(box(SX, -0.5, SZ, 800, 1, 800, 8), phMat("grass", 1, 1, "#6e9e48"));
  bs.add(box(SX, 0.02, SZ + 1.0, 200, 0.04, 2.2, 4), phMat("pave", 1, 1, "#c8c4bc"));
  bs.add(box(SX, 0.01, SZ - 3.0, 200, 0.02, 5.0, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (let k = 0; k < 6; k++) house90(bs, T(SX - 34 + k * 12, 0, SZ + 12), ["#e8d8b8", "#b8c8d8", "#d8c8b0", "#e8c8b8", "#c8d8c0", "#d8d0e0"][k], 3 + k, gglass, k % 2 === 0);
  for (let k = 0; k < 80; k++) bs.add(box(SX - 40 + k * 1.0, 0.45, SZ + 2.4, 0.08, 0.9, 0.04), col("#f2f0ea")); bs.add(box(SX, 0.75, SZ + 2.4, 80, 0.06, 0.03), col("#f2f0ea")); // a picket fence
  for (const x of [-24, -14, 2, 16, 28]) leafTree(bs, SX + x, SZ + 6, 6 + 0.1 * x, "#4e8a3a", x);
  for (let k = 0; k < 8; k++) leafTree(bs, SX - 30 + k * 9, SZ - 9, 6 + hash(k, 50), "#4e8a3a", k + 3);
  bs.build(street);
  // snow on the ground, the fence and the pavement edges (the cold day, shot 11)
  const snow = new THREE.Group(); street.add(snow);
  { const sb = new Batch(), w = unlit("#f4f7fb", 1.0), ws = col("#eef2f8");
    sb.add(box(SX, 0.012, SZ + 39.6, 300, 0.024, 75), ws); sb.add(box(SX, 0.03, SZ - 3.0, 300, 0.02, 5.2), col("#e2e8f0")); sb.add(box(SX, 0.012, SZ - 43.0, 300, 0.024, 75), ws);
    sb.add(box(SX, 0.79, SZ + 2.4, 80, 0.04, 0.08), w);
    for (let k = 0; k < 60; k++) sb.add(new THREE.SphereGeometry(0.25 + 0.3 * hash(k, 60), 8, 5).toNonIndexed().scale(1.6, 0.35, 1).translate(SX - 30 + k * 1.1, 0.03, SZ + 0.0 + 0.2 * hash(k, 61)), ws);
    for (const x of [-24, -14, 2, 16, 28]) sb.add(new THREE.SphereGeometry(2.2, 10, 6, 0, Math.PI * 2, 0, 1.2).toNonIndexed().translate(SX + x, 6 + 0.1 * x + 1.4, SZ + 6), ws);
    for (let k = 0; k < 8; k++) sb.add(new THREE.SphereGeometry(2.0, 10, 6, 0, Math.PI * 2, 0, 1.2).toNonIndexed().translate(SX - 30 + k * 9, 6 + hash(k, 50) + 1.3, SZ - 9), ws);
    sb.build(snow); }

  // ---- per-frame posing ----
  const all: Sets = { inside, town, street };
  root.userData.pose = (id: number, t: number) => {
    oven.visible = id === 12; snow.visible = id === 11;
    if (id === 12) { const w = walkAt(12, t); oven.position.set(w[0] + 0.9, 0, w[2] + 0.35); }
    (cob as unknown as { color: THREE.Color }).color.setScalar(1);
  };
  void cyl; void lam; void V;
  return all;
};
