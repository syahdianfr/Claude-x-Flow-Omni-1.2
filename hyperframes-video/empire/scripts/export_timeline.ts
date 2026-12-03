// Export the picture timeline (shot spans, walker timings, sentence/word times) for the sound design, from the same
// story.ts the picture uses. Run: ./build.sh-style esbuild bundle + node (see scripts/export_timeline.sh).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id) }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: phOff ?? hh(who.i, 3); lines and pairs pass their own phOff)
  phase: { ...Object.fromEntries([[1, 10], [4, 40], [5, 50], [7, 70], [8, 80], [9, 90], [11, 110], [12, 120], [13, 130], [14, 140], [15, 150], [16, 160]].map(([id, i]) => [id, hh(i, 3)])),
    2: 0, 6: hh(0, 4), 10: hh(0, 6), 17: hh(0, 8) },
};
console.log(JSON.stringify(out));
