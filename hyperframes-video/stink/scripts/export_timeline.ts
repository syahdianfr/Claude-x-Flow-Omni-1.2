// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_ONE, T_SECOND, T_THIRD, T_TIP, T_AGAIN, T_MORE1, T_WEIGHT, T_SINKS, T_CEMENT, T_MORE2, T_CLOSES, T_LEAD, T_DRILL, T_STRAIGHT, T_METRE, T_OPENS, T_STOP, T_PURPOSE } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { one: T_ONE, second: T_SECOND, third: T_THIRD, tip: T_TIP, again: T_AGAIN, more1: T_MORE1, weight: T_WEIGHT, sinks: T_SINKS, cement: T_CEMENT, more2: T_MORE2, closes: T_CLOSES, lead: T_LEAD, drill: T_DRILL, straight: T_STRAIGHT, metre: T_METRE, opens: T_OPENS, stop: T_STOP, purpose: T_PURPOSE },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); the hand-in-hand kids hh(0, 11), the runners hh(0, 15))
  phase: { 1: hh(10, 3), 2: hh(20, 3), 3: hh(30, 3), 4: hh(40, 3), 5: hh(50, 3), 6: hh(60, 3), 8: hh(80, 3), 9: hh(90, 3), 10: hh(100, 3), 11: hh(110, 3), 12: hh(120, 3), 13: hh(130, 3), 14: hh(140, 3), 15: hh(150, 3) },
};
console.log(JSON.stringify(out));
