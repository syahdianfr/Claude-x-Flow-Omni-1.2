// Export the picture timeline (shot spans, walker timings, sentence/word times) for the sound design, from the same
// story.ts the picture uses. Run: ./build.sh-style esbuild bundle + node (see scripts/export_timeline.sh).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id) }])),
  phase: Object.fromEntries([[1, 10], [4, 70], [5, 90], [7, 100], [8, 110], [9, 120], [10, 130], [11, 120], [12, 140], [13, 150], [14, 151], [15, 160], [16, 166], [17, 170], [19, 180], [20, 190], [21, 200]].map(([id, i]) => [id, hh(i, 3)])),
};
console.log(JSON.stringify(out));
