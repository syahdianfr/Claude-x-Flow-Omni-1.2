// "The Spring That Walked" (the toy spring, 1943-1945: a shipyard instrument workshop, a parlour, a toy shop, a department
// store, a street at Christmas, a home today): places, shots, walkers and lens, timed to the cloned VO
// (shorts/slinky/voice/words.json, 1.3x). User direction: ~90 % of screen
// time is a FULL SHOT of someone WALKING with the camera moving. Every walking shot has a lead walker path (WALKS:
// start, heading, speed); the cast (cast.ts) and the camera (compositions/world.html, via NUS.walkAt) both read it.
// Shot starts are (sentence, offset s) or (sentence, word) and resolve from assets/data/sentences.json.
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
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const WORK: V3 = [6000, 0, 0];         //   1943: the shipyard's instrument workshop: benches, gauges, a wall shelf of springs
export const HOME: V3 = [6000, 0, 80];        //   a home today: a hall with a staircase
export const STORE: V3 = [6000, 0, 260];      //   1945: a big department store: counters, the stepped ramp display
export const TOYS: V3 = [6000, 0, 420];       //   1945: a small toy shop: shelves of toys, a counter
export const SCOPE: V3 = [6000, 0, 600];      //   the close-up of one flip: a big spring on a big step in the dark
export const PARLOR: V3 = [6000, 0, 760];     //   1943: the couple's parlour: sofa, bookcase, lamp
export const TOWN: V3 = [3000, 0, 0];         // a 1940s street: tall houses, shop awnings
export const FIELD: V3 = [3000, 0, 400];      // a jungle clearing: tall trees (the radio antenna)
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { INSIDE, WORK, HOME, STORE, TOYS, SCOPE, PARLOR, TOWN, FIELD };
/** the staircase at home: STEP_N steps going DOWN toward +x (screen-left), step i's top at (STEP_N - i) * RISE */
export const STEP_N = 8, RISE = 0.18, RUN = 0.28, STAIR_X0 = HOME[0] - 1.2, STAIR_Z = HOME[2] + 2.1;
export const stairSpot = (i: number): V3 => [STAIR_X0 + (i + 0.5) * RUN, i >= STEP_N ? 0 : (STEP_N - i) * RISE, STAIR_Z];
/** the workshop: the wall shelf the spring is knocked off, a crate, a stack of books, the floor (it walks toward -x) */
export const SHELF_PATH: V3[] = [rel(WORK, 1.1, 1.24, 4.72), rel(WORK, 0.72, 0.9, 4.66), rel(WORK, 0.34, 0.5, 4.6), rel(WORK, -0.08, 0, 4.5)];
/** the department store's stepped ramp: 6 steps going down toward +x from the top of the display */
export const RAMP_N = 6, RAMP_RISE = 0.12, RAMP_RUN = 0.3, RAMP_X0 = STORE[0] - 0.8, RAMP_Z = STORE[2] + 2.6, RAMP_TOP = 1.5;
export const rampSpot = (i: number): V3 => [RAMP_X0 + (i + 0.5) * RAMP_RUN, RAMP_TOP - i * RAMP_RISE, RAMP_Z];
/** the close-up step: a big spring (x3) flips from the top block down to the low block */
export const SCOPE_A: V3 = rel(SCOPE, 0.45, 0.9, 0), SCOPE_B: V3 = rel(SCOPE, -0.45, 0.45, 0), SCOPE_SC = 3.2;
/** the antenna tree in the clearing: the branch the spring hangs from */
export const BRANCH: V3 = rel(FIELD, -1.2, 5.6, 4.2);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "inside" | "town" | "field";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 1 today: a kid walks beside a spring walking down the stairs
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 2 1943, the workshop: Richard walks along the benches with a tray of springs
  [2, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 3 he walks past the wall shelf and knocks a spring off it
  [3, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 4 low: the spring steps down crate, books, floor and stands; he watches
  [4, -0.1, "golden", "town", { sunAz: 200, sunEl: 12, fogNear: 60, fogFar: 700 }],        // 5 he hurries home along the street with the spring; Betty at the door
  [5, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 6 the parlour: Betty walks with the dictionary, finds the word
  [6, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 7 the workshop: the couple walks past rows of new springs
  [7, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 8 the toy shop: the couple walks in with a box; the owner shakes his head
  [8, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 9 the close-up: one slow flip over a big step
  [9, -0.1, "day", "town", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],           // 10 kids pass a bucket down a line
  [10, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 11 the department store: the couple walks to the ramp; the spring walks down it; a crowd
  [11, -0.1, "interior", "inside", { sunAz: -150 }],                                       // 12 shoppers walk off with boxes; the table empties
  [12, -0.1, "day", "field", { sunAz: 120, sunEl: 50, fogNear: 60, fogFar: 600 }],         // 13 the clearing: a radio man walks under a spring strung up a tree
  [13, -0.1, "golden", "town", { sunAz: 200, sunEl: 10, fogNear: 60, fogFar: 700 }],       // 14 Christmas 1945: families walk home with presents
  [13, "not", "interior", "inside", { sunAz: 150 }],                                       // 15 today: the spring reaches the bottom step and stands up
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
export const XFADE: Record<number, number> = { 2: 14, 5: 14, 6: 14, 7: 14, 8: 14, 9: 12, 10: 12, 11: 14, 13: 14, 14: 14, 15: 14 };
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
/** he knocks the spring off on "knocks" */
export const T_KNOCK = wtOr(2, "knocks", 1.0) - 0.05;
/** it lands on the books on "books", on the floor on "floor", stands up on "stands" */
export const T_BOOKS = wtOr(3, "books", 2.6) + 0.1;
export const T_FLOOR = wtOr(3, "floor", 3.4) + 0.05;
export const T_STANDS = wtOr(3, "stands", 4.2);
/** Betty finds the name on "slinky" */
export const T_SLINKY = wtOr(5, "slinky", 2.5) - 0.1;
/** "Unluckily": the shop owner shakes his head; the spring "sits there" */
export const T_UNLUCK = wtOr(7, "unluckily", 1.8) - 0.1;
export const T_SITS = wtOr(7, "sits", 4.0) - 0.1;
/** the close-up flip: starts on "tips", ends at the sentence's end */
export const T_TIPS = wtOr(8, "tips", 1.4) - 0.2;
/** the ramp walk starts on "walking" (the spring walks down the ramp, again and again) */
export const T_WALKING = wtOr(10, "walking", 3.0) - 0.4;
/** sold out on "ninety" */
export const T_NINETY = wtOr(11, "ninety", 1.8) - 0.1;
/** the spring goes up the tree on "trees" */
export const T_TREES = wtOr(12, "trees", 3.4) - 0.3;
/** the last step on the final "shelf" */
export const T_END = wtOr(13, "shelf", 5.0) - 0.1;
/** the stair walk: one step per FLIP seconds */
export const FLIP = 0.55;
// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
/** the speed that covers dist metres by time tq (clamped to a believable walk) */
const vTo = (id: number, dist: number, tq: number) => Math.min(1.2, Math.max(0.4, dist / Math.max(0.5, tq - shotSpan(id)[0] / FPS)));
void stopAt;
export const WALKS: Record<number, Walk> = {
  1: { p0: [STAIR_X0 - 0.55, 0, HOME[2] + 1.15], yaw: 90 * D, v: RUN / FLIP },                    // the kid walks beside the spring (screen-left)
  2: { p0: rel(WORK, -4.2, 0, 3.3), yaw: 90 * D, v: 0.85 },                                     // Richard along the benches with a tray (screen-left)
  3: { p0: rel(WORK, -0.5, 0, 4.0), yaw: 90 * D, v: vTo(3, 1.6, T_KNOCK) },                  // past the shelf; his elbow knocks the spring on "knocks"
  5: { p0: rel(TOWN, -6.0, 0, 5.4), yaw: 90 * D, v: 1.0, stop: 6.2 },                            // he hurries home (screen-left) to Betty at the door
  6: { p0: rel(PARLOR, -2.2, 0, 1.4), yaw: 90 * D, v: 0.6 },                                    // Betty walks with the dictionary (screen-left)
  7: { p0: rel(WORK, 3.0, 0, 2.9), yaw: -90 * D, v: 0.75 },                                     // the couple past the rows of springs (screen-right)
  8: { p0: rel(TOYS, -2.6, 0, 0.9), yaw: 90 * D, v: vTo(8, 2.0, T_UNLUCK - 0.4), stop: 2.0 },    // into the toy shop to the counter (screen-left)
  10: { p0: rel(TOWN, -3.0, 0, 5.6), yaw: 90 * D, v: 0.8 },                                     // the bucket goes along the line (screen-left): the camera rides with it
  11: { p0: rel(STORE, -3.6, 0, 1.3), yaw: 90 * D, v: 0.8, stop: 2.4 },                          // the couple to the ramp display (screen-left)
  12: { p0: rel(STORE, 0.6, 0, 1.2), yaw: -90 * D, v: 0.85 },                                   // shoppers walk off with boxes (screen-right)
  13: { p0: rel(FIELD, -3.4, 0, 2.6), yaw: 90 * D, v: 0.7 },                                    // the radio man walks out from under the tree (screen-left)
  14: { p0: rel(TOWN, 8.0, 0, 5.4), yaw: -90 * D, v: 0.85 },                                    // families with presents (screen-right)
  15: { p0: [STAIR_X0 + 4 * RUN - 0.55, 0, HOME[2] + 1.15], yaw: 90 * D, v: RUN / FLIP, stop: 4 * RUN }, // the kid beside the last steps, stops at the bottom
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
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 3, 3: 4, 4: 6, 5: 3, 6: 3, 7: 3, 8: 3, 9: 0, 10: 3, 11: 3, 12: 3, 13: 3, 14: 3, 15: 5 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
