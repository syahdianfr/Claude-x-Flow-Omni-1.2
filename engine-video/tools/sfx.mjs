// Builds the whole sound bed, effects only, no music: assets/audio/sfx.mp3.
// Run: node tools/sfx.mjs   (again after tools/retime.mjs whenever the
// voiceover changes, then node tools/overlays.mjs).
//
// Every sound has a cause on screen, and it is computed from the same
// timeline the picture uses (timeline.js), so it stays in sync after a
// retime:
//   engine     - the running engine, synthesised from rpm: one exhaust pulse
//                per firing, two firings a turn, so 12,000 rpm is a 400 Hz
//                scream (hook, rpm shot, power path, wind-down)
//   mechanism  - the slow-motion engine in the cutaways: valve ticks, chain
//                rattle, intake hiss, injector, squeeze, spark snap and
//                combustion boom, exhaust rush, and a thump per firing,
//                all at the crank angles the picture shows
//   foley      - X-ray scan, clutch clunk, gear click, drive chain, tyre roll
//   air        - wind that follows the camera's speed, panned with its motion
//   room tone  - very low floor between sounds
//   hits       - pops on labels and cards, two bass impacts (hook, payoff),
//                from the HyperFrames sound library (Pixabay Content License)
// With a voiceover (vo-timing.js), the bed ducks under the words.
// Synthesis is seeded, so the file is the same on every run.
import { writeFileSync, readFileSync, existsSync, readdirSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { tmpdir, homedir } from "node:os";
import { DURATION, EV, DESIGN, TAGS, CARDS, warp, unwarp, ramp, ease, crankAt, shotAt, SHOTS } from "../assets/scene/timeline.js";
import { PHASE, CRANK_SPROCKET } from "../assets/scene/layout.js";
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
const L = { engine: layer(), mech: layer(), boom: layer(), foley: layer(), airL: layer(), airR: layer(), swish: layer(), room: layer(), hitL: layer(), hitR: layer() };
const S = (t) => Math.round(t * SR);
const cues = [];
const cue = (t, what) => cues.push([Math.round(t * 1000) / 1000, what]);

// one short sound rendered by fn(time since start) into a layer
function place(buf, t0, len, fn) {
  const a = Math.max(0, S(t0));
  const b = Math.min(N, S(t0 + len));
  for (let n = a; n < b; n++) buf[n] += fn((n - S(t0)) / SR);
}
// a metallic tick: two damped partials and a click of noise
function tick(buf, t0, amp, f = 3400, tau = 0.004) {
  const f2 = f * 1.53;
  const hp = new Biquad().set("hp", 1800, 0.7);
  place(buf, t0, tau * 8, (s) => {
    const e = (1 - Math.exp(-s / 0.00025)) * Math.exp(-s / tau); // a quarter-millisecond attack keeps the click from overshooting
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

// ---------- the timeline, sampled ----------
const dAt = (t) => unwarp(t);
const theta = (t) => crankAt(unwarp(t));
const shotIdAt = (t) => shotAt(t).id;
const STROKE_SHOTS = new Set(["strokes", "intake", "compression", "power", "exhaust"]);
const RUN_SHOTS = new Set(["rodCrank", "cams", "firing"]);
const W = (d) => warp(d); // design time -> film time
const tagStart = (text) => (TAGS.find((x) => x[2] === text) || [null])[0];

// mechanism window: from the slice until the rpm shot takes over with the real engine
const MECH_FROM = W(4.2);
const MECH_TO = W(44.75);

// ---------- 1. running engine ----------
// rpm the ear hears (the picture runs in slow motion in the rpm shot)
const HOOK_BLIP = [W(0.12), W(0.42), W(0.95), W(2.1)];
const RPM_UP = EV.rpmCount; // the counter: 1,200 -> 12,000
const PP = W(49.9);
const END = W(54.6);
const STOP = W(56.4);
const OFF = EV.unslice[1]; // ignition off on the payoff
function audioRpm(t) {
  const idle = 1150 + 40 * Math.sin(t * 7.3);
  if (t < W(4.6)) {
    const [a, b, c, e] = HOOK_BLIP;
    if (t < a) return idle;
    if (t < b) return idle + (9800 - idle) * ease((t - a) / (b - a));
    if (t < c) return 9800 + 150 * Math.sin((t - b) * 40);
    return idle + (9800 - idle) * Math.exp(-(t - c) / ((e - c) / 3.2));
  }
  if (t < PP) return 1200 + 10800 * ease(ramp(t, RPM_UP)) + (t > RPM_UP[1] ? 90 * Math.sin(t * 5.1) : 0);
  if (t < END) {
    const gear = tagStart("Gearbox") ?? W(51.3);
    if (t < gear) return 12000 - 5000 * ease(ramp(t, [PP, PP + 0.6])); // clutch in, load comes on
    return 5300 + 2200 * ease(ramp(t, [gear + 0.15, END])) - 1700 * (1 - ease(ramp(t, [gear, gear + 0.15]))); // shift, pull
  }
  return idle + (7500 - idle) * (1 - ease(ramp(t, [END, STOP])));
}
function engineGain(t) {
  if (t < W(4.6)) return 1 - ease(ramp(t, [W(2.8), W(4.6)])); // fades as the X-ray slice opens the engine
  if (t < RPM_UP[0] - 0.1) return 0;
  if (t < PP) return 0.9 * ease(ramp(t, [RPM_UP[0] - 0.1, RPM_UP[0] + 0.15]));
  if (t < OFF) return 0.72;
  return Math.max(0, 1 - (t - OFF) / 0.22) * 0.72;
}
{
  const out = L.engine;
  const bp1 = new Biquad();
  const bp2 = new Biquad();
  const bp3 = new Biquad();
  const lp = new Biquad();
  const inl = new Biquad();
  const order = [0.06, -0.035, 0.025, -0.05]; // small differences between cylinders 1, 2, 4, 3
  let phase = 0;
  let exc = 0;
  let decay = 0;
  let k = 0;
  let whine = 0;
  for (let n = 0; n < N; n++) {
    const t = n / SR;
    const g = engineGain(t);
    if (g <= 0 && exc < 1e-5) {
      out[n] = 0;
      continue;
    }
    const rpm = audioRpm(t);
    const f = (rpm / 60) * 2; // firings a second
    if ((n & 31) === 0) {
      bp1.set("bp", 120 + rpm * 0.004, 1.3);
      bp2.set("bp", 480 + rpm * 0.01, 2.2);
      bp3.set("bp", 1400 + rpm * 0.09, 1.6);
      lp.set("lp", 700 + rpm * 0.4, 0.75);
      inl.set("bp", 2200 + rpm * 0.06, 0.8);
      decay = Math.exp(-1 / (SR * Math.min(0.011, Math.max(0.0011, 0.3 / f))));
    }
    phase += f / SR;
    if (phase >= 1) {
      phase -= 1;
      exc += 1 + order[k % 4] + 0.04 * noise();
      k++;
    }
    exc *= decay;
    const x = exc * (0.75 + 0.5 * noise());
    let y = 0.7 * bp1.run(x) + 0.55 * bp2.run(x) + 0.32 * bp3.run(x) + 0.12 * x;
    y = lp.run(y);
    const load = rpm / 12000;
    y += 0.05 * load ** 1.5 * inl.run(noise());
    whine += (2 * Math.PI * (rpm / 60) * 15) / SR;
    y += 0.006 * load * Math.sin(whine);
    out[n] = (g * Math.tanh(2.2 * y)) / Math.tanh(2.2);
  }
  cue(HOOK_BLIP[0], "engine: rev blip (hook)");
  cue(RPM_UP[0], "engine: 1,200 -> 12,000 rpm with the counter");
  cue(PP, "engine: clutch in, load on");
  cue(END, "engine: winds down with the crank");
  cue(OFF, "engine: ignition off");
}

// ---------- 2. mechanism (slow-motion cutaways) ----------
{
  const step = 1 / 1000;
  let prevTh = theta(MECH_FROM);
  let chainAcc = 0;
  const hum = new Biquad().set("lp", 160, 0.7);
  for (let t = MECH_FROM + step; t < MECH_TO; t += step) {
    const th = theta(t);
    const dth = th - prevTh;
    const id = shotIdAt(t);
    const scope = STROKE_SHOTS.has(id) ? [0] : [0, 1, 2, 3];
    if (Math.abs(dth) > 1e-9) {
      for (const i of scope) {
        const c0 = prevTh - PHASE[i];
        const c1 = th - PHASE[i];
        const crossed = (deg) => Math.floor((c0 - deg) / 720) !== Math.floor((c1 - deg) / 720);
        const quiet = RUN_SHOTS.has(id) && id !== "firing" ? 0.7 : 1;
        if (crossed(190)) tick(L.mech, t, 0.32 * quiet, 3300 + 120 * i); // intake valves seat
        if (crossed(10)) tick(L.mech, t, 0.3 * quiet, 2900 + 120 * i); // exhaust valves seat
        if (crossed(710)) tick(L.mech, t, 0.1 * quiet, 2500); // intake opens
        if (crossed(530)) tick(L.mech, t, 0.1 * quiet, 2300); // exhaust opens
        // a firing in the running cutaways (the strokes shot has its own spark below)
        if (crossed(360) && RUN_SHOTS.has(id)) {
          const loud = id === "firing" ? 1 : 0.7;
          tick(L.boom, t, 0.35 * loud, 5200, 0.0025);
          thump(L.boom, t + 0.012, 0.55 * loud, 85, 48, id === "firing" ? 0.14 : 0.1);
          cue(t, `firing cyl ${i + 1}`);
        }
      }
    }
    // chain and gears: a rattle whose rate follows the crank
    const omega = Math.abs(dth) / step; // deg/s
    const linkRate = ((omega * Math.PI) / 180) * (CRANK_SPROCKET / 0.0095);
    chainAcc += linkRate * step;
    while (chainAcc >= 1) {
      chainAcc -= 1;
      tick(L.mech, t + rnd() * step, 0.035 + 0.02 * rnd(), 2600 + 2400 * rnd(), 0.002);
    }
    const a = S(t);
    const b = Math.min(N, S(t + step));
    const humAmp = Math.min(1, omega / 700) * 0.05;
    for (let n = a; n < b; n++) L.mech[n] += humAmp * hum.run(noise()) * 3;
    prevTh = th;
  }
}

// strokes, cylinder 1: intake rush, injector, squeeze, spark, boom, exhaust rush
{
  const D = DESIGN;
  const env = (t, on, off) => ease(ramp(dAt(t), on)) * (1 - ease(ramp(dAt(t), off)));
  // intake: air rushing past the opening valves
  const bp = new Biquad();
  const hp = new Biquad().set("hp", 300, 0.7);
  for (let n = S(W(D.intakeFlow[0])); n < S(W(D.intakeFlowOff[1])); n++) {
    const t = n / SR;
    const e = env(t, D.intakeFlow, D.intakeFlowOff);
    if ((n & 63) === 0) bp.set("bp", 850 + 500 * e + 120 * Math.sin(t * 3), 1.1);
    L.foley[n] += 0.32 * e * hp.run(bp.run(noise())) * 2.2;
  }
  cue(W(D.intakeFlow[0]), "intake rush");
  // injector: pulses with a fine spray hiss
  for (let t = W(D.spray[0]); t < W(D.spray[1]); t += 0.125) {
    tick(L.foley, t, 0.12, 4200, 0.0018);
    const hs = new Biquad().set("hp", 4500, 0.7);
    place(L.foley, t + 0.004, 0.07, (s) => 0.06 * Math.exp(-s / 0.025) * hs.run(noise()));
  }
  cue(W(D.spray[0]), "injector pulses");
  // compression: a rising squeeze as the piston climbs
  {
    const a = W(16.3);
    const b = W(20.5);
    let ph = 0;
    const lpq = new Biquad().set("lp", 900, 0.7);
    for (let n = S(a); n < S(b + 0.15); n++) {
      const t = n / SR;
      const k = Math.min(1, (t - a) / (b - a));
      const vol = 1 / (1 - 0.88 * k); // the mix gets squeezed about 13 : 1 in volume, here gently
      ph += (2 * Math.PI * (95 + 170 * k * k)) / SR;
      const fade = t > b ? Math.max(0, 1 - (t - b) / 0.15) : 1;
      L.foley[n] += fade * 0.05 * vol * (0.6 * Math.sin(ph) + 0.4 * Math.sin(2 * ph) + 0.8 * lpq.run(noise()));
    }
    cue(a, "compression squeeze");
  }
  // power: spark snap, then the boom and the burn
  {
    const sp = W(D.spark[0]);
    const hs = new Biquad().set("hp", 2200, 0.7);
    place(L.boom, sp, 0.05, (s) => 0.65 * Math.exp(-s / 0.006) * hs.run(noise()));
    for (const [dt, a] of [[0.009, 0.35], [0.021, 0.25], [0.034, 0.15]]) tick(L.boom, sp + dt, a, 4100 + 900 * rnd(), 0.002);
    thump(L.boom, sp + 0.03, 1.0, 62, 36, 0.38, 0.9);
    const rb = new Biquad().set("bp", 110, 1.0);
    for (let n = S(sp + 0.03); n < S(W(24.8)); n++) {
      const t = n / SR;
      const k = (t - sp) / (W(24.8) - sp);
      L.boom[n] += 0.16 * (1 - k) ** 2 * rb.run(noise()) * 3;
    }
    cue(sp, "spark snap + combustion boom");
  }
  // exhaust: hot gas rushing out through the pipe
  {
    const b1 = new Biquad();
    const b2 = new Biquad().set("bp", 170, 4);
    for (let n = S(W(D.exhaustFlow[0])); n < S(W(D.exhaustFlowOff[1])); n++) {
      const t = n / SR;
      const e = env(t, D.exhaustFlow, D.exhaustFlowOff);
      if ((n & 63) === 0) b1.set("bp", 650 - 280 * e * ramp(dAt(t), [25.6, 29.3]), 0.8);
      const x = noise();
      L.foley[n] += e * (0.42 * b1.run(x) * 2 + 0.25 * b2.run(x) * 4);
    }
    cue(W(D.exhaustFlow[0]), "exhaust rush");
  }
}

// ---------- 3. foley outside the cutaways ----------
{
  // X-ray scan: a sweeping band and a faint electric hum
  const [a, b] = EV.scan;
  const bp = new Biquad();
  let ph = 0;
  for (let n = S(a - 0.25); n < S(b + 0.35); n++) {
    const t = n / SR;
    const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
    const e = Math.min(1, (t - a + 0.25) / 0.25) * Math.min(1, (b + 0.35 - t) / 0.35);
    if ((n & 31) === 0) bp.set("bp", 350 * 9 ** k, 3);
    ph += (2 * Math.PI * 120) / SR;
    L.foley[n] += e * (0.18 * bp.run(noise()) * 3 + 0.025 * Math.sin(ph) + 0.012 * Math.sin(ph * 10));
  }
  cue(a, "X-ray scan sweep");
  // drive line in the power path
  const clutch = tagStart("Clutch");
  const gear = tagStart("Gearbox");
  const chain = tagStart("Chain");
  if (clutch != null) {
    thump(L.foley, clutch, 0.45, 130, 80, 0.07, 0.4);
    tick(L.foley, clutch + 0.01, 0.22, 2400, 0.004);
    cue(clutch, "clutch clunk");
  }
  if (gear != null) {
    tick(L.foley, gear, 0.3, 2800, 0.004);
    tick(L.foley, gear + 0.06, 0.25, 2100, 0.005);
    thump(L.foley, gear + 0.06, 0.4, 110, 70, 0.06, 0.4);
    cue(gear, "gear shift click-clunk");
  }
  // drive chain and tyre: from the chain label until the engine stops
  const from = chain ?? W(52.4);
  const tyre = new Biquad().set("lp", 380, 0.7);
  let acc = 0;
  for (let t = from; t < STOP; t += 0.001) {
    const e = ease(ramp(t, [from, from + 0.3])) * (1 - ease(ramp(t, [END, STOP])));
    acc += 55 * e * 0.001;
    while (acc >= 1) {
      acc -= 1;
      tick(L.foley, t, 0.05 + 0.03 * rnd(), 1800 + 2200 * rnd(), 0.0022);
    }
    const w = ease(ramp(t, [W(53.3), W(54.0)])) * (1 - ease(ramp(t, [END, STOP])));
    for (let n = S(t); n < Math.min(N, S(t + 0.001)); n++) L.foley[n] += 0.09 * (0.4 + w) * e * tyre.run(noise()) * 3;
  }
  cue(from, "drive chain + tyre roll");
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
{
  // room tone: low, soft, always there
  const lp = new Biquad().set("lp", 240, 0.6);
  for (let n = 0; n < N; n++) L.room[n] = 0.012 * lp.run(noise()) * 3;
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
  // labels: the pill lands 0.2 s after the dot; the four cylinder numbers share one pop
  TAGS.forEach(([start, , text]) => {
    const t = start + 0.2;
    const key = Math.round(t * 10);
    if (seen.has(key)) return;
    seen.add(key);
    stamp(POP, t - popLead + 1 / 30, 0.3, 0.96 + 0.08 * rnd());
    cue(t, `pop: ${text}`);
  });
  CARDS.forEach(([start, , id]) => {
    if (id === "rpm") return; // the engine itself announces the rpm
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
// layer levels, set by measuring each section (see the cue sheet): the quiet
// mechanism is lifted so it reads on a phone speaker
const G = { engine: 0.8, mech: 1.9, boom: 0.95, foley: 1.6, air: 0.7, swish: 0.6, room: 0.9, hit: 1 };
for (let n = 0; n < N; n++) {
  const d = duck[n];
  const hitDuck = 0.5 + 0.5 * d;
  const centre = d * (G.engine * L.engine[n] + G.mech * L.mech[n] + G.foley * L.foley[n] + G.swish * L.swish[n] + G.room * L.room[n]) + hitDuck * G.boom * L.boom[n];
  mixL[n] = centre + d * G.air * L.airL[n] + hitDuck * G.hit * L.hitL[n];
  mixR[n] = centre + d * G.air * L.airR[n] + hitDuck * G.hit * L.hitR[n];
}

const tmp = join(tmpdir(), `engine-sfx-${process.pid}`);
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
