// "Like Amber" (the history of electricity, from Greek amber to today's power stations): places, shots, walkers and
// lens, timed to the cloned VO (shorts/electric/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL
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
export const GREECE: V3 = [0, 0, 0];          // a Greek headland above the sea, a path between olive trees
export const FLOOR: V3 = [-16, 0, 22];        //   the round stone threshing floor near the cliff edge, straw on it
export const TOWN: V3 = [3000, 0, 0];         // an old European town: a market square (1600s) ...
export const RUSSIA: V3 = [3000, 0, 60];      //   ... and up the same town, a street of pastel houses at night (St Petersburg, 1753)
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const PALACE: V3 = [6000, 0, 0];       //   a palace gallery of mirrors and chandeliers, 1746
export const STUDY: V3 = [6000, 0, 80];       //   a scholar's study, 1800
export const LAB: V3 = [6000, 0, 140];        //   a brick basement laboratory, 1831
export const HALL: V3 = [6000, 0, 220];       //   the turbine hall of a power station, today
export const PARTY: V3 = [6000, 0, 300];      //   a living room set for a birthday party, today
export const MEADOW: V3 = [9000, 0, 0];       // a meadow by a monastery: a ring of monks a mile round
export const STORM: V3 = [0, 0, 3000];        // a field outside a colonial town under a thunderstorm, 1752
export const GARDEN: V3 = [3000, 0, 3000];    // a back garden with a paddling pool, today
export const COUNTRY: V3 = [6000, 0, 3000];   // a country road: wind turbines, a power station, pylons
export const NY: V3 = [9000, 0, 3000];        // a lower-Manhattan street at dusk, 1882
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { GREECE, FLOOR, TOWN, RUSSIA, INSIDE, PALACE, STUDY, LAB, HALL, PARTY, MEADOW, STORM, GARDEN, COUNTRY, NY };
/** the ring of two hundred monks: centre and radius (200 x 7.6 m of wire = a mile round) */
export const RING_N = 200, RING_R = (RING_N * 7.6) / (2 * Math.PI);
export const RING: V3 = rel(MEADOW, 0, 0, RING_R);
/** the guards: three rows of sixty along the gallery, a snake of 180 holding hands; the king at the end */
export const GUARD_N = 60, GUARD_DX = 0.62, GUARD_X0 = -17.2;
export const GUARD_ROWS = [0.9, 2.5, 4.1];
export const KING: V3 = rel(PALACE, -19.6, 0, 1.6);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "greece" | "town" | "inside" | "meadow" | "storm" | "garden" | "country" | "ny";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "greece", { sunAz: 140, sunEl: 40, fogNear: 200, fogFar: 2600 }],        // 1 a Greek headland: a man walks down the path holding up a lump of amber
  [1, -0.1, "day", "greece", { sunAz: 150, sunEl: 36, fogNear: 200, fogFar: 2600 }],        // 2 the threshing floor: rubbed on his wool cloak, the amber pulls up the straw
  [2, -0.1, "day", "town", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],            // 3 a market square, two thousand years on: the same trick at a stall
  [3, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 4 the palace gallery: the clergyman walks the line of guards with his jar
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 5 all 180 jump at once
  [5, -0.1, "day", "meadow", { sunAz: 130, sunEl: 40, fogNear: 300, fogFar: 2600 }],        // 6 the meadow: two hundred monks hold iron wire in a ring a mile round
  [6, -0.1, "storm", "storm", { sunAz: 120, sunEl: 50, fogNear: 60, fogFar: 900 }],         // 7 a thunderstorm: a kite with a key; the spark to the knuckle
  [7, -0.1, "storm", "storm", { sunAz: 120, sunEl: 50, fogNear: 60, fogFar: 900 }],         // 8 luckily: the kite in the rain, lightning far off
  [7, "unluckily", "night", "town", { sunAz: -40, sunEl: 25, fogNear: 40, fogFar: 420 }],   // 9 unluckily: St Petersburg at night, a flash in an upstairs window
  [8, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 10 the study: discs of zinc and copper stacked into the first battery
  [9, -0.1, "interior", "inside", { sunAz: -150 }],                                         // 11 the basement lab: a magnet into a coil, the needle jumps
  [10, -0.1, "day", "garden", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],         // 12 a garden: stirring the paddling pool sets the water flowing
  [11, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 13 the lab: keep it spinning (the copper disc between the magnet's poles)
  [12, -0.1, "golden", "ny", { sunAz: 30, sunEl: 8, fogNear: 60, fogFar: 900 }],            // 14 New York, 1882: the lamps come on one by one
  [13, -0.1, "day", "country", { sunAz: 140, sunEl: 36, fogNear: 300, fogFar: 3600 }],      // 15 today: turbines, a power station, pylons over a country road
  [13, "spins", "interior", "inside", { sunAz: 150 }],                                      // 16 the turbine hall: a magnet spinning inside a coil of wire
  [14, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 17 a party: a kid rubs a balloon on their hair
  [15, "really", "interior", "inside", { sunAz: 150 }],                                     // 18 the balloon lifts the confetti: like amber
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
export const XFADE: Record<number, number> = { 2: 10, 3: 14, 4: 14, 6: 14, 7: 14, 8: 8, 10: 14, 11: 12, 12: 12, 13: 12, 14: 14, 15: 14, 16: 10, 17: 14 };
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
/** the straw leaps up to the rubbed amber on "pulled" */
export const T_PULL = wtOr(1, "pulled", 2.4) - 0.12;
/** the clergyman touches the jar to the first guard on "shock" */
export const T_SHOCK = wtOr(3, "shock", 6.0) - 0.1;
/** all the guards jump on "jumped" */
export const T_JUMP = wtOr(4, "jumped", 0.4) - 0.12;
/** the monks jump on "around" */
export const T_MONKS = wtOr(5, "around", 3.8) - 0.12;
/** the spark from the key to the knuckle on "electricity" */
export const T_SPARK = wtOr(6, "electricity", 4.0) - 0.12;
/** the far-off lightning on "lightning" */
export const T_BOLT = wtOr(7, "lightning", 1.8) - 0.15;
/** the lightning hits the rod on the roof, a white flash in the upstairs window, on the second "was" */
export const T_WAS = wtOr(7, "was", 5.2, 1) - 0.1;
/** the pile of discs is finished and sparks on "battery" */
export const T_BATT = wtOr(8, "battery", 6.2) - 0.12;
/** the magnet goes into the coil on "pushed", the needle jumps on "jumped" */
export const T_PUSH = wtOr(9, "pushed", 2.4) - 0.3;
export const T_NEEDLE = wtOr(9, "jumped", 4.2) - 0.12;
/** the windows light up from "lit" */
export const T_LAMPS = wtOr(12, "lit", 3.0) - 0.2;
/** the confetti leaps up to the balloon on "like" */
export const T_LIKE = wtOr(15, "like", 2.3) - 0.12;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
/** stop at time tq (s) */
const stopBy = (id: number, v: number, tq: number) => Math.max(0.6, v * (tq - shotSpan(id)[0] / FPS));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(GREECE, 0.1, 0, 7.5), yaw: 180 * D, v: 0.8 },                              // a Greek man walks down the path toward us, the amber held up
  2: { p0: rel(FLOOR, 3.2, 0, -0.9), yaw: -90 * D, v: 0.66 },                            // he walks across the threshing floor (screen-right) rubbing the amber, then holds it low: the straw leaps up
  3: { p0: rel(TOWN, -3.4, 0, -0.5), yaw: 90 * D, v: 0.7 },                               // a man in a ruff walks past the stall (screen-left)
  4: { p0: rel(PALACE, -10.4, 0, -0.5), yaw: -90 * D, v: 0.9, stop: stopBy(4, 0.9, T_SHOCK - 0.6) }, // the clergyman walks the line of guards with his jar (screen-right)
  6: { p0: rel(MEADOW, 3.0, 0, -1.6), yaw: -90 * D, v: 0.85 },                            // he walks along the ring of monks (screen-right)
  7: { p0: rel(STORM, 1.4, 0, 7.2), yaw: 180 * D, v: 0.55, stop: stopBy(7, 0.55, T_SPARK - 0.6) }, // a man and his grown son walk out from the shed with the kite
  8: { p0: rel(STORM, 0.6, 0, 2.6), yaw: 90 * D, v: 0.4 },                                // they walk on slowly in the rain (screen-left), the kite up in the storm
  9: { p0: rel(RUSSIA, -1.3, 0, 12), yaw: 180 * D, v: 0.85 },                             // a passer-by walks down the night street toward us
  10: { p0: rel(STUDY, -3.1, 0, 1.3), yaw: 90 * D, v: 0.8, stop: 2.4 },                     // the scholar walks to his table with the discs (screen-left)
  11: { p0: rel(LAB, -3.5, 0, 2.15), yaw: 90 * D, v: 0.8, stop: 1.4 },                   // the experimenter walks to the coil with a magnet (screen-left)
  12: { p0: rel(GARDEN, 2.6, 0, 1.15), yaw: -90 * D, v: 0.55 },                           // a kid walks round the paddling pool stirring it with a stick (screen-right)
  13: { p0: rel(LAB, 0.2, 0, 2.15), yaw: 90 * D, v: 0.8, stop: 1.0 },                     // he walks to the copper disc and turns the crank (screen-left)
  14: { p0: rel(NY, -4.0, 0, 6.1), yaw: 90 * D, v: 0.85 },                                // New Yorkers walk along the sidewalk (screen-left)
  15: { p0: rel(COUNTRY, 0.5, 0, 9), yaw: 180 * D, v: 0.85 },                             // a family walks down the country road toward us
  16: { p0: rel(HALL, 1.0, 0, -0.6), yaw: 90 * D, v: 0.85 },                              // an engineer in a hard hat walks down the hall toward us past the open generator
  17: { p0: rel(PARTY, -2.2, 0, 1.45), yaw: 90 * D, v: 0.8, stop: 2.0 },                 // a kid walks in rubbing a balloon on their hair (screen-left)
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
const DOF_BY_SHOT: Record<number, number> = { 1: 3, 2: 5, 3: 4, 4: 4, 5: 0, 6: 2, 7: 3, 8: 0, 9: 3, 10: 5, 11: 5, 12: 4, 13: 5, 14: 3, 15: 2, 16: 3, 17: 5, 18: 6 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
