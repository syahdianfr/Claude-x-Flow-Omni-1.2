# Sound for "Five Minutes at Midway": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and an
# original score, laid on the VO (voice unchanged). Standard mix: music +3 dB, SFX -6 dB; music ducks -3 dB under the
# words (keyed from words.json). Master to -15 LUFS integrated, <= -1.2 dBTP, 48 kHz stereo 24-bit, exact length.
# Every time below is a picture time from remotion-video/src/videos/midway/story.ts + cast.ts (lock picture first).
# Usage: python midway_audio.py  -> mix.wav, stem_voice/music/sfx.wav, cues.md
import os, sys, json
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, reson, colored, smooth_noise, fades, phase, modal, pan, st, place, widen,
                 make_ir, convolve_st, integrated, momentary_max, true_peak, read_wav, write_wav, dbg, lra)
import instruments as I
import sfx_gen as G

FPS, TOTAL = 30, 2147
DUR = TOTAL / FPS
N = ns(DUR)
W = lambda s: s
ROOT = os.path.dirname(HERE)
R = rng(1942)

# ---------------------------------------------------------------- picture timeline (from story.ts)
SHOT = [(1, 0, 86), (2, 86, 165), (3, 165, 332), (4, 332, 389), (5, 389, 516), (6, 516, 600), (7, 600, 652), (8, 652, 690), (9, 690, 756),
        (10, 756, 846), (11, 846, 900), (12, 900, 970), (13, 970, 1092), (14, 1092, 1185), (15, 1185, 1272), (16, 1272, 1350),
        (17, 1350, 1425), (18, 1425, 1462), (19, 1462, 1542), (20, 1542, 1609), (21, 1609, 1701), (22, 1701, 1872), (23, 1872, 2020),
        (24, 2020, 2098), (25, 2098, TOTAL)]
T0 = {i: a / FPS for i, a, b in SHOT}
T1 = {i: b / FPS for i, a, b in SHOT}
SEA = {1, 2, 3, 8, 13, 14, 15, 19, 20, 23, 24}
HANGAR = {9, 11, 12, 21}
BUBBLE_T = [2.89, 3.24, 3.64, 3.84, 4.12, 4.24, 4.54, 4.72]
BLASTS = [18.3, 18.6, 18.85, 19.1, 19.3]
HITS3 = [48.85, 49.15, 49.65]
HAMMER = [52.05, 52.55, 53.16]
BOOM = 1844 / FPS
DING = 71.17

def mx(*xs):
    """sum signals of different lengths (zero-padded)"""
    xs = [np.asarray(x, np.float64) for x in xs]
    if any(x.ndim == 2 for x in xs):
        xs = [st(x) for x in xs]
        n = max(x.shape[1] for x in xs); y = np.zeros((2, n))
        for x in xs: y[:, :x.shape[1]] += x
        return y
    n = max(len(x) for x in xs); y = np.zeros(n)
    for x in xs: y[:len(x)] += x
    return y

def placem(y, x, t):
    i = ns(t); m = min(len(y) - i, len(x))
    if m > 0: y[i:i + m] += x[:m]

# ---------------------------------------------------------------- own generators
def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(t - a, 0) / d)

def engine(dur, r, f0=92.0, blade=3, rough=0.3, f_pts=None):
    """radial-engine propeller drone: firing harmonics + blade-rate AM + filtered rush; f_pts = [(t, ratio)] doppler"""
    n = ns(dur); t = np.arange(n) / SR
    ratio = np.interp(t, *zip(*f_pts)) if f_pts else np.ones(n)
    f = f0 * ratio * (1 + 0.004 * smooth_noise(n, r, 2.0))
    ph = phase(f)
    y = sum((1.0 / k ** 0.9) * np.sin(k * ph + r.uniform(0, TAU)) for k in range(1, 14))
    am = 1 + 0.35 * np.sin(phase(f * blade / 7.0))
    rush = bp(r.standard_normal(n), 300, 2400, 1) * 0.5 * (1 + rough * smooth_noise(n, r, 9))
    return (lp(y, 1800) * 0.5 * am + rush * 0.35)

def boom(r, size=1.0, dur=3.2):
    n = ns(dur); t = np.arange(n) / SR; nz = r.standard_normal(n)
    thump = np.sin(phase(46 * size ** -0.2 * (1 + 0.9 * np.exp(-t / 0.05)))) * np.exp(-t / (0.35 * size)) * 2.2
    crack = bp(nz, 600, 7000, 1) * np.exp(-t / 0.025) * 1.4
    body = lp(nz, 900) * env_ad(n, 0.01, 0.5 * size) * 2.0
    rumble = lp(colored(n, r, 1.2), 160) * env_ad(n, 0.08, 1.2 * size) * 3.0
    return fades(thump + crack + body + rumble, 0.0, 0.4)

def whistle_fall(dur, r, f0=1700, f1=420):
    n = ns(dur); t = np.arange(n) / SR
    f = f0 * (f1 / f0) ** (t / dur) * (1 + 0.006 * np.sin(TAU * 6 * t))
    y = np.sin(phase(f)) * np.minimum(1, t / 0.3) * (0.4 + 0.6 * t / dur)
    return fades(y + hp(r.standard_normal(n), 3000) * 0.04, 0.01, 0.02)

def flak(r):
    n = ns(1.2); t = np.arange(n) / SR; nz = r.standard_normal(n)
    return fades(lp(nz, 1200) * env_ad(n, 0.002, 0.18) * 1.6 + 1.0 * np.sin(phase(70 + 40 * np.exp(-t / 0.03))) * np.exp(-t / 0.12), 0, 0.2)

def mg_burst(r, dur=0.6, rate=18):
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * rate)):
        i = ns(k / rate + r.uniform(0, 0.006)); m = min(n - i, ns(0.05)); tm = np.arange(m) / SR
        y[i:i + m] += (bp(r.standard_normal(m), 500, 5000, 1) * np.exp(-tm / 0.006) + np.sin(TAU * 140 * tm) * np.exp(-tm / 0.015)) * r.uniform(0.7, 1)
    return y

def dive_scream(dur, r, f0=380, f1=980):
    n = ns(dur); t = np.arange(n) / SR; u = t / dur
    f = f0 + (f1 - f0) * u ** 1.6
    ph = phase(f)
    y = sum((1 / k) * np.sin(k * ph) for k in range(1, 7)) * (0.15 + 0.85 * u ** 1.2)
    wind = bp(colored(n, r, 0.3), 500, 4000, 1) * (0.2 + 0.8 * u ** 2)
    return fades(lp(y, 3000) * 0.5 + wind * 0.6, 0.05, 0.03)

def fly_by(r, dur=1.6, peak=0.8):
    """Zero swooping past: engine with doppler + whoosh"""
    pts = [(0, 1.18), (peak - 0.15, 1.12), (peak + 0.15, 0.86), (dur, 0.8)]
    e = engine(dur, r, 120, 3, f_pts=pts) * np.exp(-0.5 * ((np.arange(ns(dur)) / SR - peak) / 0.35) ** 2)
    return mx(e, G.whoosh(dur, r, peak, 300, 2600, 0.8, 0.35) * 0.8)

def crackle(dur, r, density=40.0):
    n = ns(dur); y = 0.25 * lp(colored(n, r, 0.8), 700) * (1 + 0.5 * smooth_noise(n, r, 1.5))
    k = int(dur * density)
    for _ in range(k):
        i = r.integers(0, max(1, n - ns(0.02))); m = ns(0.012); tm = np.arange(m) / SR
        y[i:i + m] += hp(r.standard_normal(m), 1500) * np.exp(-tm / 0.002) * r.uniform(0.3, 1.2)
    return y

def radio(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    st_ = bp(r.standard_normal(n), 1200, 3800, 2) * (0.25 + 0.15 * smooth_noise(n, r, 6))
    beeps = np.zeros(n)
    for k, (a, d) in enumerate([(0.1, 0.06), (0.25, 0.18), (0.5, 0.06), (0.62, 0.06), (0.75, 0.18)] * int(dur / 0.95 + 1)):
        a2 = a + 0.95 * (k // 5)
        if a2 + d < dur: i, m = ns(a2), ns(d); beeps[i:i + m] += np.sin(TAU * 820 * np.arange(m) / SR) * 0.35
    return fades(st_ + fades(beeps, 0, 0), 0.02, 0.05)

def click(r):
    t = tt(0.05); return hp(r.standard_normal(len(t)), 1500) * np.exp(-t / 0.004)

def typewriter(dur, r, rate=7.0):
    n = ns(dur); y = np.zeros(n); tk = 0.0
    while tk < dur - 0.1:
        x = mx(modal(0.08, [(r.uniform(1800, 2600), 0.6, 0.01), (r.uniform(3500, 4800), 0.4, 0.006)], r), click(r)[:ns(0.08)] * 0.5)
        placem(y, x, tk); tk += r.exponential(1 / rate) + 0.04
    return y

def clank(r, big=1.0):
    d = 1.2; return fades(modal(d, [(r.uniform(180, 260), 1.0, 0.25 * big), (r.uniform(500, 700), 0.7, 0.15), (r.uniform(1100, 1500), 0.5, 0.08), (r.uniform(2300, 3100), 0.3, 0.04)], r) * big, 0, 0.1)

def trolley(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    rum = lp(colored(n, r, 1.0), 250) * 1.4 + G.rattle(dur, r, 22, np.ones(n) * 0.5) * 0.5
    return fades(rum * np.minimum(1, t / 0.2) * np.minimum(1, (dur - t) / 0.3), 0.01, 0.05)

def rustle(r, dur=0.45):
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.2), 900, 6000, 1) * np.sin(np.pi * t / dur) ** 1.5 * (1 + 0.6 * smooth_noise(n, r, 25)), 0.005, 0.02)

def sizzle(dur, r):
    n = ns(dur); return hp(r.standard_normal(n), 3500) * (0.5 + 0.5 * smooth_noise(n, r, 30) ** 2)

def pop(r, f=900):
    t = tt(0.12); return np.sin(phase(f * (1 + 0.8 * np.exp(-t / 0.01)))) * np.exp(-t / 0.035)

def ding(r):
    return mx(I.glock(I.m2f(96), 0.9, r, 2.6) * 1.2, I.triangle(0.7, r, 2.4, 2637.0) * 0.6)

def ticks(dur, r, rate=4.0):
    n = ns(dur); y = np.zeros(n)
    for k in range(int(dur * rate)): placem(y, modal(0.05, [(3200, 0.6, 0.008), (5200, 0.4, 0.004)], r), k / rate)
    return y

def sea_bed(dur, r, close=0.6):
    return mx(G.water_bed(dur, r, close, 0.5) * 0.7, G.breeze(dur, r, 0.9, 0.2, 700) * 0.6)

def room_tone(dur, r, hum=60.0):
    n = ns(dur); t = np.arange(n) / SR
    return lp(colored(n, r, 1.0), 400) * 0.25 + (np.sin(TAU * hum * t) + 0.4 * np.sin(TAU * 2 * hum * t)) * 0.02

# ---------------------------------------------------------------- SFX event table
EV = []  # (t, name, signal (mono or stereo), gain dB, pan, reverb send)
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def build_sfx():
    r = R
    # beds per place
    for i, a, b in SHOT:
        t0, t1 = a / FPS, b / FPS
        d = t1 - t0 + 0.4
        if i in SEA: ev(t0 - 0.2, f"sea bed {i}", sea_bed(d, r, 0.8 if i in (2, 8, 20, 24) else 0.5), -14, 0, 0.2)
        if i in HANGAR: ev(t0 - 0.2, f"hangar tone {i}", room_tone(d, r, 50), -12, 0, 0.35)
        if i == 4: ev(t0 - 0.2, "basement tone", room_tone(d, r, 60), -12, 0, 0.25)
        if i == 22: ev(t0 - 0.2, "bedroom tone", room_tone(d, r, 50) * 0.6, -16, 0, 0.2)
        if i in (5, 6, 7): ev(t0 - 0.2, f"island breeze {i}", mx(G.breeze(d, r, 1.0, 0.25, 900), G.water_bed(d, r, 0.3, 0.6) * 0.5), -15, 0, 0.2)
        if i in (10, 16, 17): ev(t0 - 0.2, f"high wind {i}", G.breeze(d, r, 1.4, 0.3, 1400), -13, 0, 0.1)
    # cut whooshes on the big jumps
    for f in [86, 255, 332, 389, 516, 600, 690, 756, 811, 846, 970, 1092, 1185, 1272, 1350, 1425, 1462, 1542, 1609, 1701, 1872, 2020, 2098]:
        ev(f / FPS - 0.25, f"cut whoosh {f}", G.whoosh(0.7, r, 0.25, 350, 2400, 0.8, 0.25), -16, r.uniform(-0.3, 0.3), 0.1)
    # 1 hook: fires
    ev(0.0, "fire roar + crackle (hook)", mx(crackle(T1[1] + 0.3, r), boom(r, 1.5, 3.0) * 0.4), -6, 0.1, 0.25)
    # 2 thought bubble pop + flips
    ev(2.8, "bubble pop", pop(r, 700), -8, 0.3)
    for k, tb in enumerate(BUBBLE_T[1:]): ev(tb - 2 / FPS, "bubble flip", mx(pop(r, 1200 if k % 2 else 900) * 0.6, click(r)[:ns(0.05)] * 0.3), -12, 0.3)
    # 3 fleet: ships' engines low, bow wash
    ev(T0[3], "fleet engines", lp(engine(T1[3] - T0[3] + 0.3, r, 38, 4), 300) * 1.0, -16, 0, 0.3)
    ev(10.35, "island reveal swell", G.whoosh(1.2, r, 0.5, 200, 1200, 1.0, 0.5) * 0.6, -14)
    # 4 basement: typewriters, paper; tink on "know"
    ev(T0[4], "typewriters", typewriter(T1[4] - T0[4], r), -14, -0.2, 0.3)
    ev(12.36, "knowing tink", I.glock(I.m2f(88), 0.6, r, 1.2), -10, 0.1)
    # 5 island: radio static + morse while he fakes it, tap trickle on the fine water machine
    ev(T0[5] + 0.1, "radio static + morse", radio(15.6 - T0[5], r), -12, -0.2, 0.15)
    ev(16.05, "water from the tap (fine)", G.bubbles(1.6, r, 300, 400, 2200, (0.006, 0.02), np.ones(ns(1.6)) * 0.6), -12, 0.25, 0.15)
    # 6 dawn raid: formation drone, bomb whistles, blasts
    ev(T0[6] - 0.1, "Kate formation drone", engine(T1[7] - T0[6] + 0.3, r, 88, 3), -9, 0.0, 0.25)
    for tb in BLASTS:
        ev(tb - 0.9, "bomb whistle", whistle_fall(0.9, r), -16, r.uniform(-0.4, 0.4), 0.2)
        ev(tb, "bomb blast on Midway", boom(r, 1.1), -6, r.uniform(-0.4, 0.4), 0.3)
    # 7 cockpit: close engine + radio click
    ev(T0[7], "cockpit engine close", engine(T1[7] - T0[7] + 0.2, r, 92, 3, 0.5), -6, 0.0, 0.05)
    ev(20.05, "radio key click", mx(click(r), bp(r.standard_normal(ns(0.5)), 1500, 3500, 2) * env_ad(ns(0.5), 0.01, 0.3) * 0.4), -8)
    # 8 orders: a brisk step-forward stamp
    ev(22.0, "stamp", G.boot(r, 1.0), -10, -0.1, 0.2)
    # 9 hangar: trolleys rolling, clanks
    for a, b, p in [(23.0, 26.0, 0.3), (23.6, 26.0, -0.2), (22.4, 25.4, 0.0)]: ev(a, "trolley roll", trolley(b - a, r), -9, p, 0.3)
    for tk in [23.3, 24.4, 25.1, 25.9]: ev(tk, "metal clank", clank(r), -12, r.uniform(-0.5, 0.5), 0.35)
    # 10 scout engine, spot sting
    ev(T0[10], "scout floatplane engine", engine(27.02 - T0[10] + 0.2, r, 100, 3), -8, 0.0, 0.1)
    # 11 chaos: trolleys back, hurried steps, clanks
    for a, b, p in [(28.3, 30.0, 0.3), (28.5, 30.2, -0.3), (28.2, 30.0, 0.0)]: ev(a, "trolley back", trolley(b - a, r), -9, p, 0.3)
    for k in range(10): ev(28.3 + k * 0.17, "hurried step", G.stroll_step(r, 0.3), -14, r.uniform(-0.5, 0.5), 0.3)
    for tk in [28.7, 29.3, 29.8]: ev(tk, "clank", clank(r), -12, r.uniform(-0.5, 0.5), 0.35)
    # 12 bombs dropped on the pile
    for k, tk in enumerate([30.95, 31.05, 31.2]): ev(tk, "bomb thud on pile", mx(clank(r, 1.4), boom(r, 0.3, 0.8) * 0.3), -8 - 2 * k, 0.1, 0.4)
    # 13 torpedo run: drones, flak, MG bursts, crash splash
    ev(T0[13], "torpedo planes drone", mx(engine(T1[13] - T0[13], r, 84, 3), engine(T1[13] - T0[13], r, 79, 3) * 0.7), -9, 0.2, 0.2)
    for k in range(14): ev(32.4 + k * 0.28 + R.uniform(0, 0.1), "flak", flak(r), -12, r.uniform(-0.6, 0.6), 0.35)
    for tk in [32.9, 33.6, 34.0]: ev(tk, "Zero machine guns", mg_burst(r, 0.5), -12, r.uniform(-0.4, 0.4), 0.25)
    ev(34.36, "torpedo plane crashes", mx(G.splash_big(r), boom(r, 0.6, 1.5) * 0.5), -5, 0.2, 0.3)
    # 14 luckily: Zeros swoop down past
    for k in range(5): ev(36.5 + k * 0.25, "Zero fly-by", fly_by(r, 1.6, 0.9), -8, -0.5 + k * 0.25, 0.15)
    # 15 empty sky: thin wind, glints
    ev(41.6, "glint ting", mx(I.glock(I.m2f(100), 0.5, r, 1.4), I.glock(I.m2f(103), 0.35, r, 1.2)), -12, -0.2, 0.3)
    # 16-17 Dauntlesses high above
    ev(T0[16], "Dauntless formation drone", engine(T1[17] - T0[16] + 0.2, r, 96, 3) * 0.9, -9, 0.1, 0.2)
    # 18 the dive: scream, bomb away
    ev(T0[18] - 0.1, "dive scream", dive_scream(1.55, r), -4, 0.0, 0.15)
    ev(48.6, "bomb release clunk", clank(r, 0.7), -10)
    # 19 three hits
    for k, th in enumerate(HITS3): ev(th, f"carrier hit {k + 1}", boom(r, 1.6, 4.0), -2 - k, (-0.4, 0.0, 0.4)[k], 0.35)
    ev(49.2, "fires take hold", crackle(T1[19] - 49.2 + 0.3, r, 50), -9, 0, 0.3)
    # 20 deck patch: hammer taps, hiss
    for th in HAMMER: ev(th, "hammer on plank", G.hammer_hit(r, 0.8), -9, 0.2, 0.15)
    # 21 hangar: tension creak + sparks
    ev(T0[21], "hangar sparks", crackle(T1[21] - T0[21], r, 25) * 0.6, -14, 0.2, 0.4)
    # 22 bedroom: shirt swap rustles, clothes landing, fuse sizzle, the big boom
    for tk in [56.9, 57.5, 58.2, 58.6, 58.9, 59.3, 59.7, 60.05]: ev(tk, "cloth rustle", rustle(r), -14, r.uniform(-0.5, 0.5), 0.2)
    ev(60.7, "fuses sizzle", sizzle(BOOM - 60.7, r), -15, 0, 0.1)
    ev(BOOM, "cartoon KA-BOOM", boom(r, 2.0, 3.5) * 1.2, 0, 0, 0.3)
    # 23-24 dusk: distant fire, rumble
    ev(T0[23], "distant fires", mx(crackle(T1[24] - T0[23], r, 15) * 0.5, lp(colored(ns(T1[24] - T0[23]), r, 1.2), 120) * 0.6), -14, 0, 0.4)
    ev(63.2, "Hiryu explosion (far)", lp(boom(r, 1.8, 4.0), 900), -10, 0.3, 0.6)
    # 25 kitchen: boiling, timer ticking, DING on "egg"
    ev(T0[25] - 0.1, "boiling pot", G.bubbles(DUR - T0[25] + 0.2, r, 70, 300, 1800, (0.01, 0.04), np.ones(ns(DUR - T0[25] + 0.2))), -12, 0, 0.15)
    ev(T0[25], "timer ticking", ticks(DING - T0[25], r), -14, 0.3, 0.1)
    ev(DING, "timer DING", ding(r), -4, 0.3, 0.2)

def render_sfx():
    build_sfx()
    dry = np.zeros((2, N)); wet = np.zeros((2, N))
    for t, name, x, db, p, send in EV:
        x = np.asarray(x, np.float64)
        y = pan(x, p) if x.ndim == 1 else x
        y = y * dbg(db)
        i = ns(max(0.0, t))
        m = min(N - i, y.shape[1])
        if m <= 0: continue
        dry[:, i:i + m] += y[:, :m]; wet[:, i:i + m] += y[:, :m] * send
    ir = make_ir(1.1, 7, hf=0.6)
    return dry + convolve_st(wet, ir)[:, :N]

# ---------------------------------------------------------------- music (original)
Q = 0.5  # quarter note at 120 bpm
M = I.m2f
class Score:
    def __init__(self): self.dry = np.zeros((2, N)); self.wet = np.zeros((2, N))
    def add(self, x, t, p=0.0, g=1.0, send=0.18):
        if t >= DUR: return
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * g
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        self.dry[:, i:i + m] += y[:, :m]; self.wet[:, i:i + m] += y[:, :m] * send

def roll(S, t0, t1, v0, v1, r, g=0.5):
    for tk, vel in I.snare_roll(t0, t1, v0, v1, r): S.add(I.snare(vel, r, 0.25, buzz=True), tk, 0, g)

DM = [62, 65, 69]; BB = [58, 62, 65]; GM = [55, 58, 62]; A7 = [57, 61, 64, 67]; C = [60, 64, 67]; F = [53, 57, 60]
def compose():
    S, r = Score(), rng(7)
    # A hook (0-5.5): timpani roll, stabs on "three" / "five minutes", tuba pulse
    S.add(I.timpani(M(38), 0.6, r, 2.5), 0.0, 0, 1.0)
    for k in range(10): S.add(I.timpani(M(38), 0.25 + 0.05 * k, r, 0.6), 0.05 + k * 0.08, 0, 0.8)
    for tk in [0.68, 1.92, 2.26]: S.add(sum(I.brass(M(n), 0.32, 0.8, r, "stab") for n in [50] + DM), tk, 0, 0.5)
    for k in range(10): S.add(I.brass(M(38 if k % 2 == 0 else 45), Q * 0.45, 0.55, r, "tuba"), 2.89 + k * 0.25, 0, 0.6)
    S.add(I.cymbal(0.7, r, 2.4), 5.5, 0, 0.6)
    # B (5.5-17.2): sneaky march: pizzicato bass, glock motif; music box for the codebreakers
    motif = [74, 77, 81, 79, 77, 76, 74, None]
    t = 5.5
    while t < 17.1:
        bar = int((t - 5.5) / (4 * Q))
        root = [50, 50, 46, 45][bar % 4]
        for b in range(4):
            tb = t + b * Q
            if tb >= 17.1: break
            S.add(I.pluck(M(root - 12 if b % 2 == 0 else root - 5), 0.7, r, 0.5, 0.4), tb, -0.2, 0.9)
            S.add(I.brush(0.35, r, 0.25), tb + Q / 2, 0.3, 0.6)
        for k, n in enumerate(motif):
            if n is None: continue
            tn = t + k * Q / 2
            if tn >= 17.1: break
            inst = I.musicbox if 11.07 <= tn < 12.97 else I.glock
            S.add(inst(M(n - (0 if bar % 2 == 0 else 2)), 0.45, r, 1.0), tn, 0.25, 0.55)
        t += 4 * Q
    # C (17.2-32.3): tension: eighth-note tuba ostinato, rising horn line, snare build; stab on "spots"
    t = 17.2
    while t < 32.2:
        speed = 0.25 if t < 28.2 else 0.18
        S.add(I.brass(M(38 + (1 if int((t - 17.2) / 4) % 2 else 0)), speed * 0.7, 0.5, r, "tuba"), t, -0.1, 0.55)
        t += speed
    for k, n in enumerate([50, 51, 53, 55, 56, 58, 60, 62]):
        S.add(I.brass(M(n), 1.7, 0.45, r, "horn"), 17.2 + k * 1.9, 0.2, 0.35)
    roll(S, 26.0, 27.0, 0.15, 0.6, r, 0.5)
    S.add(sum(I.brass(M(n), 0.5, 0.95, r, "stab") for n in [51, 54, 58, 63]), 27.0, 0, 0.6)
    S.add(I.timpani(M(39), 0.9, r, 2.0), 27.0, 0, 0.9)
    roll(S, 30.0, 32.3, 0.2, 0.8, r, 0.5)
    # D (32.3-39.5): action
    for k in range(int((39.4 - 32.3) / (Q / 2))):
        tk = 32.3 + k * Q / 2
        S.add(I.snare(0.45 + 0.25 * (k % 4 == 0), r, 0.2), tk, 0.1, 0.45)
        if k % 4 == 0: S.add(I.timpani(M(38 if (k // 8) % 2 == 0 else 41), 0.7, r, 0.9), tk, 0, 0.7)
    for tk, ch in [(32.3, DM), (33.3, BB), (34.36, [52, 55, 58, 61]), (35.3, A7), (36.39, F), (37.4, C), (38.4, BB)]:
        S.add(sum(I.brass(M(n), 0.45, 0.8, r, "stab") for n in ch), tk, 0, 0.45)
    # E (39.5-42.4): empty sky: thin high pad
    S.add(I.pad([M(69), M(74), M(76)], 2.9, 0.4, r, 0.5, 0.8, 1500), 39.5, 0, 0.6, 0.4)
    # F (42.4-47.5): suspense: pad + accelerating timpani heartbeat + roll
    S.add(I.pad([M(50), M(57), M(62), M(65)], 5.2, 0.45, r, 0.8, 0.5, 900), 42.4, 0, 0.6, 0.35)
    tk, gap = 42.6, 0.62
    while tk < 47.3: S.add(I.timpani(M(38), 0.6, r, 0.8), tk, 0, 0.7); tk += gap; gap = max(0.2, gap * 0.9)
    roll(S, 46.0, 47.5, 0.2, 0.9, r, 0.55)
    # G (47.5-51.4): stabs with the hits
    for tk in HITS3: S.add(sum(I.brass(M(n), 0.6, 1.0, r, "stab") for n in [50, 53, 57, 62]), tk, 0, 0.5); S.add(I.cymbal(0.8, r, 2.0), tk, 0, 0.45)
    # H (51.4-61.4): comic oompah in F for the analogy, stops dead before the boom
    t = 51.45
    while t < 61.2:
        bar = int((t - 51.45) / (4 * Q))
        ch = [F, C, F, [55, 58, 62, 64]][bar % 4]
        for b in range(4):
            tb = t + b * Q
            if tb >= 61.2: break
            if b % 2 == 0: S.add(I.brass(M(ch[0] - 12 if b == 0 else ch[2] - 12), Q * 0.6, 0.55, r, "tuba"), tb, -0.2, 0.6)
            else: S.add(sum(I.brass(M(n), Q * 0.35, 0.4, r, "horn") for n in ch), tb, 0.2, 0.25)
        tune = [72, 74, 76, 77, 76, 74, 72, None]
        for k, n in enumerate(tune):
            if n is not None and t + k * Q / 2 < 60.6: S.add(I.glock(M(n + (0 if bar % 2 == 0 else -1)), 0.4, r, 0.8), t + k * Q / 2, 0.3, 0.45)
        t += 4 * Q
    for k, n in enumerate(range(60, 72)): S.add(I.brass(M(n), 0.07, 0.5, r, "horn"), 60.72 + k * 0.058, 0.1, 0.3)  # rising nervous run into the boom
    # I (62.4-71.5): somber chorale, thinning to a music box line, ends under the ding
    for tk, ch, d in [(62.45, DM, 2.0), (64.45, BB, 2.0), (66.45, GM, 1.6), (68.05, A7, 1.9)]:
        S.add(I.pad([M(n - 12) for n in ch] + [M(ch[0])], d + 0.6, 0.5, r, 0.4, 0.8, 800), tk, 0, 0.75, 0.35)
        S.add(sum(I.brass(M(n), d * 0.9, 0.4, r, "soft") for n in ch), tk, 0, 0.35, 0.35)
    for k, n in enumerate([74, 72, 70, 69, 67, 65, 64, 62]):
        S.add(I.musicbox(M(n), 0.45, r, 1.2), 69.9 + k * 0.155, 0.2, 0.5, 0.4)
    ir = make_ir(1.6, 3, hf=0.5)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- mix
def limiter(x, ceil_db=-1.2, look=0.005, rel=0.08):
    c = dbg(ceil_db); a = np.abs(st(x)).max(0)
    k = ns(look)
    peak = np.maximum.accumulate(np.r_[a[k:], np.zeros(k)][::-1].reshape(-1))[::-1] if False else a
    from scipy.ndimage import maximum_filter1d
    pk = maximum_filter1d(np.r_[a[k:], np.zeros(k)], 2 * k + 1)
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    al = np.exp(-1 / (rel * SR)); out = np.empty_like(g); cur = 1.0
    for i in range(0, len(g), 64):
        tgt = g[i:i + 64].min()
        cur = tgt if tgt < cur else cur * al ** 64 + tgt * (1 - al ** 64)
        out[i:i + 64] = cur
    return st(x) * out

def main():
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice_fast.wav"))
    assert sr == SR, sr
    voice = np.zeros((2, N)); vm = v.mean(0)[:N]; voice[:, :len(vm)] = vm
    Lv = integrated(voice)
    print("voice LUFS", round(Lv, 2))
    words = json.load(open(os.path.join(ROOT, "voice", "words.json")))
    key = np.zeros(N)
    for w in words: key[ns(max(0, w["s"] - 0.08)):ns(w["e"] + 0.12)] = 1
    from scipy.ndimage import uniform_filter1d
    duck = dbg(-3.0 * np.clip(uniform_filter1d(key, ns(0.12)), 0, 1))
    music = compose()
    music *= dbg((Lv - 11.5) - integrated(music))           # bed 11.5 LU under the voice ...
    music *= dbg(3.0)                                         # ... then the standard +3 dB
    music *= duck
    sfx = render_sfx()
    sfx *= dbg(Lv - momentary_max(sfx))                      # loudest SFX moment level with the voice.s loudest ...
    sfx *= dbg(momentary_max(voice) - Lv)
    sfx *= dbg(-6.0)                                          # ... then the standard -6 dB
    mix = voice + music + sfx
    g = dbg(-15.0 - integrated(mix))
    out = limiter(mix * g, -1.2)
    n_fade = ns(0.4); out[:, -n_fade:] *= np.linspace(1, 0, n_fade) ** 2
    write_wav(os.path.join(HERE, "mix.wav"), out)
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# Midway short: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
