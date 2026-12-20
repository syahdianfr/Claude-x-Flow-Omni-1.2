// Builds the whole sound bed, effects only, no music: assets/audio/sfx.mp3.
// Run: node tools/sfx.mjs   (again after tools/retime.mjs whenever the
// voiceover changes, then node tools/overlays.mjs).
//
// Every sound has a cause on screen, and it is computed from the same
// timeline the picture uses (timeline.js), so it stays in sync after a retime:
//   indoor unit  - the cross-flow fan's airy hum, the remote's beep on the hook
//   outdoor unit - the compressor's hum, pitched from the Hz counter (90 -> 35 Hz
//                  in the inverter shot), and the axial fan's slow "whum" at the
//                  blade rate the picture shows
//   refrigerant  - bubbles in the boiling coil, gas rushing down the thick pipe,
//                  the compressor's squeeze and a discharge puff per turn of the
//                  roller, the condensing gurgle, the expansion valve's hiss and
//                  pressure drop, liquid running back up the thin pipe
//   air and heat - heat crossing the wall (panned room -> outside), intake rush,
//                  cool air out of the louver, the hot blast out of the outdoor unit
//   water        - drips landing in the drain pan, one per drop in the picture
//   X-ray        - scan sweeps when the house is opened and closed, icy glints
//                  when the coil and the valve go cold
//   air          - wind that follows the camera's speed, panned with its motion
//   ambience     - a quiet room tone inside, soft open air in the yard
//   hits         - pops on labels and cards, two bass impacts (hook, payoff),
//                  from the HyperFrames sound library (Pixabay Content License)
// With a voiceover (vo-timing.js), the bed ducks under the words.
// Synthesis is seeded, so the file is the same on every run.
import { writeFileSync, existsSync, readdirSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { DURATION, EV, TAGS, CARDS, unwarp, ramp, ease, shotAt, SHOTS, turns, hzAt } from "../assets/scene/timeline.js";
import { VO } from "../assets/scene/vo-timing.js";

const here = dirname(fileURLToPath(import.meta.url));
const project = join(here, "..");
const SR = 48000;
const N = Math.ceil(DURATION * SR);
const TARGET_LUFS = VO ? -20 : -17; // under a voiceover / on its own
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
const L = { idu: layer(), odu: layer(), fan: layer(), refL: layer(), refR: layer(), boom: layer(), airL: layer(), airR: layer(), swish: layer(), room: layer(), hitL: layer(), hitR: layer() };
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
// a bubble: a damped sine whose pitch rises as it closes (Minnaert resonance)
function bubble(t0, amp, f0, tau, pan = 0) {
  let ph = 0;
  placeSt(t0, tau * 6, pan, (s) => {
    ph += (2 * Math.PI * f0 * (1 + 2.2 * s / (tau * 6))) / SR;
    return amp * (1 - Math.exp(-s / 0.0008)) * Math.exp(-s / tau) * Math.sin(ph);
  });
}
// an icy glint: a high, bell-like partial pair
function glint(t0, amp, f, pan = 0) {
  placeSt(t0, 0.5, pan, (s) => {
    const e = (1 - Math.exp(-s / 0.0015)) * Math.exp(-s / 0.11);
    return amp * e * (Math.sin(2 * Math.PI * f * s) + 0.35 * Math.sin(2 * Math.PI * f * 2.76 * s));
  });
}
// a drop landing in water: a falling "plink" and a little splash
function plink(t0, amp, f0 = 1300) {
  let ph = 0;
  const hp = new Biquad().set("hp", 2500, 0.7);
  placeSt(t0, 0.18, -0.15, (s) => {
    ph += (2 * Math.PI * f0 * (1 - 0.45 * Math.min(1, s / 0.05))) / SR;
    const e = (1 - Math.exp(-s / 0.0007)) * Math.exp(-s / 0.035);
    return amp * (e * Math.sin(ph) + 0.25 * Math.exp(-s / 0.006) * hp.run(noise()));
  });
}

// ---------- the timeline, sampled ----------
// shot id and progress every 5 ms, so the beds can follow the cutting
const STEP = 0.005;
const SAMPLES = Math.ceil(DURATION / STEP) + 2;
const shotTab = [];
for (let i = 0; i < SAMPLES; i++) shotTab.push(shotAt(Math.min(DURATION - 1e-6, i * STEP)));
const shotOf = (t) => shotTab[Math.min(SAMPLES - 1, Math.max(0, Math.round(t / STEP)))];
const P = (t, k) => ramp(t, EV[k]);
const tagStart = (text) => (TAGS.find((x) => x[2] === text) || [null])[0];
const OFF = EV.unslice[1]; // the house closes on the payoff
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

// ---------- 1. indoor unit: fan air and motor ----------
{
  const lvl = bed((s, t) => {
    switch (s.id) {
      case "hook": return 0.85;
      case "outside": return 0.25;
      case "xray": return 0.3;
      case "intake": return 1.0;
      case "boil": return 0.55;
      case "cool": return 0.95;
      case "back": return 0.15 + 0.5 * s.progress;
      case "end": return 0.25;
      default: return 0;
    }
  });
  const lp = new Biquad().set("lp", 1100, 0.6);
  const bp = new Biquad().set("bp", 420, 0.9);
  const hm = new Biquad().set("bp", 230, 6);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    if (lvl[n] < 1e-4) continue;
    const x = noise();
    const flutter = 1 + 0.08 * Math.sin(2 * Math.PI * 0.7 * t) + 0.05 * Math.sin(2 * Math.PI * 1.9 * t);
    L.idu[n] += fadeOut(t) * lvl[n] * flutter * (0.55 * lp.run(x) + 0.6 * bp.run(x) + 0.5 * hm.run(x));
  }
  // the remote's double beep as the hook opens on the unit and its display
  for (const [dt, f] of [[0.06, 2730], [0.2, 2730]]) {
    place(L.idu, dt, 0.1, (s) => 0.16 * Math.min(1, s / 0.003) * Math.min(1, (0.1 - s) / 0.01) * Math.sin(2 * Math.PI * f * s));
  }
  cue(0.06, "indoor unit: remote beep, fan running");
}

// ---------- 2. outdoor unit: compressor hum and fan ----------
{
  const comp = bed((s) => {
    switch (s.id) {
      case "outside": return 0.35;
      case "xray": return 0.35;
      case "suction": return 0.12 + 0.55 * ease(s.progress);
      case "compressor": return 1.0;
      case "condenser": return 0.55;
      case "valve": return 0.5;
      case "back": return 0.45 - 0.3 * s.progress;
      case "hotair": return 0.7;
      case "inverter": return 1.0;
      case "end": return 0.35;
      default: return 0;
    }
  });
  const fanL = bed((s) => {
    switch (s.id) {
      case "outside": return 0.4;
      case "xray": return 0.35;
      case "suction": return 0.3 * ease(s.progress);
      case "compressor": return 0.25;
      case "condenser": return 1.0;
      case "valve": return 0.3;
      case "back": return 0.35;
      case "hotair": return 1.0;
      case "inverter": return 0.45;
      case "end": return 0.4;
      default: return 0;
    }
  });
  // compressor: harmonics of the running frequency shaped by the shell's
  // resonance around 400 Hz, plus a buzz that pulses once a turn
  let ph = 0;
  const buzz = new Biquad().set("bp", 1250, 1.4);
  const hiss = new Biquad().set("bp", 3200, 0.8);
  const H = 22;
  const wK = (f) => Math.exp(-((Math.log2(f / 420)) ** 2) / (2 * 0.85 ** 2));
  let hzPrev = hzAt(unwarp(0));
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const d = unwarp(t);
    const hz = hzAt(d);
    if (hz !== hzPrev) {
      // the counter ticks down in the inverter shot: a faint digital tick per step
      if (shotOf(t).id === "inverter") tick(L.odu, t, 0.03, 5200, 0.0012);
      hzPrev = hz;
    }
    if (comp[n] < 1e-4) continue;
    const f = hz + 0.4 * Math.sin(t * 3.1);
    ph += (2 * Math.PI * f) / SR;
    let y = 0;
    for (let k = 1; k <= H; k++) y += (wK(k * f) + 0.15 / k) * Math.sin(k * ph + 0.7 * k);
    const pulse = (0.5 + 0.5 * Math.sin(ph)) ** 6;
    const load = 0.55 + 0.45 * (hz - 35) / 55;
    L.odu[n] += fadeOut(t) * comp[n] * load * (0.11 * y + 0.9 * pulse * buzz.run(noise()) + 0.12 * hiss.run(noise()));
  }
  cue(EV.inverter[0], "compressor hum falls with the Hz counter (90 -> 35 Hz)");
  // outdoor fan: low air with a "whum" per blade, at the rate the picture turns
  const lo = new Biquad().set("lp", 520, 0.7);
  const mid = new Biquad().set("bp", 260, 1.1);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    if (fanL[n] < 1e-4) continue;
    const blade = 3 * turns("oduFan", unwarp(t)); // three blades
    const whum = 0.6 + 0.4 * Math.cos(2 * Math.PI * blade) ** 2;
    const x = noise();
    L.fan[n] += fadeOut(t) * fanL[n] * whum * (0.9 * lo.run(x) + 0.7 * mid.run(x));
  }
}

// ---------- 3. refrigerant, air and heat ----------
{
  const env = (k, att = 0.25, rel = 0.35) => Math.min(1, k / att) * Math.min(1, (1 - k) / rel);
  // heat crossing the wall: a warm rush panned from the room (left) to the outside (right)
  {
    const [a, b] = EV.heatTrip;
    sweep(a, b, { f: (k) => 380 + 260 * Math.sin(Math.PI * k), q: 0.9, amp: (k) => 0.5 * env(k, 0.2, 0.3), pan: (k) => -0.75 + 1.5 * ease(k) });
    const [h0, h1] = EV.hotOut;
    sweep(h0 - 0.1, h1 + 0.5, { type: "lp", f: (k) => 500 + 1200 * k, q: 0.7, amp: (k) => 0.7 * env(k, 0.3, 0.6), pan: () => 0.6 });
    cue(a, "heat rush, room -> outside (panned)");
  }
  // the X-ray slice: a sweeping band and a faint hum; the loop lighting up: a rising shimmer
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
  {
    const [a, b] = EV.loopOn;
    let p1 = 0;
    let p2 = 0;
    placeSt(a, b - a + 0.4, 0, (s) => {
      const k = Math.min(1, s / (b - a));
      p1 += (2 * Math.PI * (520 + 520 * k)) / SR;
      p2 += (2 * Math.PI * (523 + 528 * k) * 1.5) / SR;
      const e = Math.min(1, s / 0.3) * Math.max(0, Math.min(1, (b - a + 0.4 - s) / 0.5));
      return 0.035 * e * (Math.sin(p1) + 0.6 * Math.sin(p2));
    });
    cue(a, "refrigerant loop lights up: rising shimmer");
  }
  // indoor: air drawn in, the coil going cold, bubbles, heat soaked up, cool air out, drips
  {
    const [a, b] = EV.airIn;
    sweep(a - 0.1, b + 0.4, { f: (k) => 420 + 900 * k, q: 0.8, amp: (k) => 0.55 * env(k, 0.35, 0.4), pan: (k) => 0.3 - 0.5 * k });
    cue(a, "air drawn into the indoor unit");
  }
  function icy([a, b], count, seed) {
    const r = prng(seed);
    for (let i = 0; i < count; i++) {
      const t = a + (b - a) * (i + r()) / count;
      glint(t, 0.05 + 0.04 * r(), 2600 + 3400 * r(), -0.6 + 1.2 * r());
    }
    sweep(a, b + 0.3, { type: "hp", f: () => 5200, q: 0.7, amp: (k) => 0.12 * env(k, 0.3, 0.5) });
  }
  icy(EV.coilCold, 9, 11);
  cue(EV.coilCold[0], "coil goes cold: icy glints");
  {
    // bubbles: from the "boils" beat until the boil shot ends, thinning out
    const boil = SHOTS.find((s) => s.id === "boil");
    const cool = SHOTS.find((s) => s.id === "cool");
    const r = prng(21);
    let t = EV.bubbles[0];
    while (t < cool.t - 0.05) {
      const k = ease(P(t, "bubbles"));
      const rate = 6 + 22 * k * (t > boil.t ? 1 : 0);
      t += (0.5 + r()) / rate;
      if (t < boil.t) continue;
      bubble(t, 0.09 * (0.4 + 0.6 * k) * (0.5 + 0.5 * r()), 700 + 1300 * r(), 0.006 + 0.008 * r(), -0.5 + r());
    }
    sweep(EV.bubbles[0], cool.t, { type: "hp", f: () => 2400, q: 0.6, amp: (k) => 0.06 * env(k, 0.15, 0.1) });
    cue(EV.bubbles[0], "refrigerant boils: bubbles");
    const [h0, h1] = EV.heatIn;
    sweep(h0 - 0.2, h1 + 0.2, { type: "lp", f: (k) => 300 + 900 * k, q: 0.8, amp: (k) => 0.5 * k ** 2 * Math.min(1, (1 - k) / 0.12) });
    thump(L.boom, h1 + 0.15, 0.3, 120, 70, 0.08, 0.3);
    cue(h0, "heat soaked into the coil: swell");
  }
  {
    const [a, b] = EV.coolOut;
    sweep(a - 0.1, b + 0.6, { f: (k) => 1600 + 900 * Math.sin(Math.PI * k), q: 0.7, amp: (k) => 0.4 * env(k, 0.3, 0.5), pan: (k) => -0.2 - 0.4 * k });
    cue(a, "cool air out of the louver");
    // drips: one plink per bead the picture drops into the pan (7 beads, 0.32 laps a second)
    const cool = SHOTS.find((s) => s.id === "cool");
    const next = SHOTS[SHOTS.indexOf(cool) + 1];
    let prev = null;
    for (let t = EV.drips[0]; t < next.t; t += 0.002) {
      const lap = turns("flow", unwarp(t)) * 0.32 * 7;
      const k = Math.floor(lap);
      if (prev !== null && k !== prev) {
        const lv = ease(P(t, "drips"));
        if (lv > 0.05) {
          plink(t, 0.16 * lv, 1100 + 500 * ((k * 0.618) % 1));
          cue(t, "drip");
        }
      }
      prev = k;
    }
  }
  // the thick pipe: gas rushing through it, a hollow pipe tone that falls as the camera follows it down
  {
    const sh = SHOTS.find((s) => s.id === "suction");
    const nx = SHOTS[SHOTS.indexOf(sh) + 1];
    const [a] = EV.suction;
    sweep(a - 0.3, nx.t, { f: (k) => 520 - 220 * k, q: 3, amp: (k) => 0.55 * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.08), gain: 1.6 });
    sweep(a - 0.3, nx.t, { f: () => 1400, q: 0.7, amp: (k) => 0.12 * Math.min(1, k / 0.12) * Math.min(1, (1 - k) / 0.08) });
    cue(a, "gas rushes down the thick pipe");
  }
  // compressor: the squeeze, a discharge puff each turn of the roller, the heat-up
  {
    const [a, b] = EV.squeeze;
    let ph = 0;
    const lpq = new Biquad().set("lp", 900, 0.7);
    place(L.boom, a, b - a + 0.25, (s) => {
      const k = Math.min(1, s / (b - a));
      ph += (2 * Math.PI * (140 + 260 * k * k)) / SR;
      const fade = s > b - a ? Math.max(0, 1 - (s - (b - a)) / 0.25) : 1;
      return fade * 0.07 / (1 - 0.8 * k) * (0.6 * Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.8 * lpq.run(noise()));
    });
    cue(a, "compressor squeeze");
    const sh = SHOTS.find((s) => s.id === "compressor");
    const nx = SHOTS[SHOTS.indexOf(sh) + 1];
    let prev = null;
    for (let t = sh.t; t < nx.t; t += 0.002) {
      const k = Math.floor(turns("pump", unwarp(t)));
      if (prev !== null && k !== prev) {
        tick(L.boom, t, 0.16, 2300, 0.003); // discharge valve reed
        const hp = new Biquad().set("bp", 900, 0.8);
        place(L.boom, t + 0.004, 0.22, (s) => 0.22 * Math.exp(-s / 0.06) * hp.run(noise()));
        cue(t, "discharge puff");
      }
      prev = k;
    }
    const [h0, h1] = EV.hotter;
    sweep(h0 - 0.5, h0 + 0.02, { type: "hp", f: (k) => 1500 + 4000 * k, q: 0.7, amp: (k) => 0.3 * k ** 2 });
    thump(L.boom, h0, 0.85, 70, 40, 0.3, 0.8);
    sweep(h0, h1 + 0.6, { f: (k) => 600 - 250 * k, q: 0.9, amp: (k) => 0.35 * (1 - k) ** 1.5 });
    cue(h0, "gas gets hotter: riser + whomp");
  }
  // condenser: heat blown out through the coil, then the gas condensing to liquid
  {
    const [a, b] = EV.condHeat;
    sweep(a - 0.15, b + 0.7, { f: (k) => 450 + 500 * k, q: 0.7, amp: (k) => 0.6 * env(k, 0.3, 0.5), pan: (k) => 0.4 * k });
    cue(a, "heat blown out of the condenser");
    const [l0, l1] = EV.liquid;
    const r = prng(37);
    for (let t = l0; t < l1 + 0.4; t += 0.04 + 0.08 * r()) bubble(t, 0.07 * (0.5 + 0.5 * r()), 260 + 380 * r(), 0.012 + 0.012 * r(), -0.3 + 0.6 * r());
    sweep(l0, l1 + 0.5, { f: () => 1500, q: 2, amp: (k) => 0.12 * env(k, 0.2, 0.4) * (0.6 + 0.4 * Math.sin(40 * k)) });
    cue(l0, "gas condenses: gurgle");
  }
  // expansion valve: the needle steps, a hiss through the orifice, the pressure drop, the cold
  {
    const [a, b] = EV.valve;
    for (let i = 0; i < 4; i++) tick(L.boom, a + i * 0.07, 0.09, 1900 + 150 * i, 0.003); // stepper motor
    const sh = SHOTS.find((s) => s.id === "valve");
    const nx = SHOTS[SHOTS.indexOf(sh) + 1];
    sweep(a, nx.t, { type: "hp", f: (k) => 3200 + 1800 * Math.min(1, k * 3), q: 0.8, amp: (k) => 0.14 * Math.min(1, k / 0.15) * Math.min(1, (1 - k) / 0.06), gain: 1.3 });
    cue(a, "expansion valve: stepper ticks + hiss");
    const [d0] = EV.drop;
    sweep(d0 - 0.05, d0 + 0.7, { f: (k) => 4200 * 0.15 ** k, q: 1.2, amp: (k) => 0.55 * (1 - k) ** 1.2 * Math.min(1, k / 0.05) });
    thump(L.boom, d0, 0.6, 90, 45, 0.18, 0.6);
    cue(d0, "pressure drops: downward rush + thump");
    icy(EV.cold, 7, 53);
    cue(EV.cold[0], "cold again: icy glints");
  }
  // back inside: liquid running up the thin pipe, rising
  {
    const [a, b] = EV.backUp;
    sweep(a, b + 0.3, { f: (k) => 300 + 350 * k, q: 3, amp: (k) => 0.45 * env(k, 0.2, 0.25), gain: 1.6 });
    cue(a, "liquid runs back up the thin pipe");
  }
  // the hot blast out of the outdoor unit
  {
    const [a, b] = EV.hotAir;
    sweep(a - 0.2, b + 1.2, { f: (k) => 380 + 520 * Math.sin(Math.PI * Math.min(1, k * 1.4)), q: 0.6, amp: (k) => 0.75 * env(k, 0.2, 0.55), pan: (k) => 0.25 + 0.3 * k });
    cue(a, "hot air blast out of the outdoor unit");
  }
  // inverter: a faint magnetic "zing" that follows the drive frequency down
  {
    const sh = SHOTS.find((s) => s.id === "inverter");
    const nx = SHOTS[SHOTS.indexOf(sh) + 1];
    let ph = 0;
    for (let n = S(sh.t); n < Math.min(N, S(nx.t)); n++) {
      const t = n / SR;
      const k = (t - sh.t) / (nx.t - sh.t);
      ph += (2 * Math.PI * 18 * hzAt(unwarp(t))) / SR;
      const e = Math.min(1, k / 0.06) * Math.min(1, (1 - k) / 0.06);
      const x = 0.02 * e * (Math.sin(ph) + 0.3 * Math.sin(2 * ph));
      L.refL[n] += x;
      L.refR[n] += x;
    }
    cue(sh.t, "inverter: drive whine follows the frequency");
  }
  scan(EV.unslice, false);
  cue(EV.unslice[0], "house closes: reverse sweep");
}

// ---------- ambience ----------
{
  const lvlRoom = bed((s) => (s.bg === "room" ? 1 : 0));
  const lp = new Biquad().set("lp", 240, 0.6);
  const yl = new Biquad().set("lp", 900, 0.6);
  const yh = new Biquad().set("bp", 2400, 0.5);
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const r = lvlRoom[n];
    const x = noise();
    const gust = 0.7 + 0.3 * Math.sin(2 * Math.PI * 0.13 * t) * Math.sin(2 * Math.PI * 0.31 * t + 1);
    L.room[n] = fadeOut(t) * (r * 0.012 * lp.run(x) * 3 + (1 - r) * gust * (0.02 * yl.run(x) * 2 + 0.006 * yh.run(x)));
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
    if (id === "hz") return; // the compressor itself announces the counter
    stamp(POP, start - popLead + 1 / 30, 0.42, 0.9 + 0.08 * rnd());
    cue(start, `pop: ${id}`);
  });
  stamp(IMPACT1, 1 / 30 - onset(IMPACT1), 0.32);
  cue(0, "impact: hook");
  stamp(IMPACT2, OFF - peakAt(IMPACT2), 0.36);
  cue(OFF, "impact: payoff (peak)");
}

// ---------- mix, duck, level, limit ----------
const duck = new Float32Array(N).fill(1);
if (VO) {
  const words = VO.words;
  const target = new Float32Array(N).fill(1);
  for (const w of words) for (let n = S(w.start - 0.05); n < Math.min(N, S(w.end + 0.15)); n++) if (n >= 0) target[n] = 0.45;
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
const G = { idu: 0.55, odu: 0.42, fan: 0.6, ref: 1.3, boom: 1.0, air: 0.35, swish: 0.6, room: 0.9, hit: 1 };
for (let n = 0; n < N; n++) {
  const d = duck[n];
  const hitDuck = 0.5 + 0.5 * d;
  const centre = d * (G.idu * L.idu[n] + G.odu * L.odu[n] + G.fan * L.fan[n] + G.swish * L.swish[n] + G.room * L.room[n]) + hitDuck * G.boom * L.boom[n];
  mixL[n] = centre + d * (G.ref * L.refL[n] + G.air * L.airL[n]) + hitDuck * G.hit * L.hitL[n];
  mixR[n] = centre + d * (G.ref * L.refR[n] + G.air * L.airR[n]) + hitDuck * G.hit * L.hitR[n];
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

const tmp = join(tmpdir(), `ac-sfx-${process.pid}`);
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
