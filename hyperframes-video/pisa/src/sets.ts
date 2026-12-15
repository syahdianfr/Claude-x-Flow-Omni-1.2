// The places of "The Tower That Leaned Too Soon", each built once into its own group, far apart in one scene and shown
// only in their own shots: the cathedral square (lawn, paths, a generic striped basilica, the city wall, cypresses, the
// tower; era groups switched per shot: the 1173 building site, the overgrown pause, the 1934 grout works, the 1990s
// railing, gate, lead weights and drill); a medieval street; the interiors (a kid's bedroom with a soft bed and a pillow,
// and a dark box holding a cutaway block of ground with a small tower on it). The tower grows and leans per frame.
// Poly Haven CC0 textures and models (assets.ts), our own low-poly props (props_pisa.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, unlit } from "./geo";
import { hash } from "./props_ny";
import { room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse, cypress } from "./props_electric";
import { pisaTower, crane, blocks, basilica, cityWall, mixer, drillRig, leadStack, railing, gateLeaf, softBed, TW_R } from "./props_pisa";
import { phMat, place } from "./assets";
import { PIAZZA, STREET, BEDROOM, CUT, TOWER, CUT_SC, CUT_T, STACK, SHOTS, FPS, shotSpan, ST, smooth, clamp01,
  T_ONE, T_SECOND, T_THIRD, T_TIP, T_AGAIN, T_MORE1, T_WEIGHT, T_SINKS, T_MORE2, T_CLOSES, T_LEAD, T_STRAIGHT, T_METRE, T_OPENS, LEAN } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read */
export const SPOTS: Record<string, THREE.Vector3> = {};
/** the square's tower scale and radius */
export const TS = 0.8, TR = TW_R * TS;
/** the gate in the railing (front of the tower, on the path): hinge x, z, width */
export const GATE = { x: PIAZZA[0] - 1.4, z: TOWER[2] - 6.04, w: 2.8 };
/** how many lead ingots are on the stack at time t (shot 12 / 13) */
export const leadAt = (t: number) => Math.round(36 * clamp01((t - T_LEAD + 0.6) / 3.2));

/** a flat pane on a +z wall, facing into the room (-z) */
const flat = (b: Batch, x: number, y: number, z: number, w: number, h: number, m: THREE.Material) => b.add(new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(x, y, z), m);
const northWindow = (b: Batch, x: number, y: number, z: number, w: number, h: number) => {
  flat(b, x, y, z - 0.004, w + 0.14, h + 0.14, col("#f2eee4")); flat(b, x, y, z - 0.006, w, h, unlit("#cfe2f2", 1.12));
  flat(b, x, y, z - 0.008, 0.05, h, col("#f2eee4")); for (const f of [-0.17, 0.17]) flat(b, x, y + f * h, z - 0.008, w, 0.05, col("#f2eee4"));
  b.add(box(x, y - h / 2 - 0.06, z - 0.08, w + 0.24, 0.06, 0.16), col("#f2eee4"));
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = (p: THREE.Object3D = root) => { const g = new THREE.Group(); p.add(g); return g; };

  // ======== THE CATHEDRAL SQUARE ========
  const field = mk(), bf = new Batch(), [PX, , PZ] = PIAZZA;
  bf.add(box(PX, -0.5, PZ + 30, 400, 1, 400, 4), phMat("grass", 1, 1, "#a8c47a"));
  bf.add(box(PX, 0.02, PZ + 8, 300, 0.04, 5.0, 4), phMat("pave", 1, 1, "#e2dccc"));                 // the path along the square
  bf.add(box(PX, 0.03, (TOWER[2] + PZ + 10.45) / 2, 3.0, 0.04, TOWER[2] - PZ - 10.45, 4), phMat("pave", 1, 1, "#e2dccc"));          // the path up to the tower
  bf.add(cyl(TR + 3.2, TR + 3.2, 0.05, 40).translate(TOWER[0], 0.025, TOWER[2]), phMat("pave", 1, 1, "#d8d0bc"));
  basilica(bf, PX + 34, PZ + 40, 46, 16);
  bf.add(new THREE.CylinderGeometry(9, 9, 12, 24).toNonIndexed().translate(PX + 72, 6, PZ + 44), col("#f2ece0"));   // a round baptistery
  bf.add(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1, 0.8, 1).translate(PX + 72, 12, PZ + 44), col("#c8b8a0"));
  cityWall(bf, PX - 140, PX + 140, PZ + 78, 9);
  for (let k = 0; k < 12; k++) cypress(bf, PX - 60 + k * 9 + 3 * hash(k, 3), PZ + 70 + 3 * hash(k, 4), 9 + 3 * hash(k, 5));
  for (let k = 0; k < 6; k++) { const x = PX - 40 - 12 * k, z = PZ + 30 + 10 * hash(k, 9); bf.add(box(x, 4.5, z, 10, 9, 8), col(["#e8c89a", "#d8a07a", "#f0dcb4"][k % 3])); bf.add(box(x, 9.4, z, 10.4, 0.8, 8.4), col("#b8684a")); }
  bf.build(field);
  const tower = pisaTower(field, TOWER[0], TOWER[2], TS);
  // ---- era groups ----
  const site = mk(field), weeds = mk(field), works34 = mk(field), modern = mk(field), lead = mk(field), drill = mk(field), gate = mk(field);
  { const b = new Batch(); blocks(b, PX - 7, PZ + 13, 12, 1); blocks(b, PX + 6.5, PZ + 14, 9, 2);
    for (let k = 0; k < 4; k++) b.add(box(PX - 9 + k * 1.1, 0.1, PZ + 16, 0.25, 0.2, 3.2), col("#8a6440"));   // timbers on the ground
    b.add(box(TOWER[0], 0.02, TOWER[2], 14, 0.04, 14), col("#b89a74"));                                       // trodden earth round the works
    b.build(site); place("ladder", site, PX - 4.6, 0, TOWER[2] - 4.8, 1, 0.3); place("bucket", site, PX + 4.0, 0, PZ + 12.5, 1, 0); }
  { const b = new Batch(); for (let k = 0; k < 26; k++) { const a = k * 2.4, r = TR + 1 + 4 * hash(k, 7);
      b.add(new THREE.IcosahedronGeometry(0.35 + 0.4 * hash(k, 8), 0).toNonIndexed().scale(1, 0.7, 1).translate(TOWER[0] + Math.cos(a) * r, 0.2, TOWER[2] + Math.sin(a) * r), col(["#6a8a3a", "#7a9a4a", "#5a7a34"][k % 3])); }
    blocks(b, PX - 7, PZ + 13, 5, 1); b.build(weeds); }
  { const b = new Batch(); mixer(b, TOWER[0] + 4.0, TOWER[2] - 7.5, 0.3);
    for (let k = 0; k < 5; k++) b.add(box(TOWER[0] + 6.5 + k * 0.5, 0.12, TOWER[2] - 8.5, 0.45, 0.24, 0.7), col("#d8ccb0"));     // cement sacks
    b.build(works34); }
  { const b = new Batch(), R = TR + 3.0, n = 28;
    for (let i = 0; i < n; i++) { const a0 = (i / n) * Math.PI * 2, a1 = ((i + 1) / n) * Math.PI * 2, mid = (a0 + a1) / 2;
      if (Math.abs(Math.sin(mid) + 1) < 0.02 || (Math.sin(mid) < -0.97)) continue;   // leave the gate gap at the front (-z)
      railing(b, TOWER[0] + Math.cos(a0) * R, TOWER[2] + Math.sin(a0) * R, TOWER[0] + Math.cos(a1) * R, TOWER[2] + Math.sin(a1) * R); }
    b.build(modern); }
  { const b = new Batch(); drillRig(b, TOWER[0] + TR + 5.4, TOWER[2] - 4.2, Math.PI); b.build(drill); }
  // the gate: two leaves at the front of the railing, swinging in
  const leafL = mk(gate), leafR = mk(gate);
  { const b1 = new Batch(); gateLeaf(b1, GATE.w / 2); b1.build(leafL); leafL.position.set(GATE.x, 0, GATE.z);
    const b2 = new Batch(); gateLeaf(b2, GATE.w / 2); b2.build(leafR); leafR.position.set(GATE.x + GATE.w, 0, GATE.z); leafR.rotation.y = Math.PI; }
  // the lead stack is rebuilt per count (cached)
  const leadCache = new Map<number, THREE.Group>();
  const leadN = (n: number) => { lead.children.forEach((c) => (c.visible = false)); let g = leadCache.get(n);
    if (!g) { g = new THREE.Group(); const b = new Batch(); leadStack(b, TOWER[0] + TR + 2.0, TOWER[2], n); b.build(g); lead.add(g); leadCache.set(n, g); }
    g.visible = true; };

  // ======== THE MEDIEVAL STREET ========
  const town = mk(), bl = new Batch(), [LX, , LZ] = STREET;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), texM("cobHD", cobbleHD, 1, 1));
  const LH = [{ wall: "#d8b88a", shutter: "#4a3a2a", roof: "#a85a3a" }, { wall: "#e8d8b8", shutter: "#3a4a3a", roof: "#9a4a32" }, { wall: "#c89a6a", shutter: "#4a3a3a", roof: "#a86a44" }, { wall: "#e2c8a0", shutter: "#3a3a4a", roof: "#8a4a34" }];
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 41), h = 9 + 4 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 10), w, 8, h, { ...LH[k % 4], timber: k % 2 === 0, key: "mn" + k }); x += w; }
  for (let k = 0, x = -40; x < 70; k++) { const w = 6 + 2 * hash(k, 43), h = 9 + 4 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 10, Math.PI), w, 8, h, { ...LH[(k + 2) % 4], timber: k % 2 === 1, key: "ms" + k }); x += w; }
  bl.build(town);
  place("barrel", town, LX + 3, 0, LZ + 5.7, 1, 0); place("crate", town, LX - 6, 0, LZ + 5.8, 1, 0.3);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- a kid's bedroom: the soft bed along the north wall, a pillow, a bookshelf, a window ----
  {
    const [X, , Z] = BEDROOM;
    room(bi, X - 4.5, X + 4.5, Z - 3, Z + 3.2, 2.9, phMat("plaster", 1, 1, "#e6dcc8"), phMat("wood", 1, 1, "#b08458"), unlit("#f2ecdc", 1));
    softBed(bi, X + 0.4, Z + 2.4);
    northWindow(bi, X - 2.4, 1.7, Z + 3.19, 1.2, 0.9);
    bi.add(box(X + 3.2, 0.9, Z + 2.95, 1.4, 1.8, 0.4), col("#7a5a3a"));
    for (let k = 0; k < 10; k++) bi.add(box(X + 2.65 + k * 0.12, 1.0 + 0.6 * (k % 2), Z + 2.88, 0.09, 0.32, 0.26), col(["#c8352c", "#3a6aa8", "#e8c040", "#4a8a5a"][k % 4]));
    bi.add(cyl(1.1, 1.1, 0.01, 24).translate(X - 0.9, 0.005, Z + 1.2), col("#d8784a"));
  }
  // the pillow and the book stack (in their own group: the stack leans and grows per frame)
  const stackG = mk(inside), pillow = new Batch();
  pillow.add(new THREE.SphereGeometry(1, 16, 10).toNonIndexed().scale(0.26, 0.08, 0.42).translate(STACK[0] - 0.16, 0.8, STACK[2]), col("#fbf8f2"));
  pillow.build(inside);
  const BOOKC = ["#c8352c", "#3a6aa8", "#e8c040", "#4a8a5a", "#8a4a8a", "#d8783a", "#2e6a6a"];
  const books: THREE.Group[] = [];
  for (let k = 0; k < 7; k++) { const g = new THREE.Group(), b = new Batch(); b.add(box(0, 0.045, 0, 0.42 + 0.04 * hash(k, 2), 0.09, 0.3), col(BOOKC[k])); b.add(box(0.012, 0.045, 0.004, 0.4, 0.07, 0.3), col("#f6f0e0")); b.build(g); g.position.y = k * 0.092; stackG.add(g); books.push(g); }
  stackG.position.set(STACK[0], STACK[1], STACK[2]);
  // ---- the cutaway: a dark box, a block of ground: firm sand on the north (+x), soft clay on the south (-x) ----
  {
    const [X, , Z] = CUT;
    room(bi, X - 6, X + 6, Z - 6, Z + 6, 8, col("#1c1a22"), col("#1c1a22"), unlit("#0c0b10", 1));
    const top = CUT_T[1];
    bi.add(box(X + 0.9, top / 2, CUT_T[2], 1.8, top, 1.2), col("#d8b87a"));   // sand
    bi.add(box(X - 0.9, (top - 0.18) / 2, CUT_T[2], 1.8, top - 0.18, 1.2), col("#8a6e58"));   // soft clay, sunk lower
    bi.add(box(X - 0.9, top - 0.18 + 0.01, CUT_T[2], 1.8, 0.02, 1.2), col("#6a8a44"));      // its sagging skin of grass
    for (let k = 0; k < 5; k++) { const y = 0.15 + k * 0.22; bi.add(box(X + 0.9, y, CUT_T[2] - 0.61, 1.8, 0.03, 0.01), col("#c4a066")); bi.add(box(X - 0.9, y + 0.05 * Math.sin(k), CUT_T[2] - 0.61, 1.8, 0.04, 0.01), col("#5e5044")); }
    for (let k = 0; k < 14; k++) bi.add(new THREE.SphereGeometry(0.03, 6, 4).toNonIndexed().translate(X - 1.7 + 1.6 * hash(k, 3), 0.15 + 0.9 * hash(k, 4), CUT_T[2] - 0.62), col("#e8e0d0"));   // shells in the clay
    bi.add(box(X + 0.9, top + 0.01, CUT_T[2], 1.8, 0.02, 1.2), col("#8aa85a"));   // a skin of grass on the sand
  }
  bi.build(inside);
  const miniH = mk(inside); miniH.position.y = CUT_T[1]; const mini = pisaTower(miniH, CUT_T[0], CUT_T[2], CUT_SC);

  // ======== POSING ========
  const span0 = (id: number) => shotSpan(id)[0] / FPS;
  const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
  const ramp = (t: number, t0: number, t1: number) => smooth((t - t0) / Math.max(0.05, t1 - t0));
  /** a floor popping up over 0.35 s from t0 */
  const pop = (t: number, t0: number) => clamp01((t - t0) / 0.35);
  root.userData.pose = (id: number, t: number) => {
    const era = SHOTS[id - 1].era;
    site.visible = era === "1173" || era === "1272"; weeds.visible = era === "pause"; works34.visible = era === "1934";
    modern.visible = era === "1990" || era === "fix" || era === "today"; gate.visible = modern.visible;
    drill.visible = era === "fix" && id === 12; lead.visible = era === "fix";
    // the gate: open except while closed in 1990 and during the works
    const swing = (u: number) => { leafL.rotation.y = -u * 1.45; leafR.rotation.y = Math.PI + u * 1.45; };
    if (id === 11) swing(1 - ramp(t, T_CLOSES - 0.6, T_CLOSES + 0.3)); else if (id === 12) swing(0); else if (id === 13) swing(ramp(t, T_OPENS - 0.4, T_OPENS + 0.5)); else swing(1);
    if (id === 12 || id === 13) leadN(id === 12 ? leadAt(t) : 36);
    let n = 8, lean = LEAN.fixed, sink = 0, scaf = false;
    if (id === 2) { n = 0.35 + 0.5 * ramp(t, span0(2), ST[1].e); scaf = true; lean = 0; }
    else if (id === 3) { n = 0.85 + 0.15 * pop(t, T_ONE - 0.15) + pop(t, T_SECOND - 0.15) + pop(t, T_THIRD - 0.15); scaf = true; lean = 0; }
    else if (id === 4) { n = 3; scaf = true; lean = LEAN.tip * ramp(t, ST[3].s + 0.2, T_TIP + 0.45); sink = 0.25 * ramp(t, ST[3].s + 0.2, T_TIP + 0.45); }
    else if (id === 6) { const u = ramp(t, T_AGAIN, T_MORE1 - 0.3); n = 3 + 4 * u; scaf = true; lean = lerp(LEAN.tip, LEAN.resumed - 0.6, u) + 0.6 * ramp(t, T_MORE1 - 0.15, T_MORE1 + 0.35); sink = 0.3; }
    else if (id === 7) { n = 8; lean = LEAN.resumed + 0.4 * ramp(t, span0(7) + 0.5, ST[6].e); sink = 0.4 + 1.0 * ramp(t, span0(7) + 0.5, ST[6].e); }
    else if (id === 9) { n = 3; lean = LEAN.tip; sink = 0.25 + 0.15 * ramp(t, span0(9), ST[8].e); }
    else if (id === 10) { lean = LEAN.before34 + (LEAN.after34 - LEAN.before34) * ramp(t, T_MORE2 - 0.15, T_MORE2 + 0.35); sink = 0.5; }
    else if (id === 11) { lean = LEAN.y1990; sink = 0.5; }
    else if (id === 12) { lean = LEAN.y1990 - 0.25 * ramp(t, T_LEAD + 1.0, ST[11].e + 0.4); sink = 0.5; }
    else if (id === 13) { lean = lerp(LEAN.y1990 - 0.25, LEAN.fixed, ramp(t, T_STRAIGHT - 0.2, T_METRE + 0.4)); sink = 0.5; }
    else { lean = LEAN.fixed; sink = 0.5; }
    tower.set(n, lean, sink, scaf);
    // the cutaway's small tower sinks into the clay side
    if (id === 7) mini.set(8, lean + 2.5 * ramp(t, span0(7) + 0.5, ST[6].e), 0.6 + 1.6 * ramp(t, span0(7) + 0.5, ST[6].e), false);
    // the book stack: one book per beat, leaning toward the pillow (-x)
    if (id === 8) {
      const nb = 3 + (t >= T_WEIGHT - 0.6 ? 1 : 0) + (t >= T_WEIGHT + 0.6 ? 1 : 0) + (t >= T_SINKS - 0.3 ? 1 : 0) + (t >= span0(8) + 1.2 ? 1 : 0);
      books.forEach((g, k) => (g.visible = k < Math.min(7, nb)));
      const tilt = 3 + 3.2 * (Math.min(7, nb) - 3) + 2 * ramp(t, T_SINKS - 0.3, T_SINKS + 0.4);
      stackG.rotation.z = THREE.MathUtils.degToRad(tilt); stackG.position.y = STACK[1] - 0.012 * (Math.min(7, nb) - 3);
    }
  };
  void SPOTS;
  return { inside, town, field };
};
