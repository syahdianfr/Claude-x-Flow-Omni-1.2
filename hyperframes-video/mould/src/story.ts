// "One Mouldy Melon" (penicillin, from Fleming's unwashed dish to the Peoria cantaloupe): places, shots, walkers and
// lens, timed to the cloned VO (shorts/mould/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL
// SHOT of someone WALKING with the camera moving. Every walking shot has a lead walker path (WALKS: start, heading,
// speed); the cast (cast.ts) and the camera (compositions/world.html, via NUS.walkAt) both read it. Shot starts are
// (sentence, offset s) or (sentence, word) and resolve from assets/data/sentences.json (voice/assemble.py).
import SENT from "../assets/data/sentences.json";
import TOKS from "../assets/data/words_script.json";
export const FPS = 30;
export type V3 = [number, number, number];
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const backOut = (u: number) => { const x = clamp01(u), c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
export const W = (s: number) => Math.round(s * FPS);
/** sentence timing: s = first word onset, e = last word end, w = word onsets (s) */
export const ST = SENT as { s: number; e: number; w: number[] }[];
const WORDS = TOKS as string[][];
export const sw = (i: number, k: number) => ST[i].w[Math.min(k, ST[i].w.length - 1)];
/** onset of the n-th occurrence of `word` in sentence i */
export const wt = (i: number, word: string, n = 0) => {
  let k = -1;
  for (let j = 0; j < WORDS[i].length; j++) if (WORDS[i][j] === word && n-- === 0) { k = j; break; }
  if (k < 0) throw new Error(`word ${word} not in sentence ${i}`);
  return sw(i, k);
};
export const TOTAL = Math.ceil((ST[ST.length - 1].e + 1.2) * FPS);

// ---------------- places (far apart in one scene; each set is only shown in its own shots) ----------------
// Axes: north = +z, WEST = +x (looking north, +x is screen-left; looking south, +x is screen-right).
export const LONDON: V3 = [0, 0, 0];          // a London street of the 1920s: brick rows, the hospital's stone portico
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const LABF: V3 = [6000, 0, 0];         //   Fleming's cluttered lab, 1928 (and ten years on, dusty)
export const OXF: V3 = [6000, 0, 80];         //   the Oxford lab turned mould farm: racks of bedpans and biscuit tins, 1940
export const WARD: V3 = [6000, 0, 160];       //   a hospital ward, 1941
export const PLANT: V3 = [6000, 0, 260];      //   a hall of steel fermentation tanks (1943 at the west end, today at the east end)
export const HALLN: V3 = [6000, 0, 400];      //   the prize hall, 1945: chandeliers, a red carpet, a stage
export const PEORIA: V3 = [3000, 0, 0];       // a small-town market square, Illinois, 1943
export const STREET: V3 = [3000, 0, 3000];    // a front garden and pavement, today (the balloon)
export const QUAY: V3 = [9000, 0, 0];         // a harbour quay, 1944: crates, a ship alongside
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { LONDON, INSIDE, LABF, OXF, WARD, PLANT, HALLN, PEORIA, STREET, QUAY };
/** the policeman's bed (head against the north wall) */
export const BED: V3 = rel(WARD, 0, 0, 3.2);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "london" | "inside" | "peoria" | "street" | "quay";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "london", { sunAz: 140, sunEl: 40, fogNear: 60, fogFar: 700 }],          // 1 London, 1928: Fleming walks past the hospital with a wobbling stack of dishes
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 2 his lab: he walks past the piled bench with hat and suitcase, off on holiday
  [2, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 3 back: he walks along the bench and lifts one dish: a fuzzy mould
  [3, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 4 at the window, the dish held up: round the mould the bacteria are gone
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 5 he walks with a flask of yellow mould juice, beaming
  [5, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 6 ten years on: the lab dusty, cobwebs; a cleaner sweeps past
  [6, -0.1, "interior", "inside", { sunAz: -150 }],                                         // 7 Oxford: racks of bedpans and biscuit tins growing mould; the team walks along them
  [7, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 8 the ward: a nurse walks to the policeman's bed (helmet and a rose on the table)
  [8, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 9 luckily: he sits up grinning
  [8, "unluckily", "interior", "inside", { sunAz: 150 }],                                   // 10 unluckily: the doctor walks in with an empty bottle
  [9, -0.1, "day", "street", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],          // 11 a kid walks along blowing up a balloon with a weak spot: pop
  [10, -0.1, "day", "peoria", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],         // 12 Peoria, 1943: a woman walks the market stalls and picks up a mouldy cantaloupe
  [11, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 13 the government lab: she walks in with the melon past the tanks; cheers
  [12, -0.1, "golden", "quay", { sunAz: 30, sunEl: 9, fogNear: 60, fogFar: 1200 }],         // 14 a quay before D-Day: soldiers walk past crates being loaded on a ship
  [13, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 15 the prize hall: three laureates walk the red carpet to the stage
  [14, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 16 today: a worker walks past the tanks; under glass, one mouldy melon
];
const startOf = (sent: number, at: At) => {
  if (typeof at === "number") return ST[sent].s + at;
  const [w, n] = at.split("#");
  try { return wt(sent, w, n ? +n : 0) - 0.1; } catch { return ST[sent].s + (ST[sent].e - ST[sent].s) * 0.5; }
};
export const SHOTS: ShotDef[] = PLAN.map(([s, at, light, set, extra], i) => {
  const a = i === 0 ? 0 : W(startOf(s, at));
  const nx = PLAN[i + 1], b = nx ? W(startOf(nx[0], nx[1])) : TOTAL;
  return { id: i + 1, a, b, light, set, ...(extra ?? {}) };
});
/** crossfades (frames) at place / time changes (hard cuts inside one place or one beat) */
export const XFADE: Record<number, number> = { 2: 14, 3: 12, 5: 8, 6: 14, 7: 14, 8: 14, 10: 8, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14, 16: 14 };
export const FLASHES: number[] = [];
export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
export const shotSpan = (id: number): [number, number] => {
  const s = SHOTS[id - 1], x0 = XFADE[id] ?? 0, x1 = id < SHOTS.length ? XFADE[id + 1] ?? 0 : 0;
  return [s.a - x0 / 2, s.b + x1 / 2];
};
/** a word's onset, or a fallback (placeholder timings before the VO is aligned) */
const wtOr = (i: number, word: string, fb: number, n = 0) => { try { return wt(i, word, n); } catch { return ST[i].s + fb; } };

// ---------------- story beats ----------------
/** he lifts the dish on "mould" */
export const T_LIFT = wtOr(2, "mould", 2.0) - 0.3;
/** the clear ring round the mould spreads by "gone" */
export const T_GONE = wtOr(3, "gone", 2.0) - 0.12;
/** he holds the flask up on "juice" */
export const T_JUICE = wtOr(4, "juice", 1.0) - 0.1;
/** the policeman sits up grinning on "works" */
export const T_WORKS = wtOr(8, "works", 1.4) - 0.15;
/** the doctor shows the empty bottle on "runs" */
export const T_OUT = wtOr(8, "runs", 3.0) - 0.1;
/** the balloon pops on "burst" */
export const T_BURST = wtOr(9, "burst", 4.0) - 0.08;
/** she picks up the mouldy cantaloupe on "cantaloupe" */
export const T_PICK = wtOr(10, "cantaloupe", 4.0) - 0.2;
/** her colleagues cheer on "far" */
export const T_CHEER = wtOr(11, "far", 1.0) - 0.1;
/** applause on "Nobel" */
export const T_PRIZE = wtOr(13, "nobel", 3.0) - 0.15;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
/** stop at time tq (s) */
const stopBy = (id: number, v: number, tq: number) => Math.max(0.6, v * (tq - shotSpan(id)[0] / FPS));
/** the speed that covers dist metres by time tq (clamped to a believable walk) */
const vTo = (id: number, dist: number, tq: number) => Math.min(1.2, Math.max(0.4, dist / Math.max(0.5, tq - shotSpan(id)[0] / FPS)));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(LONDON, -4.0, 0, 6.1), yaw: 90 * D, v: 0.8 },                              // Fleming walks along the pavement (screen-left) with a stack of dishes
  2: { p0: rel(LABF, -3.6, 0, 1.9), yaw: 90 * D, v: 0.9 },                                // hat on, suitcase in hand, past the piled bench (screen-left)
  3: { p0: rel(LABF, 0.7, 0, 2.05), yaw: -90 * D, v: vTo(3, 1.3, T_LIFT - 0.4), stop: 1.3 },   // back: along the bench (screen-right) to the mouldy dish
  4: { p0: rel(LABF, -1.6, 0, 2.0), yaw: 180 * D, v: 0.45 },                              // from the window toward us, the dish held up
  5: { p0: rel(LABF, -2.6, 0, 1.8), yaw: 90 * D, v: 0.75 },                               // with a flask of mould juice (screen-left)
  6: { p0: rel(LABF, 3.6, 0, 1.6), yaw: -90 * D, v: 0.55 },                               // ten years on: a cleaner sweeps along (screen-right)
  7: { p0: rel(OXF, 5.0, 0, 1.2), yaw: -90 * D, v: 0.85 },                                // Oxford: the team walks along the racks (screen-right)
  8: { p0: rel(WARD, 4.6, 0, 1.6), yaw: -90 * D, v: 0.8, stop: 2.9 },                     // the nurse walks to the policeman's bed (screen-right)
  10: { p0: rel(WARD, -2.4, 0, 1.6), yaw: 90 * D, v: 0.85, stop: 1.2 },                   // the doctor walks in with the empty bottle (screen-left)
  11: { p0: rel(STREET, 3.2, 0, 1.0), yaw: -90 * D, v: 0.55 },                            // a kid walks along blowing up the balloon (screen-right)
  12: { p0: rel(PEORIA, -3.6, 0, 1.5), yaw: 90 * D, v: vTo(12, 4.1, T_PICK - 0.4), stop: 4.1 },   // a shopper walks along the stalls (screen-left) to the melons
  13: { p0: rel(PLANT, -30.5, 0, -0.9), yaw: 90 * D, v: 0.85 },                             // she walks in past the tanks with the melon (screen-left) toward the team
  14: { p0: rel(QUAY, -6.0, 0, -0.2), yaw: 90 * D, v: 1.0 },                              // soldiers walk along the quay (screen-left) past the crates
  15: { p0: rel(HALLN, 3.5, 0, -0.5), yaw: -90 * D, v: 0.8 },                             // three laureates walk the carpet toward the stage (screen-right)
  16: { p0: rel(PLANT, 25.6, 0, -1.6), yaw: 90 * D, v: 0.8, stop: 2.6 },                               // today: a worker walks past the tanks toward the case (screen-left)
};
export const walkDir = (id: number): [number, number] => { const w = WALKS[id]; return [Math.sin(w.yaw), Math.cos(w.yaw)]; };
/** distance walked at time t: stops at `stop` metres; `pace` = back and forth over that many metres */
const moveT = (id: number, t: number) => Math.max(0, t - shotSpan(id)[0] / FPS - (WALKS[id].delay ?? 0));
export const walkDist = (id: number, t: number) => {
  const w = WALKS[id], d = w.v * moveT(id, t);
  if (w.pace) { const L = w.pace, m = ((d % (2 * L)) + 2 * L) % (2 * L); return m < L ? m : 2 * L - m; }
  return w.stop !== undefined ? Math.min(d, w.stop) : d;
};
/** is the walker moving at t, and which way along its heading (+1 / -1) */
export const walkSense = (id: number, t: number) => {
  const w = WALKS[id], d = w.v * moveT(id, t);
  if (w.delay !== undefined && t - shotSpan(id)[0] / FPS < w.delay) return 0;
  if (w.pace) return ((d % (2 * w.pace)) + 2 * w.pace) % (2 * w.pace) < w.pace ? 1 : -1;
  return w.stop !== undefined && d >= w.stop ? 0 : 1;
};
/** ground height under a walker (flat everywhere in this short) */
export const groundAt = (_id: number, _x: number, _z: number, y0: number) => y0;
/** times (s) where a walker's motion changes, from span start to span end: the camera keys its tracking glides here */
export const walkKeys = (id: number): number[] => {
  const w = WALKS[id], [fa, fb] = shotSpan(id), t0 = fa / FPS, t1 = fb / FPS, ks = [t0];
  const ts = t0 + (w.delay ?? 0);
  if (w.delay && ts < t1) ks.push(ts);
  if (w.stop !== undefined) { const te = ts + w.stop / w.v; if (te < t1 - 0.05) ks.push(te); }
  ks.push(t1);
  return ks;
};
/** walk cycle phase (1 cycle = 2 steps per second at any speed; the stride scales with speed) */
export const walkPhase = (t: number, off = 0) => (((t + off) % 1) + 1) % 1;
export const lopeAt = (t: number, off = 0) => 0.16 * Math.abs(Math.sin(Math.PI * 2 * walkPhase(t, off)));
export const walkAt = (id: number, t: number): V3 => {
  const w = WALKS[id];
  if (!w) return [0, 0, 0];
  const d = walkDist(id, t), [dx, dz] = walkDir(id), x = w.p0[0] + dx * d, z = w.p0[2] + dz * d;
  return [x, groundAt(id, x, z, w.p0[1]), z];
};
/** a jump: height (m) at t of a jump that starts at t0 (0.5 s up and down) */
export const hop = (t: number, t0: number, h = 0.32) => { const u = (t - t0) / 0.5; return u > 0 && u < 1 ? h * 4 * u * (1 - u) : 0; };

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 3, 2: 4, 3: 5, 4: 7, 5: 5, 6: 4, 7: 4, 8: 4, 9: 6, 10: 4, 11: 4, 12: 4, 13: 3, 14: 2, 15: 3, 16: 5 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
