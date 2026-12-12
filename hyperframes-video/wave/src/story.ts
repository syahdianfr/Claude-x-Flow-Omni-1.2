// "The Chocolate Bar That Invented the Microwave" (Percy Spencer's radar lab, 1945, to the kitchen today): places,
// shots, walkers and lens, timed to the cloned VO (shorts/wave/voice/words.json, 1.3x). User direction: ~90 % of screen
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
export const LAB: V3 = [6000, 0, 0];          //   the 1945 radar lab: benches, radar consoles, the magnetron rig
export const KITCHEN: V3 = [6000, 0, 80];     //   a kitchen today: counters, a microwave, a fridge
export const GALLEY: V3 = [6000, 0, 260];     //   a ship's galley, late 1940s: steel counters, portholes, a giant microwave oven
export const SCOPE: V3 = [6000, 0, 600];      //   the close-up of water molecules (a big card in the dark)
export const TOWN: V3 = [3000, 0, 0];         // a 1940s town street: tall houses, shop fronts with awnings
export const STREET: V3 = [3000, 0, 3000];    // a street of houses today
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { INSIDE, LAB, KITCHEN, GALLEY, SCOPE, TOWN, STREET };
/** the magnetron rig on the lab's north bench (top of the bench) and the kitchen microwave (worktop) */
export const RIG: V3 = rel(LAB, 0.6, 0.93, 3.6);
export const MICRO: V3 = rel(KITCHEN, 0.4, 0.93, 2.7);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "inside" | "town" | "street";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 1 today: a kid carries a bowl to the microwave, the dog trotting behind
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 2 1945, the radar lab: Percy walks along the benches past the radar consoles
  [2, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 3 self-taught: he walks along reading a book
  [3, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 4 he walks up to the magnetron rig; its invisible waves ripple out
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 5 warm and sticky: he pulls the melted chocolate bar out of his pocket
  [5, -0.1, "day", "town", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],           // 6 the town: he walks back with a bag of popcorn
  [6, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 7 he holds the kernels to the tube: they burst all over the lab
  [7, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 8 next morning: he walks in with a kettle and an egg; a colleague leans in
  [8, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 9 luckily it works; unluckily the egg explodes in the colleague's face
  [9, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 10 the water molecules in food flip back and forth
  [10, -0.1, "snow", "street", { sunAz: 140, sunEl: 30, fogNear: 30, fogFar: 260 }],      // 11 a cold day: kids walk along rubbing their hands
  [11, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 12 two workers wheel in the first giant microwave oven, Percy beside it
  [12, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 13 a ship's galley: a cook walks past the giant oven with a plate
  [13, -0.1, "day", "street", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],        // 14 today: a family walks home along the houses
  [14, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 15 the kid walks off with the steaming leftovers, the dog following
  [14, "just", "interior", "inside", { sunAz: 150 }],                                      // 16 ...and finds the chocolate bar in his pocket melted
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
export const XFADE: Record<number, number> = { 2: 14, 3: 12, 4: 12, 6: 14, 7: 14, 8: 14, 10: 12, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14 };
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
/** the chocolate starts to melt on "warm", fully melted by "melted" */
export const T_MELT = wtOr(4, "warm", 1.2) - 0.1;
export const T_MELTED = wtOr(4, "melted", 3.5);
/** the kernels burst on "burst" */
export const T_POP = wtOr(6, "burst", 2.0) - 0.15;
/** the colleague leans in on "leans" */
export const T_LEAN = wtOr(7, "leans", 2.5) - 0.2;
/** the egg wobbles from "Luckily"; it explodes on "explodes" */
export const T_EGG = wtOr(8, "explodes", 3.2) - 0.1;
/** the molecules warm up on "heat" */
export const T_HEAT = wtOr(10, "heat", 3.0) - 0.2;
/** the kid pulls out the melted chocolate on "chocolate" */
export const T_GOO = wtOr(14, "chocolate", 5.0) - 0.2;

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
  1: { p0: rel(KITCHEN, -2.6, 0, 1.6), yaw: 90 * D, v: 0.7, stop: 2.6 },                 // the kid carries a bowl to the microwave (screen-left), stops there
  2: { p0: rel(LAB, -4.0, 0, 2.2), yaw: 90 * D, v: 0.85 },                                // Percy along the benches (screen-left)
  3: { p0: rel(LAB, 3.6, 0, 1.6), yaw: -90 * D, v: 0.6 },                                 // reading as he walks (screen-right)
  4: { p0: rel(LAB, -2.6, 0, 2.6), yaw: 90 * D, v: vTo(4, 2.8, ST[3].s + 2.2), stop: 2.8 },  // up to the rig (screen-left), stops
  6: { p0: rel(TOWN, 8.0, 0, 5.1), yaw: -90 * D, v: 0.85 },                               // the town pavement with the popcorn (screen-right)
  7: { p0: rel(LAB, -2.0, 0, 2.6), yaw: 90 * D, v: vTo(7, 2.2, T_POP - 0.4), stop: 2.2 },   // up to the rig with the bag (screen-left)
  8: { p0: rel(LAB, 3.0, 0, 2.6), yaw: -90 * D, v: vTo(8, 2.0, T_LEAN - 0.3), stop: 2.0 },  // in with the kettle (screen-right)
  11: { p0: rel(STREET, 6.0, 0, 1.0), yaw: -90 * D, v: 0.6 },                             // kids along the pavement rubbing hands (screen-right)
  12: { p0: rel(LAB, -4.4, 0, 1.8), yaw: 90 * D, v: 0.55 },                               // the giant oven on its dolly (screen-left)
  13: { p0: rel(GALLEY, -2.2, 0, 0.6), yaw: 90 * D, v: 0.6 },                             // the cook along the galley (screen-left)
  14: { p0: rel(STREET, -6.0, 0, 1.0), yaw: 90 * D, v: 0.8 },                             // the family walks home (screen-left)
  15: { p0: rel(KITCHEN, 0.0, 0, 1.6), yaw: -90 * D, v: 0.6 },                            // the kid walks off with the bowl (screen-right)
  16: { p0: rel(KITCHEN, -1.6, 0, 1.6), yaw: -90 * D, v: 0.55, stop: 0.35 },              // ...and stops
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
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 3, 3: 4, 4: 4, 5: 5, 6: 3, 7: 4, 8: 4, 9: 5, 10: 0, 11: 3, 12: 3, 13: 4, 14: 3, 15: 4, 16: 5 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
