// "The Telescope That Needed Glasses" (Hubble, 1990-1993): places, shots, walkers and lens, timed to the cloned VO
// (shorts/hubble/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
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
export const BEACH: V3 = [0, 0, 0];           // a Florida beach, April 1990: the shuttle climbs far up the coast
export const INSIDE: V3 = [6000, 0, 0];       // the interiors, 40-60 m apart in one group:
export const LAB: V3 = [6000, 0, 0];          //   a clean room with the giant mirror upright on its stand
export const CONTROL: V3 = [6000, 0, 40];     //   a darkened control room with a wall screen of stars
export const CORRIDOR: V3 = [6000, 0, 80];    //   an office corridor, 1990
export const BAR: V3 = [6000, 0, 120];        //   a comedy-film bar with a wall of famous disasters
export const OPTICIAN: V3 = [6000, 0, 160];   //   an optician's shop
export const PRESS: V3 = [6000, 0, 200];      //   a press-conference room, January 1994
export const MUSEUM: V3 = [6000, 0, 260];     //   a museum hall in Washington, today
export const POLISH: V3 = [6000, 0, 330];     //   the polishing shop, early 1980s: the turntable and the test tower
export const CAPITOL: V3 = [9000, 0, 0];      // the marble steps of a capitol building, July 1990
export const YARD: V3 = [9000, 0, 3000];      // a suburban back yard at night
export const PAD: V3 = [0, 0, 3000];          // the crew walkway at dawn, December 1993, the shuttle on its pad behind
export const SPACE: V3 = [3000, 0, 3000];     // orbit: the telescope above the shuttle's open bay, the Earth far below
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const A = { BEACH, INSIDE, LAB, CONTROL, CORRIDOR, BAR, OPTICIAN, PRESS, MUSEUM, POLISH, CAPITOL, YARD, PAD, SPACE };
/** the telescope in orbit (world): its axis along x (aperture toward +x), centre 6 m above the bay floor */
export const SCOPE: V3 = rel(SPACE, 0, 9.25, 0);

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon" | "space";
export type SetName = "beach" | "inside" | "capitol" | "yard" | "pad" | "space";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number; charTint?: [number, number, number] };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "beach", { sunAz: 130, sunEl: 38, fogNear: 300, fogFar: 4200 }],         // 1 April 1990: a family on the beach, the shuttle climbs
  [1, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 2 the clean room: past the giant mirror
  [2, -0.1, "interior", "inside", { sunAz: -150, charTint: [0.72, 0.74, 0.86] }],           // 3 the control room: every star has a halo
  [3, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 4 checked, checked again, checked the mirror
  [4, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 5 the edge, under a magnifying glass, against a hair
  [5, -0.1, "day", "capitol", { sunAz: 140, sunEl: 44, fogNear: 300, fogFar: 2600 }],       // 6 a senator: "techno-turkey"
  [6, -0.1, "interior", "inside", { sunAz: -150, charTint: [0.86, 0.78, 0.74] }],           // 7 the comedy bar's wall of famous disasters
  [7, -0.1, "interior", "inside", { sunAz: 150 }],                                          // 8 the test tower: a fleck of paint
  [8, -0.1, "interior", "inside", { sunAz: -150 }],                                         // 9 polished perfectly, to the wrong shape
  [9, -0.1, "night", "yard", { sunAz: -40, sunEl: 25, fogNear: 60, fogFar: 700 }],          // 10 a back yard at night: a moving star, 400 miles up
  [10, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 11 the optician: the world snaps sharp
  [11, -0.1, "dawn", "pad", { sunAz: 40, sunEl: 8, fogNear: 300, fogFar: 3600, charTint: [0.86, 0.76, 0.74] }], // 12 December 1993: seven astronauts walk out
  [11, "in#1", "space", "space", { sunAz: 70, sunEl: 25 }],                                 // 13 five spacewalks: the box of glasses goes in
  [12, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 14 the senator holds up the new pictures
  [13, -0.1, "space", "space", { sunAz: -60, sunEl: 30 }],                                  // 15 2009: the glasses come off
  [14, -0.1, "interior", "inside", { sunAz: 150 }],                                         // 16 the glasses in a museum case
  [14, "and", "space", "space", { sunAz: 40, sunEl: 20 }],                                  // 17 Hubble still up there, looking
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
export const XFADE: Record<number, number> = { 2: 14, 3: 12, 4: 12, 5: 12, 6: 12, 7: 12, 8: 12, 9: 10, 10: 14, 11: 12, 12: 14, 13: 10, 14: 12, 15: 12, 16: 14, 17: 16 };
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
/** the shuttle's lift-off, before the first frame: it is already climbing on its smoke column */
export const T_LIFT = -6;
/** the launch pad up the coast from the beach, and the stack's climb: base position and lean toward the sea (-x) */
export const LIFT_PAD: V3 = [BEACH[0] + 160, 0, BEACH[2] + 2400];
export const stackAt = (t: number): { pos: V3; tilt: number } => {
  const u = Math.max(0, t - T_LIFT), h = 30 + 9 * u * u, tilt = Math.min(0.42, 0.012 * u * u);
  return { pos: [LIFT_PAD[0] - 0.85 * h * Math.tan(tilt) * 0.6, h, LIFT_PAD[2]], tilt };
};
/** the wall screen's stars swell into halos on "blurry" */
export const T_HALO = wtOr(2, "blurry", 3.0) - 0.15;
/** the hair appears in the magnifying glass on "hair" */
export const T_HAIR = wtOr(4, "hair", 4.2) - 0.35;
/** the techno-turkey pops up over the senator on "techno" */
export const T_TURKEY = wtOr(5, "techno", 1.0) - 0.15;
/** the camera settles on the telescope's frame on "disasters" */
export const T_FRAME = wtOr(6, "disasters", 2.6) - 0.5;
/** the fleck of paint drops off the cap on "fleck" */
export const T_FLECK = wtOr(7, "fleck", 4.6) - 0.1;
/** the polished mirror flashes on "perfectly" */
export const T_SHINE = wtOr(8, "perfectly", 1.0) - 0.1;
/** the camera tilts up to the moving star on "orbit" */
export const T_ORBIT = wtOr(9, "orbit", 3.2) - 0.4;
/** the optician's glasses go on, and the world snaps sharp, on "glasses" */
export const T_GLASSES = wtOr(10, "glasses", 4.2) - 0.12;
/** the senator holds up the two pictures on "held" */
export const T_HOLD = wtOr(12, "held", 3.0) - 0.1;
/** 2009: the box of glasses slides out on "off" */
export const T_OFF = wtOr(13, "off", 1.4) - 0.4;
/** the telescope's door is open, turning toward us, on "looking" */
export const T_LOOK = wtOr(14, "looking", 4.0) - 0.2;

// ---------------- walkers ----------------
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number; lope?: boolean };
const D = Math.PI / 180;
const spanS = (id: number) => (shotSpan(id)[1] - shotSpan(id)[0]) / FPS;
/** stop after `frac` of the shot (at least 0.6 m) */
const stopAt = (id: number, v: number, frac: number) => Math.max(0.6, v * frac * spanS(id));
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(BEACH, 0, 0, 6), yaw: 180 * D, v: 0.9 },                      // a family walks down the beach toward us, the dad with binoculars
  2: { p0: rel(LAB, 2.9, 0, -0.9), yaw: -90 * D, v: 0.85 },                  // two technicians in bunny suits walk past the mirror (screen-right)
  3: { p0: rel(CONTROL, 0.6, 0, -2.6), yaw: 0, v: 0.85, stop: stopAt(3, 0.85, 0.62) }, // an astronomer walks up to the wall screen with a coffee
  4: { p0: rel(CORRIDOR, 1.3, 0, 0), yaw: -90 * D, v: 1.15, pace: 2.6 },      // an engineer paces with a printout: checks, checks again
  5: { p0: rel(LAB, -2.9, 0, -0.35), yaw: 90 * D, v: 0.85, stop: 1.55 },     // a technician walks to the mirror's edge with a magnifying glass
  6: { p0: rel(CAPITOL, 0, 0, 7.5), yaw: 180 * D, v: 0.9 },                  // a senator walks from the steps toward the reporters
  7: { p0: rel(BAR, 3.4, 0, 2.5), yaw: -90 * D, v: 1.0, stop: 2.9 }, // a man walks along the wall of famous disasters
  8: { p0: rel(POLISH, -2.6, 0, -1.9), yaw: 90 * D, v: 0.85, stop: 0.85 * (T_FLECK + 0.2 - shotSpan(8)[0] / FPS) },               // a technician walks past the test tower (screen-left)
  9: { p0: rel(POLISH, 2.8, 0, -2.2), yaw: -90 * D, v: 0.8 },                // the polisher walks past the spinning mirror (screen-right)
  10: { p0: rel(YARD, 0.4, 0, 6.5), yaw: 180 * D, v: 0.8, stop: stopAt(10, 0.8, 0.5) }, // a family walks out onto the lawn with folding chairs
  11: { p0: rel(OPTICIAN, -2.6, 0, -0.1), yaw: 90 * D, v: 0.75, stop: 2.7 },  // a squinting kid walks up to the optician
  12: { p0: rel(PAD, 0, 0, 8), yaw: 180 * D, v: 1.05 },                      // seven astronauts in orange suits walk out toward us
  14: { p0: rel(PRESS, -2.9, 0, 2.9), yaw: 90 * D, v: 0.8, stop: 2.5 },     // the senator walks to the podium
  16: { p0: rel(MUSEUM, 3.6, 0, 0.15), yaw: -90 * D, v: 0.75, stop: 2.6 }, // a kid in glasses and a parent walk to the case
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


// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 3, 2: 5, 3: 5, 4: 5, 5: 6, 6: 4, 7: 5, 8: 5, 9: 5, 10: 4, 11: 5, 12: 3, 13: 0, 14: 5, 15: 0, 16: 5, 17: 0 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
