// The places of "Like Amber", each built once into its own group, far apart in one scene and shown only in their own
// shots: a Greek headland above the sea (an olive path, a threshing floor, a temple across the bay); an old town (a
// market square of the 1600s, and up the street the pastel houses of St Petersburg at night, a rod on one roof); the
// interiors (a palace gallery of mirrors, a scholar's study, a brick basement lab, a power station's turbine hall, a
// party room); a meadow with a ring of monks a mile round; a field under a thunderstorm; a back garden with a paddling
// pool; a country road with wind turbines, cooling towers and pylons; a New York street of 1882 at dusk. Poly Haven
// CC0 textures and models (assets.ts), our own low-poly props (props_electric.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, lam, unlit, V } from "./geo";
import { hash } from "./props_ny";
import { leafTree } from "./props_wtc";
import { house90, room } from "./props_online";
import { texM } from "./props";
import { cobbleHD } from "./paint";
import { T, at, strut, temple, greekHouse, olive, cypress, stoneWall, townHouse, marketStall, roofRod, chandelier, throne, church, shed, fence,
  coil, galvanometer, discRig, generator, rotor, turbineTower, blades, coolingTower, pylon, sag, brickRow, balloon, bunting } from "./props_electric";
import { place, phMat } from "./assets";
import { GREECE, FLOOR, TOWN, RUSSIA, PALACE, STUDY, LAB, HALL, PARTY, MEADOW, STORM, GARDEN, COUNTRY, NY, RING, RING_N, RING_R, KING, shotSpan, FPS,
  T_BATT, T_NEEDLE, T_LAMPS, T_WAS, T_MONKS, hop, walkKeys } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read (the amber's straw, the pile, the coil, the window that flashes, ...) */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a fresh (uncached) self-lit material whose brightness the pose can scale: glow(m, k) */
const glowMat = (hex: string, map: THREE.Texture | null = null) => { const m = new THREE.MeshBasicMaterial({ color: hex, map }); m.userData.base = m.color.clone(); return m; };
const glow = (m: THREE.MeshBasicMaterial, k: number) => m.color.copy(m.userData.base as THREE.Color).multiplyScalar(k);
/** the swirl on the paddling pool's water: pale rings and curved streaks on clear blue */
const swirlTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 512; const g = cv.getContext("2d")!;
  const bg = g.createRadialGradient(256, 256, 20, 256, 256, 256); bg.addColorStop(0, "#6ac4e8"); bg.addColorStop(1, "#3a9ad0"); g.fillStyle = bg; g.fillRect(0, 0, 512, 512);
  g.lineCap = "round";
  for (let k = 0; k < 14; k++) { const r = 40 + k * 15, a0 = k * 1.7; g.strokeStyle = `rgba(255,255,255,${0.55 - k * 0.025})`; g.lineWidth = 7 - k * 0.3;
    g.beginPath(); g.arc(256, 256, r, a0, a0 + 1.5 + (k % 3) * 0.5); g.stroke(); g.beginPath(); g.arc(256, 256, r, a0 + Math.PI, a0 + Math.PI + 1.2); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
/** a flat decal (no ink: flat cards make no silhouettes or creases): a canvas drawn once, alpha-cut, lit two-tone */
const decal = (key: string, cw: number, ch: number, draw: (g: CanvasRenderingContext2D) => void, w: number, h: number, circle = false) => {
  const cv = document.createElement("canvas"); cv.width = cw; cv.height = ch; draw(cv.getContext("2d")!);
  const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const geo = circle ? new THREE.CircleGeometry(w / 2, 48) : new THREE.PlaneGeometry(w, h); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, lam(key, () => ({ map, alphaTest: 0.5, transparent: false }))); m.receiveShadow = true; return m;
};
/** a flat pane on a +z wall, facing into the room (-z): no side faces, so no flickering crease slivers in the ink */
const flat = (b: Batch, x: number, y: number, z: number, w: number, h: number, m: THREE.Material) => b.add(new THREE.PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(x, y, z), m);
/** loose straw on the threshing floor: thin pale stalks, slightly bent, every direction */
const strawDraw = (g: CanvasRenderingContext2D) => {
  g.lineCap = "round"; const C = ["#f4e4a0", "#ead27e", "#f8ecc0", "#dcc070"];
  for (let k = 0; k < 760; k++) { const a = hash(k, 3) * Math.PI * 2, r = 500 * Math.sqrt(hash(k, 4)), x = 512 + Math.cos(a) * r, y = 512 + Math.sin(a) * r, an = hash(k, 5) * Math.PI * 2, L = 16 + 22 * hash(k, 6);
    g.strokeStyle = C[k % 4]; g.lineWidth = 2.2 + 1.6 * hash(k, 7); g.beginPath(); g.moveTo(x - Math.cos(an) * L, y - Math.sin(an) * L);
    g.quadraticCurveTo(x + Math.sin(an) * 3, y - Math.cos(an) * 3, x + Math.cos(an) * L, y + Math.sin(an) * L); g.stroke(); }
};
/** party confetti: small bright paper squares and strips */
const confettiDraw = (g: CanvasRenderingContext2D) => {
  const C = ["#ff4a3a", "#ffd23a", "#3a9aff", "#4ade7a", "#ff6ab0", "#ffffff"];
  for (let k = 0; k < 150; k++) { g.save(); g.translate(14 + hash(k, 3) * 484, 14 + hash(k, 4) * 260); g.rotate(hash(k, 5) * 6.3); g.fillStyle = C[k % 6]; const s = 7 + 5 * hash(k, 6); g.fillRect(-s / 2, -s * 0.35, s, k % 3 ? s * 0.7 : s * 0.3); g.restore(); }
};
/** glowing window panes over a painted facade (same layout as facadeHD: floors of 2.8 m, windows 0.85 x 1.25 m every
 *  w / floor(w / 2.2), sill 0.9 m above the floor, the door bay on the ground floor skipped); M places the facade plane
 *  (local x across, y up, front toward local -z) */
const panes = (b: Batch, M: THREE.Matrix4, w: number, h: number, pick: (fl: number, i: number) => THREE.Material | null) => {
  const floors = Math.max(1, Math.floor(h / 2.8)), n = Math.max(1, Math.floor(w / 2.2));
  for (let fl = 0; fl < floors; fl++) for (let i = 0; i < n; i++) {
    if (fl === 0 && i === Math.floor(n / 2)) continue;
    const m = pick(fl, i); if (!m) continue;
    b.add(box(w / 2 - ((i + 0.5) * w) / n, fl * 2.8 + 0.9 + 0.625, -0.03, 0.85, 1.25, 0.02), m, M);   // texture u = 0 is at local +x (the plane is turned to face -z)
  }
};

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };

  // ======== GREECE: A HEADLAND ABOVE THE SEA ========
  const greece = mk(), bg = new Batch(), [GX, , GZ] = GREECE;
  const dry = phMat("grass", 1, 1, "#c8bc7c"), earth = phMat("sand", 1, 1, "#dcc69a"), rock = phMat("granite", 1, 1, "#bca88a");
  bg.add(box(GX, -5, GZ - 130, 700, 10, 340, 8), dry);                                                  // the plateau, top y = 0, to the cliff edge at z = 40
  { const g = box(0, 0, 0, 700, 1.2, 20, 6); g.rotateX(0.62); g.translate(GX, -5.6, GZ + 47.5); bg.add(g, rock); } // the cliff down to the sea (y = -9)
  bg.add(box(GX, 0.012, GZ - 17, 1.7, 0.03, 86, 4), earth);                                              // the path
  // the threshing floor: a ring of upright stones round a paved circle, straw strewn on it, a heap of it at the edge
  bg.add(cyl(5.2, 5.2, 0.1, 40).translate(FLOOR[0], 0.05, FLOOR[2]), phMat("granite", 1, 1, "#d6c8a8"));
  for (let k = 0; k < 44; k++) { const a = (k / 44) * Math.PI * 2; bg.add(box(0, 0.22, 0, 0.5, 0.44, 0.24), col(["#b8ab92", "#a89c84", "#c4b89e"][k % 3]), T(FLOOR[0] + Math.cos(a) * 5.35, 0, FLOOR[2] + Math.sin(a) * 5.35, -a)); }
  const straw = col("#e8c860"), straw2 = col("#d4a840");
  void straw2; { const s = decal("strawDecal", 1024, 1024, strawDraw, 9.4, 9.4, true); s.position.set(FLOOR[0], 0.112, FLOOR[2]); greece.add(s); }
  bg.add(new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1.4, 0.9, 1.1).translate(FLOOR[0] - 6.5, 0.1, FLOOR[2] + 4.5), straw);
  SPOTS.straw = V(FLOOR[0] + 0.2, 0.12, FLOOR[2] - 0.9);
  // trees: olives off the path, cypresses by the houses (clear of both camera corridors)
  for (let k = 0; k < 70; k++) { const x = GX + (hash(k, 6) - 0.5) * 90, z = GZ - 50 + hash(k, 7) * 86;
    if (Math.abs(x - GX) < 5.5 && z < 16) continue; if (Math.hypot(x - FLOOR[0], z - FLOOR[2]) < 9) continue; if (x < GX - 4 && x > FLOOR[0] - 10 && z > 8 && z < 22) continue;
    olive(bg, x, z, 3.2 + 1.6 * hash(k, 8), k); }
  for (const [x, z, h] of [[17, 30, 11], [24, 26, 9], [30, 33, 12], [-34, 30, 10], [9, -12, 10], [-9, -20, 12]] as [number, number, number][]) cypress(bg, GX + x, GZ + z, h);
  stoneWall(bg, GX + 5.5, GZ - 30, GX + 5.5, GZ + 14); stoneWall(bg, GX - 3.2, GZ - 40, GX - 3.2, GZ - 6);
  // a village of white houses along the cliff top, screen-left of the path
  [[14, 22, 5, 4, 3.4], [19.5, 24, 4, 4.5, 4.2], [25, 21, 6, 4, 3.2], [16, 31, 4.5, 4, 5.4], [22, 32, 5, 5, 3.6], [29, 29, 4, 4, 4.4], [34, 23, 5, 4, 3.4]].forEach(([x, z, w, d, h], k) => greekHouse(bg, GX + x, GZ + z, w, d, h, (hash(k, 9) - 0.5) * 0.3, k));
  // across the bay: a rocky headland with the temple, and a long low island beyond
  bg.add(new THREE.SphereGeometry(1, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(80, 20, 50).translate(GX - 60, -9, GZ + 350), phMat("grass", 1, 1, "#b4a870"));   // a round headland across the bay
  bg.add(box(GX - 60, 10.4, GZ + 350, 36, 1.6, 18), rock); temple(bg, T(GX - 60, 11.2, GZ + 350, -0.35), 1);
  for (let k = 0; k < 12; k++) cypress(bg, GX - 130 + k * 9, GZ + 380 + hash(k, 3) * 10, 9 + 4 * hash(k, 4));
  bg.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(420, 46, 90).translate(GX + 300, -9, GZ + 760), phMat("grass", 1, 1, "#a8a070"));
  bg.add(new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(300, 70, 120).translate(GX - 520, -9, GZ + 1100), phMat("grass", 1, 1, "#9a9a72"));
  bg.build(greece);

  // ======== THE OLD TOWN: A MARKET SQUARE (1600s) AND, UP THE STREET, ST PETERSBURG AT NIGHT (1753) ========
  const town = mk(), bt = new Batch(), [TX, , TZ] = TOWN;
  const cob = texM("cobHD", cobbleHD, 1, 1);
  bt.add(box(TX, -0.5, TZ + 50, 140, 1, 260, 4), cob);
  const TIMBER = [{ wall: "#efe2c4", shutter: "#5a6a3a", roof: "#9a4a32" }, { wall: "#e8d2a8", shutter: "#7a3a2a", roof: "#8a5a3a" }, { wall: "#f2e8d4", shutter: "#3a5a7a", roof: "#a04a30" }, { wall: "#e2c89a", shutter: "#4a4a3a", roof: "#7a4a36" }];
  // the square: a row of timber houses behind the stalls (z = 12), rows down both sides
  for (let k = 0, x = -22; x < 22; k++) { const w = 5 + 2 * hash(k, 1), h = 7.5 + 3 * hash(k, 2), o = TIMBER[k % 4];
    townHouse(bt, T(TX + x + w / 2, 0, TZ + 12 + 4), w, 8, h, { ...o, timber: true, key: "sq" + k }); x += w; }
  for (const s of [-1, 1]) for (let k = 0, z = -16; z < 10; k++) { const w = 5 + 2 * hash(k, 3 + s), h = 7 + 3 * hash(k, 4 + s), o = TIMBER[(k + (s > 0 ? 1 : 2)) % 4];
    townHouse(bt, T(TX + s * 15, 0, TZ + z + w / 2, s > 0 ? Math.PI / 2 : -Math.PI / 2), w, 8, h, { ...o, timber: k % 2 === 0, key: "sd" + s + k }); z += w; }
  marketStall(bt, T(TX + 0.3, 0, TZ + 2.8), "#c8352c"); marketStall(bt, T(TX - 7, 0, TZ + 6.5, 0.3), "#2a6a9a"); marketStall(bt, T(TX + 7.5, 0, TZ + 7, -0.3), "#d8a03a");
  SPOTS.stall = V(TX + 0.3, 0.9, TZ + 2.8);
  { const W = phMat("granite", 1, 1, "#c8bca4"); bt.add(cyl(1.1, 1.1, 0.8, 18).translate(TX - 6, 0.4, TZ - 2), W); bt.add(cyl(0.9, 0.9, 0.82, 18).translate(TX - 6, 0.41, TZ - 2), col("#2a3a4a"));
    for (const s of [-1, 1]) bt.add(box(TX - 6 + s * 0.9, 1.4, TZ - 2, 0.12, 1.4, 0.12), col("#6a4a32")); bt.add(box(TX - 6, 2.1, TZ - 2, 2.0, 0.14, 0.14), col("#6a4a32")); } // the well
  // the street of pastel houses, St Petersburg: both sides, x = +-7.5, z = 40 ... 112; a gold-domed church closes it
  const PASTEL = [{ wall: "#e8c87a", shutter: "#f4efe2", roof: "#5a7a6a" }, { wall: "#a8c4a0", shutter: "#f4efe2", roof: "#6a6a72" }, { wall: "#e4b0a4", shutter: "#f4efe2", roof: "#5a6a7a" }, { wall: "#a8bcd4", shutter: "#f4efe2", roof: "#6a5a52" }];
  const nightWin = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffc878").multiplyScalar(1.25) });
  const flashM = glowMat("#fff6e0"); flashM.userData.base = new THREE.Color(0, 0, 0); flashM.color.setRGB(0, 0, 0);
  for (const s of [-1, 1]) for (let k = 0, z = 40; z < 112; k++) {
    const w = 8 + 3 * hash(k, 7 + s), h = 10 + 2.6 * hash(k, 8 + s), o = PASTEL[(k + (s > 0 ? 0 : 2)) % 4], cz = TZ + z + w / 2, yaw = s > 0 ? Math.PI / 2 : -Math.PI / 2;
    const M = T(TX + s * (7.5 + 4), 0, cz, yaw);
    townHouse(bt, M, w, 8, h, { ...o, key: "ru" + s + k });
    const F = T(TX + s * 7.5, 0, cz, yaw);   // the facade plane, front toward the street
    const rich = s > 0 && k === 5;            // Richmann's house: the rod on its roof, its upstairs window flashes
    panes(bt, F, w, h, (fl, i) => (rich && fl === 1 && i === 0 ? flashM : hash(k * 13 + fl * 5 + i, s + 20) < 0.32 ? nightWin : null));
    if (rich) { const nw = Math.max(1, Math.floor(w / 2.2)), win = at(F, w / 2 - (0.5 * w) / nw, 2.8 + 0.9 + 0.625, -0.04);
      SPOTS.window = win; const top = at(M, w * 0.15, h + 1.0, -3.0); SPOTS.rod = V(top.x, top.y + 3.4, top.z); roofRod(bt, top, V(win.x - 0.1, win.y + 0.7, win.z)); }   // the rod near the eave, so it shows from the street
    z += w;
  }
  { const cx = TX, cz = TZ + 130; bt.add(box(cx, 9, cz, 18, 18, 14), col("#e8d8b8")); bt.add(cyl(4, 4, 8, 20).translate(cx, 22, cz), col("#e8d8b8"));
    bt.add(new THREE.SphereGeometry(4.6, 20, 12).toNonIndexed().scale(1, 1.25, 1).translate(cx, 28.5, cz), col("#d8a83a")); bt.add(cyl(0.2, 0.05, 6, 6).translate(cx, 37, cz), col("#d8a83a")); }
  for (let k = 0; k < 6; k++) for (const s of [-1, 1]) { const z = TZ + 46 + k * 12, x = TX + s * 5.6; bt.add(cyl(0.07, 0.09, 3.2, 6).translate(x, 1.6, z), col("#2a2a30")); bt.add(box(x, 3.4, z, 0.36, 0.5, 0.36), unlit("#ffd08a", 1.5)); } // oil lamps
  bt.build(town);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  // ---- the palace gallery, 1746: mirrors down one long wall, chandeliers, parquet, a red carpet to the king's chair ----
  {
    const [X, , Z] = PALACE;
    room(bi, X - 23, X + 23, Z - 7, Z + 7, 9.5, phMat("plaster", 1, 1, "#f2e6cc"), phMat("wood", 1, 1, "#b07c4a"), unlit("#e8d8b4", 1));
    const gilt = col("#c8a24a"), mirror = unlit("#c4d2dc", 1.08), marble = col("#c89a8a");
    for (let k = 0; k < 11; k++) { const x = X - 20 + k * 4;
      flat(bi, x, 3.6, Z + 6.996, 2.6, 5.6, gilt); flat(bi, x, 3.6, Z + 6.993, 2.3, 5.3, mirror);           // arched mirror bays
      bi.add(new THREE.CylinderGeometry(1.3, 1.3, 0.08, 20, 1, false, -Math.PI / 2, Math.PI).toNonIndexed().rotateX(Math.PI / 2).translate(x, 6.4, Z + 6.93), gilt);
      for (let j = 0; j < 3; j++) bi.add(box(x - 0.77 + j * 0.77, 3.6, Z + 6.85, 0.04, 5.3, 0.03), gilt);
      bi.add(box(x + 2, 4.0, Z + 6.9, 0.7, 7.6, 0.2), marble); bi.add(box(x + 2, 7.95, Z + 6.85, 0.9, 0.3, 0.3), gilt); }    // marble pilasters, gilt capitals
    for (let k = 0; k < 11; k++) { const x = X - 20 + k * 4; bi.add(box(x, 3.6, Z - 6.95, 2.4, 5.4, 0.06), unlit("#d8e8f6", 1.15)); bi.add(box(x, 3.6, Z - 6.9, 0.06, 5.4, 0.04), gilt); } // the windows opposite
    bi.add(box(X, 8.9, Z + 6.8, 46, 0.5, 0.4), gilt); bi.add(box(X, 8.9, Z - 6.8, 46, 0.5, 0.4), gilt);
    bi.add(new THREE.PlaneGeometry(40, 2.0).rotateX(-Math.PI / 2).translate(X - 1, 0.005, Z - 0.5), col("#9a2a2e")); bi.add(new THREE.PlaneGeometry(40, 1.7).rotateX(-Math.PI / 2).translate(X - 1, 0.009, Z - 0.5), col("#b0343a")); // the carpet: flat (a 2 cm box edge inked as a dashed line)
    for (let k = 0; k < 7; k++) chandelier(bi, X - 18 + k * 6, 9.4, Z + 0.4, 1.1);
    throne(bi, T(KING[0], 0, KING[2], -Math.PI / 2));
    bi.add(box(KING[0] - 0.6, 2.8, KING[2], 0.1, 4.6, 2.6), col("#8a2a32")); bi.add(box(KING[0] - 0.55, 5.2, KING[2], 0.3, 0.3, 2.8), gilt); // a canopy back cloth
  }
  for (const k of [0, 1, 2, 3]) place("plant", inside, PALACE[0] - 21.5 + (k % 2) * 43, 0, PALACE[2] + (k < 2 ? -5.8 : 5.8), 1.3, k);
  // ---- the study, 1800: a table under the window, books, the pile of discs grows on it ----
  const pileG = new THREE.Group(); const pileDiscs: THREE.Mesh[] = [];
  {
    const [X, , Z] = STUDY;
    room(bi, X - 6, X + 6, Z - 5, Z + 5, 3.8, phMat("plaster", 1, 1, "#eadcbc"), phMat("wood", 1, 1, "#8a6040"), unlit("#e2d6bc", 1));
    flat(bi, X - 2.6, 2.1, Z + 4.996, 1.6, 2.2, col("#f4efe2")); flat(bi, X - 2.6, 2.1, Z + 4.994, 1.4, 2.0, unlit("#c4dcee", 1.12)); // the window
    flat(bi, X - 2.6, 2.1, Z + 4.992, 0.05, 2.0, col("#f4efe2")); flat(bi, X - 2.6, 2.4, Z + 4.992, 1.4, 0.05, col("#f4efe2"));
    const wood = phMat("wood", 1, 1, "#7a4e30");
    bi.add(box(X + 0.3, 0.78, Z + 2.4, 2.4, 0.07, 1.0), wood); for (const sx of [-1, 1]) for (const sz of [-1, 1]) bi.add(box(X + 0.3 + sx * 1.1, 0.38, Z + 2.4 + sz * 0.42, 0.07, 0.76, 0.07), wood);
    for (let k = 0; k < 6; k++) bi.add(box(X + 1.0 + k * 0.09, 0.81 + (k % 3) * 0.0, Z + 2.65, 0.08, 0.06 + 0.02 * (k % 3), 0.28), col(["#7a2a2a", "#2a4a3a", "#6a5a2a", "#3a3a5a"][k % 4])); // books lying stacked
    bi.add(cyl(0.05, 0.06, 0.18, 10).translate(X - 0.55, 0.9, Z + 2.6), col("#d8c8a0")); bi.add(new THREE.SphereGeometry(0.03, 6, 4).toNonIndexed().scale(1, 1.6, 1).translate(X - 0.55, 1.03, Z + 2.6), unlit("#ffd890", 1.8)); // a candle
    bi.add(cyl(0.11, 0.11, 0.02, 16).translate(X - 0.05, 0.825, Z + 2.25), col("#5a3a26"));                          // the pile's base
    for (const a of [0, 2.1, 4.2]) bi.add(cyl(0.006, 0.006, 0.42, 4).translate(X - 0.05 + Math.cos(a) * 0.075, 1.04, Z + 2.25 + Math.sin(a) * 0.075), unlit("#d8e8f0", 1.0)); // glass rods
    const cu = col("#c8763a"), zn = col("#b8bcc4"), card = col("#8a6a4a"), dg = new THREE.CylinderGeometry(0.055, 0.055, 0.011, 16);
    for (let k = 0; k < 36; k++) { const m = new THREE.Mesh(dg, [cu, zn, card][k % 3]); m.position.set(X - 0.05, 0.84 + k * 0.0112, Z + 2.25); m.castShadow = true; m.receiveShadow = true; pileG.add(m); pileDiscs.push(m); }
    SPOTS.pile = V(X - 0.05, 0.84, Z + 2.25);
    const wireM = col("#c8763a"); bi.add(strut(V(X - 0.05, 0.85, Z + 2.25), V(X - 0.42, 0.83, Z + 2.05), 0.005, 4), wireM);  // the bottom wire, out to the table
    SPOTS.spark = V(X - 0.47, 0.86, Z + 2.02);
    bi.add(box(X + 4.2, 1.1, Z + 4.6, 2.4, 2.2, 0.6), wood); for (let k = 0; k < 3; k++) for (let j = 0; j < 9; j++) bi.add(box(X + 3.15 + j * 0.25, 0.45 + k * 0.7, Z + 4.35, 0.18, 0.5, 0.08), col(["#7a2a2a", "#2a4a3a", "#6a5a2a", "#3a3a5a", "#8a6a3a"][(j + k) % 5])); // a bookcase
    bi.add(box(X, 2.6, Z + 4.96, 0.9, 0.7, 0.04), col("#6a5a3a")); bi.add(box(X, 2.6, Z + 4.94, 0.76, 0.56, 0.02), col("#c8b48a"));  // a framed drawing
  }
  pileG.position.set(0, 0, 0); inside.add(pileG);
  place("chair", inside, STUDY[0] + 2.3, 0, STUDY[2] + 3.4, 1.0, 2.4);
  // ---- the basement laboratory, 1831: a bench along the brick wall with a coil and a galvanometer; the copper disc ----
  const needleA = new THREE.Group(), needleB = new THREE.Group(), discG = new THREE.Group();
  {
    const [X, , Z] = LAB;
    room(bi, X - 7, X + 7, Z - 5, Z + 5, 4.2, phMat("brick2", 1, 1, "#d8a888"), phMat("wood", 1, 1, "#6a4a34"), unlit("#cfc2ac", 1));
    for (let k = 0; k < 3; k++) { const x = X - 4 + k * 4; flat(bi, x, 3.3, Z + 4.996, 1.2, 1.1, unlit("#c8dcea", 1.12)); bi.add(new THREE.CircleGeometry(0.6, 16, 0, Math.PI).toNonIndexed().rotateY(Math.PI).translate(x, 3.85, Z + 4.996), unlit("#c8dcea", 1.12));
      const fr = col("#4a3a2e"); flat(bi, x, 3.3, Z + 4.993, 0.05, 1.1, fr); flat(bi, x, 3.3, Z + 4.993, 1.2, 0.05, fr); flat(bi, x, 3.85, Z + 4.993, 1.2, 0.06, fr); bi.add(box(x, 2.72, Z + 4.92, 1.4, 0.1, 0.12), fr); }
    const wood = phMat("wood", 1, 1, "#7a5236");
    bi.add(box(X, 0.86, Z + 3.0, 10, 0.08, 1.1), wood); bi.add(box(X, 0.45, Z + 3.5, 10, 0.8, 0.06), col("#5a3a26"));
    for (let k = 0; k < 6; k++) bi.add(box(X - 4.8 + k * 1.92, 0.42, Z + 2.55, 0.08, 0.84, 0.08), wood);
    const top = 0.9;
    coil(bi, T(X - 1.6, top, Z + 2.9)); SPOTS.coil = V(X - 1.6, top + 0.3, Z + 2.9);
    const piv = galvanometer(bi, T(X - 1.0, top, Z + 3.0).multiply(new THREE.Matrix4().makeScale(1.5, 1.5, 1.5))); needleA.position.copy(piv); needleA.scale.setScalar(1.5);
    const cu = col("#c8763a"); bi.add(strut(V(X - 1.5, top + 0.02, Z + 2.95), V(X - 1.27, top + 0.05, Z + 3.0), 0.005, 4), cu); bi.add(strut(V(X - 1.55, top + 0.02, Z + 2.85), V(X - 1.24, top + 0.05, Z + 3.06), 0.005, 4), cu);
    const dc = discRig(bi, T(X + 2.2, top, Z + 3.0)); discG.position.copy(dc); SPOTS.disc = dc.clone();
    const piv2 = galvanometer(bi, T(X + 2.95, top, Z + 3.05)); needleB.position.copy(piv2);
    bi.add(strut(V(X + 2.1, top + 0.03, Z + 3.0), V(X + 2.8, top + 0.05, Z + 3.05), 0.005, 4), cu);
    for (let k = 0; k < 5; k++) bi.add(cyl(0.05, 0.05, 0.2 + 0.05 * (k % 2), 10).translate(X + 0.6 + k * 0.18, top + 0.11, Z + 3.25), unlit(["#c8dce8", "#d8e8c8", "#e8d8c8"][k % 3], 1.0)); // jars
    bi.add(box(X - 6.6, 1.8, Z + 1, 0.6, 3.6, 2.8), wood); for (let k = 0; k < 4; k++) for (let j = 0; j < 6; j++) bi.add(cyl(0.06, 0.06, 0.24, 8).translate(X - 6.5, 0.5 + k * 0.85, Z - 0.1 + j * 0.42), unlit(["#c8dce8", "#a8c8a0", "#e8c8a0"][(j + k) % 3], 0.95)); // a shelf of jars
  }
  const nm = col("#c8352c"); for (const g of [needleA, needleB]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.13, 0.006).translate(0, 0.06, 0), nm); g.add(m); inside.add(g); }
  { const b = new Batch(), cu = col("#d8843e"), red = col("#c8352c"); b.add(cyl(0.28, 0.28, 0.01, 32).rotateX(Math.PI / 2), cu); b.add(cyl(0.03, 0.03, 0.03, 10).rotateX(Math.PI / 2), col("#9aa0a8"));
    void red; b.add(new THREE.TorusGeometry(0.2, 0.007, 4, 40).toNonIndexed().translate(0, 0, -0.006), col("#a85a24")); for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; b.add(cyl(0.018, 0.018, 0.004, 8).rotateX(Math.PI / 2).translate(Math.cos(a) * 0.245, Math.sin(a) * 0.245, -0.007), col("#7a3e18")); } b.build(discG); inside.add(discG); }
  // ---- the turbine hall, today: an open generator (the magnet spinning inside its coils), others closed ----
  const rotorG = new THREE.Group();
  {
    const [X, , Z] = HALL;
    room(bi, X - 32, X + 32, Z - 13, Z + 13, 17, phMat("concrete", 1, 1, "#d2d4d4"), phMat("concrete", 1, 1, "#a8aaa8"), unlit("#c8cacc", 1));
    for (let k = 0; k < 8; k++) bi.add(box(X - 28 + k * 8, 13.5, Z + 12.95, 6, 3, 0.04), unlit("#d8e8f4", 1.15));        // high windows
    for (const z of [-6, 8]) bi.add(box(X, 14.5, Z + z, 64, 0.9, 0.6), col("#e8b83a")); bi.add(box(X + 4, 14.2, Z + 1, 1.2, 1.2, 15), col("#e8b83a")); // the gantry crane
    for (const x of [-30, -15, 0, 15, 30]) bi.add(box(X + x, 8.5, Z + 12.6, 0.8, 17, 0.8), col("#9aa0a8"));
    const ax = generator(bi, T(X - 4, 0, Z + 4.5), true); rotorG.position.copy(ax); SPOTS.rotor = ax.clone();
    generator(bi, T(X + 20, 0, Z + 4.5), false); generator(bi, T(X - 28, 0, Z + 4.5), false);
    for (let k = 0; k < 16; k++) bi.add(box(X - 30 + k * 4, 0.002, Z - 2.2, 2.2, 0.004, 0.12), col("#e8c23a"));        // the yellow walkway line
    for (let k = 0; k < 13; k++) bi.add(box(X - 30 + k * 5, 0.55, Z + 1.0, 0.06, 1.1, 0.06), col("#e8c23a")); bi.add(box(X, 1.08, Z + 1.0, 60, 0.06, 0.06), col("#e8c23a")); // a railing between the walkway and the generators
    bi.add(box(X + 9, 1.0, Z - 10, 4, 2.0, 1.0), col("#5a6a7a")); bi.add(box(X + 9, 1.5, Z - 10.52, 3.6, 0.8, 0.02), unlit("#3a8a6a", 1.0)); // a control desk
  }
  { const b = new Batch(); rotor(b); b.build(rotorG); inside.add(rotorG); }
  // ---- the party room, today: balloons, bunting, a table with a cake and confetti ----
  {
    const [X, , Z] = PARTY;
    room(bi, X - 6, X + 6, Z - 5, Z + 5, 3.0, phMat("plaster", 1, 1, "#f4e2c4"), phMat("wood", 1, 1, "#b08a5a"), unlit("#f2eadc", 1));
    flat(bi, X - 2.4, 1.6, Z + 4.996, 2.2, 1.6, col("#f4efe2")); flat(bi, X - 2.4, 1.6, Z + 4.994, 2.0, 1.4, unlit("#c4e0f2", 1.12)); flat(bi, X - 2.4, 1.6, Z + 4.992, 0.05, 1.4, col("#f4efe2")); flat(bi, X - 2.4, 1.6, Z + 4.992, 2.0, 0.05, col("#f4efe2"));
    bi.add(box(X + 1.0, 0.74, Z + 2.3, 1.8, 0.06, 1.0), col("#f4f2ee")); bi.add(box(X + 1.0, 0.5, Z + 2.3, 1.84, 0.5, 1.04), col("#f2c8d4"));     // the table and its cloth
    bi.add(cyl(0.22, 0.22, 0.2, 20).translate(X + 1.3, 0.87, Z + 2.5), col("#f4e8d8")); bi.add(cyl(0.23, 0.23, 0.03, 20).translate(X + 1.3, 0.98, Z + 2.5), col("#e86a9a"));
    for (let k = 0; k < 5; k++) { bi.add(cyl(0.008, 0.008, 0.08, 4).translate(X + 1.22 + k * 0.04, 1.03, Z + 2.5), col(["#3a8ad8", "#f2c43a", "#e8483a"][k % 3])); bi.add(new THREE.SphereGeometry(0.012, 5, 4).toNonIndexed().translate(X + 1.22 + k * 0.04, 1.08, Z + 2.5), unlit("#ffd890", 1.8)); }
    const cs = ["#e8483a", "#f2c43a", "#3a8ad8", "#4ac87a", "#e86a9a"];
    { const c = decal("confDecal", 512, 288, confettiDraw, 0.84, 0.47); c.position.set(X + 0.56, 0.773, Z + 2.07); inside.add(c); }
    SPOTS.confetti = V(X + 0.2, 0.78, Z + 1.95);
    for (let k = 0; k < 4; k++) bi.add(cyl(0.11, 0.09, 0.02, 14).translate(X + 0.5 + k * 0.3, 0.78, Z + 2.65), col("#f4f2ee"));
    for (let k = 0; k < 3; k++) { const x = X + 3.4 + k * 0.5, s = 0.3 + 0.1 * k; bi.add(box(x, s / 2, Z + 3.8, s, s, s), col(cs[k + 1])); bi.add(box(x, s / 2, Z + 3.8, s + 0.01, s + 0.01, 0.04), col("#f4f2ee")); } // presents
    bi.add(box(X - 4.4, 0.25, Z + 3.6, 2.4, 0.5, 0.9), col("#4a6a8a")); bi.add(box(X - 4.4, 0.7, Z + 4.0, 2.4, 0.5, 0.2), col("#3a5a7a")); // a sofa
    for (let k = 0; k < 9; k++) balloon(bi, X - 5.2 + k * 1.3 + hash(k, 5) * 0.4, 2.62 + 0.15 * hash(k, 6), Z + 4.4 - hash(k, 7) * 0.8, cs[k % 5]);
    for (let k = 0; k < 5; k++) balloon(bi, X + 2.6 + k * 0.32, 1.5 + 0.25 * hash(k, 8), Z + 3.5 + 0.2 * hash(k, 9), cs[(k + 2) % 5], 0.0);
    bunting(bi, V(X - 5.9, 2.7, Z + 4.9), V(X + 5.9, 2.7, Z + 4.9), 18);
  }
  bi.build(inside);

  // ======== THE MEADOW: TWO HUNDRED MONKS IN A RING A MILE ROUND ========
  const meadow = mk(), bm = new Batch(), [MX, , MZ] = MEADOW;
  bm.add(box(MX, -0.5, MZ + 300, 3000, 1, 3000, 8), phMat("grass", 1, 1, "#7aa24e"));
  church(bm, T(MX + 110, 0, MZ + RING_R * 2 + 70, 0.2));
  for (let k = 0; k < 40; k++) { const x = MX - 420 + k * 22, z = MZ + RING_R * 2 + 140 + hash(k, 3) * 20; bm.add(new THREE.SphereGeometry(1, 8, 8).toNonIndexed().scale(2.2, 9, 2.2).translate(x, 9, z), col("#4a7a3a")); } // poplars
  for (let k = 0; k < 24; k++) leafTree(bm, MX - 300 + hash(k, 4) * 600, MZ - 60 - hash(k, 5) * 200, 8 + 4 * hash(k, 6), "#5a8a3e", k);
  for (let k = 0; k < 8; k++) leafTree(bm, MX + (hash(k, 7) - 0.5) * 300, MZ + 120 + hash(k, 8) * 240, 7 + 3 * hash(k, 9), "#5a8a3e", k + 30);
  bm.add(box(MX, 0.003, MZ - 1.6, 160, 0.012, 1.5, 6), phMat("sand", 1, 1, "#c8b088"));                                // a dirt path along the wire
  for (let k = 0; k < 26; k++) { const x = MX - 60 + k * 4.6 + hash(k, 11) * 2, z = MZ + 3.0 + hash(k, 12) * 2.5, s = 0.7 + 0.5 * hash(k, 13);
    bm.add(new THREE.SphereGeometry(1, 9, 7).toNonIndexed().scale(s * 1.4, s * 0.8, s).translate(x, s * 0.45, z), col(k % 3 ? "#4e7a36" : "#5e8a3e")); }      // hedges behind the monks
  for (let k = 0; k < 90; k++) bm.add(new THREE.SphereGeometry(0.06, 5, 4).toNonIndexed().translate(MX - 50 + hash(k, 14) * 100, 0.1, MZ + 0.8 + hash(k, 15) * 1.8), unlit(["#f4efe2", "#f2c43a", "#e86a9a"][k % 3], 0.95)); // wildflowers by the path
  bm.build(meadow);
  const wireG = new THREE.Group(); { const b = new Batch(), m = col("#3a3a40");
    const wp = (k: number, u: number) => { const a = -Math.PI / 2 + ((k + u) / RING_N) * Math.PI * 2; return V(RING[0] + Math.cos(a) * RING_R, 1.0 - 0.16 * 4 * u * (1 - u), RING[2] + Math.sin(a) * RING_R); };
    for (let k = 0; k < RING_N; k++) for (let s = 0; s < 4; s++) b.add(strut(wp(k, s / 4), wp(k, (s + 1) / 4), 0.016, 4), m);   // held at the hands (1.0 m), sagging between monks
    b.build(wireG); meadow.add(wireG); }

  // ======== THE STORM: A FIELD OUTSIDE A COLONIAL TOWN, 1752 ========
  const storm = mk(), bs = new Batch(), [SX, , SZ] = STORM;
  bs.add(box(SX, -0.5, SZ + 300, 3000, 1, 3000, 8), phMat("grass", 1, 1, "#62784a"));
  shed(bs, T(SX + 2.4, 0, SZ + 10));
  fence(bs, SX - 22, SZ + 16, SX + 26, SZ + 16); fence(bs, SX - 12, SZ - 8, SX - 12, SZ + 16);
  for (const [x, z, h] of [[-18, 22, 9], [14, 26, 8], [30, 44, 10], [-34, 40, 11], [8, 60, 9]] as [number, number, number][]) leafTree(bs, SX + x, SZ + z, h, "#3e5a34", x);
  for (let k = 0; k < 9; k++) townHouse(bs, T(SX - 120 + k * 22, 0, SZ + 300 + hash(k, 2) * 30, (hash(k, 3) - 0.5) * 0.4), 9, 8, 7 + 3 * hash(k, 4), { wall: "#a8584a", shutter: "#f4efe2", roof: "#4a4a4a", brick: true, key: "ph" + k });
  church(bs, T(SX - 40, 0, SZ + 360, 0)); bs.add(cyl(0.6, 0.15, 24, 8).translate(SX - 40, 40, SZ + 342), col("#e8e4dc"));   // the steeple's spire
  bs.build(storm);

  // ======== THE GARDEN, TODAY: A PADDLING POOL ========
  const garden = mk(), bgd = new Batch(), [DX, , DZ] = GARDEN;
  const gglass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#a8d0ec").multiplyScalar(1.05) });
  bgd.add(box(DX, -0.5, DZ, 800, 1, 800, 8), phMat("grass", 1, 1, "#6e9e48"));
  house90(bgd, T(DX + 1, 0, DZ + 15), "#e8d8b8", 3, gglass, false);
  for (const s of [-1, 1]) house90(bgd, T(DX + s * 22, 0, DZ + 17), s > 0 ? "#b8c8d8" : "#d8c8b0", 4 + s, gglass, true);
  for (const s of [-1, 1]) for (let k = 0; k < 18; k++) bgd.add(box(DX + s * 9, 0.8, DZ - 8 + k * 1.2, 0.1, 1.6, 1.1), phMat("wood", 1, 1, "#9a7a58"));
  leafTree(bgd, DX - 6, DZ + 6, 7, "#4e8a3a", 2); leafTree(bgd, DX + 7, DZ + 9, 6, "#4e8a3a", 5);
  for (let k = 0; k < 12; k++) bgd.add(new THREE.IcosahedronGeometry(0.5, 1).toNonIndexed().scale(1, 0.7, 1).translate(DX - 8.2 + (k % 6) * 0.1, 0.35, DZ - 6 + k * 1.3), col(k % 3 ? "#4e8a3a" : "#e86a9a")); // a border with flowers
  const P0 = V(DX, 0, DZ + 3.0); SPOTS.pool = P0.clone();
  bgd.add(new THREE.TorusGeometry(1.6, 0.18, 10, 40).toNonIndexed().rotateX(Math.PI / 2).translate(P0.x, 0.18, P0.z), col("#3a8ad8"));
  bgd.add(new THREE.TorusGeometry(1.6, 0.18, 10, 40).toNonIndexed().rotateX(Math.PI / 2).translate(P0.x, 0.52, P0.z), col("#f2f0ea"));
  bgd.add(cyl(1.62, 1.62, 0.02, 40).translate(P0.x, 0.01, P0.z), col("#3a8ad8"));
  bgd.add(box(DX + 4.5, 0.03, DZ + 1.2, 0.06, 0.06, 4), col("#3a8a4a"));                                // a hose on the grass
  bgd.build(garden);
  const waterM = new THREE.MeshBasicMaterial({ map: swirlTex(), color: new THREE.Color(1.02, 1.02, 1.02) });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1.46, 48).rotateX(-Math.PI / 2), waterM); water.position.set(P0.x, 0.44, P0.z); garden.add(water);
  const boatG = new THREE.Group(); { const b = new Batch(); b.add(box(0, 0.04, 0, 0.12, 0.07, 0.3), col("#e8483a")); b.add(new THREE.ConeGeometry(0.06, 0.12, 4).toNonIndexed().rotateX(Math.PI / 2).translate(0, 0.04, 0.2), col("#e8483a"));
    b.add(cyl(0.006, 0.006, 0.26, 4).translate(0, 0.2, 0), col("#6a4a32")); const sl = new THREE.BufferGeometry(); sl.setAttribute("position", new THREE.Float32BufferAttribute([0, 0.1, 0.01, 0, 0.32, 0.01, 0, 0.1, 0.14], 3)); sl.computeVertexNormals(); b.add(sl, unlit("#f4f2ec", 1.0));
    b.build(boatG); garden.add(boatG); }

  // ======== THE COUNTRY ROAD, TODAY: TURBINES, A POWER STATION, PYLONS ========
  const country = mk(), bc = new Batch(), [CX, , CZ] = COUNTRY;
  bc.add(box(CX, -0.5, CZ + 600, 4000, 1, 4000, 8), phMat("grass", 1, 1, "#7aa24e"));
  bc.add(box(CX, 0.02, CZ + 500, 6, 0.04, 1400, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (let k = 0; k < 70; k++) bc.add(box(CX, 0.045, CZ - 180 + k * 20, 0.14, 0.01, 3), unlit("#f2f0ea", 0.95));        // centre dashes
  [["#8aac58", -60, 140], ["#c8b868", 60, 160], ["#9ab860", -70, 320], ["#b8b060", 80, 360]].forEach(([c, x, z]) => bc.add(box(CX + (x as number), 0.015, CZ + (z as number), 100, 0.02, 120, 8), phMat("grass", 1, 1, c as string)));
  for (const [x, z, sx, sy, sz, c] of [[-260, 520, 300, 60, 160, "#6a9a48"], [240, 640, 360, 80, 180, "#5e9044"], [0, 900, 600, 110, 200, "#6a9a52"], [-500, 900, 300, 90, 200, "#7aa058"]] as [number, number, number, number, number, string][])
    bc.add(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(sx, sy, sz).translate(CX + x, 0, CZ + z), phMat("grass", 1, 1, c));
  for (let k = 0; k < 30; k++) for (const s of [-1, 1]) if (hash(k, s + 4) < 0.6) bc.add(new THREE.IcosahedronGeometry(1.2, 1).toNonIndexed().scale(1.4, 0.9, 1.4).translate(CX + s * (6 + hash(k, 5) * 3), 0.8, CZ - 40 + k * 14), col("#4e7e38")); // hedgerow bushes
  const hubs: THREE.Vector3[] = [];
  for (const [x, z] of [[-90, 260], [-30, 360], [45, 300], [120, 400], [-160, 440], [190, 500], [70, 560], [-60, 620]] as [number, number][]) hubs.push(turbineTower(bc, CX + x, CZ + z, 64, (hash(x, 1) - 0.5) * 0.3));
  coolingTower(bc, CX - 130, CZ + 760, 80, 30); coolingTower(bc, CX - 60, CZ + 790, 80, 30);
  bc.add(box(CX - 190, 12, CZ + 760, 50, 24, 40), col("#c8ccd0")); bc.add(box(CX - 190, 26, CZ + 760, 30, 6, 30), col("#9aa0a8"));
  for (let k = 0; k < 6; k++) bc.add(cyl(3.2, 3.6, 18, 16).translate(CX - 220, 9 + k * 18, CZ + 800), col(k % 2 ? "#c8352c" : "#f2f0ea"));   // the chimney
  SPOTS.towers = V(CX - 95, 80, CZ + 775);
  const wp: THREE.Vector3[][] = [];
  for (let k = 0; k < 6; k++) wp.push(pylon(bc, T(CX - 26, 0, CZ + 30 + k * 130), 34));
  for (let k = 0; k + 1 < wp.length; k++) for (let j = 0; j < 4; j++) sag(bc, wp[k][j], wp[k + 1][j], 4.5);
  bc.build(country);
  const bladeGs = hubs.map((h, i) => { const g = new THREE.Group(), b = new Batch(); blades(b, 30); b.build(g); g.position.copy(h); g.rotation.z = i * 0.7; country.add(g); return g; });

  // ======== NEW YORK, 1882: A STREET AT DUSK, THE LAMPS COME ON ========
  const ny = mk(), bn = new Batch(), [NX, , NZ] = NY;
  bn.add(box(NX, -0.5, NZ, 500, 1, 60, 4), cob);
  for (const s of [-1, 1]) { bn.add(box(NX, 0.075, NZ + s * 6.6, 500, 0.15, 2.8, 4), phMat("pave", 1, 1, "#b8b0a2")); bn.add(box(NX, 0.11, NZ + s * 5.2, 500, 0.22, 0.18), col("#8a8478")); }
  const lampMs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffe0a0").multiplyScalar(1.5) }); m.visible = false; return m; });
  for (let k = 0, x = -70; x < 70; k++) { const w = 6 + 2.5 * hash(k, 3), h = 14 + 4 * hash(k, 4);
    brickRow(bn, T(NX + x + w / 2, 0, NZ + 8.0), w, h, k);
    panes(bn, T(NX + x + w / 2, 0, NZ + 8.0), w, h, (fl, i) => lampMs[Math.floor(hash(k * 7 + fl * 3 + i, 11) * 10)]);
    x += w; }
  for (let k = 0, x = -70; x < 70; k++) { const w = 6 + 2.5 * hash(k, 5), h = 14 + 4 * hash(k, 6); brickRow(bn, T(NX + x + w / 2, 0, NZ - 8.0, Math.PI), w, h, k + 20); x += w; }
  for (let k = 0; k < 12; k++) { const x = NX - 60 + k * 11; bn.add(cyl(0.06, 0.08, 3.4, 6).translate(x, 1.85, NZ + 7.55), col("#2a2a2e")); bn.add(box(x, 3.7, NZ + 7.55, 0.34, 0.46, 0.34), unlit("#ffd890", 1.5)); } // gas lamps along the house fronts, behind the walkers
  { const x = NX + 18, z = NZ + 14; bn.add(cyl(1.0, 1.3, 16, 12).translate(x + 3, 26, z + 2), col("#6a3a2e")); SPOTS.stack = V(x + 3, 34, z + 2); } // the station's chimney behind the row
  for (let k = 0; k < 14; k++) { const x = NX - 60 + k * 10; for (const y of [7.6, 7.9]) bn.add(strut(V(x + 5, y, NZ + 7.85), V(x + 15, y, NZ + 7.85), 0.01, 3), col("#2a2a2e")); bn.add(cyl(0.1, 0.12, 8.2, 6).translate(x + 5, 4.1, NZ + 7.85), col("#4a3a2e")); } // telegraph poles and wires along the house fronts
  bn.build(ny);

  // ---- per-frame posing ----
  const all: Sets = { greece, town, inside, meadow, storm, garden, country, ny };
  root.userData.pose = (id: number, t: number) => {
    // St Petersburg: the upstairs window flashes white when the lightning hits the rod
    const fw = id === 9 ? Math.max(0, 1 - Math.abs(t - T_WAS - 0.12) / 0.3) : 0; flashM.color.setRGB(1, 0.97, 0.88).multiplyScalar(fw * 2.2);
    // the study: the pile of discs grows as he stacks them, finished just before "battery"
    { const t0 = walkKeys(10)[1] + 0.2, u = Math.max(0, Math.min(1, (t - t0) / Math.max(0.5, T_BATT - 0.4 - t0))); const n = id === 10 ? 3 + Math.round(33 * u) : 36; pileDiscs.forEach((m, k) => (m.visible = k < n)); }
    // the needle: jumps on "jumped" and swings back; held over while the disc spins
    { const u = t - T_NEEDLE; needleA.rotation.z = id === 11 && u > 0 ? -1.05 * (1 - Math.exp(-u * 14)) - 0.2 * Math.sin(u * 15) * Math.exp(-u * 4) : 0; }   // kicks over ~60 deg and stays while the magnet is in
    discG.rotation.z = id === 13 ? -t * 5.0 : 0; needleB.rotation.z = id === 13 ? -0.62 - 0.05 * Math.sin(t * 9) : 0;
    rotorG.rotation.x = t * 3.2;
    // the turbines turn; the paddling pool swirls; the toy boat circles
    bladeGs.forEach((g, i) => (g.rotation.z = -t * 1.1 - i * 0.9));
    water.rotation.y = -t * 1.3;
    { const a = -t * 1.1; boatG.position.set(P0.x + Math.cos(a) * 0.95, 0.44, P0.z + Math.sin(a) * 0.95); boatG.rotation.y = -a; }
    // New York: the windows come on one by one from "lit"
    lampMs.forEach((m, i) => (m.visible = id !== 14 || t >= T_LAMPS + i * 0.3));
    (cob as unknown as { color: THREE.Color }).color.setScalar(id === 9 ? 0.42 : 1);   // the cobbles at night: no daylight on them
    // the monks' wire hops with them
    wireG.position.y = id === 6 ? hop(t, T_MONKS) : 0;
    void glow;
  };
  void cyl; void unlit;
  return all;
};
