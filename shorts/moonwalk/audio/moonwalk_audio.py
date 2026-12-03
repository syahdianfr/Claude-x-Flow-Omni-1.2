# Sound for "How America Walked to the Moon in Eight Years": synthesized SFX (own numpy synthesis + the skill's sfx_gen /
# instruments) and an ORIGINAL score (our own rising "aspiration" theme, no existing tune): a light snare-and-horn
# statement for 1961, full brass for the promise, a suspended question, a busy oom-pah march for the hiring and the
# budget, a big brass chord for the Saturn V, a clockwork pizzicato for the computer, the looms and the sewing room, a
# hushed minor pad and solo horn for the 1967 fire, the march resuming on "kept walking", a heartbeat of timpani under
# a rising tremolo for the landing (released on touchdown), a warm hymn for the first step, a playful pluck for the
# pen, a majestic reprise for the twelve, a lonely music box for "nobody", and a gentle close. Footsteps land on the
# walkers' actual footfalls (picture timeline export); on the Moon they are soft dust thumps heard through the suit.
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/moonwalk/scripts/export_timeline.sh first) python3 moonwalk_audio.py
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
TL = json.load(open(os.path.join(ROOT, '..', '..', 'hyperframes-video', 'moonwalk', 'assets', 'data', 'timeline.json')))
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
m2f = I.m2f
# touchdown in shot 14 (story.ts eagleY: down 0.9 s before the end of the shot's span)
TOUCH = SP1(14) - 0.9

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

BEAT = 0.6               # 100 bpm
E8 = BEAT / 2
BAR = 4 * BEAT
# our own theme (C major): a rising fifth and fourth that keeps climbing; (midi, beats)
THEME = [(60, 0.5), (67, 0.5), (72, 1.0), (71, 0.5), (72, 0.5), (74, 1.0), (76, 1.5), (74, 0.5), (72, 1.0), (67, 1.0),
         (69, 0.5), (72, 0.5), (77, 1.0), (76, 0.5), (74, 0.5), (72, 2.0)]
CHORDS = [[48, 55, 60, 64], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64], [45, 52, 57, 60], [53, 57, 60, 65], [55, 59, 62, 67], [48, 55, 60, 64]]
def chord_at(t, t0): return CHORDS[int((t - t0) // BAR) % len(CHORDS)]

def theme(S, r, t0, t1, lead="horn", g=0.5, tr=0, speed=1.0, start=0, p=0.15):
    t, k = t0, start
    while t < t1 - 0.05:
        n, b = THEME[k % len(THEME)]; d = b * BEAT * speed
        if lead == "horn": S.add(I.brass(m2f(n + tr), d * 0.92, 0.55, r, "horn"), t, p, g)
        elif lead == "soft": S.add(I.brass(m2f(n + tr), d * 0.95, 0.45, r, "soft"), t, p, g)
        elif lead == "glock": S.add(I.glock(m2f(n + 12 + tr), 0.5, r, 1.2), t, p, g * 0.6)
        elif lead == "vibes": S.add(I.vibes(m2f(n + tr), 0.5, r, 1.6), t, p, g * 0.7)
        elif lead == "box": S.add(I.musicbox(m2f(n + 12 + tr), 0.5, r, 1.4), t, p, g * 0.6)
        t += d; k += 1

def oompah(S, r, t0, t1, g=0.5, horn=True):
    t, k = t0, 0
    while t < t1 - 0.05:
        c = chord_at(t, t0)
        if k % 2 == 0: S.add(I.brass(m2f(c[0] - 12), BEAT * 0.5, 0.6, r, "tuba"), t, -0.1, g * 0.8)
        elif horn:
            for i, n in enumerate(c[1:]): S.add(I.brass(m2f(n), BEAT * 0.35, 0.35, r, "horn"), t, -0.3 + 0.3 * i, g * 0.25)
        t += BEAT; k += 1

def drums(S, r, t0, t1, g=0.5, kick=True):
    t, k = t0, 0
    while t < t1 - 0.02:
        acc = k % 4 == 0
        S.add(I.snare(0.45 if acc else 0.22, r, 0.25), t, -0.1, g * 0.5)
        if k % 8 == 6: S.add(I.snare(0.28, r, 0.2), t + E8 / 2, -0.1, g * 0.35)
        if kick and k % 4 == 0: S.add(bassdrum(r, 0.6), t, 0, g * 0.6)
        t += E8; k += 1

def clockwork(S, r, t0, t1, g=0.45, root=60):
    """pizzicato eighths (arpeggio) and a glock tick on every beat: the computer, the looms, the sewing machines"""
    arp = [0, 7, 12, 7, 4, 7, 12, 16]; t, k = t0, 0
    while t < t1 - 0.02:
        S.add(I.pluck(m2f(root + arp[k % 8] - 12), 0.5, r, 0.45, 0.7), t, 0.25 * (-1) ** k, g)
        if k % 2 == 0: S.add(I.glock(m2f(root + 24 + [0, 4, 7, 4][(k // 2) % 4]), 0.3, r, 0.4), t, -0.2, g * 0.35)
        if k % 4 == 2: S.add(I.brush(0.3, r), t, 0.1, g * 0.5)
        t += E8; k += 1

def chord(S, r, notes, t, dur, g=0.4, kind="soft"):
    for i, n in enumerate(notes): S.add(I.brass(m2f(n), dur, 0.5, r, kind), t, -0.3 + 0.2 * i, g)

def compose():
    S, r = Score(), rng(1969)
    # A 1961: brushes and a quiet horn statement of the theme; the promise: full brass, a stab on "Moon"
    theme(S, r, 0.1, s_(1) - 0.05, lead="soft", g=0.42)
    t = 0.1
    while t < s_(1) - 0.05: S.add(I.brush(0.3, r), t, 0.1, 0.35); S.add(I.pluck(m2f(chord_at(t, 0.1)[0] - 12), 0.6, r, 0.5, 0.6), t, -0.1, 0.4); t += BEAT
    theme(S, r, s_(1) - 0.05, s_(2) - 0.1, lead="horn", g=0.48, start=0)
    oompah(S, r, s_(1) - 0.05, s_(2) - 0.1, g=0.45)
    drums(S, r, s_(1) - 0.05, s_(2) - 0.1, g=0.4)
    tm = wt(1, "moon")
    chord(S, r, [60, 64, 67, 72], tm - 0.03, 0.7, 0.32, "stab"); S.add(I.cymbal(0.5, r, 1.8), tm - 0.03, 0, 0.35, 0.3)
    # B the question: a suspended pad, a rising glock, a timpani roll into "First"
    S.add(I.pad([m2f(48), m2f(53), m2f(55), m2f(62)], s_(3) - s_(2) + 0.2, 0.4, r, 0.3, 0.6, 1000), s_(2) - 0.1, 0, 0.5, 0.3)
    for k in range(12): S.add(I.glock(m2f(72 + [0, 2, 5, 7][k % 4] + 12 * (k // 8)), 0.3, r, 0.8), s_(2) + 0.1 + k * 0.2, 0.25, 0.3)
    for tr, v in I.snare_roll(s_(3) - 1.0, s_(3) - 0.05, 0.05, 0.4, r, 18): S.add(I.timpani(m2f(43), v, r, 0.6), tr, 0, 0.5)
    # C hire everyone: the march (horn theme, oom-pah, snare); the budget: a tuba slide on "swallowed"; the Saturn V
    tC = s_(3) - 0.05
    theme(S, r, tC, s_(5) - 0.1, lead="horn", g=0.42, start=0)
    oompah(S, r, tC, s_(5) - 0.1, g=0.45); drums(S, r, tC, s_(5) - 0.1, g=0.42)
    S.add(I.brass(m2f(43), 0.55, 0.6, r, "tuba", fall=-500), wt(4, "swallowed") + 0.05, 0, 0.4)
    tb = wt(5, "biggest")
    S.add(I.timpani(m2f(36), 0.9, r, 2.4), s_(5) - 0.05, 0, 0.7); S.add(bassdrum(r, 0.8), s_(5) - 0.05, 0, 0.6)
    chord(S, r, [48, 55, 60, 64, 67], tb - 0.03, s_(6) - tb - 0.2, 0.26, "soft")
    theme(S, r, tb, s_(6) - 0.15, lead="horn", g=0.36, tr=-12, speed=1.25)
    for tr, v in I.snare_roll(wt(5, "statue") - 0.6, wt(5, "liberty") + 0.2, 0.05, 0.35, r, 22): S.add(I.snare(v, r, 0.12), tr, -0.1, 0.35)
    S.add(I.cymbal(0.6, r, 2.0), wt(5, "liberty") + 0.25, 0, 0.35, 0.3)
    # D clockwork: the computer, the woven wires, the sewing room; a muted "wah" after "bras"
    clockwork(S, r, s_(6) - 0.05, s_(8) - 0.15, 0.62)
    S.add(I.pad([m2f(48), m2f(55), m2f(64)], s_(8) - s_(6), 0.3, r, 0.5, 0.5, 700), s_(6) - 0.05, 0, 0.35, 0.3)
    for k, n in enumerate([67, 64]): S.add(I.brass(m2f(n), 0.25 if k == 0 else 0.5, 0.5, r, "stab", fall=-150 if k else 0), wt(7, "bras") + 0.25 + k * 0.28, 0.2, 0.3)
    # E 1967: a low minor pad and a slow solo horn, no percussion
    S.add(I.pad([m2f(45), m2f(52), m2f(57), m2f(60)], s_(9) - s_(8) + 0.4, 0.45, r, 0.8, 0.8, 600), s_(8) - 0.1, 0, 0.55, 0.4)
    for k, (n, b) in enumerate([(69, 2), (72, 1), (71, 1), (69, 3)]):
        S.add(I.brass(m2f(n - 12), b * BEAT * 0.95, 0.4, r, "soft"), s_(8) + 0.2 + sum(x[1] for x in [(69, 2), (72, 1), (71, 1), (69, 3)][:k]) * BEAT, 0.1, 0.38, 0.4)
    # F kept walking: a snare roll swells and the march returns (horn theme in a brighter key)
    tk = wt(9, "kept")
    for tr, v in I.snare_roll(s_(9), tk, 0.04, 0.45, r, 22): S.add(I.snare(v, r, 0.12), tr, -0.1, 0.4)
    theme(S, r, tk - 0.02, s_(10) - 0.1, lead="horn", g=0.42, tr=2)
    oompah(S, r, tk - 0.02, s_(10) - 0.1, g=0.42); drums(S, r, tk - 0.02, s_(10) - 0.1, g=0.4)
    # G the landing: a timpani heartbeat speeding up under a rising tremolo pad; released on touchdown
    t, gap = s_(10) - 0.05, 0.7
    while t < TOUCH - 0.15:
        S.add(I.timpani(m2f(36), 0.5, r, 0.5), t, 0, 0.45); S.add(I.timpani(m2f(36), 0.3, r, 0.4), t + 0.16, 0, 0.35)
        t += gap; gap = max(0.42, gap * 0.94)
    trem = lambda tt_: 0.75 + 0.25 * np.sin(TAU * 7.0 * tt_)
    S.add(I.pad([m2f(60), m2f(65), m2f(67), m2f(72)], TOUCH - s_(10), 0.35, r, 2.0, 0.15, 1400, trem=trem), s_(10) - 0.05, 0, 0.42, 0.3)
    chord(S, r, [48, 55, 60, 64, 67, 72], TOUCH, 1.6, 0.28, "soft"); S.add(I.cymbal(0.45, r, 2.4, 0.7), TOUCH - 0.05, 0, 0.35, 0.4)
    # H six hundred million watched; the first step: a warm hymn (theme slow on soft brass), glock sparkle on "step"
    for k, c in enumerate([[48, 55, 64], [53, 60, 69], [55, 62, 71], [48, 55, 64]]):
        S.add(I.pad([m2f(n) for n in c], 1.0, 0.4, r, 0.35, 0.6, 1100), s_(11) - 0.1 + k * 0.95, 0, 0.45, 0.35)
    theme(S, r, s_(11) + 0.1, s_(12) - 0.1, lead="soft", g=0.36, speed=1.15)
    for k in range(8): S.add(I.glock(m2f([84, 88, 91, 96][k % 4]), 0.35, r, 1.2), wt(11, "step") + k * 0.09, 0.3, 0.32)
    # I the pen: a playful pluck figure over a soft pad
    S.add(I.pad([m2f(48), m2f(55), m2f(62)], s_(13) - s_(12), 0.3, r, 0.5, 0.4, 800), s_(12) - 0.1, 0, 0.35, 0.3)
    for k, n in enumerate([67, 69, 71, 72, 74, 72, 71, 69, 67, 71, 74, 79]):
        S.add(I.pluck(m2f(n), 0.5, r, 0.35, 0.8), s_(12) + 0.1 + k * E8, 0.2 * (-1) ** k, 0.36)
    S.add(I.pluck(m2f(84), 0.7, r, 0.6, 1.0), wt(12, "pushed") + 0.12, 0.2, 0.45)
    # J twelve men: the majestic reprise; nobody: everything falls away to a lonely music box
    tn = wt(13, "nobody")
    theme(S, r, s_(13) - 0.05, tn - 0.1, lead="horn", g=0.46, speed=0.9)
    oompah(S, r, s_(13) - 0.05, tn - 0.1, g=0.45); S.add(I.timpani(m2f(36), 0.8, r, 2.0), s_(13) - 0.05, 0, 0.6)
    S.add(I.cymbal(0.4, r, 1.6), s_(13) - 0.05, 0, 0.3, 0.3)
    S.add(I.pad([m2f(48), m2f(55), m2f(64)], s_(14) - tn + 0.3, 0.3, r, 0.8, 0.6, 700), tn - 0.05, 0, 0.35, 0.4)
    theme(S, r, tn, s_(14) - 0.05, lead="box", g=0.5, speed=1.4, start=10)
    # K footprints: a gentle close (vibes theme, warm pad), a held final chord with a soft cymbal swell
    S.add(I.pad([m2f(48), m2f(55), m2f(60), m2f(64)], DUR - s_(14) + 0.2, 0.4, r, 0.8, 1.2, 1000), s_(14) - 0.1, 0, 0.45, 0.4)
    theme(S, r, s_(14), e_(14) - 0.1, lead="vibes", g=0.42, speed=1.0)
    tE = e_(14) + 0.05
    chord(S, r, [48, 55, 60, 64, 67, 72], tE, DUR - tE, 0.26, "soft"); S.add(I.glock(m2f(84), 0.5, r, 2.0), tE, 0.2, 0.35)
    ir = make_ir(1.8, 5, hf=0.55)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def thump(r, dur=0.3):
    """a boot in lunar dust, heard through the suit: a low muffled thud and a puff of grit"""
    t = tt(dur)
    y = np.sin(phase(r.uniform(70, 95) * (1 + 0.4 * np.exp(-t / 0.02)))) * np.exp(-t / 0.06)
    y += lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.04) * 0.25
    return lp(y, 600) * 0.9
def foot(kind, r):
    if kind == "concrete": return hp(G.stroll_step(r, 0.3), 200) * 0.8
    if kind == "asphalt": return lp(hp(G.stroll_step(r, 0.5), 150), 5000) * 0.75
    if kind == "lino": return hp(G.stroll_step(r, 0.15), 250) * 0.7
    if kind == "grass": return lp(G.stroll_step(r, 0.9), 1800) * 0.5 + bp(r.standard_normal(ns(0.3)), 1500, 6000) * np.exp(-tt(0.3) / 0.05) * 0.12
    if kind == "suit": return lp(G.stroll_step(r, 0.4), 3000) * 0.9 + bp(r.standard_normal(ns(0.3)), 300, 1500) * np.exp(-tt(0.3) / 0.04) * 0.2
    if kind == "dust": return thump(r)
    return G.stroll_step(r, 0.5)

def steps(i, kind, db, p=0.0, r=None, extra=0, lope=False):
    """the lead walker's footfalls (phase 0 / 0.5 of a 1 Hz cycle) while moving and on screen; extra = followers"""
    r = r or rng(100 + i)
    w = TL['walks'][str(i)]
    off = TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + w['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, SP0(i) + w['delay'] + (w['stop'] / w['v'] if w['stop'] else 1e9))
    k = int(np.floor((a + off) * 2))
    while True:
        t = k * 0.5 - off; k += 1
        if lope: t += 0.25          # the lope lands mid-cycle, between the hop peaks
        if t >= b: break
        if t < a: continue
        ev(t, f"step {kind}", foot(kind, r), db, p + (0.08 if k % 2 else -0.08))
        for j in range(extra): ev(t + r.uniform(0.06, 0.4), f"steps {kind}", foot(kind, r), db - 6 - 2 * j, r.uniform(-0.5, 0.5))

def hiss(dur, r, lvl=1.0):
    """the portable suit ventilator: a steady filtered air hiss with a faint motor"""
    n = ns(dur); t = np.arange(n) / SR
    y = bp(r.standard_normal(n), 1800, 7000) * 0.25 + np.sin(TAU * 180 * t) * 0.03 * (1 + 0.3 * np.sin(TAU * 0.7 * t))
    return fades(y * lvl, 0.15, 0.2)
def breath(dur, r, rate=0.32):
    """breathing inside a helmet: slow soft in/out swells of filtered air"""
    n = ns(dur); t = np.arange(n) / SR
    env = np.clip(np.sin(TAU * rate * t + 0.6), 0, 1) ** 2 * 0.9 + np.clip(np.sin(TAU * rate * t + 0.6 + np.pi), 0, 1) ** 2 * 0.6
    return fades(bp(r.standard_normal(n), 400, 2600) * env * 0.3, 0.2, 0.3)
def beep(r, f=2525.0, dur=0.25):
    """the radio 'quindar' tone at the end of a transmission (a plain sine)"""
    t = tt(dur); return fades(np.sin(TAU * f * t) * 0.35, 0.004, 0.01)
def hum(dur, r, f=60.0, bright=0.3):
    n = ns(dur); t = np.arange(n) / SR
    y = sum(np.sin(TAU * f * k * t) / k ** 1.5 for k in range(1, 6)) * 0.12 + bp(r.standard_normal(n), 200, 2000) * 0.02 * bright
    return fades(y, 0.3, 0.3)
def relays(dur, r, rate=7.0):
    n = ns(dur); y = np.zeros(n); t = r.uniform(0, 0.1)
    while t < dur - 0.05:
        i = ns(t); m = min(n - i, ns(0.02)); y[i:i + m] += hp(r.standard_normal(m), 2000) * np.exp(-np.arange(m) / (SR * 0.002)) * r.uniform(0.3, 1.0)
        t += r.exponential(1 / rate)
    return y * 0.5
def whirr(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(r.standard_normal(n), 300, 1200) * (0.5 + 0.5 * np.sin(TAU * 3.2 * t)) * 0.18, 0.2, 0.2)
def sewing(dur, r, rate=14.0):
    n = ns(dur); y = np.zeros(n); t = 0.0
    while t < dur - 0.03:
        i = ns(t); m = min(n - i, ns(0.03)); tl = np.arange(m) / SR
        y[i:i + m] += (np.sin(TAU * 900 * tl) * 0.3 + hp(r.standard_normal(m), 1500) * 0.5) * np.exp(-tl / 0.006)
        t += 1 / rate
    return fades(y * 0.5 + hum(dur, r, 120, 0.2) * 0.5, 0.1, 0.15)
def rumble(dur, r, fall=True):
    """descent engine: a low roar through the structure, dying away at touchdown"""
    n = ns(dur); t = np.arange(n) / SR
    env = (1 - t / dur) ** 0.5 if fall else np.ones(n)
    return fades(lp(colored(n, r, -1.0), 250) * env * 0.6 + bp(r.standard_normal(n), 400, 1600) * env * 0.08, 0.3, 0.05)
def static(dur, r):
    n = ns(dur); return fades(bp(r.standard_normal(n), 1500, 6000) * (0.6 + 0.4 * smooth_noise(n, r, 8)) * 0.12, 0.05, 0.1)
def click(r, f=1400.0):
    t = tt(0.08); return (np.sin(TAU * f * t) * np.exp(-t / 0.006) + hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.003)) * 0.7
def gulp(r):
    t = tt(0.32); f = 260 * (1 - 0.55 * t / 0.32)
    return np.sin(phase(f)) * np.exp(-((t - 0.1) / 0.08) ** 2) * 0.8
def shutter(r):
    a = click(r, 3000) * 0.6; b = click(r, 2200) * 0.5; y = np.zeros(ns(0.12)); y[:len(a)] += a; y[ns(0.05):ns(0.05) + len(b)] += b[:len(y) - ns(0.05)]
    return y
def whoosh(r, dur=0.5): return G.whoosh(dur, r, 0.25, 300, 1800, 0.7, 0.3, 0.15)

def build_sfx():
    r = rng(1961)
    # transitions between places: a soft air whoosh on every crossfade
    for i in (2, 3, 4, 6, 7, 9, 12, 13, 14, 15, 16, 19, 21): ev(T0(i) - 0.25, "transition", whoosh(r), -20, 0)
    # 1 Cape Canaveral 1961: sea breeze, gulls far off, the ventilator hiss; boots on concrete
    ev(0, "cape breeze", G.breeze(T1(1) + 0.3, r, 0.7, 0.2, 900), -14, 0)
    ev(0.3, "gulls", G.bird_chirps(T1(1), r, 0.3), -22, 0.4)
    ev(0, "ventilator", hiss(T1(1) + 0.2, r), -16, 0.1)
    steps(1, "suit", -6, extra=2)
    # 2 the Capitol: birds, a murmur of aides; shoes on stone
    ev(T0(2), "capitol birds", G.bird_chirps(T1(2) - T0(2) + 0.3, r, 0.5), -18, 0.3)
    ev(T0(2), "murmur", G.babble(T1(2) - T0(2) + 0.3, r, 130, 1.0, 3.0, 0.3), -24, 0)
    steps(2, "concrete", -5, extra=2)
    # 3 the road at dusk: crickets and wind; the boots on asphalt
    ev(T0(3), "crickets", G.crickets(T1(3) - T0(3) + 0.3, r, 3), -16, 0)
    ev(T0(3), "dusk wind", G.breeze(T1(3) - T0(3) + 0.3, r, 0.6, 0.25, 700), -16, 0)
    steps(3, "asphalt", -6)
    # 4 / 5 the plant: a shift-change whistle, a crowd and many feet; machinery hum; a clipboard rustle
    n = ns(1.2); tw = np.arange(n) / SR
    ev(T0(4) - 0.05, "shift whistle", fades((np.sin(phase(np.full(n, 523.0))) * 0.5 + np.sin(phase(np.full(n, 659.0))) * 0.4) * (0.8 + 0.2 * np.sin(TAU * 6 * tw)), 0.05, 0.3), -14, -0.3)
    ev(T0(4), "workers", G.babble(T1(5) - T0(4) + 0.3, r, 150, 1.0, 4.0, 0.6), -18, 0)
    ev(T0(4), "plant hum", hum(T1(5) - T0(4) + 0.3, r, 50, 0.5), -18, 0)
    steps(4, "concrete", -6, extra=5)
    steps(5, "concrete", -6, extra=1)
    # 6 the lawn: birds; the gulp on "swallowed"; the gasp of the congressman
    ev(T0(6), "lawn birds", G.bird_chirps(T1(6) - T0(6) + 0.3, r, 0.6), -17, 0.3)
    steps(6, "grass", -6)
    ev(wt(4, "swallowed") + 0.02, "gulp", gulp(r), -6, 0.1)
    ev(wt(4, "budget") - 0.1, "gasp", G.whoa(r, 140, 0.35), -14, -0.2)
    # 7 / 8 the pad: wind, the clank of the tower, the crowd on the viewing road; a kid's laugh
    ev(T0(7), "pad wind", G.breeze(T1(8) - T0(7) + 0.3, r, 0.9, 0.3, 700), -13, 0)
    for k in range(3): ev(T0(7) + 0.4 + k * 0.9, "tower clank", G.hammer_hit(r, 0.4), -22, -0.4 + 0.4 * k)
    steps(7, "concrete", -6)
    ev(T0(8), "viewing crowd", G.babble(T1(8) - T0(8) + 0.3, r, 160, 1.0, 4.0, 0.6), -20, 0)
    steps(8, "asphalt", -6, extra=2)
    # 9-11 the rooms: mainframe hum, relays and tape whirr; the loom needles; the sewing machines
    ev(T0(9), "mainframes", hum(T1(9) - T0(9) + 0.3, r, 60, 0.6) + relays(T1(9) - T0(9) + 0.3, r) + whirr(T1(9) - T0(9) + 0.3, r), -12, -0.2)
    steps(9, "lino", -6)
    for k in range(int((T1(10) - T0(10)) / 0.22)): ev(T0(10) + 0.05 + k * 0.22, "needle", G.clink(r, 3600 + 300 * (k % 3), 0.06), -15, (-0.3, 0.3)[k % 2])
    ev(T0(10), "room tone", hum(T1(10) - T0(10) + 0.3, r, 60, 0.3), -22, 0)
    steps(10, "lino", -6)
    ev(T0(11), "sewing", sewing(T1(11) - T0(11) + 0.3, r), -12, 0.2)
    ev(T0(11) + 0.3, "hanger", G.clink(r, 2600, 0.2), -14, 0.2)
    steps(11, "lino", -6)
    # 12 the pad at night, 1967: crickets, the floodlight hum; slow steps; nothing else
    ev(T0(12), "night crickets", G.crickets(T1(12) - T0(12) + 0.3, r, 2), -18, 0)
    ev(T0(12), "flood hum", hum(T1(12) - T0(12) + 0.3, r, 120, 0.2), -26, 0)
    steps(12, "concrete", -8)
    # 13 the walkout: applause, camera shutters, the ventilators; suited boots
    ev(T0(13), "applause", G.applause(T1(13) - T0(13) + 0.4, r, 40), -15, 0)
    for k in range(5): ev(T0(13) + 0.2 + k * 0.33, "shutter", shutter(r), -14, (-0.5, 0.4, -0.2, 0.5, 0.0)[k])
    ev(T0(13), "ventilators", hiss(T1(13) - T0(13) + 0.2, r), -18, 0)
    steps(13, "suit", -5, extra=2)
    # 14 the landing: the engine roar dying away, radio beeps, dust hiss, the contact thud
    ev(T0(14) - 0.2, "descent engine", rumble(TOUCH - T0(14) + 0.2, r), -9, 0)
    for tb in (T0(14) + 0.6, T0(14) + 2.0, TOUCH + 0.6): ev(tb, "radio beep", beep(r), -18, 0.3)
    ev(TOUCH - 1.4, "dust", fades(bp(r.standard_normal(ns(1.8)), 1500, 6000) * np.linspace(0.2, 1, ns(1.8)) ** 2 * 0.3, 0.1, 0.4), -16, 0)
    ev(TOUCH, "contact", thump(r, 0.5) * 1.6, -4, 0)
    # 15 the TV window at night: the broadcast crackle and beeps, crickets, a car far off; shoes on the sidewalk
    ev(T0(15), "tv static", static(T1(15) - T0(15) + 0.2, r), -18, 0.2)
    ev(T0(15) + 0.5, "tv beep", beep(r) * 0.6, -22, 0.2)
    ev(T0(15), "street night", G.crickets(T1(15) - T0(15) + 0.3, r, 2) * 0.6 + G.breeze(T1(15) - T0(15) + 0.3, r, 0.3, 0.1, 500), -20, 0)
    steps(15, "concrete", -6, extra=1)
    # 16-21 the Moon: breathing in the helmet, radio beeps, soft dust thumps (no wind, no echo)
    ev(T0(16), "breath", breath(T1(17) - T0(16) + 0.3, r), -18, 0)
    ev(T0(16) + 0.15, "radio beep", beep(r), -20, 0.2)
    steps(16, "dust", -3)
    steps(17, "dust", -4, lope=True)
    # 18 the cabin: panel hum, the pen squeak, the breaker click on "pushed"
    ev(T0(18), "cabin hum", hum(T1(18) - T0(18) + 0.3, r, 400, 0.4), -22, 0)
    ev(wt(12, "pushed") - 0.2, "pen", bp(r.standard_normal(ns(0.25)), 2500, 7000) * np.exp(-tt(0.25) / 0.08) * 0.3, -18, 0.1)
    ev(wt(12, "pushed") + 0.12, "breaker click", click(r, 1600), -6, 0.1)
    ev(T0(19), "breath", breath(T1(19) - T0(19) + 0.3, r, 0.4), -20, 0)
    steps(19, "dust", -4, extra=4, lope=True)
    ev(T0(19) + 0.1, "radio beep", beep(r), -20, -0.2)
    ev(T0(20) + 0.4, "radio beep", beep(r) * 0.5, -26, 0.3)
    ev(T0(21), "breath", breath(T1(21) - T0(21) + 0.3, r, 0.3), -20, 0)
    steps(21, "dust", -4, lope=True)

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
    n_fade = ns(0.5); out[:, -n_fade:] *= np.linspace(1, 0, n_fade) ** 2
    write_wav(os.path.join(HERE, "mix.wav"), out)
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# How America Walked to the Moon: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
