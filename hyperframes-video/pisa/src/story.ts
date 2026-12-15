// "The Tower That Leaned Too Soon" (the bell tower of Pisa, 1173-2001: the cathedral square in every era, a medieval
// street at war, a bedroom, a cutaway of the ground): places, shots, walkers and lens, timed to the cloned VO
// (shorts/pisa/voice/words.json, 1.3x). User direction: ~90 % of screen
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
// Axes: looking toward +z, +x is screen-LEFT. The tower leans toward -x (screen-right from the square's cameras):
// the "south" (low, soft) side is -x, the "north" (high) side is +x.
export const PIAZZA: V3 = [3000, 0, 0];       // the cathedral square: lawn, paths, the basilica, the city wall, the tower
export const STREET: V3 = [3000, 0, 600];     // a medieval street of tall timbered houses (Pisa goes to war)
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const BEDROOM: V3 = [6000, 0, 0];      //   a kid's bedroom: a big soft bed, a pillow, a stack of books
export const CUT: V3 = [6000, 0, 200];        //   the cutaway: a block of ground (sand and soft clay) with a small tower on it
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
/** the tower's centre */
export const TOWER: V3 = rel(PIAZZA, 0, 0, 24);
/** the cutaway's small tower (scale) and the bedroom's book stack (half on the mattress, half on the pillow) */
export const CUT_SC = 0.11, CUT_T: V3 = rel(CUT, 0, 1.2, 0.2);
export const STACK: V3 = rel(BEDROOM, 0.35, 0.76, 2.4);
export const A = { PIAZZA, STREET, INSIDE, BEDROOM, CUT, TOWER };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "inside" | "town" | "field";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const DAY = { sunAz: 140, sunEl: 44, fogNear: 120, fogFar: 1400 }, GOLD = { sunAz: 200, sunEl: 12, fogNear: 100, fogFar: 1200 };
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "field", { ...DAY, era: "today" }],          // 1 today: tourists walk across the square; the tower leans behind them
  [1, -0.1, "day", "field", { ...DAY, era: "1173" }],           // 2 1173: a proud official and the master builder walk across the new site
  [2, -0.1, "day", "field", { ...DAY, era: "1173" }],           // 3 builders carry blocks; one floor, a second, a third
  [3, -0.1, "golden", "field", { ...GOLD, era: "1173" }],       // 4 the builders stop and stare: the tower tips
  [4, -0.1, "day", "town", { ...DAY, era: "war" }],             // 5 Pisa goes to war: soldiers march down a street
  [5, -0.1, "day", "field", { ...DAY, era: "1272" }],           // 6 work starts again: new floors, it leans even more
  [6, -0.1, "interior", "inside", { sunAz: 150, era: "cut" }],  // 7 the cutaway: sand, and softer clay on the south side
  [7, -0.1, "interior", "inside", { sunAz: 150, era: "bed" }],  // 8 a kid stacks books on a mattress and a pillow
  [8, -0.1, "golden", "field", { ...GOLD, era: "pause" }],      // 9 the long pause: a shepherd and sheep pass the half-built tower
  [9, -0.1, "day", "field", { ...DAY, era: "1934" }],           // 10 1934: workers pump cement into the base: it leans more
  [10, -0.1, "grey", "field", { ...DAY, era: "1990" }],         // 11 1990: a guard closes the gate; visitors turn away
  [11, -0.1, "day", "field", { ...DAY, era: "fix" }],           // 12 workers stack lead weights; a drill takes soil out
  [12, -0.1, "day", "field", { ...DAY, era: "fix" }],           // 13 it straightens; on "opens" the gate opens, visitors walk in
  [13, -0.1, "golden", "field", { ...GOLD, era: "today" }],     // 14 the engineer stops the work: "stop"
  [13, "a", "golden", "field", { ...GOLD, era: "today" }],      // 15 today: visitors pose "holding it up"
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
export const XFADE: Record<number, number> = { 2: 14, 5: 14, 6: 14, 7: 14, 8: 14, 9: 14, 10: 14, 11: 14, 12: 12, 14: 12 };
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
/** floors appear on "one", "second", "third" */
export const T_ONE = wtOr(2, "one", 1.2), T_SECOND = wtOr(2, "second", 2.2), T_THIRD = wtOr(2, "third", 3.2);
/** the tip: from the sentence start to "tip" + 0.6 */
export const T_TIP = wtOr(3, "tip", 1.2);
/** work starts again (new floors), "more" = a lurch */
export const T_AGAIN = wtOr(5, "again", 1.5), T_MORE1 = wtOr(5, "more", 5.0);
/** the books: one more on the stack on "weight", "more", "sinks" */
export const T_WEIGHT = wtOr(7, "weight", 3.2), T_SINKS = wtOr(7, "sinks", 4.8);
/** 1934: cement in on "cement", lurch on "more" */
export const T_CEMENT = wtOr(9, "cement", 2.0), T_MORE2 = wtOr(9, "more", 4.2);
/** 1990: the gate closes on "closes" */
export const T_CLOSES = wtOr(10, "closes", 2.6);
/** the lead weights on "lead", the drill on "drill" */
export const T_LEAD = wtOr(11, "lead", 1.0), T_DRILL = wtOr(11, "drill", 3.0);
/** it straightens through "half a metre"; the gate opens on "opens" */
export const T_STRAIGHT = wtOr(12, "straightens", 0.5), T_METRE = wtOr(12, "metre", 2.0), T_OPENS = wtOr(12, "opens", 4.0);
/** "stop": the engineer's palm */
export const T_STOP = wtOr(13, "stop", 0.6), T_PURPOSE = wtOr(13, "purpose", 2.4);
/** the lean of the tower (degrees toward -x) by era */
export const LEAN = { tip: 3.4, resumed: 5.8, before34: 6.6, after34: 7.8, y1990: 10.0, fixed: 6.6 };
// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
/** the speed that covers dist metres by time tq (clamped to a believable walk) */
const vTo = (id: number, dist: number, tq: number) => Math.min(1.2, Math.max(0.4, dist / Math.max(0.5, tq - shotSpan(id)[0] / FPS)));
void stopAt; void vTo;
const PZ = (x: number, z: number): V3 => rel(PIAZZA, x, 0, z);
export const WALKS: Record<number, Walk> = {
  1: { p0: PZ(-3.0, 6.0), yaw: 90 * D, v: 0.85 },                       // tourists cross the square (screen-left)
  2: { p0: PZ(-3.2, 7.0), yaw: 90 * D, v: 0.75 },                       // the official and the builder (screen-left)
  3: { p0: PZ(3.0, 9.0), yaw: -90 * D, v: 0.8 },                        // a builder carries a block (screen-right)
  4: { p0: PZ(-2.4, 9.0), yaw: 90 * D, v: 0.8, stop: 1.6 },             // builders walk, stop, stare
  5: { p0: rel(STREET, -4.0, 0, 5.4), yaw: 90 * D, v: 1.1 },            // soldiers march (screen-left)
  6: { p0: PZ(3.0, 8.0), yaw: -90 * D, v: 0.8 },                        // builders again (screen-right)
  8: { p0: rel(BEDROOM, -1.8, 0, 0.95), yaw: 90 * D, v: 0.6, stop: 1.65 }, // the kid walks to the bed with a book
  9: { p0: PZ(-4.0, 8.0), yaw: 90 * D, v: 0.7 },                        // the shepherd and the sheep (screen-left)
  10: { p0: PZ(-3.0, 10.0), yaw: 90 * D, v: 0.8, stop: 3.0 },           // workers drag the hose to the base (screen-left)
  11: { p0: PZ(1.6, 16.9), yaw: -90 * D, v: 0.8, stop: 1.6 },           // the guard walks to the gate (screen-right)
  12: { p0: PZ(9.0, 18.5), yaw: -90 * D, v: 0.75, stop: 3.0 },          // workers carry lead to the north side (screen-right)
  13: { p0: PZ(-3.0, 8.0), yaw: 90 * D, v: 0.75 },                     // visitors walk toward the gate (screen-left)
  14: { p0: PZ(-3.0, 10.0), yaw: 90 * D, v: 0.75, stop: 0.6 },          // the engineer walks, stops
  15: { p0: PZ(-1.6, 9.0), yaw: 90 * D, v: 0.6, stop: 1.0 },            // visitors step into the pose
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
const DOF_BY_SHOT: Record<number, number> = { 7: 0, 8: 4 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 2;
