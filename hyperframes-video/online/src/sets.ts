// The places of "The Decade America Logged On", each built once into its own group, far apart in one scene and shown
// only in their own shots: a small-town Main Street (1990 and today); a snowy campus quad with the computing lab's
// hall; a 1990s house (the den with the family computer, the kitchen with the wall phone, a collector's room); a
// suburban street of mailboxes; a financial-district street with a columned exchange and a big board; a garage near
// Seattle; a garage in Menlo Park; a San Francisco street of warehouses, billboards and a glass office. Poly Haven CC0
// textures and models (assets.ts), our own low-poly props (props_online.ts).
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, V } from "./geo";
import { m4, palm } from "./props";
import { hash, streets } from "./props_ny";
import { car01, modCity, spruce, leafTree } from "./props_wtc";
import { snowSpruce, shopRow, payphone, newsBox, mailbox, house90, garageHouse, computer, wallPhone, room, windowLit, pointerCase, exchange, bigBoard, billboard,
  warehouse, glassOffice, campusHall, bareTree, T, shadeHex } from "./props_online";
import { place, phMat, PH } from "./assets";
import { MAIN, CAMPUS, HOUSE, KITCHEN, COLLECT, SUBURB, WALLST, GARNW, GARCA, SF, shotSpan, FPS, T_CONNECT, T_PICKUP } from "./story";

export type Sets = Record<string, THREE.Group>;
type Mover = { g: THREE.Group; x: number; z0: number; v: number; ax: "x" | "z" };

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const movers: Mover[] = [];
  const addCar = (parent: THREE.Group, x: number, z0: number, v: number, c: string, ax: "x" | "z" = "z", y = 0, yaw0?: number) => {
    const yaw = yaw0 ?? (ax === "z" ? (v < 0 ? Math.PI : 0) : (v < 0 ? -Math.PI / 2 : Math.PI / 2));
    const g = new THREE.Group(), b = new Batch();
    car01(b, m4(0, 0, 0, yaw), c);
    b.build(g); parent.add(g); g.position.set(x, y, z0); movers.push({ g, x, z0, v, ax });
    return g;
  };
  const CARS = ["#8a2a2a", "#2a3a5a", "#c8c4b8", "#3a5a4a", "#6a6a70", "#1e1d22", "#a8885a", "#e6e4de"];
  const lamps = (g: THREE.Group, x: number, z0: number, n: number, dz: number, yaw: number) => { for (let k = 0; k < n; k++) place("lamp1", g, x, 0.2, z0 + k * dz, 1.35, yaw); };

  // ======== MAIN STREET (1990 and today) ========
  const main = mk(), bm = new Batch(), [MX, , MZ] = MAIN;
  streets(bm, MX, MZ, 1000);
  bm.add(box(MX, 0.02, MZ + 25, 18, 0.04, 700, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const s of [-1, 1]) bm.add(box(MX + s * 12, 0.1, MZ + 25, 6, 0.2, 700, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 40; k++) bm.add(box(MX, 0.045, MZ - 300 + k * 16, 0.15, 0.01, 3), col("#e8d8a0")); // centre line
  shopRow(bm, MX + 15, MZ - 160, MZ + 260, 1, 3, [-6, 4]);
  shopRow(bm, MX - 15, MZ - 160, MZ + 260, -1, 7);
  modCity(bm, MX, MZ, 900, 3, (x) => Math.abs(x - MX) < 40, 8, 24);
  bm.add(box(MX, 0.05, MZ - 175, 60, 0.1, 30, 4), phMat("grass", 1, 1, "#6e9a4e")); // the green at the top of the street
  for (let k = 0; k < 6; k++) leafTree(bm, MX - 18 + k * 7, MZ - 180 - hash(k, 3) * 8, 9 + 3 * hash(k, 4), "#5a8a3e", k);
  bm.build(main);
  for (let k = 0; k < 9; k++) { const z = MZ - 120 + k * 40; if (Math.abs(z - MZ) > 30) place("lamp1", main, MX + 9.6, 0.2, z, 1.35, -Math.PI / 2); } lamps(main, MX - 9.6, MZ - 100, 9, 40, Math.PI / 2);
  place("hydrant", main, MX + 9.7, 0.2, MZ - 22, 1.0, -Math.PI / 2);
  for (let k = 0; k < 3; k++) place("bench", main, MX + 14.2, 0.2, MZ - 40 - k * 30, 1.0, -Math.PI / 2);
  const old1990 = new THREE.Group(); { const b = new Batch(); // 1990 only: the payphone, the newspaper boxes
    payphone(b, T(MX + 9.75, 0.2, MZ - 6, Math.PI), false); payphone(b, T(MX - 9.75, 0.2, MZ - 30, Math.PI / 2));
    newsBox(b, T(MX + 9.7, 0.2, MZ - 15.6, -Math.PI / 2), "#2a4a8a"); newsBox(b, T(MX + 9.7, 0.2, MZ - 16.3, -Math.PI / 2), "#e8c23a"); newsBox(b, T(MX + 9.7, 0.2, MZ - 17.0, -Math.PI / 2), "#c8302a");
    b.build(old1990); main.add(old1990); }
  for (let k = 0; k < 10; k++) addCar(main, MX + (k % 2 ? 4.5 : -4.5), MZ - 140 + k * 36, k % 2 ? -5 : 6, CARS[k % 8]);
  for (let k = 0; k < 8; k++) addCar(main, MX + (k % 2 ? 7.7 : -7.7), MZ - 120 + k * 18 + hash(k, 2) * 6, 0, CARS[(k + 3) % 8], "z", 0, k % 2 ? Math.PI : 0); // parked at the kerbs

  // ======== THE CAMPUS QUAD IN WINTER ========
  const campus = mk(), bc = new Batch(), [CX, , CZ] = CAMPUS, snow = phMat("grass", 1, 1, "#f2f5fa");
  bc.add(box(CX, -0.5, CZ, 3000, 1, 3000, 8), snow);
  bc.add(box(CX, 0.03, CZ - 20, 3.4, 0.06, 120, 3), phMat("pave", 1, 1, "#a8b0bc"));          // the shovelled path
  for (const s of [-1, 1]) bc.add(box(CX + s * 1.9, 0.12, CZ - 20, 0.5, 0.24, 120), snow);      // banks of shovelled snow
  bc.add(box(CX, 0.03, CZ - 55, 70, 0.06, 3.4, 3), phMat("pave", 1, 1, "#a8b0bc"));
  campusHall(bc, T(CX, 0, CZ - 66, Math.PI));
  campusHall(bc, T(CX + 55, 0, CZ - 10, Math.PI / 2), 50); campusHall(bc, T(CX - 55, 0, CZ - 10, -Math.PI / 2), 50);
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const x = CX + s * (7 + hash(k, s + 3) * 1.5), z = CZ - 48 + k * 11; if ((k + (s > 0 ? 1 : 0)) % 2) snowSpruce(bc, x, z, 7 + 3 * hash(k, s)); else bareTree(bc, x, z, 9 + 3 * hash(k, s), k * 2 + (s > 0 ? 1 : 0)); }
  for (let k = 0; k < 40; k++) spruce(bc, CX - 200 + k * 10 + hash(k, 1) * 5, CZ - 140 - hash(k, 2) * 30, 12 + 6 * hash(k, 3));
  bc.build(campus);
  for (let k = 0; k < 5; k++) for (const s of [-1, 1]) if (k !== 1) place("lamp1", campus, CX + s * 2.6, 0, CZ - 44 + k * 14, 1.25, s > 0 ? -Math.PI / 2 : Math.PI / 2);
  for (let k = 0; k < 4; k++) place("bench", campus, CX + 3.4, 0, CZ - 30 + k * 14, 1.0, -Math.PI / 2);

  // ======== THE HOUSE: DEN, KITCHEN, COLLECTOR'S ROOM ========
  const house = mk(), bh = new Batch(), [HX, , HZ] = HOUSE;
  const screen = new THREE.MeshBasicMaterial({ map: PH.tex.dial ?? null, color: new THREE.Color(1.1, 1.1, 1.1) });
  { // the den: wood panelling, brown carpet, the desk with the computer on the east wall (+x), a couch, a window
    const panel = phMat("panel", 1, 1, "#d8b08a"), carpet = phMat("grass", 1, 1, "#a08068");
    room(bh, HX - 4.6, HX + 4.4, HZ - 3.4, HZ + 3.2, 2.5, panel, carpet);
    bh.add(box(HX + 3.75, 0.74, HZ + 0.9, 1.2, 0.05, 1.8), col("#7a5434"));                     // the desk
    for (const [dx, dz] of [[-0.5, -0.8], [0.5, -0.8], [-0.5, 0.8], [0.5, 0.8]]) bh.add(box(HX + 3.75 + dx, 0.37, HZ + 0.9 + dz, 0.06, 0.74, 0.06), col("#5a3a22"));
    computer(bh, T(HX + 3.85, 0.765, HZ + 0.95, Math.PI / 4), screen); // angled toward the room (and the lens)
    bh.add(box(HX + 4.35, 0.3, HZ - 0.6, 0.04, 0.1, 0.07), col("#f2eee4"));                     // the phone jack
    bh.add(box(HX + 4.2, 0.02, HZ - 0.6, 0.3, 0.012, 0.012), col("#e8e2d2"));                   // the phone cord, floor to desk
    bh.add(box(HX + 4.05, 0.39, HZ - 0.6, 0.012, 0.75, 0.012), col("#e8e2d2"));
    bh.add(box(HX + 4.05, 0.77, HZ + 0.1, 0.012, 0.012, 1.4), col("#e8e2d2"));
    { // the couch: a base, three seat and three back cushions, rounded arms, short legs, two throw pillows
      const fab = col("#5a7a6a"), fd = col("#4a6a5a"), cx0 = HX - 1, cz0 = HZ + 2.62;
      bh.add(box(cx0, 0.25, cz0, 2.5, 0.3, 0.9), fd);
      for (let k = 0; k < 3; k++) { bh.add(box(cx0 - 0.76 + k * 0.76, 0.48, cz0 - 0.05, 0.72, 0.16, 0.8), fab); bh.add(box(cx0 - 0.76 + k * 0.76, 0.82, cz0 + 0.33, 0.72, 0.56, 0.2), fab); }
      for (const s of [-1, 1]) { bh.add(box(cx0 + s * 1.33, 0.42, cz0, 0.2, 0.44, 0.9), fd); bh.add(cyl(0.13, 0.13, 0.9, 10).rotateX(Math.PI / 2).translate(cx0 + s * 1.33, 0.66, cz0), fd); }
      for (const [dx, dz] of [[-1.15, -0.35], [1.15, -0.35], [-1.15, 0.35], [1.15, 0.35]]) bh.add(box(cx0 + dx, 0.05, cz0 + dz, 0.06, 0.1, 0.06), col("#3a2a1e"));
      bh.add(box(cx0 - 0.95, 0.72, cz0 + 0.16, 0.36, 0.34, 0.12).rotateZ(0.2), col("#c8603a")); bh.add(box(cx0 + 0.95, 0.72, cz0 + 0.16, 0.36, 0.34, 0.12).rotateZ(-0.2), col("#e8c86a"));
    }
    for (const [x, c, w2, h2] of [[HX - 2.9, "#4a7aa8", 0.7, 0.5], [HX - 1.0, "#c8a04a", 0.9, 0.6], [HX + 2.3, "#7aa05a", 0.6, 0.8]] as [number, string, number, number][]) { // framed pictures (plain colour fields)
      bh.add(box(x, 1.85, HZ + 3.17, w2 + 0.1, h2 + 0.1, 0.04), col("#3a2a1e")); bh.add(box(x, 1.85, HZ + 3.145, w2, h2, 0.02), col(c));
      bh.add(box(x - w2 * 0.15, 1.85 - h2 * 0.15, HZ + 3.13, w2 * 0.4, h2 * 0.35, 0.01), col(shadeHex(c, 0.7)));
    }
    bh.add(cyl(0.28, 0.2, 0.12, 14).translate(HX - 0.3, 2.44, HZ), unlit("#fff2d0", 1.2)); bh.add(cyl(0.3, 0.3, 0.03, 14).translate(HX - 0.3, 2.49, HZ), col("#c8b48a")); // the ceiling light
    windowLit(bh, T(HX + 0.8, 1.55, HZ + 3.12), 1.4, 1.1);
    bh.add(box(HX - 3.4, 0.5, HZ + 2.6, 0.6, 1.0, 0.6), col("#5a3a22")); bh.add(box(HX - 3.4, 1.15, HZ + 2.6, 0.5, 0.4, 0.45), col("#3a3a40")); // a TV on a stand
    bh.add(box(HX - 3.4, 1.15, HZ + 2.37, 0.38, 0.28, 0.01), col("#4a5a6a"));
    bh.add(box(HX - 4.48, 1.7, HZ - 1.0, 0.04, 2.0, 0.9), col("#5a3a22")); // the hall door (open, dark beyond)
  }
  const handset = new THREE.Group();
  { // the kitchen: cabinets and counter on the north wall, the fridge, the wall phone on the west wall (-x)
    const [KX, , KZ] = KITCHEN, paint = phMat("plaster", 1, 1, "#f0e2b8"), lino = phMat("lino", 1, 1, "#d8d2c0"), hs = new Batch();
    room(bh, KX - 4.2, KX + 4.2, KZ - 3.4, KZ + 3.2, 2.5, paint, lino);
    bh.add(box(KX + 0.3, 0.45, KZ + 2.85, 6.4, 0.9, 0.6), col("#a8845a")); bh.add(box(KX + 0.3, 0.92, KZ + 2.85, 6.5, 0.05, 0.66), col("#e8e0cc"));
    bh.add(box(KX + 0.3, 1.95, KZ + 2.98, 6.4, 0.8, 0.36), col("#a8845a"));
    for (let k = 0; k < 8; k++) bh.add(box(KX - 2.7 + k * 0.8, 0.45, KZ + 2.54, 0.02, 0.8, 0.02), col("#7a5a3a"));
    windowLit(bh, T(KX + 0.8, 1.45, KZ + 3.12), 1.2, 0.9, "#e8c8a0");
    bh.add(box(KX + 3.7, 0.9, KZ + 2.6, 0.8, 1.8, 0.75), col("#e8e4d8")); bh.add(box(KX + 3.32, 1.2, KZ + 2.6, 0.03, 0.04, 0.3), col("#8a8a8a")); // fridge
    bh.add(box(KX + 1.6, 0.72, KZ + 1.75, 1.0, 0.05, 0.6), col("#b8956a")); for (const [dx, dz] of [[-0.42, -0.25], [0.42, -0.25], [-0.42, 0.25], [0.42, 0.25]]) bh.add(box(KX + 1.6 + dx, 0.36, KZ + 1.75 + dz, 0.05, 0.72, 0.05), col("#8a6a48"));
    wallPhone(bh, hs, T(KX - 4.15, 1.5, KZ + 0.9, -Math.PI / 2));
    hs.build(handset); house.add(handset);
    bh.add(box(KX - 4.17, 1.7, KZ - 1.2, 0.04, 0.6, 0.8), col("#3a2a1e")); bh.add(box(KX - 4.145, 1.7, KZ - 1.2, 0.02, 0.5, 0.7), col("#c8603a")); // a framed picture (a plain colour field)
    bh.add(box(KX - 4.13, 1.62, KZ - 1.32, 0.01, 0.2, 0.3), col("#e8b04a"));
    bh.add(cyl(0.28, 0.2, 0.12, 14).translate(KX - 1.5, 2.44, KZ + 0.5), unlit("#fff2d0", 1.2)); bh.add(cyl(0.3, 0.3, 0.03, 14).translate(KX - 1.5, 2.49, KZ + 0.5), col("#c8b48a"));
  }
  { // the collector's room: the wall case of broken laser pointers along the north wall, a desk lamp, a chair
    const [QX, , QZ] = COLLECT, paint = phMat("plaster", 1, 1, "#c8d4cc"), floor = phMat("wood", 1, 1, "#b08a62");
    room(bh, QX - 4.4, QX + 4.4, QZ - 3.4, QZ + 3.0, 2.5, paint, floor);
    pointerCase(bh, T(QX - 0.2, 0.62, QZ + 2.75), 5.4, 1.75, 4);
    bh.add(box(QX - 0.2, 0.31, QZ + 2.72, 5.6, 0.62, 0.5), col("#6a4a30"));
    windowLit(bh, T(QX + 4.38, 1.5, QZ + 0.4, Math.PI / 2), 1.2, 1.0, "#8aa0b8");
    bh.add(box(QX - 4.0, 0.74, QZ + 0.6, 0.7, 0.05, 1.2), col("#7a5434"));
  }
  bh.build(house);

  // ======== THE SUBURBAN STREET OF MAILBOXES ========
  const suburb = mk(), bs = new Batch(), [UX, , UZ] = SUBURB;
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2e3a4c") });
  bs.add(box(UX, 0.02, UZ - 1, 600, 0.04, 8, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const z of [4.1, -6.1]) bs.add(box(UX, 0.08, UZ + z, 600, 0.16, 2, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (const z of [9.6, -11.6]) bs.add(box(UX, 0.05, UZ + z, 600, 0.1, 9, 4), phMat("grass", 1, 1, "#6e9a4e"));
  bs.add(box(UX, 0.04, UZ + 3.0, 600, 0.08, 0.2), col("#d8d4cc")); bs.add(box(UX, 0.04, UZ - 5.0, 600, 0.08, 0.2), col("#d8d4cc"));
  const HC = ["#f2efe6", "#e8d8a0", "#b8c8d8", "#c8d0b0", "#e8d0b8", "#d0d0d4", "#f2e6c8"];
  for (let k = 0; k < 14; k++) {
    const x = UX - 118 + k * 20;
    house90(bs, T(x, 0, UZ + 18), HC[k % 7], k, glass);
    bs.add(box(x + 8.2, 0.06, UZ + 9.6, 3.2, 0.12, 9, 3), phMat("concrete", 1, 1, "#b8b4ac"));   // the driveway
    bs.add(box(x, 0.07, UZ + 8.6, 1.2, 0.14, 8.4, 3), phMat("pave", 1, 1, "#c8c4bc"));            // the front path
    for (let j = 0; j < 4; j++) mailbox(bs, T(x - 1.6 + j * 5, 0, UZ + 2.6), ["#3a3c42", "#2a4a2a", "#5a2a2a", "#e8e4dc", "#2a3a5a"][(k * 4 + j) % 5], (k + j) % 3 !== 1);
    leafTree(bs, x - 6.5, UZ + 11 + hash(k, 2) * 2, 7 + 3 * hash(k, 3), "#5a8a3e", k);
    house90(bs, T(x + 10, 0, UZ - 24, Math.PI), HC[(k + 3) % 7], k + 5, glass);
    mailbox(bs, T(x + 11.6, 0, UZ - 4.6, Math.PI), ["#3a3c42", "#e8e4dc", "#2a3a5a"][k % 3], false);
    if (k % 2) leafTree(bs, x + 3, UZ - 15, 8, "#5a8a3e", k + 9);
  }
  for (const [z, d] of [[50, 72], [-53, 74]]) bs.add(box(UX, 0.04, UZ + z, 600, 0.08, d, 4), phMat("grass", 1, 1, "#5e8a44")); // back gardens (no void behind the houses)
  for (const z of [26, -32]) bs.add(box(UX, 0.9, UZ + z, 600, 1.8, 0.08, 3), phMat("wood", 1, 1, "#8a6a48"));                   // back fences
  for (const z of [28, -34]) bs.add(box(UX, 1.7, UZ + z, 600, 3.4, 1.4, 4), col("#46703a"));                                      // tall hedges behind them
  for (let k = 0; k < 50; k++) leafTree(bs, UX - 300 + k * 12 + hash(k, 5) * 6, UZ + 40 + hash(k, 6) * 20, 10 + 5 * hash(k, 7), k % 3 ? "#4a7a3a" : "#5a8a3e", k);
  bs.build(suburb);
  for (let k = 0; k < 4; k++) addCar(suburb, UX - 100 + k * 70, UZ + 1.2, 0, CARS[(k + 1) % 8], "x", 0, Math.PI / 2);
  addCar(suburb, UX - 100 + 4 * 20 + 8.2, UZ + 9.0, 0, "#8a8c92", "z", 0.1, Math.PI);           // in a driveway

  // ======== THE FINANCIAL DISTRICT ========
  const wallst = mk(), bw = new Batch(), [WX, , WZ] = WALLST;
  bw.add(box(WX, 0.02, WZ - 40, 10, 0.04, 260, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bw.add(box(WX + s * 6.5, 0.1, WZ - 40, 3, 0.2, 260, 3), phMat("granite", 1, 1, "#c8c2b6"));
  exchange(bw, T(WX + 8 + 0.01, 0.2, WZ - 30, Math.PI / 2), 30);
  for (const [z0, z1] of [[-170, -48], [-12, 80]] as [number, number][]) for (let z = z0; z < z1; z += 24) { const h = 40 + 50 * hash(z, 3); bw.add(box(WX + 18, h / 2, WZ + z + 12, 20, h, 23.8, 16), phMat(z % 48 ? "win" : "modern", 1, 1, ["#d8cfc0", "#c8c0b0", "#b8b4ac"][Math.abs(z) % 3])); }
  for (let z = -170; z < 80; z += 22) { const h = 36 + 60 * hash(z, 5); bw.add(box(WX - 18, h / 2, WZ + z + 11, 20, h, 21.8, 16), phMat(z % 44 ? "win" : "modern", 1, 1, ["#c8c0b0", "#d8d0c4", "#b0aca4"][Math.abs(z) % 3])); }
  bw.add(box(WX, 30, WZ - 105, 50, 60, 20, 16), phMat("win", 1, 1, "#cfc6b4"));                  // the building at the head of the street
  bigBoard(bw, T(WX, 32, WZ - 94.8, Math.PI), 30, 14);
  bw.build(wallst);
  for (let k = 0; k < 6; k++) place("lamp1", wallst, WX + (k % 2 ? 5.2 : -5.2), 0.2, WZ - 70 + k * 18, 1.3, k % 2 ? -Math.PI / 2 : Math.PI / 2);

  // ======== A GARAGE NEAR SEATTLE (overcast, evergreens) ========
  const garnw = mk(), bn = new Batch(), [NX, , NZ] = GARNW;
  bn.add(box(NX, -0.5, NZ, 1200, 1, 1200, 6), phMat("grass", 1, 1, "#5e8a4e"));
  bn.add(box(NX, 0.04, NZ - 7, 6.6, 0.08, 14, 3), phMat("concrete", 1, 1, "#9a968e"));          // the driveway
  bn.add(box(NX, 0.03, NZ - 16, 300, 0.06, 8, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  garageHouse(bn, T(NX, 0, NZ), { wall: "#7a6a58", roof: "#3a3a40", books: true });
  for (let k = 0; k < 26; k++) spruce(bn, NX - 40 + k * 3.4 + hash(k, 1) * 2, NZ + 24 + hash(k, 2) * 12, 15 + 8 * hash(k, 3));
  for (let k = 0; k < 10; k++) spruce(bn, NX - 14 - hash(k, 4) * 10, NZ - 4 + k * 2.4, 13 + 8 * hash(k, 5));
  for (let k = 0; k < 8; k++) spruce(bn, NX + 22 + hash(k, 6) * 8, NZ - 6 + k * 3, 14 + 8 * hash(k, 7));
  for (let k = 0; k < 40; k++) spruce(bn, NX - 120 + k * 6, NZ - 32 - hash(k, 8) * 14, 15 + 9 * hash(k, 9));
  bn.build(garnw);
  addCar(garnw, NX - 4.6, NZ - 6.5, 0, "#6a6a5a", "z", 0, Math.PI);
  mailboxAt(garnw, NX + 5, NZ - 11.6);

  // ======== A GARAGE IN MENLO PARK (sun, palms) ========
  const garca = mk(), bp = new Batch(), [PX, , PZ] = GARCA;
  bp.add(box(PX, -0.5, PZ, 1200, 1, 1200, 6), phMat("grass", 1, 1, "#7aa04e"));
  bp.add(box(PX, 0.04, PZ - 5, 6.6, 0.08, 10, 3), phMat("concrete", 1, 1, "#c8c2b4"));
  bp.add(box(PX, 0.06, PZ - 5.2, 40, 0.12, 2, 3), phMat("pave", 1, 1, "#d8d2c4"));                // the pavement
  bp.add(box(PX, 0.03, PZ - 12, 300, 0.06, 10, 6), phMat("asphalt", 1, 1, "#62646a"));
  garageHouse(bp, T(PX, 0, PZ), { wall: "#e8d8b8", roof: "#a85a3a", tex: "stucco", books: false, towers: true });
  palm(bp, PX - 11, 0, PZ - 1, 11, 0.08, 0.3); palm(bp, PX + 16, 0, PZ + 6, 14, -0.06, 1.2); palm(bp, PX - 18, 0, PZ + 12, 13, 0.1, 2.0);
  for (let k = 0; k < 8; k++) palm(bp, PX - 60 + k * 16, 0, PZ + 30 + hash(k, 3) * 10, 12 + 4 * hash(k, 4), (hash(k, 5) - 0.5) * 0.2, k);
  for (let k = 0; k < 12; k++) { const x = PX - 70 + k * 12; if (Math.abs(x - PX) < 34) continue; leafTree(bp, x, PZ + 22 + hash(k, 6) * 6, 8 + 4 * hash(k, 7), "#5a8a3e", k); }
  for (let k = 0; k < 6; k++) { const x = PX - 34 + k * 14; if (Math.abs(x - PX) < 10) continue; bp.add(box(x, 1.5, PZ + 8, 9, 3, 8, 4), phMat("stucco", 1, 1, ["#f2e6c8", "#e8c8a0", "#d8e0e0"][k % 3])); bp.add(box(x, 3.2, PZ + 8, 9.6, 0.3, 8.6), col("#a85a3a")); }
  bp.build(garca);
  addCar(garca, PX - 17, PZ - 8.4, 0, "#c8c4b8", "x", 0, Math.PI / 2);

  // ======== SAN FRANCISCO, 1999-2000 ========
  const sf = mk(), bf = new Batch(), [FX, , FZ] = SF;
  bf.add(box(FX, 0.02, FZ + 100, 16, 0.04, 600, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bf.add(box(FX + s * 10.5, 0.1, FZ + 100, 5, 0.2, 600, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 20; k++) bf.add(box(FX, 0.045, FZ - 150 + k * 24, 0.15, 0.01, 4), col("#e8d8a0"));
  const WT = ["#a85a44", "#b8785a", "#8a4a3a", "#c8a07a", "#9a6a52"];
  for (let k = 0; k < 14; k++) { const z0 = FZ - 140 + k * 22; if (z0 > FZ + 160 && z0 < FZ + 240) continue; warehouse(bf, FX + 13, z0, z0 + 22, 1, 14 + 6 * hash(k, 3), WT[k % 5]); }
  for (let k = 0; k < 18; k++) { const z0 = FZ - 140 + k * 22; warehouse(bf, FX - 13, z0, z0 + 22, -1, 12 + 8 * hash(k, 4), WT[(k + 2) % 5]); }
  glassOffice(bf, FX + 13, FZ + 168, FZ + 236, 1, 60);
  for (let k = 0; k < 7; k++) billboard(bf, T(FX - 18, 18, FZ - 120 + k * 46, -Math.PI / 2 + (k % 2 ? 0.25 : -0.25)), (["bill0", "bill1", "bill2"] as const)[k % 3], 12, 6, 6);
  for (let k = 0; k < 5; k++) billboard(bf, T(FX + 19, 20, FZ - 100 + k * 44, Math.PI / 2 + (k % 2 ? -0.25 : 0.25)), (["bill2", "bill0", "bill1"] as const)[k % 3], 12, 6, 6);
  modCity(bf, FX, FZ + 100, 900, 9, (x) => Math.abs(x - FX) < 70, 20, 90);
  bf.build(sf);
  for (let k = 0; k < 12; k++) { const z = FZ - 100 + k * 30; if ((z < FZ - 30 || z > FZ + 95) && (z < FZ + 175 || z > FZ + 215)) place("lamp1", sf, FX + 8.6, 0.2, z, 1.35, -Math.PI / 2); } lamps(sf, FX - 8.6, FZ - 85, 12, 30, Math.PI / 2);
  for (let k = 0; k < 10; k++) addCar(sf, FX + (k % 2 ? 3.6 : -3.6), FZ - 120 + k * 40, k % 2 ? -6 : 5, CARS[(k + 2) % 8]);

  // ---- per-frame posing ----
  const all: Sets = { main, campus, house, suburb, wallst, garnw, garca, sf };
  root.userData.pose = (id: number, t: number) => {
    for (const m of movers) if (m.v !== 0) {
      const d = m.v * (t - shotSpan(id)[0] / FPS);
      if (m.ax === "z") m.g.position.z = m.z0 + d; else m.g.position.x = m.x + d;
    }
    old1990.visible = id === 1;
    screen.map = t >= T_CONNECT ? PH.tex.web : PH.tex.dial;
    handset.visible = !(id === 4 && t >= T_PICKUP);
    const gm = id === 14 ? PH.tex.duskwin ?? null : null;
    if (glass.map !== gm) { glass.map = gm; glass.needsUpdate = true; }
    glass.color.set(id === 14 ? "#ffffff" : "#2e3a4c"); if (id === 14) glass.color.multiplyScalar(1.25);
  };
  void unlit; void V;
  return all;
};
/** a mailbox placed straight into a group (the Seattle house) */
function mailboxAt(g: THREE.Group, x: number, z: number) { const b = new Batch(); mailbox(b, T(x, 0, z)); b.build(g); }
