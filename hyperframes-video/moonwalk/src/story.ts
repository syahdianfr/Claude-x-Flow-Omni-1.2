// "How America Walked to the Moon in Eight Years": places, shots, walkers and lens, timed to the cloned VO
// (shorts/moonwalk/voice/words.json, 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with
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

// ---------------- places (far apart in one scene; fog or the black lunar sky hides the others) ----------------
export const CAPE5: V3 = [0, 0, 0];         // Cape Canaveral, 1961: the little Mercury-Redstone on its pad
export const CAPITOL: V3 = [3000, 0, 0];    // Washington: the Capitol, its lawn and an avenue
export const ROAD: V3 = [6000, 0, 0];       // a country road at dusk running toward a huge rising Moon
export const PLANT: V3 = [9000, 0, 0];      // a rocket plant: hangars, shift change
export const PAD: V3 = [0, 0, 3000];        // Launch Complex 39: the Saturn V on its launcher, and the Statue of Liberty for scale
export const INSIDE: V3 = [3000, 0, 3000];  // three rooms in a row: computers (x-60), the rope-memory looms (x), the suit sewing room (x+60)
export const NIGHTPAD: V3 = [6000, 0, 3000]; // Launch Complex 34 at night, 1967
export const OPS: V3 = [9000, 0, 3000];     // the crew quarters door: the walkout to the van
export const STREET: V3 = [0, 0, 6000];     // a 1969 street at night: a TV shop window
export const CABIN: V3 = [3000, 0, 6000];   // inside the lunar module: the circuit-breaker panel
export const MOON: V3 = [0, 0, 9000];       // the Sea of Tranquility (and the other landing sites, stylized)
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const ROOM = { comp: -60, rope: 0, sew: 60 };
export const LM_AT: V3 = MOON;                       // Eagle (descent + ascent stage), ladder on its -z leg
export const SITE2: V3 = rel(MOON, 300, 0, 0);        // an abandoned site: descent stage, flag, rover, footprints
export const A = { CAPE5, CAPITOL, ROAD, PLANT, PAD, INSIDE, NIGHTPAD, OPS, STREET, CABIN, MOON, SITE2 };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow" | "moon";
export type SetName = "cape5" | "capitol" | "road" | "plant" | "pad" | "inside" | "nightpad" | "ops" | "street" | "cabin" | "moon";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string; earth?: [number, number]; earthSize?: number };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "cape5", { sunAz: 140 }],                       // 1 1961: one astronaut walks to the little Redstone
  [1, -0.1, "day", "capitol", { sunAz: 150, sunEl: 42 }],         // 2 Kennedy's promise
  [2, -0.1, "dawn", "road", { sunAz: 200, sunEl: 6, fogNear: 200, fogFar: 3800 }], // 3 how do you walk to the Moon?
  [3, -0.1, "day", "plant", { sunAz: 145 }],                      // 4 hire everyone: shift change
  [3, "engineers", "day", "plant", { sunAz: 135 }],               // 5 from engineers to seamstresses
  [4, -0.1, "day", "capitol", { sunAz: 140 }],                    // 6 the budget pie
  [5, -0.1, "day", "pad", { sunAz: 150, sunEl: 45, fogNear: 300, fogFar: 3000 }], // 7 the biggest rocket ever seen
  [5, "taller", "day", "pad", { sunAz: 140, sunEl: 38, fogNear: 400, fogFar: 3600 }], // 8 taller than the Statue of Liberty
  [6, -0.1, "interior", "inside", { sunAz: 150 }],                // 9 a computer with four kilobytes
  [6, "woven", "interior", "inside", { sunAz: 145 }],             // 10 woven by hand, wire by wire
  [7, -0.1, "interior", "inside", { sunAz: 150 }],                // 11 the suits and the bras
  [8, -0.1, "night", "nightpad", { sunAz: 120, sunEl: 30 }],      // 12 1967: three empty helmets
  [9, -0.1, "day", "ops", { sunAz: 150, sunEl: 40 }],             // 13 kept walking: the walkout
  [10, "eagle", "moon", "moon", { sunAz: 120, sunEl: 14 }],        // 14 the Eagle lands (the 1969 walkout runs on until "Eagle")
  [11, -0.1, "night", "street", { sunAz: 150, sunEl: 25 }],       // 15 six hundred million watched
  [11, "neil", "moon", "moon", { sunAz: 125, sunEl: 14 }],        // 16 Armstrong steps down
  [12, -0.1, "moon", "moon", { sunAz: 130, sunEl: 14 }],          // 17 Aldrin walks back to the LM
  [12, "buzz", "interior", "cabin", { sunAz: 150 }],              // 18 the felt-tip pen (insert)
  [13, -0.1, "moon", "moon", { sunAz: 140, sunEl: 16 }],          // 19 twelve men walked on the Moon
  [13, "nobody", "moon", "moon", { sunAz: 130, sunEl: 12 }],      // 20 nobody since 1972 (empty site)
  [14, -0.1, "moon", "moon", { sunAz: 135, sunEl: 13, earth: [-4, 7] }], // 21 footprints for millions of years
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
export const XFADE: Record<number, number> = { 2: 10, 3: 12, 4: 10, 6: 10, 7: 10, 9: 12, 12: 12, 13: 10, 14: 14, 15: 10, 16: 10, 19: 10, 21: 12 };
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
  1: { p0: rel(CAPE5, -4, 0, 0), yaw: 90 * D, v: 1.15 },            // Shepard walks to the Redstone
  2: { p0: rel(CAPITOL, 0, 0, 5.2), yaw: 180 * D, v: 1.05 },         // Kennedy walks toward the lens, the Capitol behind
  3: { p0: rel(ROAD, -4, 0, 0), yaw: 90 * D, v: 1.1 },              // an astronaut on the road toward the rising Moon
  4: { p0: rel(PLANT, -16, 0, 7.5), yaw: 180 * D, v: 1.2 },           // the shift walks out toward the lens
  5: { p0: rel(PLANT, -5, 0, 0), yaw: 90 * D, v: 1.2 },             // engineer and seamstress, side by side
  6: { p0: rel(CAPITOL, -1.6, 0, -7.4), yaw: 90 * D, v: 1.1 },          // a NASA man walks off with his slice of the budget pie
  7: { p0: rel(PAD, -4, 0, -16), yaw: 90 * D, v: 1.1 },             // a technician at the foot of the launcher
  8: { p0: rel(PAD, 21, 0, -140), yaw: 90 * D, v: 1.05 },          // tourists on the viewing road: rocket vs statue
  9: { p0: rel(INSIDE, ROOM.comp - 4, 0, 0), yaw: 90 * D, v: 1.0 }, // the computer carried past the mainframes
  10: { p0: rel(INSIDE, ROOM.rope - 4, 0, 0), yaw: 90 * D, v: 0.95 }, // along the rope-memory looms
  11: { p0: rel(INSIDE, ROOM.sew - 2.6, 0, 0), yaw: 90 * D, v: 1.0 },  // a seamstress carries a suit
  12: { p0: rel(NIGHTPAD, -3.4, 0, 0), yaw: 90 * D, v: 0.7, stop: 2.0 },        // a technician walks slowly past the helmets
  13: { p0: rel(OPS, 0, 0, 6.5), yaw: 180 * D, v: 1.15 },            // the crew walks out toward the van
  15: { p0: rel(STREET, -2.4, 0, -0.6), yaw: 90 * D, v: 1.0, stop: 1.0 }, // a father and kid stop at the TV window
  16: { p0: rel(LM_AT, 0, 0.92, -3.45), yaw: 180 * D, v: 1.0, delay: 0.15 }, // Armstrong: last rung, footpad, the surface
  17: { p0: rel(LM_AT, -13, 0, -9.5), yaw: 80 * D, v: 1.0, lope: true },     // Aldrin lopes back toward the Eagle
  19: { p0: rel(MOON, 150, 0, 6), yaw: 180 * D, v: 1.0, lope: true },        // twelve moonwalkers in a column toward the lens
  21: { p0: rel(MOON, -300, 0, 0), yaw: 90 * D, v: 0.95, lope: true },       // the last walker and his footprints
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
  if (id === 16) { const d = LM_AT[2] - z; return 0.92 - 0.71 * smooth((d - 3.5) / 0.2) - 0.19 * smooth((d - 4.6) / 0.2); } // last rung -> footpad -> surface (soft hops)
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
/** the Eagle's height above the surface in shot 14: a slow settle, down at 0.9 s before the cut */
export const eagleY = (t: number) => { const [fa, fb] = shotSpan(14), u = (t - fa / FPS) / ((fb - fa) / FPS - 0.9); return 9 * (1 - smooth(Math.min(1, u))) ** 1.3; };
export const walkAt = (id: number, t: number): V3 => {
  const w = WALKS[id];
  if (!w) return [0, 0, 0];
  const d = walkDist(id, t), [dx, dz] = walkDir(id), x = w.p0[0] + dx * d, z = w.p0[2] + dz * d;
  return [x, groundAt(id, x, z, w.p0[1]), z];
};

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 6, 2: 8, 3: 4, 4: 8, 5: 7, 6: 8, 7: 3, 8: 1, 9: 9, 10: 9, 11: 9, 12: 3, 13: 7, 14: 2, 15: 5, 16: 5, 17: 4, 18: 12, 19: 4, 20: 3, 21: 4 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
