// The places of "How America Walked to the Moon", each built once into its own group, far apart in one scene: the
// little Mercury-Redstone pad of 1961, the Capitol and its lawn, a country road at dusk, a rocket plant at shift
// change, Launch Complex 39 with the Saturn V (and the Statue of Liberty beside it for scale), three 1960s rooms
// (mainframes, rope-memory looms, the suit sewing room), the 1967 pad at night, the crew building and its van, a 1969
// street with a TV shop, the lunar module cabin, and the Moon. Poly Haven CC0 textures and models (assets.ts) throughout.
import * as THREE from "three";
import { Batch, box, plan, cyl, col, unlit } from "./geo";
import { m4, tree, palm, bush } from "./props";
import { redstone, gantry, saturnV, launcher, saturnIB, liberty, capitol, hangar, stageDolly, room, mainframe, loom, sewTable, rail, opsBuilding,
  van, tvShop, lunarModule, rover, crater, pie, lattice, hash } from "./props_moon";
import { place, phMat } from "./assets";
import { CAPE5, CAPITOL, ROAD, PLANT, PAD, INSIDE, NIGHTPAD, OPS, STREET, CABIN, MOON, SITE2, LM_AT, ROOM, eagleY, V3 } from "./story";

const groundPoly = (b: Batch, pts: [number, number][], y: number, m: THREE.Material, depth = 3, tile = 8) => {
  const g = plan(pts, y - depth, y), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / tile, p.getZ(i) / tile);
  b.add(g, m);
};
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** a 1960s street light: a grey pole with an arm and a lamp head (glowing at night) */
const lampPost = (b: Batch, x: number, z: number, yaw: number, lit = false) => {
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  b.add(cyl(0.08, 0.12, 6.5, 8).translate(x, 3.25, z), col("#7d838c"));
  b.add(box(x + sn * 0.8, 6.45, z + c * 0.8, 0.1 + Math.abs(sn) * 1.5, 0.1, 0.1 + Math.abs(c) * 1.5), col("#7d838c"));
  b.add(box(x + sn * 1.5, 6.3, z + c * 1.5, 0.5, 0.18, 0.5), col("#5a5e66"));
  b.add(box(x + sn * 1.5, 6.19, z + c * 1.5, 0.4, 0.04, 0.4), lit ? unlit("#fff2c8", 1.6) : col("#e8e6de"));
};
const pole = (b: Batch, x: number, z: number, h = 9) => { b.add(cyl(0.14, 0.18, h, 8).translate(x, h / 2, z), col("#6a5240")); b.add(box(x, h - 0.6, z, 0.16, 0.16, 2.2), col("#6a5240")); };

export type Sets = Record<string, THREE.Group>;

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  // ======== CAPE CANAVERAL, 1961: LAUNCH COMPLEX 5 ========
  const cape5 = mk(), bc = new Batch(), [CX, , CZ] = CAPE5;
  groundPoly(bc, rect(CX - 600, CZ - 600, CX + 600, CZ + 600), 0, phMat("sgrass", 1, 1, "#b2d672"), 3, 9);
  groundPoly(bc, rect(CX - 30, CZ + 14, CX + 40, CZ + 60), 0.03, phMat("concrete", 1, 1, "#e2e4e6"), 0.5, 4);
  groundPoly(bc, rect(CX - 300, CZ - 1.6, CX + 300, CZ + 1.6), 0.03, phMat("concrete", 1, 1, "#dcdee2"), 0.5, 3);
  redstone(bc, CX + 3, 0.03, CZ + 32);
  gantry(bc, CX - 6.5, 0.03, CZ + 32, 30);
  bc.add(new THREE.SphereGeometry(9, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().translate(CX + 46, 0, CZ + 70), phMat("concrete", 1, 1, "#e4e4e0")); // blockhouse
  for (let i = 0; i < 26; i++) { const x = CX - 90 + hash(i, 1) * 180, z = CZ + 8 + hash(i, 2) * 120; if (Math.abs(x - CX - 3) < 14 && z < CZ + 50) continue; palm(bc, x, 0, z, 6 + 4 * hash(i, 3), 0.05, hash(i, 4) * 6); }
  for (let i = 0; i < 14; i++) bush(bc, CX - 40 + hash(i, 5) * 80, 0, CZ + 4 + hash(i, 6) * 8, 0.6 + 0.4 * hash(i, 7), "#6a9a4a");
  bc.build(cape5);
  // ======== WASHINGTON: THE CAPITOL ========
  const cap = mk(), bk = new Batch(), [KX, , KZ] = CAPITOL;
  groundPoly(bk, rect(KX - 400, KZ - 400, KX + 400, KZ + 400), 0, phMat("grass", 1, 1, "#92d25c"), 3, 10);
  groundPoly(bk, rect(KX - 3, KZ - 60, KX + 3, KZ + 120), 0.03, phMat("stucco", 1, 1, "#e9e4d8"), 0.5, 2);
  groundPoly(bk, rect(KX - 200, KZ - 11, KX + 200, KZ - 6), 0.03, phMat("stucco", 1, 1, "#e9e4d8"), 0.5, 2);
  capitol(bk, KX, 0, KZ + 160, Math.PI);
  for (const s of [-1, 1]) for (let i = 0; i < 10; i++) tree(bk, KX + s * (12 + hash(i, s) * 2), 0, KZ + 2 + i * 13, 9 + 2 * hash(i, 9));
  for (let i = 0; i < 12; i++) tree(bk, KX - 70 + i * 13, 0, KZ - 24 - hash(i, 8) * 6, 9);
  pie(bk, KX + 1.2, 0, KZ - 4.4, 1.1);
  for (let i = 0; i < 8; i++) lampPost(bk, KX + (i % 2 ? 4 : -4), KZ + 6 + Math.floor(i / 2) * 22, i % 2 ? -Math.PI / 2 : Math.PI / 2);
  bk.build(cap);
  // ======== A COUNTRY ROAD AT DUSK ========
  const road = mk(), br = new Batch(), [RX, , RZ] = ROAD;
  groundPoly(br, rect(RX - 1500, RZ - 1500, RX + 1500, RZ + 1500), 0, phMat("sgrass", 1, 1, "#b8cf74"), 3, 10);
  groundPoly(br, rect(RX - 1500, RZ - 3, RX + 1500, RZ + 3), 0.03, phMat("asphalt", 1, 1, "#7c7e86"), 0.5, 5);
  for (let i = 0; i < 300; i++) br.add(box(RX - 1500 + i * 10, 0.045, RZ, 4, 0.02, 0.14), unlit("#e8c040", 0.9));
  for (let i = 0; i < 70; i++) pole(br, RX - 1380 + i * 40, RZ + 18, 9);
  for (let i = 0; i < 69; i++) for (const dy of [-0.4, 0.4]) br.add(box(RX - 1360 + i * 40, 8.4 + dy * 0.2, RZ + 18 + dy * 2, 40, 0.04, 0.04), col("#2a2a2e"));
  for (let i = 0; i < 40; i++) tree(br, RX - 400 + hash(i, 11) * 800, 0, RZ + 40 + hash(i, 12) * 300, 8 + 5 * hash(i, 13));
  { const bb = new Batch(), hl = col("#8a86a8"); for (let x = RX - 3000; x < RX + 3000; x += 300) { const g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); g.scale(320 + 80 * hash(x, 1), 60 + 50 * hash(x, 2), 180); bb.add(g, hl, m4(x, -20, RZ + 1800 + 200 * hash(x, 3))); } bb.build(road, false); }
  br.build(road);
  // ======== THE ROCKET PLANT ========
  const plant = mk(), bp = new Batch(), [PX, , PZ] = PLANT;
  groundPoly(bp, rect(PX - 500, PZ - 500, PX + 500, PZ + 500), 0, phMat("concrete", 1, 1, "#d4d8dc"), 3, 5);
  hangar(bp, PX, 0, PZ + 42, Math.PI);
  hangar(bp, PX - 80, 0, PZ + 50, Math.PI, 56, 24, 40);
  bp.add(box(PX + 70, 7, PZ + 46, 50, 14, 24, 3), phMat("stucco", 1, 1, "#ece6da"));
  for (let k = 0; k < 10; k++) bp.add(box(PX + 50 + k * 4.4, 9, PZ + 33.9, 2.2, 1.6, 0.1), col("#5a6a82"));
  stageDolly(bp, PX + 10, 0, PZ + 22, -0.5);
  stageDolly(bp, PX - 4, 0, PZ + 44, 0.0); // another stage inside the hangar
  for (let i = 0; i < 6; i++) lampPost(bp, PX - 30 + i * 12, PZ + 26, Math.PI);
  bp.build(plant);
  // ======== LAUNCH COMPLEX 39: SATURN V AND THE STATUE OF LIBERTY ========
  const pad = mk(), bd = new Batch(), [DX, , DZ] = PAD;
  groundPoly(bd, rect(DX - 2000, DZ - 2000, DX + 2000, DZ + 2000), 0, phMat("sgrass", 1, 1, "#aed270"), 3, 10);
  groundPoly(bd, rect(DX - 90, DZ - 20, DX + 90, DZ + 110), 0.03, phMat("concrete", 1, 1, "#e0e2e4"), 0.5, 4);
  groundPoly(bd, rect(DX - 14, DZ - 700, DX + 14, DZ - 20), 0.03, phMat("gsand", 1, 1, "#f2e8d2"), 0.5, 4);
  groundPoly(bd, rect(DX - 400, DZ - 143, DX + 400, DZ - 137), 0.03, phMat("asphalt", 1, 1, "#7e8088"), 0.5, 5);
  launcher(bd, DX, 0.03, DZ + 40);
  saturnV(bd, DX, 7.63, DZ + 40);
  liberty(bd, DX + 58, 0, DZ + 40, Math.PI);
  for (let i = 0; i < 40; i++) { const x = DX - 200 + hash(i, 21) * 400, z = DZ - 90 + hash(i, 22) * 70; if (Math.abs(x - DX) < 20 || Math.abs(x - DX - 58) < 26) continue; palm(bd, x, 0, z, 7 + 4 * hash(i, 23), 0.05, hash(i, 24) * 6); }
  for (let i = 0; i < 40; i++) bd.add(box(DX - 60 + i * 3, 0.5, DZ - 136.5, 0.08, 1.0, 0.08), col("#8d949c"));
  bd.add(box(DX, 0.95, DZ - 136.5, 120, 0.06, 0.06), col("#8d949c"));
  bd.build(pad);
  // ======== THREE ROOMS: MAINFRAMES, ROPE-MEMORY LOOMS, THE SUIT SEWING ROOM ========
  const inside = mk(), bi = new Batch(), [IX, , IZ] = INSIDE;
  room(bi, IX + ROOM.comp, 0, IZ, 24, -12, 4.2, 3.6, "#b7cdb8", "#d6d0c0");
  for (let k = 0; k < 12; k++) mainframe(bi, IX + ROOM.comp - 9 + k * 1.6, 0, IZ + 3.4, k % 3 !== 1);
  room(bi, IX + ROOM.rope, 0, IZ, 24, -12, 4.2, 3.6, "#e3d6bd", "#d8cfbe");
  for (let k = 0; k < 6; k++) loom(bi, IX + ROOM.rope - 8 + k * 3.2, 0, IZ + 2.0);
  room(bi, IX + ROOM.sew, 0, IZ, 24, -12, 4.2, 3.6, "#d9cfe0", "#d8d2c8");
  for (let k = 0; k < 6; k++) sewTable(bi, IX + ROOM.sew - 8 + k * 3.2, 0, IZ + 2.4);
  rail(bi, IX + ROOM.sew + 1.6, 0, IZ + 1.1, 3.4);
  bi.build(inside);
  place("desk", inside, IX + ROOM.comp + 6, 0, IZ + 1.6, 1.0, Math.PI);
  place("shelves", inside, IX + ROOM.rope + 9.5, 0, IZ + 3.6, 0.1, Math.PI);
  // ======== LAUNCH COMPLEX 34 AT NIGHT, 1967 ========
  const night = mk(), bn = new Batch(), [NX, , NZ] = NIGHTPAD;
  groundPoly(bn, rect(NX - 500, NZ - 500, NX + 500, NZ + 500), 0, phMat("concrete", 1, 1, "#9ea4ae"), 3, 5);
  saturnIB(bn, NX + 4, 0, NZ + 48);
  lattice(bn, m4(NX - 12, 0, NZ + 48), 11, 82, 6, 0.45);
  for (let y = 10; y < 80; y += 9) for (const s of [-1, 1]) bn.add(box(NX - 12 + s * 5.8, y, NZ + 42.4, 0.7, 0.5, 0.2), unlit("#fff2d0", 1.4));
  for (let i = 0; i < 30; i++) { bn.add(box(NX - 45 + i * 3, 1.0, NZ + 4.4, 0.08, 2.0, 0.08), col("#8d949c")); }
  for (const yy of [1.95, 1.0]) bn.add(box(NX, yy, NZ + 4.4, 90, 0.05, 0.05), col("#8d949c"));
  for (const x of [-30, 30]) { bn.add(cyl(0.2, 0.25, 14, 8).translate(NX + x, 7, NZ + 20), col("#5a5e66")); bn.add(box(NX + x, 14, NZ + 19.6, 2.4, 1.0, 0.3), unlit("#fff6e0", 1.3)); }
  bn.build(night);
  place("bench", night, NX - 0.3, 0, NZ + 2.3, 1.0, Math.PI); // seat toward the lens, backrest behind the helmets
  // ======== THE CREW BUILDING AND THE VAN ========
  const ops = mk(), bo = new Batch(), [OX, , OZ] = OPS;
  groundPoly(bo, rect(OX - 400, OZ - 400, OX + 400, OZ + 400), 0, phMat("asphalt", 1, 1, "#8c8e96"), 3, 5);
  groundPoly(bo, rect(OX - 6, OZ - 6, OX + 6, OZ + 9), 0.03, phMat("concrete", 1, 1, "#e2e4e6"), 0.5, 3);
  opsBuilding(bo, OX, 0, OZ + 16, Math.PI);
  van(bo, OX - 9, 0, OZ + 2, Math.PI / 2 + 0.2);
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) { bo.add(cyl(0.04, 0.05, 1.0, 8).translate(OX + s * 3.6, 0.5, OZ - 2 + k * 2), col("#c9a24a")); }
  for (const s of [-1, 1]) bo.add(box(OX + s * 3.6, 0.9, OZ + 3, 0.03, 0.03, 10), col("#c8352c"));
  for (let i = 0; i < 8; i++) palm(bo, OX - 48 + i * 13 + hash(i, 31) * 3, 0, OZ + 26, 8 + 2 * hash(i, 32), 0.04, hash(i, 33) * 6);
  bo.build(ops);
  // ======== A 1969 STREET AT NIGHT: THE TV SHOP ========
  const street = mk(), bs = new Batch(), [SX, , SZ] = STREET;
  groundPoly(bs, rect(SX - 300, SZ - 300, SX + 300, SZ + 300), 0, phMat("asphalt", 1, 1, "#6e7078"), 3, 5);
  groundPoly(bs, rect(SX - 300, SZ - 3, SX + 300, SZ + 3.5), 0.02, phMat("stucco", 1, 1, "#cfcac0"), 0.5, 1.5);
  tvShop(bs, SX, 0, SZ + 7.5, Math.PI, 10, "#c99a84", true);
  const shopC = ["#8a9ab0", "#b8a07a", "#a88a8a", "#9aae94"];
  for (let k = 1; k <= 3; k++) for (const s of [-1, 1]) tvShop(bs, SX + s * k * 10, 0, SZ + 7.5, Math.PI, 10, shopC[(k + (s > 0 ? 1 : 0)) % 4], k === 2 && s > 0);
  bs.add(box(SX, 1.25, SZ + 3.1, 7, 0.08, 0.6), col("#4a4440")); // the display shelf under the window
  for (const x of [-3.3, 3.3]) bs.add(box(SX + x, 0.62, SZ + 3.1, 0.08, 1.24, 0.5), col("#4a4440"));
  for (let i = 0; i < 6; i++) lampPost(bs, SX - 33 + i * 12, SZ - 2.6, 0, true);
  bs.build(street);
  for (let k = 0; k < 4; k++) place(k % 2 ? "tv1" : "tv2", street, SX - 2.7 + k * 1.8, 1.29, SZ + 3.15, 1.6, Math.PI);
  // ======== INSIDE THE LUNAR MODULE ========
  const cabin = mk(), bm = new Batch(), [AX, , AZ] = CABIN;
  bm.add(box(AX, 1.5, AZ + 1.2, 4, 3, 0.1), col("#5a5e66"));
  for (const s of [-1, 1]) bm.add(box(AX + s * 1.6, 1.5, AZ, 0.1, 3, 3), col("#4a4e56"));
  bm.add(box(AX, 0, AZ, 4, 0.1, 3), col("#3a3c42")); bm.add(box(AX, 2.9, AZ, 4, 0.1, 3), col("#3a3c42"));
  bm.build(cabin);
  // ======== THE MOON ========
  const moon = mk(), bl = new Batch(), [MX, , MZ] = MOON;
  groundPoly(bl, rect(MX - 2000, MZ - 2000, MX + 2000, MZ + 2000), 0, phMat("regolith", 1, 1, "#bcbcc0"), 3, 6);
  const rim = col("#c2c2c4"), bowl = col("#8c8c90");
  const clear: [number, number, number][] = [[MX, MZ, 16], [SITE2[0], SITE2[2], 14], [MX + 150, MZ + 10, 14], [MX - 300, MZ, 10], [MX - 6, MZ - 9, 10]];
  for (let i = 0; i < 260; i++) {
    const x = MX - 700 + hash(i, 41) * 1400, z = MZ - 300 + hash(i, 42) * 1300, r = 0.8 + 9 * hash(i, 43) ** 3;
    if (clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr + r) || Math.abs(z - MZ) < r + 2.5 && x < MX - 250 && x > MX - 360) continue;
    crater(bl, x, z, r, rim, bowl);
  }
  { const bb = new Batch(), hl = col("#8e8e94"); for (let a = 0; a < 40; a++) { const ang = (a / 40) * Math.PI * 2, d = 1300 + 300 * hash(a, 1), g = new THREE.IcosahedronGeometry(1, 1).toNonIndexed(); g.scale(260, 40 + 50 * hash(a, 2), 200); bb.add(g, hl, m4(MX + Math.cos(ang) * d, -14, MZ + Math.sin(ang) * d)); } bb.build(moon, false); }
  lunarModule(bl, SITE2[0], 0, SITE2[2], 0.3, false);
  rover(bl, SITE2[0] + 3.2, 0, SITE2[2] - 3.5, 0.6);
  bl.add(cyl(0.03, 0.03, 2.4, 6).translate(SITE2[0] - 0.9, 1.2, SITE2[2] - 9.5), col("#d9dce0"));
  bl.build(moon);
  for (let i = 0; i < 90; i++) {
    const x = MX - 400 + hash(i, 51) * 800, z = MZ - 40 + hash(i, 52) * 140;
    if (clear.some(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) < cr)) continue;
    place((["rock1", "rock3", "rock5"] as const)[i % 3], moon, x, -0.02, z, (2 + 10 * hash(i, 53) ** 3) * [1, 2, 2.8][i % 3], hash(i, 54) * 6);
  }
  // Eagle: its own group so shot 14 can bring it down
  const eagle = new THREE.Group(), be = new Batch();
  lunarModule(be, 0, 0, 0, 0, true);
  be.build(eagle); eagle.position.set(...(LM_AT as V3)); moon.add(eagle);
  moon.userData.pose = (id: number, t: number) => {
    eagle.position.y = id === 14 ? eagleY(t) : 0;
  };
  return { cape5, capitol: cap, road, plant, pad, inside, nightpad: night, ops, street, cabin, moon };
};
