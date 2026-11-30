// The places of "What If Britain Had Won?", each built once into its own group, far apart in one scene: the New York
// waterfront in 1776 (stone quay, Georgian brick row, the British fleet), a State House square, the Appalachian crest
// with the 1763 line as a split-rail fence, a Shawnee town in the Ohio valley, a plantation gate on an oak road, a
// farm field with a cannon in the flowers, a London bank street, a modern porch house, snowy Ottawa with its Gothic
// parliament, a modern main street with British things in it, and a relief map of eastern North America (Natural
// Earth, public domain). Poly Haven CC0 textures and models (assets.ts) throughout, restyled to the two-tone toon look.
import * as THREE from "three";
import { Batch, box, plan, cyl, col, lam, unlit } from "./geo";
import { rep } from "./paint";
import { mapLandTex } from "./paint3";
import { m4, bush, tree } from "./props";
import {
  georgian, stateHouse, railFence, wegiwa, corn, liveOak, plantationHouse, gateFence, barn, bank, terrace, porchHouse, mailbox,
  picket, parliament, shop, pillarBox, phoneBox, flagPole, pine, fieldGun,
} from "./props_us";
import { place, phMat } from "./assets";
import { HARBOR, SQUARE, RIDGE, VALLEY, PLANT, FIELD, BANK, SUBURB, OTTAWA, MAIN, MAP, QUAY_Y, V3, mapXZ, APPALACHIANS } from "./story";

const groundPoly = (b: Batch, pts: [number, number][], y: number, m: THREE.Material, depth = 3, tile = 8) => {
  const g = plan(pts, y - depth, y), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  b.add(g, m);
};
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const lampPost = (b: Batch, parent: THREE.Object3D, x: number, y: number, z: number) => {
  b.add(cyl(0.07, 0.09, 3.2, 8).translate(x, y + 1.6, z), col("#2a2a2e"));
  place("lantern", parent, x, y + 3.2, z, 1.6);
};

export type Sets = Record<string, THREE.Group>;

export const buildSets = (root: THREE.Object3D, america: [number, number][][]): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  // ======== NEW YORK WATERFRONT, 1776 ========
  const harbor = mk(), bh = new Batch(), [HX, , HZ] = HARBOR;
  groundPoly(bh, rect(HX - 160, HZ, HX + 160, HZ + 60), QUAY_Y, phMat("cobble", 1, 1, "#e6ddd0"), 3, 2.6);
  bh.add(box(HX, QUAY_Y - 1.6, HZ - 0.4, 320, 3.2, 0.8, 1.4), phMat("rock", 1, 1, "#b8b0a4")); // quay wall
  bh.add(box(HX, QUAY_Y + 0.05, HZ + 0.2, 320, 0.12, 0.5, 1), phMat("stucco", 1, 1, "#d6cec2"));
  const hw = [11, 9, 13, 10, 12, 9, 11, 14, 10, 12, 9, 11];
  let hx = HX - 75;
  hw.forEach((w, i) => { georgian(bh, hx + w / 2, QUAY_Y, HZ + 30, Math.PI, w, 3 + (i % 3 === 1 ? 1 : 0), { brick: ["#e8c0a8", "#dcae96", "#e9cdb6", "#d49a84"][i % 4], doorC: ["#2f4a3a", "#2a3a5a", "#6a2a2a"][i % 3] }); hx += w + 0.2; });
  for (let i = 0; i < 14; i++) lampPost(bh, harbor, HX - 70 + i * 11, QUAY_Y, HZ + 14);
  bh.build(harbor);
  for (let i = 0; i < 22; i++) { const x = HX - 60 + hash(i, 3) * 120, z = HZ + 9 + hash(i, 4) * 10; if (Math.abs(x - HX) < 14 && z < HZ + 14) continue; place(i % 3 ? "barrels" : "crate", harbor, x, QUAY_Y, z, i % 3 ? 1.0 : 1.3, hash(i, 5) * 6); }
  // ======== STATE HOUSE SQUARE ========
  const square = mk(), bq = new Batch(), [QX, , QZ] = SQUARE;
  groundPoly(bq, rect(QX - 120, QZ - 120, QX + 120, QZ + 120), 0, phMat("cobble", 1, 1, "#e3dacb"), 3, 2.4);
  stateHouse(bq, QX, 0, QZ + 30, Math.PI);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) georgian(bq, QX + s * 38, 0, QZ - 30 + i * 13.2, s > 0 ? -Math.PI / 2 : Math.PI / 2, 13, 3, { brick: ["#e8c0a8", "#dcae96", "#e9cdb6"][i % 3] });
  for (let i = 0; i < 4; i++) georgian(bq, QX - 30 + i * 15, 0, QZ - 52, 0, 14.6, 3, { brick: ["#d49a84", "#e8c0a8"][i % 2] });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) tree(bq, QX + s * 22, 0, QZ - 22 + i * 12, 10);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) lampPost(bq, square, QX + s * 13, 0, QZ - 26 + i * 10);
  bq.build(square);
  // ======== APPALACHIAN CREST: the 1763 line ========
  const ridge = mk(), br = new Batch(), [RX, , RZ] = RIDGE;
  groundPoly(br, rect(RX - 400, RZ - 400, RX + 400, RZ + 400), 0, phMat("sgrass", 1, 1, "#cfe2a8"), 3, 9);
  railFence(br, RX - 0.2, RZ - 60, RX - 0.2, RZ + 60, 0);
  const hills = lam("hillsR", () => ({ color: "#6f9e6a" })), far1 = lam("hillsF1", () => ({ color: "#5f8fa0" })), far2 = lam("hillsF2", () => ({ color: "#7aa0c4" }));
  br.build(ridge);
  // the ranges to the west (+x): rows of blue ridges, each fainter (fog does the rest)
  const bR = new Batch();
  const range = (dx: number, h: number, m: THREE.Material, seed: number) => {
    for (let z = RZ - 1400; z < RZ + 1400; z += h * 1.1) { const k = hash(z, seed), g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); g.scale(h * 0.9, h * (0.5 + 0.3 * k), h * (1.5 + k)); bR.add(g, m, m4(RX + dx + (k - 0.5) * h, -h * 0.1, z)); }
  };
  range(160, 70, hills, 1); range(420, 140, far1, 2); range(900, 260, far2, 3); range(-260, 90, hills, 4);
  bR.build(ridge, false);
  { const bt = new Batch(); for (let i = 0; i < 70; i++) { const x = RX - 50 + hash(i, 21) * 90, z = RZ - 50 + hash(i, 22) * 110; if (Math.abs(z - RZ) < 9 && x > RX - 16 && x < RX + 6) continue; pine(bt, x, 0, z, 9 + 6 * hash(i, 23), false, i); } bt.build(ridge); }
  // ======== SHAWNEE TOWN, OHIO VALLEY ========
  const valley = mk(), bv = new Batch(), [VX, , VZ] = VALLEY;
  groundPoly(bv, rect(VX - 400, VZ - 400, VX + 400, VZ + 400), 0, phMat("grass", 1, 1, "#d8eab0"), 3, 11);
  groundPoly(bv, rect(VX - 400, VZ - 1.4, VX + 400, VZ + 1.4), 0.02, phMat("path", 1, 1, "#e6d6b8"), 0.5, 3);
  for (let i = 0; i < 9; i++) wegiwa(bv, VX - 26 + i * 7.5 + hash(i, 31) * 2, 0, VZ + 9 + (i % 3) * 7 + hash(i, 32) * 2, Math.PI + (hash(i, 33) - 0.5) * 0.6, 0.85 + 0.25 * hash(i, 34));
  bv.add(box(VX + 4, 2.2, VZ + 30, 16, 4.4, 7, 1), phMat("planks", 0.5, 0.5, "#b08a66")); // council house
  for (let r = 0; r < 6; r++) for (let k = 0; k < 14; k++) corn(bv, VX - 52 + k * 1.3 + (r % 2) * 0.6, 0, VZ + 4 + r * 1.4, 1.9 + 0.4 * hash(r * 20 + k, 35));
  for (let i = 0; i < 26; i++) tree(bv, VX - 80 + hash(i, 36) * 160, 0, VZ + 48 + hash(i, 37) * 60, 11 + 6 * hash(i, 38));
  const vh = lam("hillsV", () => ({ color: "#7aa07a" }));
  { const bb = new Batch(); for (let z = 0; z < 3; z++) for (let x = VX - 900; x < VX + 900; x += 160) { const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); g.scale(170 + 40 * hash(x, z), 22 + 16 * hash(x, z + 9), 120); bb.add(g, vh, m4(x, -6, VZ + 520 + z * 320)); } bb.build(valley, false); }
  bv.build(valley);
  // ======== PLANTATION GATE AND THE OAK ROAD ========
  const plant = mk(), bp = new Batch(), [PX, , PZ] = PLANT;
  groundPoly(bp, rect(PX - 300, PZ - 300, PX + 300, PZ + 300), 0, phMat("grass", 1, 1, "#d6e6a6"), 3, 11);
  groundPoly(bp, rect(PX - 2.6, PZ - 300, PX + 2.6, PZ + 70), 0.02, phMat("path", 1, 1, "#e8d2b0"), 0.5, 3);
  plantationHouse(bp, PX, 0, PZ + 80, Math.PI);
  gateFence(bp, PX, 0, PZ + 8, 60);
  for (let i = 0; i < 14; i++) for (const s of [-1, 1]) liveOak(bp, PX + s * (12 + hash(i, s + 3) * 2), 0, PZ + 70 - i * 14, 8 + 3 * hash(i, s), i * 2 + (s > 0 ? 1 : 0));
  bp.build(plant);
  // ======== THE FIELD: a cannon that never fired ========
  const field = mk(), bf = new Batch(), [FX, , FZ] = FIELD;
  groundPoly(bf, rect(FX - 300, FZ - 300, FX + 300, FZ + 300), 0, phMat("grass", 1, 1, "#d2eaa0"), 3, 11);
  groundPoly(bf, rect(FX - 300, FZ - 1.1, FX + 300, FZ + 1.1), 0.02, phMat("path", 1, 1, "#e8d8b8"), 0.5, 3);
  railFence(bf, FX - 120, FZ + 4.5, FX + 120, FZ + 4.5, 0);
  barn(bf, FX + 16, 0, FZ + 34, Math.PI + 0.3);
  for (let i = 0; i < 18; i++) tree(bf, FX - 90 + i * 11 + hash(i, 41) * 4, 0, FZ + 60 + hash(i, 42) * 30, 9 + 4 * hash(i, 43));
  for (let i = 0; i < 12; i++) bush(bf, FX - 30 + hash(i, 44) * 60, 0, FZ + 6 + hash(i, 45) * 6, 0.7 + 0.4 * hash(i, 46));
  fieldGun(bf, FX + 1.6, 0, FZ + 2.6, 0, 1.0); // broadside to the lens, muzzle toward +x (the walkers' heading)
  bf.build(field);
  // ======== LONDON: THE BANK ========
  const bankS = mk(), bb2 = new Batch(), [BX, , BZ] = BANK;
  groundPoly(bb2, rect(BX - 200, BZ - 200, BX + 200, BZ + 200), 0, phMat("asphalt", 1, 1, "#b8b4ae"), 3, 5);
  groundPoly(bb2, rect(BX - 200, BZ - 4, BX + 200, BZ + 12), 0.12, phMat("stucco", 1, 1, "#cfc8bc"), 0.5, 1.5);
  bank(bb2, BX, 0, BZ + 12, Math.PI);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) terrace(bb2, BX + s * (21 + i * 16), 0, BZ + 14, Math.PI, 16, ["#cfc8bc", "#d9d2c4", "#c4bdb2"][i % 3]);
  for (let i = 0; i < 6; i++) terrace(bb2, BX - 45 + i * 18, 0, BZ - 30, 0, 18, ["#c4bdb2", "#cfc8bc"][i % 2]);
  pillarBox(bb2, BX + 5.5, 0.12, BZ - 2.2);
  bb2.build(bankS);
  for (let i = 0; i < 6; i++) place("lamp", bankS, BX - 25 + i * 10, 0.12, BZ - 3.2, 1.0, Math.PI);
  // ======== SUBURB: THE TWO TEENAGERS ========
  const suburb = mk(), bs = new Batch(), [SX, , SZ] = SUBURB;
  groundPoly(bs, rect(SX - 200, SZ - 200, SX + 200, SZ + 200), 0, phMat("grass", 1, 1, "#cfe8a0"), 3, 10);
  groundPoly(bs, rect(SX - 200, SZ - 16, SX + 200, SZ - 9), 0.01, phMat("asphalt", 1, 1, "#a8a8aa"), 0.5, 5);
  groundPoly(bs, rect(SX - 200, SZ - 9, SX + 200, SZ - 7.2), 0.1, phMat("stucco", 1, 1, "#d8d4cc"), 0.5, 1.5);
  groundPoly(bs, rect(SX + 0.9, SZ - 7.2, SX + 2.3, SZ + 1.8), 0.04, phMat("stucco", 1, 1, "#d8d4cc"), 0.5, 1.5);
  porchHouse(bs, SX, 0, SZ + 10, Math.PI, "#e9eef2", true);
  for (const [dx, c] of [[-18, "#f2e6c8"], [18, "#d8e6f0"], [-36, "#e8d8e0"], [36, "#f0f0e6"]] as const) porchHouse(bs, SX + dx, 0, SZ + 12, Math.PI, c);
  picket(bs, SX - 7, SX + 0.6, 0, SZ - 6.8); picket(bs, SX + 2.6, SX + 7, 0, SZ - 6.8);
  mailbox(bs, SX + 3.0, 0, SZ - 7.6);
  for (let i = 0; i < 6; i++) bush(bs, SX - 5 + i * 1.8 + (i > 2 ? 3.4 : 0), 0, SZ + 4.6, 0.6);
  for (let i = 0; i < 8; i++) tree(bs, SX - 50 + i * 14, 0, SZ + 26 + hash(i, 51) * 6, 10);
  bs.build(suburb);
  place("rocker", suburb, SX + 3.4, 0.92, SZ + 3.6, 1.0, Math.PI + 0.3);
  place("hydrant", suburb, SX - 5, 0.1, SZ - 8.0, 1.0);
  // ======== OTTAWA IN SNOW ========
  const ottawa = mk(), bo = new Batch(), [OX, , OZ] = OTTAWA;
  groundPoly(bo, rect(OX - 300, OZ - 300, OX + 300, OZ + 300), 0, phMat("snow", 1, 1, "#ffffff"), 3, 4);
  groundPoly(bo, rect(OX - 2, OZ - 300, OX + 2, OZ + 44), 0.03, phMat("cobble", 1, 1, "#d8dce4"), 0.5, 2.4);
  groundPoly(bo, rect(OX - 300, OZ - 12.6, OX + 300, OZ - 9.4), 0.03, phMat("cobble", 1, 1, "#d8dce4"), 0.5, 2.4);
  parliament(bo, OX, 0, OZ + 60, Math.PI);
  for (let i = 0; i < 8; i++) lampPost(bo, ottawa, OX - 35 + i * 10, 0, OZ - 8.2);
  bo.build(ottawa);
  { const bt = new Batch(); for (let i = 0; i < 30; i++) { const x = OX - 70 + hash(i, 61) * 140, z = OZ + 6 + hash(i, 62) * 36; if (Math.abs(x - OX) < 9) continue; pine(bt, x, 0, z, 7 + 4 * hash(i, 63), true, i); } bt.build(ottawa); }
  // ======== MAIN STREET, A BRITISH AMERICA ========
  const main = mk(), bm = new Batch(), [MX, , MZ] = MAIN;
  groundPoly(bm, rect(MX - 300, MZ - 300, MX + 300, MZ + 300), 0, phMat("asphalt", 1, 1, "#a6a6a8"), 3, 5);
  groundPoly(bm, rect(MX - 300, MZ + 0.6, MX + 300, MZ + 5.2), 0.15, phMat("stucco", 1, 1, "#d8d4cc"), 0.5, 1.5);
  groundPoly(bm, rect(MX - 300, MZ - 14.2, MX + 300, MZ - 9.6), 0.15, phMat("stucco", 1, 1, "#d8d4cc"), 0.5, 1.5);
  const shopsN: [number, string, string, boolean][] = [[9, "#d9a690", "#2f6a8a", false], [8, "#f2efe6", "#b8352e", true], [10, "#c99a84", "#2f7a5a", false], [9, "#e8dcc8", "#e0a030", true], [11, "#d49a84", "#3a4a8a", false], [8, "#cfe0e6", "#b8352e", true], [10, "#e2b49c", "#6a3a6a", false]];
  let sx2 = MX - 34;
  shopsN.forEach(([w, c, a, cl]) => { shop(bm, sx2 + w / 2, 0.15, MZ + 10.2, Math.PI, w, c, a, cl); sx2 += w; });
  sx2 = MX - 40;
  shopsN.slice().reverse().forEach(([w, c, a, cl]) => { shop(bm, sx2 + w / 2, 0.15, MZ - 19.4, 0, w, c, a, cl); sx2 += w + 1; });
  pillarBox(bm, MX - 1.0, 0.15, MZ + 4.2);
  for (const dz of [-0.12, 0.12]) bm.add(box(MX, 0.025, MZ - 4.5 + dz, 600, 0.02, 0.1), unlit("#e8c040", 0.95)); // US double yellow centre line
  phoneBox(bm, MX - 6.8, 0.15, MZ + 4.3);
  for (const x of [-3.5, 2.5, 16]) flagPole(bm, MX + x, 0.15, MZ + 4.9, 7);
  bm.build(main);
  for (let i = 0; i < 7; i++) place("lamp", main, MX - 36 + i * 12, 0.15, MZ + 1.2, 1.0, Math.PI);
  place("hydrant", main, MX + 0.6, 0.15, MZ + 3.6, 1.0);
  place("bench", main, MX + 9, 0.15, MZ + 4.4, 1.0, Math.PI);
  // ======== MAP: EASTERN NORTH AMERICA ========
  const map = mk(), bmp = new Batch(), [AX, , AZ] = MAP;
  bmp.add(plan(rect(AX - 1600, AZ - 1600, AX + 1600, AZ + 1600), -1, 0.0), lam("mapSea", () => ({ color: "#4f93c9" })));
  const landM = lam("mapLandUS", () => ({ map: rep(mapLandTex(), 1, 1), color: "#c4d8a4" }));
  for (const ring of america) {
    const pts = ring.map(([lo, la]) => { const p = mapXZ(lo, la); return [p[0], p[2]] as [number, number]; });
    const g = plan(pts, 0.0, 0.9), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 60, p.getZ(i) / 60);
    bmp.add(g, landM);
  }
  // the Appalachians: a band of small round peaks west of the line
  const mtn = lam("mapMtn", () => ({ color: "#8a9466" })), mtn2 = lam("mapMtn2", () => ({ color: "#76825a" }));
  for (let i = 0; i < APPALACHIANS.length - 1; i++) {
    const [a0, b0] = APPALACHIANS[i], [a1, b1] = APPALACHIANS[i + 1], n = 7;
    for (let k = 0; k < n; k++) for (let r = 0; r < 3; r++) {
      const u = (k + hash(i * 10 + k, r)) / n, lo = a0 + (a1 - a0) * u + [-0.62, -0.32, 0.36][r] + (hash(r, k * 3 + i) - 0.5) * 0.1, la = b0 + (b1 - b0) * u + (hash(k, i + r) - 0.5) * 0.3, p = mapXZ(lo, la);
      const hm = 9 + 7 * hash(r, k + i), g = new THREE.ConeGeometry(6.5 + 3 * hash(k, r + i), hm, 7).toNonIndexed(); bmp.add(g, r % 2 ? mtn2 : mtn, m4(p[0], 0.9 + hm / 2 - 1, p[2]));
    }
  }
  bmp.build(map, false);
  // the 1763 line: a red ribbon in 120 short pieces, revealed north to south by world.update (map.userData.line)
  const lineM = unlit("#d42a2a"), pieces: THREE.Mesh[] = [], lineG = new THREE.Group();
  const pts = APPALACHIANS.map(([lo, la]) => mapXZ(lo, la)), segL = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[2] - pts[i][2])), tot = segL.reduce((a, b) => a + b, 0);
  const at = (d: number): [number, number] => { let i = 0; while (i < segL.length - 1 && d > segL[i]) { d -= segL[i]; i++; } const k = Math.min(1, d / segL[i]); return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][2] + (pts[i + 1][2] - pts[i][2]) * k]; };
  for (let i = 0; i < 120; i++) {
    const [x0, z0] = at((tot * i) / 120), [x1, z1] = at((tot * (i + 1)) / 120), L = Math.hypot(x1 - x0, z1 - z0) + 0.8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L, 0.4, 3.0), lineM);
    m.position.set((x0 + x1) / 2, 1.5, (z0 + z1) / 2); m.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); m.visible = false; lineG.add(m); pieces.push(m);
  }
  map.add(lineG); map.userData.line = pieces;
  return { harbor, square, ridge, valley, plant, field, bank: bankS, suburb, ottawa, main, map };
};
export type { V3 };
