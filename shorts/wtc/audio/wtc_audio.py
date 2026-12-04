# Sound for "The Day New York Walked Home": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and
# an ORIGINAL score (our own slow theme in D minor / F major, no existing tune) for piano and strings: a gentle piano in
# F for 1973 and the wire-walker (a music box over it), thinning to one held note on the clear morning; the music stops
# for each impact (the boom speaks alone), then a low string drone, a timpani under the second impact and a trembling
# high violin over the store window; a slow piano ostinato for the stairs, one low cello note under the collapse, solo
# piano for the firefighters (with three slow bell tolls), the theme on strings over the ostinato for the walk home and
# the boatlift, warm F major with music box and pizzicato for Gander, a high solo piano for the pear tree, and the full
# theme in F on strings and piano for the Memorial and One World Trade Center, resolving on "born".
# SFX: footsteps on the walkers' actual footfalls (picture timeline), the city, the jet passing over and the two jets
# heard along their real paths (distance and Doppler from story.ts), two distant booms, sirens, the stairwell alarm,
# the dust, the bridge planks, ferry and tug horns, the airfield, Gander's birds, the cart in the yard, the falls.
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/wtc/scripts/export_timeline.sh first) python3 wtc_audio.py
import os, sys, json
import numpy as np
from scipy.ndimage import uniform_filter1d, maximum_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, make_ir, convolve_st,
                 integrated, momentary_max, true_peak, read_wav, write_wav, dbg, lra)
import instruments as I
import sfx_gen as G

ROOT = os.path.dirname(HERE)
TL = json.load(open(os.path.join(ROOT, '..', '..', 'hyperframes-video', 'wtc', 'assets', 'data', 'timeline.json')))
FPS, TOTAL, SENT = TL['fps'], TL['total'], TL['sentences']
DUR = TOTAL / FPS
N = ns(DUR)
SH = {s['id']: s for s in TL['shots']}
T0 = lambda i: SH[i]['a'] / FPS
T1 = lambda i: SH[i]['b'] / FPS
SP0 = lambda i: SH[i]['span'][0] / FPS
SP1 = lambda i: SH[i]['span'][1] / FPS
s_ = lambda i: SENT[i]['s']
e_ = lambda i: SENT[i]['e']
WORDS = json.load(open(os.path.join(ROOT, 'voice', 'words.json')))
def wt(i, w, n=0):
    for x in WORDS:
        if x['sent'] == i and x['w'] == w:
            if n == 0: return x['s']
            n -= 1
    raise KeyError((i, w))
def we(i, w, n=0):
    for x in WORDS:
        if x['sent'] == i and x['w'] == w:
            if n == 0: return x['e']
            n -= 1
    raise KeyError((i, w))
m2f = I.m2f
# picture events (story.ts): the impacts, the walkers' stops
T_IMPACT1 = wt(3, "crashed") + 0.15
T_IMPACT2 = wt(4, "hit") + 0.12

# ---------------------------------------------------------------- instruments of our own
_PCACHE = {}
def piano(f, vel=0.6, r=None, dur=None):
    """a piano note: inharmonic partials, two detuned strings each, a prompt and an after-sound decay, hammer thump"""
    dur = dur or float(np.clip(2.6 * (262 / f) ** 0.45 + 0.5, 1.2, 5.0))
    key = (round(f, 2), round(vel, 2), round(dur, 2))
    if key in _PCACHE: return _PCACHE[key]
    r = rng(int(f * 10) % 9973)
    t = tt(dur); y = np.zeros(len(t)); Bi = 0.0004 * (f / 262) ** 0.5
    for k in range(1, 14):
        fk = f * k * np.sqrt(1 + Bi * k * k)
        if fk > 9000: break
        a = (1 / k ** 1.15) * vel ** (0.25 + 0.1 * k)
        tau = float(np.clip(2.6 * (262 / f) ** 0.6 / (1 + 0.4 * (k - 1)), 0.05, 7.0))
        env = 0.65 * np.exp(-t / (tau * 0.22)) + 0.35 * np.exp(-t / tau)
        y += a * env * (np.sin(TAU * fk * t + r.uniform(0, TAU)) + np.sin(TAU * fk * 1.0007 * t + r.uniform(0, TAU))) * 0.5
    y += lp(r.standard_normal(len(t)), 2200) * np.exp(-t / 0.004) * 0.05 * vel
    y = lp(y, 1400 + 5200 * vel) * vel
    out = fades(y, 0.002, 0.08)
    _PCACHE[key] = out
    return out

def bowed(f, dur, vel=0.5, r=None, vib=5.2, warm=2600, att=0.3, rel=0.6):
    """a bowed string line voice: a soft saw with delayed vibrato and bow noise, slow attack and release"""
    r = r or rng(0)
    n = ns(dur + rel); t = np.arange(n) / SR
    depth = 0.004 * np.clip((t - 0.25) / 0.4, 0, 1)
    ph = phase(f * (1 + depth * np.sin(TAU * vib * t + r.uniform(0, TAU))))
    K = max(1, int(min(24, 6000 / f))); y = np.zeros(n)
    for k in range(1, K + 1): y += (1 / k) / (1 + (k * f / warm) ** 2) * np.sin(k * ph)
    y += bp(r.standard_normal(n), 2000, 6000) * 0.015
    env = np.ones(n); a = ns(att); env[:a] = np.linspace(0, 1, a) ** 1.5; d = ns(dur); env[d:] *= np.linspace(1, 0, n - d) ** 2
    return y * env * vel

def cello(f, dur, vel=0.5, r=None): return lp(bowed(f, dur, vel, r, vib=4.6, warm=900, att=0.6, rel=0.9), 1600)

# ---------------------------------------------------------------- score
class Score:
    def __init__(self): self.dry = np.zeros((2, N)); self.wet = np.zeros((2, N))
    def add(self, x, t, p=0.0, g=1.0, send=0.25):
        if t >= DUR or t < -1: return
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * g
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m > 0: self.dry[:, i:i + m] += y[:, :m]; self.wet[:, i:i + m] += y[:, :m] * send

BEAT = 60 / 66           # 66 bpm
E8 = BEAT / 2
BAR = 4 * BEAT
# our own theme (D minor), and the same contour in F major; (midi, beats)
THEME_M = [(62, 1), (65, 1), (69, 1.5), (67, 0.5), (65, 1), (64, 1), (62, 2), (60, 1), (62, 1), (65, 1.5), (64, 0.5), (62, 1), (57, 1), (62, 3)]
THEME_P = [(65, 1), (69, 1), (72, 1.5), (70, 0.5), (69, 1), (67, 1), (65, 2), (64, 1), (65, 1), (69, 1.5), (67, 0.5), (65, 1), (60, 1), (65, 3)]
CH_M = [[50, 57, 62, 65], [46, 53, 58, 62], [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [43, 50, 55, 58], [46, 53, 58, 62], [45, 52, 57, 61]]
CH_P = [[53, 60, 65, 69], [52, 55, 60, 67], [50, 57, 62, 65], [46, 53, 58, 62], [53, 60, 65, 69], [48, 55, 60, 64], [46, 53, 58, 62], [48, 55, 60, 64]]

def arp(S, t0, t1, chords, g=0.4, pat=(0, 1, 2, 3, 2, 1, 2, 3), up=12, bass=True, vel=0.5, p=0.0, start=0):
    """the piano ostinato: broken chords in eighths, a bass note on each bar"""
    t, k = t0, 0
    while t < t1 - 0.05:
        bar = int((t - t0) // BAR) + start; c = chords[bar % len(chords)]
        if bass and k % 8 == 0: S.add(piano(m2f(c[0] - 12), vel * 0.9), t, -0.25 + p, g)
        n = c[1:][pat[k % len(pat)] % 3] + up if pat[k % len(pat)] > 0 else c[0] + up
        S.add(piano(m2f(n), vel * (0.85 if k % 2 else 1.0)), t, 0.2 + p, g * 0.75)
        t += E8; k += 1

def melody(S, t0, t1, theme, voice="piano", g=0.4, tr=0, speed=1.0, p=0.1, start=0, r=None):
    t, k = t0, start
    while t < t1 - 0.1:
        n, b = theme[k % len(theme)]; d = min(b * BEAT * speed, t1 - t)
        if voice == "piano": S.add(piano(m2f(n + tr), 0.55), t, p, g)
        elif voice == "violin": S.add(bowed(m2f(n + tr), d * 0.95, 0.5, r), t, p, g)
        elif voice == "box": S.add(I.musicbox(m2f(n + tr + 12), 0.5, r, 1.6), t, p, g * 0.6)
        elif voice == "glock": S.add(I.glock(m2f(n + tr + 12), 0.45, r, 1.4), t, p, g * 0.55)
        t += b * BEAT * speed; k += 1

def strings(S, t0, t1, chords, g=0.3, r=None, warm=1100, start=0, bar=BAR):
    """a string pad following the chords (one pad per bar, overlapping releases)"""
    t, k = t0, start
    while t < t1 - 0.1:
        d = min(bar, t1 - t)
        S.add(I.pad([m2f(n) for n in chords[k % len(chords)]], d + 0.15, 0.4, r, 0.9 if t == t0 else 0.35, 1.2, warm, 6), t, 0, g, 0.35)
        t += bar; k += 1

def compose():
    S, r = Score(), rng(2001)
    # A 1973-74, the morning: a gentle piano in F; strings from the wire-walker; a music box line over him
    tA, tB = 0.05, s_(2) - 0.1
    arp(S, tA, tB, CH_P, g=0.42, vel=0.42)
    strings(S, s_(1) - 0.2, tB, CH_P, g=0.18, r=r, start=1)
    melody(S, s_(1) + 0.3, s_(2) - 0.3, THEME_P, "box", g=0.5, speed=0.75, r=r)
    # the clear morning: the piano thins to a single line and one held note before the first impact
    t, k = tB, 0
    while t < T_IMPACT1 - 2.2:
        S.add(piano(m2f([65, 69, 72, 69][k % 4]), 0.36), t, 0.15, 0.36); t += BEAT; k += 1
    S.add(piano(m2f(62), 0.32, dur=3.0), T_IMPACT1 - 2.0, 0.1, 0.3)
    S.add(cello(m2f(38), T_IMPACT1 - 1.4 - (T_IMPACT1 - 2.6), 0.3, r), T_IMPACT1 - 2.6, 0, 0.25)
    # B the impacts: silence for the boom, then a low string drone (D, A), a timpani under the second impact
    tb = T_IMPACT1 + 1.4
    S.add(cello(m2f(38), s_(6) - tb + 0.3, 0.42, r), tb, -0.1, 0.28, 0.4)
    S.add(cello(m2f(45), s_(6) - tb - 0.6, 0.32, r), tb + 0.9, 0.15, 0.22, 0.4)
    S.add(I.timpani(m2f(38), 0.7, r, 3.0), T_IMPACT2 + 0.25, 0, 0.3)
    S.add(I.pad([m2f(50), m2f(57), m2f(62), m2f(65)], s_(6) - T_IMPACT2 - 0.6, 0.35, r, 1.4, 1.4, 900, 6), T_IMPACT2 + 1.0, 0, 0.18, 0.4)
    # the store window: a trembling high violin over the pad
    trem = lambda tt_: 0.8 + 0.2 * np.sin(TAU * 6.5 * tt_)
    S.add(I.pad([m2f(50), m2f(57), m2f(62)], s_(6) - s_(5) + 0.4, 0.3, r, 0.8, 1.0, 800, 6, trem=trem), s_(5) - 0.1, 0, 0.2, 0.4)
    S.add(bowed(m2f(81), s_(6) - s_(5) - 0.3, 0.32, r, vib=6.2), s_(5) + 0.2, 0.2, 0.2, 0.4)
    # C the stairs: a slow D minor piano ostinato, steady as steps, strings underneath
    tC0, tC1 = s_(6) - 0.15, s_(8) - 0.3
    arp(S, tC0, tC1, CH_M, g=0.42, vel=0.4, pat=(0, 2, 1, 2, 3, 2, 1, 2))
    strings(S, tC0, tC1, CH_M, g=0.16, r=r, warm=800)
    S.add(cello(m2f(38), tC1 - tC0, 0.3, r), tC0, -0.1, 0.25)
    # D the collapse: one low cello note and a faint high harmonic under the rumble
    S.add(cello(m2f(38), s_(9) - s_(8) + 0.4, 0.45, r), s_(8) - 0.25, 0, 0.42, 0.45)
    S.add(bowed(m2f(86), s_(9) - s_(8) - 0.5, 0.12, r, vib=4.0, warm=4000), s_(8) + 0.6, 0.3, 0.12, 0.5)
    # E the firefighters: solo piano, the theme slowly, sparse chords
    tE0, tE1 = s_(9) - 0.1, s_(10) - 0.2
    melody(S, tE0 + 0.2, tE1, THEME_M, "piano", g=0.45, speed=0.8, p=0.1)
    t, k = tE0, 0
    while t < tE1 - 0.3:
        c = CH_M[k % len(CH_M)]; S.add(piano(m2f(c[0] - 12), 0.36), t, -0.25, 0.4); S.add(piano(m2f(c[1]), 0.28), t + 0.05, -0.1, 0.3); t += BAR * 0.8; k += 1
    # F the walk home, the boatlift: the ostinato returns, the theme on strings over it; warming to F at "Dunkirk"
    tF0, tF1 = s_(10) - 0.15, s_(12) - 0.2
    arp(S, tF0, tF1, CH_M, g=0.38, vel=0.42)
    strings(S, tF0, tF1, CH_M, g=0.2, r=r)
    melody(S, tF0 + BAR * 0.5, wt(11, "dunkirk") - 0.2, THEME_M, "violin", g=0.32, r=r, p=0.15)
    td = wt(11, "dunkirk")
    S.add(I.pad([m2f(n) for n in [53, 60, 65, 69, 72]], tF1 - td + 0.6, 0.4, r, 0.5, 1.2, 1400, 6), td, 0, 0.3, 0.4)
    S.add(bowed(m2f(77), tF1 - td + 0.2, 0.45, r), td, 0.15, 0.3, 0.4)
    # G every plane had to land; Gander: warm F major, music box and pizzicato, the ostinato lighter
    tG0, tG1 = s_(12) - 0.15, s_(14) - 0.15
    arp(S, tG0, tG1, CH_P, g=0.36, vel=0.4)
    strings(S, tG0, tG1, CH_P, g=0.18, r=r, warm=1300)
    melody(S, s_(13) - 0.1, tG1, THEME_P, "box", g=0.5, speed=0.7, r=r)
    t, k = s_(13), 0
    while t < tG1 - 0.2:
        S.add(I.pluck(m2f(CH_P[int((t - tG0) // BAR) % 8][0] - 12 + (7 if k % 2 else 0)), 0.5, r, 0.6, 0.4), t, -0.2, 0.35); t += BEAT; k += 1
    # H the pear tree: a high solo piano, the theme's opening in F, soft
    tH0, tH1 = s_(14) - 0.1, s_(15) - 0.2
    melody(S, tH0 + 0.15, tH1, THEME_P, "piano", g=0.42, tr=12, speed=0.75, p=0.2)
    S.add(piano(m2f(41), 0.32, dur=4.0), tH0, -0.2, 0.35)
    # I the Memorial and One World Trade Center: the full theme in F on strings and piano, resolving on "born"
    tI0 = s_(15) - 0.15; tborn = wt(16, "born")
    arp(S, tI0, tborn, CH_P, g=0.36, vel=0.44)
    strings(S, tI0, tborn, CH_P, g=0.24, r=r, warm=1400)
    melody(S, tI0 + 0.2, tborn - 0.1, THEME_P, "violin", g=0.34, r=r, p=0.15, speed=1.0)
    melody(S, tI0 + 0.2 + BAR * 2, tborn - 0.1, THEME_P, "piano", g=0.26, tr=12, speed=1.0, p=-0.15, start=8)
    tz = tborn - 0.05
    S.add(I.pad([m2f(n) for n in [41, 53, 60, 65, 69, 72]], DUR - tz, 0.45, r, 0.4, 0.8, 1500, 6), tz, 0, 0.36, 0.45)
    for k, n in enumerate([41, 53, 60, 65, 69, 72, 77]): S.add(piano(m2f(n), 0.5, dur=4.5), tz + 0.04 * k, -0.3 + 0.1 * k, 0.32)
    S.add(bowed(m2f(77), DUR - tz - 0.3, 0.45, r), tz, 0.15, 0.3, 0.45)
    S.add(I.cymbal(0.25, r, 2.5, 1.3), tz - 0.6, 0, 0.2, 0.4)
    ir = make_ir(2.4, 5, hf=0.5)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def foot(kind, r):
    if kind == "concrete": return hp(G.stroll_step(r, 0.3), 200) * 0.8
    if kind == "asphalt": return lp(hp(G.stroll_step(r, 0.5), 150), 5000) * 0.75
    if kind == "stair": return hp(G.stroll_step(r, 0.15), 220) * 0.75
    if kind == "boot": return lp(hp(G.stroll_step(r, 0.25), 120), 3500) * 1.0
    if kind == "dust": return lp(G.stroll_step(r, 0.7), 1400) * 0.7
    if kind == "plank": return lp(G.boot(r, 0.55), 3200) * 0.8
    if kind == "gravel":
        n = ns(0.3); y = lp(G.stroll_step(r, 0.9), 2500) * 0.55
        y[:n] += bp(r.standard_normal(n), 1800, 7000) * np.exp(-tt(0.3) / 0.035) * 0.22
        return y
    return G.stroll_step(r, 0.5)

def steps(i, kind, db, p=0.0, r=None, extra=0):
    """the lead walker's footfalls (phase 0 / 0.5 of a 1 Hz cycle) while moving and on screen; extra = followers"""
    r = r or rng(100 + i)
    w = TL['walks'][str(i)]
    off = TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + w['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, SP0(i) + w['delay'] + (w['stop'] / w['v'] if w['stop'] else 1e9))
    k = int(np.floor((a + off) * 2))
    while True:
        t = k * 0.5 - off; k += 1
        if t >= b: break
        if t < a: continue
        ev(t, f"step {kind}", foot(kind, r), db, p + (0.08 if k % 2 else -0.08))
        for j in range(extra): ev(t + r.uniform(0.06, 0.4), f"steps {kind}", foot(kind, r), db - 6 - 1.2 * j, r.uniform(-0.5, 0.5))

def traffic(dur, r, lvl=1.0):
    n = ns(dur); y = np.zeros(n); t = r.uniform(0, 1.0)
    while t < dur - 0.5:
        L = r.uniform(2.0, 3.5); m = min(n - ns(t), ns(L)); env = np.sin(np.pi * np.arange(m) / max(1, m)) ** 2
        y[ns(t):ns(t) + m] += lp(colored(m, r, 1.0), r.uniform(500, 900)) * env * 0.35
        t += r.uniform(0.8, 1.8)
    return fades((y + G.babble(dur, r, 140, 1.0, 3.0, 0.3) * 0.15) * lvl, 0.3, 0.3)
def horn(r, f1=400.0, f2=500.0, dur=0.4):
    t = tt(dur); y = np.sign(np.sin(TAU * f1 * t)) * 0.3 + np.sign(np.sin(TAU * f2 * t)) * 0.3
    return fades(bp(y, 300, 3000) * 0.45, 0.01, 0.06)
def wind(dur, r, lvl=1.0, gust=0.35, bright=900): return G.breeze(dur, r, lvl, gust, bright)
def murmur(dur, r, voices=5, lvl=1.0):
    y = np.zeros(ns(dur))
    for k in range(voices): y += G.babble(dur, r, r.uniform(100, 220), r.uniform(0.9, 1.2), r.uniform(3.0, 4.5), r.uniform(0.3, 0.6)) * r.uniform(0.6, 1.0)
    return fades(y / np.sqrt(voices) * lvl, 0.4, 0.4)
def whoosh(r, dur=0.5): return G.whoosh(dur, r, 0.25, 300, 1600, 0.7, 0.3, 0.15)

def flight_path(hit, d, v, climb, tI, cam_fn, t0, t1):
    """distance and radial speed of a plane (story.ts planeAt) from a camera path, sampled at 200 Hz"""
    ts = np.arange(t0, t1, 1 / 200.0)
    dd = np.array([(tI - t) * v for t in ts])
    P = np.stack([hit[0] - d[0] * dd, hit[1] + climb * dd, hit[2] - d[2] * dd], 1)
    C = np.array([cam_fn(t) for t in ts])
    dist = np.linalg.norm(P - C, axis=1)
    vr = np.gradient(dist, 1 / 200.0)
    return ts, dist, vr
def jet(ts, dist, vr, r, ref=400.0, stop=None):
    """an airliner heard along its path: a broadband roar (highs fading with distance) and the fan whine, Doppler-shifted"""
    t0, t1 = ts[0], (stop if stop is not None else ts[-1]); n = ns(t1 - t0); tq = t0 + np.arange(n) / SR
    d = np.interp(tq, ts, dist); v = np.interp(tq, ts, vr)
    amp = np.clip(ref / np.maximum(d, 60), 0, 3); hi = np.exp(-d / 900)
    lo_n = lp(colored(n, r, 1.0), 700); hi_n = bp(colored(n, r, 0.5), 900, 5000)
    dop = 343 / (343 + v)
    whine = np.sin(phase(2300 * dop)) * 0.25 + np.sin(phase(3450 * dop)) * 0.1 + np.sin(phase(160 * dop)) * 0.25
    y = (lo_n * 0.8 + hi_n * 0.5 * hi + whine * (0.3 + 0.7 * hi)) * amp
    return fades(y * 0.35, 0.3, 0.05)
def boom(r, dur=4.0, far=1.0):
    """a distant impact: a low thump, a dull burst, a long rolling rumble (highs gone with distance)"""
    t = tt(dur); n = len(t)
    thump = np.sin(phase(52 * (1 + 1.1 * np.exp(-t / 0.05)))) * np.exp(-t / 0.4)
    burst = lp(r.standard_normal(n), 700) * np.exp(-t / 0.15) * 0.7
    rumble = lp(colored(n, r, 2.0), 170) * (1 - np.exp(-t / 0.08)) * np.exp(-t / 1.3) * 1.6
    crack = bp(r.standard_normal(n), 500, 2200) * np.exp(-t / 0.35) * (0.5 + 0.5 * smooth_noise(n, r, 12)) * 0.25
    y = lp(thump + burst + rumble + crack, 1800 / far)
    return fades(y / np.abs(y).max(), 0.004, 0.4)
def collapse(r, dur=6.0):
    """the towers coming down, far behind: a deep rumble swelling and rolling away, a roar of dust"""
    t = tt(dur); n = len(t)
    env = np.clip(t / 1.2, 0, 1) ** 1.5 * np.exp(-np.maximum(0, t - 1.6) / 1.8)
    y = lp(colored(n, r, 2.0), 140) * 1.8 + lp(colored(n, r, 1.0), 600) * 0.6 * (0.6 + 0.4 * smooth_noise(n, r, 6))
    return fades(y * env / 2.0, 0.05, 0.5)
def siren(dur, r, lo=650.0, hi=1400.0, rate=0.2, far=1.0):
    t = np.arange(ns(dur)) / SR; f = lo + (hi - lo) * (0.5 - 0.5 * np.cos(TAU * rate * t + r.uniform(0, TAU)))
    ph = phase(f); y = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return fades(lp(bp(y, 400, 3500), 2200 / far) * 0.4, 0.6, 0.6)
def alarm(dur, r, f=520.0):
    """a building alarm horn far up the stairwell, in the three-pulse pattern"""
    t = np.arange(ns(dur)) / SR; tc = t % 4.0
    gate = ((tc < 0.5) | ((tc > 1.0) & (tc < 1.5)) | ((tc > 2.0) & (tc < 2.5))).astype(float)
    gate = uniform_filter1d(gate, ns(0.01))
    y = np.sign(np.sin(TAU * f * t)) * 0.3 + np.sin(TAU * 2 * f * t) * 0.2
    return fades(lp(y, 1500) * gate * 0.5, 0.05, 0.1)
def radio(r):
    """a firefighter's radio: a squelch burst and a crackle of a far voice"""
    n = ns(0.9); y = np.zeros(n)
    b = bp(r.standard_normal(ns(0.12)), 900, 3200) * 0.5; y[:len(b)] += b
    v = bp(G.babble(0.6, r, 150, 1.0, 5.0, 0.9), 500, 2800) * 1.4; y[ns(0.15):ns(0.15) + len(v)] += v[:n - ns(0.15)]
    return fades(y, 0.005, 0.05)
def bell(r, f=420.0, dur=6.0):
    modes = [(f * k, a, tau) for k, a, tau in [(0.5, 0.45, 4.5), (1.0, 1.0, 3.5), (1.19, 0.5, 2.5), (1.5, 0.35, 2.0), (2.0, 0.4, 1.6), (2.52, 0.2, 1.1), (3.0, 0.15, 0.8), (4.1, 0.08, 0.5)]]
    y = modal(dur, modes, r)
    return fades(y / np.abs(y).max() * 0.6, 0.002, 0.3)
def shiphorn(r, f=72.0, dur=1.8):
    t = np.arange(ns(dur)) / SR; ph = phase(f * (1 + 0.003 * np.sin(TAU * 5 * t)))
    y = sum(np.sin(k * ph) / k for k in range(1, 16))
    env = np.clip(t / 0.15, 0, 1) * np.clip((dur - t) / 0.4, 0, 1)
    return fades(lp(y * env, 1000) * 0.4, 0.01, 0.05)
def engine(dur, r, f=34.0, lvl=1.0):
    n = ns(dur); t = np.arange(n) / SR
    y = lp(np.sign(np.sin(TAU * f * t + 0.3 * np.sin(TAU * 3 * t))) * 0.3 + colored(n, r, 1.0) * 0.4, 500)
    return fades(y * lvl, 0.2, 0.3)
def spooldown(r, dur=4.0):
    t = np.arange(ns(dur)) / SR; f = 800 + 2400 * np.exp(-t / 1.4)
    y = np.sin(phase(f)) * 0.3 + bp(colored(len(t), r, 0.5), 600, 3000) * 0.5 * np.exp(-t / 2.0)
    return fades(y * np.exp(-t / 2.2), 0.05, 0.3)
def tv_voice(dur, r): return fades(lp(bp(G.babble(dur, r, 125, 1.0, 4.4, 0.85), 300, 3400), 2400) * 1.2, 0.2, 0.2)
def falls(dur, r):
    n = ns(dur); y = hp(lp(colored(n, r, 1.0), 3500), 120) * (0.85 + 0.15 * smooth_noise(n, r, 3))
    return fades(y * 0.5, 0.5, 0.5)
def cart(dur, r):
    n = ns(dur); y = lp(colored(n, r, 1.5), 400) * 0.5 + G.rattle(dur, r, 26.0, heavy=True) * 0.35
    return fades(y, 0.2, 0.3)

def build_sfx():
    r = rng(911)
    for i in (3, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17): ev(T0(i) - 0.25, "transition", whoosh(r), -24, 0)
    # 1-2 1973-74: the street, a horn; feet on the pavement; a murmur and gasps as they look up at the wire
    ev(0, "street 1973", traffic(T1(2) + 0.3, r), -14, 0)
    ev(1.2, "car horn", horn(r, 350, 440), -20, -0.4)
    steps(1, "concrete", -6, extra=1)
    steps(2, "asphalt", -6, extra=2)
    w2 = TL['walks']['2']; tstop2 = SP0(2) + w2['stop'] / w2['v']
    ev(tstop2 + 0.2, "crowd looks up", murmur(T1(2) - tstop2 + 0.2, r, 4), -17, 0)
    ev(T0(2), "high wind", wind(T1(2) - T0(2) + 0.3, r, 0.5, 0.3, 700), -20, 0)
    # 3 the clear morning: traffic, the commuter's shoes; the jet passes over from behind the camera toward the towers
    ev(T0(3), "street 2001", traffic(T1(4) - T0(3) + 0.3, r), -14, 0)
    steps(3, "concrete", -6)
    WS = (-10.0, 0.0, -1500.0)
    hit1 = (WS[0] + 36, 355.0, WS[2] + 66 + 31.7); d1 = np.array([0.04, 0, -1]) / np.hypot(0.04, 1)
    cam3 = lambda t: (-14.7, 1.1, 7.5 + 1.25 * max(0.0, t - SP0(3)))
    ts, dist, vr = flight_path(hit1, d1, 200.0, 0.05, T_IMPACT1, cam3, T0(3) - 0.2, T1(3) + 0.1)
    ev(T0(3) - 0.2, "jet over", jet(ts, dist, vr, r, 420), -6, 0)
    # 4 8:46: the crosswalk, the jet receding toward the towers, the boom; gasps, a car alarm, sirens begin
    steps(4, "asphalt", -6, extra=2)
    cam4 = lambda t: (-8.0, 1.0, 391.0)
    ts, dist, vr = flight_path(hit1, d1, 200.0, 0.05, T_IMPACT1, cam4, T0(4) - 0.1, T_IMPACT1)
    ev(T0(4) - 0.1, "jet away", jet(ts, dist, vr, r, 420, T_IMPACT1), -6, 0)
    ev(T_IMPACT1 + 0.25, "impact 1 (far)", boom(r, 4.5, 1.2), -4, 0, 0.3)
    for k in range(3): ev(T_IMPACT1 + 0.45 + 0.12 * k, "gasp", G.whoa(r), -14, -0.3 + 0.3 * k)
    ev(T_IMPACT1 + 1.4, "sirens far", siren(T1(4) - T_IMPACT1, r, far=2.0), -22, 0.4)
    # 5 9:03, Brooklyn: the river, wind, sirens across the water; the second jet heard along its path; the boom
    ev(T0(5), "river", G.water_bed(T1(5) - T0(5) + 0.3, r, 0.35, 0.5), -18, 0.2)
    ev(T0(5), "harbour wind", wind(T1(5) - T0(5) + 0.3, r, 0.8, 0.35, 800), -17, 0)
    ev(T0(5), "sirens across the river", siren(T1(5) - T0(5) + 0.3, r, 600, 1300, 0.17, far=2.5), -21, 0.3)
    ev(T0(5), "murmur", murmur(T1(5) - T0(5) + 0.3, r, 4, 0.8), -20, 0)
    steps(5, "concrete", -6, extra=1)
    hit2 = (-36.0, 300.0, -66 - 31.7); d2 = np.array([0.32, 0, 1]) / np.hypot(0.32, 1)
    cam5 = lambda t: (-1505.5, 5.3, 428.6)
    ts, dist, vr = flight_path(hit2, d2, 260.0, 0.04, T_IMPACT2, cam5, T0(5) - 0.1, T_IMPACT2)
    ev(T0(5) - 0.1, "second jet", jet(ts, dist, vr, r, 900, T_IMPACT2), -6, -0.3)
    ev(T_IMPACT2 + 0.25, "impact 2 (far)", boom(r, 4.5, 1.1), -3, -0.1, 0.3)
    for k in range(4): ev(T_IMPACT2 + 0.4 + 0.1 * k, "gasp", G.whoa(r), -13, -0.4 + 0.25 * k)
    # 6 the store window: the street, the televisions through the glass, sirens; shoes on the pavement
    ev(T0(6), "street", traffic(T1(6) - T0(6) + 0.3, r, 0.7), -17, 0)
    ev(T0(6), "televisions", tv_voice(T1(6) - T0(6) + 0.3, r), -15, -0.1, 0.2)
    ev(T0(6), "sirens", siren(T1(6) - T0(6) + 0.3, r, 700, 1450, 0.23, far=1.6), -21, 0.5)
    steps(6, "concrete", -6, extra=2)
    # 7-8 the stairwell: many feet on concrete steps, echoing; the alarm far up; boots, a radio, gear
    ev(T0(7), "stair alarm", alarm(T1(8) - T0(7) + 0.3, r), -24, 0.2, 0.6)
    ev(T0(7), "stair murmur", murmur(T1(8) - T0(7) + 0.3, r, 3, 0.6), -24, 0, 0.6)
    steps(7, "stair", -5, extra=4)
    steps(8, "boot", -4, extra=3)
    for k, x in enumerate(EV):
        if x[1].startswith(("step stair", "steps stair", "step boot", "steps boot")): EV[k] = (x[0], x[1], x[2], x[3], x[4], 0.55)
    for k in range(int((T1(8) - T0(8)) / 0.5)): ev(T0(8) + 0.1 + k * 0.5 + r.uniform(0, 0.2), "gear", G.clink(r, None, 0.1, 0.6), -22, r.uniform(-0.4, 0.4), 0.5)
    ev(T0(8) + 0.6, "radio", radio(r), -18, 0.2, 0.4)
    # 9 10:28: the rumble behind them, a roar of dust and wind; muffled steps in the dust; sirens far
    ev(T0(9) - 0.3, "collapse (far)", collapse(r, T1(9) - T0(9) + 2.0), -6, 0, 0.3)
    ev(T0(9), "dust wind", wind(T1(9) - T0(9) + 0.3, r, 1.0, 0.4, 600), -15, 0)
    steps(9, "dust", -6, extra=4)
    # 10 the firehouse: quiet; three slow bell tolls; the firefighter's slow boots; the street outside
    ev(T0(10), "street outside", traffic(T1(10) - T0(10) + 0.3, r, 0.4), -24, 0, 0.4)
    for k in range(3): ev(T0(10) + 0.5 + k * 1.9, "bell toll", bell(r, 410), -14, 0.15, 0.5)
    steps(10, "boot", -7)
    # 11 the bridge: a crowd's feet on the planks, murmur, wind over the river, sirens far behind
    ev(T0(11), "bridge wind", wind(T1(11) - T0(11) + 0.3, r, 0.9, 0.35, 900), -16, 0)
    ev(T0(11), "crowd", murmur(T1(11) - T0(11) + 0.3, r, 7, 0.9), -18, 0)
    ev(T0(11), "sirens far", siren(T1(11) - T0(11) + 0.3, r, 650, 1350, 0.19, far=2.6), -24, -0.4)
    steps(11, "plank", -6, extra=6)
    # 12 the pier: water, the ferry's engines, a deep ferry horn and a tug answering; the crowd's feet
    ev(T0(12), "harbour", G.water_bed(T1(12) - T0(12) + 0.3, r, 0.5, 0.7), -16, 0.2)
    ev(T0(12), "ferry engines", engine(T1(12) - T0(12) + 0.3, r, 30, 0.8), -18, 0.4)
    ev(T0(12), "crowd", murmur(T1(12) - T0(12) + 0.3, r, 6, 0.9), -18, 0)
    ev(T0(12) + 0.8, "ferry horn", shiphorn(r, 70, 2.0), -9, 0.4, 0.4)
    ev(T0(12) + 3.4, "tug horn", shiphorn(r, 150, 0.9), -13, -0.4, 0.4)
    ev(T0(12) + 4.5, "tug horn", shiphorn(r, 150, 0.6), -14, -0.4, 0.4)
    steps(12, "concrete", -6, extra=4)
    # 13 the airfield: wind across the apron, an engine spooling down far off, the passengers' feet, a murmur
    ev(T0(13), "apron wind", wind(T1(13) - T0(13) + 0.3, r, 1.0, 0.35, 1000), -15, 0)
    ev(T0(13) + 0.3, "engine spool-down", spooldown(r, 4.0), -19, 0.4)
    ev(T0(13), "murmur", murmur(T1(13) - T0(13) + 0.3, r, 4, 0.7), -21, 0)
    steps(13, "concrete", -6, extra=3)
    # 14 Gander: birds, a friendly chatter, a screen door; the townspeople's feet
    ev(T0(14), "birds", G.bird_chirps(T1(14) - T0(14) + 0.3, r, 0.5), -18, 0.3)
    ev(T0(14), "chatter", murmur(T1(14) - T0(14) + 0.3, r, 4, 0.8), -18, 0)
    steps(14, "concrete", -6, extra=3)
    # 15 the yard: the cart's wheels on concrete, gravel steps, an excavator far off, wind
    ev(T0(15), "yard wind", wind(T1(15) - T0(15) + 0.3, r, 0.7, 0.3, 700), -17, 0)
    ev(T0(15), "excavator far", engine(T1(15) - T0(15) + 0.3, r, 36, 0.6), -22, 0.5)
    ev(T0(15), "cart", cart(T1(15) - T0(15) + 0.2, r), -14, 0)
    steps(15, "gravel", -6, extra=1)
    # 16-17 the Memorial: the falls, soft steps on stone, the city far off
    ev(T0(16), "falls", falls(T1(16) - T0(16) + 1.5, r), -15, 0.1, 0.2)
    ev(T1(16) - 0.5, "falls (receding)", falls(T1(17) - T1(16) + 0.5, r) * np.linspace(1, 0.2, ns(T1(17) - T1(16) + 0.5)), -19, 0.1, 0.2)
    ev(T0(16), "city", traffic(T1(17) - T0(16) + 0.3, r, 0.5), -22, 0)
    ev(T0(17), "high wind", wind(T1(17) - T0(17) + 0.3, r, 0.6, 0.3, 900), -20, 0)
    steps(16, "concrete", -7, extra=2)
    steps(17, "concrete", -7, extra=3)

def render_sfx():
    build_sfx()
    dry = np.zeros((2, N)); wet = np.zeros((2, N))
    for t, name, x, db, p, send in EV:
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * dbg(db)
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m <= 0: continue
        dry[:, i:i + m] += y[:, :m]; wet[:, i:i + m] += y[:, :m] * send
    ir = make_ir(1.4, 7, hf=0.6)
    return dry + convolve_st(wet, ir)[:, :N]

def limiter(x, ceil_db=-1.2, look=0.005, rel=0.08):
    c = dbg(ceil_db); a = np.abs(st(x)).max(0); k = ns(look)
    pk = maximum_filter1d(np.r_[a[k:], np.zeros(k)], 2 * k + 1)
    g = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    al = np.exp(-1 / (rel * SR)); out = np.empty_like(g); cur = 1.0
    for i in range(0, len(g), 64):
        tgt = g[i:i + 64].min()
        cur = tgt if tgt < cur else cur * al ** 64 + tgt * (1 - al ** 64)
        out[i:i + 64] = cur
    return st(x) * out

def main():
    v, sr = read_wav(os.path.join(ROOT, "voice", "voice.wav"))
    assert sr == SR, sr
    voice = np.zeros((2, N)); vm = (v.mean(0) if v.ndim == 2 else v)[:N]; voice[:, :len(vm)] = vm
    Lv = integrated(voice)
    print("voice LUFS", round(Lv, 2))
    key = np.zeros(N)
    for w in WORDS: key[ns(max(0, w["s"] - 0.08)):ns(w["e"] + 0.12)] = 1
    duck = dbg(-3.0 * np.clip(uniform_filter1d(key, ns(0.12)), 0, 1))
    music = compose()
    music *= dbg((Lv - 11.5) - integrated(music))   # bed 11.5 LU under the voice ...
    music *= dbg(3.0)                                 # ... then the standard +3 dB
    music *= duck
    sfx = render_sfx()
    sfx *= dbg(Lv - momentary_max(sfx)); sfx *= dbg(momentary_max(voice) - Lv)
    sfx *= dbg(-6.0)                                  # standard -6 dB
    mix = voice + music + sfx
    g = dbg(-15.0 - integrated(mix))
    out = limiter(mix * g, -1.6)
    n_fade = ns(0.5); out[:, -n_fade:] *= np.linspace(1, 0, n_fade) ** 2
    write_wav(os.path.join(HERE, "mix.wav"), out)
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# The Day New York Walked Home: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0]) if not name.startswith("steps ")]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
