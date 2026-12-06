// The places of "The Two Missing Digits", each built once into its own group, far apart in one scene and shown only
// in their own shots: a small-town Main Street on New Year's Eve; a supermarket car park; the interiors (a 1960s
// computer room, a 1999 office, a video store, a racetrack slot hall, a server room today); a suburban street (the
// station wagon by day, power lines at dusk); a financial-district street with a big board; an airport apron at dusk;
// a city street with a glass office. Poly Haven CC0 textures and models (assets.ts), our own low-poly props
// (props_online.ts, props_y2k.ts).
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, V } from "./geo";
import { m4 } from "./props";
import { hash, streets } from "./props_ny";
import { car01, modCity, leafTree, airliner } from "./props_wtc";
import { shopRow, payphone, newsBox, mailbox, house90, room, exchange, bigBoard, billboard, warehouse, glassOffice, shadeHex } from "./props_online";
import { T, tapeDrive, reel, console60, keypunch, linePrinter, wagon, cubicle, pole, wire, supermarket, trolley, trolleyLoad, airstairs, terminal,
  tapeWall, tapeRack, counter, slotMachine, serverRack } from "./props_y2k";
import { place, phMat, litMat, PH } from "./assets";
import { MAIN, MARKET, MFRAME, OFFICE, VIDEO, SLOTS, SERVER, SUBURB, WALLST, AIRPORT, SF, STAIR_X, shotSpan, FPS, walkAt, walkDir,
  T_SEPIA0, T_SEPIA1, T_FLICK0, T_FLICK1, T_DARK } from "./story";

export type Sets = Record<string, THREE.Group>;
type Mover = { g: THREE.Group; x: number; z0: number; v: number; ax: "x" | "z" };
/** world points the cast reads (the odometer on the wagon's dashboard, the street clock's face) */
export const SPOTS: Record<string, THREE.Vector3> = {};

/** a fresh (uncached) self-lit material whose brightness the pose can scale: glow(m, k) */
const glowMat = (hex: string) => { const m = new THREE.MeshBasicMaterial({ color: hex }); m.userData.base = m.color.clone(); return m; };
const glow = (m: THREE.MeshBasicMaterial, k: number) => m.color.copy(m.userData.base as THREE.Color).multiplyScalar(k);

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
  /** a street lamp of our own: a steel pole, an arm toward -x local, a head whose underside glows in `glow` */
  const streetLamp = (b: Batch, x: number, z: number, yaw: number, glow: THREE.Material, h = 6.2) => {
    const M = T(x, 0, z, yaw), st = col("#5a5e66");
    b.add(cyl(0.09, 0.07, h, 8).translate(0, h / 2, 0), st, M);
    b.add(box(0, h - 0.05, -0.7, 0.08, 0.08, 1.4), st, M);
    b.add(box(0, h - 0.12, -1.35, 0.36, 0.14, 0.6), col("#4a4e56"), M);
    b.add(box(0, h - 0.2, -1.35, 0.3, 0.03, 0.5), glow, M);
  };
  const lampGlow = unlit("#ffe2a8", 1.6), lampOff = unlit("#4a4640", 1);

  // ======== MAIN STREET, NEW YEAR'S EVE 1999 (night) ========
  const main = mk(), bm = new Batch(), [MX, , MZ] = MAIN;
  streets(bm, MX, MZ, 1000);
  bm.add(box(MX, 0.02, MZ + 25, 18, 0.04, 700, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const s of [-1, 1]) bm.add(box(MX + s * 12, 0.1, MZ + 25, 6, 0.2, 700, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 40; k++) bm.add(box(MX, 0.045, MZ - 300 + k * 16, 0.15, 0.01, 3), col("#e8d8a0"));
  shopRow(bm, MX + 15, MZ - 160, MZ + 260, 1, 3, [-6, 4]);
  shopRow(bm, MX - 15, MZ - 160, MZ + 260, -1, 7);
  modCity(bm, MX, MZ, 900, 3, (x) => Math.abs(x - MX) < 40, 8, 24);
  bm.add(box(MX, 0.05, MZ - 175, 60, 0.1, 30, 4), phMat("grass", 1, 1, "#6e9a4e"));
  for (let k = 0; k < 6; k++) leafTree(bm, MX - 18 + k * 7, MZ - 180 - hash(k, 3) * 8, 9 + 3 * hash(k, 4), "#5a8a3e", k);
  for (let k = 0; k < 10; k++) { const z = MZ - 150 + k * 32; streetLamp(bm, MX + 9.4, z, -Math.PI / 2, lampGlow); streetLamp(bm, MX - 9.4, z + 16, Math.PI / 2, lampGlow); }
  for (let k = 0; k < 24; k++) { // strings of party lights across the street
    const z = MZ - 60 + k * 6, a = V(MX + 9.2, 6.6, z), c = V(MX - 9.2, 6.6, z + 1.5);
    for (let j = 0; j <= 12; j++) { const u = j / 12, p = a.clone().lerp(c, u); p.y -= 0.9 * 4 * u * (1 - u); bm.add(box(p.x, p.y - 0.08, p.z, 0.12, 0.12, 0.12), unlit(["#ff5a4a", "#ffd04a", "#5ad87a", "#5aa8ff"][(j + k) % 4], 1.6)); }
  }
  { // the street clock on a little median island (no numbers: twelve tick marks); the hands are an effect card
    const cx = MX + 4.2, cz = MZ - 18, st = col("#2a3a32");
    bm.add(box(cx, 0.09, cz, 1.4, 0.18, 2.6, 2), phMat("pave", 1, 1, "#d2cec4"));
    bm.add(cyl(0.12, 0.1, 4.2, 10).translate(cx, 2.1, cz), st); bm.add(box(cx, 4.65, cz, 1.2, 1.2, 0.3), st);
    for (const s of [-1, 1]) { bm.add(cyl(0.5, 0.5, 0.04, 24).rotateX(Math.PI / 2).translate(cx, 4.65, cz + s * 0.17), unlit("#f8f0d8", 1.25)); for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; bm.add(box(cx + Math.sin(a) * 0.42, 4.65 + Math.cos(a) * 0.42, cz + s * 0.195, 0.03, k % 3 ? 0.04 : 0.09, 0.01).rotateZ(0), col("#1e1d22")); } }
    SPOTS.clock = V(cx, 4.65, cz + 0.2);
  }
  bm.build(main);
  // New Year's Eve: every upstairs window on Main Street stays lit (an emissive map on the brick facades)
  // (a clone per material: phMat caches materials and the San Francisco warehouses share this one by day)
  main.traverse((o) => { const mesh = o as THREE.Mesh, m = mesh.material as THREE.MeshLambertMaterial | undefined;
    if (m && !Array.isArray(m) && m.map && PH.tex.brickwin && m.map.image === PH.tex.brickwin.image && PH.tex.brickwinglow) {
      const n = m.clone(), e = PH.tex.brickwinglow.clone(); e.repeat.copy(m.map.repeat); e.offset.copy(m.map.offset); e.needsUpdate = true;
      n.emissiveMap = e; n.emissive = new THREE.Color(1, 1, 1); n.emissiveIntensity = 1.3; n.onBeforeCompile = m.onBeforeCompile; n.customProgramCacheKey = m.customProgramCacheKey; mesh.material = n; } });
  place("hydrant", main, MX + 9.7, 0.2, MZ - 22, 1.0, -Math.PI / 2);
  for (let k = 0; k < 3; k++) place("bench", main, MX + 14.2, 0.2, MZ - 40 - k * 30, 1.0, -Math.PI / 2);
  { const b = new Batch(); payphone(b, T(MX - 9.75, 0.2, MZ - 30, Math.PI / 2));
    newsBox(b, T(MX + 9.7, 0.2, MZ - 25.6, -Math.PI / 2), "#2a4a8a"); newsBox(b, T(MX + 9.7, 0.2, MZ - 26.3, -Math.PI / 2), "#e8c23a"); b.build(main); }
  for (let k = 0; k < 8; k++) addCar(main, MX + (k % 2 ? 7.7 : -7.7), MZ - 160 + k * 18 + hash(k, 2) * 6, 0, CARS[(k + 3) % 8], "z", 0, k % 2 ? Math.PI : 0); // parked far up the street

  // ======== THE SUPERMARKET CAR PARK ========
  const market = mk(), bk = new Batch(), [KX, , KZ] = MARKET;
  bk.add(box(KX, -0.5, KZ, 1200, 1, 1200, 6), phMat("grass", 1, 1, "#6e9a4e"));
  bk.add(box(KX, 0.02, KZ + 4, 120, 0.04, 70, 6), phMat("asphalt", 1, 1, "#5e6066"));
  supermarket(bk, T(KX, 0, KZ + 30), 70);
  for (const z of [-14, -2, 10]) for (let k = 0; k < 24; k++) { const x = KX - 34 + k * 3; if (Math.abs(x - KX - 0.5) < 3) continue; bk.add(box(x, 0.045, KZ + z, 0.12, 0.01, 5), col("#e8e6e0")); }
  for (let k = 0; k < 6; k++) streetLamp(bk, KX - 30 + k * 12, KZ - 8 + (k % 2) * 12, Math.PI / 2, lampOff, 8);
  bk.add(box(KX + 9, 0.6, KZ + 21, 4, 1.2, 0.08), col("#c8302a")); bk.add(box(KX + 9, 0.6, KZ + 22.6, 4, 1.2, 0.08), col("#c8302a")); // trolley corral
  for (let k = 0; k < 6; k++) trolley(bk, T(KX + 7.6 + k * 0.42, 0, KZ + 21.8, Math.PI / 2));
  for (let k = 0; k < 30; k++) leafTree(bk, KX - 70 + k * 5 + hash(k, 3) * 3, KZ - 34 - hash(k, 4) * 6, 7 + 3 * hash(k, 5), k % 2 ? "#4a7a3a" : "#5a8a3e", k);
  for (let k = 0; k < 10; k++) { house90(bk, T(KX - 90 + k * 20, 0, KZ - 60, Math.PI), ["#f2efe6", "#e8d8a0", "#b8c8d8"][k % 3], k, col("#2e3a4c"), false); }
  bk.build(market);
  { let n = 0; for (const z of [-14, -2, 10]) for (let k = 0; k < 24; k++) { const x = KX - 32.5 + k * 3; if (Math.abs(x - KX - 0.5) < 4 || hash(k, z) < 0.35) continue; addCar(market, x, KZ + z + (hash(k, 7) - 0.5) * 0.4, 0, CARS[(n++ + k) % 8], "z", 0, hash(k, z + 1) < 0.5 ? 0 : Math.PI); } }
  const cart = new THREE.Group(); { const b = new Batch(); trolley(b); trolleyLoad(b); b.build(cart); market.add(cart); }

  // ======== THE INTERIORS ========
  const inside = mk(), bi = new Batch();
  const ceilLight = (x: number, y: number, z: number, w = 1.2, d = 0.4) => bi.add(box(x, y, z, w, 0.04, d), unlit("#fff8ea", 1.3));
  // ---- the 1960s computer room ----
  const reels: { g: THREE.Group; dir: number; sp: number }[] = [];
  const lampA = glowMat("#fff2c8"), lampB = glowMat("#ffb04a");
  {
    const [X, , Z] = MFRAME;
    room(bi, X - 7, X + 7, Z - 5.5, Z + 5, 3.0, phMat("plaster", 1, 1, "#e2ddcc"), phMat("floortile", 1, 1, "#ffffff"), unlit("#e6e4dc", 1));
    bi.add(box(X, 0.5, Z + 4.98, 14, 1.0, 0.04), col("#8a98a8"));                              // a painted dado band
    for (let k = 0; k < 7; k++) {
      const c = tapeDrive(bi, T(X - 2.7 + k * 0.9, 0, Z + 4.55));
      c.forEach((p, i) => { const g = new THREE.Group(), b = new Batch(); reel(b); b.build(g); g.position.copy(p); inside.add(g); reels.push({ g, dir: i ? -1 : 1, sp: 1.6 + 0.9 * hash(k, i) }); });
    }
    linePrinter(bi, T(X - 5.4, 0, Z + 3.6));
    console60(bi, T(X - 5.6, 0, Z + 0.2, -Math.PI / 2), lampA, lampB);
    keypunch(bi, T(X + 3.7, 0, Z - 0.6, Math.PI / 2));
    keypunch(bi, T(X + 3.7, 0, Z - 4.2, Math.PI / 2));
    bi.add(box(X + 5.6, 0.5, Z + 3.4, 1.4, 1.0, 0.7), col("#c9ccd0")); bi.add(box(X + 5.6, 1.04, Z + 3.4, 1.2, 0.08, 0.5), col("#6a7e98")); // a card reader
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) ceilLight(X - 4.5 + k * 3, 2.97, Z - 2.5 + j * 4, 1.8, 0.5);
    bi.add(box(X + 6.97, 1.7, Z - 3.6, 0.04, 1.0, 1.4), col("#f2f0e6")); bi.add(box(X + 6.95, 1.7, Z - 3.6, 0.02, 0.8, 1.2), col("#c8d8e0")); // a flow chart pinned up (lines only)
    for (let k = 0; k < 4; k++) bi.add(box(X + 6.94, 1.95 - k * 0.18, Z - 3.6 + (k % 2 ? 0.2 : -0.2), 0.01, 0.06, 0.34), col("#5a6a7a"));
  }
  // ---- the 1999 office ----
  const screens: { m: THREE.MeshBasicMaterial; x: number; sep: THREE.Texture | undefined }[] = [];
  {
    const [X, , Z] = OFFICE;
    room(bi, X - 9, X + 9, Z - 5, Z + 5, 2.8, phMat("plaster", 1, 1, "#e6e2d8"), phMat("grass", 1, 1, "#7a8090"), unlit("#e2e0d8", 1));
    for (let k = 0; k < 8; k++) for (const s of [1]) { // one row of cubicles facing the aisle (the camera looks across it)
      const x = X - 7 + k * 2, m = new THREE.MeshBasicMaterial({ map: PH.tex.code ?? null, color: new THREE.Color(1.1, 1.1, 1.1) });
      cubicle(bi, T(x, 0, Z + s * 1.0, s > 0 ? 0 : Math.PI), m, k + (s > 0 ? 0 : 3), s > 0); // the near row is open desks (the camera looks across it)
      screens.push({ m, x, sep: (k + (s > 0 ? 0 : 1)) % 3 === 2 ? PH.tex.sepia1 : PH.tex.sepia0 }); // mostly the horse and buggy
    }
    for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) ceilLight(X - 7 + k * 3.5, 2.77, Z - 3 + j * 3, 1.2, 0.6);
    for (let k = 0; k < 6; k++) { bi.add(box(X - 7.5 + k * 3, 1.6, Z + 4.97, 1.6, 1.2, 0.04), col("#f2eee4")); bi.add(box(X - 7.5 + k * 3, 1.6, Z + 4.95, 1.4, 1.0, 0.02), unlit("#c8dcef", 1.05)); } // windows
    bi.add(box(X + 8.97, 1.6, Z + 3.0, 0.04, 0.9, 1.4), col("#f4f2ec")); bi.add(box(X + 8.95, 1.6, Z + 3.0, 0.02, 0.6, 1.0), col("#3a6ad8")); // a wall chart (shapes only)
    place("chair", inside, X + 6.2, 0, Z - 3.6, 1.0, 0.4);
  }
  // ---- the video store ----
  {
    const [X, , Z] = VIDEO;
    room(bi, X - 6, X + 6, Z - 5.5, Z + 4, 2.9, phMat("plaster", 1, 1, "#f0e8d4"), phMat("lino", 1, 1, "#c8c0b0"), unlit("#e8e4da", 1));
    tapeWall(bi, T(X, 0, Z + 3.65), 11.6);
    tapeWall(bi, T(X + 5.65, 0, Z - 0.6, Math.PI / 2), 8.6);
    for (let k = 0; k < 3; k++) tapeRack(bi, T(X + 0.6 + k * 1.7, 0, Z + 1.3), 3.2);
    counter(bi, T(X - 3.8, 0, Z - 0.9, -Math.PI / 2), 3.4);
    bi.add(box(X - 5.0, 1.1, Z - 0.9, 0.5, 2.2, 3.4), col("#8a6a4a")); bi.add(box(X - 4.74, 1.2, Z - 0.9, 0.02, 1.9, 3.2), phMat("tapes", 1, 0.9)); // the returns shelf behind the counter
    for (let k = 0; k < 4; k++) for (let j = 0; j < 2; j++) ceilLight(X - 4 + k * 2.8, 2.87, Z - 2.5 + j * 3.5, 1.4, 0.5);
    bi.add(box(X + 1.5, 1.4, Z - 5.47, 3.6, 2.2, 0.04), unlit("#2a3a5a", 1)); bi.add(box(X + 1.5, 1.4, Z - 5.45, 3.4, 2.0, 0.02), unlit("#1e2a44", 1)); // the dark shop window (night outside)
    SPOTS.printer = V(X - 3.8 + 0.12, 1.15, Z - 0.9 - 0.32);
  }
  // ---- the slot hall ----
  const slotScr: { m: THREE.MeshBasicMaterial; top: THREE.MeshBasicMaterial; base: THREE.Color; x: number }[] = [];
  {
    const [X, , Z] = SLOTS;
    room(bi, X - 11, X + 11, Z - 6, Z + 6, 3.2, phMat("plaster", 1, 1, "#4a2a3a"), phMat("carpet", 1, 1, "#ffffff"), unlit("#2a1e2a", 1));
    for (let k = 0; k < 26; k++) for (const s of [1, -1]) {
      const x = X - 9.6 + k * 0.76, m = new THREE.MeshBasicMaterial({ map: PH.tex.slot ?? null, color: new THREE.Color(1.15, 1.15, 1.15) }), top = new THREE.MeshBasicMaterial({ color: new THREE.Color(["#ff6a4a", "#ffd04a", "#5ad8ff", "#ff5ab8"][(k + (s > 0 ? 0 : 2)) % 4]).multiplyScalar(1.3) });
      slotMachine(bi, T(x, 0, Z + s * 1.45, s > 0 ? 0 : Math.PI), m, top);
      slotScr.push({ m, top, base: top.color.clone(), x });
    }
    for (let k = 0; k < 10; k++) for (const s of [1, -1]) { const x = X - 9 + k * 2; bi.add(box(x, 0.75, Z + s * 4.6, 0.66, 1.5, 0.6), col("#2a2a34")); bi.add(box(x, 1.72, Z + s * 4.6, 0.62, 0.36, 0.5), unlit(["#ff6a4a", "#5ad8ff"][k % 2], 1.2)); }
    for (let k = 0; k < 8; k++) bi.add(cyl(0.35, 0.35, 0.05, 16).translate(X - 9 + k * 2.6, 3.15, Z), unlit("#ffe0a0", 1.4)); // ceiling spots
    bi.add(box(X, 3.17, Z, 22, 0.02, 0.4), unlit("#d8a83a", 1.1));
  }
  // ---- the server room today ----
  const leds = [glowMat("#5ad8ff"), glowMat("#5aff8a"), glowMat("#7ae0ff"), glowMat("#ffb04a")];
  {
    const [X, , Z] = SERVER;
    room(bi, X - 3.2, X + 3.2, Z - 8, Z + 7.2, 3.0, phMat("plaster", 1, 1, "#c8ccd4"), phMat("floortile", 1, 1, "#e8ecf2"), unlit("#cfd4dc", 1));
    for (let k = 0; k < 18; k++) for (const s of [1, -1]) serverRack(bi, T(X + s * 1.45, 0, Z - 4.8 + k * 0.62, s > 0 ? Math.PI / 2 : -Math.PI / 2), leds, k * 2 + (s > 0 ? 0 : 1));
    for (let k = 0; k < 5; k++) bi.add(box(X, 2.97, Z - 6 + k * 3, 0.5, 0.04, 1.8), unlit("#eef4ff", 1.25));
    for (const s of [1, -1]) bi.add(box(X + s * 1.45, 2.4, Z + 0.6, 0.4, 0.06, 11.6), col("#8a8e94")); // cable trays
    bi.add(box(X, 1.5, Z + 7.16, 0.6, 0.75, 0.01), litMat("calendar", 1.0)); // the wall calendar
    SPOTS.calendar = V(X, 1.5, Z + 7.14);
  }
  bi.build(inside);

  // ======== THE SUBURBAN STREET ========
  const suburb = mk(), bs = new Batch(), [UX, , UZ] = SUBURB;
  const glass = new THREE.MeshBasicMaterial({ color: new THREE.Color("#2e3a4c") });
  const subLamp = glowMat("#ffe2a8");
  bs.add(box(UX, 0.02, UZ - 1, 600, 0.04, 8, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const z of [4.1, -6.1]) bs.add(box(UX, 0.08, UZ + z, 600, 0.16, 2, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (const z of [9.6, -11.6]) bs.add(box(UX, 0.05, UZ + z, 600, 0.1, 9, 4), phMat("grass", 1, 1, "#6e9a4e"));
  bs.add(box(UX, 0.04, UZ + 3.0, 600, 0.08, 0.2), col("#d8d4cc")); bs.add(box(UX, 0.04, UZ - 5.0, 600, 0.08, 0.2), col("#d8d4cc"));
  const HC = ["#f2efe6", "#e8d8a0", "#b8c8d8", "#c8d0b0", "#e8d0b8", "#d0d0d4", "#f2e6c8"];
  for (let k = 0; k < 14; k++) {
    const x = UX - 118 + k * 20;
    house90(bs, T(x, 0, UZ + 18), HC[k % 7], k, glass);
    bs.add(box(x + 8.2, 0.06, UZ + 9.6, 3.2, 0.12, 9, 3), phMat("concrete", 1, 1, "#b8b4ac"));
    bs.add(box(x, 0.07, UZ + 8.6, 1.2, 0.14, 8.4, 3), phMat("pave", 1, 1, "#c8c4bc"));
    for (let j = 0; j < 4; j++) if (Math.abs(x - 1.6 + j * 5 - (UX + 68)) > 8) mailbox(bs, T(x - 1.6 + j * 5, 0, UZ + 2.6), ["#3a3c42", "#2a4a2a", "#5a2a2a", "#e8e4dc", "#2a3a5a"][(k * 4 + j) % 5], (k + j) % 3 !== 1);
    leafTree(bs, x - 6.5, UZ + 11 + hash(k, 2) * 2, 7 + 3 * hash(k, 3), "#5a8a3e", k);
    house90(bs, T(x + 10, 0, UZ - 24, Math.PI), HC[(k + 3) % 7], k + 5, glass);
    mailbox(bs, T(x + 11.6, 0, UZ - 4.6, Math.PI), ["#3a3c42", "#e8e4dc", "#2a3a5a"][k % 3], false);
    if (k % 2) leafTree(bs, x + 3, UZ - 15, 8, "#5a8a3e", k + 9);
  }
  for (const [z, d] of [[50, 72], [-53, 74]]) bs.add(box(UX, 0.04, UZ + z, 600, 0.08, d, 4), phMat("grass", 1, 1, "#5e8a44"));
  for (const z of [26, -32]) bs.add(box(UX, 0.9, UZ + z, 600, 1.8, 0.08, 3), phMat("wood", 1, 1, "#8a6a48"));
  for (const z of [28, -34]) bs.add(box(UX, 1.7, UZ + z, 600, 3.4, 1.4, 4), col("#46703a"));
  for (let k = 0; k < 50; k++) leafTree(bs, UX - 300 + k * 12 + hash(k, 5) * 6, UZ + 40 + hash(k, 6) * 20, 10 + 5 * hash(k, 7), k % 3 ? "#4a7a3a" : "#5a8a3e", k);
  { // the power lines along the far pavement and the street lamps along the near one
    let prev: THREE.Vector3[] | null = null;
    for (let k = 0; k < 10; k++) { const px = UX - 104 + k * 30, p = pole(bs, px, UZ + 5.7, 9.5, 0.04 * (hash(k, 2) - 0.5)); if (prev && !(px - 30 < UX + 29.6 && px > UX + 29.6)) for (let i = 0; i < 3; i++) wire(bs, prev[i], p[i], 0.75); prev = p; } // no span across the wagon's windscreen (shot 4)
    for (let k = 0; k < 14; k++) streetLamp(bs, UX - 95.5 + k * 20, UZ + 5.4, 0, subLamp, 5.6); // one just ahead of the couple in shot 6
  }
  SPOTS.odometer = wagon(bs, T(UX + 29.6, 0.12, UZ + 9.4));
  bs.build(suburb);
  for (let k = 0; k < 4; k++) addCar(suburb, UX - 100 + k * 70, UZ + 1.2, 0, CARS[(k + 1) % 8], "x", 0, Math.PI / 2);

  // ======== THE FINANCIAL DISTRICT, DECEMBER 1999 ========
  const wallst = mk(), bw = new Batch(), [WX, , WZ] = WALLST;
  bw.add(box(WX, 0.02, WZ - 40, 10, 0.04, 260, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bw.add(box(WX + s * 6.5, 0.1, WZ - 40, 3, 0.2, 260, 3), phMat("granite", 1, 1, "#c8c2b6"));
  exchange(bw, T(WX + 8 + 0.01, 0.2, WZ - 30, Math.PI / 2), 30);
  for (const [z0, z1] of [[-170, -48], [-12, 80]] as [number, number][]) for (let z = z0; z < z1; z += 24) { const h = 40 + 50 * hash(z, 3); bw.add(box(WX + 18, h / 2, WZ + z + 12, 20, h, 23.8, 16), phMat(z % 48 ? "win" : "modern", 1, 1, ["#d8cfc0", "#c8c0b0", "#b8b4ac"][Math.abs(z) % 3])); }
  for (let z = -170; z < 80; z += 22) { const h = 36 + 60 * hash(z, 5); bw.add(box(WX - 18, h / 2, WZ + z + 11, 20, h, 21.8, 16), phMat(z % 44 ? "win" : "modern", 1, 1, ["#c8c0b0", "#d8d0c4", "#b0aca4"][Math.abs(z) % 3])); }
  bw.add(box(WX, 30, WZ - 105, 50, 60, 20, 16), phMat("win", 1, 1, "#cfc6b4"));
  bigBoard(bw, T(WX, 32, WZ - 94.8, Math.PI), 30, 14);
  for (let k = 0; k < 6; k++) { const x = WX + (k % 2 ? 5.2 : -5.2), z = WZ - 70 + k * 18; for (let j = 0; j < 7; j++) { const a = (j / 7) * Math.PI * 2; bw.add(cyl(0.12, 0.12, 0.1, 6).translate(x + Math.cos(a) * 0.32 * (k % 2 ? -1 : 1) * 0.2, 3.6 + Math.sin(a) * 0.32, z + Math.cos(a) * 0.32), col("#2a6a3a")); } bw.add(box(x, 3.3, z, 0.06, 0.3, 0.2), col("#c8302a")); } // holiday wreaths on the lamp posts
  bw.build(wallst);
  for (let k = 0; k < 6; k++) place("lamp1", wallst, WX + (k % 2 ? 5.2 : -5.2), 0.2, WZ - 70 + k * 18, 1.3, k % 2 ? -Math.PI / 2 : Math.PI / 2);

  // ======== THE AIRPORT APRON AT DUSK ========
  const airport = mk(), ba = new Batch(), [AX, , AZ] = AIRPORT;
  ba.add(box(AX, -0.5, AZ, 3000, 1, 3000, 6), phMat("grass", 1, 1, "#7a8a5a"));
  ba.add(box(AX + 20, 0.02, AZ + 40, 260, 0.04, 220, 8), phMat("concrete", 1, 1, "#98a0aa")); // cool grey concrete (not orange dirt at dusk)
  for (let k = 0; k < 30; k++) ba.add(box(AX - 60 + k * 6, 0.045, AZ - 8, 3, 0.01, 0.18), col("#e8c23a"));             // taxi line
  ba.add(box(AX + 5.9 - 2.6, 0.045, AZ, 0.18, 0.01, 60), col("#e8c23a"));
  airliner(ba, T(AX + 5.9, 4.6, AZ + 14, Math.PI));
  { // landing gear (the airliner model has none) and the open front door at the top of the stairs
    const g = col("#3a3e46"), w = col("#1e1d22"), M = T(AX + 5.9, 0, AZ + 14, Math.PI);
    for (const [x, z] of [[0, 17], [-3.4, -1], [3.4, -1]]) { ba.add(cyl(0.16, 0.16, 2.6, 8).translate(x, 2.3, z), g, M); for (const dx of [-0.35, 0.35]) ba.add(cyl(0.55, 0.55, 0.4, 14).rotateZ(Math.PI / 2).translate(x + dx, 0.55, z), w, M); }
    ba.add(box(AX + 5.9 - 2.47, 5.0, AZ, 0.08, 1.9, 0.95), col("#2a3040"));
    ba.add(box(AX + 5.9 - 2.5, 5.0, AZ + 0.9, 0.1, 1.9, 0.9), col("#e8eaec"));                                          // the door, swung open
  }
  airstairs(ba, T(STAIR_X, 0, AZ, Math.PI / 2), 24);
  terminal(ba, T(AX + 20, 0, AZ + 150), 220);
  airliner(ba, T(AX - 70, 4.6, AZ + 90, Math.PI * 0.85));
  for (let k = 0; k < 40; k++) ba.add(cyl(0.12, 0.12, 0.3, 6).translate(AX - 120 + k * 8, 0.15, AZ - 40), unlit(k % 2 ? "#5aa8ff" : "#ffd04a", 1.6)); // runway-edge lights
  ba.add(box(AX - 16, 0.6, AZ + 6, 2.4, 1.2, 4), col("#e8b82a")); ba.add(box(AX - 16, 1.5, AZ + 7.2, 2.2, 0.8, 1.4), col("#3a4a5a")); // a baggage tug
  for (let k = 0; k < 3; k++) ba.add(box(AX - 16, 0.7, AZ + 10 + k * 3.4, 1.8, 1.0, 2.8), col("#9aa0a8"));
  for (let k = 0; k < 6; k++) { // traffic cones: orange, a white reflective band, a dark square foot
    const cx = AX - 9 + k * 1.2, cz = AZ - 3.6;
    ba.add(cyl(0.19, 0.04, 0.62, 12).translate(cx, 0.35, cz), col("#f07a22"));
    ba.add(cyl(0.135, 0.105, 0.11, 12).translate(cx, 0.4, cz), col("#f4f2ec"));
    ba.add(box(cx, 0.025, cz, 0.46, 0.05, 0.46), col("#2a2a2e"));
  }
  ba.build(airport);

  // ======== THE CITY STREET WITH THE GLASS OFFICE ========
  const sf = mk(), bf = new Batch(), [FX, , FZ] = SF;
  bf.add(box(FX, 0.02, FZ + 100, 16, 0.04, 600, 6), phMat("asphalt", 1, 1, "#5a5c62"));
  for (const s of [-1, 1]) bf.add(box(FX + s * 10.5, 0.1, FZ + 100, 5, 0.2, 600, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 20; k++) bf.add(box(FX, 0.045, FZ - 150 + k * 24, 0.15, 0.01, 4), col("#e8d8a0"));
  const WT = ["#a85a44", "#b8785a", "#8a4a3a", "#c8a07a", "#9a6a52"];
  for (let k = 0; k < 14; k++) { const z0 = FZ - 140 + k * 22; if (z0 > FZ + 160 && z0 < FZ + 240) continue; warehouse(bf, FX + 13, z0, z0 + 22, 1, 14 + 6 * hash(k, 3), WT[k % 5]); }
  for (let k = 0; k < 18; k++) { const z0 = FZ - 140 + k * 22; warehouse(bf, FX - 13, z0, z0 + 22, -1, 12 + 8 * hash(k, 4), WT[(k + 2) % 5]); }
  glassOffice(bf, FX + 13, FZ + 168, FZ + 236, 1, 60, false);
  for (let k = 0; k < 7; k++) billboard(bf, T(FX - 18, 18, FZ - 120 + k * 46, -Math.PI / 2 + (k % 2 ? 0.25 : -0.25)), (["bill0", "bill1", "bill2"] as const)[k % 3], 12, 6, 6);
  for (let k = 0; k < 5; k++) billboard(bf, T(FX + 19, 20, FZ - 100 + k * 44, Math.PI / 2 + (k % 2 ? -0.25 : 0.25)), (["bill2", "bill0", "bill1"] as const)[k % 3], 12, 6, 6);
  modCity(bf, FX, FZ + 100, 900, 9, (x) => Math.abs(x - FX) < 70, 20, 90);
  bf.build(sf);
  for (let k = 0; k < 12; k++) { const z = FZ - 100 + k * 30; if ((z < FZ - 30 || z > FZ + 95) && (z < FZ + 140 || z > FZ + 215)) place("lamp1", sf, FX + 8.6, 0.2, z, 1.35, -Math.PI / 2); }
  for (let k = 0; k < 12; k++) place("lamp1", sf, FX - 8.6, 0.2, FZ - 85 + k * 30, 1.35, Math.PI / 2);
  for (let k = 0; k < 10; k++) addCar(sf, FX + (k % 2 ? 3.6 : -3.6), FZ - 120 + k * 40, k % 2 ? -6 : 5, CARS[(k + 2) % 8]);

  // ---- per-frame posing ----
  const all: Sets = { main, market, inside, suburb, wallst, airport, sf };
  const sepiaAt = (x: number) => T_SEPIA0 + (T_SEPIA1 - T_SEPIA0) * Math.max(0, Math.min(1, (OFFICE[0] + 8 - x) / 16)); // the wave runs along the aisle toward -x
  root.userData.pose = (id: number, t: number) => {
    for (const m of movers) if (m.v !== 0) {
      const d = m.v * (t - shotSpan(id)[0] / FPS);
      if (m.ax === "z") m.g.position.z = m.z0 + d; else m.g.position.x = m.x + d;
    }
    // the tape reels turn in jerks (start, run, pause) as the drives read
    for (const r of reels) { const ph = (t * 0.7 + r.sp) % 2, run = ph < 1.3 ? ph : 1.3; r.g.rotation.z = r.dir * (Math.floor(t * 0.7 + r.sp) * 1.3 + run) * r.sp * 2.2; }
    const blink = Math.floor(t * 3) % 2 === 0; glow(lampA, blink ? 1.4 : 0.35); glow(lampB, blink ? 0.35 : 1.4);
    for (const s of screens) { const m = t >= sepiaAt(s.x) ? s.sep ?? null : PH.tex.code ?? null; if (s.m.map !== m) { s.m.map = m; s.m.needsUpdate = true; } }
    // dusk: lamps and windows flicker on "power grids ... backwards"
    const fl = id === 6 && t > T_FLICK0 && t < T_FLICK1 && [0, 1, 0, 0, 1, 0, 1, 1, 0, 1][Math.floor((t - T_FLICK0) * 9) % 10] === 1;
    glow(subLamp, id === 6 ? (fl ? 0.2 : 1.6) : 0.55);
    const gm = id === 6 && !fl ? PH.tex.duskwin ?? null : null;
    if (glass.map !== gm) { glass.map = gm; glass.needsUpdate = true; }
    glass.color.set(id === 6 ? (fl ? "#1a1e28" : "#ffffff") : "#2e3a4c"); if (id === 6 && !fl) glass.color.multiplyScalar(1.25);
    // the family's trolley rolls ahead of the mother
    if (id === 8) { const P = walkAt(8, t), d = walkDir(8); cart.position.set(P[0] + d[0] * 0.98, 0.04, P[2] + d[1] * 0.98); cart.rotation.y = Math.atan2(-d[0], -d[1]); }
    // the slot machines go dark in a wave (far end first)
    for (const s of slotScr) { const off = t >= T_DARK + 0.5 * Math.max(0, Math.min(1, (s.x - (SLOTS[0] - 10)) / 20)); s.m.color.setScalar(off ? 0.06 : 1.15); s.top.color.copy(s.base).multiplyScalar(off ? 0.1 : 1.0); }
    // the server LEDs blink at their own rates
    leds.forEach((m, i) => glow(m, Math.floor(t * (2 + i * 1.3)) % 3 === 0 ? 0.3 : 1.6));
  };
  void unlit; void V; void shadeHex; void litMat;
  return all;
};
