// "The Glue That Failed" (the yellow sticky note: a 1968 lab, a church choir, a 1970s town, a kitchen today): places,
// shots, walkers and lens, timed to the cloned VO (shorts/note/voice/words.json, 1.3x). User direction: ~90 % of screen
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
export const LAB: V3 = [6000, 0, 0];          //   the 1968 adhesives lab: benches, flasks, shelves of bottles, a stack of yellow scrap paper
export const KITCHEN: V3 = [6000, 0, 80];     //   a kitchen today: counters, a fridge
export const CHURCH: V3 = [6000, 0, 260];     //   a church: pews, tall coloured windows, organ pipes, the choir's riser
export const PLAY: V3 = [6000, 0, 420];       //   a playroom: a rug, toys, a ball pit
export const SCOPE: V3 = [6000, 0, 600];      //   the close-up of the glue's tiny balls (a big card in the dark)
export const TOWN: V3 = [3000, 0, 0];         // a 1970s town street: tall houses, shop fronts with awnings
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { INSIDE, LAB, KITCHEN, CHURCH, PLAY, SCOPE, TOWN };
/** the fridge door (front face centre) and the ball pit's centre */
export const FRIDGE: V3 = rel(KITCHEN, 2.6, 0, 2.28);
export const PIT: V3 = rel(PLAY, -0.4, 0, 1.6);
/** the choir on the riser: three singers, Art in the middle */
export const CHOIR: V3[] = [rel(CHURCH, 0.9, 0.3, 3.0), rel(CHURCH, 0.0, 0.3, 3.0), rel(CHURCH, -0.9, 0.3, 3.0)];

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "inside" | "town";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 1 today: a kid walks to the fridge and sticks a yellow note on it
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 2 1968, the lab: Spencer walks along the benches with a flask of glue
  [2, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 3 he walks with a test card: the slip peels right off and drops
  [3, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 4 he walks past colleagues, holding the card up to show them
  [4, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 5 two colleagues walk off shrugging; he stays with his card
  [5, -0.1, "interior", "inside", { sunAz: 160 }],                                         // 6 the church: Art walks down the aisle with his hymn book
  [6, -0.1, "interior", "inside", { sunAz: 160 }],                                         // 7 the choir sings: his bookmarks slide out and flutter down
  [7, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 8 the lab: Art walks in with the book and a glue pot, dabs the bookmarks
  [8, -0.1, "interior", "inside", { sunAz: 160 }],                                         // 9 the choir again: his yellow bookmarks stay put, the neighbours' fall
  [9, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 10 the close-up: a note resting on the glue's tiny balls
  [10, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 11 the playroom: the dog trots up and sits on top of the ball pit
  [11, -0.1, "day", "town", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],          // 12 the test sale: shoppers walk past the pads in a shop window, shrugging
  [12, -0.1, "day", "town", { sunAz: 110, sunEl: 28, fogNear: 80, fogFar: 900 }],       // 13 the giveaway town: people walk away with free pads, delighted
  [13, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 14 the lab next door: a worker carries a ream of yellow scrap paper
  [14, -0.1, "day", "town", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],          // 15 1980: notes on every door and window, people walking with pads
  [14, "not", "interior", "inside", { sunAz: 150 }],                                       // 16 the kitchen today: the fridge covered in notes, a note on the dog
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
export const XFADE: Record<number, number> = { 2: 14, 6: 14, 7: 12, 8: 14, 9: 14, 10: 12, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14, 16: 14 };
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
/** the slip peels off the test card on "peels" */
export const T_PEEL = wtOr(2, "peels", 2.6) - 0.1;
/** the bookmarks slide out on "slide" */
export const T_SLIDE = wtOr(6, "slide", 1.6) - 0.15;
/** Art dabs the glue on "dabs" */
export const T_DAB = wtOr(7, "dabs", 2.2) - 0.1;
/** "Unluckily": the neighbours' bookmarks fall */
export const T_UNLUCK = wtOr(8, "unluckily", 2.2) - 0.1;
/** the tiny balls' tops touch on "touch" */
export const T_TOUCH = wtOr(9, "touch", 3.0) - 0.1;
/** the dog sits on top of the pit on "sitting"; it hops off on "pull" */
export const T_SIT = wtOr(10, "sitting", 1.0) - 0.2;
export const T_PULL = wtOr(10, "pull", 4.0) - 0.15;
/** the test sale flops on "flops" */
export const T_FLOP = wtOr(11, "flops", 1.0) - 0.1;
/** everyone wants more on "more" */
export const T_MORE = wtOr(12, "more", 4.0) - 0.2;
/** the ream turns out to be yellow on "yellow" */
export const T_YEL = wtOr(13, "yellow", 1.0) - 0.1;
/** the last note on "failed" */
export const T_FAIL = wtOr(14, "failed", 5.0) - 0.2;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
/** the speed that covers dist metres by time tq (clamped to a believable walk) */
const vTo = (id: number, dist: number, tq: number) => Math.min(1.2, Math.max(0.4, dist / Math.max(0.5, tq - shotSpan(id)[0] / FPS)));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(KITCHEN, -0.6, 0, 1.85), yaw: 90 * D, v: 0.75, stop: 2.7 },                 // the kid walks to the fridge (screen-left), stops there
  2: { p0: rel(LAB, -4.0, 0, 2.2), yaw: 90 * D, v: 0.85 },                                // Spencer along the benches with the flask (screen-left)
  3: { p0: rel(LAB, 3.4, 0, 1.8), yaw: -90 * D, v: vTo(3, 2.0, T_PEEL - 0.2), stop: 2.0 },  // with the test card (screen-right), stops as it peels
  4: { p0: rel(LAB, -3.4, 0, 1.6), yaw: 90 * D, v: 0.7 },                                 // past the colleagues, the card held up (screen-left)
  5: { p0: rel(LAB, 0.2, 0, 2.2), yaw: -90 * D, v: 0.65, delay: 1.3 },                     // two colleagues walk off (screen-right)
  6: { p0: rel(CHURCH, 0.0, 0, -4.6), yaw: 0, v: 0.7 },                                  // Art up the aisle toward the camera
  7: { p0: rel(CHURCH, -0.4, 0.3, 3.0), yaw: 90 * D, v: 0.55 },                          // the choir files along the riser (screen-left)
  9: { p0: rel(CHURCH, -0.4, 0.3, 3.0), yaw: 90 * D, v: 0.55 },                          // again, with Art's yellow bookmarks
  8: { p0: rel(LAB, -2.8, 0, 2.4), yaw: 90 * D, v: vTo(8, 2.4, T_DAB - 0.3), stop: 2.4 },  // Art to the bench with the book and the glue (screen-left)
  11: { p0: rel(PLAY, -2.6, 0, 1.6), yaw: 90 * D, v: vTo(11, 2.2, T_SIT - 0.35), stop: 2.2, lope: true },  // the dog trots up to the pit (screen-left)
  12: { p0: rel(TOWN, 5.8, 0, 5.4), yaw: -90 * D, v: 0.8, stop: 1.5 },                    // a shopper walks up to the window display, stops (screen-right)
  13: { p0: rel(TOWN, -7.0, 0, 5.2), yaw: 90 * D, v: 0.8 },                               // people walk off with free pads (screen-left)
  14: { p0: rel(LAB, 6.2, 0, 1.6), yaw: -90 * D, v: 0.65 },                               // the worker carries the yellow ream (screen-right)
  15: { p0: rel(TOWN, 10.0, 0, 5.2), yaw: -90 * D, v: 0.85 },                             // 1980: people along the shop fronts (screen-right)
  16: { p0: rel(KITCHEN, -0.4, 0, 1.85), yaw: 90 * D, v: 0.6, stop: 2.3 },                 // the kid back to the fridge, the dog behind (screen-left)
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
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 3, 3: 4, 4: 3, 5: 4, 6: 3, 7: 5, 8: 4, 9: 5, 10: 0, 11: 4, 12: 3, 13: 3, 14: 4, 15: 3, 16: 4 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
