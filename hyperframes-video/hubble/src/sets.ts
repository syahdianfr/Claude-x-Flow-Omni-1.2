// The places of "The Telescope That Needed Glasses", each built once into its own group, far apart in one scene and
// shown only in their own shots: a Florida beach with the shuttle climbing up the coast; the interiors (a clean room
// with the mirror upright, a control room with a wall screen of stars, an office corridor, a comedy bar's wall of
// famous failures, an optician's shop, a press room, a museum hall, the polishing shop with its test tower); the marble
// steps of a capitol; a back yard at night; the crew walkway at dawn with the shuttle on its pad; orbit: the telescope
// standing in the shuttle's open bay above the Earth. Poly Haven CC0 textures and models (assets.ts), our own low-poly
// props (props_hubble.ts and the earlier shorts' props).
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, V } from "./geo";
import { palm } from "./props";
import { hash } from "./props_ny";
import { leafTree } from "./props_wtc";
import { house90, room } from "./props_online";
import { T, at, shuttleStack, padTower, mirrorBlank, mirrorFace, mirrorStand, turntable, testTower, consoleRow, barCounter, eyeChart, podium, tripod, foldChair,
  costar, displayCase, capitol, steps, opsBuilding, crewVan, telescope, payloadBay, robotArm, strut } from "./props_hubble";
import { place, phMat, litMat, PH } from "./assets";
import { BEACH, LAB, CONTROL, CORRIDOR, BAR, OPTICIAN, PRESS, MUSEUM, POLISH, CAPITOL, YARD, PAD, SPACE, SCOPE, shotSpan, FPS,
  stackAt, LIFT_PAD, T_HALO, T_SHINE, T_OFF } from "./story";

export type Sets = Record<string, THREE.Group>;
/** world points the cast and camera read (the cap of the metering rod, the mirror rim, the bay door, ...) */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a fresh (uncached) self-lit material whose brightness the pose can scale: glow(m, k) */
/** the polished mirror seen from above: blue-silver with the three ceiling light strips reflected in it as soft bright bands */
const mirrorTopTex = () => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256; const g = cv.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 256, 256); bg.addColorStop(0, "#9ab4d0"); bg.addColorStop(0.5, "#cfdcea"); bg.addColorStop(1, "#7e98b6"); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
  for (const x of [52, 128, 204]) { const gr = g.createLinearGradient(x - 16, 0, x + 16, 0); gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.5, "rgba(255,255,255,0.95)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(x - 16, 0, 32, 256); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const glowMat = (hex: string, map: THREE.Texture | null = null) => { const m = new THREE.MeshBasicMaterial({ color: hex, map }); m.userData.base = m.color.clone(); return m; };
const glow = (m: THREE.MeshBasicMaterial, k: number) => m.color.copy(m.userData.base as THREE.Color).multiplyScalar(k);
const lattice = (b: Batch, M: THREE.Matrix4, w: number, h: number, dy = 6, t = 0.5, c = "#c8352c") => {
  const m = col(c), hw = w / 2, P = (x: number, y: number, z: number) => V(x, y, z);
  for (const [x, z] of [[-hw, -hw], [hw, -hw], [hw, hw], [-hw, hw]]) b.add(box(x, h / 2, z, t * 1.4, h, t * 1.4), m, M);
  for (let y = 0; y <= h; y += dy) {
    for (const s of [-1, 1]) { b.add(box(0, y, s * hw, w, t, t), m, M); b.add(box(s * hw, y, 0, t, t, w), m, M); }
    if (y + dy > h) break;
    for (const s of [-1, 1]) { b.add(strut(P(-hw, y, s * hw), P(hw, y + dy, s * hw), t * 0.7), m, M); b.add(strut(P(s * hw, y, -hw), P(s * hw, y + dy, hw), t * 0.7), m, M); }
  }
};

/** the box of "glasses" in orbit: carried from the arm's foot restraint into the telescope's open bay (shot 13), slid
 *  back out of the bay in 2009 (shot 15) */
export const boxAt = (id: number, t: number): THREE.Vector3 => {
  const bay = SPOTS.bay, foot = SPOTS.foot;
  if (id === 13) { const [fa, fb] = shotSpan(13), u = Math.max(0, Math.min(1, ((t - fa / FPS) / ((fb - fa) / FPS) - 0.15) / 0.8)), k = u * u * (3 - 2 * u);
    return V(foot.x + 0.4 + (bay.x - foot.x - 0.4) * k, foot.y + 0.9 + (bay.y - foot.y - 0.9) * k, foot.z - 0.6 + (bay.z + 0.28 - foot.z + 0.6) * k); }
  const u = Math.max(0, Math.min(1, (t - T_OFF) / 1.6)), k = u * u * (3 - 2 * u);
  return V(bay.x, bay.y, bay.z + 0.28 - 2.6 * k);
};
export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };

  // ======== THE BEACH, APRIL 1990 ========
  const beach = mk(), bb = new Batch(), [BX, , BZ] = BEACH;
  const sand = phMat("sand", 1, 1, "#ead7a8");
  bb.add(box(BX + 46, -0.5, BZ + 2400, 100, 1.1, 6000, 8), sand);                                  // dry sand, top at y = 0.05 (x > BX - 4)
  bb.add(box(BX + 1096, -0.5, BZ + 2400, 2000, 1.0, 6000, 8), phMat("grass", 1, 1, "#8a9a62"));     // scrub inland, out to the pad
  { const g = box(0, 0, 0, 12, 0.3, 6000, 8); g.rotateZ(0.075); g.translate(BX - 9.7, -0.33, BZ + 2400); bb.add(g, phMat("sand", 1, 1, "#d8c08e")); } // the wet slope into the sea
  bb.add(box(BX - 4.6, 0.02, BZ + 2400, 1.2, 0.04, 6000), col("#c8b07c"));                           // the tide line
  for (let k = 0; k < 140; k++) { const z = BZ - 60 + k * 9 + hash(k, 2) * 4, x = BX + 18 + hash(k, 3) * 6;                // dunes and sea oats
    bb.add(new THREE.SphereGeometry(3 + 2 * hash(k, 4), 10, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1.6, 0.5, 1).translate(x, 0, z), sand);
    for (let j = 0; j < 5; j++) bb.add(cyl(0.02, 0.005, 0.9, 4).rotateZ((hash(k * 5 + j, 5) - 0.5) * 0.6).translate(x - 2 + hash(k * 5 + j, 6) * 4, 1.1 + 0.4 * hash(k, 7), z - 1.5 + hash(k * 5 + j, 8) * 3), col("#9aa05a")); }
  for (let k = 0; k < 40; k++) palm(bb, BX + 30 + hash(k, 9) * 10, 0, BZ - 40 + k * 26 + hash(k, 10) * 8, 8 + 3 * hash(k, 11), 0.12, hash(k, 12) * 6);
  for (let k = 0; k < 30; k++) bb.add(box(BX + 13, 0.5, BZ - 40 + k * 3.2, 0.08, 1.0, 0.08), col("#8a6a48"));            // a snow fence along the dunes
  bb.add(box(BX + 13, 0.8, BZ + 8, 0.03, 0.06, 96), col("#8a6a48"));
  for (let k = 0; k < 6; k++) { const x = BX + 3 + hash(k, 13) * 7, z = BZ + 16 + k * 9; bb.add(box(x, 0.12, z, 1.6, 0.04, 0.9), col(["#e8483a", "#3a8ad8", "#f2c43a", "#3ac8a8"][k % 4])); } // beach towels
  for (let k = 0; k < 3; k++) { const x = BX + 4 + k * 3, z = BZ + 26 + k * 13; bb.add(cyl(0.03, 0.03, 2.2, 6).translate(x, 1.1, z), col("#e8e4dc")); bb.add(new THREE.ConeGeometry(1.2, 0.5, 12, 1, true).toNonIndexed().translate(x, 2.3, z), col(["#e8483a", "#f2c43a", "#3a8ad8"][k])); }
  bb.build(beach);
  // the launch far up the coast: the stack climbs on its smoke column (the smoke and flame are effect cards: cast.ts)
  const stack = new THREE.Group(); { const b = new Batch(); shuttleStack(b, new THREE.Matrix4()); b.build(stack); stack.scale.setScalar(2.4); beach.add(stack); }
  { const b = new Batch(); padTower(b, T(LIFT_PAD[0], 0, LIFT_PAD[2] + 60), lattice); b.build(beach); }
  SPOTS.pad = V(...LIFT_PAD);

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch(), glassB = new Batch();
  const ceilLight = (x: number, y: number, z: number, w = 1.2, d = 0.4) => bi.add(box(x, y, z, w, 0.04, d), unlit("#fff8ea", 1.3));
  const caseGlass = new THREE.MeshBasicMaterial({ color: "#d8ecf6", transparent: true, opacity: 0.08, depthWrite: false });
  const mirrorM = glowMat("#ffffff", PH.tex.mirror ?? null), mirrorM2 = glowMat("#ffffff", mirrorTopTex());
  const blank = col("#c8d8e2");
  // ---- the clean room: the mirror upright on its stand ----
  {
    const [X, , Z] = LAB;
    room(bi, X - 8, X + 8, Z - 6, Z + 6, 4.2, phMat("plaster", 1, 1, "#f2f4f6"), phMat("tiles", 1, 1, "#e8eef2"), unlit("#eef2f6", 1));
    for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) bi.add(box(X - 6.6 + k * 2.2, 2.0 + j * 1.3, Z + 5.94, 2.0, 1.1, 0.04), col("#d8dee6"));   // filter grilles on the back wall
    for (let k = 0; k < 7; k++) for (let j = 0; j < 2; j++) for (let r = 0; r < 6; r++) bi.add(box(X - 6.6 + k * 2.2, 1.55 + j * 1.3 + r * 0.18, Z + 5.91, 1.9, 0.02, 0.01), col("#aab4c0"));
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) ceilLight(X - 6 + k * 4, 4.17, Z - 4 + j * 4, 1.8, 0.6);
    const M = T(X, 0, Z + 1.2);
    mirrorStand(bi, M);
    bi.add(mirrorBlank().translate(0, 1.65, 0), blank, M); bi.add(mirrorFace().translate(0, 1.65, 0), mirrorM, M);
    SPOTS.rim = at(M, -1.18, 1.65, -0.2); SPOTS.mirror = at(M, 0, 1.65, -0.16);
    bi.add(box(X + 5.4, 0.45, Z + 3.4, 2.4, 0.9, 1.0), col("#c8ccd2")); bi.add(box(X + 5.4, 0.92, Z + 3.4, 2.5, 0.05, 1.1), col("#e8ecf0")); // a steel bench
    bi.add(box(X - 5.6, 0.5, Z + 3.2, 1.2, 1.0, 0.8), col("#5a7a9a")); bi.add(box(X - 5.6, 1.04, Z + 3.2, 1.3, 0.08, 0.9), col("#3a4a5a"));  // a tool cart
    bi.add(box(X + 7.94, 2.1, Z - 1.5, 0.04, 1.6, 4.0), col("#e8ecf0")); bi.add(box(X + 7.92, 2.1, Z - 1.5, 0.02, 1.4, 3.8), unlit("#9ac0dc", 1.05)); // viewing window
  }
  place("ladder", inside, LAB[0] + 6.6, 0, LAB[2] + 4.6, 1.0, 0.3);
  place("desklamp", inside, LAB[0] + 5.0, 0.95, LAB[2] + 3.4, 1.4, 2.4);
  // ---- the control room: consoles facing the wall screen of stars ----
  const screenStars = glowMat("#ffffff", PH.tex.starsblur ?? null);
  {
    const [X, , Z] = CONTROL;
    room(bi, X - 7, X + 7, Z - 6, Z + 6, 3.6, phMat("plaster", 1, 1, "#5a6070"), phMat("lino", 1, 1, "#6a6e78"), unlit("#2a2e38", 1));
    bi.add(box(X, 1.95, Z + 5.92, 5.4, 3.0, 0.08), col("#1e1d22")); bi.add(box(X, 1.95, Z + 5.86, 5.0, 2.7, 0.02), screenStars);   // the wall screen
    SPOTS.screen = V(X, 1.95, Z + 5.85);
    const crt = new THREE.MeshBasicMaterial({ map: PH.tex.starsblur ?? null, color: new THREE.Color(1.1, 1.1, 1.1) });
    for (const [z, n] of [[2.2, 4], [-0.4, 4], [-3.0, 4]] as [number, number][]) for (const s of [-1, 1]) consoleRow(bi, T(X + s * 3.6, 0, Z + z), n === 4 ? 3 : n, crt);
    for (let k = 0; k < 3; k++) ceilLight(X - 4 + k * 4, 3.57, Z - 2, 1.4, 0.4);
    for (const s of [-1, 1]) for (let k = 0; k < 4; k++) bi.add(box(X + s * 6.94, 1.8, Z - 4 + k * 2.6, 0.04, 1.2, 2.0), col(["#3a4a5a", "#4a4050"][k % 2])); // dark wall panels
  }
  // ---- the office corridor ----
  {
    const [X, , Z] = CORRIDOR;
    room(bi, X - 12, X + 12, Z - 2.6, Z + 1.6, 2.8, phMat("plaster", 1, 1, "#e8e2d2"), phMat("lino", 1, 1, "#b8b0a0"), unlit("#e2e0d8", 1));
    for (let k = 0; k < 6; k++) { const x = X - 10 + k * 4; bi.add(box(x, 1.05, Z + 1.57, 1.0, 2.1, 0.04), col("#f2eee4")); bi.add(box(x, 1.02, Z + 1.55, 0.86, 2.0, 0.03), phMat("wood", 1, 1, "#9a6a42")); bi.add(box(x + 0.32, 1.0, Z + 1.52, 0.08, 0.04, 0.06), col("#c8a04a")); bi.add(box(x - 0.15, 1.55, Z + 1.53, 0.3, 0.42, 0.01), col("#b8d0e0")); }
    for (let k = 0; k < 5; k++) { const x = X - 8 + k * 4; bi.add(box(x, 1.55, Z + 1.57, 1.1, 0.8, 0.02), col("#c8a878")); for (let j = 0; j < 4; j++) bi.add(box(x - 0.3 + j * 0.2, 1.5 + (j % 2) * 0.1, Z + 1.555, 0.16, 0.22, 0.01), col(["#f4f2ec", "#e8d8a0", "#c8dcef", "#f4f2ec"][j])); } // pinboards with papers (no words)
    for (let k = 0; k < 8; k++) ceilLight(X - 10.5 + k * 3, 2.77, Z - 0.5, 1.2, 0.5);
    bi.add(box(X - 6, 0.5, Z + 1.3, 0.5, 1.0, 0.4), col("#c8ccd2")); bi.add(cyl(0.12, 0.12, 0.4, 12).translate(X - 6, 1.2, Z + 1.3), col("#a8c8e8")); // a water cooler
  }
  place("plant", inside, CORRIDOR[0] + 6.2, 0, CORRIDOR[2] + 1.15, 1.1, 0);
  // ---- the comedy bar: a wall of famous failures ----
  {
    const [X, , Z] = BAR;
    room(bi, X - 6, X + 6, Z - 4, Z + 4, 3.0, phMat("wood", 1, 1, "#9a6a46"), phMat("wood", 1, 1, "#6a4a32"), unlit("#5a4232", 1));
    bi.add(box(X, 0.5, Z + 3.97, 12, 1.0, 0.04), phMat("wood", 1, 1, "#6a3e28"));
    for (let k = 0; k < 3; k++) ceilLight(X - 3 + k * 3, 2.97, Z + 1.5, 1.4, 0.5);
    barCounter(bi, T(X - 5.0, 0, Z - 0.6, Math.PI / 2), 6);
    for (let k = 0; k < 4; k++) bi.add(cyl(0.18, 0.12, 0.2, 12).translate(X - 4 + k * 2.6, 2.7, Z + 0.4), unlit("#ffd08a", 1.4));
    bi.add(box(X + 5.96, 1.6, Z - 1.6, 0.04, 1.4, 2.0), unlit("#1e2a44", 1));
  }
  const PICS: ["disship" | "disair" | "disscope" | "starsblur" | "galblur", number][] = [["disship", 2.9], ["disair", 1.5], ["disscope", 0.0], ["galblur", -1.6], ["disship", -3.0]];
  PICS.forEach(([tex, dx], k) => { // framed pictures on the back wall (the third one is the telescope); generic extras either side
    const x = BAR[0] + dx, y = 1.75 + (k % 2) * 0.12, z = BAR[2] + 3.93;
    const pm = tex === "galblur" ? litMat("disair", 0.9) : litMat(tex, 1.05);
    const f = place("frame", inside, x, y, z, 1.6, Math.PI);
    void f;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.48), k === 3 ? new THREE.MeshBasicMaterial({ color: "#6a7a5a" }) : pm); pl.position.set(x, y, z - 0.03); pl.rotation.y = Math.PI; inside.add(pl);
    if (tex === "disscope") SPOTS.scopePic = V(x, y, z - 0.03);
  });
  for (let k = 0; k < 5; k++) place("stool", inside, BAR[0] - 4.2, 0, BAR[2] - 2.6 + k * 1.0, 1.0, Math.PI / 2);
  // ---- the optician ----
  {
    const [X, , Z] = OPTICIAN;
    room(bi, X - 6, X + 6, Z - 4.5, Z + 4, 3.0, phMat("plaster", 1, 1, "#f4ece0"), phMat("terrazzo", 1, 1, "#e8e2d8"), unlit("#f2eee6", 1));
    bi.add(box(X - 0.6, 1.5, Z + 3.97, 6.0, 1.8, 0.03), litMat("frames", 1.0));                    // the wall of frames
    bi.add(box(X + 2.0, 0.5, Z + 1.0, 2.4, 1.0, 0.7), col("#e8e4dc")); bi.add(box(X + 2.0, 1.02, Z + 1.0, 2.5, 0.05, 0.8), col("#3a7a8a")); // the counter
    for (let k = 0; k < 5; k++) bi.add(box(X + 1.2 + k * 0.4, 1.06, Z + 0.9, 0.16, 0.03, 0.07), col(["#1e1d22", "#8a3a2a", "#2a4a8a"][k % 3]));
    eyeChart(bi, T(X + 5.96, 0, Z - 1.0, -Math.PI / 2));
    bi.add(box(X - 5.97, 1.4, Z + 1.6, 0.04, 2.0, 0.7), col("#d8dce2")); bi.add(box(X - 5.95, 1.4, Z + 1.6, 0.02, 1.8, 0.6), unlit("#c8dcea", 1.05)); // a tall mirror
    for (let k = 0; k < 3; k++) for (let j = 0; j < 2; j++) ceilLight(X - 4 + k * 4, 2.97, Z - 2 + j * 3, 1.2, 0.5);
    bi.add(box(X, 1.4, Z - 4.47, 4.0, 2.0, 0.04), unlit("#a8d0ec", 1.1));                          // the shop window
  }
  place("plant", inside, OPTICIAN[0] - 5.2, 0, OPTICIAN[2] + 3.2, 1.0, 0.6);
  place("shelf", inside, OPTICIAN[0] + 5.3, 0, OPTICIAN[2] + 3.0, 1.2, -Math.PI / 2);
  place("chair", inside, OPTICIAN[0] - 3.6, 0, OPTICIAN[2] + 2.4, 1.0, 2.6);
  // ---- the press room ----
  {
    const [X, , Z] = PRESS;
    room(bi, X - 7, X + 7, Z - 5, Z + 5, 3.4, phMat("plaster", 1, 1, "#d8d4cc"), phMat("lino", 1, 1, "#8a8e98"), unlit("#e2e0d8", 1));
    bi.add(box(X, 1.7, Z + 4.92, 8.0, 3.4, 0.06), litMat("curtain", 1.0));                        // the blue curtain
    podium(bi, T(X + 0.4, 0, Z + 2.9));
    SPOTS.podium = V(X + 0.4, 0, Z + 2.9);
    for (const s of [-1, 1]) tripod(bi, T(X + s * 5.2, 0, Z - 1.4, -s * 0.45));
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) ceilLight(X - 5 + k * 3.4, 3.37, Z - 2 + j * 3, 1.2, 0.5);
    bi.add(box(X + 4.2, 1.1, Z + 4.4, 1.0, 2.2, 0.1), col("#4a3a2a"));                            // a door
  }
  for (let k = 0; k < 6; k++) for (let j = 0; j < 2; j++) foldChair(bi, T(PRESS[0] - 4.2 + k * 1.6 + (k > 2 ? 0.8 : 0), 0, PRESS[2] + 1.6 - j * 1.2));
  // ---- the museum hall ----
  {
    const [X, , Z] = MUSEUM;
    room(bi, X - 14, X + 14, Z - 10, Z + 12, 9.0, phMat("plaster", 1, 1, "#eceae4"), phMat("marble", 1, 1, "#e8e4dc"), unlit("#e6e4de", 1));
    bi.add(box(X, 8.96, Z + 1, 10, 0.06, 8), unlit("#bfe0ff", 1.3));                               // the skylight
    for (let k = 0; k < 6; k++) bi.add(box(X - 5 + k * 2, 8.9, Z + 1, 0.12, 0.1, 8), col("#5a6070"));
    // the box of glasses stands upright in a tall case, the same silhouette as in orbit (gold body, navy top)
    displayCase(bi, glassB, T(X, 0, Z + 1.6), 1.6, 1.4, 2.2, caseGlass);
    costar(bi, new THREE.Matrix4().makeRotationY(0.35).setPosition(X, 0, Z + 1.6).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2).setPosition(0.45, 1.65, 0)), 1.8, true);
    SPOTS.costar = V(X, 1.65, Z + 1.6);
    // other exhibits: a gold-foil satellite on a stand, a model rocket, benches
    bi.add(box(X - 8, 0.4, Z + 6, 2.0, 0.8, 2.0), col("#3a3a40")); bi.add(box(X - 8, 1.6, Z + 6, 1.4, 1.4, 1.4), col("#9aa2ae"));   // silver body (a gold cube read as a yellow wall panel)
    for (const s of [-1, 1]) bi.add(box(X - 8 + s * 2.2, 1.6, Z + 6, 3.0, 0.04, 1.0), litMat("solar", 1.0));
    bi.add(cyl(0.5, 0.5, 6, 16).translate(X + 9, 3.4, Z + 7), col("#f2f2ee")); bi.add(new THREE.ConeGeometry(0.5, 1.4, 16).toNonIndexed().translate(X + 9, 7.1, Z + 7), col("#c8352c"));
    for (let k = 0; k < 4; k++) bi.add(new THREE.ConeGeometry(0.3, 1.0, 4).toNonIndexed().translate(X + 9 + Math.cos(k * 1.57) * 0.55, 0.9, Z + 7 + Math.sin(k * 1.57) * 0.55), col("#c8352c"));
    for (let k = 0; k < 2; k++) bi.add(box(X - 4 + k * 8, 0.42, Z - 4, 2.4, 0.1, 0.6), phMat("wood", 1, 1, "#8a6a48"));
    for (let k = 0; k < 4; k++) bi.add(box(X - 12 + k * 8, 3.6, Z + 11.94, 3.0, 2.0, 0.04), col(["#2a4a7a", "#4a7a70", "#5a6a80", "#8a3a3a"][k])); // banners (plain; no gold, it read as a yellow wall panel)
  }
  // ---- the polishing shop: the mirror face up on the turntable under the test tower ----
  const polishArm = new THREE.Group(), table = new THREE.Group();
  {
    const [X, , Z] = POLISH;
    room(bi, X - 8, X + 8, Z - 7, Z + 7, 11.0, phMat("plaster", 1, 1, "#c8ccd2"), phMat("concrete", 1, 1, "#b8b4ac"), unlit("#9aa0aa", 1));
    turntable(bi, T(X, 0, Z + 0.6));
    SPOTS.cap = testTower(bi, T(X, 0, Z + 0.6), 9.4);
    for (let k = 0; k < 3; k++) bi.add(box(X - 5 + k * 5, 10.9, Z, 0.6, 0.1, 10), unlit("#f2f4f8", 1.25));
    bi.add(box(X + 6.2, 0.45, Z + 4.0, 2.4, 0.9, 1.0), col("#7a8490")); bi.add(box(X - 6.2, 1.0, Z + 5.4, 2.4, 2.0, 1.0), col("#5a6a7a")); // benches, a cabinet
    bi.add(box(X, 0.03, Z - 2.2, 14, 0.02, 0.12), col("#e8c23a"));                                  // a yellow floor line
    const b2 = new Batch(); b2.add(mirrorBlank().rotateX(-Math.PI / 2), col("#9cb0c2")); b2.add(mirrorFace().rotateX(Math.PI / 2), mirrorM2); b2.build(table);   // silvered face UP
    table.position.set(X, 1.02 + 0.15, Z + 0.6); inside.add(table);
    const b3 = new Batch(); b3.add(box(-0.85, 0, 0, 1.9, 0.14, 0.14), col("#5a6a7a")); b3.add(cyl(0.34, 0.34, 0.1, 20).translate(-1.6, -0.15, 0), col("#d8a83a")); b3.add(cyl(0.06, 0.06, 0.3, 8).translate(-1.6, -0.05, 0), col("#5a6a7a")); b3.add(cyl(0.1, 0.1, 1.6, 10).translate(0, -0.8, 0), col("#4a5260")); b3.build(polishArm);   // arm over the mirror, gold pad on its face
    polishArm.position.set(X + 2.2, 1.55, Z + 0.6); inside.add(polishArm);
  }
  place("toolbox", inside, POLISH[0] + 6.2, 0.9, POLISH[2] + 4.0, 1.0, 0.4);
  place("crate", inside, POLISH[0] - 6.0, 0, POLISH[2] + 3.6, 1.2, 0.2);
  bi.build(inside); glassB.build(inside, false);

  // ======== THE CAPITOL STEPS, JULY 1990 ========
  const cap = mk(), bc = new Batch(), [CX, , CZ] = CAPITOL;
  bc.add(box(CX, -0.5, CZ, 1600, 1, 1600, 8), phMat("grass", 1, 1, "#6e9a4e"));
  bc.add(box(CX, 0.02, CZ + 2, 70, 0.04, 44, 4), phMat("granite", 1, 1, "#d8d2c4"));               // the plaza
  steps(bc, T(CX, 0, CZ + 24), 46, 50);
  capitol(bc, CX, 0, CZ + 75, Math.PI);
  for (let k = 0; k < 14; k++) { leafTree(bc, CX - 60 + k * 9, CZ - 40 - hash(k, 3) * 10, 10 + 4 * hash(k, 4), "#5a8a3e", k); }
  for (let k = 0; k < 8; k++) for (const s of [-1, 1]) leafTree(bc, CX + s * (40 + hash(k, 5) * 10), CZ - 20 + k * 12, 9 + 3 * hash(k, 6), "#4a7a3a", k + 20);
  for (let k = 0; k < 6; k++) { bc.add(cyl(0.06, 0.06, 3.4, 6).translate(CX - 12 + k * 4.8, 1.7, CZ - 6), col("#2a2e34")); bc.add(new THREE.SphereGeometry(0.22, 10, 8).toNonIndexed().translate(CX - 12 + k * 4.8, 3.5, CZ - 6), col("#f4f2ec")); } // lamp posts
  bc.build(cap);

  // ======== THE BACK YARD AT NIGHT ========
  const yard = mk(), by = new Batch(), [YX, , YZ] = YARD;
  const yglass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#ffd890").multiplyScalar(1.3) });
  by.add(box(YX, -0.5, YZ, 800, 1, 800, 8), phMat("grass", 1, 1, "#5e8a44"));
  house90(by, T(YX + 2, 0, YZ + 14), "#e8d8b8", 3, yglass, false);
  for (const s of [-1, 1]) house90(by, T(YX + s * 22, 0, YZ + 16), s > 0 ? "#b8c8d8" : "#d0d0d4", 4 + s, yglass, true);
  for (const s of [-1, 1]) for (let k = 0; k < 16; k++) by.add(box(YX + s * 9, 0.8, YZ - 8 + k * 1.2, 0.1, 1.6, 1.1), phMat("wood", 1, 1, "#8a6a48")); // board fences
  for (let k = 0; k < 16; k++) by.add(box(YX - 9 + k * 1.2, 0.8, YZ - 9, 1.1, 1.6, 0.1), phMat("wood", 1, 1, "#8a6a48"));
  leafTree(by, YX - 6, YZ + 3, 8, "#3e6a34", 2); leafTree(by, YX + 7, YZ - 4, 7, "#3e6a34", 5);
  for (let k = 0; k < 30; k++) leafTree(by, YX - 60 + k * 4 + hash(k, 2) * 3, YZ + 34 + hash(k, 3) * 8, 9 + 4 * hash(k, 4), "#2e5a2e", k);
  by.add(box(YX + 2, 0.06, YZ + 9.2, 4, 0.12, 2.6), col("#a8a296"));                                // patio
  by.add(box(YX + 0.8, 2.2, YZ + 9.96, 0.2, 0.2, 0.1), unlit("#ffd890", 1.6));                     // porch light
  by.build(yard);

  // ======== THE CREW WALKWAY AT DAWN, DECEMBER 1993 ========
  const pad = mk(), bp = new Batch(), [PX, , PZ] = PAD;
  { const gr = phMat("grass", 1, 1, "#7a8a5a");                                                      // grass cut around the road (no z-fight)
    for (const s of [-1, 1]) bp.add(box(PX + s * 1002, -0.5, PZ, 1996, 1, 4000, 8), gr);
    bp.add(box(PX, -0.5, PZ - 1025, 8, 1, 1950, 8), gr); bp.add(box(PX, -0.5, PZ + 1225, 8, 1, 1550, 8), gr); }
  bp.add(box(PX, 0.02, PZ + 200, 8, 0.04, 500, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bp.add(box(PX + s * 5.2, 0.1, PZ + 40, 2.4, 0.2, 120, 3), phMat("pave", 1, 1, "#d2cec4"));
  opsBuilding(bp, T(PX + 14, 0, PZ + 30, Math.PI / 2));
  crewVan(bp, T(PX - 2.2, 0, PZ - 4, Math.PI / 2));
  for (let k = 0; k < 20; k++) palm(bp, PX - 12 - hash(k, 2) * 10, 0, PZ - 20 + k * 9, 7 + 3 * hash(k, 3), 0.1, hash(k, 4) * 6);
  { const M = T(PX - 196, 0, PZ + 600); padTower(bp, M, lattice); }
  bp.build(pad);
  const stack2 = new THREE.Group(); { const b = new Batch(); shuttleStack(b, new THREE.Matrix4()); b.build(stack2); stack2.position.set(PX - 180, 8, PZ + 600); stack2.rotation.y = -Math.PI / 2; stack2.scale.setScalar(2.6); pad.add(stack2); }

  // ======== ORBIT: THE TELESCOPE IN THE SHUTTLE'S BAY ========
  const space = mk(), [SX, , SZ] = SPACE;
  const foil = phMat("foil", 1, 1, "#ffffff"), solar = litMat("solar", 1.0);
  const bayG = new THREE.Group(); { const b = new Batch(); payloadBay(b, T(SX + 3, 0, SZ), 18);
    b.add(new THREE.BufferGeometry().setFromPoints([]), col("#ffffff"));
    // the orbiter's tail fin and engine pods at the aft end (-x)
    const W = col("#eef0f2");
    b.add(box(SX - 7.4, 3.0, SZ, 2.4, 6.0, 4.8), W);
    b.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(3.6, 0), new THREE.Vector2(1.4, 8.4), new THREE.Vector2(-0.4, 8.4)]), { depth: 0.5, bevelEnabled: false }).toNonIndexed().translate(-0.2, 0, -0.25).translate(SX - 9.2, 5.8, SZ), W);
    for (const s of [-1, 1]) b.add(cyl(1.1, 1.1, 4.2, 14).rotateZ(Math.PI / 2).translate(SX - 7.6, 4.2, SZ + s * 2.0), W);
    robotArm(b, V(SX + 9, 3.6, SZ - 2.6), V(SX + 2.5, 8.5, SZ - 6.0), V(SX - 1.4, 3.7, SZ - 3.9));
    // the platform the telescope stands on in the bay (aft end down, 2 m above the floor)
    b.add(cyl(2.4, 2.4, 0.3, 32).translate(SX, 1.85, SZ), col("#c8ccd2")); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; b.add(box(SX + Math.cos(a) * 1.7, 0.95, SZ + Math.sin(a) * 1.7, 0.25, 1.9, 0.25), col("#8a8e96")); }
    b.build(bayG); space.add(bayG); }
  const scopeG = new THREE.Group(); { const b = new Batch(); const door = telescope(b, foil, solar, true); b.build(scopeG);
    scopeG.rotation.z = Math.PI / 2; scopeG.position.set(...SCOPE); space.add(scopeG);
    scopeG.updateMatrixWorld(true); SPOTS.bay = door.clone().applyMatrix4(scopeG.matrixWorld); }
  SPOTS.foot = V(SX - 1.4, 3.7, SZ - 3.9);
  const box2 = new THREE.Group(); { const b = new Batch(); costar(b, T(0, -0.45, 0, 0), 1.8); b.build(box2); space.add(box2); }   // 1.8 m: fits the 1.9 m bay opening

  // ---- per-frame posing ----
  const all: Sets = { beach, inside, capitol: cap, yard, pad, space };
  root.userData.pose = (id: number, t: number) => {
    // the shuttle climbs from the pad, rolling out over the sea (-x) as it goes
    if (id === 1) { const { pos, tilt } = stackAt(t); stack.position.set(...pos); stack.rotation.set(0, Math.PI / 2, tilt, "ZYX"); }
    // the wall screen's stars: blurry from the start, swelling a little on "blurry"
    glow(screenStars, id === 3 ? 1.0 + 0.25 * Math.max(0, Math.min(1, (t - T_HALO) / 0.6)) : 1.0);
    // the polishing shop: the turntable turns, the arm sweeps, the mirror flashes on "perfectly"
    table.rotation.y = t * 0.9; polishArm.rotation.y = 0.5 * Math.sin(t * 1.3);
    const fl = id === 9 ? Math.max(0, 1 - Math.abs(t - T_SHINE - 0.25) / 0.35) : 0; glow(mirrorM2, 1.0 + 0.9 * fl); glow(mirrorM, 1.0);
    // orbit: the bay is there for the servicing shots, gone for the last one (the telescope alone over the Earth)
    bayG.visible = id !== 17;
    // the box of glasses: carried in on the robot arm (shot 13), slid out in 2009 (shot 15); hidden otherwise
    box2.visible = id === 13 || id === 15;
    if (box2.visible) { box2.position.copy(boxAt(id, t)); box2.rotation.set(0, 0, Math.PI / 2); }
  };
  void hash; void cyl;
  return all;
};
