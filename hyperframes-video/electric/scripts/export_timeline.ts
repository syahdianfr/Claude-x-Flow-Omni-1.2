// Export the picture timeline (shot spans, walker timings, sentence/word times, story beats) for the sound design, from
// the same story.ts the picture uses. Run: scripts/export_timeline.sh (esbuild bundle + node).
import { SHOTS, shotSpan, WALKS, walkKeys, ST, TOTAL, FPS, T_LIFT, T_HALO, T_HAIR, T_TURKEY, T_FRAME, T_FLECK, T_SHINE, T_ORBIT, T_GLASSES,
  T_HOLD, T_OFF, T_LOOK } from "../src/story";
const hh = (i: number, s = 0) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return v - Math.floor(v); };
const out = {
  fps: FPS, total: TOTAL, sentences: ST,
  beats: { lift: T_LIFT, halo: T_HALO, hair: T_HAIR, turkey: T_TURKEY, frame: T_FRAME, fleck: T_FLECK, shine: T_SHINE, orbit: T_ORBIT,
    glasses: T_GLASSES, hold: T_HOLD, off: T_OFF, look: T_LOOK },
  shots: SHOTS.map((s) => ({ id: s.id, a: s.a, b: s.b, span: shotSpan(s.id), light: s.light, set: s.set })),
  walks: Object.fromEntries(Object.entries(WALKS).map(([id, w]) => [id, { v: w.v, stop: w.stop ?? null, pace: w.pace ?? null, delay: w.delay ?? 0, keys: walkKeys(+id), p0: w.p0, yaw: w.yaw }])),
  // the lead walker's walk-cycle offset per shot (cast.ts: walker(..., hh(base, 3)); line() leads use hh(0, seed))
  phase: { 1: hh(0, 4), 2: hh(0, 2), 3: hh(30, 3), 4: hh(40, 3), 5: hh(50, 3), 6: hh(60, 3), 7: hh(70, 3), 8: hh(80, 3), 9: hh(90, 3),
    10: hh(100, 3), 11: hh(110, 3), 12: hh(0, 12), 14: hh(140, 3), 16: hh(160, 3) },
};
console.log(JSON.stringify(out));
