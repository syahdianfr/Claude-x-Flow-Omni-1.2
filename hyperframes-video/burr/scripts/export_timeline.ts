// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_BURR0, T_BURR1, T_SCOPE, T_HOOK, T_PRESS, T_LAUGH, T_TRY, T_FRAY, T_PULL, T_PEEL, T_CHEAP, T_STICK } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { burr0: T_BURR0, burr1: T_BURR1, scope: T_SCOPE, hook: T_HOOK, press: T_PRESS, laugh: T_LAUGH, try: T_TRY, fray: T_FRAY, pull: T_PULL, peel: T_PEEL, cheap: T_CHEAP, stick: T_STICK },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); the hand-in-hand kids hh(0, 11), the runners hh(0, 15))
  phase: { 1: hh(10, 3), 2: hh(20, 3), 3: hh(30, 3), 4: hh(40, 3), 6: hh(60, 3), 7: hh(70, 3), 8: hh(80, 3), 9: hh(90, 3), 10: hh(100, 3),
    11: hh(0, 11), 12: hh(120, 3), 13: hh(130, 3), 15: hh(0, 15), 16: hh(160, 3) },
};
console.log(JSON.stringify(out));
