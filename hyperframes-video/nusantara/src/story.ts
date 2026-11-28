// "No Army Needed": shots, places and lens per shot, timed to the VO word timings (shorts/nusantara/voice/words.json,
// ElevenLabs VO at 1.3x = 77.14 s). The CAMERA lives in the HyperFrames composition (compositions/world.html): one GSAP
// timeline per shot, nested in the registered scene timeline. This file only holds what the world needs to know.
export const FPS = 30;
export const TOTAL = 2328; // 77.6 s: the VO ends at 77.14 s
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const backOut = (u: number) => { const x = clamp01(u), c = 1.9; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** VO word onset (s) -> frame */
export const W = (s: number) => Math.round(s * FPS);

// ---------------- places (metres; sea level y = 0) ----------------
// PORT: a 14th-century spice port on the north coast (sea to -z, town inland +z), with two more port villages along
// the coast for the "rival ports follow" aerial. MALACCA: the busy entrepot with the royal pavilion. DESA: a Javanese
// village at night (wayang) with rice terraces and a volcano to the south for the dawn Wali Songo shot. KUDUS: Menara
// Kudus, the old mosque and the village (old and modern). TODAY: a modern Indonesian grand mosque. MAP: relief map.
export const PORT: V3 = [0, 0, 0];
export const MALACCA: V3 = [1600, 0, 0];
export const DESA: V3 = [-2400, 0, 2400];
export const SAWAH: V3 = [-2400, 0, 2900];
export const KUDUS: V3 = [0, 0, 2600];
export const TODAY: V3 = [2400, 0, 2600];
export const MAP: V3 = [6000, 0, -6000];
export const GROUND = 1.2; // town ground height above the sea
export const PIER_Y = 1.7;
export const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];

/** named anchors the composition's camera keys are written against (NUS.A in the page) */
export const A = {
  PORT, MALACCA, DESA, SAWAH, KUDUS, TODAY, MAP,
  pier: rel(PORT, 0, PIER_Y, -18), market: rel(PORT, 10, GROUND, 18), candi: rel(PORT, -46, 24, 160),
  dhowIn: rel(PORT, -40, 0, -150), sea: rel(PORT, 0, 0, -320), yard: rel(PORT, -22, GROUND, 40), surau: rel(PORT, 26, GROUND, 44),
  balai: rel(MALACCA, 0, GROUND, 34), mPier: rel(MALACCA, 0, PIER_Y, -14),
  kelir: rel(DESA, 0, 1.0, 0), gate: rel(DESA, 0, 0.5, 34), gamelan: rel(DESA, 0, 1.0, -6), terrace: rel(SAWAH, 0, 6, 0),
  menara: rel(KUDUS, 0, 0.5, 0), cow: rel(KUDUS, 9, 0.5, 13), warung: rel(KUDUS, -11, 0.5, 19),
  masjid: rel(TODAY, 0, 0.5, 0),
};

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "night" | "map";
export type SetName = "port" | "malacca" | "desa" | "sawah" | "kudus" | "today" | "map";
export type ShotDef = { id: number; a: number; b: number; light: Light; set: SetName; sunAz?: number; sunEl?: number; modern?: boolean; fogNear?: number; fogFar?: number };
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 56, light: "golden", set: "today", modern: true, sunAz: 150, sunEl: 11 }, // the most Muslims on Earth
  { id: 2, a: 56, b: 130, light: "day", set: "port", sunAz: 70 }, // never conquered by a single army: one trader's ship
  { id: 3, a: 130, b: 266, light: "day", set: "port", sunAz: 95 }, // the 1300s: candi above a spice port
  { id: 4, a: 266, b: 330, light: "day", set: "port", sunAz: 80 }, // ships from Arabia, India and China
  { id: 5, a: 330, b: 438, light: "day", set: "port", sunAz: 75 }, // pepper, cloves, nutmeg; Muslim merchants
  { id: 6, a: 438, b: 527, light: "day", set: "port", sunAz: 120 }, // luckily: the monsoon blows them in
  { id: 7, a: 527, b: 605, light: "day", set: "port", sunAz: 70 }, // unluckily: no wind home for months
  { id: 8, a: 605, b: 668, light: "day", set: "port", sunAz: 80 }, // settle in, marry local women
  { id: 9, a: 668, b: 747, light: "day", set: "port", sunAz: 100 }, // kids speak Malay, pray in Arabic
  { id: 10, a: 747, b: 860, light: "day", set: "malacca", sunAz: 90 }, // around 1414: Malacca, the busiest port
  { id: 11, a: 860, b: 937, light: "day", set: "malacca", sunAz: 75 }, // the king converts, marries a princess of Pasai
  { id: 12, a: 937, b: 1009, light: "day", set: "malacca", sunAz: 85 }, // suddenly good for business
  { id: 13, a: 1009, b: 1134, light: "day", set: "port", sunAz: 120, fogNear: 400, fogFar: 4200 }, // rival ports follow
  { id: 14, a: 1134, b: 1235, light: "dawn", set: "sawah", sunAz: 145, sunEl: 12, fogNear: 400, fogFar: 12000 }, // on Java: the Wali Songo
  { id: 15, a: 1235, b: 1330, light: "night", set: "desa" }, // the island's favourite show
  { id: 16, a: 1330, b: 1406, light: "night", set: "desa" }, // Kalijaga rewrites the stories
  { id: 17, a: 1406, b: 1498, light: "night", set: "desa" }, // the ticket price
  { id: 18, a: 1498, b: 1564, light: "day", set: "kudus", sunAz: 70 }, // in Kudus, Sunan Kudus
  { id: 19, a: 1564, b: 1657, light: "day", set: "kudus", sunAz: 95 }, // not to slaughter cows
  { id: 20, a: 1657, b: 1760, light: "night", set: "desa" }, // you see: nobody gives up what they love on orders
  { id: 21, a: 1760, b: 1862, light: "night", set: "desa" }, // new words over a beat you already know
  { id: 22, a: 1862, b: 1956, light: "golden", set: "kudus", sunAz: 140, sunEl: 12 }, // a remix, not a takeover
  { id: 23, a: 1956, b: 2079, light: "map", set: "map" }, // three centuries: port towns to most of Java and Sumatra
  { id: 24, a: 2079, b: 2176, light: "golden", set: "today", modern: true, sunAz: 155, sunEl: 11 }, // today: 240 million
  { id: 25, a: 2176, b: 2255, light: "day", set: "kudus", modern: true, sunAz: 80 }, // Kudus, 500 years later
  { id: 26, a: 2255, b: TOTAL, light: "day", set: "kudus", modern: true, sunAz: 60 }, // buffalo, not beef
];
/** crossfades (frames) at place / time changes */
export const XFADE: Record<number, number> = { 3: 8, 8: 6, 10: 8, 13: 8, 14: 10, 15: 10, 18: 10, 20: 10, 22: 10, 23: 10, 24: 10, 25: 10 };
/** white flash after the hook */
export const FLASHES = [127];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** frame range a shot is drawn over (its own frames plus half crossfades on both sides) */
export const shotSpan = (id: number): [number, number] => {
  const s = SHOTS[id - 1], x0 = XFADE[id] ?? 0, x1 = id < SHOTS.length ? XFADE[id + 1] ?? 0 : 0;
  return [s.a - x0 / 2, s.b + x1 / 2];
};

// ---------------- lens ----------------
/** cInf = blur-disc radius (px at 1080x1920) at infinity, per shot (optionally changing at frame f inside a shot) */
export type Dof = { id: number; f?: number; dur?: number; cInf: number };
export const DOF: Dof[] = [
  { id: 1, cInf: 0 }, { id: 2, cInf: 5 }, { id: 3, cInf: 0 }, { id: 3, f: 200, dur: 30, cInf: 8 }, { id: 4, cInf: 0 }, { id: 5, cInf: 11 },
  { id: 6, cInf: 0 }, { id: 7, cInf: 12 }, { id: 8, cInf: 11 }, { id: 9, cInf: 10 }, { id: 10, cInf: 0 }, { id: 11, cInf: 12 },
  { id: 12, cInf: 10 }, { id: 13, cInf: 0 }, { id: 14, cInf: 1.5 }, { id: 15, cInf: 9 }, { id: 16, cInf: 13 }, { id: 17, cInf: 11 },
  { id: 18, cInf: 3 }, { id: 19, cInf: 12 }, { id: 20, cInf: 13 }, { id: 21, cInf: 12 }, { id: 22, cInf: 0 }, { id: 23, cInf: 0 },
  { id: 24, cInf: 0 }, { id: 25, cInf: 0 }, { id: 26, cInf: 14 },
];
export const dofAt = (id: number, f: number) => {
  const l = DOF.filter((d) => d.id === id);
  let c = l[0]?.cInf ?? 0;
  for (const d of l.slice(1)) if (d.f !== undefined && f >= d.f) c = c + (d.cInf - c) * Math.min(1, (f - d.f) / (d.dur ?? 1));
  return c;
};
