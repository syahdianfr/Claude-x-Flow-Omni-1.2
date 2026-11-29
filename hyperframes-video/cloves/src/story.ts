// "The Clove Island": places, shots and lens, timed to the cloned VO (shorts/cloves/voice/words.json, 1.3x). Shot
// starts are written as (sentence, seconds after that sentence's first word) and resolved from the word timings in
// assets/data/sentences.json, so a re-recorded VO only needs a new sentences.json. The CAMERA lives in the HyperFrames
// composition (compositions/world.html); it reads the same resolved times through NUS.SHOTS / NUS.ST.
import SENT from "../assets/data/sentences.json";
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
export const sw = (i: number, k: number) => ST[i].w[Math.min(k, ST[i].w.length - 1)];
export const TOTAL = Math.ceil((ST[ST.length - 1].e + 0.45) * FPS);

// ---------------- places ----------------
export const PORT: V3 = [0, 0, 0]; // the Javanese port of the previous short
export const MALACCA: V3 = [1600, 0, 0];
export const TERNATE: V3 = [0, 0, -12000];
export const ISLES: V3 = [12000, 0, -12000];
export const CHINA: V3 = [-12000, 0, 0];
export const EUROPE: V3 = [-12000, 0, 400];
export const GIRI: V3 = [-12000, 0, 3000];
export const ICE: V3 = [12000, 0, 12000];
export const GROVE: V3 = [-12000, 0, -12000];
export const DRY: V3 = [12000, 0, 0];
export const MAP: V3 = [0, 0, 20000];
export const GROUND = 1.2, PIER_Y = 1.7;
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];
export const FORT = rel(TERNATE, -160, GROUND, 40);
export const AFO = rel(TERNATE, 230, GROUND, 330);
/** the five clove islands north -> south: [dz, radius, height] (Ternate, Tidore, Moti, Makian, Bacan) */
export const ISLE_LIST: [number, number, number][] = [[0, 520, 430], [1250, 560, 560], [2300, 300, 170], [3200, 420, 360], [4700, 1000, 330]];
// unused legacy anchors kept for the reused Java-port builder
export const DESA = rel(PORT, -2400, 0, 2400), SAWAH = rel(PORT, -2400, 0, 2900), KUDUS = rel(PORT, 0, 0, 2600), TODAY = rel(PORT, 2400, 0, 2600);

export const A = {
  PORT, MALACCA, TERNATE, ISLES, CHINA, EUROPE, GIRI, ICE, GROVE, DRY, MAP, FORT, AFO,
  pier: rel(TERNATE, 40, PIER_Y, -18), market: rel(TERNATE, 20, GROUND, 24), balai: rel(TERNATE, 20, GROUND, 150), mosque: rel(TERNATE, 70, GROUND, 140),
  jpier: rel(PORT, 0, PIER_Y, -18), mPier: rel(MALACCA, 0, PIER_Y, -14), throne: rel(CHINA, 0, 1.5, 7.4), table: rel(EUROPE, 0, 0.95, 1.5),
  giri: rel(GIRI, 0, 14.5, 40), ROOM: [-12000, 0, 800] as V3, truck: rel(ICE, 2, 0.55, 3), tarps: rel(DRY, 0, 0.55, 6.8), bench: rel(DRY, 7, 0.55, 10.5), room: rel(FORT, 10, 0, 10),
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map" | "interior";
export type SetName = "ternate" | "isles" | "china" | "europe" | "giri" | "port" | "malacca" | "ice" | "grove" | "dry" | "map" | "room";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; fogNear?: number; fogFar?: number };
// [sentence, offset s] start of each shot (the next shot's start is this one's end)
const PLAN: [number, number, Light, SetName, Partial<ShotDef>?][] = [
  [0, -0.1, "day", "ternate", { sunAz: 120, fogNear: 600, fogFar: 9000 }], // 1 one island ten kilometres across
  [0, 99, "day", "ternate", { sunAz: 100, fogNear: 500, fogFar: 8000 }],                                 // 2 a dried flower bud (resolved below)
  [1, -0.1, "day", "isles", { sunAz: 110, fogNear: 1500, fogFar: 16000 }],   // 3 one of only five islands
  [2, -0.1, "interior", "china"],                                           // 4 courtiers sweeten their breath
  [2, 98, "interior", "europe"],                                            // 5 in Europe, a fortune
  [3, -0.1, "day", "ternate", { sunAz: 90, fogNear: 500, fogFar: 8000 }],                               // 6 ships from Java, Malacca, Gujarat
  [4, -0.1, "day", "port", { sunAz: 90 }],                                  // 7 Javanese middlemen
  [4, 97, "day", "malacca", { sunAz: 80 }],                                 // 8 Malacca taxes every sack
  [5, -0.1, "dawn", "giri", { sunAz: 140, sunEl: 12, fogNear: 400, fogFar: 9000 }], // 9 studies Islam in Java
  [5, 96, "day", "ternate", { sunAz: 110, fogNear: 500, fogFar: 8000 }],                                // 10 clove money -> a sultanate
  [6, -0.1, "day", "ternate", { sunAz: 80, fogNear: 500, fogFar: 8000 }],                               // 11 the Portuguese, the fort
  [6, 95, "interior", "room"],                                              // 12 1570, the talks
  [7, -0.1, "golden", "ternate", { sunAz: 150, sunEl: 10, fogNear: 300, fogFar: 5000 }],                // 13 luckily
  [8, -0.1, "golden", "ternate", { sunAz: 30, sunEl: 9 }],                  // 14 unluckily: Baabullah
  [9, -0.1, "day", "ternate", { sunAz: 100, fogNear: 500, fogFar: 8000 }],                              // 15 the five-year siege
  [9, 94, "map", "map"],                                                    // 16 seventy-two islands
  [10, -0.1, "day", "ternate", { sunAz: 30, fogNear: 500, fogFar: 8000 }],                              // 17 the only supply sets the price
  [11, -0.1, "day", "ice", { sunAz: 100, sunEl: 66 }],                      // 18 the ice-cream truck
  [11, 93, "day", "ternate", { sunAz: 120, fogNear: 600, fogFar: 9000 }],   // 19 Ternate was that truck
  [12, -0.1, "golden", "grove", { sunAz: 145, sunEl: 10 }],                   // 20 the Dutch burn the trees
  [13, -0.1, "night", "ternate"],                                           // 21 the old tree, the Frenchman
  [14, -0.1, "day", "dry", { sunAz: 110 }],                                 // 22 cloves drying today
  [14, 92, "day", "dry", { sunAz: 80 }],                                    // 23 kretek
];
/** in-sentence cut points (word index) for the 9x markers above */
const CUT: Record<number, [number, number]> = { 99: [0, 14], 98: [2, 14], 97: [4, 7], 96: [5, 12], 95: [6, 7], 94: [9, 10], 93: [11, 14], 92: [14, 8] };
const startOf = (sent: number, off: number) => (off >= 90 ? sw(CUT[off][0], CUT[off][1]) - 0.1 : ST[sent].s + off);
export const SHOTS: ShotDef[] = PLAN.map(([s, off, light, set, extra], i) => {
  const a = i === 0 ? 0 : W(startOf(s, off));
  const nx = PLAN[i + 1], b = nx ? W(startOf(nx[0], nx[1])) : TOTAL;
  return { id: i + 1, a, b, light, set, ...(extra ?? {}) };
});
/** crossfades (frames) at place / time changes */
export const XFADE: Record<number, number> = { 3: 8, 4: 8, 5: 8, 6: 8, 7: 8, 9: 10, 10: 10, 12: 8, 13: 8, 16: 10, 18: 10, 19: 10, 20: 10, 21: 10, 22: 10 };
export const FLASHES = [SHOTS[2].a - 2, SHOTS[13].a];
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
// ---------------- lens ----------------
const DOF_BY_SHOT: Record<number, number> = { 1: 0, 2: 14, 3: 0, 4: 11, 5: 12, 6: 0, 7: 10, 8: 10, 9: 4, 10: 9, 11: 0, 12: 12, 13: 10, 14: 8, 15: 0, 16: 0, 17: 10, 18: 8, 19: 0, 20: 6, 21: 9, 22: 6, 23: 13 };
export const dofAt = (id: number, _f: number) => DOF_BY_SHOT[id] ?? 0;
// legacy constants for the reused Java-port builder
export const PIERY = PIER_Y;
