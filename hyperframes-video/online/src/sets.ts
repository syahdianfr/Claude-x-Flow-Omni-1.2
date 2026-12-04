// The places of "The Day New York Walked Home", each built once into its own group, far apart in one scene and shown
// only in their own shots: a 1973 street below the new towers; a 2001 downtown avenue running south to them; the
// Brooklyn waterfront across the river; a store window of televisions; an office stairwell; a firehouse; a bridge
// promenade; a Lower Manhattan pier with a ferry and tugs; the Gander airfield; a Gander street; the debris yard; the
// Memorial plaza with One World Trade Center. Poly Haven CC0 textures and models (assets.ts) and procedural facades.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal, V } from "./geo";
import { m4 } from "./props";
import { hash, walls, car, streets } from "./props_ny";
import { wtcSite, twinTower, modCity, modBuilding, skyline, airliner, car01, fireEngine, ferry, tug, launch, tvWindow, stairFlight, firehouse, bridgeTower,
  house, spruce, leafTree, debrisField, memorialPool, oneWTC, roofSlab, NORTH_H, SOUTH_H, TW, MEM_W } from "./props_wtc";
import { place, phMat, litMat, PH } from "./assets";
import { PLAZA, STREET, HARBOR, TVSHOP, STAIR, FIREH, BRIDGE, PIER, AIRF, GANDER, YARD, MEM, WTC_AT, NT_OFF, ST_OFF, ONE_AT, POOL_AT, STAIR_N, STAIR_H, STAIR_D,
  shotSpan, FPS, walkAt, walkDir, flight1, flight2, planeAt, Flight, T_IMPACT1, T_IMPACT2, V3 } from "./story";

export type Sets = Record<string, THREE.Group>;
const near = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.abs(x - cx) < rx && Math.abs(z - cz) < rz;
type Mover = { g: THREE.Group; x: number; z0: number; v: number; ax: "x" | "z" };
/** land for the sets by the water: a flat slab at y (the ocean is at y = 0) */
const land = (b: Batch, x0: number, x1: number, z0: number, z1: number, y = 0.6, c = "#7a7c80") => b.add(box((x0 + x1) / 2, y / 2 - 1, (z0 + z1) / 2, x1 - x0, y + 2, z1 - z0, 6), phMat("asphalt", 1, 1, c));
/** the damage on a tower face after an impact: a dark ragged gash with fire glowing in it (face: +1 = +z, -1 = -z) */
const gash = (b: Batch, x: number, y: number, z: number, w: number, h: number, alongX = true) => {
  const dark = col("#2a2422"), fire = unlit("#ff8a30", 1.6), ember = unlit("#ffc860", 1.8);
  for (let k = 0; k < 9; k++) {
    const u = (k / 8 - 0.5) * w, hh2 = h * (0.55 + 0.45 * hash(k, 3)), dy = (hash(k, 5) - 0.5) * h * 0.4;
    b.add(alongX ? box(x + u, y + dy, z, w / 8 + 0.6, hh2, 1.4) : box(x, y + dy, z + u, 1.4, hh2, w / 8 + 0.6), dark);
    if (k % 2 === 0) b.add(alongX ? box(x + u, y + dy - hh2 * 0.25, z, w / 10, hh2 * 0.3, 1.6) : box(x, y + dy - hh2 * 0.25, z + u, 1.6, hh2 * 0.3, w / 10), k % 4 ? fire : ember);
  }
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const movers: Mover[] = [];
  const addCar = (parent: THREE.Group, x: number, z0: number, v: number, c: string, era: number, ax: "x" | "z" = "z", y = 0) => {
    const yaw = ax === "z" ? (v < 0 ? Math.PI : 0) : (v < 0 ? -Math.PI / 2 : Math.PI / 2);
    const g = new THREE.Group(), b = new Batch();
    if (era > 90) car01(b, m4(0, 0, 0, yaw), c, c === "#e8b818"); else car(b, m4(0, 0, 0, yaw), c, era);
    b.build(g); parent.add(g); g.position.set(x, y, z0); movers.push({ g, x, z0, v, ax });
    return g;
  };
  const CAB = "#e8b818", CARS01 = [CAB, "#2a3a5a", CAB, "#8a8c92", "#1e1d22", CAB, "#6a2a2a", "#e6e4de"], CARS73 = ["#c8962a", "#5a3a22", CAB, "#3a5a3a", "#8a2a1e", "#d8d0b8"];

  // ======== 1973: A STREET BELOW THE NEW TOWERS ========
  const plaza = mk(), bp = new Batch(), [PX, , PZ] = PLAZA, WP = WTC_AT.plaza;
  streets(bp, PX, PZ + 200, 1200);
  bp.add(box(PX, 0.02, PZ + 300, 18, 0.04, 900, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const s of [-1, 1]) bp.add(box(PX + s * 12, 0.1, PZ + 300, 6, 0.2, 900, 3), phMat("pave", 1, 1, "#d2cec4"));
  bp.add(box(WP[0], 0.15, WP[2], 300, 0.3, 300, 4), phMat("granite", 1, 1, "#b8b0a4")); // the plaza
  wtcSite(bp, WP[0], WP[2]);
  for (let k = 0; k < 18; k++) for (const s of [-1, 1]) { // low 1960s-70s blocks along the street, low enough to show the towers
    const z = PZ + 30 + k * 34, i = k * 2 + (s > 0 ? 1 : 0), h = 18 + 40 * hash(i, 31);
    modBuilding(bp, PX + s * 28, z, 22, 28, h, i + 11);
  }
  // 1974: a paved street running east from the site, low blocks either side (the towers stand side by side from here)
  bp.add(box(WP[0] - 430, 0.1, WP[2], 560, 0.2, 60, 6), phMat("pave", 1, 1, "#cfcac0"));
  for (let k = 0; k < 15; k++) for (const s of [-1, 1]) { const x = WP[0] - 190 - k * 34, i = 60 + k * 2 + (s > 0 ? 1 : 0); modBuilding(bp, x, WP[2] + s * 46, 26, 30, 12 + 22 * hash(i, 31), i); }
  modCity(bp, PX, PZ, 1800, 3, (x, z) => Math.abs(x - PX) < 46 || near(x, z, WP[0], WP[2], 240, 240) || (x < WP[0] - 150 && x > WP[0] - 760 && Math.abs(z - WP[2]) < 64), 20, 120);
  bp.build(plaza);
  for (let k = 0; k < 10; k++) place("lamp1", plaza, PX + (k % 2 ? 14.6 : -14.6), 0.2, PZ + 60 + k * 50, 1.35, k % 2 ? -Math.PI / 2 : Math.PI / 2);
  for (let k = 0; k < 8; k++) addCar(plaza, PX + (k % 2 ? 4.5 : -4.5), PZ + 120 + k * 60, k % 2 ? -6 : 7, CARS73[k % 6], 65);
  // the wire between the roofs (a cheat: thick enough to see from the street) and the walker on it
  const nt: V3 = [WP[0] + NT_OFF[0], 0, WP[2] + NT_OFF[2]], stw: V3 = [WP[0] + ST_OFF[0], 0, WP[2] + ST_OFF[2]];
  const wA = V(nt[0] - TW / 2 + 2, NORTH_H + 1.2, nt[2] - TW / 2 + 2), wB = V(stw[0] + TW / 2 - 2, SOUTH_H + 1.2, stw[2] + TW / 2 - 2);
  const wire = new THREE.Group(); { const wb = new Batch(), d = wB.clone().sub(wA), g = cyl(0.35, 0.35, d.length(), 6);
    g.applyMatrix4(new THREE.Matrix4().compose(wA.clone().add(wB).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); wb.add(g, col("#2a2a30")); wb.build(wire, false); plaza.add(wire); }
  // ======== 2001: A DOWNTOWN AVENUE RUNNING SOUTH TO THE TOWERS ========
  const street = mk(), bst = new Batch(), [SX, , SZ] = STREET, WS = WTC_AT.street;
  streets(bst, SX, SZ - 600, 2200);
  bst.add(box(SX, 0.02, SZ - 500, 22, 0.04, 2400, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bst.add(box(SX + s * 14, 0.1, SZ - 500, 6, 0.2, 2400, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 6; k++) bst.add(box(SX, 0.045, SZ + 372 + k * 0.9, 18, 0.01, 0.45), col("#eceae2")); // the crosswalk
  for (let k = 0; k < 64; k++) for (const s of [-1, 1]) {
    const z = SZ + 620 - k * 30, i = k * 2 + (s > 0 ? 1 : 0), h = 22 + 46 * hash(i, 41) ** 1.4;
    if (z < WS[2] + 260) continue;
    if (near(SX + s * 30, z, SX, SZ + 380, 10, 20)) continue; // the cross street at the crosswalk
    modBuilding(bst, SX + s * 30, z, 24, 26, h, i + 5);
  }
  modCity(bst, SX, SZ - 600, 2400, 5, (x, z) => Math.abs(x - SX) < 48 || near(x, z, WS[0], WS[2], 200, 200), 24, 170);
  bst.add(box(WS[0], 0.15, WS[2], 300, 0.3, 300, 4), phMat("granite", 1, 1, "#b8b0a4"));
  bst.build(street);
  const wtcStreet = new THREE.Group(); { const b = new Batch(); wtcSite(b, WS[0], WS[2]); b.build(wtcStreet); street.add(wtcStreet); }
  for (let k = 0; k < 16; k++) place("lamp1", street, SX + (k % 2 ? 16.6 : -16.6), 0.2, SZ + 420 - k * 40, 1.35, k % 2 ? -Math.PI / 2 : Math.PI / 2);
  for (let k = 0; k < 3; k++) place("hydrant", street, SX - 16.2, 0.2, SZ + 30 + k * 150, 1.0, Math.PI / 2);
  const streetCars: THREE.Group[] = [];
  for (let k = 0; k < 14; k++) streetCars.push(addCar(street, SX + (k % 2 ? 5 : -5), SZ - 200 + k * 50, k % 2 ? -7 : 6, CARS01[k % 8], 99));
  // ======== THE BROOKLYN WATERFRONT ACROSS THE RIVER ========
  const harbor = mk(), bh = new Batch(), [HX, HY, HZ] = HARBOR, WH = WTC_AT.harbor;
  bh.add(box(HX - 6, HY - 2.1, HZ, 20, 4.2, 900, 3), phMat("pave", 1, 1, "#c9c4b8")); // the promenade, 4 m above the water
  bh.add(box(HX - 40, HY - 4, HZ, 50, 8, 900, 3), phMat("brick", 1, 1, "#9a7a64"));   // the slope / buildings behind
  for (let k = 0; k < 90; k++) { const z = HZ - 450 + k * 10; bh.add(box(HX + 3.6, HY + 0.55, z, 0.1, 1.1, 0.1), col("#2a2c30")); }
  bh.add(box(HX + 3.6, HY + 1.12, HZ, 0.12, 0.08, 900), col("#2a2c30")); bh.add(box(HX + 3.6, HY + 0.6, HZ, 0.06, 0.05, 900), col("#2a2c30"));
  for (let k = 0; k < 30; k++) { const z = HZ - 150 + k * 10; leafTree(bh, HX - 8, z, 7 + 2 * hash(k, 2), "#5a8a3e", k); }
  land(bh, HX + 850, HX + 3200, HZ - 2600, HZ + 2600, 0.8, "#6c6e74"); // Manhattan across the water
  wtcSite(bh, WH[0], WH[2], { low: true });
  skyline(bh, HX + 1500, HZ - 100, 900, 2400, 7, 200, (x, z) => near(x, z, WH[0], WH[2], 170, 200) || x < HX + 920);
  skyline(bh, HX + 2400, HZ + 400, 900, 2600, 11, 160, () => false);
  bh.build(harbor);
  for (let k = 0; k < 6; k++) place("lamp1", harbor, HX + 2.8, HY, HZ - 40 + k * 18, 1.35, -Math.PI / 2);
  // ======== A MIDTOWN STREET: THE STORE WINDOW OF TELEVISIONS ========
  const tvshop = mk(), btv = new Batch(), [TX, , TZ] = TVSHOP;
  btv.add(box(TX, 0.02, TZ - 14, 300, 0.04, 20, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  btv.add(box(TX, 0.1, TZ - 2, 300, 0.2, 5, 3), phMat("pave", 1, 1, "#d2cec4"));
  tvWindow(btv, TX, TZ, 12);
  walls(btv, TX - 40, 4.2, TZ + 0.1, TX + 40, 60, TZ + 20, phMat("modern", 1, 1, "#d8cfc0"), 16, 0.2);
  for (const [x0, x1, c] of [[TX - 40, TX - 5, "#c8b8a0"], [TX + 5, TX + 40, "#b8c0c8"]] as [number, number, string][]) {
    btv.add(box((x0 + x1) / 2, 2.1, TZ + 0.3, x1 - x0, 4.2, 0.6), phMat("modern", 1, 1, c));
    for (let x = x0 + 3; x < x1 - 2; x += 6) btv.add(box(x, 1.6, TZ, 3.6, 2.6, 0.1), col("#3a4656")); // other shop windows
  }
  modCity(btv, TX, TZ, 1200, 9, (x, z) => z < TZ + 40, 30, 140);
  btv.build(tvshop);
  for (let k = 0; k < 4; k++) place("lamp1", tvshop, TX - 30 + k * 20, 0.2, TZ - 4.2, 1.35, 0);
  for (let k = 0; k < 5; k++) addCar(tvshop, TX - 120 + k * 60, TZ - 9, 0, CARS01[(k + 3) % 8], 99, "x", 0.04);
  // ======== THE STAIRWELL ========
  const stair = mk(), bsw = new Batch(), [WX, WY, WZ] = STAIR;
  stairFlight(bsw, WX, WY, WZ, STAIR_N, 2.4);
  for (let k = 0; k < 4; k++) { const z = WZ + 1 + k * 2.6, y = WY - (k * 2.6 / STAIR_D) * STAIR_H + 2.6; bsw.add(box(WX - 1.28, y, z, 0.08, 0.16, 0.4), unlit("#f4f0da", 1.4)); } // emergency lights
  bsw.add(box(WX, WY + 1.1, WZ - 3.9, 1.0, 2.2, 0.1), col("#8a2a22")); bsw.add(box(WX, WY + 1.6, WZ - 3.84, 0.4, 0.3, 0.02), col("#e8e4d8")); // the fire door, a blank plate
  { const yb = WY - STAIR_N * STAIR_H, zb = WZ + STAIR_N * STAIR_D; bsw.add(box(WX, yb + 1.1, zb + 3.9, 1.0, 2.2, 0.1), col("#8a2a22")); }
  bsw.add(box(WX, WY + 4.4, WZ + 4, 2.6, 0.2, 18, 0, true), col("#d8d6cc"));
  { const yb = WY - STAIR_N * STAIR_H, zb = WZ + STAIR_N * STAIR_D, pl = phMat("plaster", 1, 1, "#e2d8c0"); // the end walls: no sky past the landings
    bsw.add(box(WX, WY + 1.7, WZ - 4.05, 2.8, 5.6, 0.1), pl); bsw.add(box(WX, (yb + WY) / 2 + 1.6, zb + 4.05, 2.8, WY - yb + 6, 0.1), pl); }
  bsw.build(stair);
  // ======== THE FIREHOUSE ========
  const fireh = mk(), bfh = new Batch(), [FX, , FZ] = FIREH;
  firehouse(bfh, FX, FZ);
  fireEngine(bfh, m4(FX + 2.6, 0, FZ + 8, Math.PI));
  bfh.add(box(FX, 0.02, FZ - 16, 60, 0.04, 20, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  bfh.add(box(FX, 0.1, FZ - 6.5, 60, 0.2, 3, 3), phMat("pave", 1, 1, "#d2cec4"));
  walls(bfh, FX - 40, 0, FZ - 40, FX + 40, 24, FZ - 30, phMat("brick", 1, 1, "#b88a72"), 3);
  bfh.build(fireh);
  // ======== THE BRIDGE PROMENADE ========
  const bridge = mk(), bbr = new Batch(), [BX, BY, BZ] = BRIDGE, WB = WTC_AT.bridge;
  bbr.add(box(BX, BY - 0.1, BZ, 5, 0.2, 1400, 2), phMat("wood", 1, 1, "#a88a68"));
  for (const s of [-1, 1]) {
    bbr.add(box(BX + s * 8, BY - 3, BZ, 9, 0.5, 1400), col("#6a6c70")); // the roadways below, closed
    bbr.add(box(BX + s * 2.55, BY + 0.6, BZ, 0.08, 1.2, 1400), col("#3a3c42"));
    for (let k = 0; k < 280; k++) bbr.add(box(BX + s * 2.55, BY + 0.6, BZ - 700 + k * 5, 0.1, 1.2, 0.1), col("#3a3c42"));
  }
  bbr.add(box(BX, BY - 5, BZ, 22, 2.5, 1400), col("#4a4c52")); // the deck truss
  bridgeTower(bbr, BX, BZ - 120, 84, BY - 15);
  { const top = BY - 15 + 84 - 2, cab = col("#3a3c42");
    for (const sx of [-4.5, 4.5, -11, 11]) { // the main cables sag from the tower top toward mid-span (behind the camera)
      let prev = V(BX + sx, top, BZ - 120);
      for (let k = 1; k <= 30; k++) { const z = BZ - 120 + k * 16, u = k / 30, y = top - (top - BY - 3) * (1 - (1 - u) ** 2), cur = V(BX + sx, y, z), d = cur.clone().sub(prev), g = cyl(0.3, 0.3, d.length(), 6);
        g.applyMatrix4(new THREE.Matrix4().compose(prev.clone().add(cur).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), V(1, 1, 1))); bbr.add(g, cab);
        if (Math.abs(sx) < 5) bbr.add(cyl(0.05, 0.05, y - BY, 4).translate(BX + sx, (y + BY) / 2, z), cab); // suspenders
        prev = cur; }
    } }
  land(bbr, BX - 3000, BX + 3000, BZ - 3200, BZ - 900, 0.8, "#6c6e74"); // Manhattan behind
  skyline(bbr, BX - 300, BZ - 1700, 1800, 1200, 13, 220, (x, z) => near(x, z, WB[0], WB[2], 160, 160));
  bbr.build(bridge);
  // ======== A LOWER MANHATTAN PIER ========
  const pier = mk(), bpi = new Batch(), [QX, QY, QZ] = PIER, WQ = WTC_AT.pier;
  bpi.add(box(QX + 15, QY - 0.4, QZ, 90, 0.8, 12, 3), phMat("concrete", 1, 1, "#a8a69e"));
  for (let k = 0; k < 18; k++) for (const s of [-1, 1]) bpi.add(cyl(0.3, 0.3, 4, 8).translate(QX - 28 + k * 5, QY - 2.8, QZ + s * 5.6), col("#3a3a3e"));
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) bpi.add(cyl(0.22, 0.26, 0.6, 10).translate(QX - 24 + k * 10, QY + 0.3, QZ + s * 5.6), col("#2a2a2e")); // bollards
  land(bpi, QX - 1800, QX - 30, QZ - 2400, QZ + 2400, QY, "#7a7c80");
  skyline(bpi, QX - 700, QZ, 1100, 2600, 17, 210, (x, z) => near(x, z, WQ[0], WQ[2], 170, 170) || x > QX - 60);
  ferry(bpi, m4(QX + 40, 0, QZ - 12.5, Math.PI / 2));
  bpi.add(box(QX + 38, QY + 0.6, QZ - 7.4, 2.4, 0.2, 3.2), col("#8a8c90")); // the gangway
  tug(bpi, m4(QX + 22, 0, QZ + 16, Math.PI / 2 + 0.3)); tug(bpi, m4(QX + 70, 0, QZ + 30, -Math.PI / 2 + 0.2), "#2a4a7a");
  launch(bpi, m4(QX + 6, 0, QZ + 26, Math.PI / 2)); launch(bpi, m4(QX + 56, 0, QZ - 34, 0.4), "#7a3a2a"); launch(bpi, m4(QX + 90, 0, QZ - 22, -0.6), "#e6e2d8");
  ferry(bpi, m4(QX + 140, 0, QZ + 60, -Math.PI / 2 + 0.25));
  bpi.build(pier);
  // ======== GANDER AIRFIELD ========
  const airf = mk(), ba = new Batch(), [AX, , AZ] = AIRF;
  ba.add(box(AX, -0.5, AZ - 200, 1400, 1, 1000, 8), phMat("concrete", 1, 1, "#a8a8a4"));
  ba.add(box(AX, -0.6, AZ - 200, 4000, 1, 4000, 8), phMat("grass", 1, 1, "#6a8a4e"));
  for (let k = 0; k < 40; k++) ba.add(box(AX - 400 + k * 20, 0.01, AZ - 6, 10, 0.01, 0.3), col("#e8c23a")); // taxi line
  for (let r = 0; r < 3; r++) for (let k = 0; k < 7; k++) { const x = AX - 150 + k * 52 + (r % 2) * 26, z = AZ - 40 - r * 70; airliner(ba, m4(x, 5.6, z, Math.PI / 2 + (r === 0 ? 0.25 : 0.1))); } // parked nose to tail, seen in profile
  for (let k = 0; k < 12; k++) ba.add(box(AX + 6, 0.25 + k * 0.42, AZ - 31 - k * 0.42, 2.0, 0.08, 0.4), col("#c8ccd2")); // airstairs up to the nearest plane
  ba.add(box(AX + 6, 5.1, AZ - 36.4, 2.2, 0.15, 1.6), col("#d8dce0"));
  walls(ba, AX - 260, 0, AZ - 420, AX + 60, 14, AZ - 380, phMat("modern", 1, 1, "#d8d4ca"), 16, 0); // the terminal far off
  for (let k = 0; k < 60; k++) spruce(ba, AX - 900 + k * 30 + hash(k, 1) * 12, AZ - 700 - hash(k, 2) * 60, 12 + 8 * hash(k, 3));
  ba.build(airf);
  // ======== A STREET IN GANDER ========
  const gander = mk(), bg = new Batch(), [GX, , GZ] = GANDER;
  bg.add(box(GX, 0.02, GZ - 7.45, 400, 0.04, 13.1, 6), phMat("asphalt", 1, 1, "#6e7076")); // up to the kerb (no bare strip of ground)
  bg.add(box(GX, 0.1, GZ + 0.6, 400, 0.2, 3, 3), phMat("pave", 1, 1, "#9c978c"));
  bg.add(box(GX, 0.1, GZ - 0.93, 400, 0.21, 0.08), col("#4a4742")); // a dark kerb face (the low sun no longer turns it into a glowing strip)
  bg.add(box(GX, 0.05, GZ + 12, 400, 0.1, 20, 4), phMat("grass", 1, 1, "#6e9a4e"));
  const HC = ["#c83a2e", "#e8c23a", "#3a6aa8", "#5a9a5a", "#f2efe6", "#e07a3a", "#7a4a8a"];
  for (let k = 0; k < 16; k++) house(bg, GX - 70 + k * 10, GZ + 12, 8.2, 7, HC[k % 7], k);
  for (let k = 0; k < 40; k++) bg.add(box(GX - 72 + k * 4, 0.5, GZ + 3.2, 0.08, 0.9, 0.08), col("#f2f0ea"));
  bg.add(box(GX, 0.82, GZ + 3.2, 160, 0.08, 0.06), col("#f2f0ea"));
  for (let k = 0; k < 30; k++) spruce(bg, GX - 80 + k * 6 + hash(k, 4) * 3, GZ + 26 + hash(k, 5) * 10, 9 + 5 * hash(k, 6));
  { const bus = m4(GX + 22, 0, GZ - 5.5, Math.PI / 2), yel = col("#e8b818"); // a yellow school bus at the kerb, no lettering
    bg.add(box(0, 1.7, 0, 2.5, 2.4, 11), yel, bus); bg.add(box(0, 1.1, 6.0, 2.3, 1.2, 1.6), yel, bus);
    for (const s of [-1, 1]) { bg.add(box(s * 1.26, 2.2, -0.5, 0.04, 0.8, 9), col("#2e3a4c"), bus); bg.add(box(s * 1.27, 1.2, 0, 0.04, 0.12, 11), col("#1e1d22"), bus); }
    for (const [sx, sz] of [[-1, -3.5], [1, -3.5], [-1, 4.5], [1, 4.5]]) bg.add(cyl(0.5, 0.5, 0.3, 12).rotateZ(Math.PI / 2).translate(sx * 1.2, 0.5, sz), col("#1e1d22"), bus); }
  bg.build(gander);
  // ======== THE DEBRIS YARD ========
  const yard = mk(), by = new Batch(), [YX, , YZ] = YARD;
  by.add(box(YX, -0.5, YZ, 1200, 1, 1200, 6), phMat("debris", 1, 1, "#9a968e"));
  by.add(box(YX, 0.02, YZ, 300, 0.04, 6, 4), phMat("concrete", 1, 1, "#a8a49c")); // the cleared track
  debrisField(by, YX, YZ + 30, 26, 3, 80); debrisField(by, YX - 40, YZ + 22, 16, 5, 40); debrisField(by, YX + 50, YZ + 26, 22, 7, 60);
  debrisField(by, YX + 10, YZ - 22, 12, 9, 30);
  for (let k = 0; k < 7; k++) { const x = YX - 60 + k * 20, g = box(0, 0, 0, 0.5, 14 + 8 * hash(k, 1), 0.5); g.rotateZ((hash(k, 2) - 0.5) * 0.9); g.rotateX((hash(k, 3) - 0.5) * 0.5); g.translate(x, 5, YZ + 40 + hash(k, 4) * 10); by.add(g, col("#5a4a42")); }
  { const ex = m4(YX + 30, 0, YZ + 16, -0.6), yel = col("#d8a028"); // a grapple excavator, no lettering
    by.add(box(0, 0.6, 0, 3.4, 1.2, 4.6), col("#2a2a2e"), ex); by.add(box(0, 2.0, 0.2, 3.0, 1.6, 3.6), yel, ex); by.add(box(-0.8, 3.3, 1.2, 1.2, 1.4, 1.2), yel, ex);
    const arm = box(0, 0, 0, 0.6, 0.6, 7); arm.rotateX(-0.5); arm.translate(0.6, 4.4, 4.2); by.add(arm, yel, ex); }
  for (const s of [-1, 1]) for (let k = 0; k < 20; k++) by.add(box(YX - 100 + k * 10, 0.6, YZ + s * 3.4, 0.06, 1.2, 0.06), col("#8a8a8a")); // a fence along the track
  by.build(yard);
  const treeCart = new THREE.Group(); { const tb = new Batch();
    tb.add(box(0, 0.62, 0, 1.4, 0.1, 0.9), col("#6a6a70")); for (const [sx, sz] of [[-0.55, -0.4], [0.55, -0.4], [-0.55, 0.4], [0.55, 0.4]]) tb.add(cyl(0.18, 0.18, 0.08, 10).rotateX(Math.PI / 2).translate(sx, 0.18, sz), col("#1e1d22"));
    for (const s of [-1, 1]) tb.add(box(s * 0.62, 0.4, 0, 0.06, 0.5, 0.06), col("#4a4a50"));
    for (const s of [-1, 1]) tb.add(box(0.8, 0.86, s * 0.4, 0.05, 0.5, 0.05), col("#4a4a50")); // the push handle at the back (local +x)
    tb.add(cyl(0.03, 0.03, 0.9, 8).rotateX(Math.PI / 2).translate(0.82, 1.1, 0), col("#4a4a50"));
    tb.add(new THREE.SphereGeometry(0.42, 12, 8).toNonIndexed().scale(1, 0.75, 1).translate(0, 0.98, 0), col("#a8865a")); // the root ball in burlap
    tb.add(cyl(0.08, 0.11, 1.7, 7).translate(0, 2.0, 0), col("#2a2220")); // the charred trunk, snapped off at the top
    for (const [a, l, y, tilt] of [[0.6, 0.8, 1.8, 0.9], [-0.9, 0.7, 2.1, 0.8], [2.4, 0.6, 2.4, 0.7], [3.6, 0.5, 1.6, 1.0], [-2.2, 0.55, 2.6, 0.6], [1.5, 0.45, 2.75, 0.5]] as [number, number, number, number][]) {
      const g = cyl(0.025, 0.05, l, 5); g.translate(0, l / 2, 0); g.rotateZ(-tilt); g.rotateY(a); g.translate(0, y, 0); tb.add(g, col("#2a2220"));
      if (a !== 3.6 && a !== -2.2) tb.add(new THREE.IcosahedronGeometry(0.13, 0).toNonIndexed().scale(1.3, 0.8, 1).translate(l * Math.sin(tilt) * Math.cos(a), y + l * Math.cos(tilt), -l * Math.sin(tilt) * Math.sin(a)), col("#5aa04a")); } // living sprigs on the branch tips
    tb.build(treeCart); yard.add(treeCart); }
  // ======== THE MEMORIAL PLAZA AND ONE WORLD TRADE CENTER ========
  const mem = mk(), bm = new Batch(), [MX, , MZ] = MEM;
  const falls = new THREE.MeshBasicMaterial({ map: PH.tex.falls ? PH.tex.falls.clone() : null, color: new THREE.Color(0.92, 0.96, 1.0), side: THREE.DoubleSide });
  if (falls.map) { falls.map.wrapS = falls.map.wrapT = THREE.RepeatWrapping; falls.map.needsUpdate = true; }
  { const gr = phMat("granite", 1, 1, "#b4b0aa"), [, , PZ0] = POOL_AT, hw = MEM_W / 2; // the plaza, open over the pool's void
    bm.add(box(MX, -0.1, (PZ0 + hw + MZ + 300) / 2, 600, 0.2, MZ + 300 - PZ0 - hw, 4), gr); bm.add(box(MX, -0.1, (MZ - 300 + PZ0 - hw) / 2, 600, 0.2, PZ0 - hw - MZ + 300, 4), gr);
    for (const s of [-1, 1]) bm.add(box(MX + s * (hw + 150), -0.1, PZ0, 300, 0.2, 2 * hw, 4), gr); }
  memorialPool(bm, POOL_AT[0], POOL_AT[2], falls);
  for (let i = -4; i <= 4; i++) for (let j = 0; j < 3; j++) { const x = MX + i * 14, z = POOL_AT[2] - MEM_W / 2 - 14 - j * 12; if (Math.abs(i) <= 1 && j === 0) continue; leafTree(bm, x + hash(i, j) * 2, z, 9 + 2 * hash(i + 9, j), "#4a7a3a", i * 3 + j); } // swamp white oaks
  for (let j = 0; j < 6; j++) for (const s of [-1, 1]) leafTree(bm, POOL_AT[0] + s * (MEM_W / 2 + 16), POOL_AT[2] - 25 + j * 10, 9, "#4a7a3a", j * 7 + s);
  leafTree(bm, POOL_AT[0] - 10, POOL_AT[2] - MEM_W / 2 - 9, 8.5, "#f6f2ea", 3); // the Survivor Tree, in white blossom, by the pool
  oneWTC(bm, ONE_AT[0], ONE_AT[2]);
  modCity(bm, MX, MZ, 1600, 12, (x, z) => near(x, z, MX, MZ, 200, 200) || near(x, z, ONE_AT[0], ONE_AT[2], 80, 80), 30, 180);
  bm.build(mem);
  for (let k = 0; k < 6; k++) place("bench", mem, MX - 25 + k * 10, 0, MZ + 16, 1.0, Math.PI);

  // ---- the plane, the damage, the dust ----
  const plane = new THREE.Group(); { const pb = new Batch(); airliner(pb, m4(0, 0, 0)); pb.build(plane, false); root.add(plane); plane.visible = false; }
  const mkGash = (parent: THREE.Group, w: V3, north: boolean) => { // north = the North Tower's north face; else the South Tower's south face
    const g = new THREE.Group(), b = new Batch(), o = north ? NT_OFF : ST_OFF, zf = north ? TW / 2 + 0.1 : -TW / 2 - 0.1;
    gash(b, w[0] + o[0], north ? 355 : 300, w[2] + o[2] + zf, 46, 22, true);
    gash(b, w[0] + o[0] - TW / 2 - 0.1, north ? 360 : 305, w[2] + o[2], 30, 14, false); // fire showing on the east face too
    b.build(g, false); parent.add(g); g.visible = false; return g;
  };
  const gS1 = mkGash(street, WS, true), gH1 = mkGash(harbor, WH, true), gH2 = mkGash(harbor, WH, false);
  // ---- per-frame posing ----
  const all: Sets = { plaza, street, harbor, tvshop, stair, fireh, bridge, pier, airf, gander, yard, mem };
  const posePlane = (fl: Flight, t: number) => {
    if (t >= fl.tI) { plane.visible = false; return; }
    const p = planeAt(fl, t); plane.visible = true; plane.position.set(p[0], p[1], p[2]);
    plane.rotation.set(0, 0, 0); plane.rotation.order = "YXZ";
    plane.rotation.y = Math.atan2(fl.dir[0], fl.dir[2]); plane.rotation.x = fl.climb * 0.8; plane.rotation.z = -fl.roll;
  };
  root.userData.pose = (id: number, t: number) => {
    for (const m of movers) if (m.v !== 0) {
      const d = m.v * (t - shotSpan(id)[0] / FPS);
      if (m.ax === "z") m.g.position.z = m.z0 + d; else m.g.position.x = m.x + d;
    }
    plane.visible = false;
    wire.visible = id === 2;
    if (id === 3 || id === 4) posePlane(flight1(WS), t);
    if (id === 5) posePlane(flight2(WH), t);
    wtcStreet.visible = id !== 9;
    gS1.visible = id === 4 && t >= T_IMPACT1;
    gH1.visible = id === 5; gH2.visible = id === 5 && t >= T_IMPACT2;
    for (const c of streetCars) c.visible = id !== 9;
    if (id === 15) { const P = walkAt(15, t), d = walkDir(15); treeCart.position.set(P[0] + d[0] * 1.3, P[1], P[2] + d[1] * 1.3); treeCart.rotation.y = Math.atan2(d[0], d[1]) + Math.PI / 2; }
    if (id === 16 || id === 17) { if (falls.map) falls.map.offset.y = (t * 0.9) % 1; }
  };
  void unlit; void metal; void litMat; void twinTower; void roofSlab; void SOUTH_H;
  return all;
};
