// "Five Minutes at Midway": timeline, layout, cameras and lens per shot, all timed to the VO word timings
// (shorts/midway/voice/words.json, VO at 1.3x = 71.54 s). Camera grammar from the cartoon-3d-short skill: hard cuts on
// big jumps, smootherstep glides 18-40 f, every hold creeps (push-in), flip kicks on impacts, 4-5 deg rolls.
export const FPS = 30;
export const TOTAL = 2147;
export type V3 = [number, number, number];

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const easeOut = (u: number) => 1 - (1 - clamp01(u)) ** 3;
export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** VO word onset (s) -> frame */
export const W = (s: number) => Math.round(s * FPS);

// ---------------- layout (metres; sea level y = 0, bows point to -z) ----------------
export const DECK = 13; // flight deck height
export type Carrier = { name: string; pos: V3; island: number; hull: string; deck: string; flag: "jp" | "us" };
export const CARRIERS: Carrier[] = [
  { name: "akagi", pos: [0, 0, 0], island: -1, hull: "#5d6670", deck: "#b98a52", flag: "jp" },
  { name: "kaga", pos: [72, 0, 26], island: 1, hull: "#5a636d", deck: "#b4864f", flag: "jp" },
  { name: "soryu", pos: [-76, 0, 34], island: 1, hull: "#606a74", deck: "#bd8f57", flag: "jp" },
  { name: "hiryu", pos: [-160, 0, -270], island: -1, hull: "#5f6873", deck: "#b98a52", flag: "jp" },
  { name: "enterprise", pos: [4000, 0, 0], island: 1, hull: "#4f5d72", deck: "#8a7d6a", flag: "us" },
];
export const AKAGI = CARRIERS[0].pos, KAGA = CARRIERS[1].pos, SORYU = CARRIERS[2].pos, HIRYU = CARRIERS[3].pos, ENTERPRISE = CARRIERS[4].pos;
export type Escort = { pos: V3; yaw: number; len: number; us?: boolean };
export const ESCORTS: Escort[] = [
  { pos: [150, 0, -110], yaw: 0, len: 62 }, { pos: [-150, 0, -40], yaw: 0, len: 62 }, { pos: [40, 0, 190], yaw: 0, len: 62 },
  { pos: [-60, 0, 150], yaw: 0, len: 62 }, { pos: [190, 0, 120], yaw: 0, len: 62 },
  // Arashi, racing back to the fleet (heading toward Akagi): McClusky follows her wake
  { pos: [300, 0, 640], yaw: Math.atan2(300, 640), len: 62 },
  // Nagara, the cruiser Nagumo moved his flag to (shot 24)
  { pos: [190, 0, -470], yaw: 0, len: 90 },
  // American escorts around Enterprise (shot 10b)
  { pos: [4140, 0, -90], yaw: 0, len: 60, us: true }, { pos: [3860, 0, 70], yaw: 0, len: 60, us: true },
];
export const ARASHI = ESCORTS[5].pos, NAGARA = ESCORTS[6].pos;
/** Nagumo on the open bridge platform at the front of Akagi's island (faces the bow, -z) */
export const NAGUMO: V3 = [-8.6, DECK + 6.25, -15.6];
/** Nagumo at Nagara's rail at dusk (shot 24) */
export const NAGUMO_DUSK: V3 = [NAGARA[0] - 4.2, 7.2, NAGARA[2] + 18];
// interiors and far sets (closed rooms far from the ocean quad)
export const ISLAND: V3 = [-4000, 0, 0];
export const BASEMENT: V3 = [20000, 0, 0];
export const HANGAR: V3 = [20000, 0, 300];
export const BEDROOM: V3 = [20000, 0, 600];
export const KITCHEN: V3 = [20000, 0, 900];
export const ISLAND_Y = 1.3; // island ground height
/** Midway radioman + water tank on the island (shot 5) */
export const RADIOMAN: V3 = [ISLAND[0] + 12, ISLAND_Y, ISLAND[2] + 22];
export const TANK: V3 = [ISLAND[0] + 15.2, ISLAND_Y, ISLAND[2] + 20.5];
/** small bomb hole on Akagi's deck that the crew patches (shot 20) */
export const HOLE: V3 = [1.5, DECK, 22];

// ---------------- flights ----------------
/** straight flight: position at time t (s) from p0 at t0 with velocity v (m/s) */
export const fly = (p0: V3, v: V3, t0: number, t: number): V3 => [p0[0] + v[0] * (t - t0), p0[1] + v[1] * (t - t0), p0[2] + v[2] * (t - t0)];
/** Kate formation over Midway at dawn (shots 6-7): heading -x */
export const KATE_V: V3 = [-48, 0, 0];
export const KATE0: V3 = [ISLAND[0] + 330, 110, ISLAND[2] + 10];
export const KATE_FORM: V3[] = [[0, 0, 0], [16, 2, 14], [16, -2, -14], [32, 4, 28], [32, -4, -28], [48, 1, 7]];
export const kate = (i: number, t: number): V3 => add(fly(KATE0, KATE_V, 17.2, t), KATE_FORM[i]);
/** the late scout floatplane (shot 10), heading +x above the clouds toward the Americans */
export const SCOUT0: V3 = [ENTERPRISE[0] - 520, 520, ENTERPRISE[2] + 260];
export const SCOUT_V: V3 = [52, 0, -8];
export const scout = (t: number) => fly(SCOUT0, SCOUT_V, 25.2, t);
/** American torpedo planes skimming in from +x toward Kaga (shot 13) */
export const TBD_V: V3 = [-46, 0, -6];
export const tbd = (i: number, t: number): V3 => add(fly([380, 11, 90], TBD_V, 32.3, t), [i * 26, (i % 2) * 2, i * 15]);
/** Zero fighters diving after them (shots 13-15) */
export const zero = (i: number, t: number, t0: number, from: V3, to: V3, dur: number): V3 => {
  const u = clamp01((t - t0 - i * 0.25) / dur), k = u * u * (3 - 2 * u);
  return add(lerp3(from, to, k), [i * 14, -i * 3, i * 10]);
};
/** Dauntless dive bombers high above the clouds (shots 16-18), heading toward the fleet (-z) */
export const SBD_V: V3 = [-14, 0, -66];
export const SBD0: V3 = [380, 860, 1100];
export const SBD_FORM: V3[] = [[0, 0, 0], [-14, -2, 12], [14, -2, 12], [-28, -4, 24], [28, -4, 24], [0, -5, 26]];
export const sbd = (i: number, t: number): V3 => add(fly(SBD0, SBD_V, 42.4, t), SBD_FORM[i]);
/** the dive onto Kaga (shot 18): the lead SBD from 360 m straight down; bomb away at frame BOMB_AWAY */
export const DIVE0 = W(47.5), BOMB_AWAY = W(48.6);
export const diveY = (f: number) => 360 - 300 * smooth((f - DIVE0) / (BOMB_AWAY + 4 - DIVE0)) ** 1.3;

// ---------------- shots ----------------
export type Light = "day" | "golden" | "dawn" | "interior" | "high";
export type Set = "sea" | "island" | "basement" | "hangar" | "bedroom" | "kitchen";
/** fire: which carriers burn (indices into CARRIERS) and since when (s) */
export type ShotDef = { id: number; a: number; b: number; light: Light; set: Set; fire?: [number, number][]; sunAz?: number; sunEl?: number };
const HITS3: [number, number][] = [[1, 48.85], [0, 49.15], [2, 49.65]];
export const SHOTS: ShotDef[] = [
  { id: 1, a: 0, b: 86, light: "day", set: "sea", fire: [[0, -9], [1, -9], [2, -9]], sunAz: 110 }, // hook: three carriers burning
  { id: 2, a: 86, b: 165, light: "day", set: "sea", sunAz: 120 }, // Nagumo can't decide (bomb / torpedo bubble)
  { id: 3, a: 165, b: 332, light: "day", set: "sea", sunAz: 100 }, // the fleet heads for Midway
  { id: 4, a: 332, b: 389, light: "interior", set: "basement" }, // codebreakers
  { id: 5, a: 389, b: 516, light: "day", set: "island", sunAz: 70 }, // the fake water-machine message
  { id: 6, a: 516, b: 600, light: "dawn", set: "island" }, // dawn raid on Midway
  { id: 7, a: 600, b: 652, light: "dawn", set: "island" }, // "hit it again"
  { id: 8, a: 652, b: 690, light: "day", set: "sea", sunAz: 120 }, // Nagumo orders
  { id: 9, a: 690, b: 756, light: "interior", set: "hangar" }, // torpedoes off, bombs on
  { id: 10, a: 756, b: 846, light: "high", set: "sea", sunAz: 80 }, // the late scout spots the Americans
  { id: 11, a: 846, b: 900, light: "interior", set: "hangar" }, // swap back
  { id: 12, a: 900, b: 970, light: "interior", set: "hangar" }, // bombs piled on the floor
  { id: 13, a: 970, b: 1092, light: "day", set: "sea", sunAz: 70 }, // torpedo planes low
  { id: 14, a: 1092, b: 1185, light: "day", set: "sea", sunAz: 60 }, // luckily: the Zeros dive down
  { id: 15, a: 1185, b: 1272, light: "day", set: "sea", sunAz: 60 }, // unluckily: nobody watching the sky
  { id: 16, a: 1272, b: 1350, light: "high", set: "sea", sunAz: 75 }, // dive bombers above the clouds
  { id: 17, a: 1350, b: 1425, light: "high", set: "sea", sunAz: 90 }, // following the lagging destroyer
  { id: 18, a: 1425, b: 1462, light: "day", set: "sea", sunAz: 80, fire: [] }, // straight down
  { id: 19, a: 1462, b: 1542, light: "day", set: "sea", sunAz: 110, fire: HITS3 }, // three carriers on fire
  { id: 20, a: 1542, b: 1609, light: "day", set: "sea", sunAz: 100 }, // a carrier can usually take a bomb
  { id: 21, a: 1609, b: 1701, light: "interior", set: "hangar" }, // fuelled planes and loose bombs
  { id: 22, a: 1701, b: 1872, light: "interior", set: "bedroom" }, // the outfits analogy
  { id: 23, a: 1872, b: 2020, light: "golden", set: "sea", fire: [[0, -30], [1, -30], [2, -30], [3, -5]] }, // nightfall: Hiryu burning too
  { id: 24, a: 2020, b: 2098, light: "golden", set: "sea", fire: [[0, -30], [1, -30], [2, -30], [3, -30]] }, // Nagumo at Nagara's rail
  { id: 25, a: 2098, b: TOTAL, light: "interior", set: "kitchen" }, // boil an egg
];
/** crossfades (frames) at place / time changes */
export const XFADE: Record<number, number> = { 4: 6, 5: 6, 6: 8, 8: 6, 9: 6, 10: 6, 13: 6, 16: 8, 20: 6, 21: 6, 22: 8, 23: 8, 25: 6 };
/** white flashes: after the hook, on "explosive" */
export const FLASHES = [165, W(61.47)];

export const shotAt = (f: number) => SHOTS.find((s) => f >= s.a && f < s.b) ?? SHOTS[SHOTS.length - 1];
export const layersAt = (f: number): { id: number; alpha: number }[] => {
  for (const s of SHOTS) {
    const x = XFADE[s.id];
    if (x && f >= s.a - x / 2 && f < s.a + x / 2) return [{ id: s.id - 1, alpha: 1 }, { id: s.id, alpha: (f - (s.a - x / 2) + 1) / (x + 1) }];
  }
  return [{ id: shotAt(f).id, alpha: 1 }];
};
/** fire level (0..1) of carrier ci in shot id at time t */
export const fireOf = (id: number, ci: number, t: number) => {
  const e = SHOTS[id - 1].fire?.find(([c]) => c === ci);
  return e ? smooth((t - e[1]) / 1.2) : 0;
};

// ---------------- camera ----------------
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
type Shot = Partial<Cam> & { pos: V3; look: V3 };
type Key = { f: number; dur?: number; cut?: boolean; s: (f: number) => Shot };
export const glide = (u: number) => { const x = clamp01(u); return x * x * x * (x * (6 * x - 15) + 10); };
const mixCam = (a: Cam, b: Cam, k: number): Cam => ({
  pos: lerp3(a.pos, b.pos, k), look: lerp3(a.look, b.look, k), fov: a.fov + (b.fov - a.fov) * k, roll: a.roll + (b.roll - a.roll) * k,
});
const full = (c: Shot): Cam => ({ fov: 40, roll: 0, ...c });
const run = (keys: Key[], f: number) => {
  let cur = full(keys[0].s(f));
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (f < k.f) break;
    cur = k.cut ? full(k.s(f)) : mixCam(cur, full(k.s(f)), glide((f - k.f) / (k.dur ?? 24)));
  }
  return cur;
};
const T = (f: number) => f / FPS;
/** push-in factor since f0 (rate per frame; punch raises it for n frames with 8 f soft edges) */
const pushK = (f: number, f0: number, rate: number, punch = 0, n = 35) => {
  const x = Math.max(0, f - f0);
  let s = rate * x;
  if (punch > rate) for (let i = 0; i < Math.min(x, n); i++) s += (punch - rate) * Math.max(0, Math.min(1, (i + 0.5) / 8, (n - i - 0.5) / 8));
  return Math.exp(-s);
};
const dolly = (pos: V3, look: V3, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos: [look[0] + (pos[0] - look[0]) * k, look[1] + (pos[1] - look[1]) * k, look[2] + (pos[2] - look[2]) * k], look, ...rest });
const zoom = (pos: V3, look: V3, fov: number, k: number, rest: Partial<Cam> = {}): Shot =>
  ({ pos, look, fov: (360 / Math.PI) * Math.atan(Math.tan((fov * Math.PI) / 360) * k), ...rest });
const rel = (o: V3, x: number, y: number, z: number): V3 => [o[0] + x, o[1] + y, o[2] + z];

const N = NAGUMO, H = HANGAR, B = BASEMENT, R = BEDROOM, K = KITCHEN;
const CAMS: Record<number, Key[]> = {
  // 1 hook: low aerial over the three burning carriers, closer on "five minutes"
  1: [
    { f: 0, s: (f) => dolly([95, 48, 215], [-4, 9, 14], pushK(f, 0, 0.0025), { fov: 42 }) },
    { f: 40, dur: 32, s: (f) => dolly([62, 30, 150], [-2, 11, 10], pushK(f, 40, 0.003), { fov: 40, roll: -0.04 }) },
  ],
  // 2 Nagumo MS on the bridge platform; closer + roll on "changing his mind"
  2: [
    { f: 86, s: (f) => dolly(rel(N, 1.8, 1.75, -6.2), rel(N, 0.15, 1.35, 0), pushK(f, 86, 0.0025), { fov: 38 }) },
    { f: 112, dur: 22, s: (f) => dolly(rel(N, 1.0, 1.85, -4.4), rel(N, 0.25, 1.5, 0), pushK(f, 112, 0.003, 0.006, 30), { fov: 36, roll: 0.045 }) },
  ],
  // 3 the fleet: wide aerial, then low over Akagi's bow toward the far island ("Midway" punch)
  3: [
    { f: 165, s: (f) => dolly([210, 125, 300], [-15, 0, -30], pushK(f, 165, 0.002), { fov: 44 }) },
    { f: 255, cut: true, s: (f) => zoom([5, DECK + 3.2, -36], [12, 8, -600], 40, pushK(f, 255, 0.0018, 0.007, 30), { roll: 0.03 }) },
    { f: W(10.39) - 6, dur: 2, s: (f) => zoom([5, DECK + 3.2, -36], [14, 6, -900], 40, pushK(f, 255, 0.0018) * pushK(f, W(10.39) - 6, 0.0, 0.012, 30), { roll: 0.03 }) },
  ],
  // 4 codebreakers in the basement: MS of the boss, push on "already know"
  4: [
    { f: 328, s: (f) => dolly(rel(B, 0.9, 1.75, 4.4), rel(B, 0, 1.25, 0), pushK(f, 328, 0.0025, 0.006, 30), { fov: 38 }) },
  ],
  // 5 Midway radioman fakes the message; glide to the (perfectly fine) water machine on "water machine"
  5: [
    { f: 386, s: (f) => dolly(rel(RADIOMAN, 2.4, 1.55, 5.4), rel(RADIOMAN, 0.6, 1.35, 0), pushK(f, 386, 0.0022), { fov: 40 }) },
    { f: W(15.9), dur: 26, s: (f) => dolly(rel(RADIOMAN, 3.2, 1.7, 5.6), rel(TANK, -0.6, 1.5, 0), pushK(f, W(15.9), 0.0025), { fov: 40, roll: -0.04 }) },
  ],
  // 6 dawn raid: formation passes over the island, bursts below
  6: [
    { f: 512, s: (f) => { const p = kate(0, T(f)); return dolly(add(p, [58, 24, 14]), lerp3(add(p, [-20, -20, 0]), rel(ISLAND, -20, 0, 0), 0.5), pushK(f, 512, 0.002), { fov: 44, roll: 0.03 }); } },
  ],
  // 7 the strike leader in his cockpit radios back: the camera rides beside the lead Kate
  7: [
    { f: 600, s: (f) => { const p = kate(0, T(f)); return dolly(add(p, [2.0, 1.8, 10.5]), add(p, [0.4, 0.6, 0]), pushK(f, 600, 0.003, 0.007, 28), { fov: 38, roll: -0.04 }); } },
  ],
  // 8 Nagumo orders (same platform, wider and lower)
  8: [
    { f: 652, s: (f) => dolly(rel(N, -1.6, 1.7, -6.0), rel(N, 0, 1.4, 0), pushK(f, 652, 0.003, 0.006, 28), { fov: 38, roll: -0.04 }) },
  ],
  // 9 hangar: torpedoes off, bombs on
  9: [
    { f: 690, s: (f) => dolly(rel(H, 9.5, 2.6, 12), rel(H, 1.0, 1.0, 1), pushK(f, 690, 0.0025), { fov: 42 }) },
  ],
  // 10 the late scout above the clouds, then straight down at the Americans on "spots"
  10: [
    { f: 756, s: (f) => { const p = scout(T(f)); return dolly(add(p, [-2.5, 1.9, 12.5]), add(p, [0.6, 0.6, 0]), pushK(f, 756, 0.0025), { fov: 38, roll: 0.035 }); } },
    { f: W(27.02) - 2, cut: true, s: (f) => dolly(rel(ENTERPRISE, -60, 300, 230), rel(ENTERPRISE, 0, 0, 0), pushK(f, W(27.02), 0.002, 0.008, 25), { fov: 40 }) },
  ],
  // 11 hangar chaos: everything back
  11: [
    { f: 846, s: (f) => dolly(rel(H, 9.8, 1.9, -9), rel(H, 2, 1.3, 2), pushK(f, 846, 0.003), { fov: 42, roll: 0.035 }) },
  ],
  // 12 bombs piled on the floor: low, push on "piled"
  12: [
    { f: 900, s: (f) => dolly(rel(H, 7.6, 1.0, -1.0), rel(H, 5, 0.45, 4), pushK(f, 900, 0.002, 0.006, 30), { fov: 40 }) },
  ],
  // 13 torpedo planes low over the waves toward Kaga; Zeros pounce
  13: [
    { f: 970, s: (f) => dolly([205, 6.5, 52], [330, 12, 88], pushK(f, 970, 0.0018), { fov: 42 }) },
    { f: W(34.2), cut: true, s: (f) => dolly([250, 15, 150], [305, 5, 96], pushK(f, W(34.2), 0.003), { fov: 40, roll: 0.04 }) },
  ],
  // 14 luckily: every Zero swoops down to wave height
  14: [
    { f: 1092, s: (f) => dolly([165, 7, -30], [128, 62, -92], pushK(f, 1092, 0.002), { fov: 46, roll: -0.03 }) },
  ],
  // 15 unluckily: tilt up from the low Zeros to the empty sky
  15: [
    { f: 1185, s: () => ({ pos: [140, 9, -60], look: [100, 9, -120], fov: 44 }) },
    { f: 1196, dur: 40, s: (f) => zoom([140, 9, -60], [118, 220, -130], 44, pushK(f, 1236, 0.002), { roll: 0.04 }) },
  ],
  // 16 dive bombers above the clouds: ride beside the lead, he points down
  16: [
    { f: 1272, s: (f) => { const p = sbd(0, T(f)); return dolly(add(p, [11.5, 1.9, -2.0]), add(p, [0.3, 0.6, -0.8]), pushK(f, 1272, 0.0025), { fov: 38, roll: 0.035 }); } },
  ],
  // 17 looking down past the formation at the lagging destroyer's wake, which points at the fleet
  17: [
    { f: 1350, s: (f) => dolly([420, 760, 860], [210, 0, 450], pushK(f, 1350, 0.0022, 0.006, 30), { fov: 42 }) },
  ],
  // 18 straight down: above the diving SBD, Kaga's deck rushing up
  18: [
    { f: 1425, s: (f) => { const y = diveY(f); return { pos: [KAGA[0] - 6, y + 26, KAGA[2] + 18], look: [KAGA[0], DECK, KAGA[2] - 4], fov: 46, roll: 0.05 + 0.002 * (f - 1425) }; } },
  ],
  // 19 wide: three carriers hit, one after another
  19: [
    { f: 1462, s: (f) => dolly([-150, 58, 230], [0, 8, 10], pushK(f, 1462, 0.0022), { fov: 44, roll: 0.03 }) },
    { f: W(50.48), dur: 24, s: (f) => dolly([-120, 45, 185], [5, 10, 12], pushK(f, W(50.48), 0.003), { fov: 42, roll: -0.03 }) },
  ],
  // 20 a carrier can usually take a bomb: the crew patches a hole
  20: [
    { f: 1542, s: (f) => dolly(rel(HOLE, 3.2, 1.8, 6.5), rel(HOLE, 0, 0.6, 0), pushK(f, 1542, 0.0025), { fov: 40 }) },
  ],
  // 21 hangar: slide past fuelled planes and loose bombs
  21: [
    { f: 1609, s: (f) => { const u = glide((f - 1609) / 92); return { pos: rel(H, 10.6, 1.9, -12 + 22 * u), look: rel(H, 0, 1.0, -8 + 22 * u), fov: 40, roll: 0.03 }; } },
  ],
  // 22 bedroom: outfits -> floor covered -> explosive
  22: [
    { f: 1701, s: (f) => dolly(rel(R, 0.8, 1.45, 4.6), rel(R, 0, 1.3, 0), pushK(f, 1701, 0.0025), { fov: 40 }) },
    { f: W(58.69) - 10, dur: 30, s: (f) => dolly(rel(R, 0.6, 3.4, 5.4), rel(R, 0, 0.5, 0), pushK(f, W(58.69) + 20, 0.0025), { fov: 44 }) },
    { f: W(60.72), dur: 20, s: (f) => dolly(rel(R, 0.4, 2.6, 4.2), rel(R, 0, 0.6, 0), pushK(f, W(60.72), 0.003, 0.008, 25), { fov: 42, roll: 0.045 }) },
  ],
  // 23 nightfall: the fourth carrier burning, crane up and away on "push across the Pacific"
  23: [
    { f: 1872, s: (f) => dolly(rel(HIRYU, 95, 26, 150), rel(HIRYU, 0, 10, 0), pushK(f, 1872, 0.002), { fov: 40 }) },
    { f: W(64.8), dur: 40, s: (f) => dolly(rel(HIRYU, 180, 95, 280), rel(HIRYU, -20, 0, -40), pushK(f, W(64.8) + 40, 0.0015), { fov: 42, roll: 0.0 }) },
  ],
  // 24 Nagumo at the rail, the burning fleet behind him; closer on "five minutes to lose it"
  24: [
    { f: 2020, s: (f) => dolly(rel(NAGUMO_DUSK, 3.2, 1.4, -5.6), rel(NAGUMO_DUSK, 0, 1.5, 0), pushK(f, 2020, 0.0025), { fov: 38 }) },
    { f: W(68.57) - 10, dur: 24, s: (f) => dolly(rel(NAGUMO_DUSK, 2.0, 1.55, -3.6), rel(NAGUMO_DUSK, 0, 1.6, 0), pushK(f, W(68.57) + 14, 0.003), { fov: 36, roll: -0.04 }) },
  ],
  // 25 an egg in a pot, the timer dings on "egg"
  25: [
    { f: 2094, s: (f) => dolly(rel(K, 0.3, 1.62, 0.62), rel(K, 0.02, 1.06, -0.1), pushK(f, 2094, 0.003, 0.007, 30), { fov: 40 }) },
  ],
};

/** impact kicks (s, gain): image offset flips sign every frame, decays over 7 f */
const KICKS: [number, number][] = [
  [18.75, 0.6], [19.25, 0.5], [34.36, 0.9], [48.85, 1.2], [49.15, 1.4], [49.65, 1.2], [53.2, 0.4], [61.5, 1.8], [71.17, 0.5],
];
export const kickAt = (t: number) => {
  let a = 0;
  for (const [t0, g] of KICKS) {
    const n = Math.floor((t - t0) * FPS + 1e-6);
    if (n >= 0 && n < 7) a += g * (n % 2 ? -1 : 1) * (1 - n / 7) ** 1.5;
  }
  return a;
};
export const camAt = (id: number, f: number): Cam => {
  const c = run(CAMS[id], f), a = kickAt(T(f));
  if (!a) return c;
  const d: V3 = [c.look[0] - c.pos[0], c.look[1] - c.pos[1], c.look[2] - c.pos[2]];
  const L = Math.hypot(...d), h = Math.hypot(d[0], d[2]) || 1;
  const m = (3 / 640) * Math.tan((c.fov * Math.PI) / 360) * L * a;
  return { ...c, look: [c.look[0] - (d[2] / h) * m, c.look[1] + 0.6 * m, c.look[2] + (d[0] / h) * m], roll: c.roll + a * 0.004 };
};

// ---------------- lens ----------------
/** cInf = blur-disc radius (px at 1080x1920) at infinity; focus = world point (else the camera look point) */
export type Dof = { f: number; dur?: number; cInf: number; focus?: (f: number) => V3 };
export const DOF: Dof[] = [
  { f: 0, cInf: 0 }, // hook aerial
  { f: 86, cInf: 13, focus: () => rel(N, 0.1, 1.75, 0) }, // Nagumo MS: eyes
  { f: 165, cInf: 0 }, // fleet aerial
  { f: 255, cInf: 3 }, // bow, far island barely soft
  { f: 332, cInf: 12 }, // basement MS
  { f: 389, cInf: 10, focus: () => rel(RADIOMAN, 0, 1.75, 0) }, // radioman
  { f: W(15.9), dur: 26, cInf: 10 }, // tank (focus = look)
  { f: 516, cInf: 0 }, // dawn raid wide
  { f: 600, cInf: 12 }, // cockpit
  { f: 652, cInf: 12, focus: () => rel(N, 0, 1.75, 0) }, // Nagumo orders
  { f: 690, cInf: 9 }, // hangar
  { f: 756, cInf: 10 }, // scout cockpit
  { f: W(27.02) - 2, cInf: 0 }, // looking down at the Americans
  { f: 846, cInf: 9 }, // hangar chaos
  { f: 900, cInf: 12 }, // bomb pile
  { f: 970, cInf: 0 }, // torpedo run
  { f: 1272, cInf: 10 }, // SBD cockpit
  { f: 1350, cInf: 0 }, // looking down
  { f: 1542, cInf: 12 }, // deck patch
  { f: 1609, cInf: 9 }, // hangar slide
  { f: 1701, cInf: 11 }, // bedroom
  { f: W(58.69) - 10, dur: 30, cInf: 6 }, // bedroom wide
  { f: 1872, cInf: 0 }, // dusk wide
  { f: 2020, cInf: 12, focus: () => rel(NAGUMO_DUSK, 0, 1.75, 0) }, // Nagumo at the rail
  { f: 2098, cInf: 14 }, // egg
];
export const dofAt = (f: number) => {
  let i = 0; while (i + 1 < DOF.length && f >= DOF[i + 1].f) i++;
  const d = DOF[i], p = DOF[Math.max(0, i - 1)];
  const k = d.dur ? Math.min(1, (f - d.f) / d.dur) : 1;
  return { cInf: p.cInf + (d.cInf - p.cInf) * k, focus: d.focus };
};
