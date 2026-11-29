// The places of the short, each built once into its own group (one scene holds them all, far apart): the spice port
// with two neighbouring port villages, Malacca, the Javanese village (wayang, gate, pendopo), the rice terraces under
// a volcano, Kudus (Menara Kudus, old mosque, gate, village; a modern soto stall and road for "today"), the modern
// grand mosque and the relief map of Sumatra / Java (Natural Earth land, public domain).
import * as THREE from "three";
import { Batch, V, box, plan, cyl, col, lam, unlit, quad } from "./geo";
import { rep } from "./paint";
import { groundTex, paddyTex, mapLandTex } from "./paint3";
import {
  MAT, m4, texM, palm, banana, bush, tree, stiltHouse, masjidJawa, candi, candiBentar, menaraKudus, balai, payung, pier, sack, basket, stall,
  kelir, gamelan, grandMosque, warung, frustum4, tajug, House, pelaminan,
} from "./props";
import { PORT, MALACCA, DESA, SAWAH, KUDUS, TODAY, MAP, GROUND, PIER_Y, V3 } from "./story";

const ground = (key: string, kind: "sand" | "earth" | "grass" | "plaza", tile: number) => lam("g" + key, () => ({ map: rep(groundTex(kind), tile, tile) }));
/** flat ground polygon (x, z plan, absolute) at height y, texture tiled every `tile` m */
const groundPoly = (b: Batch, pts: [number, number][], y: number, m: THREE.Material, depth = 3) => {
  const g = plan(pts, y - depth, y);
  // world-space UVs on the top so ground textures tile evenly
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 8, p.getZ(i) / 8);
  b.add(g, m);
};
const rect = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const hash = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Javanese house on the ground: plinth, woven walls, hipped (limasan) thatch roof */
const javaHouse = (b: Batch, x: number, y: number, z: number, yaw: number, w = 7, d = 5.5, roof: "ijuk" | "alang" = "alang") => {
  const M = m4(x, y, z, yaw);
  b.add(box(0, 0.2, 0, w + 0.6, 0.4, d + 0.6, 1), MAT.andesite(), M);
  b.add(box(0, 0.4 + 1.3, 0, w, 2.6, d, 2), MAT.gedek(), M);
  b.add(box(0, 0.4 + 1.0, d / 2 + 0.01, 0.9, 2.0, 0.02), unlit("#2a1c18"), M);
  b.add(frustum4(w + 1.6, w * 0.32, 2.8).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, (d + 1.6) / (w + 1.6))).translate(0, 3.0, 0), roof === "ijuk" ? MAT.ijuk() : MAT.alang(), M);
};
/** open pendopo: 16 posts under a joglo roof (the wayang is played under it) */
const pendopo = (b: Batch, x: number, y: number, z: number, yaw: number, w = 13) => {
  const M = m4(x, y, z, yaw);
  b.add(box(0, 0.25, 0, w + 1, 0.5, w + 1, 2), MAT.andesite(), M);
  for (const i of [-1.5, -0.5, 0.5, 1.5]) for (const k of [-1.5, 1.5]) {
    b.add(box(i * (w / 3.4), 2.3, k * (w / 3.4), 0.28, 3.6, 0.28, 1), MAT.teakD(), M);
    b.add(box(k * (w / 3.4), 2.3, i * (w / 3.4), 0.28, 3.6, 0.28, 1), MAT.teakD(), M);
  }
  tajug(b, M, 4.1, w + 2.4, 2, MAT.ijuk());
};
const palmsAlong = (b: Batch, pts: [number, number, number][], seed: number) => pts.forEach(([x, y, z], i) => palm(b, x, y, z, 7 + 3 * hash(i, seed), 0.15 + 0.15 * hash(i, seed + 1), hash(i, seed + 2) * 6));


export const buildNus = (root: THREE.Object3D) => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  // ======== PORT ========
  const port = mk(), b = new Batch(), [PX, , PZ] = PORT;
  groundPoly(b, rect(PX - 900, PZ + 14, PX + 900, PZ + 700), GROUND, ground("grassP", "grass", 1));
  for (const vx of [0, -270, 290, 560, -540]) groundPoly(b, rect(PX + vx - 46, PZ + 14, PX + vx + 46, PZ + 92), GROUND + 0.02, ground("earth", "earth", 1), 0.5);
  groundPoly(b, rect(PX - 900, PZ - 2, PX + 900, PZ + 16), GROUND - 0.05, ground("sand", "sand", 1));
  b.add(plan(rect(PX - 900, PZ - 12, PX + 900, PZ - 1), -1.5, 0.35), lam("shallow", () => ({ color: "#e2cf9e" }))); // wet sand shelf
  // the candi hill behind the town
  b.add(cyl(70, 26, 22, 18).translate(PX - 46, GROUND + 11, PZ + 160), ground("grassH", "grass", 1));
  candi(b, PX - 46, GROUND + 22, PZ + 160, 0, 1);
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, r = 40 + 20 * hash(i, 3); tree(b, PX - 46 + Math.cos(a) * r, GROUND + 22 * (1 - (r - 26) / 44) * 0.9, PZ + 160 + Math.sin(a) * r, 9 + 4 * hash(i, 4)); }
  pier(b, PX, PIER_Y, PZ + 8, PZ - 40);
  // market under the palms, with spice sacks and baskets
  for (const [x, z, yaw] of [[8, 13, 0.1], [14, 16, -0.2], [3, 18, 0.25], [18, 22, 0]] as const) stall(b, PX + x, GROUND, PZ + z, yaw);
  const kinds = ["pepper", "cloves", "nutmeg"] as const;
  for (let i = 0; i < 26; i++) sack(b, PX + 2 + (i % 9) * 0.85 + 0.2 * hash(i), GROUND, PZ + 9 + Math.floor(i / 9) * 0.9 + 0.2 * hash(i, 2), kinds[i % 3], 0.9 + 0.15 * hash(i, 5));
  for (let i = 0; i < 10; i++) basket(b, PX + 12 + (i % 5) * 1.0, GROUND, PZ + 11 + Math.floor(i / 5) * 1.0, 1, [ "#2b2624", "#6b3324", "#a8784a"][i % 3]);
  // sacks stacked on the pier for unloading
  for (let i = 0; i < 9; i++) sack(b, PX + 1.1 + (i % 3) * 0.6, PIER_Y, PZ - 26 + Math.floor(i / 3) * 0.7, kinds[i % 3], 0.8);
  kinds.forEach((k, i) => sack(b, PX - 0.9 + i * 0.9, PIER_Y, PZ - 15.9, k, 0.55));
  // stilt houses facing the sea (yaw PI turns their fronts to -z)
  const H = (w: number, d: number, roof: House["roof"]): House => ({ w, d, post: 1.7, wall: 2.5, roof, walls: "gedek" });
  const houses: [number, number, number, House][] = [
    [-22, 53, 0, H(7, 5.5, "ijuk")], [-34, 36, 0.15, H(6, 5, "nipa")], [-8, 58, -0.1, H(6.5, 5, "ijuk")], [-48, 52, 0.3, H(7, 5.5, "nipa")],
    [30, 60, -0.2, H(6, 5, "nipa")], [44, 40, 0.1, H(7, 5.5, "ijuk")], [58, 58, 0.2, H(6, 5, "ijuk")], [-62, 30, 0.2, H(6, 5, "nipa")],
    [12, 74, 0, H(6.5, 5, "nipa")], [-30, 78, 0.1, H(7, 5.5, "ijuk")], [70, 30, -0.2, H(6, 5, "nipa")], [-80, 60, 0.1, H(6.5, 5.2, "ijuk")],
    [36, 86, 0.1, H(6, 5, "ijuk")], [-56, 92, -0.1, H(6, 5, "nipa")], [84, 70, 0.2, H(7, 5.5, "nipa")],
  ];
  for (const [x, z, yaw, o] of houses) stiltHouse(b, PX + x, GROUND, PZ + z, Math.PI + yaw, o);
  palmsAlong(b, [[-14, GROUND, 6], [-26, GROUND, 10], [-40, GROUND, 5], [-56, GROUND, 9], [22, GROUND, 6], [34, GROUND, 9], [50, GROUND, 4], [66, GROUND, 8],
    [-70, GROUND, 14], [80, GROUND, 12], [-4, GROUND, 28], [24, GROUND, 30], [-16, GROUND, 66], [48, GROUND, 74], [-90, GROUND, 40], [96, GROUND, 44]].map(([x, y, z]) => [PX + x, y, PZ + z] as [number, number, number]), 1);
  for (let i = 0; i < 14; i++) banana(b, PX - 90 + hash(i, 7) * 180, GROUND, PZ + 26 + hash(i, 8) * 70, 3.2 + hash(i, 9), hash(i, 10) * 6);
  for (let i = 0; i < 20; i++) bush(b, PX - 110 + hash(i, 11) * 220, GROUND, PZ + 20 + hash(i, 12) * 90, 0.9 + hash(i, 13) * 0.8);
  // the two neighbouring port villages (rival ports) along the coast, and a third far one
  for (const [vx, seed] of [[-270, 21], [290, 31], [560, 41], [-540, 51]] as const) {
    pier(b, PX + vx, PIER_Y, PZ + 8, PZ - 26, 2.6);
    const spots: [number, number][] = [[-24, 30], [-36, 26], [26, 30], [38, 26], [-30, 44], [30, 46], [-20, 62], [-4, 68], [14, 66], [28, 60], [-36, 58], [38, 36], [0, 82], [-16, 80]];
    spots.forEach(([dx, dz2], i) => stiltHouse(b, PX + vx + dx + (hash(i, seed) - 0.5) * 3, GROUND, PZ + dz2 + (hash(i, seed + 1) - 0.5) * 3, Math.PI + (hash(i, seed + 2) - 0.5) * 0.5, H(6 + hash(i, seed + 3), 5, i % 2 ? "ijuk" : "nipa")));
    palmsAlong(b, Array.from({ length: 8 }, (_, i) => [PX + vx - 40 + i * 11 + hash(i, seed + 4) * 4, GROUND, PZ + 5 + hash(i, seed + 5) * 10] as [number, number, number]), seed);
  }
  // far headlands closing the bay
  b.add(cyl(260, 120, 46, 14).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.6)).translate(PX - 950, 10, PZ - 420), ground("grassF", "grass", 1));
  b.add(cyl(300, 140, 60, 14).applyMatrix4(new THREE.Matrix4().makeScale(1, 1, 0.5)).translate(PX + 1000, 14, PZ - 520), ground("grassF", "grass", 1));
  for (const [vx, seed] of [[-270, 61], [290, 71], [560, 81]] as const) {
    for (let i = 0; i < 6; i++) banana(b, PX + vx - 14 + hash(i, seed) * 28, GROUND, PZ + 40 + hash(i, seed + 1) * 22, 3.2 + hash(i, seed + 2), hash(i, seed + 3) * 6);
    for (let i = 0; i < 6; i++) bush(b, PX + vx - 18 + hash(i, seed + 4) * 36, GROUND, PZ + 36 + hash(i, seed + 5) * 30, 0.9 + hash(i, seed + 6) * 0.6);
    palmsAlong(b, Array.from({ length: 4 }, (_, i) => [PX + vx - 12 + i * 8, GROUND, PZ + 60 + hash(i, seed + 7) * 6] as [number, number, number]), seed);
  }
  pelaminan(b, PX - 22, GROUND, PZ + 41.2, Math.PI);
  b.build(port);
  // the langgar the merchants build (visible from shot 9 on)
  const surau = mk(), bs = new Batch();
  masjidJawa(bs, PX + 26, GROUND, PZ + 46, Math.PI, 0.62, 2, "ijuk", MAT.gedek());
  bs.build(surau);
  // mosques popping up in the rival ports (shot 13): each its own group so it can scale in
  const popMosques: THREE.Group[] = [];
  for (const [vx, vz] of [[-270, 52], [290, 50], [560, 48], [-540, 50]] as const) {
    const g = new THREE.Group(), bb = new Batch();
    masjidJawa(bb, 0, 0, 0, Math.PI, 0.75, 2, "ijuk");
    bb.build(g); g.position.set(PX + vx, GROUND, PZ + vz); root.add(g); popMosques.push(g);
  }
  // ======== MALACCA ========
  const malacca = mk(), bm = new Batch(), [MX, , MZ] = MALACCA;
  groundPoly(bm, rect(MX - 700, MZ + 14, MX + 700, MZ + 700), GROUND, ground("grassP", "grass", 1));
  groundPoly(bm, rect(MX - 130, MZ + 14, MX + 130, MZ + 125), GROUND + 0.02, ground("earth", "earth", 1), 0.5);
  groundPoly(bm, rect(MX - 700, MZ - 2, MX + 700, MZ + 16), GROUND - 0.05, ground("sand", "sand", 1));
  bm.add(plan(rect(MX - 700, MZ - 12, MX + 700, MZ - 1), -1.5, 0.35), lam("shallow", () => ({ color: "#e2cf9e" })));
  balai(bm, MX, GROUND, MZ + 34, Math.PI);
  for (const sx of [-1, 1]) payung(bm, MX + sx * 5.2, GROUND + 1.4, MZ + 29.5, 3.4);
  payung(bm, MX - 1.7, GROUND + 1.8, MZ + 36.6, 2.9);
  pier(bm, MX, PIER_Y, MZ + 8, MZ - 34, 3.6);
  pier(bm, MX - 60, PIER_Y, MZ + 8, MZ - 26, 3);
  pier(bm, MX + 64, PIER_Y, MZ + 8, MZ - 26, 3);
  bm.add(cyl(120, 50, 34, 16).translate(MX + 40, GROUND + 17, MZ + 150), ground("grassH", "grass", 1)); // Bukit Melaka
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = 60 + 50 * hash(i, 61); tree(bm, MX + 40 + Math.cos(a) * r, GROUND + 34 * (1 - (r - 50) / 70) * 0.85, MZ + 150 + Math.sin(a) * r, 9 + 4 * hash(i, 62)); }
  for (let i = 0; i < 24; i++) stiltHouse(bm, MX - 120 + hash(i, 63) * 240, GROUND, MZ + 50 + hash(i, 64) * 70, Math.PI + (hash(i, 65) - 0.5) * 0.5, H(6 + hash(i, 66), 5, i % 2 ? "ijuk" : "nipa"));
  for (const [x, z, yaw] of [[-18, 14, 0.1], [-26, 18, -0.2], [16, 14, 0.2], [24, 19, 0], [-10, 20, 0.3]] as const) stall(bm, MX + x, GROUND, MZ + z, yaw);
  for (let i = 0; i < 30; i++) sack(bm, MX - 6 + (i % 10) * 0.85, GROUND, MZ + 10 + Math.floor(i / 10) * 0.9, kinds[i % 3], 0.9);
  palmsAlong(bm, Array.from({ length: 22 }, (_, i) => [MX - 160 + i * 15 + hash(i, 67) * 5, GROUND, MZ + 4 + hash(i, 68) * 14] as [number, number, number]), 7);
  for (let i = 0; i < 12; i++) banana(bm, MX - 100 + hash(i, 69) * 200, GROUND, MZ + 40 + hash(i, 70) * 30, 3.4, hash(i, 71) * 6);
  bm.build(malacca);
  return { port, malacca, surau, popMosques };
};
export { V };
