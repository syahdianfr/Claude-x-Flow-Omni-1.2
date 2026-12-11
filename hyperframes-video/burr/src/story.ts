// "The Dog Who Invented Velcro" (de Mestral's burrs, 1941, to strap shoes today): places, shots, walkers and
// lens, timed to the cloned VO (shorts/burr/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL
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
export const ALPS: V3 = [0, 0, 0];            // a Swiss mountain meadow, 1941: a dirt path, burdock clumps, spruces, snowy peaks
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, far apart in one group:
export const WORK: V3 = [6000, 0, 0];         //   George's workshop: a desk with a microscope under the window, a workbench
export const LOOM: V3 = [6000, 0, 80];        //   a Lyon weaver's room with a big hand loom
export const RUNWAY: V3 = [6000, 0, 160];     //   a fashion salon: a runway, gilt chairs, curtains
export const CAPS: V3 = [6000, 0, 260];       //   a space station cabin: panels, portholes, food pouches stuck to the walls
export const SCOPE: V3 = [6000, 0, 600];      //   the view down the microscope (a big card in the dark)
export const LYON: V3 = [3000, 0, 0];         // a Lyon street of the 1940s: tall cream and ochre houses, shutters, shop fronts
export const STREET: V3 = [3000, 0, 3000];    // a front garden and pavement, today
export const PARK: V3 = [3000, 0, 2970];      // the lawn across the road, today (the kids holding hands)
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { ALPS, INSIDE, WORK, LOOM, RUNWAY, CAPS, SCOPE, LYON, STREET, PARK };
/** the microscope on George's desk */
export const DESK: V3 = rel(WORK, 0.3, 0.92, 3.2);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space" | "storm";
export type SetName = "alps" | "inside" | "lyon" | "street";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "street", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],         // 1 today: a kid walks along the pavement in strap shoes, a scruffy dog trotting ahead
  [1, -0.1, "day", "alps", { sunAz: 150, sunEl: 40, fogNear: 120, fogFar: 1600 }],         // 2 the Alps, 1941: George walks his dog along a meadow path, snowy peaks behind
  [2, -0.1, "day", "alps", { sunAz: 150, sunEl: 40, fogNear: 120, fogFar: 1600 }],         // 3 through the burdock: burrs stick to his trousers and the dog's fur
  [3, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 4 home: he walks to the desk with the dog and peers into the microscope
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 5 down the microscope: hooks catching loops
  [4, "fur", "interior", "inside", { sunAz: 150 }],                                        // 6 the dog trots past furred with burrs; George follows, burrs on his socks
  [5, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 7 he walks along the workbench pressing two strips of cloth together
  [6, -0.1, "day", "lyon", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],           // 8 Lyon: he walks past the weaving shops; weavers in a doorway laugh
  [7, -0.1, "interior", "inside", { sunAz: -150 }],                                        // 9 one old weaver at her loom makes a strip; it frays at once
  [8, -0.1, "night", "inside", { sunAz: 150, charTint: [1.0, 0.86, 0.84] }],             // 10 night in the workshop: a red lamp; he walks along with a nylon strip
  [9, -0.1, "day", "street", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],         // 11 a line of kids holding hands: pulled together they hold; peeled, they let go
  [10, -0.1, "day", "lyon", { sunAz: 130, sunEl: 42, fogNear: 80, fogFar: 900 }],          // 12 he walks down the street proudly holding up the strip
  [11, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 13 a fashion show: a model walks the runway with a strap jacket; critics frown
  [12, -0.1, "interior", "inside", { sunAz: 150 }],                                        // 14 a space cabin: an astronaut drifts along sticking a food pouch to the wall
  [13, -0.1, "day", "street", { sunAz: 140, sunEl: 44, fogNear: 80, fogFar: 900 }],        // 15 today: kids run along in strap shoes
  [14, -0.1, "day", "alps", { sunAz: 150, sunEl: 40, fogNear: 120, fogFar: 1600 }],        // 16 the Alps again: the dog trots along covered in burrs, George laughing behind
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
export const XFADE: Record<number, number> = { 2: 14, 3: 12, 4: 14, 5: 10, 6: 10, 7: 12, 8: 14, 9: 14, 10: 14, 11: 14, 12: 14, 13: 14, 14: 14, 15: 14, 16: 14 };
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
/** burrs pile onto the trousers and the dog from the start of sentence 2 to "everything" */
export const T_BURR0 = ST[2].s - 0.4;
export const T_BURR1 = wtOr(2, "everything", 3.0);
/** he bends to the microscope on "microscope" */
export const T_SCOPE = wtOr(3, "microscope", 3.5) - 0.3;
/** the loops catch on the hooks by "grab" */
export const T_HOOK = wtOr(4, "grab", 2.4) - 0.2;
/** he presses the two strips together on "same" */
export const T_PRESS = wtOr(5, "same", 1.5) - 0.15;
/** the weavers laugh on "laugh" */
export const T_LAUGH = wtOr(6, "laugh", 4.0) - 0.2;
/** the weaver holds up a strip on "try"; it frays on "wear" */
export const T_TRY = wtOr(7, "try", 1.5) - 0.2;
export const T_FRAY = wtOr(7, "wear", 3.0) - 0.15;
/** the end kid pulls on "pull"; the line peels apart from "peel" */
export const T_PULL = wtOr(9, "pull", 2.5) - 0.15;
export const T_PEEL = wtOr(9, "peel", 6.0) - 0.1;
/** the critics turn up their noses on "cheap" */
export const T_CHEAP = wtOr(11, "cheap", 1.2) - 0.2;
/** the astronaut sticks the pouch to the wall on "stick" */
export const T_STICK = wtOr(12, "stick", 1.0) - 0.1;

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
  1: { p0: rel(STREET, 3.0, 0, 1.0), yaw: -90 * D, v: 0.7 },                              // the kid and the dog along the pavement (screen-right)
  2: { p0: rel(ALPS, -4.0, 0, 0.0), yaw: 90 * D, v: 0.85 },                               // George and his dog along the meadow path (screen-left)
  3: { p0: rel(ALPS, 26.0, 0, 0.0), yaw: 90 * D, v: 0.75 },                               // through the burdock (screen-left)
  4: { p0: rel(WORK, -2.4, 0, 2.15), yaw: 90 * D, v: vTo(4, 2.4, T_SCOPE - 0.5), stop: 2.4 },   // to the desk (screen-left), then at the microscope
  6: { p0: rel(WORK, 3.2, 0, 1.4), yaw: -90 * D, v: 0.8 },                                // the burry dog trots across the room (screen-right), George behind
  7: { p0: rel(WORK, -2.8, 0, 0.9), yaw: 90 * D, v: 0.6 },                                // along the workbench with two strips (screen-left)
  8: { p0: rel(LYON, -4.0, 0, 5.1), yaw: 90 * D, v: 0.85 },                               // Lyon: along the shop fronts (screen-left) past the laughing weavers
  9: { p0: rel(LOOM, 2.8, 0, 0.6), yaw: -90 * D, v: 0.7, stop: 2.0 },                     // into the weaver's room (screen-right), to the loom
  10: { p0: rel(WORK, 2.6, 0, 2.15), yaw: -90 * D, v: 0.5 },                              // night: along the desk with the nylon strip (screen-right)
  11: { p0: rel(PARK, 0.0, 0, 6.0), yaw: 180 * D, v: 0.45 },                              // the line of kids walks toward us across the lawn
  12: { p0: rel(LYON, 22.0, 0, 5.1), yaw: -90 * D, v: 0.85 },                             // proudly along the street (screen-right), strip held high
  13: { p0: rel(RUNWAY, 5.0, 0.4, 0.0), yaw: -90 * D, v: 0.8 },                             // the model walks the runway (screen-right)
  14: { p0: rel(CAPS, -1.6, 0, 0.6), yaw: 90 * D, v: 0.3 },                               // the astronaut drifts along the cabin (screen-left)
  15: { p0: rel(STREET, -16.0, 0, 1.0), yaw: 90 * D, v: 1.2, lope: true },                // kids run along the pavement (screen-left)
  16: { p0: rel(ALPS, 62.0, 0, 0.0), yaw: -90 * D, v: 0.85 },                             // the dog trots home (screen-right), George laughing behind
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
const DOF_BY_SHOT: Record<number, number> = { 1: 4, 2: 3, 3: 4, 4: 5, 5: 0, 6: 4, 7: 5, 8: 3, 9: 5, 10: 5, 11: 3, 12: 3, 13: 4, 14: 4, 15: 4, 16: 3 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
