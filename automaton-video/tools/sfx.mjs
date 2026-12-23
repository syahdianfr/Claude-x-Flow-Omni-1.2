// Builds the whole sound bed, effects only, no music: assets/audio/sfx.mp3.
// Run: node tools/sfx.mjs   (again after tools/retime.mjs whenever the
// voiceover changes, then node tools/overlays.mjs).
//
// Every sound has a cause on screen, and it is computed from the same
// timeline and kinematics the picture uses, so it stays in sync after a retime:
//   pen       - the nib's scratch follows the pen's own speed on the paper; a
//               tap when it lands, a small click when it lifts
//   clockwork - one tick for each tooth of the cam wheel that passes, so the
//               ticking speeds up and slows down with the machine
//   cams      - the followers' wheels rolling on the edges, a knock on each bump
//   key       - ratchet clicks and the spring creaking as it tightens
//   fan       - its vanes beating the air
//   discs     - nut unscrewed, set slid off, new set slid on and seated
//   paper     - the finished sheet sliding away
//   X-ray     - scan sweep when the case is opened
//   air       - a breath of air that follows the camera's speed
//   ambience  - the hush of a large old room, with its echo on the machine
//   hits      - pops on labels and cards, two bass impacts (hook, payoff),
//               from the HyperFrames sound library (Pixabay Content License)
// With a voiceover (vo-timing.js), the bed ducks under the words.
// Synthesis is seeded, so the file is the same on every run.
import { writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { DURATION, EV, TAGS, CARDS, unwarp, ramp, ease, shotAt, turnAt, programOf, soloOf, SHOTS } from "../assets/scene/timeline.js";
import { machineAt } from "../assets/scene/mech.js";
import { penAt } from "../assets/scene/path.js";
import { VO } from "../assets/scene/vo-timing.js";

const here = dirname(fileURLToPath(import.meta.url));
const project = join(here, "..");
const SR = 48000;
const N = Math.ceil(DURATION * SR);
const TARGET_LUFS = VO ? -24 : -17; // under a voiceover / on its own
const CEILING = 10 ** (-3 / 20); // sample peak ceiling, -3 dBFS, so the mp3 stays under -1 dBTP

// ---------- small DSP kit ----------
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = prng(1000);
const noise = () => rnd() * 2 - 1;

// RBJ biquad, coefficients can change while running
class Biquad {
  constructor() {
    this.x1 = this.x2 = this.y1 = this.y2 = 0;
    this.set("lp", 1000, 0.707);
  }
  set(type, f, q) {
    f = Math.min(Math.max(f, 10), SR * 0.45);
    const w = (2 * Math.PI * f) / SR;
    const c = Math.cos(w);
    const al = Math.sin(w) / (2 * q);
    let b0, b1, b2;
    if (type === "lp") [b0, b1, b2] = [(1 - c) / 2, 1 - c, (1 - c) / 2];
    else if (type === "hp") [b0, b1, b2] = [(1 + c) / 2, -(1 + c), (1 + c) / 2];
    else [b0, b1, b2] = [al, 0, -al]; // band-pass, 0 dB peak
    const a0 = 1 + al;
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = (-2 * c) / a0;
    this.a2 = (1 - al) / a0;
    return this;
  }
  run(x) {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

// layers (mono unless stereo), mixed at the end
const layer = () => new Float32Array(N);
const L = { scratchL: layer(), scratchR: layer(), room: layer(), refL: layer(), refR: layer(), boom: layer(), airL: layer(), airR: layer(), swish: layer(), hitL: layer(), hitR: layer() };
const S = (t) => Math.round(t * SR);
const cues = [];
const cue = (t, what) => cues.push([Math.round(t * 1000) / 1000, what]);

// one short sound rendered by fn(time since start) into a layer
function place(buf, t0, len, fn) {
  const a = Math.max(0, S(t0));
  const b = Math.min(N, S(t0 + len));
  for (let n = a; n < b; n++) buf[n] += fn((n - S(t0)) / SR);
}
// the same into both sides of a stereo pair, pan -1 (left) .. 1 (right)
function placeSt(t0, len, pan, fn) {
  const gl = Math.sqrt((1 - pan) / 2);
  const gr = Math.sqrt((1 + pan) / 2);
  const a = Math.max(0, S(t0));
  const b = Math.min(N, S(t0 + len));
  for (let n = a; n < b; n++) {
    const x = fn((n - S(t0)) / SR);
    L.refL[n] += gl * x;
    L.refR[n] += gr * x;
  }
}
// a metallic tick: two damped partials and a click of noise
function tick(buf, t0, amp, f = 3400, tau = 0.004) {
  const f2 = f * 1.53;
  const hp = new Biquad().set("hp", 1800, 0.7);
  place(buf, t0, tau * 8, (s) => {
    const e = (1 - Math.exp(-s / 0.00025)) * Math.exp(-s / tau);
    return amp * e * (0.55 * Math.sin(2 * Math.PI * f * s) + 0.3 * Math.sin(2 * Math.PI * f2 * s) + 0.5 * hp.run(noise()) * Math.exp(-s / 0.0012));
  });
}
// a low thump: falling sine and low-passed noise
function thump(buf, t0, amp, f0 = 75, f1 = 45, tau = 0.12, noiseAmt = 0.6) {
  const lp = new Biquad().set("lp", 220, 0.8);
  let ph = 0;
  place(buf, t0, tau * 7, (s) => {
    const f = f1 + (f0 - f1) * Math.exp(-s / (tau * 0.6));
    ph += (2 * Math.PI * f) / SR;
    const env = (1 - Math.exp(-s / 0.004)) * Math.exp(-s / tau);
    return amp * env * (Math.sin(ph) + noiseAmt * 2.2 * lp.run(noise()));
  });
}
// filtered noise over [a, b]: centre f(k), level amp(k), pan(k), k = 0..1 across the span
function sweep(a, b, { type = "bp", f, q = 1, amp, pan = () => 0, gain = 1 }) {
  const flt = new Biquad();
  let i = 0;
  const n0 = Math.max(0, S(a));
  const n1 = Math.min(N, S(b));
  for (let n = n0; n < n1; n++) {
    const k = (n - S(a)) / (S(b) - S(a));
    if ((i++ & 31) === 0) flt.set(type, f(k), q);
    const x = gain * amp(k) * flt.run(noise());
    const p = pan(k);
    L.refL[n] += Math.sqrt((1 - p) / 2) * x;
    L.refR[n] += Math.sqrt((1 + p) / 2) * x;
  }
}
// an icy glint: a high, bell-like partial pair
function glint(t0, amp, f, pan = 0) {
  placeSt(t0, 0.5, pan, (s) => {
    const e = (1 - Math.exp(-s / 0.0015)) * Math.exp(-s / 0.11);
    return amp * e * (Math.sin(2 * Math.PI * f * s) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * s));
  });
}
// struck metal: a handful of damped, slightly off-harmonic partials and a click
function struck(t0, amp, f, { tau = 0.05, pan = 0, ratios = [1, 1.62, 2.41, 3.37, 4.6, 6.1], click = 0.7, seed = 1 } = {}) {
  const r = prng(seed * 97 + Math.round(f));
  const ps = ratios.map((k, i) => ({ f: f * k * (0.985 + 0.03 * r()), a: (0.55 + 0.45 * r()) / (1 + 0.45 * i), tau: tau / (1 + 0.55 * i), ph: r() * 6.28 }));
  const hp = new Biquad().set("hp", 1500, 0.7);
  placeSt(t0, tau * 9, pan, (s) => {
    let y = 0;
    for (const p of ps) y += p.a * Math.exp(-s / p.tau) * Math.sin(2 * Math.PI * p.f * s + p.ph);
    return amp * ((1 - Math.exp(-s / 0.0002)) * 0.5 * y + click * Math.exp(-s / 0.0016) * hp.run(noise()));
  });
}
// brass or steel parts meeting: low body, struck partials and a second, softer contact
function clack(t0, amp, f = 620, pan = 0) {
  thump(L.boom, t0, 0.4 * amp, 190, 110, 0.03, 0.7);
  struck(t0, 0.5 * amp, f, { tau: 0.045, pan });
  struck(t0 + 0.021, 0.2 * amp, f * 1.33, { tau: 0.03, pan, seed: 5 });
}
// brass: thin, bright, longer ring
const ping = (t0, amp, f = 3150, pan = 0, tau = 0.16) => struck(t0, amp, f, { tau, pan, ratios: [1, 1.71, 2.63, 3.19], click: 0.25, seed: 9 });
// something sliding on steel: rough, narrow noise with a faint ring
const slide = (a, b, amp, f0 = 900, f1 = 1500, pan = () => 0) => {
  sweep(a, b, { f: (k) => f0 + (f1 - f0) * k, q: 2.2, amp: (k) => amp * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.1), pan });
  sweep(a, b, { f: (k) => 2.9 * (f0 + (f1 - f0) * k), q: 5, amp: (k) => 0.5 * amp * Math.min(1, k / 0.2) * Math.min(1, (1 - k) / 0.1), pan });
};

// ---------- the timeline, sampled ----------
// shot id and progress every 5 ms, so the beds can follow the cutting
const STEP = 0.005;
const SAMPLES = Math.ceil(DURATION / STEP) + 2;
const shotTab = [];
for (let i = 0; i < SAMPLES; i++) shotTab.push(shotAt(Math.min(DURATION - 1e-6, i * STEP)));
const shotOf = (t) => shotTab[Math.min(SAMPLES - 1, Math.max(0, Math.round(t / STEP)))];
const P = (t, k) => ramp(t, EV[k]);
const tagStart = (text) => (TAGS.find((x) => x[2] === text) || [null])[0];
const OFF = EV.closed[0]; // the case is whole again on the payoff
// a level per shot that follows hard cuts within ~10 ms
function bed(levelOf) {
  const out = new Float32Array(N);
  let g = 0;
  const a = 1 - Math.exp(-1 / (0.01 * SR));
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const s = shotOf(t);
    g += (levelOf(s, t) - g) * a;
    out[n] = g;
  }
  return out;
}
const fadeOut = (t) => 1 - ease(ramp(t, [DURATION - 1.4, DURATION - 0.05])); // the bed fades on the last frames

const shotBy = (id) => SHOTS.find((s) => s.id === id);
const endOf = (id) => SHOTS[SHOTS.indexOf(shotBy(id)) + 1]?.t ?? DURATION;
const env = (k, att = 0.25, rel = 0.35) => Math.min(1, k / att) * Math.min(1, (1 - k) / rel);

// ---------- the machine, sampled every 2 ms ----------
// what each shot lets us hear: the pen, the clockwork, the followers
const HEAR = {
  hook: [0.9, 0.16, 0.1], open: [0.5, 0.6, 0.15], key: [0, 0, 0], gears: [0, 1.5, 0.15], fan: [0, 0.8, 0], discs: [0, 1.2, 0.7], wheel: [0, 0.7, 1.7],
  side: [0.5, 0.5, 0.75], page: [0.45, 0.5, 0.75], third: [0.6, 0.5, 0.9], lift: [1, 0.25, 0.15], all: [0.75, 0.7, 0.6], turn: [0.55, 0.45, 0.15], swap: [0, 0, 0], ship: [0.5, 0.4, 0.12], close: [0.7, 0.16, 0.05],
};
const tables = {};
const table = (program, solo) =>
  (tables[`${program}:${solo}`] ??= Array.from({ length: 361 }, (_, g) => {
    const m = machineAt(program, g % 360, solo);
    return { side: m.roller.side[0], page: m.roller.page[1], lift: m.roller.lift[1] };
  }));
const FAN = { fan: 2.1, gears: 0.8, open: 0.15, discs: 0.45, wheel: 0.2 }; // the fan's whirr, by shot
{
  const DT = 0.002;
  const steps = Math.floor(DURATION / DT);
  const speed = new Float32Array(steps + 1); // of the nib on the paper, m/s
  const px = new Float32Array(steps + 1); // where it is, for panning
  const roll = new Float32Array(steps + 1); // of the followers, m/s
  const r = prng(515);
  let last = null;
  let taps = 0;
  let knocks = 0;
  let teeth = 0;
  for (let i = 0; i <= steps; i++) {
    const t = Math.min(DURATION - 1e-6, i * DT);
    const s = shotAt(t);
    const [pen, clock, cams] = HEAR[s.id];
    const deg = turnAt(s, unwarp(t));
    const g = ((deg % 360) + 360) % 360;
    const program = programOf(s);
    const solo = soloOf(s);
    const p = penAt(program, g);
    const tab = table(program, solo);
    const at = (k) => tab[Math.floor(g)][k] + (tab[Math.floor(g) + 1][k] - tab[Math.floor(g)][k]) * (g % 1);
    const now = { id: s.id, deg, x: p.x, z: p.z, down: solo ? true : p.lift < 0.0005, side: at("side"), page: at("page"), lift: at("lift") };
    px[i] = Math.max(-0.7, Math.min(0.7, (p.x + 0.076) / 0.06));
    if (last && last.id === s.id && deg !== last.deg) {
      // pen
      if (now.down && last.down) speed[i] = (pen * Math.hypot(solo === "page" ? 0 : now.x - last.x, solo === "side" ? 0 : now.z - last.z)) / DT;
      if (pen > 0 && !solo && now.down !== last.down) {
        if (now.down) {
          tick(L.boom, t, 0.32 * pen, 1500 + 200 * r(), 0.004);
          thump(L.boom, t, 0.16 * pen, 210, 140, 0.018, 0.8);
        } else struck(t, 0.14 * pen, 2300 + 200 * r(), { tau: 0.02, pan: px[i], click: 0.5 });
        taps++;
      }
      // one tick a tooth: 72 teeth, 5 degrees each
      const tooth = Math.floor(deg / 5);
      if (tooth !== Math.floor(last.deg / 5) && clock > 0) {
        const accent = tooth % 4 === 0 ? 1 : 0.62;
        struck(t, 0.3 * clock * accent, tooth % 2 ? 2350 : 1980, { tau: 0.013, pan: -0.25 + 0.1 * (tooth % 3), click: 0.8, seed: 3 + (tooth % 5) });
        tick(L.boom, t + 0.004, 0.11 * clock * accent, 900, 0.006);
        teeth++;
      }
      // followers: rolling, and a knock where one turns back over a bump or in a dip
      if (cams > 0) {
        const use = s.id === "side" ? ["side"] : s.id === "page" || s.id === "wheel" ? ["page"] : s.id === "third" ? ["lift"] : ["side", "page", "lift"];
        for (const k of use) {
          const v = (now[k] - last[k]) / DT;
          roll[i] += cams * Math.abs(v);
          const was = last[`v_${k}`];
          now[`v_${k}`] = v;
          if (was !== undefined && Math.sign(v) !== Math.sign(was) && Math.abs(v - was) > 1e-7 && t - (last[`t_${k}`] ?? -1) > 0.12) {
            const strong = use.length === 1 ? 1 : 0.4;
            struck(t, 0.32 * cams * strong, { side: 640, page: 820, lift: 1050 }[k], { tau: 0.03, pan: 0.1, click: 0.6, seed: 13 });
            thump(L.boom, t, 0.22 * cams * strong, 170, 95, 0.03, 0.6);
            now[`t_${k}`] = t;
            knocks++;
          } else now[`t_${k}`] = last[`t_${k}`];
        }
      }
    }
    last = now;
  }
  // the scratch: paper noise, brighter and louder as the nib moves faster
  const b1 = new Biquad();
  const b2 = new Biquad().set("bp", 6200, 1.4);
  const b3 = new Biquad().set("lp", 480, 0.8);
  let v = 0;
  let w = 0;
  let pan = 0;
  let grain = 1;
  const rough = new Biquad().set("bp", 240, 0.8);
  for (let n = 0; n < N; n++) {
    const i = Math.min(steps, Math.floor(n / SR / DT));
    v += (speed[i] - v) * 0.004;
    w += (roll[i] - w) * 0.002;
    pan += (px[i] - pan) * 0.001;
    if ((n & 31) === 0) b1.set("bp", 2100 + 9000 * Math.min(0.25, v), 1.1);
    const x = noise();
    grain = 0.55 + 6 * Math.abs(rough.run(noise())); // the nib catching on the paper's fibres
    const k = Math.min(1, v / 0.09) ** 0.5;
    const y = 0.3 * k * grain * (b1.run(x) + 0.35 * b2.run(x)) + 0.9 * Math.min(1, w / 0.02) ** 0.8 * b3.run(x) * 0.4;
    L.scratchL[n] += y * Math.sqrt((1 - pan) / 2);
    L.scratchR[n] += y * Math.sqrt((1 + pan) / 2);
  }
  cue(0, `pen scratch follows the nib; ${taps} taps and lifts, ${teeth} gear ticks, ${knocks} follower knocks`);
}
// the fan: two vanes beating the air, 2.3 turns a second as in the picture
{
  const lvl = bed((s, t) => (FAN[s.id] ?? 0) * (s.id === "gears" ? P(t, "letgo") : s.id === "fan" ? 0.45 + 0.55 * P(t, "fan") : 1));
  const f1 = new Biquad().set("bp", 420, 1.1);
  const f2 = new Biquad().set("bp", 1500, 1.4);
  let ph = 0;
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const beat = Math.sin(2 * Math.PI * 2.3 * unwarp(t)) ** 2; // twice a turn
    ph += (2 * Math.PI * (118 + 6 * beat)) / SR;
    const x = noise();
    const y = lvl[n] * ((0.25 + 1.1 * beat ** 2) * (0.5 * f1.run(x) + 0.2 * f2.run(x)) + 0.02 * Math.sin(ph) + 0.012 * Math.sin(3 * ph));
    L.refL[n] += 0.8 * y;
    L.refR[n] += 0.6 * y;
  }
  cue(shotBy("fan").t, "fan beats the air");
}

// ---------- X-ray slice ----------
function scan([a, b]) {
  const bp = new Biquad();
  let ph = 0;
  for (let n = Math.max(0, S(a - 0.25)); n < Math.min(N, S(b + 0.35)); n++) {
    const t = n / SR;
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    const e = Math.min(1, (t - a + 0.25) / 0.25) * Math.min(1, (b + 0.35 - t) / 0.35);
    if ((n & 31) === 0) bp.set("bp", 350 * 9 ** k, 3);
    ph += (2 * Math.PI * 120) / SR;
    const x = e * (0.16 * bp.run(noise()) * 3 + 0.02 * Math.sin(ph) + 0.01 * Math.sin(ph * 10));
    L.refL[n] += x * Math.sqrt(1 - k) * 0.9;
    L.refR[n] += x * Math.sqrt(k) * 0.9;
  }
}
scan(EV.slice);
cue(EV.slice[0], "X-ray slice sweeps left to right");

// ---------- key and spring ----------
{
  const [a, b] = EV.wind;
  const span = (b - a) / 3;
  let c = 0;
  for (let k = 0; k < 3; k++) {
    // ten clicks of the ratchet in each twist, on the same easing as the picture
    for (let i = 0; i < 10; i++) {
      const want = (i + 0.5) / 10;
      let lo = 0;
      let hi = 1;
      for (let q = 0; q < 24; q++) {
        const m = (lo + hi) / 2;
        if (ease(m) < want) lo = m;
        else hi = m;
      }
      const t = a + span * (k + 0.78 * lo);
      const load = (k * 10 + i) / 30;
      struck(t, 0.36 + 0.2 * load, 1250 + 260 * load, { tau: 0.018, pan: -0.1, click: 1, seed: 21 + (i % 4) });
      thump(L.boom, t, 0.2 + 0.12 * load, 230, 130, 0.016, 0.7);
      c++;
    }
    // the coils creak as they tighten
    const t0 = a + span * k;
    slide(t0, t0 + 0.78 * span, 0.1 + 0.05 * k, 420 + 130 * k, 640 + 170 * k, () => -0.1);
  }
  cue(a, `key turned three times: ${c} ratchet clicks, spring creaks`);
  // the spring lets go: a soft twang, then the train takes up
  const [r0] = EV.letgo;
  clack(r0, 0.6, 700, -0.2);
  let ph = 0;
  placeSt(r0 + 0.01, 0.9, -0.3, (s) => {
    ph += (2 * Math.PI * (210 + 150 * Math.exp(-s / 0.2))) / SR;
    return 0.13 * Math.min(1, s / 0.004) * Math.exp(-s / 0.24) * (Math.sin(ph) + 0.55 * Math.sin(2.76 * ph) + 0.3 * Math.sin(5.4 * ph));
  });
  cue(r0, "spring lets go: clack and twang, gears start");
}

// ---------- the three discs light up, one after another ----------
[1318, 1568, 1976].forEach((f, i) => {
  const t = EV.edges[0] + 0.16 * i;
  glint(t, 0.16, f * 2, -0.5 + 0.5 * i);
  cue(t, `disc ${i + 1} lights up`);
});
{
  // the bump comes round: the lever is pushed down
  slide(EV.bump[0], EV.bump[0] + 0.7 * (EV.bump[1] - EV.bump[0]), 0.3, 380, 620, () => 0.1);
  cue(EV.bump[0], "bump pushes the lever: steel slides");
  for (const [k, f] of [["first", 2637], ["second", 3136], ["third", 3951]]) {
    glint(EV[k][0] + 0.02, 0.12, f, 0);
    cue(EV[k][0], `${k} disc: glint`);
  }
  EV.every && [2637, 3136, 3951].forEach((f, i) => glint(EV.every[0] + 0.09 * i, 0.1, f, -0.4 + 0.4 * i));
  cue(EV.every[0], "all three together: three glints");
}

// ---------- the word is finished ----------
for (const [k, base] of [["done", 2093], ["drawn", 2349]]) {
  [1, 1.26, 1.5].forEach((m, i) => glint(EV[k][0] + 0.07 * i, 0.15 - 0.02 * i, base * m, -0.4 + 0.4 * i));
  cue(EV[k][0], k === "done" ? "word finished: small chime" : "drawing finished: small chime");
}

// ---------- the discs are changed ----------
{
  const [a, b] = EV.out;
  const [c, e] = EV.into;
  const start = shotBy("swap").t;
  for (let i = 0; i < 6; i++) struck(start + 0.03 + 0.035 * i, 0.16, 1700 + 120 * i, { tau: 0.014, pan: 0.1, seed: 40 + i }); // the nut spins off
  slide(a, a + 0.6 * (b - a), 0.45, 620, 1250, (k) => 0.4 * k);
  sweep(a + 0.1, b, { f: (k) => 500 + 1500 * k, q: 0.9, amp: (k) => 0.55 * env(k, 0.3, 0.3), pan: (k) => -0.7 * k });
  cue(a, "discs slide off the shaft");
  sweep(c, e - 0.1, { f: (k) => 1900 - 1300 * k, q: 0.9, amp: (k) => 0.55 * env(k, 0.3, 0.3), pan: (k) => 0.7 * (1 - k) });
  slide(c + 0.4 * (e - c), e, 0.45, 1250, 600, (k) => 0.3 * (1 - k));
  clack(e, 1.1, 520, 0);
  glint(e + 0.02, 0.1, 2637, 0.1);
  cue(e, "new discs seat on the shaft: clack");
}

// ---------- the finished sheet slides away ----------
{
  const [a, b] = EV.sheet;
  sweep(a, b, { f: (k) => 1500 + 1700 * Math.sin(Math.PI * k), q: 0.8, amp: (k) => 0.42 * env(k, 0.35, 0.4), pan: (k) => 0.5 * k });
  sweep(a, b, { type: "hp", f: () => 5200, q: 0.8, amp: (k) => 0.12 * env(k, 0.3, 0.4), pan: (k) => 0.5 * k });
  cue(a, "paper slides off");
}

// ---------- ambience: the hush of a large room, candles ----------
{
  const lvl = bed((s) => (s.mode === "cut" ? 0.75 : 1));
  const yl = new Biquad().set("lp", 420, 0.6);
  const yh = new Biquad().set("bp", 1500, 0.5);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const x = noise();
    const slow = 0.8 + 0.2 * Math.sin(2 * Math.PI * 0.09 * t + 1);
    L.room[n] = fadeOut(t) * lvl[n] * slow * (0.04 * yl.run(x) + 0.006 * yh.run(x));
  }
  const r = prng(88);
  for (let t = 0.6; t < DURATION - 1; t += 0.5 + 1.4 * r()) tick(L.boom, t, 0.012 + 0.018 * r(), 2600 + 2500 * r(), 0.0012); // a candle spits
  cue(0, "room hush, candles");
}

// ---------- 4. air: follows the camera ----------
{
  const dt = 1 / 120;
  const speed = [];
  const pan = [];
  const cutAt = SHOTS.map((s) => s.t);
  for (let t = 0; t <= DURATION; t += dt) {
    const a = shotAt(Math.max(0, t - dt));
    const b = shotAt(Math.min(DURATION, t + dt));
    if (a.index !== b.index) {
      speed.push(speed.length ? speed[speed.length - 1] : 0);
      pan.push(pan.length ? pan[pan.length - 1] : 0);
      continue;
    }
    const v = a.cam.map((x, i) => (b.cam[i] - x) / (2 * dt));
    const look = b.target.map((x, i) => x - b.cam[i]);
    const dist = Math.hypot(...look);
    // the camera's right-hand direction, to pan the air with sideways motion
    const fwd = look.map((x) => x / dist);
    const right = [fwd[2] * b.up[1] - fwd[1] * b.up[2], fwd[0] * b.up[2] - fwd[2] * b.up[0], fwd[1] * b.up[0] - fwd[0] * b.up[1]];
    const rn = Math.hypot(...right) || 1;
    const side = (v[0] * right[0] + v[1] * right[1] + v[2] * right[2]) / rn;
    speed.push(Math.hypot(...v) / dist);
    pan.push(Math.max(-1, Math.min(1, -side / (Math.hypot(...v) + 1e-6))));
  }
  const bp = new Biquad();
  const lpL = new Biquad().set("lp", 3000, 0.7);
  let sm = 0;
  let pm = 0;
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const k = Math.min(speed.length - 1, Math.floor(t / dt));
    sm += (speed[k] - sm) * 0.0008;
    pm += (pan[k] - pm) * 0.0005;
    if ((n & 63) === 0) bp.set("bp", 260 + 2600 * Math.min(1, sm * 2.2), 0.6);
    const x = lpL.run(bp.run(noise()));
    const g = 0.5 * Math.min(1, sm * 1.8) ** 1.3;
    L.airL[n] = g * x * Math.sqrt((1 - pm) / 2) * 2.6;
    L.airR[n] = g * x * Math.sqrt((1 + pm) / 2) * 2.6;
  }
  // a soft swish on each hard cut
  for (const c of cutAt.slice(1)) {
    const sw = new Biquad();
    let i = 0;
    place(L.swish, c - 0.18, 0.32, (s) => {
      if ((i++ & 31) === 0) sw.set("bp", 500 + 3500 * (s / 0.32), 1.2);
      return 0.16 * Math.sin((Math.PI * s) / 0.32) ** 2 * sw.run(noise());
    });
    cue(c, "cut swish");
  }
}

// ---------- 5. hits from the HyperFrames sound library ----------
function libDir() {
  const rel = join("node_modules", "hyperframes", "dist", "skills", "media-use", "audio", "assets", "sfx");
  const options = [process.env.HF_SFX_DIR, join(project, rel)];
  const npx = join(homedir(), ".npm", "_npx");
  if (existsSync(npx)) for (const d of readdirSync(npx)) options.push(join(npx, d, rel));
  const hit = options.find((d) => d && existsSync(join(d, "pop.mp3")));
  if (!hit) throw new Error("HyperFrames sound library not found: set HF_SFX_DIR to its assets/sfx folder");
  return hit;
}
const LIB = libDir();
// phones play little below ~150 Hz: high-pass a clip so its weight sits where they can
function highpass(clip, f, passes = 2) {
  for (const ch of [clip.l, clip.r]) {
    for (let k = 0; k < passes; k++) {
      const hp = new Biquad().set("hp", f, 0.707);
      for (let i = 0; i < ch.length; i++) ch[i] = hp.run(ch[i]);
    }
  }
  return clip;
}
function fadeAfter(clip, at, len) {
  for (const ch of [clip.l, clip.r]) for (let i = Math.floor(at * SR); i < ch.length; i++) ch[i] *= Math.max(0, 1 - (i / SR - at) / len);
  return clip;
}
function decode(name) {
  const raw = execFileSync("ffmpeg", ["-v", "error", "-i", join(LIB, name), "-f", "f32le", "-ac", "2", "-ar", String(SR), "-"], { maxBuffer: 64 << 20 });
  const f = new Float32Array(raw.buffer, raw.byteOffset, raw.byteLength / 4);
  const l = new Float32Array(f.length / 2);
  const r = new Float32Array(f.length / 2);
  for (let i = 0; i < l.length; i++) {
    l[i] = f[2 * i];
    r[i] = f[2 * i + 1];
  }
  return { l, r };
}
const POP = decode("pop.mp3");
const IMPACT1 = fadeAfter(highpass(decode("impact-bass-1.mp3"), 70), 0.9, 0.6);
const IMPACT2 = fadeAfter(highpass(decode("impact-bass-2.mp3"), 70), 1.6, 0.8);
function stamp(clip, t0, gain, rate = 1) {
  const len = Math.floor(clip.l.length / rate);
  const a = S(t0);
  for (let i = 0; i < len; i++) {
    const n = a + i;
    if (n < 0 || n >= N) continue;
    const p = i * rate;
    const j = Math.floor(p);
    const fr = p - j;
    if (j + 1 >= clip.l.length) break;
    L.hitL[n] += gain * (clip.l[j] * (1 - fr) + clip.l[j + 1] * fr);
    L.hitR[n] += gain * (clip.r[j] * (1 - fr) + clip.r[j + 1] * fr);
  }
}
function onset(clip) {
  // first sample within 6 dB of the loudest
  let peak = 0;
  for (let i = 0; i < clip.l.length; i++) peak = Math.max(peak, Math.abs(clip.l[i]));
  for (let i = 0; i < clip.l.length; i++) if (Math.abs(clip.l[i]) > peak / 2) return i / SR;
  return 0;
}
function peakAt(clip) {
  let peak = 0;
  let at = 0;
  for (let i = 0; i < clip.l.length; i++) if (Math.abs(clip.l[i]) > peak) [peak, at] = [Math.abs(clip.l[i]), i];
  return at / SR;
}
{
  const popLead = onset(POP);
  const seen = new Set();
  // labels: the pill lands 0.2 s after the dot; labels landing together share one pop
  TAGS.forEach(([start, , text]) => {
    const t = start + 0.2;
    const key = Math.round(t * 10);
    if (seen.has(key)) return;
    seen.add(key);
    stamp(POP, t - popLead + 1 / 30, 0.3, 0.96 + 0.08 * rnd());
    cue(t, `pop: ${text}`);
  });
  CARDS.forEach(([start, , id]) => {
    stamp(POP, start - popLead + 1 / 30, 0.42, 0.9 + 0.08 * rnd());
    cue(start, `pop: ${id}`);
  });
  stamp(IMPACT1, 0.1 - onset(IMPACT1), 0.34);
  cue(0.1, "impact: hook title");
  stamp(IMPACT2, OFF - peakAt(IMPACT2), 0.17);
  cue(OFF, "impact: payoff (peak)");
}

// ---------- mix, duck, level, limit ----------
const duck = new Float32Array(N).fill(1);
if (VO) {
  const words = VO.words;
  const target = new Float32Array(N).fill(1);
  for (const w of words) for (let n = S(w.start - 0.05); n < Math.min(N, S(w.end + 0.15)); n++) if (n >= 0) target[n] = 0.34;
  let g = 1;
  for (let n = 0; n < N; n++) {
    const tg = target[n];
    g += (tg - g) * (tg < g ? 1 / (0.04 * SR) : 1 / (0.3 * SR));
    duck[n] = g;
  }
}
// the hall's echo on the machine and the pen: a small Schroeder reverb
function reverb(send, spread) {
  const out = new Float32Array(N);
  for (const [ms, g] of [[43.7, 0.79], [50.3, 0.77], [57.1, 0.75], [64.9, 0.73]]) {
    const d = Math.round(((ms + spread) / 1000) * SR);
    const buf = new Float32Array(d);
    let damp = 0;
    for (let n = 0, i = 0; n < N; n++, i = i + 1 === d ? 0 : i + 1) {
      const y = buf[i];
      damp += (y - damp) * 0.42; // the high end dies first
      buf[i] = send[n] + g * damp;
      out[n] += 0.25 * y;
    }
  }
  for (const ms of [7.1, 2.3]) {
    const d = Math.round(((ms + spread * 0.1) / 1000) * SR);
    const buf = new Float32Array(d);
    for (let n = 0, i = 0; n < N; n++, i = i + 1 === d ? 0 : i + 1) {
      const y = buf[i];
      const x = out[n] + 0.6 * y;
      buf[i] = x;
      out[n] = y - 0.6 * x;
    }
  }
  return out;
}
const G = { scratch: 1.5, room: 5, ref: 1.0, boom: 0.9, air: 0.3, swish: 0.6, hit: 1, echo: 0.3 }; // layer levels
const send = new Float32Array(N);
for (let n = 0; n < N; n++) send[n] = 0.5 * (L.refL[n] + L.refR[n]) + 0.5 * L.boom[n] + 0.3 * (L.scratchL[n] + L.scratchR[n]);
const echoL = reverb(send, 0);
const echoR = reverb(send, 1.9);
const mixL = new Float32Array(N);
const mixR = new Float32Array(N);
for (let n = 0; n < N; n++) {
  const d = duck[n];
  const hitDuck = 0.3 + 0.7 * d;
  const end = fadeOut(n / SR);
  const centre = d * (G.swish * L.swish[n] + G.room * L.room[n]) + hitDuck * G.boom * L.boom[n];
  mixL[n] = centre + d * (G.ref * L.refL[n] + G.scratch * L.scratchL[n] + G.air * L.airL[n] + end * G.echo * echoL[n]) + hitDuck * G.hit * L.hitL[n];
  mixR[n] = centre + d * (G.ref * L.refR[n] + G.scratch * L.scratchR[n] + G.air * L.airR[n] + end * G.echo * echoR[n]) + hitDuck * G.hit * L.hitR[n];
}
if (process.env.SFX_STATS) {
  // RMS of each layer in each shot, to set G
  const rows = [];
  SHOTS.forEach((s, i) => {
    const a = S(s.t);
    const b = S(i + 1 < SHOTS.length ? SHOTS[i + 1].t : DURATION);
    const row = { shot: s.id };
    for (const [k, buf] of Object.entries(L)) {
      let e = 0;
      for (let n = a; n < b; n++) e += buf[n] * buf[n];
      row[k] = Math.round(2000 * Math.sqrt(e / Math.max(1, b - a))) / 1000;
    }
    rows.push(row);
  });
  console.table(rows);
}

const tmp = join(tmpdir(), `automaton-sfx-${process.pid}`);
mkdirSync(tmp, { recursive: true });
function writeWav(path, l, r) {
  const data = Buffer.alloc(N * 4);
  for (let n = 0; n < N; n++) {
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(l[n] * 32767))), n * 4);
    data.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(r[n] * 32767))), n * 4 + 2);
  }
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + data.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24);
  h.writeUInt32LE(SR * 4, 28);
  h.writeUInt16LE(4, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([h, data]));
}
// integrated loudness and true peak, from ffmpeg's EBU R128 meter
function measure(path) {
  const run = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], { encoding: "utf8", maxBuffer: 64 << 20 });
  const text = run.stderr.slice(run.stderr.lastIndexOf("Summary:"));
  const I = Number((text.match(/I:\s+(-?[\d.]+) LUFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  const TP = Number((text.match(/Peak:\s+(-?[\d.]+) dBFS/g) || []).pop()?.match(/-?[\d.]+/)[0]);
  return { I, TP };
}

// clear the sub-bass nobody hears (it only eats headroom) and the top octave
for (const ch of [mixL, mixR]) {
  const a = new Biquad().set("hp", 32, 0.707);
  const b = new Biquad().set("hp", 32, 0.707);
  const c = new Biquad().set("lp", 14000, 0.707);
  for (let n = 0; n < N; n++) ch[n] = c.run(b.run(a.run(ch[n])));
}

// scale to the loudness target, then a look-ahead limiter at the ceiling
let peak = 0;
for (let n = 0; n < N; n++) peak = Math.max(peak, Math.abs(mixL[n]), Math.abs(mixR[n]));
for (let n = 0; n < N; n++) {
  mixL[n] *= 0.5 / peak;
  mixR[n] *= 0.5 / peak;
}
writeWav(join(tmp, "pre.wav"), mixL, mixR);
const pre = measure(join(tmp, "pre.wav"));
const gain = 10 ** ((TARGET_LUFS - pre.I) / 20);
{
  const look = Math.round(0.004 * SR);
  const rel = Math.exp(-1 / (0.12 * SR));
  const need = new Float32Array(N);
  for (let n = 0; n < N; n++) {
    const p = Math.max(Math.abs(mixL[n]), Math.abs(mixR[n])) * gain;
    need[n] = p > CEILING ? CEILING / p : 1;
  }
  // gain may only fall ahead of a peak (look-ahead) and recover slowly
  const g = new Float32Array(N).fill(1);
  let cur = 1;
  for (let n = N - 1; n >= 0; n--) {
    // minimum over the next `look` samples is approximated by a backward sweep
    cur = Math.min(need[n], cur + (1 - cur) * (1 - Math.exp(-1 / look)));
    g[n] = cur;
  }
  let gs = 1;
  for (let n = 0; n < N; n++) {
    gs = g[n] < gs ? g[n] : gs + (g[n] - gs) * (1 - rel);
    mixL[n] *= gain * gs;
    mixR[n] *= gain * gs;
  }
}
writeWav(join(tmp, "sfx.wav"), mixL, mixR);
const post = measure(join(tmp, "sfx.wav"));
const outDir = join(project, "assets", "audio");
mkdirSync(outDir, { recursive: true });
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(tmp, "sfx.wav"), "-c:a", "libmp3lame", "-b:a", "192k", join(outDir, "sfx.mp3")]);
rmSync(tmp, { recursive: true, force: true });
cues.sort((a, b) => a[0] - b[0]);
writeFileSync(
  join(outDir, "sfx-cues.json"),
  JSON.stringify({ duration: DURATION, voiceover: Boolean(VO), loudness: { integratedLUFS: post.I, truePeakDBFS: post.TP, target: TARGET_LUFS }, library: "HyperFrames media-use sfx (Pixabay Content License): pop, impact-bass-1, impact-bass-2", cues }, null, 1) + "\n",
);
console.log(`sfx.mp3: ${DURATION}s, ${post.I} LUFS integrated, true peak ${post.TP} dBFS, ${cues.length} cues, voiceover ${VO ? "ducked" : "not yet"}`);
