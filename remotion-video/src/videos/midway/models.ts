// Procedural 3D models (our own, built from boxes, extrusions and lathes): carriers (Japanese and American),
// destroyers / cruisers, five aircraft types (Zero, Kate, the floatplane scout, Devastator, Dauntless), bombs and
// torpedoes. Stylised proportions (carriers 120 m) so cartoon cards still read on deck. Bows / noses point to -z.
import * as THREE from "three";
import { Batch, V, box, plan, extrude, cyl, at, col, metal, lam, unlit } from "./geo";
void extrude;
import { deckTex, steelTex } from "./paint2";
import { DECK, Carrier } from "./story";

const m4 = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1));

// ---------------- ships ----------------
const HULL_PLAN = (L: number, B: number): [number, number][] => [
  [-B * 0.46, L * 0.46], [B * 0.46, L * 0.46], [B * 0.5, L * 0.25], [B * 0.5, -L * 0.28], [B * 0.3, -L * 0.44], [0, -L * 0.5],
  [-B * 0.3, -L * 0.44], [-B * 0.5, -L * 0.28], [-B * 0.5, L * 0.25],
];
/** a carrier: hull, boot-top, hangar block, wooden flight deck, island (port or starboard), funnels, AA sponsons */
export const carrier = (c: Carrier) => {
  const b = new Batch(), us = c.flag === "us", L = 120, Bh = 19, s = c.island;
  const hullM = metal(c.hull, "#555555", 18), dark = col("#2e333b"), boot = col(us ? "#2c3442" : "#7a3a32"), light = metal(us ? "#6f7d90" : "#848c96", "#555555", 18);
  b.add(plan(HULL_PLAN(L, Bh), -2, 7.6), hullM);
  b.add(plan(HULL_PLAN(L * 1.004, Bh * 1.03), -2.2, 0.55), boot);
  // hangar block with dark bay openings and a rib line
  b.add(box(0, 9.8, 4, Bh - 1.2, 4.4, L * 0.74), light);
  for (const sx of [-1, 1]) for (let k = 0; k < 6; k++) b.add(box(sx * (Bh / 2 - 0.55), 9.8, -30 + k * 12, 0.1, 2.2, 7), dark);
  b.add(box(0, 7.65, 4, Bh + 0.2, 0.3, L * 0.8), col("#3a4048"));
  // flight deck: wooden top (painted texture), steel edge, overhang posts fore and aft
  const deckM = lam("deckM" + c.deck + us, () => ({ map: deckTex(c.deck, us) }));
  const top = new THREE.PlaneGeometry(22, 110); top.rotateX(-Math.PI / 2); top.translate(0, DECK + 0.01, 3);
  b.add(top, deckM);
  b.add(box(0, DECK - 0.45, 3, 22, 0.9, 110), col("#4a5058"));
  for (const z of [-50, -42, 50, 56]) for (const sx of [-1, 1]) b.add(box(sx * 6, (DECK + 7.6) / 2, z, 0.5, DECK - 7.6, 0.5), dark);
  // AA gun sponsons along the deck edges
  for (const sx of [-1, 1]) for (const z of [-30, -12, 20, 38]) {
    b.add(box(sx * 11.6, DECK - 1.6, z, 2.2, 0.4, 3.4), light);
    b.add(cyl(0.12, 0.12, 2.2, 6).applyMatrix4(m4(sx * 11.9, DECK - 0.9, z - 0.6, 0, Math.PI / 2 - 0.5)), dark);
  }
  // island at x = s * 8.6 (Nagumo's platform is the open top deck at its front, z -16..-12)
  const ix = s * 8.6;
  b.add(box(ix, DECK + 3.1, -11, 3.4, 6.2, 10), light);
  b.add(box(ix, DECK + 7.5, -9, 3.0, 2.5, 6), light);
  b.add(box(ix, DECK + 7.6, -9, 3.06, 0.8, 6.06), col("#1f242c")); // bridge windows band
  b.add(box(ix, DECK + 6.25, -14, 3.6, 0.15, 4.2), col("#4a5058")); // platform floor
  for (const [x0, z0, x1, z1] of [[ix - 1.8, -16.1, ix + 1.8, -16.1], [ix - 1.8, -16.1, ix - 1.8, -12], [ix + 1.8, -16.1, ix + 1.8, -12]] as const) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    b.add(box((x0 + x1) / 2, DECK + 7.2, (z0 + z1) / 2, x0 === x1 ? 0.07 : len, 0.07, x0 === x1 ? len : 0.07), dark);
    for (let k = 0; k <= 4; k++) { const u = k / 4; b.add(box(x0 + (x1 - x0) * u, DECK + 6.75, z0 + (z1 - z0) * u, 0.06, 0.95, 0.06), dark); }
  }
  b.add(cyl(0.18, 0.12, 9, 6).applyMatrix4(m4(ix, DECK + 13, -9)), dark); // mast
  b.add(box(ix, DECK + 15.5, -9, 4.2, 0.12, 0.12), dark);
  b.add(box(ix, DECK + 12.5, -9, 3.0, 0.12, 0.12), dark);
  if (us) b.add(box(ix + 0.2, DECK + 6, -2, 3.2, 6.5, 5.5), light); // big funnel behind the island
  else for (const z of [-2, 4]) b.add(cyl(1.2, 1.2, 6, 10).applyMatrix4(m4(-s * 10.8, 5.5, z, 0, 0, -s * 2.0)), dark); // downturned funnels on the far side
  const g = b.build();
  g.userData.platform = [ix, DECK + 6.25, -14];
  return g;
};
/** destroyer (len 62) or cruiser (len 90): deck at len * 0.08 */
export const warship = (len: number, us = false) => {
  const b = new Batch(), Bh = len * 0.11, D = len * 0.08;
  const hullM = metal(us ? "#4f5d72" : "#5e6670", "#555555", 18), sup = metal(us ? "#6f7d90" : "#8a929c", "#555555", 18), dark = col("#2a2f37");
  b.add(plan(HULL_PLAN(len, Bh), -1.5, D), hullM);
  b.add(plan(HULL_PLAN(len * 1.004, Bh * 1.03), -1.7, 0.45), col(us ? "#2c3442" : "#7a3a32"));
  const deck = new THREE.PlaneGeometry(Bh * 0.92, len * 0.86); deck.rotateX(-Math.PI / 2); deck.translate(0, D + 0.01, len * 0.02);
  b.add(deck, col("#9a8a74"));
  b.add(box(0, D + 2.2, -len * 0.12, Bh * 0.5, 4.4, len * 0.14), sup);
  b.add(box(0, D + 5.2, -len * 0.14, Bh * 0.38, 1.8, len * 0.07), sup);
  b.add(box(0, D + 5.3, -len * 0.14, Bh * 0.39, 0.5, len * 0.071), col("#1f242c"));
  b.add(box(0, D + 1.6, len * 0.12, Bh * 0.45, 3.2, len * 0.12), sup);
  for (const z of [len * 0.02, len * 0.1]) b.add(cyl(len * 0.022, len * 0.02, 5.5, 10).applyMatrix4(m4(0, D + 4.5, z, 0, -0.18)), dark);
  b.add(cyl(0.15, 0.1, 10, 6).applyMatrix4(m4(0, D + 9, -len * 0.1)), dark);
  for (const z of [-len * 0.33, -len * 0.24, len * 0.3]) {
    b.add(box(0, D + 0.9, z, Bh * 0.36, 1.6, Bh * 0.36), sup);
    for (const sx of [-0.4, 0.4]) b.add(cyl(0.16, 0.16, 4, 6).applyMatrix4(m4(sx, D + 1.1, z + (z < 0 ? -2.4 : 2.4), 0, Math.PI / 2)), dark);
  }
  // rails along the deck edges (Nagumo leans on the port one)
  for (const sx of [-1, 1]) {
    b.add(box(sx * Bh * 0.45, D + 1.0, 0, 0.07, 0.07, len * 0.7), dark);
    for (let k = -10; k <= 10; k++) b.add(box(sx * Bh * 0.45, D + 0.5, k * len * 0.034, 0.06, 1.0, 0.06), dark);
  }
  return b.build();
};

// ---------------- aircraft ----------------
export type PlaneKind = "zero" | "kate" | "scout" | "tbd" | "sbd";
type Spec = { len: number; span: number; r: number; top: string; under: string; cowl: string; seats: number; us: boolean; floats?: boolean; chord: number };
const SPECS: Record<PlaneKind, Spec> = {
  zero: { len: 9.1, span: 12, r: 0.62, top: "#cfcbab", under: "#c4c0a2", cowl: "#22242a", seats: 1, us: false, chord: 2.4 },
  kate: { len: 10.3, span: 15.5, r: 0.68, top: "#4a6440", under: "#b9bdb4", cowl: "#22242a", seats: 3, us: false, chord: 2.7 },
  scout: { len: 11, span: 14.5, r: 0.66, top: "#7d8a6a", under: "#c3c7bc", cowl: "#22242a", seats: 3, us: false, floats: true, chord: 2.6 },
  tbd: { len: 10.7, span: 15.2, r: 0.7, top: "#5f7189", under: "#c9ccd0", cowl: "#3a3f48", seats: 3, us: true, chord: 2.8 },
  sbd: { len: 10.1, span: 12.6, r: 0.66, top: "#5f7189", under: "#c9ccd0", cowl: "#3a3f48", seats: 2, us: true, chord: 2.6 },
};
/** roundel: hinomaru (red disc, white rim for clarity) or US star (white star in a blue disc) */
const roundelTex = (us: boolean) => {
  const cv = document.createElement("canvas"); cv.width = cv.height = 256;
  const g = cv.getContext("2d")!;
  if (us) {
    g.fillStyle = "#1f3f8a"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#ffffff"; g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 46 : 118, a = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(128 + r * Math.cos(a), 128 + r * Math.sin(a)); }
    g.closePath(); g.fill();
  } else {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(128, 128, 124, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c8282e"; g.beginPath(); g.arc(128, 128, 104, 0, Math.PI * 2); g.fill();
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
};
const ROUNDEL: Record<string, THREE.Material> = {};
const roundelMat = (us: boolean) => (ROUNDEL[us ? "us" : "jp"] ??= lam("roundel" + us, () => ({ map: roundelTex(us), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide })));
const lathe = (prof: [number, number][], seg = 14) => {
  // the profiles are written nose -> tail with z negated, which flips the winding: reverse so the faces point outward
  const g = new THREE.LatheGeometry(prof.slice().reverse().map(([r, z]) => new THREE.Vector2(r, z)), seg);
  g.rotateX(-Math.PI / 2); // lathe axis y -> -z (nose forward)
  return g.toNonIndexed();
};
const planform = (span: number, root: number, tip: number, sweep: number, th: number): THREE.BufferGeometry => {
  const h = span / 2;
  const g = plan([[-h, -tip / 2 + sweep], [0, -root / 2], [h, -tip / 2 + sweep], [h, tip / 2 + sweep], [0, root / 2], [-h, tip / 2 + sweep]], -th / 2, th / 2);
  return g;
};
/** a plane as a group: static body + a spinning propeller disc (userData.prop) + seat positions (userData.seats) */
export const plane = (kind: PlaneKind) => {
  const S = SPECS[kind], b = new Batch(), L = S.len, r = S.r;
  const top = metal(S.top, "#777777", 25), under = metal(S.under, "#777777", 25), cowl = metal(S.cowl, "#888888", 50), dark = col("#1e2128");
  // fuselage: round cowl at the nose, tapering to the tail (lathe along -z)
  const fz0 = -L * 0.5, fz1 = L * 0.5;
  b.add(lathe([[0.01, fz0], [r * 0.85, fz0 + 0.1], [r, fz0 + 0.6], [r, fz0 + 2.2], [r * 0.9, fz0 + L * 0.45], [r * 0.55, fz0 + L * 0.8], [r * 0.18, fz1], [0.01, fz1]].map(([a, z]) => [a, -z] as [number, number])), top);
  b.add(lathe([[0.01, fz0 - 0.05], [r * 1.02, fz0], [r * 1.04, fz0 + 0.9], [0.01, fz0 + 0.9]].map(([a, z]) => [a, -z] as [number, number])), cowl);
  // canopy frame (open bars, so the pilot card shows), dark glass top strip
  const cz = fz0 + (S.seats === 1 ? 3.4 : 3.0), cl = S.seats === 1 ? 1.5 : S.seats === 2 ? 2.6 : 3.6;
  for (const sx of [-1, 1]) b.add(box(sx * r * 0.55, r + 0.32, cz + cl / 2, 0.05, 0.05, cl), dark);
  for (let k = 0; k <= (S.seats === 1 ? 2 : 4); k++) b.add(box(0, r + 0.12, cz + (cl * k) / (S.seats === 1 ? 2 : 4), r * 1.1, 0.45, 0.05), dark);
  b.add(box(0, r + 0.36, cz + cl / 2, 0.06, 0.06, cl), dark);
  // wings (low wing), tailplane, fin
  const wz = fz0 + L * 0.34;
  b.add(at(planform(S.span, S.chord, S.chord * 0.5, 0.25, 0.28), 0, -r * 0.55, wz), top);
  b.add(at(planform(S.span, S.chord, S.chord * 0.5, 0.25, 0.08), 0, -r * 0.55 - 0.16, wz), under);
  b.add(at(planform(S.span * 0.34, 1.3, 0.7, 0.15, 0.14), 0, 0.05, fz1 - 0.7), top);
  b.add(plan([[-0.06, fz1 - 1.6], [0.06, fz1 - 1.6], [0.06, fz1], [-0.06, fz1]], r * 0.1, r * 0.1 + 1.5).applyMatrix4(new THREE.Matrix4()), top);
  // markings: roundels on the wings (top) and fuselage sides
  const R = roundelMat(S.us), rs = S.us ? 1.5 : 1.3;
  for (const sx of [-1, 1]) {
    const d = new THREE.PlaneGeometry(rs, rs); d.rotateX(-Math.PI / 2); d.translate(sx * S.span * 0.33, -r * 0.55 + 0.15, wz + 0.1); b.add(d, R);
    const e = new THREE.PlaneGeometry(rs * 0.75, rs * 0.75); e.rotateY(sx * Math.PI / 2); e.translate(sx * r * 0.62, 0.05, fz0 + L * 0.68); b.add(e, R);
  }
  // undercarriage or floats
  if (S.floats) {
    for (const sx of [-1.6, 1.6]) {
      b.add(lathe([[0.01, -3.4], [0.32, -3.0], [0.38, -1.5], [0.32, 1.6], [0.05, 2.4]].map(([a, z]) => [a, -z] as [number, number]), 10).applyMatrix4(m4(sx, -r - 1.6, wz)), under);
      b.add(box(sx, -r - 0.8, wz, 0.08, 1.6, 0.6), dark);
    }
  } else for (const sx of [-1, 1]) { b.add(box(sx * 1.6, -r - 0.55, wz - 0.4, 0.12, 0.9, 0.12), dark); b.add(cyl(0.3, 0.3, 0.16, 10).applyMatrix4(m4(sx * 1.6, -r - 1.0, wz - 0.4, 0, 0, Math.PI / 2)), dark); }
  const grp = b.build();
  // propeller: translucent blurred disc + spinner (on the NOINK layer so the world ink does not outline the disc)
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32), new THREE.MeshBasicMaterial({ color: "#2a2a30", transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
  disc.position.set(0, 0, fz0 - 0.12); disc.layers.set(3);
  const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.6, 10).rotateX(-Math.PI / 2), cowl);
  spinner.position.set(0, 0, fz0 - 0.3); spinner.castShadow = true;
  grp.add(disc, spinner);
  grp.userData.seats = Array.from({ length: S.seats }, (_, k) => [0, r * 0.15, cz + 0.6 + k * 1.1]);
  grp.userData.r = r;
  return grp;
};

// ---------------- ordnance ----------------
export const bombGeo = (len = 1.6) => {
  const r = len * 0.14;
  const g = lathe([[0.01, -len / 2], [r * 0.7, -len / 2 + r * 0.4], [r, -len / 2 + r * 1.4], [r, len * 0.25], [r * 0.5, len * 0.42], [r * 0.3, len / 2], [0.01, len / 2]].map(([a, z]) => [a, -z] as [number, number]), 12);
  const fins = [0, 1].map((k) => box(0, 0, len * 0.42, k ? r * 2.6 : 0.03, k ? 0.03 : r * 2.6, len * 0.18));
  return { body: g, fins };
};
/** a merged bomb (olive, yellow band) or torpedo (steel) */
export const ordnance = (kind: "bomb" | "torp", len: number) => {
  const b = new Batch();
  if (kind === "bomb") {
    const { body, fins } = bombGeo(len);
    b.add(body, metal("#4d5a4a", "#666666", 30));
    for (const f of fins) b.add(f, col("#3b4639"));
    b.add(cyl(len * 0.142, len * 0.142, len * 0.06, 12).applyMatrix4(m4(0, 0, -len * 0.05, 0, Math.PI / 2)), col("#d9c24a"));
  } else {
    const r = len * 0.04;
    b.add(lathe([[0.01, -len / 2], [r * 0.8, -len / 2 + r], [r, -len / 2 + r * 2.5], [r, len * 0.4], [r * 0.4, len / 2], [0.01, len / 2]].map(([a, z]) => [a, -z] as [number, number]), 12), metal("#a9b1ba", "#999999", 50));
    for (const k of [0, 1]) b.add(box(0, 0, len * 0.45, k ? r * 4 : 0.03, k ? 0.03 : r * 4, len * 0.08), col("#6e7681"));
    b.add(cyl(r * 1.01, r * 1.01, len * 0.04, 12).applyMatrix4(m4(0, 0, -len * 0.3, 0, Math.PI / 2)), col("#c94a3a"));
  }
  return b.build();
};
/** wheeled trolley for a bomb or torpedo (hangar) */
export const trolley = (len: number) => {
  const b = new Batch(), dark = col("#2c3038"), yel = col("#c9a43a");
  b.add(box(0, 0.35, 0, 0.9, 0.12, len), yel);
  for (const sx of [-0.4, 0.4]) for (const z of [-len * 0.4, len * 0.4]) b.add(cyl(0.16, 0.16, 0.1, 10).applyMatrix4(m4(sx, 0.16, z, 0, 0, Math.PI / 2)), dark);
  for (const z of [-len * 0.3, len * 0.3]) b.add(box(0, 0.5, z, 0.6, 0.2, 0.1), dark);
  b.add(box(0, 0.75, -len / 2 - 0.5, 0.06, 0.06, 1.2).applyMatrix4(new THREE.Matrix4().makeRotationX(-0.6)), dark);
  return b.build();
};
export { unlit, steelTex };
