// "What If Britain Had Won?": places, shots, walkers and lens, timed to the cloned VO (shorts/redcoats/voice/words.json,
// 1.3x). User direction: ~90 % of screen time is a FULL SHOT of someone WALKING with the camera tracking them. Every
// walking shot has a lead walker path (WALKS: start, heading, speed); the cast (cast.ts) and the camera
// (compositions/world.html, via NUS.walkAt) both read it, so the camera tracks the walker exactly. Shot starts are
// (sentence, offset s) or (sentence, word) and resolve from assets/data/sentences.json (written by voice/assemble.py).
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
export const TOTAL = Math.ceil((ST[ST.length - 1].e + 0.6) * FPS);

// ---------------- places (far apart in one scene; fog hides the others) ----------------
export const HARBOR: V3 = [0, 0, 0];        // New York, 1776: quay, Georgian brick row, the British fleet (sea toward -z)
export const SQUARE: V3 = [3000, 0, 0];     // the State House square (Philadelphia-style brick hall with a white steeple)
export const RIDGE: V3 = [6000, 0, 0];      // the Appalachian crest and the Proclamation line
export const VALLEY: V3 = [9000, 0, 0];     // Shawnee town in the Ohio valley
export const PLANT: V3 = [0, 0, 3000];      // a plantation gate and its oak road, 1834
export const FIELD: V3 = [3000, 0, 3000];   // a peaceful farm field: the cannon that never fired
export const BANK: V3 = [6000, 0, 3000];    // London: a columned bank on a grey street
export const SUBURB: V3 = [9000, 0, 3000];  // a modern house with a porch: the two teenagers
export const OTTAWA: V3 = [0, 0, 6000];     // snowy Ottawa with a Gothic parliament
export const MAIN: V3 = [3000, 0, 6000];    // a modern American main street with British things in it
export const MAP: V3 = [12000, 0, 0];       // relief map of eastern North America (Natural Earth, public domain)
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const QUAY_Y = 1.2;

/** map projection (equirectangular, cos 40 deg), 1 deg latitude = 40 m */
export const mapXZ = (lon: number, lat: number): V3 => [MAP[0] + (lon + 76) * 40 * 0.766, 0, MAP[2] - (lat - 39) * 40];
/** the Proclamation line of 1763 along the Appalachian divide, Quebec border to Georgia (lon, lat), simplified */
export const APPALACHIANS: [number, number][] = [[-71.6, 45.0], [-73.6, 43.6], [-75.4, 42.2], [-77.6, 41.2], [-78.8, 39.9], [-79.9, 38.6], [-81.0, 37.3], [-82.3, 36.2], [-83.6, 35.1], [-84.6, 34.0]];
export const A = { HARBOR, SQUARE, RIDGE, VALLEY, PLANT, FIELD, BANK, SUBURB, OTTAWA, MAIN, MAP };

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior" | "grey" | "snow";
export type SetName = "harbor" | "square" | "ridge" | "valley" | "plant" | "field" | "bank" | "suburb" | "ottawa" | "main" | "map";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number; era?: string };
type At = number | string; // seconds after the sentence's first word, or a word of that sentence ("word" or "word#n")
const PLAN: [number, At, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "harbor", { sunAz: 130 }],             // 1 thirteen colonists walk away from the fleet
  [1, -0.1, "day", "harbor", { sunAz: 140 }],            // 2 redcoats march off the ships
  [2, -0.1, "day", "square", { sunAz: 140, sunEl: 40 }],             // 3 so what if Britain had won? an officer crosses the square
  [3, -0.1, "day", "square", { sunAz: 145, sunEl: 38 }],            // 4 the signers walked out under guard
  [4, -0.1, "day", "square", { sunAz: 150, sunEl: 40 }],             // 5 Washington first in line
  [5, -0.1, "map", "map"],                               // 6 the map: the 1763 line (insert)
  [5, "banned", "day", "ridge", { sunAz: 80, fogNear: 120, fogFar: 2600 }], // 7 a settler stopped at the line
  [6, -0.1, "golden", "valley", { sunAz: 140, sunEl: 13, fogNear: 100, fogFar: 2200 }], // 8 the West stays Native land
  [7, -0.1, "dawn", "plant", { sunAz: 160, sunEl: 18 }], // 9 1833: freedom walks out of the gate
  [8, -0.1, "day", "field", { sunAz: 90, fogNear: 120, fogFar: 2000 }], // 10 no civil war: the cannon in the flowers
  [9, -0.1, "dawn", "plant", { sunAz: 130, sunEl: 20 }],  // 11 luckily: walking free
  [9, "unluckily", "grey", "bank", { sunAz: 150 }],                      // 12 unluckily: the owner and the money bags
  [10, -0.1, "day", "suburb", { sunAz: 140 }],            // 13 America slammed the door and walked out
  [10, "canada", "day", "suburb", { sunAz: 145 }],       // 14 Canada stayed and negotiated
  [11, -0.1, "snow", "ottawa", { era: "1867", sunAz: 140 }],         // 15 1867: self-governing
  [11, "nineteen", "snow", "ottawa", { era: "1982", sunAz: 145 }], // 16 1982: the last tie, by paperwork
  [12, -0.1, "day", "main", { sunAz: 140 }],              // 17 a British America: a giant Canada
  [12, "king", "day", "main", { sunAz: 150 }],                           // 18 the king on the money (insert)
  [12, "independence", "day", "main", { sunAz: 140 }],   // 19 independence by paperwork
  [13, -0.1, "golden", "square", { era: "1828", sunAz: 150, sunEl: 12 }], // 20 Noah Webster drops the u
  [14, -0.1, "day", "field", { sunAz: 80, era: "rainbow", fogNear: 150, fogFar: 2400 }], // 21 you would still be spelling it with a u (open sky for the rainbow)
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
export const XFADE: Record<number, number> = { 3: 10, 6: 8, 7: 8, 8: 10, 9: 10, 10: 10, 11: 10, 13: 10, 15: 10, 16: 10, 17: 10, 20: 10, 21: 10 };
export const FLASHES = [SHOTS[2].a];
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
/** lead walker of a shot: position at the shot's first frame (span start), heading (radians, 0 = +z, PI/2 = +x), speed m/s */
export type Walk = { p0: V3; yaw: number; v: number; stop?: number; pace?: number; delay?: number };
const D = Math.PI / 180;
export const WALKS: Record<number, Walk> = {
  1: { p0: rel(HARBOR, 6, QUAY_Y, 6), yaw: -90 * D, v: 1.25 },     // along the quay toward -x, the fleet behind
  2: { p0: rel(HARBOR, -6, QUAY_Y, 2), yaw: 90 * D, v: 1.35 },     // the column marches toward +x
  3: { p0: rel(SQUARE, -5, 0, -4), yaw: 80 * D, v: 1.3 },          // the officer crosses the square
  4: { p0: rel(SQUARE, 3, 0, 9), yaw: -90 * D, v: 1.0 },           // the signers file along the hall front
  5: { p0: rel(SQUARE, 0, 0, 12), yaw: 180 * D, v: 1.15 },         // Washington walks toward the camera
  7: { p0: rel(RIDGE, -3.3, 0, 0), yaw: 90 * D, v: 1.1, stop: 2.3 }, // the settler walks up to the fence and is stopped
  8: { p0: rel(VALLEY, -6, 0, 0), yaw: 90 * D, v: 1.1 },           // the family walks along the river path
  9: { p0: rel(PLANT, 0, 0, 10), yaw: 180 * D, v: 1.05 },          // out of the gate, down the oak road
  10: { p0: rel(FIELD, -3.5, 0, 0), yaw: 90 * D, v: 1.0 },         // farmer and child through the field, past the cannon
  11: { p0: rel(PLANT, 1.5, 0, -12), yaw: 175 * D, v: 1.15 },      // walking free, further down the road
  12: { p0: rel(BANK, -1.0, 3.2, 8.2), yaw: 180 * D, v: 1.05 },    // the owner comes down the bank steps
  13: { p0: rel(SUBURB, 1.6, 0.92, 5.2), yaw: 180 * D, v: 1.45 },   // out of the door, down the path
  14: { p0: rel(SUBURB, -2.1, 0.92, 4.0), yaw: 90 * D, v: 0.6, pace: 1.8 }, // pacing the porch
  15: { p0: rel(OTTAWA, -5, 0, -10), yaw: 70 * D, v: 1.0 },        // 1867: through the snow to Parliament
  16: { p0: rel(OTTAWA, 5, 0, -12), yaw: -70 * D, v: 1.15 },       // 1982: back the other way, a folder under the arm
  17: { p0: rel(MAIN, -5, 0.15, -2), yaw: 90 * D, v: 1.2 },        // down main street
  19: { p0: rel(MAIN, 2, 0.15, 4.7), yaw: 180 * D, v: 0.8 },       // the clerk with the paper stack walks toward the lens
  20: { p0: rel(SQUARE, -4, 0, -2), yaw: 95 * D, v: 1.1 },         // Webster with his dictionary
  21: { p0: rel(FIELD, 12, 0, 0), yaw: 90 * D, v: 1.0 },          // a child walking to school down the country road
};
WALKS[13].delay = wt(10, "slammed") - 0.8 - shotSpan(13)[0] / FPS;
export const walkDir = (id: number): [number, number] => { const w = WALKS[id]; return [Math.sin(w.yaw), Math.cos(w.yaw)]; };
/** lead walker position at time t (s); also used by the camera */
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
/** ground height under a walker (steps, porches) */
export const groundAt = (id: number, x: number, z: number, y0: number) => {
  if (id === 12) { const zl = z - BANK[2]; return zl >= 7.0 ? 3.2 : zl <= 4.1 ? 0.12 : 0.12 + (3.08 * (zl - 4.1)) / 2.9; } // bank steps (landing 3.2)
  if (id === 13) { const zl = z - SUBURB[2]; return zl >= 2.6 ? 0.92 : zl <= 1.6 ? 0.04 : 0.04 + 0.88 * (zl - 1.6); } // porch, steps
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
export const walkAt = (id: number, t: number): V3 => {
  const w = WALKS[id];
  if (!w) return [0, 0, 0];
  const d = walkDist(id, t), [dx, dz] = walkDir(id), x = w.p0[0] + dx * d, z = w.p0[2] + dz * d;
  return [x, groundAt(id, x, z, w.p0[1]), z];
};
/** walk cycle phase (1 cycle = 2 steps per second at any speed; the stride scales with speed) */
export const walkPhase = (t: number, off = 0) => (((t + off) % 1) + 1) % 1;

// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 6, 2: 6, 3: 8, 4: 9, 5: 10, 6: 0, 7: 4, 8: 4, 9: 8, 10: 5, 11: 9, 12: 8, 13: 7, 14: 9, 15: 6, 16: 7, 17: 7, 18: 12, 19: 8, 20: 8, 21: 8 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
