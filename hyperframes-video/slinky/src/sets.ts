// The places of "The Spring That Walked", each built once into its own group, far apart in one scene and shown only in
// their own shots: the interiors (the 1943 shipyard instrument workshop with benches, gauges and the wall shelf; a home
// today with a staircase; the 1945 department store with its stepped ramp display; a small toy shop; the couple's
// parlour; the dark box for the close-up of one flip); a 1940s street of tall houses and shop awnings; a jungle clearing
// with tall trees. The walking spring itself is real 3D rings (spring.ts), posed per frame here.
// Poly Haven CC0 textures and models (assets.ts), our own low-poly props (props_slinky.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";
import { hash } from "./props_ny";
import { room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse } from "./props_electric";
import { labBench } from "./props_lab";
import { stairs, wallShelf, crate, books, gauge, springRows, sofa, bookcase, floorLamp, shopCounter, toyShelves, rampDisplay, jungleTree, bush } from "./props_slinky";
import { SpringRig, walkPath, staticSpring, flip, stackAt, stretched, SPRINGS } from "./spring";
import { phMat, place } from "./assets";
import { V3, WORK, HOME, STORE, TOYS, SCOPE, PARLOR, TOWN, FIELD, STEP_N, RISE, RUN, STAIR_X0, STAIR_Z, stairSpot, SHELF_PATH, RAMP_N, RAMP_RISE, RAMP_RUN, RAMP_X0, RAMP_Z, RAMP_TOP, rampSpot,
  SCOPE_A, SCOPE_B, SCOPE_SC, BRANCH, SHOTS, FPS, shotSpan, walkAt, FLIP, T_KNOCK, T_BOOKS, T_FLOOR, T_TIPS, T_WALKING, T_END, T_TREES, ST } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a flat pane on a +z wall, facing into the room (-z) */
const flat = (b: Batch, x: number, y: number, z: number, w: number, h: number, m: THREE.Material) => b.add(new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(x, y, z), m);
/** a window on the north wall (+z) of a room: frame, bright glass, glazing bars */
const northWindow = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  flat(b, x, y, z - 0.004, w + 0.14, h + 0.14, col("#f2eee4")); flat(b, x, y, z - 0.006, w, h, unlit("#cfe2f2", 1.12));
  flat(b, x, y, z - 0.008, 0.05, h, col("#f2eee4")); for (const f of [-0.17, 0.17]) flat(b, x, y + f * h, z - 0.008, w, 0.05, col("#f2eee4"));
  b.add(box(x, y - h / 2 - 0.06, z - 0.08, w + 0.24, 0.06, 0.16), col("#f2eee4"));
};
/** ceiling lamps along x */
const lamps = (b: Batch, x0: number, n: number, dx: number, y: number, z: number) => {
  for (let k = 0; k < n; k++) { b.add(cyl(0.3, 0.36, 0.12, 14).translate(x0 + k * dx, y + 0.05, z), col("#e8e2d4")); b.add(new THREE.SphereGeometry(0.12, 8, 6).toNonIndexed().translate(x0 + k * dx, y - 0.04, z), unlit("#fff6e0", 1.3)); }
};
/** a picture frame on a +z wall (a plain landscape: sky over a field, no figures) */
const picture = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  flat(b, x, y, z - 0.01, w + 0.1, h + 0.1, col("#6a4a2e")); flat(b, x, y + h * 0.2, z - 0.014, w, h * 0.6, unlit("#a8c8e0", 0.95)); flat(b, x, y - h * 0.3, z - 0.014, w, h * 0.4, unlit("#8aa868", 0.9));
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const cob = texM("cobHD", cobbleHD, 1, 1);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- the shipyard instrument workshop, 1943: benches along the north wall, gauges, the wall shelf of springs ----
  {
    const [X, , Z] = WORK;
    room(bi, X - 8, X + 8, Z - 5, Z + 5, 3.2, phMat("plaster", 1, 1, "#d6dccc"), phMat("lino", 1, 1, "#9a8a72"), unlit("#e8e8de", 1));
    for (const x of [-5.6, -2.6, 3.2, 6.0]) northWindow(bi, X + x, 2.25, Z + 5, 1.4, 1.0);
    for (const x of [-5.2, -2.2, 3.8]) labBench(bi, X + x, Z + 4.3, 2.8);
    springRows(bi, X + 3.8, 0.93, Z + 4.3, 2.4, 2);                                                            // finished springs on the right-hand bench
    for (const x of [-6.2, -5.0, -3.0, -1.6]) { bi.add(box(X + x, 1.0, Z + 4.35, 0.36, 0.16, 0.36), col("#5a6a72")); bi.add(cyl(0.06, 0.06, 0.12, 10).translate(X + x, 1.14, Z + 4.35), col("#b8a06a")); }   // instrument housings
    for (const [x, y] of [[-5.2, 1.6], [-4.6, 1.75], [-2.6, 1.6], [-1.6, 1.7], [3.0, 1.65], [4.4, 1.6]] as const) gauge(bi, X + x, y, Z + 5, 0.16);
    wallShelf(bi, X + 0.9, X + 2.1, 1.24, Z + 5);
    for (const x of [1.5, 1.85]) staticSpring(bi, X + x, 1.24, Z + 4.78);
    crate(bi, X + 0.72, Z + 4.66, 0.36, 0.9);
    books(bi, X + 0.34, Z + 4.6, 5);
    lamps(bi, X - 6, 5, 3, 3.0, Z + 2.0);
    bi.add(box(X - 7.8, 1.0, Z + 0.5, 0.4, 2.0, 2.4), col("#6a7a74"));                                          // a tall cabinet
    place("toolbox", inside, X - 4.6, 0.93, Z + 4.2, 1, 0.3);
  }
  // ---- a home today: the hall, a staircase going down toward +x, pictures, a door, a plant ----
  {
    const [X, , Z] = HOME;
    room(bi, X - 5, X + 5, Z - 3, Z + 3, 3.4, phMat("plaster", 1, 1, "#eae4d6"), phMat("wood", 1, 1, "#b88a5a"), unlit("#f2f0ea", 1));
    stairs(bi, STAIR_X0, STAIR_Z - 0.5, STAIR_Z + 0.5, STEP_N, RISE, RUN, 3.6);
    bi.add(box(X - 3.0, 2.4, Z + 2.0, 3.6, 0.04, 1.4), col("#c8b090"));                                         // under the landing
    for (const [x, y] of [[1.6, 1.7], [2.6, 1.9], [3.6, 1.6]] as const) picture(bi, X + x, y, Z + 3, 0.6, 0.45);
    bi.add(box(X + 4.3, 1.05, Z + 2.96, 0.95, 2.1, 0.06), col("#8a5a3a")); bi.add(new THREE.SphereGeometry(0.04, 8, 6).toNonIndexed().translate(X + 3.95, 1.0, Z + 2.9), col("#c8a04a"));
    bi.add(box(X + 1.0, 0.005, Z + 1.2, 2.4, 0.01, 1.0), col("#a8483a"));                                       // a hall runner
    place("plant", inside, X + 2.9, 0, Z + 2.6, 1, 0);
  }
  // ---- the department store, 1945: the stepped ramp display, counters, shelves of boxes, columns ----
  {
    const [X, , Z] = STORE;
    room(bi, X - 8, X + 8, Z - 4, Z + 4.4, 3.6, phMat("plaster", 1, 1, "#efe4cc"), phMat("terrazzo", 1, 1, "#d8cbb4"), unlit("#f2ecdc", 1));
    rampDisplay(bi, RAMP_X0, RAMP_Z, RAMP_N, RAMP_RISE, RAMP_RUN, RAMP_TOP);
    staticSpring(bi, RAMP_X0 - 0.3, RAMP_TOP, RAMP_Z + 0.08, 1.25);
    for (const x of [-5.2, 4.6]) shopCounter(bi, X + x, Z + 2.6, 3.0, "#7a4a2e");
    for (const x of [-5.6, -4.8, 4.0, 4.8]) staticSpring(bi, X + x, 0.94, Z + 2.55);
    for (const x of [-6.4, -3.4, 3.2, 6.2]) { bi.add(box(X + x, 1.6, Z + 4.2, 2.6, 2.4, 0.4), col("#c89a6a"));
      for (let r = 0; r < 4; r++) for (let k = 0; k < 6; k++) bi.add(box(X + x - 1.05 + k * 0.42, 0.6 + r * 0.55, Z + 3.95, 0.3, 0.3, 0.14), col(["#3a6aa8", "#e8c040", "#c8352c", "#4a8a5a"][(k + r) % 4])); }
    for (const x of [-4.0, 4.0]) bi.add(box(X + x, 1.8, Z + 0.2, 0.4, 3.6, 0.4), col("#e2d6bc"));
    lamps(bi, X - 6, 5, 3, 3.4, Z + 1.0);
    bi.add(box(X + 2.4, 0.4, Z + 1.9, 1.4, 0.8, 0.7), col("#c8352c")); bi.add(box(X + 2.4, 0.81, Z + 1.9, 1.46, 0.02, 0.76), col("#f2ece0"));   // the sales table (boxes are cast cards)
  }
  // ---- the toy shop, 1945: toy shelves, the counter, a spring sitting on it ----
  {
    const [X, , Z] = TOYS;
    room(bi, X - 4.5, X + 4.5, Z - 3, Z + 3, 3.0, phMat("plaster", 1, 1, "#e8dcc4"), phMat("wood", 1, 1, "#a87a4a"), unlit("#f2ecdc", 1));
    for (const x of [-2.6, 0.6, 3.4]) toyShelves(bi, X + x, Z + 3, 2.8);
    shopCounter(bi, X + 1.4, Z + 1.9, 2.4);
    staticSpring(bi, X + 0.9, 0.94, Z + 1.75);
    northWindow(bi, X - 4.0, 1.6, Z + 2.99, 0.01, 0.01);
    lamps(bi, X - 3, 3, 3, 2.8, Z + 0.5);
  }
  // ---- the parlour, 1943: sofa, bookcase, a standing lamp, a rug, a window ----
  {
    const [X, , Z] = PARLOR;
    room(bi, X - 4.5, X + 4.5, Z - 3, Z + 3, 2.9, phMat("plaster", 1, 1, "#e6d6b8"), phMat("wood", 1, 1, "#9a6a42"), unlit("#f2ecdc", 1));
    sofa(bi, X - 0.6, Z + 2.3); bookcase(bi, X + 2.4, Z + 3, 1.6, 2.1); bookcase(bi, X - 3.2, Z + 3, 1.2, 2.1); floorLamp(bi, X + 0.9, Z + 2.4);
    northWindow(bi, X - 0.6, 1.75, Z + 2.99, 1.4, 0.9);
    bi.add(cyl(1.4, 1.4, 0.01, 28).translate(X - 0.4, 0.005, Z + 1.3), col("#a8583a"));
    bi.add(box(X - 2.1, 0.3, Z + 2.2, 0.5, 0.6, 0.5), col("#6a4a2e")); bi.add(box(X - 2.1, 0.75, Z + 2.25, 0.36, 0.3, 0.24), col("#8a5a32"));   // a side table, a wireless set
    place("chair", inside, X + 3.4, 0, Z + 1.4, 1, -0.6);
  }
  // ---- the close-up: a dark box, a big two-block step ----
  {
    const [X, , Z] = SCOPE;
    room(bi, X - 6, X + 6, Z - 6, Z + 6, 8, col("#1a1620"), col("#1a1620"), unlit("#0a090c", 1));
    bi.add(box(SCOPE_A[0] + 0.15, SCOPE_A[1] / 2, Z, 0.9, SCOPE_A[1], 1.4), col("#c89a62"));
    bi.add(box(SCOPE_B[0] - 0.1, SCOPE_B[1] / 2, Z, 1.0, SCOPE_B[1], 1.4), col("#d8b07a"));
    bi.add(box(X - 1.7, 0.0, Z, 1.6, 0.02, 1.4), col("#b8885a"));
  }
  bi.build(inside); SPRINGS.build(inside);

  // ======== THE STREET, 1940s: TALL HOUSES, SHOP FRONTS WITH AWNINGS ========
  const town = mk(), bl = new Batch(), [LX, , LZ] = TOWN;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), cob);
  for (const s of [-1, 1]) bl.add(box(LX + 10, 0.06, LZ + s * 6.0, 300, 0.12, 4.0, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const LH = [{ wall: "#b8584a", shutter: "#2a3a2a", roof: "#5a4a4a" }, { wall: "#e8dcc0", shutter: "#3a4a5a", roof: "#6a4a3a" }, { wall: "#a8644a", shutter: "#2a3a4a", roof: "#5a4a42" }, { wall: "#d8c8a8", shutter: "#4a5a3a", roof: "#6a5040" }];
  const fronts: [number, number][] = [];
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 41), h = 9 + 4 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 12), w, 8, h, { ...LH[k % 4], key: "tn" + k });
    bl.add(box(LX + x + w / 2, 2.7, LZ + 7.5, w * 0.8, 0.06, 1.1), col(["#2a5a4a", "#c8352c", "#2a4a6a", "#e8c040"][k % 4])); fronts.push([LX + x + w / 2, w]); x += w; }
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 43), h = 9 + 4 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 12, Math.PI), w, 8, h, { ...LH[(k + 2) % 4], key: "ts" + k }); x += w; }
  for (let k = 0; k < 10; k++) { const x = LX - 30 + k * 10; bl.add(box(x, 3.4, LZ + 7.75, 0.08, 0.08, 0.5), col("#2a2a2e")); bl.add(box(x, 3.2, LZ + 7.5, 0.3, 0.4, 0.3), col("#e8e2c8")); }
  bl.add(box(LX + 0.2, 1.0, LZ + 7.96, 1.0, 2.0, 0.06), col("#5a3a26"));                                         // the couple's front door (shot 5)
  bl.build(town);
  // Christmas (shot 14): strings of coloured bulbs along the awnings, a wreath on each door
  const xmas = new THREE.Group(); town.add(xmas);
  { const xb = new Batch(), C = ["#ff5a4a", "#ffd24a", "#5ad26a", "#5aa8ff"];
    fronts.forEach(([x, w], k) => { for (let j = 0; j < 9; j++) { const u = j / 8, sx = x - w * 0.4 + u * w * 0.8; xb.add(new THREE.SphereGeometry(0.06, 8, 6).toNonIndexed().translate(sx, 3.25 - 0.25 * Math.sin(Math.PI * u), LZ + 7.0), unlit(C[(j + k) % 4], 1.5)); }
      xb.add(new THREE.TorusGeometry(0.22, 0.07, 6, 16).toNonIndexed().translate(x, 1.7, LZ + 7.9), col("#2e6a36")); xb.add(new THREE.SphereGeometry(0.05, 6, 4).toNonIndexed().translate(x, 1.5, LZ + 7.85), col("#c8352c")); });
    xb.build(xmas); }

  // ======== THE CLEARING: TALL TREES, BUSHES ========
  const field = mk(), bf = new Batch(), [FX, , FZ] = FIELD;
  bf.add(box(FX, -0.5, FZ, 200, 1, 200, 4), phMat("grass", 1, 1, "#9ab87a"));
  bf.add(cyl(0.26, 0.16, 7.6, 10).translate(BRANCH[0] + 1.8, 3.8, BRANCH[2] + 0.3), col("#6a5040"));
  { const br = box(0, 0, 0, 2.0, 0.13, 0.13); br.rotateZ(-0.18); br.translate(BRANCH[0] + 0.85, BRANCH[1] + 0.1, BRANCH[2] + 0.1); bf.add(br, col("#6a5040")); }
  for (let k = 0; k < 4; k++) bf.add(new THREE.IcosahedronGeometry(1.3 + 0.4 * hash(k, 7), 1).toNonIndexed().translate(BRANCH[0] + 1.8 + (hash(k, 8) - 0.5) * 2, 7.4 + hash(k, 9), BRANCH[2] + 0.9 + (hash(k, 10) - 0.5) * 1.6), col(["#3a7a3a", "#4a8a3a", "#2e6a36"][k % 3]));
  for (let k = 0; k < 34; k++) { const x = FX - 30 + 60 * hash(k, 21), z = FZ + 7 + 30 * hash(k, 22); if (Math.abs(x - BRANCH[0] - 1) < 3.5 && z < FZ + 10) continue; jungleTree(bf, x, z, 6 + 4 * hash(k, 23), k); }
  for (let k = 0; k < 9; k++) { const x = FX - 12 + 24 * hash(k, 51), z = FZ + 6.5 + 6 * hash(k, 52), h = 4.5 + 2.5 * hash(k, 53);
    if (Math.abs(x - BRANCH[0] - 1) < 3) continue;
    const tr = cyl(0.16, 0.11, h, 8); tr.rotateZ(0.12 * (hash(k, 54) - 0.5)); tr.translate(x, h / 2, z); bf.add(tr, col("#8a6a48"));
    for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2, fr = box(0, 0, 0, 2.0, 0.04, 0.5); fr.translate(1.0, 0, 0); fr.rotateZ(-0.45); fr.rotateY(a); fr.translate(x, h, z); bf.add(fr, col(j % 2 ? "#3e8a3a" : "#2e7a34")); } }
  for (let k = 0; k < 14; k++) bush(bf, FX - 14 + 28 * hash(k, 31), FZ + 6 + 3 * hash(k, 32), 1 + 0.5 * hash(k, 33), k);
  bf.build(field);
  place("crate", field, FX + 2.4, 0, FZ + 5.0, 1, 0.4);

  // ======== THE WALKING SPRING ========
  const rig = new SpringRig(root, 150);
  const span0 = (id: number) => shotSpan(id)[0] / FPS;
  /** the stairs path from step k0, one step per FLIP, the first flip starting at ts */
  const stairWalk = (k0: number, ts: number, t: number, kEnd = STEP_N) => { const path: V3[] = [], times: number[] = [];
    for (let i = k0; i <= kEnd; i++) { path.push(stairSpot(i)); times.push(ts + (i - k0) * FLIP); }
    return walkPath(path, times, t, 1, 0.1); };
  root.userData.pose = (id: number, t: number) => {
    xmas.visible = id === 14;
    (cob as unknown as { color: THREE.Color }).color.setScalar(1);
    if (id === 1) rig.set(stairWalk(0, span0(1) + 0.3, t));
    else if (id === 15) { const k0 = STEP_N - 4; rig.set(stairWalk(k0, T_END - 4 * FLIP, t)); }
    else if (id === 3 || id === 4) {
      // knocked off on "knocks": over the edge onto the crate at once; down to the books on "books", to the floor on "floor"
      rig.set(walkPath(SHELF_PATH, [T_KNOCK + 0.1, T_KNOCK + 0.75, T_BOOKS, T_FLOOR], t, 1, 0.12, 0.65));
    }
    else if (id === 9) { const t1 = ST[8].e + 0.2, u = Math.max(0, Math.min(1, (t - T_TIPS) / (t1 - T_TIPS))); rig.set(flip(SCOPE_A, SCOPE_B, u, SCOPE_SC, 34, 0.12), SCOPE_SC); }
    else if (id === 11) { // down the ramp, then again from the top
      const L = (RAMP_N - 1) * 0.45 + 0.8, k = t < T_WALKING ? 0 : Math.floor((t - T_WALKING) / L), ts = T_WALKING + k * L;
      const path: V3[] = [], times: number[] = []; for (let i = 0; i < RAMP_N; i++) { path.push(rampSpot(i)); times.push(ts + i * 0.45); }
      rig.set(t < T_WALKING ? stackAt(rampSpot(0), 34, 1.25) : walkPath(path, times, t, 1.25, 0.08), 1.25);
    }
    else if (id === 13) { // stretched from the radio man's pack up to the branch: longer as he walks away
      const w = walkAt(13, t), pack: V3 = [w[0] - 0.16, 1.25, w[2] + 0.05], up2 = Math.max(0, Math.min(1, (t - T_TREES) / 0.6));
      const top: V3 = t < T_TREES ? [w[0] + 0.18, 2.05, w[2] - 0.05] : [pack[0] + (BRANCH[0] - pack[0]) * up2, 2.05 + (BRANCH[1] - 2.05) * up2, pack[2] + (BRANCH[2] - pack[2]) * up2];
      const mid: V3 = [(pack[0] + top[0]) / 2, (pack[1] + top[1]) / 2 - 0.25, (pack[2] + top[2]) / 2];
      rig.set(stretched([pack, mid, top], 90), 0.75);
    }
    else rig.set(null);
  };
  void STORE; void SHOTS; void stackAt; void RAMP_Z;
  return { inside, town, field };
};
