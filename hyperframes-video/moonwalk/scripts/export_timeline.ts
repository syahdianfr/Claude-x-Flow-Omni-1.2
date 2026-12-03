// Export the picture timeline (shot spans, walker timings, sentence/word times) for the sound design, from the same
// story.ts the picture uses. Run: ./build.sh-style esbuild bundle + node (see scripts/export_timeline.sh).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id) }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: phOff ?? hh(who.i, 3); the moonwalker column uses hh(i, 5))
  phase: { ...Object.fromEntries([[1, 10], [2, 20], [3, 30], [4, 40], [5, 60], [6, 70], [7, 80], [8, 90], [9, 100], [10, 110], [11, 120], [12, 130], [13, 140], [15, 150], [16, 160], [17, 170], [21, 210]].map(([id, i]) => [id, hh(i, 3)])), 19: hh(0, 5) },
};
console.log(JSON.stringify(out));
