// The places of "The Dog Who Invented Velcro", each built once into its own group, far apart in one scene and shown only
// in their own shots: a Swiss mountain meadow with a dirt path, burdock clumps, spruces, a chalet and snowy peaks; the
// interiors (George's workshop by day and by night, a Lyon weaver's room with a big loom, a fashion salon with a
// runway, a space station cabin, the view down the microscope); a Lyon street of tall shuttered houses; a front garden,
// pavement and lawn today. Poly Haven CC0 textures (assets.ts), our own low-poly props (props_burr.ts and the earlier
// shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, lam, unlit, V } from "./geo";
import { hash } from "./props_ny";
import { leafTree, spruce } from "./props_wtc";
import { house90, room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse, chandelier } from "./props_electric";
import { microscope } from "./props_mould";
import { burdock, peak, chalet, railFence, desk, workbench, heatLamp, loom, runway, giltChair, porthole, pouch } from "./props_burr";
import { phMat } from "./assets";
import { T_STICK } from "./story";
import { ALPS, WORK, LOOM, RUNWAY, CAPS, SCOPE, LYON, STREET, PARK, DESK } from "./story";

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

  // ======== THE ALPS, 1941: A MEADOW PATH, BURDOCK, SPRUCES, A CHALET, SNOWY PEAKS ========
  const alps = mk(), ba = new Batch(), [AX, , AZ] = ALPS;
  ba.add(box(AX + 40, -0.5, AZ, 900, 1, 900, 10), phMat("grass", 1, 1, "#7aa84e"));
  ba.add(box(AX + 35, 0.012, AZ, 160, 0.024, 1.5), col("#b89a6a"));                              // the dirt path
  for (let k = 0; k < 60; k++) ba.add(box(AX - 40 + k * 2.6 + 1.2 * hash(k, 1), 0.02, AZ + (hash(k, 2) - 0.5) * 1.1, 0.16, 0.03, 0.12), col("#9a8a6a")); // pebbles
  railFence(ba, AX - 40, AZ + 3.2, AX + 110, AZ + 3.2);
  // burdock along the path where the burrs catch (shot 3, x 24..50) and a few further on (shot 16)
  for (let k = 0; k < 14; k++) burdock(ba, AX + 24 + k * 2.0 + 0.8 * hash(k, 3), AZ + 1.15 + 0.5 * hash(k, 4), 0.9 + 0.35 * hash(k, 5), k);
  for (let k = 0; k < 6; k++) burdock(ba, AX + 52 + k * 3.0, AZ + 1.3 + 0.4 * hash(k, 8), 0.8 + 0.3 * hash(k, 9), k + 5);
  for (let k = 0; k < 40; k++) { const x = AX - 60 + k * 4.6 + 3 * hash(k, 10), z = AZ + 9 + 30 * hash(k, 11); spruce(ba, x, z, 7 + 6 * hash(k, 12)); }
  for (let k = 0; k < 30; k++) spruce(ba, AX - 60 + k * 6 + 3 * hash(k, 13), AZ - 12 - 20 * hash(k, 14), 7 + 5 * hash(k, 15));
  chalet(ba, T(AX - 6, 0, AZ + 24, 0)); chalet(ba, T(AX + 72, 0, AZ + 28, 0.2), 8, 6);
  for (let k = 0; k < 14; k++) peak(ba, AX - 420 + k * 70 + 30 * hash(k, 16), AZ + 560 + 260 * hash(k, 17), 120 + 80 * hash(k, 18), 150 + 120 * hash(k, 19), k);
  for (let k = 0; k < 10; k++) { const x = AX - 40 + k * 16, z = AZ + 50 + 20 * hash(k, 20); ba.add(new THREE.SphereGeometry(14 + 6 * hash(k, 21), 10, 6).toNonIndexed().scale(1.6, 0.35, 1).translate(x, -1, z), col("#6e9e46")); } // rolling hills
  for (let k = 0; k < 80; k++) ba.add(new THREE.SphereGeometry(0.05, 6, 4).toNonIndexed().translate(AX - 30 + 140 * hash(k, 22), 0.08, AZ + 2.0 + 6 * hash(k, 23)), col(["#f2f0ea", "#e8c83a", "#c86ab8"][k % 3])); // wildflowers
  ba.build(alps);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- George's workshop: the desk and microscope under one window, a workbench, shelves, the dog's basket ----
  {
    const [X, , Z] = WORK;
    room(bi, X - 6, X + 6, Z - 5, Z + 5, 3.2, phMat("plaster", 1, 1, "#e8dcc0"), phMat("wood", 1, 1, "#9a7048"), unlit("#e6dcc8", 1));
    for (const x of [-3.4, 0.3, 3.6]) northWindow(bi, X + x, 2.0, Z + 5, 1.4, 1.5);
    desk(bi, X + 0.3, Z + 3.5);
    workbench(bi, X - 3.6, Z + 3.6, 3.4);
    bi.add(box(X + 3.8, 1.2, Z + 4.6, 2.4, 2.4, 0.6), col("#6a4a30")); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) bi.add(box(X + 2.8 + j * 0.38, 0.4 + k * 0.6, Z + 4.4, 0.08, 0.32, 0.24), col(["#7a2a2a", "#2a4a6a", "#5a5a2a", "#3a2a4a", "#8a6a3a"][(j + k) % 5]));
    bi.add(cyl(0.45, 0.4, 0.22, 16).translate(X + 5.0, 0.11, Z + 2.6), col("#8a6a3a")); bi.add(cyl(0.38, 0.38, 0.1, 16).translate(X + 5.0, 0.2, Z + 2.6), col("#a83a3a")); // the dog's basket
    bi.add(box(X - 5.7, 1.0, Z + 0.5, 0.5, 2.0, 1.6), col("#5a5048"));   // a cupboard on the west wall
    for (let k = 0; k < 3; k++) bi.add(box(X - 1.6 + k * 0.5, 2.6, Z + 4.96, 0.36, 0.48, 0.02), col(["#d8c8a8", "#c8d4dc", "#e2d0b0"][k]));   // pinned sketches (no writing)
    SPOTS.basket = V(X + 5.0, 0.2, Z + 2.6);
  }
  // night: dark window panes over the bright ones, a red heat lamp on the desk
  const night = new THREE.Group(); inside.add(night);
  { const nb = new Batch(); for (const x of [-3.4, 0.3, 3.6]) flat(nb, WORK[0] + x, 2.0, WORK[2] + 5 - 0.012, 1.4, 1.5, unlit("#1a2240", 1)); heatLamp(nb, WORK[0] + 1.1, 0.91, WORK[2] + 3.4);
    nb.add(new THREE.PlaneGeometry(12.2, 10.2).toNonIndexed().rotateX(Math.PI / 2).translate(WORK[0], 3.14, WORK[2]), unlit("#4a3a34", 1));   // the ceiling in lamplight
    nb.build(night); SPOTS.lamp = V(WORK[0] + 1.1, 1.4, WORK[2] + 3.4); }
  // ---- the weaver's room in Lyon: a big hand loom, yarn on shelves ----
  {
    const [X, , Z] = LOOM;
    room(bi, X - 5, X + 5, Z - 4, Z + 4, 3.4, phMat("plaster", 1, 1, "#e2d4b8"), phMat("wood", 1, 1, "#8a6040"), unlit("#e2d6c2", 1));
    for (const x of [-2.6, 2.4]) northWindow(bi, X + x, 2.1, Z + 4, 1.3, 1.6);
    loom(bi, T(X - 0.6, 0, Z + 1.85, 0)); SPOTS.loom = V(X - 0.6, 0.0, Z + 0.6);
    for (let k = 0; k < 3; k++) { bi.add(box(X + 3.6, 0.6 + k * 0.7, Z + 3.6, 2.0, 0.05, 0.5), col("#6a4a30")); for (let j = 0; j < 6; j++) bi.add(cyl(0.11, 0.11, 0.3, 10).translate(X + 2.8 + j * 0.3, 0.78 + k * 0.7, Z + 3.6), col(["#c8352c", "#e8c040", "#3a6a9a", "#efe6d0", "#4a7a4a", "#8a4a8a"][(j + k) % 6])); }
    bi.add(box(X - 4.2, 0.9, Z + 3.3, 1.4, 0.06, 0.8), col("#8a6242")); for (let k = 0; k < 5; k++) bi.add(box(X - 4.2, 0.95 + k * 0.05, Z + 3.3, 1.2 - k * 0.1, 0.05, 0.6), col(["#e6dcc4", "#c8b898", "#d8ccb0"][k % 3])); // folded cloth
  }
  // ---- the fashion salon: a runway, gilt chairs, red curtains, chandeliers ----
  {
    const [X, , Z] = RUNWAY;
    room(bi, X - 14, X + 14, Z - 7, Z + 7, 5.0, phMat("plaster", 1, 1, "#efe2c8"), phMat("wood", 1, 1, "#7a4a2e"), unlit("#ece0c8", 1));
    runway(bi, X, Z, 22, 1.6);
    for (let k = 0; k < 9; k++) bi.add(box(X - 12 + k * 3, 2.5, Z + 6.9, 2.6, 5.0, 0.15), col(k % 2 ? "#8a2a32" : "#9a3038"));   // curtain folds
    for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) giltChair(bi, T(X - 10 + k * 1.5, 0, Z + 1.7 + r * 1.0, 0));
    for (let k = 0; k < 4; k++) chandelier(bi, X - 9 + k * 6, 4.6, Z + 1.0, 0.8);
    SPOTS.runway = V(X, 0.4, Z);
  }
  // ---- the space cabin: pale panels, handrails, portholes, pouches stuck to the walls ----
  {
    const [X, , Z] = CAPS;
    room(bi, X - 5, X + 5, Z - 2.2, Z + 2.0, 2.6, col("#d8dce2"), col("#b8bec8"), unlit("#e4e8ee", 1));
    for (let k = 0; k < 10; k++) { flat(bi, X - 4.5 + k, 1.3, Z + 1.99, 0.92, 2.2, col(k % 2 ? "#cdd2da" : "#d4d8e0")); bi.add(box(X - 4.5 + k, 0.4, Z + 1.92, 0.7, 0.3, 0.1), col(["#8a929e", "#3a6aa8", "#9aa2ae"][k % 3])); }
    for (const y of [0.9, 2.1]) bi.add(cyl(0.025, 0.025, 9.6, 8).rotateZ(Math.PI / 2).translate(X, y, Z + 1.85), col("#e8b83a"));   // handrails
    for (const x of [-2.2, 1.8]) porthole(bi, X + x, 1.55, Z + 2.0, 0.34);
    const PC = ["#e8743a", "#3a8ad8", "#4ab86a", "#d84a4a", "#e8c43a"];
    for (let k = 0; k < 12; k++) { const x = X - 4.2 + k * 0.72, y = 1.2 + 0.5 * hash(k, 31); if (Math.abs(x - X + 2.2) < 0.55 || Math.abs(x - X - 1.8) < 0.55) continue; pouch(bi, x, y, Z + 1.98, PC[k % 5]); }
    for (let k = 0; k < 6; k++) bi.add(box(X - 4 + k * 1.6, 2.4, Z - 2.0, 1.2, 0.3, 0.3), col("#aab2bc"));   // ceiling lockers
    SPOTS.wall = V(X + 0.6, 1.5, Z + 1.95);
  }
  // ---- the microscope view: a dark box (the card itself is cast.ts's) ----
  { const [X, , Z] = SCOPE; room(bi, X - 6, X + 6, Z - 6, Z + 6, 8, col("#0a090c"), col("#0a090c"), unlit("#0a090c", 1)); }
  bi.build(inside);
  { const ms = new THREE.Group(), mb = new Batch(); microscope(mb, 0, 0, 0); mb.build(ms); ms.scale.setScalar(2.2); ms.position.set(DESK[0], 0.91, DESK[2]); inside.add(ms); }
  // the pouch the astronaut sticks on (shown only once it is on the wall)
  const stuck = new THREE.Group(); inside.add(stuck);
  { const sb = new Batch(); pouch(sb, SPOTS.wall.x, SPOTS.wall.y, CAPS[2] + 1.97, "#e8743a", 2.6); sb.build(stuck); }

  // ======== LYON, 1940s: TALL SHUTTERED HOUSES, SHOP FRONTS, A COBBLED STREET ========
  const lyon = mk(), bl = new Batch(), [LX, , LZ] = LYON;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), cob);
  for (const s of [-1, 1]) bl.add(box(LX + 10, 0.06, LZ + s * 6.0, 300, 0.12, 4.0, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const LH = [{ wall: "#e8dcc0", shutter: "#3a5a7a", roof: "#a8584a" }, { wall: "#d8a860", shutter: "#2a5a4a", roof: "#9a4a3a" }, { wall: "#e0b0a0", shutter: "#4a5a6a", roof: "#a8584a" }, { wall: "#f0e6d0", shutter: "#5a7a4a", roof: "#8a4a3a" }];
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 41), h = 12 + 4 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 12), w, 8, h, { ...LH[k % 4], key: "ly" + k });
    bl.add(box(LX + x + w / 2, 2.7, LZ + 7.5, w * 0.8, 0.06, 1.1), col(["#2a5a4a", "#8a2a2a", "#2a4a6a", "#6a5a2a"][k % 4])); x += w; }   // shop awnings
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 43), h = 12 + 4 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 12, Math.PI), w, 8, h, { ...LH[(k + 2) % 4], key: "ls" + k }); x += w; }
  for (let k = 0; k < 10; k++) { const x = LX - 30 + k * 10; bl.add(box(x, 3.4, LZ + 7.75, 0.08, 0.08, 0.5), col("#2a2a2e")); bl.add(box(x, 3.2, LZ + 7.5, 0.3, 0.4, 0.3), col("#e8e2c8")); }
  for (let k = 0; k < 6; k++) bl.add(box(LX - 20 + k * 14, 0.5, LZ + 7.6, 0.8, 1.0, 0.5), col("#7a5a3a"));   // bolts of cloth on stands by the doors
  bl.build(lyon);

  // ======== TODAY: A FRONT GARDEN AND PAVEMENT, THE LAWN ACROSS THE ROAD ========
  const street = mk(), bs = new Batch(), [SX, , SZ] = STREET;
  const gglass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#a8d0ec").multiplyScalar(1.05) });
  bs.add(box(SX, -0.5, SZ, 800, 1, 800, 8), phMat("grass", 1, 1, "#6e9e48"));
  bs.add(box(SX, 0.02, SZ + 1.0, 200, 0.04, 2.2, 4), phMat("pave", 1, 1, "#c8c4bc"));
  bs.add(box(SX, 0.01, SZ - 3.0, 200, 0.02, 5.0, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (let k = 0; k < 6; k++) house90(bs, T(SX - 34 + k * 12, 0, SZ + 12), ["#e8d8b8", "#b8c8d8", "#d8c8b0", "#e8c8b8", "#c8d8c0", "#d8d0e0"][k], 3 + k, gglass, k % 2 === 0);
  for (let k = 0; k < 80; k++) bs.add(box(SX - 40 + k * 1.0, 0.45, SZ + 2.4, 0.08, 0.9, 0.04), col("#f2f0ea")); bs.add(box(SX, 0.75, SZ + 2.4, 80, 0.06, 0.03), col("#f2f0ea")); // a picket fence
  for (const x of [-24, -14, 2, 16, 28]) leafTree(bs, SX + x, SZ + 6, 6 + 0.1 * x, "#4e8a3a", x);
  // the lawn across the road: a few trees and benches, a path
  const [PX, , PZ] = PARK;
  for (const [x, z] of [[-9, 4], [8, 2], [-14, -8], [12, -10], [-4, -16], [6, -20]]) leafTree(bs, PX + x, PZ + z, 6 + 0.1 * x, "#4e8a3a", x + z);
  for (const x of [-5, 5]) { bs.add(box(PX + x, 0.45, PZ + 9, 1.8, 0.08, 0.5), col("#8a6242")); bs.add(box(PX + x, 0.75, PZ + 9.25, 1.8, 0.4, 0.06), col("#8a6242")); }
  bs.build(street);

  // ---- per-frame posing ----
  const all: Sets = { alps, inside, lyon, street };
  root.userData.pose = (id: number, _t: number) => {
    night.visible = id === 10;
    stuck.visible = id === 14 && _t >= T_STICK + 0.2;
    (cob as unknown as { color: THREE.Color }).color.setScalar(1);
  };
  void cyl;
  return all;
};
