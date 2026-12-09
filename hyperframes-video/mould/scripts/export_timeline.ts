// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_LIFT, T_GONE, T_JUICE, T_WORKS, T_OUT, T_BURST, T_PICK, T_CHEER, T_PRIZE } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { lift: T_LIFT, gone: T_GONE, juice: T_JUICE, works: T_WORKS, out: T_OUT, burst: T_BURST, pick: T_PICK, cheer: T_CHEER, prize: T_PRIZE },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); the soldiers hh(0, 14), the laureates hh(0, 15))
  phase: { 1: hh(10, 3), 2: hh(20, 3), 3: hh(30, 3), 4: hh(40, 3), 5: hh(50, 3), 6: hh(60, 3), 7: hh(70, 3), 8: hh(81, 3), 10: hh(82, 3),
    11: hh(110, 3), 12: hh(120, 3), 13: hh(130, 3), 14: hh(0, 14), 15: hh(0, 15), 16: hh(170, 3) },
};
console.log(JSON.stringify(out));
