// "The Decade America Logged On": places, shots, walkers and lens, timed to the cloned VO
// (shorts/online/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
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
export const MAIN: V3 = [0, 0, 0];            // a small-town Main Street: 1990 (payphone, newspaper boxes) and today
export const CAMPUS: V3 = [3000, 0, 0];       // a snowy university quad, January 1993: the computing lab's hall
export const HOUSE: V3 = [6000, 0, 0];        // a 1990s house: the den with the family computer (rooms below)
export const KITCHEN: V3 = [6000, 0, 40];     //   its kitchen with the wall phone
export const COLLECT: V3 = [6000, 0, 80];     //   a collector's room: a wall case of broken laser pointers
export const SUBURB: V3 = [9000, 0, 0];       // a suburban street of mailboxes (day; dusk with screens in the windows)
export const WALLST: V3 = [0, 0, 3000];       // a financial-district street: a columned exchange, a big board
export const GARNW: V3 = [3000, 0, 3000];     // a house with a garage near Seattle, evergreens, overcast
export const GARCA: V3 = [6000, 0, 3000];     // a house with a garage in Menlo Park, palms, sun
export const SF: V3 = [9000, 0, 3000];        // a San Francisco street, 1999-2000: warehouses, billboards, a glass office
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { MAIN, CAMPUS, HOUSE, KITCHEN, COLLECT, SUBURB, WALLST, GARNW, GARCA, SF };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon";
export type SetName = "main" | "campus" | "house" | "suburb" | "wallst" | "garnw" | "garca" | "sf";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "main", { sunAz: 140, sunEl: 40, fogNear: 200, fogFar: 1600 }],      // 1 1990: Main Street, a payphone; nobody online
  [1, -0.1, "snow", "campus", { sunAz: 150, sunEl: 26, fogNear: 120, fogFar: 1200 }],   // 2 1993: students carry Mosaic out on floppies
  [2, -0.1, "interior", "house", { sunAz: 150 }],                                        // 3 the den: plug into the phone line; the screech
  [3, -0.1, "interior", "house", { sunAz: -150 }],                                       // 4 the kitchen: Mum picks up the phone
  [4, -0.1, "day", "suburb", { sunAz: 135, sunEl: 38, fogNear: 200, fogFar: 1600 }],     // 5 AOL discs in every mailbox
  [5, -0.1, "day", "wallst", { sunAz: 160, sunEl: 50, fogNear: 200, fogFar: 1500 }],     // 6 1995: Netscape's first day on the board
  [6, -0.1, "grey", "garnw", { sunAz: 140, fogNear: 60, fogFar: 700 }],                  // 7 a garage near Seattle: books by mail
  [7, -0.1, "day", "suburb", { sunAz: 215, sunEl: 34, fogNear: 200, fogFar: 1600 }],     // 8 eBay: a parcel from the mailbox
  [8, -0.1, "interior", "house", { sunAz: 150 }],                                        // 9 the wall case of broken laser pointers
  [9, -0.1, "day", "garca", { sunAz: 130, sunEl: 44, fogNear: 200, fogFar: 1600 }],      // 10 1998: a garage in Menlo Park
  [10, -0.1, "day", "sf", { sunAz: 145, sunEl: 42, fogNear: 200, fogFar: 1600 }],        // 11 1999: money pours in
  [11, -0.1, "day", "sf", { sunAz: 145, sunEl: 42, fogNear: 200, fogFar: 1600 }],        // 12 March 2000: the bubble bursts
  [12, -0.1, "grey", "sf", { sunAz: 140, fogNear: 80, fogFar: 900 }],                    // 13 boxes out of the offices
  [13, -0.1, "golden", "suburb", { sunAz: 20, sunEl: 7, fogNear: 120, fogFar: 1200, charTint: [0.8, 0.66, 0.66] }],   // 14 dusk: screens glowing in every window
  [14, -0.1, "day", "main", { sunAz: 140, sunEl: 40, fogNear: 200, fogFar: 1600 }],      // 15 today: Main Street, a phone in every hand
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
/** crossfades (frames) at place / time changes (hard cuts into the kitchen and onto the bubble) */
export const XFADE: Record<number, number> = { 2: 12, 3: 12, 5: 12, 6: 12, 7: 12, 8: 10, 9: 10, 10: 12, 11: 12, 13: 12, 14: 14, 15: 16 };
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
/** the modem handshake: after "...and waited for this." until the next sentence */
export const T_SCREECH = ST[2].e + 0.12, T_SCREECH_END = ST[3].s - 0.15;
/** the browser page comes up on the den's screen when the handshake ends */
export const T_CONNECT = T_SCREECH_END - 0.25;
/** Mum lifts the receiver of the kitchen phone */
export const T_PICKUP = wtOr(3, "nobody", 1.2) - 0.3;
/** the big board's line climbs from "sold" to "billion" */
export const T_BOARD0 = wtOr(5, "sold", 3.4), T_BOARD1 = wtOr(5, "billion", 7.2) + 0.4;
/** the bubble over the street pops on "burst" */
export const T_POP = wtOr(11, "burst", 2.2) + 0.05;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
/** Mum reaches the wall phone just as she lifts the receiver */
const STOP4 = Math.max(0.6, 0.95 * (T_PICKUP - 0.15 - shotSpan(4)[0] / FPS));
/** the collector stops with time left to slot the new pointer in (1 s) before the cut */
const STOP9 = Math.max(0.6, Math.min(2.8, 0.8 * (SHOTS[8].b / FPS - 1.35 - shotSpan(9)[0] / FPS)));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(MAIN, 11.4, 0, -4), yaw: 0, v: 1.2 },                   // townspeople walk up the pavement past the payphone, toward us
  2: { p0: rel(CAMPUS, 0.3, 0, -34), yaw: 0, v: 1.1 },                 // students walk away from the lab across the snowy quad, toward us
  3: { p0: rel(HOUSE, -1.2, 0, 0.6), yaw: 90 * D, v: 1.0, stop: 3.6 },  // a teenager walks across the den to the computer (screen-left)
  4: { p0: rel(KITCHEN, -3.4 + STOP4, 0, 0.6), yaw: -90 * D, v: 0.95, stop: STOP4 }, // Mum walks to the wall phone (screen-right) and lifts it
  5: { p0: rel(SUBURB, -66, 0, 4.1), yaw: 90 * D, v: 1.0 },             // the mail carrier walks along the pavement past the mailboxes (screen-left)
  6: { p0: rel(WALLST, 1.4, 0, -10), yaw: 0, v: 1.3 },                  // traders hurry up the street toward us, the board behind them
  7: { p0: rel(GARNW, -1.2, 0, 2.5), yaw: 180 * D, v: 0.9 },             // he carries parcels out of the garage toward us, to the car
  8: { p0: rel(SUBURB, 22, 0, 1.6), yaw: 0, v: 0.95 },                  // a man walks back up his path from the mailbox with a parcel
  9: { p0: rel(COLLECT, -0.2 - STOP9, 0, 1.3), yaw: 90 * D, v: 0.8, stop: STOP9 }, // the buyer walks along his wall case and adds one (screen-left)
  10: { p0: rel(GARCA, -9, 0, -5.2), yaw: 90 * D, v: 1.0 },              // two students carry computers up the drive to the garage (screen-left)
  11: { p0: rel(SF, 10.4, 0, -12), yaw: 0, v: 1.1 },                    // young workers stroll toward us as banknotes rain down
  12: { p0: rel(SF, 10.4, 0, 70), yaw: 0, v: 1.0, stop: 1.0 * (T_POP + 0.25 - shotSpan(12)[0] / FPS) }, // they stop when the bubble pops
  13: { p0: rel(SF, 10.2, 0, 188), yaw: 0, v: 0.9 },                    // office workers walk out with their boxes, past empty windows
  14: { p0: rel(SUBURB, 84, 0, 4.1), yaw: -90 * D, v: 0.9 },            // a couple walks home at dusk past the glowing windows (screen-right)
  15: { p0: rel(MAIN, 11.4, 0, -4), yaw: 0, v: 1.15 },                  // the same street today: everyone walks with a phone; we rise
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
/** ground height under a walker */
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

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 4, 3: 6, 4: 6, 5: 4, 6: 4, 7: 5, 8: 4, 9: 6, 10: 4, 11: 4, 12: 3, 13: 4, 14: 4, 15: 3 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
