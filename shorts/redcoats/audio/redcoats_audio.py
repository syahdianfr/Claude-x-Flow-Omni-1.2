# Sound for "What If Britain Had Won?": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and an
# ORIGINAL score (a fife-and-drum march of our own, no existing tune, changing colour per scene: brass for the army,
# pizzicato for the map, a pastoral pad for the valley, a hopeful hymn-like lift for 1833, a smug oom-pah for the
# owner, a music box for Canada, a brass-band reprise for main street, a harpsichord minuet for Webster), laid on the
# VO (voice unchanged). Footsteps land on the walkers' actual footfalls (picture timeline export). Standard mix:
# music +3 dB, SFX -6 dB; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2 dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/redcoats/scripts/export_timeline.sh first) python3 redcoats_audio.py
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
TL = json.load(open(os.path.join(ROOT, '..', '..', 'hyperframes-video', 'redcoats', 'assets', 'data', 'timeline.json')))
FPS, TOTAL, SENT = TL['fps'], TL['total'], TL['sentences']
DUR = TOTAL / FPS
N = ns(DUR)
SH = {s['id']: s for s in TL['shots']}
T0 = lambda i: SH[i]['a'] / FPS
T1 = lambda i: SH[i]['b'] / FPS
SP0 = lambda i: SH[i]['span'][0] / FPS
s_ = lambda i: SENT[i]['s']
e_ = lambda i: SENT[i]['e']
WORDS = json.load(open(os.path.join(ROOT, 'voice', 'words.json')))
def wt(i, w, n=0):
    for x in WORDS:
        if x['sent'] == i and x['w'] == w:
            if n == 0: return x['s']
            n -= 1
    raise KeyError((i, w))
m2f = I.m2f

# ---------------------------------------------------------------- score helpers
class Score:
    def __init__(self): self.dry = np.zeros((2, N)); self.wet = np.zeros((2, N))
    def add(self, x, t, p=0.0, g=1.0, send=0.2):
        if t >= DUR or t < -1: return
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * g
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m > 0: self.dry[:, i:i + m] += y[:, :m]; self.wet[:, i:i + m] += y[:, :m] * send

def bassdrum(r, vel=0.7):
    t = tt(0.5)
    return (np.sin(phase(58 * (1 + 0.7 * np.exp(-t / 0.03)))) * np.exp(-t / 0.18) + lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.03) * 0.4) * vel

BEAT = 60 / 112          # quarter note
E8 = BEAT / 2
# our own fife tune (D major), eighth notes; None = rest
TUNE = [74, 78, 81, 78, 79, 76, 73, 76, 74, 78, 81, 83, 81, 79, 78, 76,
        78, 81, 86, 85, 83, 81, 79, 76, 74, 76, 78, 76, 74, None, 69, 74]
BASS = [50, 45, 50, 45, 43, 45, 50, 45]  # one per half bar (two beats)

def march(S, r, t0, t1, fife=True, brass=False, snare=True, g=0.5, tune=TUNE, lead="fife", transpose=0):
    k, t = 0, t0
    while t < t1 - 0.02:
        n = tune[k % len(tune)]
        if n is not None and fife:
            if lead == "fife": S.add(I.fife(m2f(n + transpose), E8 * 0.92, 0.55, r), t, 0.15, g)
            elif lead == "horn": S.add(I.brass(m2f(n - 12 + transpose), E8 * 0.9, 0.55, r, "horn"), t, 0.15, g * 0.8)
            elif lead == "glock": S.add(I.glock(m2f(n + transpose), 0.45, r, 0.6), t, 0.1, g * 0.6)
        if snare:
            acc = k % 4 == 0
            S.add(I.snare(0.5 if acc else 0.28, r, 0.25), t, -0.1, g * 0.5)
            if k % 8 == 6: S.add(I.snare(0.3, r, 0.2), t + E8 / 2, -0.1, g * 0.4)
        if k % 4 == 0:
            S.add(bassdrum(r, 0.6), t, 0, g * 0.7)
            if brass:
                b = BASS[(k // 4) % len(BASS)] + transpose
                S.add(I.brass(m2f(b - 12), BEAT * 1.6, 0.6, r, "tuba"), t, -0.1, g * 0.7)
                for dn in (4, 7): S.add(I.brass(m2f(b + dn), BEAT * 0.5, 0.35, r, "horn"), t + BEAT, 0.25, g * 0.35)
        k += 1; t += E8

def chord(S, r, notes, t, dur, g=0.4, kind="soft"):
    for i, n in enumerate(notes): S.add(I.brass(m2f(n), dur, 0.5, r, kind), t, -0.3 + 0.3 * i, g)

def compose():
    S, r = Score(), rng(1776)
    # A: the march: fife and drums for the colonists, the redcoat brass joins with the army
    march(S, r, 0.0, s_(1) - 0.02, brass=False)
    march(S, r, s_(1) - 0.02, s_(2) - 0.05, brass=True)
    # sting on "So what if Britain had won?": cymbal, timpani, a held brass chord, then a suspended question
    S.add(I.cymbal(0.7, r, 2.2), s_(2) - 0.05, 0, 0.5, 0.35); S.add(I.timpani(m2f(38), 0.8, r, 2.0), s_(2) - 0.05, 0, 0.7)
    chord(S, r, [62, 66, 69, 74], s_(2) - 0.05, 0.6, 0.35, "stab")
    S.add(I.pad([m2f(50), m2f(55), m2f(57), m2f(62)], max(0.4, s_(3) - s_(2) - 0.4), 0.4, r, 0.2, 0.5, 900), s_(2) + 0.35, 0, 0.5, 0.3)
    # B: the signers and Washington: a muffled snare tap on the guards' steps, a low minor pad, timpani on "death"
    S.add(I.pad([m2f(38), m2f(45), m2f(50), m2f(53)], e_(4) - s_(3) + 0.3, 0.45, r, 0.5, 0.6, 600), s_(3) - 0.05, 0, 0.55, 0.3)
    t = s_(3) - 0.05
    while t < e_(4):
        S.add(lp(I.snare(0.45, r, 0.3), 2500), t, -0.1, 0.4); S.add(bassdrum(r, 0.35), t, 0, 0.4); t += 1.0
    S.add(I.timpani(m2f(38), 0.9, r, 2.4), wt(3, "death") - 0.02, 0, 0.75)
    S.add(I.timpani(m2f(45), 0.7, r, 2.0), wt(4, "washington") - 0.02, 0, 0.6)
    # C: the map: curious pizzicato, a rising glock as the line draws; the settler stopped: a muted "wah-wah"
    for k, n in enumerate([62, 66, 69, 74, 69, 66, 62, 64]): S.add(I.pluck(m2f(n), 0.55, r, 0.5, 0.7), s_(5) + k * E8 * 1.0, 0.2, 0.5)
    for k in range(10): S.add(I.glock(m2f(74 + [0, 2, 4, 7, 9][k % 5] + 12 * (k // 5)), 0.35, r, 0.9), T0(6) + 0.15 + k * 0.15, 0.3, 0.35)
    w7 = TL['walks']['7']; tstop = SP0(7) + w7['stop'] / w7['v']
    for k, n in enumerate([67, 69, 71, 72]): S.add(I.pluck(m2f(n - 12), 0.5, r, 0.4, 0.6), T0(7) + k * E8 * 1.6, -0.2, 0.45)
    for k, (n, d) in enumerate([(64, 0.22), (60, 0.5)]): S.add(I.brass(m2f(n), d, 0.55, r, "stab", fall=-120 if k else 0), tstop + 0.05 + k * 0.26, 0.2, 0.42)
    # D: the valley: a pastoral pad and plucked arpeggios (no borrowed "ethnic" signifiers)
    S.add(I.pad([m2f(43), m2f(50), m2f(55), m2f(59)], e_(6) - s_(6) + 0.6, 0.4, r, 0.7, 0.8, 800), s_(6) - 0.1, 0, 0.55, 0.35)
    for k in range(int((e_(6) - s_(6)) / E8) + 2):
        S.add(I.pluck(m2f([55, 59, 62, 67, 62, 59][k % 6]), 0.4, r, 0.8, 0.45), s_(6) + k * E8, 0.25, 0.35)
    # E: 1833: a hopeful hymn-like progression, glock melody; F: luckily lifts, unluckily turns to a smug oom-pah
    prog = [[55, 59, 62], [60, 64, 67], [62, 66, 69], [55, 59, 62]]
    span = (s_(9) - s_(7)) / 4
    for k, c in enumerate(prog): S.add(I.pad([m2f(n - 12) for n in c] + [m2f(c[0] - 24)], span + 0.4, 0.45, r, 0.4, 0.5, 1100), s_(7) - 0.05 + k * span, 0, 0.55, 0.35)
    for k, n in enumerate([67, 71, 74, 76, 74, 71, 72, 74, 76, 79]): S.add(I.glock(m2f(n), 0.35, r, 1.2), s_(7) + 0.2 + k * (span * 4 - 0.4) / 10, 0.2, 0.32)
    S.add(I.triangle(0.5, r, 1.4), s_(9) - 0.02, 0.3, 0.4); chord(S, r, [67, 71, 74, 79], s_(9) - 0.02, 0.9, 0.25, "soft")
    tu = wt(9, "unluckily")
    t, k = tu - 0.02, 0
    while t < e_(9) + 0.25:
        S.add(I.brass(m2f([43, 38][k % 2]), BEAT * 0.45, 0.6, r, "tuba"), t, -0.1, 0.55)
        S.add(I.brass(m2f(59), BEAT * 0.3, 0.3, r, "horn"), t + BEAT / 2, 0.25, 0.3); S.add(I.brass(m2f(62), BEAT * 0.3, 0.3, r, "horn"), t + BEAT / 2, 0.3, 0.25)
        t += BEAT; k += 1
    S.add(I.brass(m2f(50), 0.6, 0.5, r, "tuba", fall=-300), e_(9) + 0.1, 0, 0.45)
    # G: the teenagers: walking pizzicato and brushes; the slam stops it; H: Canada: a music box
    ts = wt(10, "slammed"); tc = wt(10, "canada")
    t, k = s_(10) - 0.05, 0
    while t < ts:
        S.add(I.pluck(m2f([43, 47, 50, 52, 50, 47][k % 6]), 0.5, r, 0.4, 0.5), t, -0.2, 0.45); S.add(I.brush(0.35, r), t + E8, 0.1, 0.35); t += E8 * 1.0 * 2; k += 1
    S.add(I.timpani(m2f(43), 0.8, r, 1.2), ts, 0, 0.5)
    t, k = ts + 0.45, 0
    while t < tc - 0.05:
        S.add(I.pluck(m2f([55, 59, 62, 64][k % 4]), 0.45, r, 0.35, 0.6), t, 0.2, 0.4); t += E8 * 2; k += 1
    for k, n in enumerate([79, 76, 74, 76, 79, 81, 79, 76, 74, 72, 74, 76, 74, 71, 74, 79, 78, 76]):
        S.add(I.musicbox(m2f(n), 0.45, r, 1.0), tc + k * 0.24, 0.25, 0.5)
    # I: Ottawa: a soft waltz on glock and pad (triangle like distant sleigh bells in 1867), resolve on "needed"
    S.add(I.pad([m2f(50), m2f(54), m2f(57)], e_(11) - s_(11) + 0.5, 0.35, r, 0.6, 0.8, 900), s_(11) - 0.05, 0, 0.45, 0.35)
    t, k = s_(11), 0
    while t < e_(11):
        S.add(I.glock(m2f([62, 66, 69, 66, 69, 74][k % 6]), 0.3 if k % 3 else 0.42, r, 1.0), t, 0.2, 0.32)
        if t < T0(16) and k % 3 == 0: S.add(I.triangle(0.2, r, 0.8, 2400), t, -0.4, 0.25)
        t += BEAT * 0.75; k += 1
    chord(S, r, [62, 66, 69, 74], wt(11, "needed") - 0.02, 0.9, 0.25, "soft")
    # J: main street: a brass-band reprise of the march (horn lead, tuba, snare); a coin "ding" on "king"
    march(S, r, s_(12) - 0.05, e_(12) + 0.1, brass=True, lead="horn", g=0.45)
    S.add(I.glock(m2f(91), 0.6, r, 1.6), wt(12, "king") - 0.03, 0.2, 0.45)
    # K: Webster: a harpsichord-like minuet, a boing on the u
    for k, n in enumerate([67, 71, 74, 71, 72, 69, 66, 69, 67, 71, 74, 79, 78, 74, 71, 67]):
        S.add(I.pluck(m2f(n), 0.55, r, 0.35, 0.9, 0.08), s_(13) + k * E8 * 1.15, 0.15 * (-1) ** k, 0.42)
        if k % 4 == 0: S.add(I.pluck(m2f(n - 24), 0.5, r, 0.5, 0.8, 0.1), s_(13) + k * E8 * 1.15, -0.2, 0.35)
    # L: the end: the march's last phrase on fife + glock, a cymbal and a button chord
    march(S, r, s_(14) - 0.05, e_(14) - 0.1, brass=False, g=0.45, tune=TUNE[16:])
    march(S, r, s_(14) - 0.05, e_(14) - 0.1, fife=True, snare=False, lead="glock", g=0.4, tune=TUNE[16:])
    S.add(I.cymbal(0.6, r, 2.4), e_(14) + 0.05, 0, 0.45, 0.35); chord(S, r, [62, 66, 69, 74], e_(14) + 0.05, 0.8, 0.35, "stab")
    S.add(bassdrum(r, 0.8), e_(14) + 0.05, 0, 0.7)
    ir = make_ir(1.6, 5, hf=0.55)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def crunch(r):
    """a foot in snow: granular squeak-crunch"""
    n = ns(0.28); t = np.arange(n) / SR; y = np.zeros(n)
    for k in range(18):
        i = int(r.uniform(0, 0.16) * SR); m = min(n - i, ns(0.02))
        y[i:i + m] += bp(r.standard_normal(m), 900, 6000) * np.exp(-np.arange(m) / (SR * 0.004)) * r.uniform(0.3, 1)
    return y * np.minimum(1, t / 0.01) * 0.8
def foot(kind, r):
    if kind == "cobble": return hp(G.stroll_step(r, 0.3), 160) * 0.9
    if kind == "wood": return G.stroll_step(r, 0.2) * 1.0
    if kind == "grass": return lp(G.stroll_step(r, 0.9), 1800) * 0.5 + bp(r.standard_normal(ns(0.3)), 1500, 6000) * np.exp(-tt(0.3) / 0.05) * 0.12
    if kind == "dirt": return lp(G.stroll_step(r, 0.8), 2500) * 0.7
    if kind == "snow": return crunch(r)
    if kind == "stone": return hp(G.stroll_step(r, 0.15), 300) * 0.8
    return G.stroll_step(r, 0.5)

def steps(i, kind, db, p=0.0, soldier=False, r=None, extra=0, t_end=None):
    """the lead walker's footfalls (phase 0 / 0.5 of a 1 Hz cycle) while moving and on screen; extra = followers"""
    r = r or rng(100 + i)
    w = TL['walks'][str(i)]
    off = 0.0 if soldier else TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + w['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, SP0(i) + w['delay'] + (w['stop'] / w['v'] if w['stop'] else 1e9), t_end or 1e9)
    k = int(np.floor((a + off) * 2))
    while True:
        t = k * 0.5 - off; k += 1
        if t >= b: break
        if t < a: continue
        ev(t, f"step {kind}", foot(kind, r), db, p + (0.08 if k % 2 else -0.08))
        for j in range(extra): ev(t + r.uniform(0.08, 0.4), f"steps {kind}", foot(kind, r), db - 6 - 2 * j, r.uniform(-0.5, 0.5))

def boom(r, size=1.0, dur=1.4):
    n = ns(dur); t = np.arange(n) / SR
    return fades(np.sin(phase(70 * (1 + 0.6 * np.exp(-t / 0.03)))) * np.exp(-t / (0.2 * size)) * 1.6 + bp(r.standard_normal(n), 500, 4000) * np.exp(-t / 0.02), 0.0, 0.2)
def mixa(*xs):
    """sum mono signals of different lengths (zero-padded)"""
    n = max(len(x) for x in xs); out = np.zeros(n)
    for x in xs: out[:len(x)] += x
    return out
def boing(r, f0=300, dur=0.5):
    t = tt(dur); f = f0 * (1 + 1.2 * (1 - np.exp(-t / 0.08))) * (1 + 0.06 * np.sin(TAU * 18 * t) * np.exp(-t / 0.2))
    return np.sin(phase(f)) * np.exp(-t / 0.18) * 0.7
def paper(r, dur=0.4):
    n = ns(dur); return bp(r.standard_normal(n), 1500, 7000) * smooth_noise(n, r, 30) ** 2 * 0.6

def build_sfx():
    r = rng(1776)
    # 1-2 the waterfront: lapping water, breeze, flags; colonists on cobbles, then the column's boots in step
    ev(0, "harbour water", G.water_bed(T1(2) + 0.3, r, 0.6, 0.5) * 0.7, -9, -0.2)
    ev(0, "harbour breeze", G.breeze(T1(2) + 0.3, r, 0.7, 0.2, 800), -12, 0)
    ev(0.4, "flags", G.flag_flutter(T1(2) - 0.4, r), -16, 0.3)
    steps(1, "cobble", -6, 0.0, extra=2)
    t = SP0(2); k = 0
    while t < T1(2) + 0.05:
        if t >= T0(2) - 0.02:
            x, pre = G.column_stomp(r, 0.8, k % 2, boots=16, width=0.7, boom_gain=0.3)
            ev(t - pre, "column boots", x, -7, 0)
        t += 0.5; k += 1
    # 3-5 the square: hush, the officer's and guards' boots, the drummer, flag
    ev(T0(3), "square hush", G.babble(T1(5) - T0(3) + 0.3, r, 140, 1.0, 2.5, 0.35), -22, 0)
    steps(3, "cobble", -5, 0.0, soldier=True, extra=1)
    ev(T0(3) + 0.2, "colours flutter", G.flag_flutter(T1(3) - T0(3), r), -12, 0.2)
    steps(4, "cobble", -7, 0.0, extra=3)
    t = SP0(4)
    while t < T1(4):
        if t >= T0(4): ev(t, "drum tap", I.snare(0.5, r, 0.25), -10, 0.3)
        t += 0.5
    steps(5, "cobble", -4, 0.0, extra=2)
    # 6 the map: a pen scratch as the line draws; 7 the ridge: grass, wind, birds; the halt
    ev(T0(6) + 0.15, "map line", bp(r.standard_normal(ns(1.5)), 2000, 7000) * smooth_noise(ns(1.5), r, 12) ** 2 * 0.25, -14, 0)
    ev(T0(6), "map whoosh", G.whoosh(0.8, r, 0.3, 300, 1800, 0.7, 0.3, 0.2), -16, 0)
    ev(T0(7), "ridge wind", G.breeze(T1(7) - T0(7) + 0.3, r, 1.0, 0.25, 700), -12, 0)
    ev(T0(7), "ridge birds", G.bird_chirps(T1(7) - T0(7), r, 0.5), -18, 0.3)
    steps(7, "grass", -6)
    w7 = TL['walks']['7']; tstop = SP0(7) + w7['stop'] / w7['v']
    ev(tstop - 0.05, "whoa", G.whoa(r, 140, 0.4), -10, -0.1)
    # 8 the valley at golden hour: evening birds, crickets, footsteps on the path
    ev(T0(8), "evening", G.bird_chirps(T1(8) - T0(8) + 0.3, r, 0.6) * 0.7 + G.crickets(T1(8) - T0(8) + 0.3, r, 2) * 0.5, -14, 0)
    steps(8, "dirt", -7, 0.0, extra=2)
    # 9 / 11 the plantation road at dawn: the gate creaks, dawn birds, many feet walking free
    ev(T0(9) - 0.1, "gate creak", G.creak(0.9, r, 70, 110), -12, 0.3)
    ev(T0(9), "dawn birds", G.bird_chirps(T1(9) - T0(9) + 0.3, r, 0.8), -14, 0.2)
    steps(9, "dirt", -6, 0.0, extra=4)
    ev(T0(10), "field birds", G.bird_chirps(T1(10) - T0(10) + 0.3, r, 1.0), -11, 0.3)
    ev(T0(10), "field breeze", G.breeze(T1(10) - T0(10) + 0.3, r, 0.5, 0.2, 900), -16, 0)
    steps(10, "grass", -7, 0.0, extra=1)
    ev(T0(11), "morning birds", G.bird_chirps(T1(11) - T0(11) + 0.3, r, 0.8), -14, 0.2)
    steps(11, "dirt", -6, 0.0, extra=4)
    # 12 London: distant street, footsteps on stone steps, coins clinking in the bags
    ev(T0(12), "london street", G.babble(T1(12) - T0(12) + 0.3, r, 130, 1.0, 3.0, 0.4) * 0.6 + G.breeze(T1(12) - T0(12) + 0.3, r, 0.4, 0.1, 500), -16, 0)
    steps(12, "stone", -5)
    for k in range(int((T1(12) - T0(12)) / 0.25)): ev(T0(12) + 0.05 + k * 0.25, "coins", G.clink(r, 2400 + 300 * (k % 4), 0.14), -9, (-0.3, 0.3)[k % 2])
    # 13 the door slam; porch and path footsteps; 14 the porch boards under the pacing
    ts = wt(10, "slammed")
    ev(T0(13), "suburb birds", G.bird_chirps(T1(14) - T0(13) + 0.3, r, 0.5), -18, 0.2)
    slam = boom(r, 0.8); wc = G.wood_crack(r); m = min(len(slam), len(wc)); slam[:m] += wc[:m] * 0.3
    ev(ts - 0.02, "door slam", slam, -3, 0.1)
    steps(13, "wood", -5)
    steps(14, "wood", -8)
    # 15 / 16 Ottawa: wind and snow crunch; distant sleigh bells in 1867, the city in 1982
    ev(T0(15), "snow wind", G.breeze(T1(16) - T0(15) + 0.4, r, 0.8, 0.3, 600), -12, 0)
    for k in range(int((T0(16) - T0(15)) / 0.3)): ev(T0(15) + 0.1 + k * 0.3, "bells", I.glock(m2f(96 + (k % 3) * 2), 0.15, r, 0.5), -26, -0.6)
    ev(T0(16), "city hum", G.babble(T1(16) - T0(16) + 0.3, r, 150, 1.0, 3.0, 0.4), -20, 0)
    steps(15, "snow", -6); steps(16, "snow", -6)
    # 17-19 main street: street life, a car passing, the coin flips, the coin rings, paper
    ev(T0(17), "main street", G.babble(T1(19) - T0(17) + 0.3, r, 150, 1.0, 4.0, 0.6) * 0.6 + G.bird_chirps(T1(19) - T0(17) + 0.3, r, 0.3) * 0.4, -15, 0)
    ev(T0(17) + 0.8, "car pass", G.whoosh(2.0, r, 0.5, 120, 900, 0.9, 0.5, 0.3), -14, -0.5)
    steps(17, "stone", -7)
    t = SP0(17)
    while t < T1(17): ev(t, "coin flip", G.clink(r, 3200, 0.2), -10, 0.2); t += 1.1
    ev(T0(18) + 0.05, "coin ring", mixa(I.glock(m2f(96), 0.4, r, 1.8), G.clink(r, 2800, 0.5)), -8, 0.1)
    steps(19, "stone", -7)
    for k in range(int((T1(19) - T0(19)) / 0.5)): ev(T0(19) + k * 0.5, "paper", paper(r), -14, 0.2)
    # 20 Webster: cobbles, the pop of the u; 21 the country road, birds, the u hopping
    tu = wt(13, "u")
    ev(T0(20), "square evening", G.babble(T1(20) - T0(20) + 0.3, r, 140, 1.0, 2.5, 0.3), -22, 0)
    steps(20, "cobble", -6)
    ev(tu - 0.06, "pop", boing(r, 420, 0.4), -8, 0.2)
    for k in range(4): ev(tu + 0.9 + k * 0.5, "hop", boing(r, 520, 0.25) * 0.5, -16, -0.2)
    ev(T0(21), "country birds", G.bird_chirps(T1(21) - T0(21) + 0.5, r, 0.9), -12, 0.2)
    steps(21, "dirt", -7)
    t = SP0(21)
    while t < T1(21): ev(t, "hop", boing(r, 560, 0.22) * 0.5, -17, -0.2); t += 0.5

def render_sfx():
    build_sfx()
    dry = np.zeros((2, N)); wet = np.zeros((2, N))
    for t, name, x, db, p, send in EV:
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * dbg(db)
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m <= 0: continue
        dry[:, i:i + m] += y[:, :m]; wet[:, i:i + m] += y[:, :m] * send
    ir = make_ir(1.0, 7, hf=0.6)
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
    n_fade = ns(0.4); out[:, -n_fade:] *= np.linspace(1, 0, n_fade) ** 2
    write_wav(os.path.join(HERE, "mix.wav"), out)
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# What If Britain Had Won?: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original fife-and-drum score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
