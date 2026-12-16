// "The Smell That Saved London" (the Great Stink, London 1858): places, shots, walkers and lens, timed to the cloned VO
// (shorts/stink/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with the
// camera moving. Every walking shot has a lead walker path (WALKS: start, heading, speed; stop is in METRES); the cast
// (cast.ts) and the camera (compositions/world.html, via NUS.walkAt) both read it.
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
// Axes: looking toward +z, +x is screen-LEFT. The river runs along x; the water is z > QUAY (the quay edge), the land
// z < QUAY. The riverside hall of government faces the river (+z) a few metres behind the terrace.
export const RIVER: V3 = [3000, 0, 0];        // the riverside: quay / terrace, the hall, outfall pipes, the far bank
export const WORKS: V3 = [3200, 0, 0];        //   further along the same bank: the sewer works (a trench, a brick tube)
export const STREET: V3 = [3000, 0, 600];     // a London street: brick terraces, a house with a gutter, a water pump
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const CHAMBER: V3 = [6000, 0, 0];      //   the debating chamber: green benches, tall windows with curtains
export const TUNNEL: V3 = [6000, 0, 300];     //   inside a finished brick sewer (it doubles in size on "twice")
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
/** the quay edge (z, relative to RIVER) and the water level */
export const QUAY = 9, WATER_Y = -1.2;
export const A = { RIVER, WORKS, STREET, INSIDE, CHAMBER, TUNNEL };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "inside" | "town" | "field";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const DAY = { sunAz: 140, sunEl: 44, fogNear: 120, fogFar: 1400 }, HOT = { sunAz: 160, sunEl: 30, fogNear: 60, fogFar: 700 }, GOLD = { sunAz: 200, sunEl: 12, fogNear: 100, fogFar: 1200 };
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "field", { ...HOT, era: "1858" }],             // 1 hook: gentlemen of the government hurry away along the terrace, noses pinched
  [1, -0.1, "day", "field", { ...DAY, era: "1858" }],             // 2 a man and a kid walk the quay past pipes pouring into the river
  [2, -0.1, "day", "field", { ...DAY, era: "1858" }],             // 3 the scientist walks the quay edge, drops a white card: it vanishes
  [3, -0.1, "golden", "field", { ...HOT, era: "1858" }],          // 4 heatwave: walkers pinch their noses; the river bubbles and stinks
  [4, -0.1, "day", "field", { ...DAY, era: "1858" }],             // 5 "Luckily": gentlemen stroll proudly along the terrace
  [5, -0.1, "day", "field", { ...DAY, era: "1858" }],             // 6 "Unluckily": the same stroll, the stink hits
  [6, -0.1, "interior", "inside", { sunAz: 150, era: "chamber" }], // 7 workers carry a dripping lime-soaked sheet to the curtains
  [6, "talked", "day", "field", { ...HOT, era: "1858" }],     // 8 gentlemen walk off with suitcases
  [7, -0.1, "interior", "inside", { sunAz: 150, era: "chamber" }], // 9 members walk to the benches and vote: hands up
  [8, -0.1, "day", "field", { ...DAY, era: "works" }],            // 10 the engineer walks the works: a huge brick tube along the bank
  [9, -0.1, "grey", "town", { ...DAY, era: "rain" }],             // 11 a kid walks under a gutter in the rain; the wall stays dry
  [10, -0.1, "interior", "inside", { sunAz: 150, era: "tunnel" }], // 12 inside the sewer: it doubles on "twice"
  [11, -0.1, "day", "town", { ...DAY, era: "pump" }],             // 13 people with handkerchiefs; a woman pumps brown water
  [12, -0.1, "day", "field", { ...DAY, era: "after" }],           // 14 the new embankment: clean river, families stroll
  [13, -0.1, "golden", "field", { ...GOLD, era: "today" }],       // 15 today: tourists stroll the embankment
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
export const XFADE: Record<number, number> = { 2: 14, 7: 14, 8: 14, 9: 14, 10: 14, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14 };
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
/** the scientist drops the card on "dropped"; it is gone by "once" */
export const T_DROP = wtOr(2, "dropped", 1.3), T_ONCE = wtOr(2, "once", 4.0);
/** heatwave: "cook" = the river bubbles harder */
export const T_COOK = wtOr(3, "cook", 2.4);
/** "Unluckily": the stink reaches the terrace on "river" */
export const T_UNLUCK = wtOr(5, "river", 1.6);
/** curtains soak on "soaked" / "lime" */
export const T_SOAK = wtOr(6, "soaked", 0.4), T_LIME = wtOr(6, "lime", 1.3);
/** "voted": hands up */
export const T_VOTED = wtOr(7, "voted", 2.4);
/** "twice": the tunnel doubles */
export const T_TWICE = wtOr(10, "twice", 1.6);
/** "It didn't. Dirty water did." */
export const T_DIDNT = wtOr(11, "didn't", 2.0), T_DIRTY = wtOr(11, "dirty", 2.6);
/** "stopped" */
export const T_STOPPED = wtOr(12, "stopped", 3.0);
/** "flushes" */
export const T_FLUSH = wtOr(13, "flushes", 4.0);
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
const RZ = (x: number, z: number): V3 => rel(RIVER, x, 0, z);
export const WALKS: Record<number, Walk> = {
  1: { p0: RZ(-3.0, 3.0), yaw: 90 * D, v: 1.25 },                       // gentlemen hurry along the terrace (camera looks -z: screen-right)
  2: { p0: RZ(-6.0, 5.6), yaw: 90 * D, v: 0.8 },                        // a man and a kid along the quay (camera looks +z: screen-left)
  3: { p0: RZ(-2.0, 8.0), yaw: 90 * D, v: 0.6, stop: 1.2 },             // the scientist walks the edge, stops, drops a card
  4: { p0: RZ(3.0, 5.5), yaw: -90 * D, v: 0.8 },                        // walkers with pinched noses (screen-right)
  5: { p0: RZ(-3.0, 3.0), yaw: 90 * D, v: 0.75 },                       // the proud stroll (looking -z: screen-right)
  6: { p0: RZ(-1.6, 3.0), yaw: 90 * D, v: 0.75, stop: 2.0 },            // the same stroll; they stop as the stink hits
  7: { p0: rel(CHAMBER, -3.5, 0, 0.6), yaw: 90 * D, v: 0.7, stop: 2.6 }, // workers carry the sheet to the curtains (screen-left)
  8: { p0: RZ(-2.4, 3.0), yaw: 90 * D, v: 1.0 },                        // gentlemen walk off with suitcases (screen-right)
  9: { p0: rel(CHAMBER, -2.6, 0, 0.4), yaw: 90 * D, v: 0.8, stop: 2.2 }, // members walk in, stop, vote
  10: { p0: rel(WORKS, -4.0, 0, 2.0), yaw: 90 * D, v: 0.8 },            // the engineer walks the works (screen-left)
  11: { p0: rel(STREET, -3.0, 0, 3.2), yaw: 90 * D, v: 0.7 },           // a kid walks under the gutter (screen-left)
  12: { p0: rel(TUNNEL, -3.0, 0, 0), yaw: 90 * D, v: 0.8 },             // the engineer walks the tunnel (screen-left)
  13: { p0: rel(STREET, 18.0, 0, 3.0), yaw: -90 * D, v: 0.75, stop: 2.4 }, // a woman walks to the pump (screen-right)
  14: { p0: RZ(-3.0, 5.5), yaw: 90 * D, v: 0.75 },                      // families on the embankment (screen-left)
  15: { p0: RZ(3.0, 5.5), yaw: -90 * D, v: 0.7 },                       // today's tourists (screen-right)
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
const DOF_BY_SHOT: Record<number, number> = { 12: 0, 7: 3, 9: 3 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 2;
