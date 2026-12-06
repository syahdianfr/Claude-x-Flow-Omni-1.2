// "The Two Missing Digits" (Y2K): places, shots, walkers and lens, timed to the cloned VO
// (shorts/y2k/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
// the camera moving. Every walking shot has a lead walker path (WALKS: start, heading, speed); the cast (cast.ts) and
// the camera (compositions/world.html, via NUS.walkAt) both read it. Shot starts are (sentence, offset s) or
// (sentence, word) and resolve from assets/data/sentences.json (voice/assemble.py).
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
export const MAIN: V3 = [0, 0, 0];            // a small-town Main Street on New Year's Eve 1999, at night
export const MARKET: V3 = [3000, 0, 0];       // a supermarket car park, late 1999
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, 40 m apart in one group:
export const MFRAME: V3 = [6000, 0, 0];       //   a 1960s computer room: tape drives, a console, a keypunch
export const OFFICE: V3 = [6000, 0, 40];      //   a 1999 office of cubicles and beige computers
export const VIDEO: V3 = [6000, 0, 80];       //   a video rental store
export const SLOTS: V3 = [6000, 0, 120];      //   a racetrack slot hall in Delaware
export const SERVER: V3 = [6000, 0, 160];     //   a server room today
export const SUBURB: V3 = [9000, 0, 0];       // a suburban street (day: the station wagon; dusk: power lines)
export const WALLST: V3 = [0, 0, 3000];       // a financial-district street with a big board, December 1999
export const AIRPORT: V3 = [3000, 0, 3000];   // an airport apron at dusk, an airliner with airstairs
export const SF: V3 = [9000, 0, 3000];        // a city street with a glass office (day, and dawn on 1 January 2000)
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { MAIN, MARKET, INSIDE, MFRAME, OFFICE, VIDEO, SLOTS, SERVER, SUBURB, WALLST, AIRPORT, SF };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon";
export type SetName = "main" | "market" | "inside" | "suburb" | "wallst" | "airport" | "sf";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "wallst", { sunAz: 150, sunEl: 30, fogNear: 200, fogFar: 1500 }],       // 1 December 1999: printouts under a board blinking 99
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 2 the 1960s: past the tape drives
  [2, -0.1, "interior", "inside", { sunAz: -150 }],                                         // 3 a punch card with the year in two columns
  [3, -0.1, "day", "suburb", { sunAz: 140, sunEl: 40, fogNear: 200, fogFar: 1600 }],        // 4 the odometer rolls 99999 -> 00000
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 5 1999 office: every screen goes sepia, 1900
  [5, -0.1, "golden", "suburb", { sunAz: 25, sunEl: 7, fogNear: 120, fogFar: 1200, charTint: [0.62, 0.52, 0.56] }], // 6 dusk: the grid flickers
  [6, -0.1, "day", "sf", { sunAz: 145, sunEl: 42, fogNear: 200, fogFar: 1600 }],            // 7 retired programmers walk back to work
  [7, -0.1, "day", "market", { sunAz: 140, sunEl: 36, fogNear: 200, fogFar: 1600 }],        // 8 a family stockpiles water and food
  [8, -0.1, "golden", "airport", { sunAz: 30, sunEl: 6, fogNear: 300, fogFar: 2600, charTint: [0.7, 0.58, 0.58] }], // 9 New Year's Eve: the official boards a plane
  [9, -0.1, "night", "main", { sunAz: -40, sunEl: 25, fogNear: 60, fogFar: 600 }],          // 10 midnight on Main Street: the lights stay on
  [11, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 11 the video store's ninety-one-thousand-dollar receipt
  [12, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 12 Delaware: the slot machines go dark
  [13, -0.1, "dawn", "sf", { sunAz: 40, sunEl: 8, fogNear: 150, fogFar: 1600 }],            // 13 dawn, 1 January 2000: tired programmers go home
  [14, -0.1, "interior", "inside", { sunAz: 150, charTint: [0.8, 0.86, 1.0] }],             // 14 today: a date circled on the server-room wall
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
/** crossfades (frames) at place / time changes (hard cut from the tape drives to the keypunch: same room) */
export const XFADE: Record<number, number> = { 2: 14, 4: 12, 5: 12, 6: 12, 7: 12, 8: 12, 9: 12, 10: 14, 11: 12, 12: 10, 13: 14, 14: 16 };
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
const wtOr = (i: number, word: string, fb: number) => { try { return wt(i, word); } catch { return ST[i].s + fb; } };

// ---------------- story beats ----------------
/** the punch card comes up to the lens on "code" (after the keypunch clacks) */
export const T_CARD = wtOr(2, "code", 2.6) - 0.2;
/** the odometer: 99999 on "nine" ... rolls over to 00000 on "zero" */
export const T_ROLL = wtOr(3, "zero", 3.6) - 0.15;
/** the screens of the 1999 office turn to sepia 1900 from "double" to "hundred" */
export const T_SEPIA0 = wtOr(4, "double", 1.6) - 0.1, T_SEPIA1 = wtOr(4, "hundred", 3.2);
/** the dusk street: lamps and windows flicker on "grids" ... "backwards" */
export const T_FLICK0 = wtOr(5, "grids", 1.4) - 0.1, T_FLICK1 = wtOr(5, "backwards", 4.0) + 0.3;
/** midnight: the countdown ends and the fireworks go up on "midnight" */
export const T_MIDNIGHT = wtOr(9, "midnight", 0.5) - 0.12;
/** the receipt spools out of the register from "billed" */
export const T_RECEIPT = wtOr(11, "billed", 2.4) - 0.2;
/** the slot machines go dark on "stopped" */
export const T_DARK = wtOr(12, "stopped", 2.0) - 0.1;
/** the date is circled as she reaches it, on "January nineteenth" */
export const T_CIRCLE = wtOr(14, "nineteenth", 3.0) - 0.4;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(WALLST, 1.4, 0, -10), yaw: 0, v: 1.3 },                       // office workers hurry up the street with armfuls of printouts
  2: { p0: rel(MFRAME, 4.2, 0, 2.5), yaw: -90 * D, v: 1.0 },                 // two programmers walk past the tape drives (screen-right)
  3: { p0: rel(MFRAME, 1.43, 0, -0.6), yaw: 90 * D, v: 0.95, stop: 1.33 }, // she walks to the keypunch (screen-left), holds up the card
  4: { p0: rel(SUBURB, 29.18, 0, 3.56), yaw: 0, v: 1.0, stop: 2.64 },         // seen from the driver's seat: he walks up the drive to the wagon's nose
  5: { p0: rel(OFFICE, 5.0, 0, 0), yaw: -90 * D, v: 0.95 },                  // a worker walks the aisle as the screens turn sepia
  6: { p0: rel(SUBURB, 70, 0, 4.1), yaw: -90 * D, v: 0.9 },                  // a couple walks home at dusk under the power lines (screen-right)
  7: { p0: rel(SF, 10.4, 0, 166.5), yaw: 0, v: 0.85 },                         // retired programmers walk to the glass office (profile)
  8: { p0: rel(MARKET, 2.7, 0, 24), yaw: 180 * D, v: 0.95 },                 // a family pushes its trolley of water across the car park, toward us
  9: { p0: rel(AIRPORT, -9.0, 0, 0), yaw: 90 * D, v: 1.15 },                // the official walks across the apron to the airstairs and climbs
  10: { p0: rel(MAIN, 2.0, 0, -8), yaw: 0, v: 0.9, stop: stopAt(10, 0.9, 0.3) }, // a couple weaves through the New Year's crowd, then stops to look up
  11: { p0: rel(VIDEO, -0.9, 0, -0.9), yaw: -90 * D, v: 0.95, stop: 1.7 },     // a customer walks to the counter with his tape
  12: { p0: rel(SLOTS, 5.5, 0, 0), yaw: -90 * D, v: 0.9 },                   // a gambler walks the aisle of slot machines
  13: { p0: rel(SF, 10.2, 0, 188), yaw: 0, v: 0.7 },                        // dawn: the programmers walk out with their coffee, toward us
  14: { p0: rel(SERVER, -0.45, 0, 4.34), yaw: 0, v: 0.9, stop: 1.56 },            // a young programmer walks the aisle to the wall calendar
};
/** the airstairs (shot 9): the foot of the stairs on the walker's line, 0.6 m deep per two steps, rising 0.36 m */
export const STAIR_X = AIRPORT[0] - 4.5, STAIR_RISE = 0.18 / 0.28;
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
/** ground height under a walker (shot 9: up the airstairs) */
export const groundAt = (id: number, x: number, _z: number, y0: number) => (id === 9 && x > STAIR_X ? y0 + Math.min(5.0, (x - STAIR_X) * STAIR_RISE) : y0);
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
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 5, 3: 6, 4: 0, 5: 5, 6: 4, 7: 4, 8: 4, 9: 3, 10: 4, 11: 6, 12: 5, 13: 4, 14: 6 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
