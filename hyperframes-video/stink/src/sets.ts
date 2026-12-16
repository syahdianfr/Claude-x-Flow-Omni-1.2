// The places of "The Smell That Saved London", each built once into its own group, far apart in one scene and shown
// only in their own shots: the riverside (a terrace and quay in front of a long Gothic-revival hall of government, the
// far bank's warehouses, the river; era groups: 1858 outfall pipes, the sewer works with a half-built brick tube in a
// trench, the finished embankment with a parapet, lamps and trees, today's steamer); a London street (brick terraces, a
// house with an eaves gutter, a street pump); the interiors (the debating chamber with green benches and tall curtained
// windows, and a brick sewer tunnel that doubles in size). Poly Haven CC0 textures and models (assets.ts), our own
// low-poly props (props_stink.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, col, unlit } from "./geo";
import { hash } from "./props_ny";
import { room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, townHouse } from "./props_electric";
import { leafTree } from "./props_wtc";
import { gothicHall, quayWall, outfall, lampPost, brickTube, pump, benches, tallWindow, curtainGeo, gutter, steamer } from "./props_stink";
import { phMat, place, litMat } from "./assets";
import { twoTone } from "./shade";
import { RIVER, WORKS, STREET, CHAMBER, TUNNEL, QUAY, SHOTS, smooth, shotSpan, FPS, WALKS, T_SOAK, T_LIME, T_TWICE } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read */
export const SPOTS: Record<string, THREE.Vector3> = {};
/** outfall pipe x positions (relative to RIVER) and their mouth: height, z */
export const OUTFALLS = [-18, -12, -6, 5, 11, 17], OUT_Y = -0.35, OUT_Z = QUAY + 0.64;
/** the street pump (relative to STREET) and the gutter house's downpipe */
export const PUMP: [number, number] = [14.0, 5.0], DOWNPIPE: [number, number] = [1.2, 6.0];
/** the tunnel's radius before "twice" */
export const TUN_R = 1.9;

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = (p: THREE.Object3D = root) => { const g = new THREE.Group(); p.add(g); return g; };

  // ======== THE RIVERSIDE ========
  const field = mk(), bf = new Batch(), [PX, , PZ] = RIVER, WX = WORKS[0];
  bf.add(box(PX - 62.5, -0.5, PZ + QUAY - 150, 475, 1, 300, 4), phMat("grass", 1, 1, "#9aa878"));                         // land (x < works)
  bf.add(box(PX, 0.02, PZ + QUAY / 2 - 3, 300, 0.04, QUAY + 6, 4), phMat("pave", 1, 1, "#d8d0bc"));                  // the terrace / quay paving
  // works ground: solid in front of and behind a trench along x (z 4.2 .. 8.0)
  bf.add(box(WX + 55, -0.5, PZ + 4.2 - 150, 160, 1, 300, 4), phMat("debris", 1, 1, "#b8a888"));
  bf.add(box(WX + 55, -0.5, PZ + 8.6, 160, 1, 1.2, 4), phMat("debris", 1, 1, "#b8a888"));
  bf.add(box(WX + 55, -3.2, PZ + 6.2, 160, 0.4, 4.6, 4), col("#7a6a54"));
  for (const z of [4.2, 8.0]) bf.add(box(WX + 55, -1.6, PZ + z, 160, 3.2, 0.1), col("#8a7a62"));
  quayWall(bf, PX - 300, PX + 300, PZ + QUAY);
  // the hall of government (generic Gothic revival), facing the river
  gothicHall(bf, PX - 60, PX + 70, PZ - 24, 14);
  bf.add(box(PX, 0.03, PZ - 9.5, 140, 0.04, 2.0, 4), phMat("pave", 1, 1, "#cfc6b0"));
  for (let x = -60; x <= 70; x += 0.5) bf.add(box(PX + x, 0.5, PZ - 8.4, 0.05, 1.0, 0.05), col("#2e3034"));
  bf.add(box(PX + 5, 1.0, PZ - 8.4, 130, 0.06, 0.06), col("#2e3034"));
  // the far bank: a wharf wall, brick warehouses, chimneys
  bf.add(box(PX, -0.4, PZ + 80 + 100, 900, 2, 200), col("#9a9078"));
  for (let k = 0, x = -200; x < 300; k++) { const w = 12 + 8 * hash(k, 61), h = 10 + 9 * hash(k, 62);
    townHouse(bf, T(PX + x + w / 2, 0.6, PZ + 92), w, 12, h, { wall: "#a8583a", shutter: "#3a3030", roof: "#5a5056", brick: true, key: "fb" + (k % 6) });
    if (k % 3 === 0) bf.add(box(PX + x + w * 0.3, h + 6, PZ + 95, 1.6, 12, 1.6), col("#8a4a34"));
    x += w + 1; }
  for (let k = 0; k < 6; k++) bf.add(box(PX - 120 + k * 44, -0.9, PZ + 70 + 4 * hash(k, 3), 12, 1.2, 4), col("#5a4636"));   // moored barges
  bf.build(field);
  place("barrel", field, PX + 18, 0, PZ + 6.5, 1, 0.4); place("crate", field, PX - 20, 0, PZ + 7.2, 1, 0.2);
  // ---- era groups ----
  const g1858 = mk(field), works = mk(field), after = mk(field), today = mk(field);
  { const b = new Batch(); for (const x of OUTFALLS) outfall(b, PX + x, PZ + QUAY, OUT_Y); b.build(g1858); }
  { const b = new Batch(), brick = phMat("brick", 1, 1, "#d8a080");
    brickTube(b, WX - 1, WX + 60, -2.3, PZ + 6.1, 1.7, brick, true);
    for (let k = 0; k < 8; k++) { const x = WX - 14 + k * 5 + 2 * hash(k, 5); b.add(box(x, 0.2, PZ + 3.3, 0.9, 0.4, 0.5), phMat("brick", 0.4, 0.2, "#d8a080")); }
    for (let k = 0; k < 6; k++) b.add(box(WX - 12 + k * 6, 0.06, PZ + 3.6, 2.6, 0.12, 0.4), col("#8a6440"));   // planks along the trench edge
    b.build(works);
    place("ladder", works, WX + 3, -3.0, PZ + 4.6, 1, 0); place("barrel", works, WX - 6, 0, PZ - 2.0, 1, 0); place("sledge", works, WX + 7, 0.02, PZ + 3.2, 1, 1.2); }
  { const b = new Batch(); quayWall(b, PX - 300, PX + 300, PZ + QUAY, 0.9);
    for (let x = -60; x <= 60; x += 9) lampPost(b, PX + x, PZ + QUAY - 0.8);
    for (let x = -64; x <= 64; x += 11) leafTree(b, PX + x + 3, PZ - 5.0, 7 + 2 * hash(x, 2), "#5a8a3e", x);
    b.build(after); place("bench", after, PX + 7, 0, PZ + QUAY - 1.4, 1, Math.PI); place("bench", after, PX - 12, 0, PZ + QUAY - 1.4, 1, Math.PI); }
  const boat = mk(today);
  { const b = new Batch(); steamer(b, 0, -1.6, 0, 1.3); b.build(boat); }

  // ======== THE LONDON STREET ========
  const town = mk(), bl = new Batch(), [LX, , LZ] = STREET;
  bl.add(box(LX + 10, -0.5, LZ, 300, 1, 80, 4), texM("cobHD", cobbleHD, 1, 1));
  bl.add(box(LX + 10, 0.07, LZ + 5, 300, 0.14, 2.0, 4), phMat("pave", 1, 1, "#c8c0b0"));
  const LH = [{ wall: "#a8583a", shutter: "#2e3a34", roof: "#4a4650" }, { wall: "#b86a48", shutter: "#3a3030", roof: "#55505a" }, { wall: "#9a5034", shutter: "#2a3440", roof: "#4a4650" }];
  // the gutter house first (x -5 .. 3, eaves 8 m), then terraces either side
  townHouse(bl, T(LX - 1, 0, LZ + 10), 8, 8, 8, { ...LH[0], brick: true, key: "gh" });
  gutter(bl, LX - 5, LX + 3, 8.0, LZ + 6, LX + DOWNPIPE[0]);
  for (let k = 0, x = 3; x < 80; k++) { const w = 6 + 2 * hash(k, 41), h = 8 + 3 * hash(k, 42); townHouse(bl, T(LX + x + w / 2, 0, LZ + 10), w, 8, h, { ...LH[(k + 1) % 3], brick: true, key: "sn" + (k % 5) }); x += w; }
  for (let k = 0, x = -5; x > -70; k++) { const w = 6 + 2 * hash(k, 45), h = 8 + 3 * hash(k, 46); townHouse(bl, T(LX + x - w / 2, 0, LZ + 10), w, 8, h, { ...LH[(k + 2) % 3], brick: true, key: "sw" + (k % 5) }); x -= w; }
  for (let k = 0, x = -60; x < 80; k++) { const w = 6 + 2 * hash(k, 43), h = 8 + 3 * hash(k, 44); townHouse(bl, T(LX + x + w / 2, 0, LZ - 10, Math.PI), w, 8, h, { ...LH[k % 3], brick: true, key: "ss" + (k % 5) }); x += w; }
  pump(bl, LX + PUMP[0], LZ + PUMP[1], -1);
  bl.build(town);
  place("barrel", town, LX + 9, 0.14, LZ + 5.6, 1, 0); place("bucket", town, LX + PUMP[0] + 0.6, 0.14, LZ + PUMP[1] - 0.4, 1, 0);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- the debating chamber: benches rising toward the back wall (+z), tall windows above them ----
  {
    const [X, , Z] = CHAMBER;
    room(bi, X - 9, X + 9, Z - 9, Z + 6.5, 10, phMat("plaster", 1, 1, "#d8c8a4"), phMat("wood", 1, 1, "#a87a50"), unlit("#6a5034", 1));
    bi.add(box(X, 1.6, Z + 6.4, 18, 3.2, 0.12), phMat("wood", 1, 1, "#7a5434"));      // panelling behind the top bench
    benches(bi, X - 8.5, X + 8.5, Z + 2.0, 4);
    bi.add(box(X, 0.01, Z - 0.2, 18, 0.02, 3.0), col("#3e6a4a"));                     // a green carpet down the floor
    for (const x of [-6, -2, 2, 6]) tallWindow(bi, X + x, 4.0, Z + 6.44, 2.0, 5.0);
    for (let k = 0; k < 6; k++) bi.add(box(X - 7.5 + k * 3, 9.6, Z + 1, 0.3, 0.4, 10.5), col("#5a3e26"));   // ceiling beams
  }
  // ---- the sewer tunnel: built at the origin, scaled about its floor line on "twice" ----
  const tun = mk(inside);
  { const b = new Batch(), brick = litMat("brick", 0.85);
    brickTube(b, -60, 60, 0, 0, TUN_R, brick, false, true);
    for (let x = -58; x <= 58; x += 1.4) b.add(new THREE.TorusGeometry(TUN_R - 0.02, 0.05, 6, 32).toNonIndexed().rotateY(Math.PI / 2).translate(x, TUN_R, 0), unlit("#5a2e20", 1));
    for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.32; b.add(box(0, TUN_R + Math.sin(a) * (TUN_R - 0.03), Math.cos(a) * (TUN_R - 0.03), 120, 0.03, 0.03), unlit("#7a4030", 1)); }
    for (const x of [-60, 60]) b.add(box(x, TUN_R, 0, 0.2, TUN_R * 2.2, TUN_R * 2.2), col("#1a1614"));
    b.add(box(0, 0.06, 0, 120, 0.04, 0.9), unlit("#4a3e24", 1));
    b.build(tun); tun.position.set(TUNNEL[0], 0, TUNNEL[2]); }
  bi.build(inside);
  // curtains: their own material (they go pale and lime-white on "soaked")
  const curMat = twoTone(new THREE.MeshLambertMaterial({ color: "#8a2a2a" }));
  { const g = new THREE.Group(); inside.add(g);
    for (const x of [-6, -2, 2, 6]) for (const s of [-1, 1]) { const m = new THREE.Mesh(curtainGeo(0.7, 5.6), curMat); m.position.set(CHAMBER[0] + x + s * 1.2, 9.4, CHAMBER[2] + 6.2); m.castShadow = true; m.receiveShadow = true; g.add(m); } }
  const RED = new THREE.Color("#8a2a2a"), LIMEC = new THREE.Color("#e4e8cc");

  // ======== POSING ========
  root.userData.pose = (id: number, t: number) => {
    const era = SHOTS[id - 1].era;
    g1858.visible = era === "1858"; works.visible = era === "works"; after.visible = era === "after" || era === "today"; today.visible = era === "today";
    boat.position.set(PX + 30 - 1.2 * t, 0, PZ + 34);
    // curtains soak through "soaked" .. "lime"
    const arrive = shotSpan(7)[0] / FPS + (WALKS[7].stop ?? 0) / WALKS[7].v, t0 = Math.max(T_SOAK, arrive);
    const u = id === 7 ? smooth((t - t0) / Math.max(0.4, T_LIME + 0.8 - t0)) : id === 9 ? 1 : 0;
    (curMat as THREE.MeshLambertMaterial).color.copy(RED).lerp(LIMEC, u);
    // the tunnel doubles on "twice" (scaled about the floor line; x unchanged)
    const k = id === 12 ? 1 + smooth((t - T_TWICE + 0.1) / 0.5) : 1;
    tun.scale.set(1, k, k);
  };
  void SPOTS;
  return { inside, town, field };
};
