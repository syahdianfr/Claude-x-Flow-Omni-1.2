// The places of "The Clove Island", each built once into its own group, far apart in one scene: Ternate (village,
// kedaton, mosque, Portuguese coral-stone fort, pier, clove groves, the old Afo tree) under Gamalama; the five clove
// islands of North Maluku in a row; a Ming palace hall; a European counting house; Giri in Java; the Javanese port and
// Malacca (reused from the previous short); a modern street with an ice-cream van; a clove grove the Dutch burn; a
// modern clove village; the relief map of Maluku (Natural Earth, public domain). Poly Haven CC0 textures and models
// (assets.ts) are used throughout, restyled to the two-tone toon look.
import * as THREE from "three";
import { Batch, V, box, plan, cyl, col, lam, unlit } from "./geo";
import { rep } from "./paint";
import { groundTex, mapLandTex, cloveTarpTex, jungleTex } from "./paint3";
import {
  MAT, m4, palm, banana, bush, stiltHouse, masjidJawa, balai, payung, pier, stall, sack, basket, frustum4, tajug,
  cloveTree, oldCloveTree, volcano, fort, iceTruck, cloveTarp, House,
} from "./props";
import { place, phMat } from "./assets";
import { buildNus } from "./sets_nus";
import { TERNATE, ISLES, CHINA, EUROPE, GIRI, ICE, GROVE, DRY, MAP, GROUND, V3, FORT, AFO, ISLE_LIST } from "./story";
const ROOMP: V3 = [-12000, 0, 800];

const ground = (key: string, kind: "sand" | "earth" | "grass" | "plaza", tile: number) => lam("g" + key, () => ({ map: rep(groundTex(kind), tile, tile) }));
const groundPoly = (b: Batch, pts: [number, number][], y: number, m: THREE.Material, depth = 3, tile = 8) => {
  const g = plan(pts, y - depth, y), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  b.add(g, m);
};
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const H = (w: number, d: number, roof: House["roof"]): House => ({ w, d, post: 1.7, wall: 2.5, roof, walls: "gedek" });
/** a Poly Haven thatch / bamboo stilt house variant */
const phHouse = (b: Batch, x: number, y: number, z: number, yaw: number, w: number, d: number) => {
  stiltHouse(b, x, y, z, yaw, { ...H(w, d, "ijuk"), walls: "gedek" });
};

export type Sets = Record<string, THREE.Group> & { cannons: THREE.Object3D[]; mapXZ: (lon: number, lat: number) => V3; islets: [number, number][] };

export const buildSets = (root: THREE.Object3D, maluku: [number, number][][]): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const forest = lam("jungleSlope", () => ({ map: rep(jungleTex(), 22, 1) })), rockM = phMat("volc", 12, 3, "#b9a89a");
  const noShadow = (bb: Batch, parent: THREE.Object3D) => { const g = bb.build(new THREE.Group(), false); g.traverse((o) => { (o as THREE.Mesh).receiveShadow = false; }); parent.add(g); };
  // ======== TERNATE ========
  const ternate = mk(), b = new Batch(), [TX, , TZ] = TERNATE;
  groundPoly(b, rect(TX - 900, TZ + 12, TX + 900, TZ + 420), GROUND, phMat("grass", 1, 1, "#d6efb2"), 3, 10);
  groundPoly(b, rect(TX - 900, TZ - 4, TX + 900, TZ + 14), GROUND - 0.05, phMat("sand", 1, 1, "#fff3d8"), 3, 6);
  b.add(plan(rect(TX - 900, TZ - 14, TX + 900, TZ - 3), -1.5, 0.35), lam("shallowT", () => ({ color: "#e2cf9e" })));
  { const bvo = new Batch(); volcano(bvo, TX, TZ + 1350, 1000, 760, forest, rockM); noShadow(bvo, ternate); }
  // village on the coastal plain, the kedaton and the sultan's mosque behind, the fort by the shore to the west
  const houses: [number, number, number][] = [[-40, 40, 0.1], [-20, 56, -0.1], [10, 44, 0.2], [30, 60, 0], [50, 40, -0.2], [70, 56, 0.1], [-60, 64, 0.2],
    [90, 44, 0], [110, 62, -0.1], [-30, 84, 0], [20, 90, 0.15], [60, 92, -0.1], [100, 88, 0.1], [-70, 96, 0], [130, 40, 0.1], [150, 70, -0.1]];
  houses.forEach(([x, z, yaw], i) => phHouse(b, TX + x, GROUND, TZ + z, Math.PI + yaw, 6 + hash(i, 3) * 1.5, 5));
  balai(b, TX + 20, GROUND, TZ + 150, Math.PI);
  payung(b, TX + 20.62, GROUND + 1.4, TZ + 152.1, 3.0); // the royal parasol, pole beside the sultan's shoulder (dead behind him it grew out of his turban)
  masjidJawa(b, TX + 70, GROUND, TZ + 140, Math.PI, 1.1, 4, "ijuk", MAT.white());
  fort(b, TX - 160, GROUND, TZ + 40, phMat("coral", 1, 1, "#fff6ea"), col("#c46a46")); // plain terracotta roofs (tiled texture read as bleachers)
  pier(b, TX + 40, 1.7, TZ + 8, TZ - 40, 3.4);
  for (let i = 0; i < 12; i++) sack(b, TX + 38.6 + (i % 4) * 0.7, 1.7, TZ - 14 - Math.floor(i / 4) * 0.8, "cloves", 0.8);
  for (let i = 0; i < 6; i++) stall(b, TX - 10 + i * 9, GROUND, TZ + 22 + (i % 2) * 3, (hash(i) - 0.5) * 0.4);
  for (let i = 0; i < 20; i++) palm(b, TX - 220 + i * 22 + hash(i, 5) * 6, GROUND, TZ + 4 + hash(i, 6) * 10, 7 + 3 * hash(i, 7), 0.15 + 0.15 * hash(i, 8), hash(i, 9) * 6);
  // clove groves on the slopes behind the town
  for (let i = 0; i < 160; i++) {
    const x = TX - 420 + hash(i, 11) * 840, z = TZ + 170 + hash(i, 12) * 240;
    if (Math.abs(x - TX - 20) < 30 && z < TZ + 175) continue;
    cloveTree(b, x, GROUND, z, 8 + 4 * hash(i, 13), true, i);
  }
  for (let i = 0; i < 14; i++) banana(b, TX - 100 + hash(i, 14) * 260, GROUND, TZ + 100 + hash(i, 15) * 60, 3.4, hash(i, 16) * 6);
  b.add(cyl(46, 22, 9, 16).translate(AFO[0], GROUND + 4.5, AFO[2] + 4), phMat("grass", 6, 2, "#a9d4a0")); // the Afo knoll
  oldCloveTree(b, AFO[0], GROUND + 9, AFO[2]);
  b.build(ternate);
  const cannons: THREE.Object3D[] = [];
  for (const [bx, bz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) cannons.push(place("cannon", ternate, FORT[0] + bx * 23, GROUND + 7.6, FORT[2] + bz * 23, 1.6, bz < 0 ? Math.PI : 0));
  // Poly Haven coast-rock fields (~45 x 50 m at scale 1): seaward-facing (yaw ~PI puts their long side in the water),
  // kept off the village, pier and market (a 3x field once swallowed the market camera)
  for (let i = 0; i < 10; i++) { const x = TX - 430 + i * 95 + hash(i, 21) * 20; if (x > TX - 300 && x < TX + 200) continue;
    place(i % 2 ? "rocks1" : "rocks2", ternate, x, -0.4, TZ - 16 - hash(i, 22) * 4, 0.9 + 0.4 * hash(i, 23), Math.PI + (hash(i, 24) - 0.5) * 0.6); }
  for (let i = 0; i < 5; i++) place(i % 2 ? "tree1" : "tree2", ternate, TX - 120 + i * 60 + hash(i, 25) * 10, GROUND, TZ + 18 + hash(i, 26) * 8, 1.4, hash(i, 27) * 6);
  for (let i = 0; i < 6; i++) place(i % 2 ? "basket1" : "basket2", ternate, TX + 41.8 + (i % 2) * 0.8, 1.7, TZ - 18 - Math.floor(i / 2) * 0.9, 1.6);
  place("barrels", ternate, TX + 38, 1.7, TZ - 24, 1); place("crate", ternate, TX + 42, 1.7, TZ - 27, 1);
  for (let i = 0; i < 18; i++) place(i % 3 ? "shrub2" : "fern", ternate, TX - 80 + hash(i, 31) * 240, GROUND, TZ + 30 + hash(i, 32) * 90, 1.2 + hash(i, 33));
  // ======== THE FIVE CLOVE ISLANDS (north to south) + Halmahera's coast to the east ========
  const isles = mk(), bi = new Batch(), [IX, , IZ] = ISLES;
  { const bvo = new Batch(); ISLE_LIST.forEach(([dz, r, h]) => volcano(bvo, IX, IZ + dz, r, h, forest, rockM)); noShadow(bvo, isles); }
  bi.add(new THREE.CylinderGeometry(2600, 3200, 120, 24, 1, false).toNonIndexed().scale(0.5, 1, 1.6).translate(IX + 3600, 50, IZ + 2600), forest);
  bi.build(isles, false);
  // ======== MING PALACE HALL ========
  const china = mk(), bc = new Batch(), [CX, , CZ] = CHINA;
  bc.add(box(CX, -0.1, CZ, 26, 0.2, 20, 2), phMat("volc", 6, 5, "#8a8590"));
  for (const sx of [-1, 1]) bc.add(box(CX + sx * 13, 4, CZ, 0.4, 8, 20, 2), col("#8a2a22"));
  bc.add(box(CX, 4, CZ + 10, 26, 8, 0.4, 2), col("#8a2a22"));
  bc.add(box(CX, 8.1, CZ, 26, 0.3, 20, 2), col("#4a2a22"));
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) { bc.add(cyl(0.42, 0.42, 8, 14).translate(CX + sx * 5, 4, CZ - 6 + k * 4.6), col("#b0302a")); bc.add(cyl(0.6, 0.5, 0.4, 14).translate(CX + sx * 5, 0.2, CZ - 6 + k * 4.6), col("#d9b04a")); }
  for (let k = 0; k < 3; k++) bc.add(box(CX, 0.25 + k * 0.5, CZ + 6.4 - k * 0.6, 8 - k * 1.2, 0.5, 4.4 - k * 0.6, 1), col(k === 2 ? "#c9a24a" : "#7a2a24"));
  bc.add(box(CX, 2.6, CZ + 7.4, 2.6, 1.6, 1.4, 1), col("#c9302a")); bc.add(box(CX, 3.7, CZ + 8.0, 3.0, 2.4, 0.3, 1), col("#d9b04a")); // throne
  bc.add(box(CX, 4.6, CZ + 9.6, 9, 6, 0.2, 1), unlit("#c9963a", 1.0)); // golden screen
  for (const sx of [-1, 1]) for (let k = 0; k < 2; k++) { const x = CX + sx * 9, z = CZ - 4 + k * 6; bc.add(new THREE.SphereGeometry(0.55, 12, 8).toNonIndexed().scale(1, 1.25, 1).translate(x, 6.2, z), unlit("#ff8a4a", 1.25)); bc.add(cyl(0.02, 0.02, 1.4, 4).translate(x, 7.4, z), col("#2a1a14")); }
  bc.build(china, false);
  place("teaTable", china, CX - 8, 0, CZ + 2, 1.2, 0.3); place("cnStool", china, CX - 7, 0, CZ + 0.6, 1.2); place("cnConsole", china, CX + 8.5, 0, CZ + 7, 1.4, Math.PI);
  place("brass", china, CX + 8.5, 1.1, CZ + 7, 1.2); place("ceramic", china, CX - 11.5, 0, CZ + 6, 2.2);
  // ======== EUROPEAN COUNTING HOUSE ========
  const europe = mk(), be = new Batch(), [EX, , EZ] = EUROPE;
  be.add(box(EX, -0.1, EZ, 12, 0.2, 10, 2), phMat("wood", 3, 3, "#ffe8cc"));
  for (const sx of [-1, 1]) be.add(box(EX + sx * 6, 2.5, EZ, 0.3, 5, 10, 2), MAT.cream());
  be.add(box(EX, 2.5, EZ + 5, 12, 5, 0.3, 2), MAT.cream());
  be.add(box(EX, 2.8, EZ + 4.84, 2.4, 2.0, 0.04), unlit("#cfe4ff", 1.2)); // window light
  be.add(box(EX, 5.1, EZ, 12, 0.2, 10, 2), MAT.teakD());
  be.add(box(EX, 0.9, EZ + 1.5, 3.4, 0.1, 1.6, 1), MAT.teak()); for (const sx of [-1.5, 1.5]) for (const sz of [0.8, 2.2]) be.add(box(EX + sx, 0.45, EZ + sz, 0.12, 0.9, 0.12), MAT.teakD());
  for (let i = 0; i < 40; i++) be.add(cyl(0.05, 0.05, 0.012, 10).translate(EX + 0.6 + (i % 8) * 0.11, 0.96 + Math.floor(i / 8) * 0.013, EZ + 1.2 + (i % 3) * 0.1), col("#e2b84a"));
  be.build(europe, false);
  place("chest", europe, EX + 1.2, 0, EZ + 3.4, 1.1, Math.PI); place("barrels", europe, EX - 4.6, 0, EZ + 3.4, 1); place("crate", europe, EX + 4.4, 0, EZ + 3.0, 1);
  // ======== GIRI (Java) ========
  const giri = mk(), bg = new Batch(), [GX, , GZ] = GIRI;
  groundPoly(bg, rect(GX - 400, GZ - 300, GX + 400, GZ + 400), 0.5, phMat("grass", 1, 1, "#d6efb2"), 3, 10);
  bg.add(cyl(70, 30, 14, 18).translate(GX, 7.5, GZ + 40), phMat("grass", 8, 2, "#cfe8aa"));
  masjidJawa(bg, GX, 14.5, GZ + 40, Math.PI, 1.0, 3, "shingle", MAT.white());
  for (let i = 0; i < 16; i++) palm(bg, GX - 90 + hash(i, 41) * 180, 0.5, GZ - 30 + hash(i, 42) * 50, 8 + 3 * hash(i, 43), 0.2, hash(i, 44) * 6);
  for (let i = 0; i < 12; i++) banana(bg, GX - 60 + hash(i, 45) * 120, 0.5, GZ - 10 + hash(i, 46) * 30, 3.4, hash(i, 47) * 6);
  bg.build(giri);
  // ======== MODERN STREET + ICE-CREAM VAN ========
  const ice = mk(), bs = new Batch(), [SX, , SZ] = ICE;
  groundPoly(bs, rect(SX - 300, SZ - 300, SX + 300, SZ + 300), 0.5, phMat("grass", 1, 1, "#d6efb2"), 3, 10);
  bs.add(box(SX, 0.52, SZ, 400, 0.04, 10), col("#55585e"));
  for (const sz of [-1, 1]) bs.add(box(SX, 0.62, SZ + sz * 6.5, 400, 0.24, 3), col("#d9d3c6"));
  for (let i = -6; i <= 6; i++) bs.add(box(SX + i * 14, 0.545, SZ, 5, 0.01, 0.25), unlit("#efe9da"));
  const facade = ["#f2d7a6", "#cfe3e8", "#f5c9b8", "#e6e0f2", "#d8e8c4"];
  for (let i = -5; i <= 5; i++) { const h = 7 + (i * 7 % 5 + 5) % 5 * 1.6; bs.add(box(SX + i * 13, 0.6 + h / 2, SZ + 14, 12, h, 8, 2), lam("fac" + i, () => ({ color: facade[(i + 10) % 5] }))); bs.add(box(SX + i * 13, 2.0, SZ + 9.98, 3, 2.6, 0.04), unlit("#3a5068")); }
  iceTruck(bs, SX + 2, 0.55, SZ + 3.0, Math.PI / 2);
  for (let i = 0; i < 6; i++) palm(bs, SX - 60 + i * 24, 0.6, SZ - 9, 7, 0.1, i);
  bs.build(ice);
  // ======== THE GROVE THE DUTCH BURN ========
  const grove = mk(), bv = new Batch(), [VX, , VZ] = GROVE;
  { const bvo = new Batch(); volcano(bvo, VX, VZ + 420, 360, 140, forest, rockM); noShadow(bvo, grove); }
  groundPoly(bv, rect(VX - 260, VZ - 4, VX + 260, VZ + 160), GROUND, phMat("grass", 1, 1, "#d6efb2"), 3, 10);
  groundPoly(bv, rect(VX - 260, VZ - 14, VX + 260, VZ - 2), GROUND - 0.05, phMat("sand", 1, 1, "#fff3d8"), 3, 6);
  for (let i = 0; i < 70; i++) { const x = VX - 60 + hash(i, 51) * 120, z = VZ + 8 + hash(i, 52) * 70; if (z < VZ + 26 && Math.abs(x - VX) < 22) continue; cloveTree(bv, x, GROUND, z, 8 + 3 * hash(i, 53), true, 100 + i); }
  bv.build(grove);
  // ======== MODERN CLOVE VILLAGE ========
  const dry = mk(), bd = new Batch(), [DX, , DZ] = DRY;
  groundPoly(bd, rect(DX - 300, DZ - 300, DX + 300, DZ + 300), 0.5, phMat("grass", 1, 1, "#d6efb2"), 3, 10);
  bd.add(box(DX, 0.52, DZ, 400, 0.04, 7), col("#5a5c60"));
  const tarp = lam("tarpCloves", () => ({ map: rep(cloveTarpTex(), 1.2, 1.2) }));
  for (let i = -3; i <= 3; i++) cloveTarp(bd, DX + i * 6.5, 0.54, DZ + 6.8, 5.6, 3.6, 0, tarp);
  for (let i = -3; i <= 3; i++) cloveTarp(bd, DX + i * 6.5 + 2, 0.54, DZ - 6.4, 5.6, 3.0, 0, tarp);
  for (let i = -4; i <= 4; i++) { const x = DX + i * 12; bd.add(box(x, 2.1, DZ + 14, 9, 3.2, 7, 2), lam("dryH" + (i & 3), () => ({ color: ["#f1e6cf", "#d9ece4", "#f3d9c8", "#e8e2f2"][(i + 8) % 4] })));
    bd.add(frustum4(10.4, 2.4, 2.4).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.8)).translate(x, 3.7, DZ + 14), phMat("tiles", 1, 1, "#ffd8c0"));
    bd.add(box(x + 1.2, 1.55, DZ + 10.47, 1.0, 2.0, 0.06), col(["#2f6a5a", "#7a4a2e", "#3a5a8a"][(i + 9) % 3])); // door
    for (const wx of [-2.6, 3.4]) { bd.add(box(x + wx, 2.35, DZ + 10.47, 1.3, 1.0, 0.05), col("#f8f4ea")); bd.add(box(x + wx, 2.35, DZ + 10.44, 1.05, 0.78, 0.05), unlit("#3a5068")); } }
  for (let i = 0; i < 10; i++) cloveTree(bd, DX - 60 + i * 13, 0.5, DZ + 26 + (i % 2) * 5, 9, true, 300 + i);
  bd.add(box(DX + 7, 0.75, DZ + 10.5, 2.2, 0.08, 0.6, 1), MAT.teak()); for (const sx of [-1, 1]) bd.add(box(DX + 7 + sx, 0.38, DZ + 10.5, 0.08, 0.76, 0.5), MAT.teakD()); // bench
  bd.build(dry);
  place("basket1", dry, DX - 3, 0.54, DZ + 9.4, 1.6); place("basket2", dry, DX - 2, 0.54, DZ + 9.6, 1.6);
  // ======== THE TALKS ROOM (inside the fort) ========
  const room = mk(), br = new Batch(), [RX, , RZ] = ROOMP;
  br.add(box(RX, -0.1, RZ, 10, 0.2, 9, 2), phMat("wood", 3, 3, "#f0d8b8"));
  for (const sx of [-1, 1]) br.add(box(RX + sx * 5, 3.2, RZ - 1, 0.4, 6.4, 12, 2), phMat("coral", 2, 1, "#f6ead8"));
  br.add(box(RX, 3.2, RZ + 4.5, 10.4, 6.4, 0.4, 2), phMat("coral", 2, 1, "#f6ead8"));
  br.add(box(RX, 4.9, RZ - 1, 12, 0.3, 13, 2), MAT.teakD()); br.add(box(RX - 1, 2.5, RZ - 6.5, 12, 5.2, 0.4, 2), phMat("coral", 2, 1, "#f6ead8")); // ceiling + a wall behind the camera (no sky through the corner)
  br.add(box(RX, 2.6, RZ + 4.28, 1.4, 1.8, 0.04), unlit("#2a3a5a", 0.9)); // a small high window (night)
  br.add(box(RX, 0.70, RZ, 2.4, 0.08, 1.2, 1), MAT.teak()); for (const sx of [-1.1, 1.1]) for (const sz of [-0.5, 0.5]) br.add(box(RX + sx, 0.34, RZ + sz, 0.08, 0.68, 0.08), MAT.teakD());
  for (const sx of [-1, 1]) br.add(box(RX + sx * 0.8, 0.45, RZ + 0.36, 0.42, 0.08, 0.42, 1), MAT.teakD()); // small stools just behind the sitters (hidden by them; empty after)
  br.add(cyl(0.035, 0.04, 0.24, 10).translate(RX, 0.88, RZ), col("#f2ead8")); br.add(cyl(0.09, 0.11, 0.03, 12).translate(RX, 0.755, RZ), col("#c9a24a")); // candle in a brass holder
  br.build(room, false);
  // ======== MAP OF MALUKU ========
  const map = mk(), bp = new Batch(), [AX, , AZ] = MAP, K = 40;
  const mapXZ = (lon: number, lat: number): V3 => [AX + (lon - 127.4) * K, 0, AZ - (lat - 0.6) * K];
  bp.add(plan(rect(AX - 600, AZ - 600, AX + 600, AZ + 600), -1, 0.0), lam("mapSea", () => ({ color: "#4f93c9" })));
  const landM = lam("mapLandM", () => ({ map: rep(mapLandTex(), 1, 1) }));
  const islets: [number, number][] = [];
  for (const ring of maluku) {
    const pts = ring.map(([lo, la]) => { const p = mapXZ(lo, la); return [p[0], p[2]] as [number, number]; });
    const g = plan(pts, 0.0, 0.9), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 60, p.getZ(i) / 60);
    bp.add(g, landM);
    let sx = 0, sy = 0; for (const [lo, la] of ring) { sx += lo; sy += la; }
    islets.push([sx / ring.length, sy / ring.length]);
  }
  bp.build(map, false);
  // ======== the Javanese port and Malacca from the previous short ========
  const nus = buildNus(root);
  return Object.assign({ ternate, isles, china, europe, giri, ice, grove, dry, map, room, port: nus.port, malacca: nus.malacca } as Record<string, THREE.Group>,
    { cannons, mapXZ, islets }) as Sets;
};
export { V, unlit, tajug, basket };
