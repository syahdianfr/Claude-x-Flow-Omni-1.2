// "The Day New York Walked Home": places, shots, walkers and lens, timed to the cloned VO
// (shorts/wtc/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
// the camera moving; both impacts are shown, from the ground, at a distance, with walkers in the foreground. Every
// walking shot has a lead walker path (WALKS: start, heading, speed); the cast (cast.ts) and the camera
// (compositions/world.html, via NUS.walkAt) both read it. Shot starts are (sentence, offset s) or (sentence, word) and
// resolve from assets/data/sentences.json (voice/assemble.py).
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
// Manhattan axes: avenues run along z (north = +z), streets along x, WEST = +x (looking north, +x is screen-left).
export const PLAZA: V3 = [0, 0, 0];           // 1973-74: the WTC plaza, the towers just finished
export const STREET: V3 = [3000, 0, 0];       // 2001: a downtown avenue running south to the towers
export const HARBOR: V3 = [6000, 4, 0];       // the Brooklyn waterfront promenade across the river (walk level 4 m)
export const TVSHOP: V3 = [9000, 0, 0];       // a Midtown street: a store window of televisions
export const STAIR: V3 = [0, 60, 3000];       // an office stairwell inside the tower (top landing at 60 m)
export const FIREH: V3 = [3000, 0, 3000];     // a firehouse apparatus bay
export const BRIDGE: V3 = [6000, 15, 3000];   // the promenade of a suspension bridge to Brooklyn (15 m over the water)
export const PIER: V3 = [9000, 2, 3000];      // a Lower Manhattan pier: ferries and tugs
export const AIRF: V3 = [0, 0, 6000];         // Gander airfield: rows of parked airliners
export const GANDER: V3 = [3000, 0, 6000];    // a street in Gander
export const YARD: V3 = [6000, 0, 6000];      // the debris yard, October 2001
export const MEM: V3 = [9000, 0, 6000];       // the Memorial plaza and One World Trade Center
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
/** the WTC site centre in each set that shows it (North Tower at +36, +66; South Tower at -36, -66) */
export const WTC_AT: Record<string, V3> = {
  plaza: rel(PLAZA, 0, 0, -170), street: rel(STREET, -10, 0, -1500), harbor: rel(HARBOR, 1500, -4, -420), bridge: rel(BRIDGE, -350, -15, -1700), pier: rel(PIER, -1500, -2, -280),
};
export const NT_OFF: V3 = [36, 0, 66], ST_OFF: V3 = [-36, 0, -66];
export const ONE_AT: V3 = rel(MEM, -60, 0, 420); // One WTC beside the Memorial
export const POOL_AT: V3 = rel(MEM, 0, 0, -40);
export const A = { PLAZA, STREET, HARBOR, TVSHOP, STAIR, FIREH, BRIDGE, PIER, AIRF, GANDER, YARD, MEM, WTC_AT, ONE_AT, POOL_AT };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon";
export type SetName = "plaza" | "street" | "harbor" | "tvshop" | "stair" | "fireh" | "bridge" | "pier" | "airf" | "gander" | "yard" | "mem";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "plaza", { sunAz: 140, sunEl: 40, fogNear: 500, fogFar: 4200 }],      // 1 1973: the towers open
  [1, -0.1, "day", "plaza", { sunAz: 150, sunEl: 44, fogNear: 600, fogFar: 4600 }],      // 2 1974: the wire-walker
  [2, -0.1, "day", "street", { sunAz: 125, sunEl: 34, fogNear: 700, fogFar: 5200 }],     // 3 a clear morning; a jet overhead
  [3, -0.1, "day", "street", { sunAz: 125, sunEl: 34, fogNear: 700, fogFar: 5200 }],     // 4 8:46: the North Tower
  [4, -0.1, "day", "harbor", { sunAz: 205, sunEl: 34, fogNear: 900, fogFar: 6000 }],     // 5 9:03: the South Tower, from Brooklyn
  [5, -0.1, "day", "tvshop", { sunAz: 140, sunEl: 36, fogNear: 300, fogFar: 2600 }],     // 6 the Pentagon, Flight 93: a store window of televisions
  [6, -0.1, "interior", "stair", { sunAz: 150 }],                                        // 7 down the stairs
  [7, -0.1, "interior", "stair", { sunAz: 150 }],                                        // 8 firefighters going up
  [8, -0.1, "grey", "street", { sunAz: 125, fogNear: 120, fogFar: 1500 }],               // 9 10:28: both towers down, the cloud
  [9, -0.1, "interior", "fireh", { sunAz: 150 }],                                        // 10 2,977; 343 firefighters
  [10, -0.1, "day", "bridge", { sunAz: 200, sunEl: 30, fogNear: 600, fogFar: 5200 }],    // 11 walking home across the bridges
  [11, -0.1, "day", "pier", { sunAz: 210, sunEl: 28, fogNear: 600, fogFar: 5200 }],      // 12 the boatlift
  [12, -0.1, "day", "airf", { sunAz: 150, sunEl: 26, fogNear: 600, fogFar: 4800 }],      // 13 every plane had to land
  [13, -0.1, "golden", "gander", { sunAz: 110, sunEl: 14, fogNear: 300, fogFar: 3000 }], // 14 Gander
  [14, -0.1, "grey", "yard", { sunAz: 140, fogNear: 60, fogFar: 700 }],                  // 15 the pear tree in the rubble
  [15, -0.1, "day", "mem", { sunAz: 145, sunEl: 40, fogNear: 600, fogFar: 4600 }],       // 16 the Memorial pools
  [16, -0.1, "day", "mem", { sunAz: 145, sunEl: 40, fogNear: 600, fogFar: 5200 }],       // 17 One World Trade Center
];
const startOf = (sent: number, at: At) => {
  if (typeof at === "number") return ST[sent].s + at;
  const [w, n] = at.split("#");
  return wt(sent, w, n ? +n : 0) - 0.1;
};
export const SHOTS: ShotDef[] = PLAN.map(([s, at, light, set, extra], i) => {
  const a = i === 0 ? 0 : W(startOf(s, at));
  const nx = PLAN[i + 1], b = nx ? W(startOf(nx[0], nx[1])) : TOTAL;
  return { id: i + 1, a, b, light, set, ...(extra ?? {}) };
});
/** crossfades (frames) at place / time changes (none into the impacts: hard cuts) */
export const XFADE: Record<number, number> = { 3: 14, 6: 10, 7: 10, 9: 12, 10: 12, 11: 12, 12: 12, 13: 12, 14: 12, 15: 12, 16: 16 };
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

// ---------------- the two impacts ----------------
/** AA11 into the North Tower's north face (floors 93-99, ~355 m), flying south at 200 m/s, at the word "crashed" */
export const T_IMPACT1 = wt(3, "crashed") + 0.15;
/** UA175 into the South Tower's south face (floors 77-85, ~300 m), from the south-southwest at 260 m/s, banked left, at "hit" */
export const T_IMPACT2 = wt(4, "hit") + 0.12;
export type Flight = { hit: V3; dir: V3; v: number; climb: number; roll: number; tI: number };
const nrm = (v: V3): V3 => { const l = Math.hypot(...v); return [v[0] / l, v[1] / l, v[2] / l]; };
/** a flight in a set's coordinates (the WTC site centre wtc) */
export const flight1 = (wtc: V3): Flight => ({ hit: [wtc[0] + NT_OFF[0], 355, wtc[2] + NT_OFF[2] + 31.7], dir: nrm([0.04, 0, -1]), v: 200, climb: 0.05, roll: 0.05, tI: T_IMPACT1 });
export const flight2 = (wtc: V3): Flight => ({ hit: [wtc[0] + ST_OFF[0], 300, wtc[2] + ST_OFF[2] - 31.7], dir: nrm([0.32, 0, 1]), v: 260, climb: 0.04, roll: -0.65, tI: T_IMPACT2 });
/** where the plane is at t (before impact; descending gently along the path), and its heading yaw */
export const planeAt = (f: Flight, t: number): V3 => {
  const d = f.v * (f.tI - t);
  return [f.hit[0] - f.dir[0] * d, f.hit[1] + f.climb * d, f.hit[2] - f.dir[2] * d];
};

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(PLAZA, -12, 0, 400), yaw: 0, v: 1.2 },                 // office workers cross the plaza, away from the towers toward us
  2: { p0: rel(PLAZA, -560, 0, -171.9), yaw: 0, v: 1.0, stop: 3.4 },  // passers-by cross a street east of the site, stop and look up at the wire
  3: { p0: rel(STREET, -13.5, 0, 0), yaw: 0, v: 1.25 },                // a commuter with a coffee walks north, the towers behind him
  4: { p0: rel(STREET, -9, 0, 380), yaw: 90 * D, v: 1.15, stop: 1.15 * (T_IMPACT1 + 0.5 - shotSpan(4)[0] / FPS) }, // three walkers cross the avenue; they stop at the impact
  5: { p0: rel(HARBOR, -1, 0, 6), yaw: 180 * D, v: 1.0, stop: 1.0 * (T_IMPACT2 + 0.4 - shotSpan(5)[0] / FPS) },   // two walkers along the Brooklyn promenade stop at the railing
  6: { p0: rel(TVSHOP, -2.1, 0, -1.8), yaw: 90 * D, v: 1.05, stop: 1.1 },// passers-by walk past the store window and stop
  7: { p0: rel(STAIR, 0.45, 0, 0.6), yaw: 0, v: 0.62 },                // office workers walk down the stairs toward us
  8: { p0: rel(STAIR, -0.55, 0, 7.6), yaw: 180 * D, v: 0.55 },         // firefighters climb toward us
  9: { p0: rel(STREET, -13.5, 0, 160), yaw: 0, v: 1.2 },               // people walk away from the cloud toward us
  10: { p0: rel(FIREH, -4.4, 0, 15), yaw: 180 * D, v: 0.6 },              // a firefighter walks slowly along the rack of helmets
  11: { p0: rel(BRIDGE, 0.3, 0, 40), yaw: 0, v: 1.15 },                // the crowd walks across the bridge toward Brooklyn
  12: { p0: rel(PIER, 14, 0, 1.2), yaw: 105 * D, v: 1.15 },                // people walk out along the pier to the ferry
  13: { p0: rel(AIRF, 2, 0, 14), yaw: 0, v: 1.1 },                     // passengers walk across the apron from their plane
  14: { p0: rel(GANDER, -6, 0, 0.6), yaw: 90 * D, v: 1.0 },            // townspeople walk passengers home
  15: { p0: rel(YARD, -5, 0, 0), yaw: 90 * D, v: 0.75 },               // two workers push the tree on a cart
  16: { p0: rel(MEM, -10, 0, -6.8), yaw: 90 * D, v: 0.9 },       // visitors walk the parapet of the pool
  17: { p0: rel(MEM, -6, 0, 8), yaw: 180 * D, v: 0.95 },              // visitors walk off the plaza; the camera rises to the tower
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
/** the stairwell: one long flight going down along +z from the top landing (z = STAIR + 0) */
export const STAIR_N = 34, STAIR_H = 0.18, STAIR_D = 0.28;
export const stairY = (z: number) => STAIR[1] - Math.max(0, Math.min(STAIR_N, (z - STAIR[2]) / STAIR_D)) * STAIR_H;
/** ground height under a walker */
export const groundAt = (id: number, x: number, z: number, y0: number) => {
  if (id === 7 || id === 8) return stairY(z);
  return y0;
};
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

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 2, 3: 4, 4: 3, 5: 3, 6: 6, 7: 6, 8: 6, 9: 4, 10: 6, 11: 4, 12: 4, 13: 4, 14: 5, 15: 5, 16: 4, 17: 3 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
