// Builds the whole sound bed, effects only, no music: assets/audio/sfx.mp3.
// Run: node tools/sfx.mjs   (again after tools/retime.mjs whenever the
// voiceover changes, then node tools/overlays.mjs).
//
// Every sound has a cause on screen, and it is computed from the same
// timeline the picture uses (timeline.js), so it stays in sync after a retime:
//   shots     - the hook's slowed-down shot with its long tail, the burst at the
//               real ten a second with each round's action clatter and the
//               echo off the hills
//   metal     - trigger, hammer, firing pin, carrier, bolt, spring and lock:
//               damped steel partials, each at the moment the parts touch
//   fire, gas - primer snap and fizz, the powder catching, the roar in the
//               bore, the hiss through the port, the thump on the piston
//   brass     - the empty case pinging out and turning in the air
//   bullet    - its whirr along the rifling, then supersonic wind in flight
//   X-ray     - scan sweeps when the rifle is opened and closed
//   air       - wind that follows the camera's speed, panned with its motion
//   ambience  - open desert wind
//   hits      - pops on labels and cards, two bass impacts (hook, payoff),
//               from the HyperFrames sound library (Pixabay Content License)
// With a voiceover (vo-timing.js), the bed ducks under the words.
// Synthesis is seeded, so the file is the same on every run.
import { writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { DURATION, EV, TAGS, CARDS, unwarp, warp, ramp, ease, shotAt, phaseAt, SHOTS, BURST, shotTimes } from "../assets/scene/timeline.js";
import { cycle } from "../assets/scene/mech.js";
import { BORE } from "../assets/scene/layout.js";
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
const L = { shotL: layer(), shotR: layer(), wind: layer(), refL: layer(), refR: layer(), boom: layer(), airL: layer(), airR: layer(), swish: layer(), hitL: layer(), hitR: layer() };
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
// a heavy steel clack: low body, struck partials and a second, softer contact
function clack(t0, amp, f = 620, pan = 0) {
  thump(L.boom, t0, 0.55 * amp, 170, 90, 0.045, 0.7);
  struck(t0, 0.5 * amp, f, { tau: 0.045, pan });
  struck(t0 + 0.021, 0.2 * amp, f * 1.33, { tau: 0.03, pan, seed: 5 });
}
// brass: thin, bright, longer ring
const ping = (t0, amp, f = 3150, pan = 0, tau = 0.16) => struck(t0, amp, f, { tau, pan, ratios: [1, 1.71, 2.63, 3.19], click: 0.25, seed: 9 });
// a gunshot. `slow` stretches it for slow motion; echoes come back off the hills
function gunshot(t0, amp, { slow = 1, echoes = 1, pan = 0.15, seed = 1 } = {}) {
  const r = prng(4000 + seed);
  const nz = () => r() * 2 - 1;
  const put = (at, len, p, fn) => {
    const gl = Math.sqrt((1 - p) / 2);
    const gr = Math.sqrt((1 + p) / 2);
    for (let n = Math.max(0, S(at)); n < Math.min(N, S(at + len)); n++) {
      const x = fn((n - S(at)) / SR);
      L.shotL[n] += gl * x;
      L.shotR[n] += gr * x;
    }
  };
  // crack
  const h = new Biquad().set("hp", 900 / slow ** 0.5, 0.7);
  put(t0, 0.09 * slow, pan, (s) => amp * 1.5 * (1 - Math.exp(-s / 0.00015)) * Math.exp(-s / (0.0075 * slow)) * h.run(nz()));
  // body
  const b1 = new Biquad();
  let i = 0;
  put(t0, 0.55 * slow, pan, (s) => {
    if ((i++ & 31) === 0) b1.set("lp", 260 + 2600 * Math.exp(-s / (0.03 * slow)), 0.8);
    return amp * 2.4 * Math.exp(-s / (0.06 * slow)) * b1.run(nz());
  });
  // boom
  let ph = 0;
  put(t0, 0.9 * slow, 0, (s) => {
    ph += (2 * Math.PI * (48 + 95 * Math.exp(-s / (0.045 * slow)))) / SR;
    return amp * 0.95 * (1 - Math.exp(-s / 0.002)) * Math.exp(-s / (0.13 * slow)) * Math.sin(ph);
  });
  // echoes
  if (echoes > 0)
    for (const [dt, g, p] of [[0.19, 0.3, -0.6], [0.33, 0.24, 0.65], [0.52, 0.18, -0.35], [0.78, 0.13, 0.4], [1.15, 0.08, -0.5]]) {
      const e = new Biquad().set("lp", 1500 - 900 * dt, 0.7);
      const e2 = new Biquad().set("hp", 130, 0.7);
      put(t0 + dt * slow ** 0.5, 0.8, p, (s) => amp * echoes * g * 1.7 * Math.min(1, s / 0.02) * Math.exp(-s / 0.19) * e2.run(e.run(nz())));
    }
}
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
const OFF = EV.unslice[1]; // the rifle closes on the payoff
const HIT = warp(17.2); // the hammer lands, at the end of the trigger shot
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

// ---------- 1. hook: one shot, slowed down ----------
{
  const [t0] = EV.bang;
  tick(L.boom, 0.08, 0.2, 2100, 0.004); // the trigger's click
  gunshot(t0, 1, { slow: 2.6, echoes: 0.9, seed: 1 });
  cue(t0, "slow-motion shot, echo off the hills");
  // time stretching: a falling drone under the smoke
  let ph = 0;
  place(L.boom, t0 + 0.05, 1.7, (s) => {
    ph += (2 * Math.PI * (52 + 70 * Math.exp(-s / 0.35))) / SR;
    return 0.22 * Math.min(1, s / 0.08) * Math.exp(-s / 0.55) * (Math.sin(ph) + 0.3 * Math.sin(2 * ph));
  });
  sweep(t0 + 0.05, t0 + 0.55, { f: (k) => 3600 * 0.22 ** k, q: 1.4, amp: (k) => 0.5 * (1 - k) ** 1.4 * Math.min(1, k / 0.05), pan: (k) => -0.2 + 1.1 * k });
  cue(t0 + 0.05, "bullet whips past (panned right)");
  const back = warp(0.72);
  slide(back, warp(1.5), 0.24, 500, 900, () => -0.2);
  clack(warp(1.5), 0.32, 430, -0.2);
  ping(warp(1.52), 0.22, 2350, -0.3, 0.3);
  cue(warp(1.52), "case pings out");
  clack(warp(2.72), 0.26, 480, -0.15);
}

// ---------- 2. X-ray slice ----------
function scan([a, b], up = true) {
  const bp = new Biquad();
  let ph = 0;
  for (let n = Math.max(0, S(a - 0.25)); n < Math.min(N, S(b + 0.35)); n++) {
    const t = n / SR;
    let k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    if (!up) k = 1 - k;
    const e = Math.min(1, (t - a + 0.25) / 0.25) * Math.min(1, (b + 0.35 - t) / 0.35);
    if ((n & 31) === 0) bp.set("bp", 350 * 9 ** k, 3);
    ph += (2 * Math.PI * 120) / SR;
    const x = e * (0.16 * bp.run(noise()) * 3 + 0.02 * Math.sin(ph) + 0.01 * Math.sin(ph * 10));
    L.refL[n] += x * 0.7;
    L.refR[n] += x * 0.7;
  }
}
scan(EV.slice, true);
cue(EV.slice[0], "X-ray slice sweep");
// the title card's clock: a tick, then time drags
{
  const c = CARDS.find((x) => x[2] === "card-time")[0];
  for (let i = 0; i < 5; i++) tick(L.boom, c + 0.35 + 0.17 * i * (1 + 0.32 * i), 0.13 / (1 + 0.25 * i), 2500 - 260 * i, 0.004 + 0.002 * i);
  cue(c + 0.35, "clock ticks, slowing down");
}

// ---------- 3. the cartridge: a light touch on each part ----------
glint(EV.bullet[0], 0.17, 2500, 0.4);
{
  const r = prng(77);
  for (let i = 0; i < 16; i++) tick(L.boom, EV.powder[0] + 0.03 * i + 0.02 * r(), 0.08 + 0.06 * r(), 3800 + 2600 * r(), 0.0016); // grains
  cue(EV.powder[0], "powder grains rattle");
}
glint(EV.primer[0], 0.15, 3300, -0.4);

// ---------- 4. trigger and hammer ----------
{
  const [a, b] = EV.pull;
  for (let i = 0; i < 9; i++) tick(L.boom, a + ((b - a) * i) / 9, 0.05 + 0.012 * i, 1500 + 70 * i, 0.0025); // the spring takes up
  sweep(a, b, { f: (k) => 700 + 500 * k, q: 4, amp: (k) => 0.16 * k * env(k, 0.2, 0.05) });
  cue(a, "trigger pull: spring creaks");
  const [r0] = EV.release;
  struck(r0, 0.4, 1450, { tau: 0.02, pan: -0.15 });
  struck(r0, 0.16, 720, { tau: 0.16, pan: -0.15, ratios: [1, 1.51, 2.02, 2.9], click: 0 }); // hammer spring sings
  cue(r0, "hammer released: click, spring rings");
  sweep(EV.swing[0], HIT + 0.02, { f: (k) => 260 + 900 * k * k, q: 1.1, amp: (k) => 0.75 * k ** 1.8 * Math.min(1, (1 - k) / 0.03), pan: (k) => -0.3 + 0.3 * k });
  cue(EV.swing[0], "hammer swings up: rising whoosh");
  clack(HIT, 0.95, 560);
  cue(HIT, "hammer hits the firing pin");
}

// ---------- 5. primer and powder ----------
{
  const [h0, h1] = EV.hit;
  clack(h0, 0.7, 640, -0.4);
  slide(h0, h1, 0.2, 1500, 2600, (k) => -0.4 + 0.4 * k);
  struck(h1, 0.6, 2600, { tau: 0.03 });
  thump(L.boom, h1, 0.75, 130, 60, 0.09, 1);
  sweep(h1, h1 + 0.22, { type: "hp", f: () => 2200, q: 0.7, amp: (k) => 0.95 * (1 - k) ** 3 });
  cue(h1, "primer snaps");
  sweep(h1 + 0.03, EV.light[0] + 0.3, { type: "hp", f: (k) => 5200 - 1500 * k, q: 0.8, amp: (k) => 0.24 * env(k, 0.05, 0.2) * (0.75 + 0.25 * Math.sin(170 * k)) });
  cue(h1 + 0.03, "primer flame fizzes");
  // the powder catches and the fire builds until it shoves the bullet
  const [l0] = EV.light;
  const [s0, s1] = EV.shove;
  thump(L.boom, l0, 0.55, 85, 50, 0.22, 1.2);
  sweep(l0, s0, { type: "lp", f: (k) => 350 + 1500 * k, q: 0.8, amp: (k) => (0.3 + 0.75 * k * k) * Math.min(1, k / 0.1) * Math.min(1, (1 - k) / 0.02) });
  const r = prng(311);
  for (let t = l0; t < s0; t += 0.012 + 0.05 * r()) tick(L.boom, t, 0.03 + 0.07 * r(), 1500 + 4000 * r(), 0.001 + 0.002 * r());
  cue(l0, "powder catches: fire builds, crackle");
  cue(EV.hotgas[0], "gas pressure rises");
  thump(L.boom, s0, 1.15, 95, 38, 0.32, 1.1);
  struck(s0, 0.25, 380, { tau: 0.12 });
  sweep(s0, s1 + 0.1, { f: (k) => 300 + 1000 * k, q: 0.8, amp: (k) => 0.95 * (1 - 0.55 * k) * Math.min(1, k / 0.03) * Math.min(1, (1 - k) / 0.12), pan: (k) => -0.3 + 0.9 * k });
  cue(s0, "gas shoves the bullet: boom and rush");
}

// ---------- 6. the bore: the bullet's whirr, turning at the rate the picture turns ----------
{
  const sh = shotBy("rifling");
  const e = endOf("rifling");
  const roar = new Biquad().set("lp", 420, 0.8);
  const wh = new Biquad();
  let ph = 0;
  for (let n = S(sh.t); n < Math.min(N, S(e)); n++) {
    const t = n / SR;
    const k = (t - sh.t) / (e - sh.t);
    const turn = cycle(phaseAt(sh, unwarp(t))).s / BORE.pitch;
    const f = 190 + 210 * k;
    ph += (2 * Math.PI * f) / SR;
    if ((n & 31) === 0) wh.set("bp", 1100 + 1500 * k, 2.5);
    const am = 0.6 + 0.4 * Math.cos(2 * Math.PI * 4 * turn); // four grooves
    const g = env(k, 0.05, 0.04);
    const x = noise();
    const y = g * (0.75 * roar.run(x) + am * (0.55 * wh.run(x) + 0.075 * Math.sin(ph) + 0.05 * Math.sin(2.01 * ph) + 0.03 * Math.sin(3.02 * ph)));
    const p = 0.5 * Math.sin(2 * Math.PI * turn);
    L.refL[n] += Math.sqrt((1 - p) / 2) * y;
    L.refR[n] += Math.sqrt((1 + p) / 2) * y;
  }
  cue(sh.t, "bullet whirrs along the rifling");
}

// ---------- 7. gas port and piston ----------
{
  const sh = shotBy("port");
  const [e0] = EV.escape;
  sweep(sh.t, e0, { type: "lp", f: (k) => 500 + 700 * k, q: 0.8, amp: (k) => 0.55 * env(k, 0.08, 0.05), pan: (k) => -0.4 + 0.5 * k });
  sweep(e0, EV.push[0] + 0.1, { type: "hp", f: (k) => 2300 + 900 * k, q: 0.9, amp: (k) => 0.24 * Math.min(1, k / 0.03) * Math.min(1, (1 - k) / 0.1), pan: () => 0.2, gain: 1.2 });
  sweep(e0, EV.push[0], { f: (k) => 600 + 700 * k, q: 2.5, amp: (k) => 0.4 * env(k, 0.05, 0.05), pan: () => 0.2 });
  cue(e0, "gas hisses up through the port");
  const [p0, p1] = EV.push;
  thump(L.boom, p0, 1, 120, 52, 0.16, 0.9);
  struck(p0, 0.45, 520, { tau: 0.07 });
  slide(p0, p1, 0.4, 500, 850, (k) => 0.2 - 0.6 * k);
  cue(p0, "piston is shoved back: thump, steel slides");
}

// ---------- 8. carrier and bolt ----------
{
  const [a, b] = EV.drive;
  thump(L.boom, a, 0.4, 100, 60, 0.12, 0.8);
  slide(a, b, 0.34, 420, 700, () => -0.2);
  cue(a, "bolt carrier slides");
  const [t0, t1] = EV.twist;
  for (let i = 0; i < 8; i++) struck(t0 + ((t1 - t0) * (i / 8) ** 0.8), 0.07 + 0.015 * i, 900 + 55 * i, { tau: 0.016, seed: i + 2 });
  slide(t0, t1, 0.28, 800, 1500);
  cue(t0, "bolt twists");
  clack(t1, 0.95, 700);
  glint(t1 + 0.02, 0.07, 3000, 0.1);
  cue(t1, "bolt unlocked: clack");
}

// ---------- 9. the empty case ----------
{
  const [a, b] = EV.extract;
  slide(a, b, 0.3, 1000, 1700, (k) => 0.3 - 0.5 * k);
  cue(a, "case drawn out of the chamber");
  const [k0] = EV.kick;
  clack(k0, 0.6, 820, -0.3);
  ping(k0, 0.5, 2950, -0.2, 0.34);
  cue(k0, "case kicked out: brass ping");
  // it turns slowly in the air
  const e = endOf("eject");
  sweep(k0 + 0.05, e, { f: (k) => 700 + 500 * Math.sin(9 * k), q: 1.6, amp: (k) => 0.34 * env(k, 0.1, 0.1) * (0.55 + 0.45 * Math.sin(15 * k)), pan: (k) => -0.3 + 0.8 * k });
}

// ---------- 10. spring, next round, lock ----------
{
  const [a, b] = EV.spring;
  const sh = shotBy("feed");
  for (let i = 0; i < 7; i++) tick(L.boom, sh.t + 0.1 + 0.11 * i, 0.05, 1300 + 90 * i, 0.003); // coils close up
  // the spring lets go: a zing whose partials slide down as it opens
  let p1 = 0;
  placeSt(a, 0.9, -0.3, (s) => {
    const f = 420 + 780 * Math.exp(-s / 0.22);
    p1 += (2 * Math.PI * f) / SR;
    return 0.16 * Math.min(1, s / 0.004) * Math.exp(-s / 0.26) * (Math.sin(p1) + 0.6 * Math.sin(2.76 * p1) + 0.35 * Math.sin(5.4 * p1));
  });
  slide(a, b, 0.4, 380, 900, (k) => -0.5 + 0.4 * k);
  cue(a, "recoil spring throws the carrier forward");
  const [s0, s1] = EV.strip;
  clack(s0, 0.45, 980, 0);
  slide(s0, s1, 0.42, 900, 1900, (k) => 0.4 * k);
  ping(s0 + 0.03, 0.12, 2600, 0.1, 0.07);
  cue(s0, "next round stripped from the magazine, slides in");
  const [l0, l1] = EV.lock;
  clack(l0, 0.75, 600, 0.1);
  clack(l1, 1.15, 470, 0.1);
  thump(L.boom, l1, 0.55, 90, 50, 0.12, 0.8);
  cue(l1, "bolt locks: heavy clack");
}

// ---------- 11. the bullet in flight ----------
{
  const [a] = EV.fly;
  const e = endOf("flight");
  gunshot(a - 0.02, 0.3, { slow: 1.4, echoes: 0.4, pan: -0.6, seed: 8 });
  sweep(a, e, { f: (k) => 1500 + 260 * Math.sin(31 * k) + 500 * k, q: 0.7, amp: (k) => 0.5 * Math.min(1, k / 0.03) * Math.min(1, (1 - k) / 0.03), pan: (k) => 0.3 * Math.sin(5 * k) });
  sweep(a, e, { type: "hp", f: () => 5200, q: 0.8, amp: (k) => 0.17 * env(k, 0.04, 0.04) * (0.7 + 0.3 * Math.sin(97 * k)) });
  sweep(a, e, { type: "lp", f: () => 210, q: 0.9, amp: (k) => 1.0 * env(k, 0.06, 0.04), pan: () => 0 });
  cue(a, "bullet in flight: supersonic wind");
}

// ---------- 12. closing up, then the burst in real time ----------
scan(EV.unslice, false);
cue(EV.unslice[0], "rifle closes: reverse sweep");
{
  const r = prng(909);
  shotTimes.forEach((t, i) => {
    const last = i === shotTimes.length - 1;
    // under the last words the burst holds back, then it has the sound to itself
    const level = VO && t < VO.speechEnd ? 0.62 : 1.5;
    gunshot(t, level * (0.92 + 0.12 * r()), { slow: 1, echoes: last ? 2.4 : 0.22, pan: 0.2, seed: 20 + i });
    struck(t + 0.028, 0.16, 760 + 60 * r(), { tau: 0.022, pan: -0.15, seed: i + 1 });
    struck(t + 0.071, 0.2, 560 + 50 * r(), { tau: 0.026, pan: -0.15, seed: i + 31 });
    ping(t + 0.05, 0.07, 3000 + 500 * r(), -0.4, 0.09);
    cue(t, `burst: round ${i + 1}`);
  });
  // cases landing on the stony ground, out of frame
  for (let i = 0; i < BURST.shots - 1; i++) {
    const t = BURST.start + 0.62 + 0.1 * i + 0.05 * r();
    ping(t, 0.09 + 0.05 * r(), 3400 + 1500 * r(), -0.7 + 0.5 * r(), 0.07);
    ping(t + 0.09 + 0.04 * r(), 0.05, 3900 + 1500 * r(), -0.7 + 0.5 * r(), 0.05);
  }
  cue(BURST.start + 0.62, "cases tinkle on the ground");
}

// ---------- ambience: open desert wind ----------
{
  const lvl = bed((s) => (s.mode === "cut" ? 0.6 : s.id === "flight" ? 0 : 1));
  const yl = new Biquad().set("lp", 700, 0.6);
  const yh = new Biquad().set("bp", 1900, 0.5);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const x = noise();
    const gust = 0.65 + 0.35 * Math.sin(2 * Math.PI * 0.13 * t) * Math.sin(2 * Math.PI * 0.31 * t + 1);
    L.wind[n] = fadeOut(t) * lvl[n] * gust * (0.045 * yl.run(x) + 0.008 * yh.run(x));
  }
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
    // the camera's right-hand direction, to pan the wind with sideways motion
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
    if (id === "dist") return; // the flight itself announces the counter
    stamp(POP, start - popLead + 1 / 30, 0.42, 0.9 + 0.08 * rnd());
    cue(start, `pop: ${id}`);
  });
  stamp(IMPACT1, EV.bang[0] - onset(IMPACT1), 0.5);
  cue(EV.bang[0], "impact: hook");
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
const mixL = new Float32Array(N);
const mixR = new Float32Array(N);
// layer levels, set by measuring each section (see the cue sheet)
const G = { shot: 0.9, wind: 11, ref: 1.0, boom: 0.9, air: 0.3, swish: 0.6, hit: 1 };
for (let n = 0; n < N; n++) {
  const d = duck[n];
  const hitDuck = 0.3 + 0.7 * d;
  const centre = d * (G.swish * L.swish[n] + G.wind * L.wind[n]) + hitDuck * G.boom * L.boom[n];
  mixL[n] = centre + d * (G.ref * L.refL[n] + G.air * L.airL[n]) + hitDuck * G.shot * L.shotL[n] + hitDuck * G.hit * L.hitL[n];
  mixR[n] = centre + d * (G.ref * L.refR[n] + G.air * L.airR[n]) + hitDuck * G.shot * L.shotR[n] + hitDuck * G.hit * L.hitR[n];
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

const tmp = join(tmpdir(), `ak-sfx-${process.pid}`);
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
