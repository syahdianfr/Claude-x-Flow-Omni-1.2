// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_PULL, T_SHOCK, T_JUMP, T_MONKS, T_SPARK, T_BOLT, T_WAS, T_BATT, T_PUSH,
  T_NEEDLE, T_LAMPS, T_LIKE } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { pull: T_PULL, shock: T_SHOCK, jump: T_JUMP, monks: T_MONKS, spark: T_SPARK, bolt: T_BOLT, was: T_WAS, batt: T_BATT, push: T_PUSH,
    needle: T_NEEDLE, lamps: T_LAMPS, like: T_LIKE },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); the family in shot 15 uses hh(0, 15))
  phase: { 1: hh(10, 3), 2: hh(20, 3), 3: hh(30, 3), 4: hh(40, 3), 6: hh(60, 3), 7: hh(70, 3), 8: hh(70, 3), 9: hh(90, 3), 10: hh(100, 3),
    11: hh(110, 3), 12: hh(120, 3), 13: hh(130, 3), 14: hh(140, 3), 15: hh(0, 15), 16: hh(160, 3), 17: hh(170, 3) },
};
console.log(JSON.stringify(out));
