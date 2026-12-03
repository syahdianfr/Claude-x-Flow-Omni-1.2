// "The Tower Built in 410 Days": places, shots, walkers and lens, timed to the cloned VO
// (shorts/empire/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
// the camera moving. Every walking shot has a lead walker path (WALKS: start, heading, speed); the cast (cast.ts) and
// the camera (compositions/world.html, via NUS.walkAt) both read it, so the camera tracks the walker exactly. Shot
// starts are (sentence, offset s) or (sentence, word) and resolve from assets/data/sentences.json (voice/assemble.py).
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
export const TOTAL = Math.ceil((ST[ST.length - 1].e + 0.9) * FPS);

// ---------------- places (far apart in one scene; each set is only shown in its own shots) ----------------
// Manhattan axes: avenues run along z ("uptown" = +z), streets along x. Heights in metres; the high sets keep their
// walking level at the real height with the city's street grid at y = 0 below.
export const AVENUE: V3 = [0, 0, 0];          // 1929: a Midtown avenue, setback towers with derricks racing up, the Chrysler Building at the far end
export const CROWN: V3 = [3000, 240, 0];      // inside / outside the Chrysler crown (its floor at 240 m): the secret spire
export const LOT: V3 = [6000, 0, 0];          // March 1930: the empty lot at Fifth Avenue and 34th Street, a board fence and its gate
export const FRAME: V3 = [9000, 250, 0];      // the steel frame at about 250 m: the beam the ironworker walks
export const SITE: V3 = [0, 0, 3000];         // the street at the site: a truck of steel, the derrick, the frame behind the fence
export const ROOF: V3 = [3000, 46, 3000];     // a neighbouring rooftop across 34th Street: the frame climbing floor by floor
export const BASE: V3 = [6000, 0, 3000];      // 1931: Fifth Avenue at the foot of the finished tower
export const DECK: V3 = [9000, 320, 3000];    // the 86th-floor observation deck, the mooring mast above it
export const CORR: V3 = [0, 0, 6000];         // an empty office corridor
export const NIGHTF: V3 = [3000, 0, 6000];    // an empty office floor at night
export const RCA: V3 = [6000, 260, 6000];     // 1932: a beam high on another tower, the Empire State far away
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
/** where the Empire State Building stands in each set that shows it (centre of its base, ground y = 0) */
export const ESB_AT: Record<string, V3> = {
  site: rel(SITE, 0, 0, 52), roof: [ROOF[0], 0, ROOF[2] + 300], base: rel(BASE, 0, 0, 20), deck: [DECK[0], 0, DECK[2]],
  rca: [RCA[0] + 120, 0, RCA[2] + 1450], frame: [FRAME[0], 0, FRAME[2]],
};
export const CHRYSLER_AT: V3 = rel(AVENUE, -34, 0, 650);
export const A = { AVENUE, CROWN, LOT, FRAME, SITE, ROOF, BASE, DECK, CORR, NIGHTF, RCA, ESB_AT, CHRYSLER_AT };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon";
export type SetName = "avenue" | "crown" | "lot" | "frame" | "site" | "roof" | "base" | "deck" | "corr" | "nightf" | "rca";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "avenue", { sunAz: 145, sunEl: 38, fogNear: 300, fogFar: 2600 }],      // 1 1929: two builders stride down the avenue, towers racing up
  [1, -0.1, "interior", "crown", { sunAz: 140 }],                                         // 2 the spire built in secret inside the crown
  [1, "raising", "day", "crown", { sunAz: 150, sunEl: 34, fogNear: 400, fogFar: 3200 }],  // 3 raised in about ninety minutes (insert)
  [2, -0.1, "day", "avenue", { sunAz: 150, sunEl: 40, fogNear: 300, fogFar: 2600 }],      // 4 its record lasted less than a year: a newsboy, the Chrysler behind
  [3, -0.1, "day", "lot", { sunAz: 140, sunEl: 36, fogNear: 200, fogFar: 1800 }],         // 5 March 1930: surveyors on the empty lot
  [4, -0.1, "grey", "lot", { sunAz: 140, fogNear: 150, fogFar: 1400 }],                   // 6 the Depression: the line of workers through the gate
  [5, -0.1, "day", "frame", { sunAz: 145, sunEl: 42, fogNear: 500, fogFar: 3400 }],       // 7 walking the high steel
  [6, -0.1, "day", "site", { sunAz: 140, sunEl: 40, fogNear: 300, fogFar: 2200 }],        // 8 just in time, straight up
  [7, -0.1, "day", "roof", { sunAz: 145, sunEl: 38, fogNear: 400, fogFar: 2800 }],        // 9 four and a half floors a week (time-lapse)
  [8, -0.1, "day", "base", { sunAz: 150, sunEl: 44, fogNear: 400, fogFar: 3000 }],        // 10 410 days: the finished tower
  [9, -0.1, "day", "base", { sunAz: 140, sunEl: 40, fogNear: 300, fogFar: 2600 }],        // 11 under budget
  [10, -0.1, "grey", "deck", { sunAz: 140, fogNear: 400, fogFar: 3000 }],                 // 12 a mooring mast for airships
  [10, "one", "grey", "deck", { sunAz: 150, fogNear: 400, fogFar: 3000 }],                // 13 one held on for three minutes in the wind
  [11, -0.1, "interior", "corr", { sunAz: 150 }],                                         // 14 the Empty State Building
  [12, -0.1, "night", "nightf", { sunAz: 150, sunEl: 30 }],                               // 15 lights on in empty floors
  [13, -0.1, "day", "base", { sunAz: 145, sunEl: 40, fogNear: 400, fogFar: 3000 }],       // 16 tallest for almost forty years
  [14, -0.1, "day", "rca", { sunAz: 150, sunEl: 40, fogNear: 600, fogFar: 4200 }],        // 17 the lunch beam that wasn't here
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
/** crossfades (frames) at place / time changes */
export const XFADE: Record<number, number> = { 2: 10, 4: 10, 5: 12, 7: 10, 8: 10, 9: 10, 10: 12, 12: 12, 14: 12, 15: 12, 16: 12, 17: 12 };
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

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s;
 *  lope = lunar gait (a springy hop on every step) */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(AVENUE, 11, 0, 8), yaw: 180 * D, v: 1.25 },              // two builders stride down the west sidewalk toward us
  2: { p0: rel(CROWN, -7.5, 0, -2.4), yaw: 90 * D, v: 0.9 },               // two workers carry a spire section across the crown floor
  4: { p0: rel(AVENUE, -10.6, 0, 150), yaw: 180 * D, v: 1.3 },            // a newsboy runs toward us, the Chrysler Building behind him
  5: { p0: rel(LOT, -9, 0, 22), yaw: 90 * D, v: 1.1 },                // surveyors walk across the empty lot
  6: { p0: rel(LOT, 0, 0, 4.6), yaw: 0, v: 1.1 },                    // the line of workers comes through the gate toward us
  7: { p0: rel(FRAME, -5, 0, 0), yaw: 90 * D, v: 0.9 },               // the ironworker walks the edge beam
  8: { p0: rel(SITE, -6, 0, 0), yaw: 90 * D, v: 1.1 },                // the foreman walks beside the truck as the steel goes up
  9: { p0: rel(ROOF, -5, 0, 0), yaw: 90 * D, v: 1.0 },                // a worker crosses the neighbouring roof; the frame climbs behind
  10: { p0: rel(BASE, -6, 0, -12), yaw: 90 * D, v: 1.1 },             // workers walk out along Fifth Avenue under the finished tower
  11: { p0: rel(BASE, 1, 0, -9.35), yaw: 180 * D, v: 1.0 },            // the accountant walks out with his ledger
  12: { p0: rel(DECK, -5, 0, -9.5), yaw: 90 * D, v: 1.0 },            // a visitor walks the 86th-floor deck
  13: { p0: [DECK[0] - 2.4, 373, DECK[2] - 4.4], yaw: 90 * D, v: 0.7 },            // the mooring crew on the platform at the top, holding his hat
  14: { p0: rel(CORR, 0, 0, 22), yaw: 180 * D, v: 1.1 },              // a lone office worker down the empty corridor
  15: { p0: rel(NIGHTF, -12, 0, 8.15), yaw: 90 * D, v: 1.25 },             // the night janitor switches the lights on
  16: { p0: rel(BASE, -10, 0, -12), yaw: 90 * D, v: 1.15 },            // one passer-by, decade after decade
  17: { p0: rel(RCA, 2, 0, 0), yaw: 90 * D, v: 1.0, stop: 3.4 },     // ironworkers walk the beam and sit down to lunch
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
/** ground height under a walker (the LM ladder and footpad) */
export const groundAt = (id: number, x: number, z: number, y0: number) => {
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
/** lunar lope: a springy hop on every step (peaks mid-step), metres */
export const lopeAt = (t: number, off = 0) => 0.16 * Math.abs(Math.sin(Math.PI * 2 * walkPhase(t, off)));
/** shot 3: how far the Chrysler spire has risen out of the crown (m, 0 = hidden, 37 = up) */
export const spireAt = (t: number) => { const [fa, fb] = shotSpan(3), u = (t - fa / FPS) / ((fb - fa) / FPS - 0.3); return 37 * smooth(Math.min(1, Math.max(0, u * 1.08 - 0.04))); };
/** shot 9: storeys of the frame standing at t (the time-lapse climbs from 24 to 86) */
export const floorsAt = (t: number) => { const [fa, fb] = shotSpan(9), u = clamp01((t - fa / FPS) / ((fb - fa) / FPS)); return Math.round(24 + 62 * u); };
/** shot 8: the beam's height on the derrick hook above the street */
export const liftAt = (t: number) => { const [fa, fb] = shotSpan(8), u = clamp01((t - fa / FPS - 0.6) / ((fb - fa) / FPS - 0.6)); return 1.6 + 46 * u * u; };
export const walkAt = (id: number, t: number): V3 => {
  const w = WALKS[id];
  if (!w) return [0, 0, 0];
  const d = walkDist(id, t), [dx, dz] = walkDir(id), x = w.p0[0] + dx * d, z = w.p0[2] + dz * d;
  return [x, groundAt(id, x, z, w.p0[1]), z];
};

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 5, 2: 6, 3: 2, 4: 5, 5: 5, 6: 6, 7: 3, 8: 4, 9: 3, 10: 4, 11: 6, 12: 3, 13: 3, 14: 6, 15: 6, 16: 4, 17: 3 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
