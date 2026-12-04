// Export the picture timeline (shot spans, walker timings, sentence/word times) for the sound design, from the same
// story.ts the picture uses. Run: ./build.sh-style esbuild bundle + node (see scripts/export_timeline.sh).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_SCREECH, T_SCREECH_END, T_CONNECT, T_PICKUP, T_BOARD0, T_BOARD1, T_POP } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { screech: T_SCREECH, screechEnd: T_SCREECH_END, connect: T_CONNECT, pickup: T_PICKUP, board0: T_BOARD0, board1: T_BOARD1, pop: T_POP },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id) }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: phOff ?? hh(who.i, 3); lines and pairs pass their own phOff)
  phase: { 1: hh(0, 2), 2: hh(0, 3), 3: hh(30, 3), 4: hh(40, 3), 5: hh(50, 3), 6: hh(0, 8), 7: hh(70, 3), 8: hh(80, 3), 9: hh(80, 3),
    10: hh(0, 10), 11: hh(0, 13), 12: hh(0, 13), 13: hh(0, 15), 14: hh(0, 16), 15: hh(0, 19) },
};
console.log(JSON.stringify(out));
