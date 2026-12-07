// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_CARD, T_ROLL, T_SEPIA0, T_SEPIA1, T_FLICK0, T_FLICK1, T_MIDNIGHT,
  T_RECEIPT, T_DARK, T_CIRCLE, STAIR_X } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { card: T_CARD, roll: T_ROLL, sepia0: T_SEPIA0, sepia1: T_SEPIA1, flick0: T_FLICK0, flick1: T_FLICK1, midnight: T_MIDNIGHT,
    receipt: T_RECEIPT, dark: T_DARK, circle: T_CIRCLE, stairX: STAIR_X },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); line() leads use hh(0, seed))
  phase: { 1: hh(0, 8), 2: hh(0, 3), 3: hh(30, 3), 4: hh(40, 3), 5: hh(50, 3), 6: hh(0, 16), 7: hh(0, 7), 8: hh(80, 3), 9: hh(90, 3),
    10: hh(0, 10), 11: hh(110, 3), 12: hh(120, 3), 13: hh(0, 15), 14: hh(140, 3) },
};
console.log(JSON.stringify(out));
