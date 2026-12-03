// The places of "The Tower Built in 410 Days", each built once into its own group, far apart in one scene and shown
// only in their own shots: a 1929 Midtown avenue with towers racing up and the Chrysler Building at its end; the
// Chrysler crown from inside (spire sections) and outside (the spire rising); the empty lot at Fifth and 34th behind
// its hoarding; the frame at 250 m; the street at the site with a steel truck and a derrick; a neighbouring roof facing
// the climbing frame; Fifth Avenue at the foot of the finished tower; the 86th-floor deck under the moored airship; an
// empty office corridor; an office floor at night; a lunch beam on another tower with the Empire State far away.
// Poly Haven CC0 textures and models (assets.ts) and procedural 1930s facades throughout.
import * as THREE from "three";
import { Batch, box, cyl, col, unlit, metal } from "./geo";
import { m4 } from "./props";
import { hash, city, streets, nyBuilding, waterTank, empireState, esbDeck, chrysler, chryslerCrown, car, truck, hoarding, airship, iBeam, column, derrick,
  frameShell, steelFrame, walls, STEEL, LIME, ESB_DECK, ESB_TIP } from "./props_ny";
import { place, phMat, litMat } from "./assets";
import { AVENUE, CROWN, LOT, FRAME, SITE, ROOF, BASE, DECK, CORR, NIGHTF, RCA, ESB_AT, CHRYSLER_AT, spireAt, floorsAt, liftAt, shotSpan, FPS, walkAt } from "./story";

export type Sets = Record<string, THREE.Group>;
const near = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.abs(x - cx) < rx && Math.abs(z - cz) < rz;
/** a moving car: its own group, posed along z each frame (speed v m/s, from z0) */
type Mover = { g: THREE.Group; x: number; z0: number; v: number; shots: number[]; ax: "x" | "z" };

export const buildSets = (root: THREE.Object3D): Sets => {
  const mk = () => { const g = new THREE.Group(); root.add(g); return g; };
  const movers: Mover[] = [];
  /** ax "z": drives along z (from z0); ax "x": drives along x (from x), turned a quarter */
  const addCar = (parent: THREE.Group, x: number, z0: number, v: number, c: string, era: number, shots: number[], ax: "x" | "z" = "z", y = 0) => {
    const yaw = ax === "z" ? (v < 0 ? Math.PI : 0) : (v < 0 ? -Math.PI / 2 : Math.PI / 2);
    const g = new THREE.Group(), b = new Batch(); car(b, m4(0, 0, 0, yaw), c, era); b.build(g); parent.add(g); g.position.set(x, y, z0); movers.push({ g, x, z0, v, shots, ax });
    return g;
  };
  const CARC = ["#2a3a5a", "#5a2a2a", "#1e1d22", "#3a4a3a", "#6a5a3a", "#2a2a30"];
  // ======== 1929: A MIDTOWN AVENUE (along z), TOWERS RACING UP, THE CHRYSLER AT THE END ========
  const avenue = mk(), ba = new Batch(), [AX, , AZ] = AVENUE;
  streets(ba, AX, AZ + 400, 900);
  ba.add(box(AX, 0.02, AZ + 400, 18, 0.04, 1800, 6), phMat("asphalt", 1, 1, "#5e6066"));
  for (const s of [-1, 1]) ba.add(box(AX + s * 12, 0.1, AZ + 400, 6, 0.2, 1800, 3), phMat("pave", 1, 1, "#d2cec4"));
  for (let k = 0; k < 40; k++) for (const s of [-1, 1]) { // the avenue's walls of buildings
    const z = AZ - 60 + k * 26, i = k * 2 + (s > 0 ? 1 : 0), h = 26 + 70 * hash(i, 31) ** 2 + (k % 7 === 3 ? 90 : 0);
    if (s < 0 && Math.abs(z - CHRYSLER_AT[2]) < 50) continue;
    if (s > 0 && Math.abs(z - ESB_AT.avenue[2]) < 72) continue;
    const hh2 = s > 0 && z > 120 && z < 480 ? Math.min(h, 52) : h; // keep the sightline from the west sidewalk to the tower clear
    nyBuilding(ba, AX + s * 28, z, 22, 24, hh2, i + 3, hh2 > 110 && hash(i, 32) < 0.6);
  }
  city(ba, AX, AZ + 400, 1400, 1, (x, z) => Math.abs(x - AX) < 46 || near(x, z, CHRYSLER_AT[0], CHRYSLER_AT[2], 50, 50) || near(x, z, ESB_AT.avenue[0], ESB_AT.avenue[2], 75, 45), 20, 120, 0.3);
  chrysler(ba, CHRYSLER_AT[0], CHRYSLER_AT[2], false);
  const avSpire = new THREE.Group(); { const sb = new Batch(); sb.add(new THREE.ConeGeometry(2.2, 37, 8).toNonIndexed().translate(CHRYSLER_AT[0], 236 + 42 + 18.5, CHRYSLER_AT[2]), metal("#bcc2ca", "#8a8a8a", 70)); sb.build(avSpire); avenue.add(avSpire); }
  for (let k = 0; k < 10; k++) { const z = AZ - 20 + k * 30; ba.add(box(AX + (k % 2 ? 14.4 : -14.4), 0.6, z, 0.2, 1.2, 0.2), col("#2a2a30")); }
  ba.build(avenue);
  for (let k = 0; k < 12; k++) place("lamp1", avenue, AX + (k % 2 ? 14.6 : -14.6), 0.2, AZ - 30 + k * 32, 1.35, k % 2 ? -Math.PI / 2 : Math.PI / 2);
  for (let k = 0; k < 3; k++) place("hydrant", avenue, AX + 14.2, 0.2, AZ + 18 + k * 120, 1.0, Math.PI / 2);
  const aveCars: THREE.Group[][] = [[], [], [], []];
  [29, 45, 55, 65].forEach((era, e) => { for (let k = 0; k < 9; k++) aveCars[e].push(addCar(avenue, AX + (k % 2 ? 4.5 : -4.5), AZ - 80 + k * 70 + 13 * e, k % 2 ? -7 - 2 * hash(k, 1) : 8 + 2 * hash(k, 2), CARC[(k + e) % 6], era, [1, 4, 10, 16])); });
  const esbAv = new THREE.Group(); { const eb = new Batch(); empireState(eb, ESB_AT.avenue[0], ESB_AT.avenue[2], "day"); eb.build(esbAv); } avenue.add(esbAv);
  // ======== THE CHRYSLER CROWN AT 240 m: INSIDE (spire sections) AND OUTSIDE (the spire rising) ========
  const crown = mk(), bc = new Batch(), [CX, CY, CZ] = CROWN;
  const crownOut = new THREE.Group(); { const bx = new Batch(); chrysler(bx, CX, CZ, false, CY - 236.45); bx.build(crownOut); crown.add(crownOut); } // the tower and crown outside (hidden from inside)
  bc.add(box(CX, CY - 0.15, CZ, 29.6, 0.3, 29.6, 3), phMat("concrete", 1, 1, "#b8b4ac"));
  for (let k = 0; k < 4; k++) { const a = (k * Math.PI) / 2; for (const s of [-1, 1]) bc.add(box(CX + Math.cos(a) * 9 + Math.sin(a) * s * 6, CY + 10, CZ + Math.sin(a) * 9 - Math.cos(a) * s * 6, 0.5, 20, 0.5), col(STEEL)); }
  for (let y = 4; y < 22; y += 6) for (const s of [-1, 1]) { bc.add(box(CX, CY + y, CZ + s * 9, 18, 0.4, 0.4), col(STEEL)); if (s > 0) bc.add(box(CX + s * 9, CY + y, CZ, 0.4, 0.4, 18), col(STEEL)); }
  bc.add(box(CX, CY + 21, CZ, 3.2, 42, 3.2, 0), phMat("girder", 1 / 8, 1 / 8, "#ffffff")); // the hoisting shaft up the middle
  { const shell = phMat("rust", 1, 1, "#9a9ea6"), glow = unlit("#fff1d2", 1.25);
    [[12.5, 0, 7], [10.2, 7, 14], [8.0, 14, 21]].forEach(([hw, y0, y1], lv) => { // the crown from inside: three terraces, stepping in
      for (const s of [-1, 1]) { bc.add(box(CX, CY + (y0 + y1) / 2, CZ + s * hw, 2 * hw, y1 - y0, 0.3, 3), shell); bc.add(box(CX + s * hw, CY + (y0 + y1) / 2, CZ, 0.3, y1 - y0, 2 * hw, 3), shell); }
      const nextHw = [10.2, 8.0, 3.0][lv]; // the ledge where the next terrace steps in
      for (const s of [-1, 1]) { bc.add(box(CX, CY + y1 - 0.45, CZ + s * (nextHw + 0.15), 2 * nextHw + 0.6, 1.2, 0.3), col(STEEL)); bc.add(box(CX + s * (nextHw + 0.15), CY + y1 - 0.45, CZ, 0.3, 1.2, 2 * nextHw + 0.6), col(STEEL)); } // ring beam under the ledge's inner edge
      for (const s of [-1, 1]) { bc.add(box(CX, CY + y1, CZ + s * (hw + nextHw) / 2, 2 * hw, 0.3, hw - nextHw), shell); bc.add(box(CX + s * (hw + nextHw) / 2, CY + y1, CZ, hw - nextHw, 0.3, 2 * hw), shell); }
      for (let k = -3; k <= 3; k++) { const x = k * (hw / 4); if (Math.abs(x) > hw - 1) continue;
        for (const s of [-1, 1]) { bc.add(box(CX + x, CY + y0 + 3.6, CZ + s * (hw - 0.2), 0.7, 2.6, 0.06), glow); bc.add(box(CX + s * (hw - 0.2), CY + y0 + 3.6, CZ + x, 0.06, 2.6, 0.7), glow); } }
    }); }
  for (let k = 0; k < 3; k++) { // spire sections waiting on timber cribbing along the back wall
    const z = CZ + 5.5, x = CX - 6 + k * 6, L = 4.2 - k * 0.6, r0 = 0.62 - k * 0.12;
    for (const s of [-1, 1]) bc.add(box(x + s * 1.3, CY + 0.25, z, 0.3, 0.5, 1.6), col("#8a6a48"));
    bc.add(cyl(r0 * 0.75, r0, L, 8).rotateZ(Math.PI / 2).translate(x, CY + 0.5 + r0, z), metal("#bcc2ca", "#8a8a8a", 70));
  }
  for (const [dx, dz] of [[-10, -9], [10, -9]]) bc.add(box(CX + dx, CY + 1.0, CZ + dz, 1.0, 2.0, 1.0), col("#6a5a48"));
  { const cb = new Batch(); city(cb, CX, CZ, 1600, 2, (x, z) => near(x, z, CX, CZ, 40, 40), 30, 140, 0.25); streets(cb, CX, CZ, 1600); cb.build(crown, false); }
  bc.build(crown);
  const spire = new THREE.Group(), bsp = new Batch();
  bsp.add(new THREE.ConeGeometry(2.2, 37, 8).toNonIndexed().translate(0, 18.5, 0), metal("#bcc2ca", "#8a8a8a", 70));
  bsp.build(spire); spire.position.set(CX, CY + 42, CZ); crown.add(spire);
  // ======== MARCH 1930: THE EMPTY LOT AT FIFTH AND 34TH ========
  const lot = mk(), bl = new Batch(), [LX, , LZ] = LOT;
  streets(bl, LX, LZ, 900);
  bl.add(box(LX, 0.1, LZ + 40, 120, 0.2, 64, 4), phMat("debris", 1, 1, "#d4bf98"));
  bl.add(box(LX, 0.085, LZ - 6, 300, 0.17, 16, 6), phMat("asphalt", 1, 1, "#5e6066"));
  bl.add(box(LX, 0.1, LZ + 4, 300, 0.2, 5, 3), phMat("pave", 1, 1, "#d2cec4"));
  hoarding(bl, LX - 60, LX + 60, LZ + 7, 3.2, LX - 1.7, LX + 1.7);
  for (let k = 0; k < 9; k++) bl.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2).toNonIndexed().scale(1.6 + hash(k, 4) * 2.2, 0.6 + hash(k, 2) * 0.9, 1.4 + hash(k, 5) * 1.6)
    .translate(LX - 40 + k * 10 + hash(k, 1) * 4, 0.15, LZ + 28 + hash(k, 3) * 20), phMat("debris", 1, 1, "#7e6e58"));
  for (let k = 0; k < 10; k++) { const sx = LX - 30 + k * 6, sz = LZ + 27 + (k % 2) * 3; bl.add(box(sx, 0.6, sz, 0.1, 0.8, 0.1), col("#e8e4da")); bl.add(box(sx, 0.98, sz, 0.14, 0.1, 0.14), col("#d8443a")); } // survey stakes, red tops
  city(bl, LX, LZ, 1200, 3, (x, z) => near(x, z, LX, LZ + 30, 80, 50) || Math.abs(z - LZ + 6) < 14, 18, 110, 0.15);
  bl.build(lot);
  for (let k = 0; k < 4; k++) place("lamp1", lot, LX - 30 + k * 20, 0.2, LZ + 1.9, 1.35, 0);
  place("barrel", lot, LX + 6, 0.2, LZ + 5.6, 1.0, 0); place("crate", lot, LX + 7.2, 0.2, LZ + 5.4, 1.2, 0.3); place("cement", lot, LX - 8, 0.2, LZ + 5.5, 1.2, 0.2);
  for (let k = 0; k < 4; k++) addCar(lot, LX - 120 + k * 70, LZ - 6 + (k % 2 ? 3 : -3), 0, CARC[(k + 2) % 6], 29, [], "x", 0.17);
  // ======== THE FRAME AT 250 m: COLUMNS, THE EDGE BEAM, THE DROP ========
  const frame = mk(), bf = new Batch(), [FX, FY, FZ] = FRAME;
  const fM = m4(FX, FY, FZ);
  for (let gx = -4; gx <= 4; gx++) for (let gz = 0; gz <= 4; gz++) {
    const x = gx * 6, z = 1.2 + gz * 6;
    column(bf, fM, x, z, -7.6, gz === 4 || Math.abs(gx) === 4 ? 3.8 : 1.2 + 0.3 * (gx & 1));
  }
  for (let gz = 0; gz <= 4; gz++) for (const y of [0, -3.8, -7.6]) iBeam(bf, new THREE.Matrix4().multiplyMatrices(fM, m4(-24, y, 1.2 + gz * 6 - (gz === 0 ? 1.2 : 0))), 48);
  for (let gx = -4; gx <= 4; gx++) for (const y of [-3.8, -7.6]) iBeam(bf, new THREE.Matrix4().multiplyMatrices(fM, m4(gx * 6, y, 25.2, Math.PI / 2)), 25);
  frameShell(bf, FX, FZ + 13, 48, 26, 0, FY - 7.6, FY - 30);
  bf.add(box(FX - 8, FY - 7.45, FZ + 8, 6, 0.3, 4), phMat("wood", 1, 1, "#a88a68")); // a plank stage below
  { const cb = new Batch(); streets(cb, FX, FZ, 2400); city(cb, FX, FZ, 2400, 4, (x, z) => near(x, z, FX, FZ + 13, 70, 50), 20, 130, 0.2); chrysler(cb, FX + 420, FZ - 900); cb.build(frame, false); }
  bf.build(frame);
  place("toolbox", frame, FX + 3.3, FY - 0.04, FZ + 7.4, 1.4, 0.3); place("bucket", frame, FX - 2.6, FY - 0.04, FZ + 7.4, 1.1, 0);
  // ======== THE STREET AT THE SITE: THE STEEL TRUCK, THE DERRICK, THE BEAM GOING STRAIGHT UP ========
  const site = mk(), bs = new Batch(), [SX, , SZ] = SITE, E = ESB_AT.site;
  streets(bs, SX, SZ, 1000);
  bs.add(box(SX, 0.02, SZ, 400, 0.04, 16, 6), phMat("asphalt", 1, 1, "#5e6066"));
  bs.add(box(SX, 0.1, SZ + 10, 400, 0.2, 4, 3), phMat("pave", 1, 1, "#d2cec4"));
  hoarding(bs, SX - 60, SX + 60, SZ + 12.2, 3.2, SX - 6, SX + 6, false);
  empireState(bs, E[0], E[2], "day", 150, 0);
  truck(bs, m4(SX + 4.6, 0.04, SZ + 2, -Math.PI / 2), 5);
  derrick(bs, m4(SX + 1, 26, SZ + 20), 18, 26, 1.15);
  city(bs, SX, SZ, 1300, 5, (x, z) => near(x, z, E[0], E[2], 70, 40) || Math.abs(z - SZ) < 12, 18, 100, 0.2);
  bs.build(site);
  for (let k = 0; k < 3; k++) place("lamp1", site, SX - 20 + k * 20, 0.2, SZ + 8.6, 1.35, 0);
  place("barrel", site, SX - 9, 0.2, SZ + 9.4, 1.0, 0); place("crate", site, SX - 10.2, 0.2, SZ + 9.6, 1.2, 0.1);
  const hook = new THREE.Group(), bh = new Batch();
  iBeam(bh, m4(-3.2, 0, 0), 6.4, 0.3, 0.45);
  for (const s of [-1, 1]) bh.add(cyl(0.03, 0.03, 2.6, 4).rotateZ(s * 0.75).translate(s * 0.9, 1.0, 0), col("#2a2a2e"));
  bh.add(box(0, 2.1, 0, 0.3, 0.4, 0.12), col("#3a3a3e")); bh.add(cyl(0.025, 0.025, 60, 4).translate(0, 32.3, 0), col("#2a2a2e"));
  bh.build(hook); site.add(hook); hook.position.set(SX + 4, 1.8, SZ + 2);
  // ======== A NEIGHBOURING ROOF ACROSS 34TH STREET: THE FRAME CLIMBING ========
  const roofS = mk(), br = new Batch(), [RX, RY, RZ] = ROOF, ER = ESB_AT.roof;
  walls(br, RX - 30, 0, RZ - 30, RX + 30, RY, RZ + 8, phMat("brick", 1, 1, "#c08a72"), 3);
  br.add(box(RX, RY - 0.15, RZ - 11, 60, 0.3, 38, 3), phMat("concrete", 1, 1, "#9c9890"));
  br.add(box(RX, RY + 0.55, RZ + 7.8, 60, 1.1, 0.4), col("#cfc8b8"));
  waterTank(br, RX + 9, RY, RZ - 6, 1.0);
  br.add(box(RX - 12, RY + 1.4, RZ - 8, 3, 2.8, 3), phMat("brick", 1, 1, "#b07a64")); // stair bulkhead
  br.add(box(RX - 12, RY + 1.1, RZ - 6.45, 0.9, 2.0, 0.05), col("#4a3a30"));
  for (let k = 0; k < 3; k++) br.add(box(RX - 20 + k * 1.2, RY + 1.2, RZ + 2, 0.6, 2.4, 0.6), phMat("brick", 1, 1, "#9a6a58")); // chimneys
  city(br, RX, RZ, 1300, 6, (x, z) => near(x, z, ER[0], ER[2], 70, 40) || near(x, z, RX, RZ, 40, 40), 18, 100, 0.15);
  streets(br, RX, RZ, 1300);
  br.build(roofS);
  // the frame in 2-storey chunks, shown up to floorsAt(t) during the time-lapse
  const chunks: { g: THREE.Group; top: number }[] = [];
  for (let y = 24; y < ESB_DECK; y += 7.6) {
    const g = new THREE.Group(), cb = new Batch();
    for (const [w, d, y0, y1] of [[60, 30, 30, 262], [38, 46, 30, 262], [46, 26, 262, 292], [30, 34, 262, 292], [34, 24, 292, 320]] as [number, number, number, number][]) {
      const a = Math.max(y, y0), c = Math.min(y + 7.6, y1); if (c <= a) continue;
      steelFrame(cb, ER[0], ER[2], w, d, a, c, c, 3.8, 0.9);
    }
    cb.build(g); roofS.add(g); chunks.push({ g, top: y + 7.6 });
  }
  { const g = new THREE.Group(), cb = new Batch(); empireState(cb, ER[0], ER[2], "day", 30, 30); cb.build(g); roofS.add(g); }
  const roofDer = new THREE.Group(), brd = new Batch(); derrick(brd, m4(12, 0, 4), 16, 20, 0.95); derrick(brd, m4(-12, 0, -4), 16, 20, 1.0); brd.build(roofDer); roofS.add(roofDer);
  // ======== 1931: FIFTH AVENUE AT THE FOOT OF THE FINISHED TOWER ========
  const base = mk(), bb = new Batch(), [BX, , BZ] = BASE, EB = ESB_AT.base;
  streets(bb, BX, BZ, 1000);
  bb.add(box(BX, 0.02, BZ - 22, 400, 0.04, 16, 6), phMat("asphalt", 1, 1, "#5e6066"));
  bb.add(box(BX, 0.1, BZ - 12, 400, 0.2, 5, 3), phMat("pave", 1, 1, "#d2cec4"));
  empireState(bb, EB[0], EB[2], "day");
  city(bb, BX, BZ, 1300, 7, (x, z) => near(x, z, EB[0], EB[2], 70, 40) || Math.abs(z - BZ + 22) < 14, 18, 100, 0);
  bb.build(base);
  for (let k = 0; k < 4; k++) place("lamp1", base, BX - 30 + k * 20, 0.2, BZ - 14.2, 1.35, 0); // none in front of the doors (its shadow read as a figure)
  place("hydrant", base, BX + 14, 0.2, BZ - 14.0, 1.0, 0);
  const baseCars: THREE.Group[][] = [[], [], [], []];
  [29, 45, 55, 65].forEach((era, e) => { for (let k = 0; k < 6; k++) baseCars[e].push(addCar(base, BX - 140 + k * 55 + 20 * hash(k, e), BZ - 24 + (k % 2 ? 2.5 : -2.5), k % 2 ? -8 : 8, CARC[(k + e) % 6], era, [11], "x")); });
  // ======== THE 86TH-FLOOR DECK, THE MOORING MAST, THE AIRSHIP ========
  const deck = mk(), bd = new Batch(), [DX, , DZ] = DECK, ED = ESB_AT.deck;
  esbDeck(bd, ED[0], ED[2]);
  { const cb = new Batch(); empireState(cb, ED[0], ED[2], "day"); cb.build(deck); }
  { const cb = new Batch(); streets(cb, DX, DZ, 2600); city(cb, DX, DZ, 2600, 8, (x, z) => near(x, z, ED[0], ED[2], 70, 40), 18, 110, 0); chrysler(cb, DX + 520, DZ + 1100); cb.build(deck, false); }
  // the open landing platform at the foot of the dome (the "103rd floor"), a pipe railing round it
  bd.add(box(ED[0], ESB_TIP - 8.15, ED[2], 11, 0.3, 11, 2), phMat("pave", 1, 1, "#c8c4ba"));
  for (const s of [-1, 1]) for (const ax of [0, 1]) {
    const along = (k: number) => (ax ? [ED[0] + s * 5.4, ED[2] - 5.4 + k] : [ED[0] - 5.4 + k, ED[2] + s * 5.4]) as [number, number];
    const [cx, cz] = along(5.4);
    bd.add(box(cx, ESB_TIP - 8 + 1.05, cz, ax ? 0.06 : 10.8, 0.06, ax ? 10.8 : 0.06), col("#3a3c44"));
    bd.add(box(cx, ESB_TIP - 8 + 0.55, cz, ax ? 0.04 : 10.8, 0.04, ax ? 10.8 : 0.04), col("#3a3c44"));
    for (let k = 0; k <= 10.8; k += 1.8) { const [px, pz] = along(k); bd.add(box(px, ESB_TIP - 8 + 0.53, pz, 0.06, 1.06, 0.06), col("#3a3c44")); }
  }
  bd.build(deck);
  const ship = new THREE.Group(), bsh = new Batch(); airship(bsh, m4(0, 0, 0)); bsh.build(ship); ship.position.set(ED[0], ESB_TIP - 1, ED[2]); deck.add(ship);
  // ======== AN EMPTY OFFICE CORRIDOR ========
  const corr = mk(), bo = new Batch(), [OX, , OZ] = CORR;
  bo.add(box(OX, -0.1, OZ + 10, 3.6, 0.2, 60, 2.4), phMat("terrazzo", 1, 1, "#d8cfbf"));
  bo.add(box(OX, 3.3, OZ + 10, 3.6, 0.2, 60, 0, true), col("#ece6da"));
  for (const s of [-1, 1]) {
    walls(bo, OX + s * 1.8 - 0.1, 0, OZ - 20, OX + s * 1.8 + 0.1, 3.3, OZ + 40, phMat("plaster", 1, 1, "#e9dfc8"), 3);
    bo.add(box(OX + s * 1.68, 0.5, OZ + 10, 0.06, 1.0, 60), col("#6a4a34")); // dark wainscot
    for (let k = 0; k < 15; k++) { const z = OZ - 16 + k * 3.8;
      bo.add(box(OX + s * 1.66, 1.1, z, 0.08, 2.2, 1.0), col("#5a3a28"));                 // door frame
      bo.add(box(OX + s * 1.62, 1.45, z, 0.04, 1.1, 0.8), unlit("#e9ecee", 0.92));        // frosted glass, blank
      bo.add(box(OX + s * 1.62, 2.55, z, 0.04, 0.4, 0.8), unlit("#dfe4e8", 0.85));        // transom
    }
  }
  for (let k = 0; k < 12; k++) bo.add(new THREE.SphereGeometry(0.22, 12, 8).toNonIndexed().translate(OX, 3.0, OZ - 14 + k * 4.8), unlit("#fff4dc", 1.3));
  bo.add(box(OX, 1.6, OZ + 40, 3.6, 3.3, 0.2), col("#b8a888"));
  bo.add(box(OX, 1.6, OZ - 20, 3.6, 3.3, 0.2), col("#b8a888"));
  bo.build(corr);
  // ======== AN OFFICE FLOOR AT NIGHT: WINDOWS ON THE CITY, CEILING LAMPS TO SWITCH ON ========
  const night = mk(), bn = new Batch(), [NX, , NZ] = NIGHTF;
  bn.add(box(NX, -0.1, NZ + 2, 30, 0.2, 14, 2.4), phMat("lino", 1, 1, "#8a7a6a"));
  bn.add(box(NX, 3.5, NZ + 2, 30, 0.2, 14, 0, true), unlit("#6e5a44", 1.0)); // a lamplit plaster ceiling (unlit, so the night tint does not turn it into sky)
  for (let k = 0; k < 8; k++) { const x = NX - 13 + k * 3.7; // the window wall behind the walker
    bn.add(box(x, 1.75, NZ + 9, 0.5, 3.5, 0.4), col("#5a5650"));
    if (k < 7) { bn.add(box(x + 1.85, 0.45, NZ + 9, 3.2, 0.9, 0.4), col("#5a5650")); bn.add(box(x + 1.85, 3.25, NZ + 9, 3.2, 0.5, 0.4), col("#5a5650")); }
  }
  for (let k = 0; k < 5; k++) bn.add(box(NX - 10 + k * 5, 1.75, NZ + 0.5, 0.45, 3.5, 0.45), col("#6e6a64"));
  for (let k = 0; k < 14; k++) bn.add(box(NX - 11.1 + k * 1.4, 0.62, NZ + 8.78, 0.1, 0.16, 0.04), col("#e8e2d2")); // a light switch on the sill for every lamp
  { const cb = new Batch(); walls(cb, NX - 300, -60, NZ + 60, NX + 300, 160, NZ + 61, litMat("winlit", 0.95), 32);
    for (let k = 0; k < 16; k++) { const x = NX - 160 + k * 22, h = 40 + 120 * hash(k, 71), z = NZ + 40 + hash(k, 72) * 15; walls(cb, x - 8, -60, z - 6, x + 8, h, z + 6, litMat("winlit", 0.9), 32, hash(k, 73)); }
    cb.build(night, false); }
  bn.add(box(NX - 15, 1.75, NZ + 2, 0.2, 3.5, 14), col("#6a6660")); bn.add(box(NX + 15, 1.75, NZ + 2, 0.2, 3.5, 14), col("#6a6660"));
  bn.build(night);
  place("desk", night, NX + 6, 0, NZ + 5.5, 1.0, Math.PI); place("bucket", night, NX - 13.6, 0, NZ + 8.0, 1.0, 0);
  const lamps: { on: THREE.Mesh; off: THREE.Mesh; x: number }[] = [];
  for (let k = 0; k < 14; k++) { const x = NX - 11.1 + k * 1.4 + 0.6;
    const geo = new THREE.ConeGeometry(0.32, 0.26, 14, 1, true).toNonIndexed(), bulb = new THREE.SphereGeometry(0.11, 10, 6);
    const off = new THREE.Mesh(geo, col("#3a4a3e")), on = new THREE.Mesh(bulb, unlit("#ffe6b0", 1.6));
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.25, 4), col("#2a2a2e"));
    off.material.side = THREE.DoubleSide;
    off.position.set(x, 3.2, NZ + 6.6); on.position.set(x, 3.1, NZ + 6.6); rod.position.set(x, 3.4, NZ + 6.6); night.add(off, on, rod); lamps.push({ on, off, x });
  }
  // ======== 1932: THE LUNCH BEAM ON ANOTHER TOWER, THE EMPIRE STATE FAR AWAY ========
  const rca = mk(), bq = new Batch(), [QX, QY, QZ] = RCA, EQ = ESB_AT.rca;
  const qM = m4(QX, QY, QZ);
  iBeam(bq, new THREE.Matrix4().multiplyMatrices(qM, m4(-12, 0, 0)), 24, 0.32, 0.5);
  for (const gx of [-12, 12]) column(bq, qM, gx, 0, -30, 2.4);
  for (let gx = -3; gx <= 3; gx++) for (const gz of [6, 12]) column(bq, qM, gx * 6, gz, -30, gz === 12 ? 4 : 1.0);
  for (const gz of [6, 12]) for (const y of [-3.8, -7.6]) iBeam(bq, new THREE.Matrix4().multiplyMatrices(qM, m4(-18, y, gz)), 36);
  frameShell(bq, QX, QZ + 10, 40, 22, 0, QY - 8, QY - 40);
  { const cb = new Batch(); streets(cb, QX, QZ, 3000); city(cb, QX, QZ, 3000, 9, (x, z) => near(x, z, QX, QZ + 10, 60, 40) || near(x, z, EQ[0], EQ[2], 70, 40), 18, 120, 0.1);
    empireState(cb, EQ[0], EQ[2], "day"); chrysler(cb, QX + 700, QZ - 500); cb.build(rca, false); }
  bq.build(rca);
  // ---- per-frame posing: moving cars, the rising spire, the climbing frame, the derrick hook, the airship, lamps ----
  const all: Sets = { avenue, crown, lot, frame, site, roof: roofS, base, deck, corr, nightf: night, rca };
  root.userData.pose = (id: number, t: number) => {
    for (const m of movers) if (m.v !== 0) {
      const d = m.v * (t - shotSpan(id)[0] / FPS);
      if (m.ax === "z") m.g.position.z = m.z0 + d; else m.g.position.x = m.x + d;
    }
    crownOut.visible = id !== 2; avSpire.visible = id !== 1;
    if (id === 3) spire.position.y = CY + 42 - 37 + spireAt(t);
    else spire.position.y = CY + 42 - 37;
    if (id === 9) { const fl = floorsAt(t), top = fl * 3.8; for (const c of chunks) c.g.visible = c.top <= top + 0.1; roofDer.position.set(ER[0], Math.min(ESB_DECK, top), ER[2]); }
    if (id === 8) hook.position.y = liftAt(t);
    if (id === 12) { // far off, nosing in toward the mast
      const [fa, fb] = shotSpan(12), u = (t - fa / FPS) / ((fb - fa) / FPS);
      ship.position.set(ED[0] - 250 + 40 * u, 372 - 4 * u, ED[2] - 80); ship.rotation.set(0, Math.PI + 0.05 * Math.sin(t * 0.8), 0.04 * Math.sin(t * 1.3));
    } else if (id === 13) { // moored by the nose, in profile, the tail swinging in the wind
      ship.position.set(ED[0], ESB_TIP - 1, ED[2]);
      ship.rotation.set(0, 0.32 * Math.sin(t * 0.95) + 0.1 * Math.sin(t * 2.3), -0.04 + 0.05 * Math.sin(t * 1.7));
    }
    if (id === 15) { const jx = walkAt(15, t)[0]; for (const l of lamps) { const lit = jx > l.x - 0.3; l.on.visible = lit; } }
    const era = id === 16 ? (() => { const [fa, fb] = shotSpan(16); return Math.max(0, Math.min(3, Math.floor(((t - fa / FPS) / ((fb - fa) / FPS)) * 4))); })() : 0;
    aveCars.forEach((cs, k) => cs.forEach((g) => (g.visible = k === era)));
    baseCars.forEach((cs, k) => cs.forEach((g) => (g.visible = k === 0)));
    esbAv.visible = id === 10 || id === 16;
  };
  void LIME;
  return all;
};
