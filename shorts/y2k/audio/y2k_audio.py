# Sound for "The Two Missing Digits" (Y2K): synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and
# an ORIGINAL score (our own 100 bpm groove in F major, no existing tune): a tine electric piano, a synth bass, a drum
# machine, plucks and a glockenspiel hook of our own built on two repeated notes (the two digits). The full groove for
# 1999, piano and vibes for the sixties, a glock run on the odometer roll-over, a music-box phrase for "nineteen hundred",
# a minor groove for the century counting backwards, a riser on the plane into a hush where only the clock ticks, a crash
# and the full band at midnight, one deadpan chord for the video store, a tape-stop as the slot machines go dark, warm
# chords for "nothing happened", and a final suspended chord that doesn't quite resolve for 2038.
# SFX: footsteps on the walkers' actual footfalls (picture timeline), the board's lamps buzzing on each blink, the 1960s
# machine room (fans, tape drives in bursts, relays), the keypunch, the odometer's drums, CRT thunks in a wave, a mains
# buzz stuttering with the flicker, a trolley, jets idling and the metal airstairs, the NYE crowd, ticks, horns,
# launches and bangs, a dot-matrix receipt printer, the slot hall powering down, dawn birds, server fans and a marker.
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/y2k/scripts/export_timeline.sh first) python3 y2k_audio.py
import os, sys, json, shutil
import numpy as np
from scipy.ndimage import uniform_filter1d, maximum_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, make_ir, convolve_st,
                 integrated, momentary_max, true_peak, read_wav, write_wav, dbg, lra)
import instruments as I
import sfx_gen as G

ROOT = os.path.dirname(HERE)
HF = os.path.join(ROOT, '..', '..', 'hyperframes-video', 'y2k')
TL = json.load(open(os.path.join(HF, 'assets', 'data', 'timeline.json')))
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
BT = TL['beats']
T_CARD, T_ROLL, T_SEPIA0, T_SEPIA1 = BT['card'], BT['roll'], BT['sepia0'], BT['sepia1']
T_FLICK0, T_FLICK1, T_MIDNIGHT, T_RECEIPT, T_DARK, T_CIRCLE = BT['flick0'], BT['flick1'], BT['midnight'], BT['receipt'], BT['dark'], BT['circle']
WORDS = json.load(open(os.path.join(ROOT, 'voice', 'words.json')))
def wt(i, w, n=0):
    for x in WORDS:
        if x['sent'] == i and x['w'] == w:
            if n == 0: return x['s']
            n -= 1
    raise KeyError((i, w))
m2f = I.m2f
def tstop(i):
    w = TL['walks'][str(i)]
    return SP0(i) + w['delay'] + (w['stop'] / w['v'] if w['stop'] else 1e9)

# ---------------------------------------------------------------- instruments of our own
_EP = {}
def epiano(f, vel=0.55, dur=None):
    """a tine electric piano: FM bell-tone with a decaying index, a second partial and a short tine ping"""
    dur = dur or float(np.clip(2.4 * (262 / f) ** 0.4, 0.9, 3.6))
    key = (round(f, 2), round(vel, 2), round(dur, 2))
    if key in _EP: return _EP[key]
    t = tt(dur)
    idx = (0.5 + 1.6 * vel) * np.exp(-t / 0.22) + 0.25
    m = np.sin(TAU * f * t)
    y = np.sin(TAU * f * t + idx * m) + 0.22 * np.sin(TAU * 2 * f * t + 0.5 * idx * m) * np.exp(-t / 0.5)
    if f * 13 < 16000: y += 0.16 * vel * np.sin(TAU * f * 13.0 * t) * np.exp(-t / 0.012)
    tau = float(np.clip(1.5 * (262 / f) ** 0.5, 0.4, 3.0))
    y = lp(y * (0.6 * np.exp(-t / (tau * 0.3)) + 0.4 * np.exp(-t / tau)), 2500 + 3500 * vel) * vel
    out = fades(y, 0.002, 0.06); _EP[key] = out
    return out

def cut(x, d, fo=0.04):
    """shorten a note to d seconds with a release fade"""
    x = np.asarray(x); n = ns(d)
    return fades(x[..., :n], 0.0, fo) if x.shape[-1] > n else x

def sbass(f, dur, vel=0.7):
    """a synth bass: a filtered saw with a plucky filter blip and a sine sub, soft-clipped"""
    n = ns(dur + 0.04); t = np.arange(n) / SR
    saw = 2 * ((f * t) % 1.0) - 1
    y = lp(saw, 420) * 0.6 + lp(saw, 1600) * 0.5 * np.exp(-t / 0.06) + np.sin(TAU * f * t) * 0.55
    env = np.minimum(1, t / 0.004) * (0.75 + 0.25 * np.exp(-t / 0.12))
    rl = ns(0.04); env[-rl:] *= np.linspace(1, 0, rl)
    return np.tanh(y * env * 1.4) * vel * 0.8

_DR = {}
def kick(vel=0.9):
    if 'k' not in _DR:
        t = tt(0.45); f = 48 + 110 * np.exp(-t / 0.035)
        y = np.sin(phase(f)) * np.exp(-t / 0.2) + lp(rng(3).standard_normal(len(t)), 3000) * np.exp(-t / 0.004) * 0.3
        _DR['k'] = fades(np.tanh(y * 1.3), 0.001, 0.05)
    return _DR['k'] * vel
def clap(vel=0.6, v=0):
    key = ('c', v % 6)
    if key not in _DR:
        r = rng(40 + v % 6); n = ns(0.35); y = np.zeros(n)
        for k, d in enumerate((0, 0.011, 0.022)):
            i = ns(d); m = n - i
            y[i:] += bp(r.standard_normal(m), 900, 2800) * np.exp(-np.arange(m) / SR / (0.006 if k < 2 else 0.09))
        sn = I.snare(0.5, r, 0.25, 1.1, 0.6); m = min(n, len(sn)); y[:m] += sn[:m] * 0.5
        _DR[key] = fades(y * 0.6, 0.001, 0.05)
    return _DR[key] * vel
def hat(vel=0.4, open_=False, v=0):
    key = ('h', open_, v % 8)
    if key not in _DR:
        r = rng(60 + v % 8); d = 0.32 if open_ else 0.06; t = tt(d)
        metal = sum(np.sign(np.sin(TAU * f * t + r.uniform(0, TAU))) for f in (317, 421, 553, 637, 789, 913)) / 6
        y = hp(metal * 0.5 + r.standard_normal(len(t)) * 0.6, 7000) * np.exp(-t / (0.1 if open_ else 0.018))
        _DR[key] = fades(y, 0.0005, 0.02)
    return _DR[key] * vel

# ---------------------------------------------------------------- score
class Score:
    def __init__(self): self.dry = np.zeros((2, N)); self.wet = np.zeros((2, N))
    def add(self, x, t, p=0.0, g=1.0, send=0.2, until=None):
        if t >= DUR or t < -1: return
        x = np.asarray(x, np.float64)
        if until is not None:
            if t >= until: return
            x = cut(x, until - t, 0.03)
        y = (pan(x, p) if x.ndim == 1 else x) * g
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m > 0: self.dry[:, i:i + m] += y[:, :m]; self.wet[:, i:i + m] += y[:, :m] * send

BPM = 100
BEAT = 60 / BPM
STEP = BEAT / 4
BAR = 4 * BEAT
SWING = 0.1 * STEP
# our own progressions in F, (bass, voicing): Fmaj9 Dm9 Bbmaj9 C11 / Dm Bbmaj7 Gm7 A7
CH_MAJ = [(41, [57, 60, 64, 67]), (38, [53, 57, 60, 64]), (34, [57, 60, 62, 65]), (36, [55, 58, 62, 65])]
CH_MIN = [(38, [53, 57, 62, 65]), (34, [53, 57, 58, 62]), (43, [53, 58, 62, 65]), (45, [52, 55, 61, 64])]
# our own hook (four bars, 16th steps: (step, midi, length)): two repeated notes up front, like the two digits
HOOK = [[(0, 72, 2), (2, 72, 2), (4, 69, 2), (6, 65, 2), (8, 67, 4), (12, 69, 4)],
        [(0, 70, 3), (3, 69, 3), (6, 67, 2), (8, 65, 8)],
        [(0, 72, 2), (2, 72, 2), (4, 74, 2), (6, 72, 2), (8, 76, 4), (12, 74, 4)],
        [(0, 72, 6), (8, 69, 2), (10, 67, 2), (12, 65, 4)]]
BASS = {0: (0, 3), 3: (0, 2), 6: (12, 2), 8: (0, 3), 11: (0, 2), 14: (7, 2)}


def groove(S, t0, t1, level, chords=CH_MAJ, hook=None, g=1.0, until=None, r=None, hats=1.0):
    """the band from t0 to t1 on the global 16th grid. level 0: piano chords; 1: + bass and hats; 2: + kick and clap;
    3: + pad and plucked arpeggio, 16th hats. hook: None / 'glock' / 'ep' / 'pluck'"""
    r = r or rng(7); until = until if until is not None else t1 + 3
    k0, k1 = int(np.ceil(t0 / STEP - 1e-6)), int(np.floor(t1 / STEP - 1e-6))
    for k in range(k0, k1 + 1):
        bar, s = k // 16, k % 16
        t = k * STEP + (SWING if s % 2 else 0.0)
        root, vo = chords[bar % len(chords)]
        if level == 0:
            if s == 0: [S.add(epiano(m2f(n), 0.42, BAR * 1.1), t + 0.012 * j, -0.2 + 0.13 * j, 0.36 * g, 0.3, until) for j, n in enumerate(vo)]
            if s == 8 and bar % 2: [S.add(epiano(m2f(n + 12), 0.3), t + 0.01 * j, 0.2, 0.18 * g, 0.3, until) for j, n in enumerate(vo[1:3])]
        else:
            if s == 0: [S.add(cut(epiano(m2f(n), 0.45), BEAT * 1.4), t + 0.01 * j, -0.2 + 0.13 * j, 0.3 * g, 0.25, until) for j, n in enumerate(vo)]
            if s in (6, 10) or (s == 14 and bar % 2):
                [S.add(cut(epiano(m2f(n), 0.38), 0.24), t + 0.006 * j, -0.15 + 0.1 * j, 0.24 * g, 0.25, until) for j, n in enumerate(vo)]
            if s in BASS:
                iv, ln = BASS[s]; S.add(sbass(m2f(root + iv), ln * STEP * 0.92, 0.7), t, 0, 0.42 * g, 0.05, until)
            if s % 2 == 0: S.add(hat(0.22 + (0.1 if s % 4 == 2 else 0), False, k), t, 0.3, 0.5 * g * hats, 0.1, until)
            elif level >= 3: S.add(hat(0.12, False, k), t, 0.3, 0.5 * g * hats, 0.1, until)
        if level >= 2:
            if s in (0, 6, 10) or (s == 8 and bar % 2): S.add(kick(0.85 if s == 0 else 0.7), t, 0, 0.55 * g, 0.03, until)
            if s in (4, 12): S.add(clap(0.6, k), t, 0.05, 0.45 * g, 0.25, until)
            if s == 14 and bar % 2 == 0: S.add(hat(0.25, True, k), t, 0.3, 0.45 * g * hats, 0.15, until)
        if level >= 3:
            if s == 0: S.add(I.pad([m2f(n) for n in vo], BAR, 0.35, r, 0.3, 0.6, 1300, 7), t, 0, 0.14 * g, 0.4, until)
            if s % 2 == 0:
                seq = [vo[0], vo[1], vo[2], vo[3], vo[2] + 12, vo[3], vo[2], vo[1]]
                S.add(I.pluck(m2f(seq[(s // 2) % 8] + 12), 0.5, r, 0.4, 0.6), t, -0.35, 0.16 * g, 0.3, until)
        if hook:
            for (st_, n, ln) in HOOK[bar % 4]:
                if st_ != s: continue
                d = ln * STEP
                if hook == 'glock': S.add(I.glock(m2f(n + 12), 0.5, r, 1.2), t, 0.15, 0.28 * g, 0.35, until); S.add(cut(epiano(m2f(n), 0.5), d * 1.1), t, 0.15, 0.2 * g, 0.3, until)
                elif hook == 'ep': S.add(cut(epiano(m2f(n + 12), 0.5), d * 1.2), t, 0.15, 0.3 * g, 0.35, until)
                elif hook == 'pluck': S.add(I.pluck(m2f(n + 12), 0.6, r, 0.6, 0.7), t, 0.15, 0.3 * g, 0.3, until)
                elif hook == 'vibes': S.add(I.vibes(m2f(n + 12), 0.5, r, 1.4), t, 0.15, 0.32 * g, 0.35, until)

def riser(dur, r):
    t = tt(dur); n = len(t); u = t / dur
    y = hp(r.standard_normal(n), 900) * u ** 2.2 * 0.25 + np.sin(phase(220 * 2 ** (2 * u))) * u ** 2 * 0.12
    return fades(y, 0.05, 0.01)

def tape_stop(x, t0, dur=0.7):
    """after t0 the tape slows to a halt over dur, then silence"""
    i0 = ns(t0); n = ns(dur); u = np.arange(n) / n
    pos = i0 + np.cumsum((1 - u) ** 1.6)
    y = x.copy(); idx = np.arange(x.shape[1])
    seg = np.stack([np.interp(pos, idx, x[c]) for c in range(2)])
    m = min(n, x.shape[1] - i0)
    y[:, i0:i0 + m] = seg[:, :m] * (1 - u[:m] ** 3); y[:, i0 + m:] = 0
    return y
def musicbox(f, vel=0.5, r=None):
    """an old music-box tine for the sepia 1900 moment: a bright inharmonic pluck, slightly detuned"""
    t = tt(1.4); y = np.sin(TAU * f * t) + 0.35 * np.sin(TAU * f * 4.07 * t) * np.exp(-t / 0.08) + 0.12 * np.sin(TAU * f * 6.8 * t) * np.exp(-t / 0.03)
    return fades(y * np.exp(-t / 0.45) * vel * 0.5, 0.001, 0.1)

def compose():
    S, r = Score(), rng(1999)
    # A 1999: the full groove with the hook on glock under "two missing digits"
    S.add(I.cymbal(0.3, r, 2.0, 1.2), 0.0, 0, 0.18, 0.4)
    groove(S, 0.0, s_(1) - 0.05, 2, hook='glock', r=r)
    # B the sixties: piano and bass with soft hats, the hook on vibes (a cooler, older colour)
    groove(S, s_(1) - 0.05, s_(3) - 0.05, 1, hook='vibes', r=r, hats=0.6)
    # C the odometer: level 1; on the roll a glock run up and a ding
    groove(S, s_(3) - 0.05, T_ROLL, 1, r=r, hats=0.7)
    for j, n in enumerate([65, 69, 72, 77, 81]): S.add(I.glock(m2f(n + 12), 0.5, r, 1.2), T_ROLL + 0.05 + 0.07 * j, -0.2 + 0.1 * j, 0.22, 0.35)
    groove(S, T_ROLL + 0.45, s_(4) - 0.05, 1, r=r, hats=0.7)
    # D "nineteen hundred": the band drops to one held chord, a music box plays an old-time phrase of our own
    for j, n in enumerate(CH_MAJ[0][1]): S.add(epiano(m2f(n), 0.38, 3.5), s_(4) - 0.05 + 0.012 * j, -0.2 + 0.13 * j, 0.26, 0.35)
    for k, (dt, n) in enumerate([(0.0, 77), (0.3, 81), (0.6, 84), (0.9, 81), (1.2, 79), (1.65, 77)]):
        S.add(musicbox(m2f(n), 0.55, r), T_SEPIA0 + 0.1 + dt, 0.2, 0.42, 0.45)
    # E "a whole century backwards": minor groove with the flicker, tension
    groove(S, s_(5) - 0.05, s_(6) - 0.05, 2, chords=CH_MIN, r=r, hats=0.9)
    # F retired programmers: the groove again, the hook on pluck; G stockpiling: nervous minor, level 1
    S.add(I.cymbal(0.35, r, 2.0, 1.2), np.ceil((s_(6) - 0.05) / STEP) * STEP, 0, 0.18, 0.4)
    groove(S, s_(6) - 0.05, s_(7) - 0.05, 2, hook='pluck', r=r)
    groove(S, s_(7) - 0.05, s_(8) - 0.05, 1, chords=CH_MIN, r=r, hats=0.8)
    # H the plane: level 2 on the C chord with a riser into midnight; a held hush on "Then midnight came"
    groove(S, s_(8) - 0.05, T_MIDNIGHT - 0.9, 2, chords=[CH_MAJ[3]], r=r, until=T_MIDNIGHT - 0.85)
    S.add(riser(T_MIDNIGHT - s_(8) - 0.85, r), s_(8) - 0.05, 0, 0.32, 0.3)
    # I midnight: a crash and the full band with the hook; "almost nothing broke"
    tI = T_MIDNIGHT + 0.12
    S.add(I.cymbal(0.7, r, 2.8, 1.3), tI, 0, 0.32, 0.4); S.add(kick(1.0), tI, 0, 0.6, 0.05)
    groove(S, tI, s_(11) - 0.05, 3, hook='glock', r=r)
    # J the video store: one deadpan held chord, two glock notes after the line
    for j, n in enumerate(CH_MAJ[1][1]): S.add(epiano(m2f(n), 0.4, 3.5), s_(11) - 0.05 + 0.012 * j, -0.2 + 0.13 * j, 0.28, 0.35)
    S.add(I.pad([m2f(n) for n in CH_MAJ[1][1]], e_(11) + 0.3 - s_(11), 0.3, r, 0.6, 0.6, 900, 6), s_(11), 0, 0.1, 0.4)   # a soft bed under the deadpan line
    S.add(I.glock(m2f(84), 0.5, r, 1.2), e_(11) + 0.1, 0.2, 0.28, 0.4); S.add(I.glock(m2f(89), 0.5, r, 1.6), e_(11) + 0.1 + STEP * 2, 0.2, 0.28, 0.4)
    # K the slot hall: the groove, then a tape-stop as the machines go dark
    SB = Score()
    groove(SB, s_(12) - 0.05, T_DARK + 1.0, 2, r=r)
    S.dry += tape_stop(SB.dry, T_DARK + 0.05, 0.7); S.wet += tape_stop(SB.wet, T_DARK + 0.05, 0.7)
    # L "nothing happened because...": warm piano chords and a pad
    tL = max(T_DARK + 0.9, s_(13) - 0.1)
    groove(S, tL, s_(14) - 0.05, 0, r=r)
    S.add(I.pad([m2f(n) for n in [53, 60, 65, 69, 72]], s_(14) - tL, 0.35, r, 0.8, 1.0, 1200, 7), tL, 0, 0.16, 0.4)
    # M the next date: the groove with the hook, ending on a suspended chord that doesn't quite resolve (2038 is coming)
    tM = s_(14) - 0.05; tz = e_(14) + 0.15
    S.add(I.cymbal(0.4, r, 2.2, 1.2), np.ceil(tM / STEP) * STEP, 0, 0.2, 0.4)
    groove(S, tM, tz - 0.05, 2, hook='ep', r=r, until=tz + 0.1)
    for j, n in enumerate([41, 53, 60, 65, 67, 70, 72]): S.add(epiano(m2f(n), 0.5, 4.0), tz + 0.02 * j, -0.35 + 0.1 * j, 0.3, 0.4)
    S.add(I.pad([m2f(n) for n in [53, 60, 65, 67, 70]], max(0.5, DUR - tz), 0.4, r, 0.2, 0.8, 1400, 7), tz, 0, 0.18, 0.45)
    S.add(I.glock(m2f(84), 0.5, r, 2.5), tz + 0.02, 0.2, 0.22, 0.4)
    ir = make_ir(1.8, 5, hf=0.6)
    out = S.dry + convolve_st(S.wet, ir)[:, :N]
    i0, i1 = ns(T_MIDNIGHT - 0.85), ns(T_MIDNIGHT + 0.1)   # the hush before midnight: only the clock ticks
    out[:, i0:i1] *= np.clip(1 - np.arange(i1 - i0) / ns(0.15), 0, 1)
    return out


# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def foot(kind, r):
    if kind == "concrete": return hp(G.stroll_step(r, 0.3), 200) * 0.8
    if kind == "asphalt": return lp(hp(G.stroll_step(r, 0.5), 150), 5000) * 0.75
    if kind == "carpet": return lp(G.stroll_step(r, 0.2), 800) * 0.55
    if kind == "lino": return lp(hp(G.stroll_step(r, 0.35), 180), 6000) * 0.7
    if kind == "wood": return lp(G.boot(r, 0.35), 2500) * 0.6
    if kind == "snow":
        n = ns(0.3); t = tt(0.3); y = lp(G.stroll_step(r, 0.6), 1200) * 0.4
        out = np.zeros(max(len(y), n)); out[:len(y)] += y
        out[:n] += bp(r.standard_normal(n), 1200, 6000) * np.abs(smooth_noise(n, r, 180)) ** 1.5 * np.exp(-t / 0.07) * 0.5
        return out
    return G.stroll_step(r, 0.5)

def steps(i, kind, db, p=0.0, r=None, extra=0):
    """the lead walker's footfalls (phase 0 / 0.5 of a 1 Hz cycle) while moving and on screen; extra = followers"""
    r = r or rng(100 + i)
    off = TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + TL['walks'][str(i)]['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, tstop(i))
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
def wind(dur, r, lvl=1.0, gust=0.35, bright=900): return G.breeze(dur, r, lvl, gust, bright)
def murmur(dur, r, voices=5, lvl=1.0, rate=(3.0, 4.5)):
    y = np.zeros(ns(dur))
    for k in range(voices): y += G.babble(dur, r, r.uniform(100, 220), r.uniform(0.9, 1.2), r.uniform(*rate), r.uniform(0.3, 0.6)) * r.uniform(0.6, 1.0)
    return fades(y / np.sqrt(voices) * lvl, 0.4, 0.4)
def whoosh(r, dur=0.5): return G.whoosh(dur, r, 0.25, 300, 1600, 0.7, 0.3, 0.15)
def roomtone(dur, r, hum=60.0):
    n = ns(dur); t = np.arange(n) / SR
    return fades(lp(colored(n, r, 1.0), 400) * 0.15 + (np.sin(TAU * hum * t) + 0.4 * np.sin(TAU * 2 * hum * t)) * 0.03, 0.3, 0.3)
def engine(dur, r, f=34.0, lvl=1.0):
    n = ns(dur); t = np.arange(n) / SR
    y = lp(np.sign(np.sin(TAU * f * t + 0.3 * np.sin(TAU * 3 * t))) * 0.3 + colored(n, r, 1.0) * 0.4, 500)
    return fades(y * lvl, 0.2, 0.3)
def tv_voice(dur, r): return fades(lp(bp(G.babble(dur, r, 125, 1.0, 4.4, 0.85), 300, 3400), 2400) * 1.2, 0.2, 0.2)

def modem(dur, r):
    """the dial-up handshake squeezed into the pause: dial tone, DTMF digits, the 2100 Hz answer tone with its phase
    reversal, the FSK warble, two line-probe 'bongs', then the scrambled training hiss; through a small speaker"""
    n = ns(dur); y = np.zeros(n); sc = dur / 2.7
    def put(a, x):
        i = ns(a * sc); m = min(n - i, len(x))
        if m > 0: y[i:i + m] += x[:m]
    d = tt(0.18 * sc); put(0.0, fades((np.sin(TAU * 350 * d) + np.sin(TAU * 440 * d)) * 0.25, 0.005, 0.01))
    LOW, HIGH = (697, 770, 852, 941), (1209, 1336, 1477)
    for k in range(5):
        d = tt(0.06 * sc); put(0.21 + k * 0.085, fades((np.sin(TAU * LOW[r.integers(4)] * d) + np.sin(TAU * HIGH[r.integers(3)] * d)) * 0.3, 0.003, 0.005))
    d = tt(0.36 * sc); ph = TAU * 2100 * d + np.pi * (d > 0.18 * sc)
    put(0.66, fades(np.sin(ph) * (0.8 + 0.2 * np.sin(TAU * 15 * d)) * 0.45, 0.01, 0.01))
    d = tt(0.28 * sc); bits = r.integers(0, 2, int(len(d) / SR * 300) + 4); b = bits[(d * 300).astype(int)]
    put(1.02, fades(np.sin(phase(np.where(b, 1850.0, 1650.0))) * 0.35 + np.sin(phase(np.where(np.roll(b, 3), 1180.0, 980.0))) * 0.25, 0.005, 0.005))
    for k, a in enumerate((1.30, 1.51)):
        d = tt(0.19 * sc); comb = sum(np.sin(TAU * 150 * m * d + r.uniform(0, TAU)) for m in range(2, 25) if not (k and m % 3 == 0))
        put(a, fades(comb / 8 * 0.6, 0.004, 0.02))
    d = tt(0.9 * sc); hiss = bp(r.standard_normal(len(d)), 300, 3400) * (0.75 + 0.25 * smooth_noise(len(d), r, 25))
    car = np.sin(phase(1800 + 300 * np.sign(np.sin(TAU * 12 * d)))) * np.exp(-d / 0.3) * 0.3
    put(1.72, fades(hiss * 0.5 + car, 0.01, 0.05))
    return fades(np.tanh(bp(y, 300, 3400) * 1.6) * 0.7, 0.002, 0.03)
def receiver_hiss(dur, r):
    n = ns(dur); y = bp(r.standard_normal(n), 600, 2800) * (0.7 + 0.3 * smooth_noise(n, r, 20))
    y += np.sin(phase(1800 + 300 * np.sign(np.sin(TAU * 12 * tt(dur))))) * 0.15
    return fades(np.tanh(y * 1.5) * 0.4, 0.01, 0.15)
def keyclick(r):
    t = tt(0.05); n = len(t)
    y = bp(r.standard_normal(n), 1500, 6000) * np.exp(-t / 0.005) + np.sin(TAU * r.uniform(1800, 2600) * t) * np.exp(-t / 0.008) * 0.3
    return fades(y + lp(r.standard_normal(n), 400) * np.exp(-t / 0.01) * 0.5, 0.0005, 0.01)
def handset(r):
    t = tt(0.25); n = len(t)
    y = modal(0.25, [(420, 1.0, 0.03), (960, 0.5, 0.02), (1730, 0.3, 0.015)], r) + lp(r.standard_normal(n), 300) * np.exp(-t / 0.02) * 0.6
    kc = keyclick(r); i = ns(0.06); y[i:i + len(kc)] += kc[:n - i] * 0.5
    return fades(y * 0.6, 0.0005, 0.03)
def coins(r):
    y = np.zeros(ns(0.6))
    for k, d in enumerate((0.0, 0.09, 0.15, 0.31)):
        c = G.clink(r, r.uniform(2400, 3600), 0.12, 0.8); i = ns(d); m = min(len(c), len(y) - i); y[i:i + m] += c[:m] * (1 - 0.15 * k)
    return y
def metal_clank(r, f=640.0):
    return fades(modal(0.5, [(f, 1.0, 0.12), (f * 2.31, 0.6, 0.08), (f * 3.9, 0.4, 0.05), (f * 5.4, 0.2, 0.03)], r) * 0.5, 0.0005, 0.05)
def disc_clatter(dur, r): return fades(bp(G.rattle(dur, r, 18.0), 1200, 7000) * 0.6, 0.01, 0.05)
def brickring(dur, r):
    t = np.arange(ns(dur)) / SR; f = np.where((t * 16) % 1 < 0.5, 1046.0, 1318.0)
    gate = uniform_filter1d(((t % 1.6) < 0.9).astype(float), ns(0.005))
    return fades(bp(np.sign(np.sin(phase(f))) * 0.3, 500, 3500) * gate * 0.5, 0.005, 0.05)
def rain(dur, r, lvl=1.0):
    n = ns(dur); y = hp(lp(colored(n, r, 0.5), 6000), 800) * 0.18
    drops = [bp(rng(k).standard_normal(ns(0.012)), 1800, 7000) * np.exp(-tt(0.012) / 0.002) for k in range(6)]
    for p in r.integers(0, n - ns(0.02), int(dur * 70)):
        d = drops[r.integers(6)]; y[p:p + len(d)] += d * r.uniform(0.1, 0.5)
    return fades(y * lvl, 0.4, 0.4)
def tape_rip(r, dur=0.55):
    t = tt(dur); n = len(t)
    env = np.clip(t / 0.02, 0, 1) * np.clip((dur - t) / 0.05, 0, 1)
    y = bp(r.standard_normal(n), 1200, 7000) * (0.4 + 0.6 * np.abs(np.sin(TAU * (40 + 60 * t / dur) * t))) * env
    return fades(y * 0.5 + np.sin(phase(1400 + 900 * t / dur)) * 0.05 * env, 0.005, 0.03)
def box_thump(r):
    t = tt(0.3); n = len(t)
    return fades(lp(r.standard_normal(n), 400) * np.exp(-t / 0.03) * 0.6 + np.sin(TAU * 110 * t) * np.exp(-t / 0.06) * 0.5, 0.0005, 0.05)
def car_pass(dur, r, tc, dist=7.0, v=13.0):
    n = ns(dur); t = np.arange(n) / SR; d = np.sqrt(dist ** 2 + (v * (t - tc)) ** 2); amp = dist / d
    tire = bp(colored(n, r, 0.8), 250, 3000) * 0.5
    eng = engine(dur, r, 30, 0.6)
    return fades((tire + eng[:n]) * amp, 0.2, 0.3)
def ding(r, f=2200.0, dur=1.2):
    y = modal(dur, [(f, 1.0, 0.5), (f * 2.76, 0.4, 0.2), (f * 5.4, 0.2, 0.1)], r)
    return fades(y / np.abs(y).max() * 0.5, 0.001, 0.2)
def register(r):
    y = np.zeros(ns(1.4)); dr = G.rattle(0.25, r, 40.0) * 0.4; y[:len(dr)] += dr
    dg = ding(r, 2350, 1.2); y[ns(0.12):ns(0.12) + len(dg)] += dg[:len(y) - ns(0.12)]
    return y
def paper(dur, r, lvl=1.0):
    n = ns(dur); y = bp(colored(n, r, 0.3), 1500, 8000) * np.abs(smooth_noise(n, r, 30)) ** 2 * 0.6
    return fades(y * lvl, 0.3, 0.3)
def stretch(r, dur=0.7):
    t = tt(dur); u = t / dur
    y = np.sin(phase(260 + 700 * u ** 1.5)) * (0.6 + 0.4 * np.abs(smooth_noise(len(t), r, 60))) * u ** 1.5
    return fades(bp(y, 200, 3000) * 0.25, 0.05, 0.005)
def pop(r):
    t = tt(0.8); n = len(t)
    crack = hp(r.standard_normal(n), 2000) * np.exp(-t / 0.004)
    thump = np.sin(phase(60 + 220 * np.exp(-t / 0.05))) * np.exp(-t / 0.06)
    pfft = bp(r.standard_normal(n), 400, 4000) * np.exp(-t / 0.12) * 0.4
    return fades(crack * 0.9 + thump * 0.8 + pfft, 0.0005, 0.1)
def chime(r, k):
    notes = [(1568, 2093), (1319, 1760), (2093, 2637), (1175, 1568)][k % 4]
    y = np.zeros(ns(0.8))
    for j, f in enumerate(notes):
        t = tt(0.6); x = (np.sin(TAU * f * t) + 0.3 * np.sin(TAU * 2 * f * t)) * np.exp(-t / 0.18); i = ns(0.09 * j); y[i:i + len(x)] += x[:len(y) - i]
    return fades(y * 0.25, 0.001, 0.05)
def buzz(r):
    t = tt(0.45); g = ((t % 0.22) < 0.16).astype(float)
    return fades(lp(np.sign(np.sin(TAU * 170 * t)), 600) * uniform_filter1d(g, ns(0.005)) * 0.2, 0.002, 0.02)

# ---------------------------------------------------------------- Y2K sound effects of our own
def beep(f=1000.0, dur=0.12, lvl=0.3):
    t = tt(dur); return fades(np.sign(np.sin(TAU * f * t)) * 0.5 * lvl + np.sin(TAU * f * t) * 0.5 * lvl, 0.002, 0.01)
def lamp_buzz(dur, r):
    """a big electric sign's hum: 120 Hz buzz with harmonics"""
    n = ns(dur); t = np.arange(n) / SR
    y = sum(np.sin(TAU * 120 * k * t + r.uniform(0, TAU)) / k for k in range(1, 9))
    return fades(lp(y, 1500) * 0.12 + hp(r.standard_normal(n), 3000) * 0.01, 0.01, 0.02)
def machine_room(dur, r):
    """the 1960s computer room: big fans, a low motor hum and a high whine"""
    n = ns(dur); t = np.arange(n) / SR
    y = lp(colored(n, r, 0.9), 900) * 0.25 + (np.sin(TAU * 60 * t) + 0.5 * np.sin(TAU * 180 * t)) * 0.04 + np.sin(TAU * 3150 * t) * 0.004
    return fades(y, 0.3, 0.3)
def tape_whir(dur, r, f=95.0):
    """a tape drive's capstan and reel motors: a whirring tone in bursts (run 1.85 s, pause 1 s, like the reels)"""
    n = ns(dur); t = np.arange(n) / SR
    g = uniform_filter1d((((t * 0.7 + r.uniform(0, 2)) % 2) < 1.3).astype(float), ns(0.08))
    y = (np.sin(phase(f * (1 + 0.02 * np.sin(TAU * 7 * t)))) * 0.25 + bp(r.standard_normal(n), 600, 3000) * 0.12) * g
    return fades(y, 0.05, 0.1)
def relay_clicks(dur, r, rate=6.0):
    n = ns(dur); y = np.zeros(n)
    for p in np.sort(r.uniform(0, dur - 0.05, int(dur * rate))):
        t = tt(0.03); c = bp(r.standard_normal(len(t)), 1500, 6000) * np.exp(-t / 0.003) * r.uniform(0.2, 0.6); i = ns(p); y[i:i + len(c)] += c[:n - i]
    return y
def keypunch(r, dur=1.2):
    """a keypunch: heavy clacks (punch dies) at ~12 per second with the card feed thump at the start"""
    n = ns(dur); y = np.zeros(n); t0 = 0.0
    th = box_thump(r); y[:len(th)] += th[:n] * 0.6
    t0 = 0.12
    while t0 < dur - 0.06:
        t = tt(0.06); c = (bp(r.standard_normal(len(t)), 900, 5000) * np.exp(-t / 0.006) + np.sin(TAU * 520 * t) * np.exp(-t / 0.01) * 0.4) * r.uniform(0.5, 0.9)
        i = ns(t0); y[i:i + len(c)] += c[:n - i]; t0 += r.uniform(0.07, 0.1)
    return fades(y * 0.6, 0.001, 0.03)
def card_slide(r): return fades(bp(colored(ns(0.25), r, 0.4), 2000, 8000) * np.linspace(0.2, 1, ns(0.25)) * 0.35, 0.01, 0.04)
def odometer_roll(r, dur=0.9):
    """the odometer's drums turning over: a quick run of small mechanical clicks, the last wheel landing with a clunk"""
    n = ns(dur + 0.2); y = np.zeros(n); k = 0; t0 = 0.0
    while t0 < dur:
        c = G.clink(r, r.uniform(2600, 3400), 0.04, 0.6) * 0.5; i = ns(t0); y[i:i + len(c)] += c[:n - i]; t0 += 0.045 + 0.02 * (t0 / dur); k += 1
    cl = metal_clank(r, 900) * 0.6; i = ns(dur); y[i:i + len(cl)] += cl[:n - i]
    return y
def office_tone(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return fades(lp(colored(n, r, 1.0), 600) * 0.15 + np.sin(TAU * 15734 * t) * 0.003 + np.sin(TAU * 120 * t) * 0.01, 0.3, 0.3)
def crt_thunk(r):
    """a CRT monitor switching picture: a degauss 'bwong' (a low hum swell) with a static crackle"""
    t = tt(0.45); n = len(t)
    hum = np.sin(TAU * 60 * t) * np.exp(-t / 0.12) * 0.5 + np.sin(TAU * 120 * t) * np.exp(-t / 0.08) * 0.3
    cr = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.03) * 0.3
    return fades(hum + cr, 0.002, 0.05)
def desk_phone(r, dur=2.0):
    t = np.arange(ns(dur)) / SR
    gate = uniform_filter1d(((t % 2.0) < 1.0).astype(float), ns(0.01))
    y = (np.sin(TAU * 440 * t) + np.sin(TAU * 480 * t)) * (0.6 + 0.4 * np.sign(np.sin(TAU * 20 * t)))
    return fades(bp(y, 400, 3000) * gate * 0.12, 0.005, 0.05)
def zap(r):
    t = tt(0.35); n = len(t)
    y = hp(r.standard_normal(n), 1500) * (np.abs(np.sin(TAU * 60 * t)) ** 4) * np.exp(-t / 0.12) * 0.6 + np.sin(TAU * 120 * t) * np.exp(-t / 0.08) * 0.3
    return fades(y, 0.001, 0.05)
def trolley(dur, r):
    """a supermarket trolley: rattling wire basket and little wheels on asphalt"""
    n = ns(dur)
    y = bp(G.rattle(dur, r, 22.0), 800, 6000) * 0.4 + lp(colored(n, r, 0.6), 700) * 0.3
    return fades(y[:n] * 0.8, 0.2, 0.3)
def door_slam(r):
    t = tt(0.4); n = len(t)
    return fades(lp(r.standard_normal(n), 600) * np.exp(-t / 0.04) * 0.8 + modal(0.4, [(180, 1.0, 0.08), (410, 0.4, 0.05)], r) * 0.4, 0.0005, 0.05)
def jet(dur, r, lvl=1.0):
    """an airliner's engines idling far off: a broadband roar with a high turbine whine"""
    n = ns(dur); t = np.arange(n) / SR
    y = lp(colored(n, r, 0.8), 1200) * 0.35 + np.sin(TAU * 3700 * t + 0.4 * np.sin(TAU * 0.3 * t)) * 0.02 + np.sin(TAU * 7400 * t) * 0.006
    return fades(y * lvl, 0.4, 0.4)
def tick(r): t = tt(0.05); return fades(bp(r.standard_normal(len(t)), 2000, 7000) * np.exp(-t / 0.004) * 0.6, 0.0005, 0.01)
def party_horn(r, f=310.0, dur=0.6):
    t = tt(dur); y = np.sign(np.sin(phase(f * (1 + 0.06 * np.sin(TAU * 6 * t))))) * 0.3
    return fades(bp(y, 400, 4000) * np.minimum(1, t / 0.03), 0.01, 0.08)
def launch(r, dur=0.55):
    t = tt(dur); u = t / dur
    y = np.sin(phase(900 + 1600 * u)) * 0.15 * (0.3 + 0.7 * u) + hp(r.standard_normal(len(t)), 3000) * 0.05
    return fades(y, 0.02, 0.01)
def bang(r, big=1.0):
    t = tt(1.4); n = len(t)
    boom = lp(r.standard_normal(n), 300) * np.exp(-t / 0.25) * 0.9 + np.sin(phase(50 + 90 * np.exp(-t / 0.05))) * np.exp(-t / 0.2) * 0.6
    crack = hp(r.standard_normal(n), 1500) * np.exp(-t / 0.01) * 0.5
    crackle = np.zeros(n)
    for p in r.integers(ns(0.25), ns(1.3), 40): c = hp(r.standard_normal(ns(0.006)), 3000) * r.uniform(0.05, 0.25); crackle[p:p + len(c)] += c
    return fades((boom + crack + crackle) * big, 0.0005, 0.2)
def store_tone(dur, r): return fades(lp(colored(ns(dur), r, 1.0), 500) * 0.12, 0.3, 0.3)
def printer(dur, r):
    """a dot-matrix receipt printer chattering on and on: buzzing print-head lines and paper-feed ratchets"""
    n = ns(dur); t = np.arange(n) / SR
    line = uniform_filter1d(((t % 0.32) < 0.24).astype(float), ns(0.004))
    head = bp(np.sign(np.sin(TAU * 1100 * t)) * (0.5 + 0.5 * np.sign(np.sin(TAU * 37 * t))), 700, 5000) * line * 0.18
    feed = np.zeros(n)
    for p in np.arange(0.25, dur, 0.32):
        c = bp(r.standard_normal(ns(0.04)), 1000, 4000) * np.exp(-tt(0.04) / 0.008) * 0.4; i = ns(p); feed[i:i + len(c)] += c[:n - i]
    return fades(head + feed, 0.01, 0.1)
def slot_jingle(r):
    notes = [[76, 79, 84, 88], [72, 76, 79, 84, 79], [81, 84, 88]][r.integers(3)]
    y = np.zeros(ns(0.9))
    for j, n in enumerate(notes):
        t = tt(0.25); f = m2f(n); x = np.sign(np.sin(TAU * f * t)) * 0.2 * np.exp(-t / 0.08); i = ns(0.08 * j); y[i:i + len(x)] += x[:len(y) - i]
    return fades(bp(y, 500, 6000), 0.001, 0.05)
def slot_hall(dur, r):
    """the hall: an electronic hum and dozens of machines chirping and jingling far and near"""
    n = ns(dur); t = np.arange(n) / SR; y = lp(colored(n, r, 1.0), 500) * 0.1 + np.sin(TAU * 120 * t) * 0.01
    tq = 0.1
    while tq < dur - 0.9:
        j = slot_jingle(r) * r.uniform(0.15, 0.6); i = ns(tq); y[i:i + len(j)] += j[:n - i]; tq += r.uniform(0.15, 0.5)
    return y
def power_down(r, dur=1.4):
    t = tt(dur); u = t / dur
    y = np.sin(phase(420 * (1 - u) ** 1.5 + 30)) * (1 - u) ** 1.2 * 0.4 + lp(r.standard_normal(len(t)), 300) * np.exp(-t / 0.08) * 0.5
    return fades(y, 0.005, 0.1)
def server_hum(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.6), 300, 5000) * 0.18 + np.sin(TAU * 2400 * t) * 0.006 + np.sin(TAU * 120 * t) * 0.02, 0.3, 0.3)
def marker(r, dur=0.7):
    t = tt(dur); n = len(t)
    y = bp(r.standard_normal(n), 2500, 7000) * (0.4 + 0.6 * np.abs(np.sin(TAU * 1.5 * t / dur))) * 0.25 + np.sin(phase(1800 + 400 * np.sin(TAU * t / dur))) * 0.03
    return fades(y, 0.03, 0.05)
def sip(r): return fades(bp(colored(ns(0.4), r, 0.5), 800, 4000) * np.hanning(ns(0.4)) * 0.2, 0.01, 0.02)

def foot2(kind, r):
    if kind == "metal":
        x = G.stroll_step(r, 0.2) * 0.6; m = metal_clank(r, r.uniform(380, 460)) * 0.35; y = np.zeros(max(len(x), len(m))); y[:len(x)] += x; y[:len(m)] += m; return y
    if kind == "tile": return lp(hp(G.stroll_step(r, 0.3), 220), 7000) * 0.75
    return foot(kind, r)

def steps2(i, kind, db, p=0.0, r=None, extra=0, t_end=None, kind2=None, t_switch=None):
    """steps() with an optional end time and a change of floor (the airstairs) at t_switch"""
    r = r or rng(100 + i)
    off = TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + TL['walks'][str(i)]['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, tstop(i), t_end if t_end is not None else 1e9)
    k = int(np.floor((a + off) * 2))
    while True:
        t = k * 0.5 - off; k += 1
        if t >= b: break
        if t < a: continue
        kd = kind2 if (kind2 and t_switch is not None and t >= t_switch) else kind
        ev(t, f"step {kd}", foot2(kd, r), db + (2 if kd == "metal" else 0), p + (0.08 if k % 2 else -0.08))
        for j in range(extra): ev(t + r.uniform(0.06, 0.4), f"steps {kd}", foot2(kd, r), db - 6 - 1.2 * j, r.uniform(-0.5, 0.5))

def build_sfx():
    r = rng(2000)
    for i in range(2, 15):
        if i != 3: ev(T0(i) - 0.25, "transition", whoosh(r), -24, 0)
    L = lambda i: T1(i) - T0(i) + 0.3
    # 1 the financial street: traffic, a hurried murmur, printouts rustling; the board's lamps buzz as they blink
    ev(0, "street", traffic(L(1), r, 0.8), -15, 0)
    ev(0, "office workers", murmur(L(1), r, 5, 0.8, (4.0, 5.0)), -20, 0)
    ev(0, "printouts rustle", paper(L(1), r, 0.6), -19, 0.1)
    k = 0
    while k * (1 / 1.2) < T1(1):
        ev(SP0(1) + k / 1.2, "board lamps on", lamp_buzz(1 / 2.4, r), -19, 0, 0.3); k += 1
    steps2(1, "concrete", -6, extra=3)
    # 2 the 1960s computer room: fans and hum, tape drives whirring in bursts, relays clicking; shoes on the tiles
    ev(T0(2), "machine room", machine_room(T1(3) - T0(2) + 0.3, r), -15, 0, 0.3)
    for j, pp in enumerate((-0.5, 0.0, 0.5)): ev(T0(2), "tape drive", tape_whir(T1(3) - T0(2) + 0.3, r, 85 + 12 * j), -21, pp, 0.25)
    ev(T0(2), "relays", relay_clicks(T1(3) - T0(2) + 0.3, r), -21, -0.3, 0.3)
    steps2(2, "tile", -5, extra=1)
    # 3 the keypunch: her steps, the card fed and punched in a burst of clacks, the card pulled out and held up
    steps2(3, "tile", -5)
    tp = tstop(3) + 0.1
    ev(tp, "keypunch", keypunch(r, max(0.5, T_CARD - 0.25 - tp)), -10, 0.3, 0.25)
    ev(T_CARD - 0.15, "card out", card_slide(r), -13, 0.2, 0.2)
    # 4 inside the wagon: birds and a far mower through the open windows; the jogger passing; the odometer rolls over
    ev(T0(4), "birds", G.bird_chirps(L(4), r, 0.6), -19, 0.2)
    ev(T0(4), "mower far", engine(L(4), r, 28, 0.5), -28, -0.5)
    t = T0(4) + 0.3
    while t < T1(4) - 0.2: ev(t, "jogger", foot("concrete", r), -21, -0.4); t += 0.36
    steps2(4, "concrete", -8)
    ev(T_ROLL, "odometer rolls over", odometer_roll(r), -8, -0.2, 0.15)
    ev(T_ROLL + 0.95, "laugh", G.hurrah(r, 160, 1.0), -16, 0.1)
    # 5 the 1999 office: air conditioning and the CRT whine, keyboards, a phone; each screen thunks to sepia in a wave
    ev(T0(5), "office tone", office_tone(L(5), r), -17, 0, 0.3)
    t = T0(5) + 0.2
    while t < T1(5): ev(t, "keys", keyclick(r), -24, r.uniform(-0.6, 0.6), 0.2); t += r.uniform(0.08, 0.25)
    ev(T0(5) + 0.4, "desk phone", desk_phone(r, 2.2), -26, 0.5, 0.3)
    for k in range(8): ev(T_SEPIA0 + k * (T_SEPIA1 - T_SEPIA0) / 8, "crt thunk", crt_thunk(r), -15 - k * 0.8, 0.6 - 0.15 * k, 0.2)
    ev(T_SEPIA0 + 0.65, "gasp", G.whoa(r), -18, -0.3)
    steps2(5, "carpet", -5)
    # 6 dusk under the power lines: crickets, a mains buzz that stutters with the flicker, a transformer zap
    ev(T0(6), "crickets", G.crickets(L(6), r, 3), -20, 0.2)
    t = T_FLICK0
    while t < T_FLICK1: ev(t, "flicker buzz", lamp_buzz(r.uniform(0.06, 0.18), r), -18, r.uniform(-0.4, 0.4)); t += r.uniform(0.12, 0.3)
    ev(T_FLICK0 + 0.05, "transformer zap", zap(r), -15, -0.3)
    steps2(6, "concrete", -6, extra=1)
    # 7 San Francisco: traffic and the city; the retirees' shoes and a lunchbox latch
    ev(T0(7), "city", traffic(L(7), r, 0.9), -15, 0)
    ev(T0(7) + 1.4, "lunchbox latch", G.clink(r, 2200, 0.06, 0.5), -17, 0.2)
    steps2(7, "concrete", -6, extra=2)
    # 8 the car park: far traffic, the trolley rattling with sloshing jugs, a car door
    ev(T0(8), "car park", traffic(L(8), r, 0.6), -17, 0)
    ev(T0(8), "trolley", trolley(L(8), r), -14, -0.1)
    ev(T0(8) + 1.0, "car door", door_slam(r), -18, 0.5)
    steps2(8, "asphalt", -6, extra=2)
    # 9 the apron at dusk: jet engines idling, wind; his shoes on the concrete, then on the metal airstairs
    ev(T0(9), "jets", jet(L(9), r), -16, 0.2)
    ev(T0(9), "wind", wind(L(9), r, 0.8, 0.3, 700), -20, 0)
    w9 = TL['walks']['9']; t_stair = SP0(9) + w9['delay'] + (BT['stairX'] - w9['p0'][0]) / w9['v']
    steps2(9, "asphalt", -6, kind2="metal", t_switch=t_stair)
    # 10 New Year's Eve: the crowd builds, the clock ticks in the hush, then the cheer, horns, launches and bangs
    ev(T0(10), "crowd", murmur(L(10), r, 9, 1.1, (4.0, 5.5)), -15, 0)
    for k in range(1, 4): ev(T_MIDNIGHT - k * 0.12, "clock tick", tick(r), -14, 0.1)
    ev(T_MIDNIGHT + 0.05, "cheer", G.applause(min(4.0, T1(10) - T_MIDNIGHT), r, 40), -13, 0)
    for k in range(5): ev(T_MIDNIGHT + 0.1 + 0.07 * k, "whoop", G.hurrah(r, r.uniform(150, 230), 1.0), -16, -0.5 + 0.25 * k)
    for k in range(4): ev(T_MIDNIGHT + 0.3 + 0.5 * k, "party horn", party_horn(r, r.uniform(280, 360)), -20, r.uniform(-0.6, 0.6))
    for k in range(12):
        tb = T_MIDNIGHT + 0.15 + k * 0.42
        if tb - 0.55 < T1(10): ev(tb - 0.55, "launch", launch(r), -22, r.uniform(-0.5, 0.5))
        if tb < T1(10) + 0.5: ev(tb, "firework", bang(r, r.uniform(0.7, 1.0)), -14, r.uniform(-0.5, 0.5), 0.3)
    steps2(10, "asphalt", -7, extra=2, t_end=T_MIDNIGHT)
    # 11 the video store: room tone; the tape on the counter; the receipt printer chattering on; his gasp
    ev(T0(11), "store", store_tone(L(11), r), -20, 0, 0.3)
    steps2(11, "lino", -5)
    ev(tstop(11) + 0.1, "tape on counter", box_thump(r) * 0.5, -16, -0.3)
    ev(T_RECEIPT, "receipt printer", printer(T1(11) - T_RECEIPT + 0.3, r), -12, -0.3, 0.2)
    ev(T_RECEIPT + 1.0, "gasp", G.whoa(r), -14, 0.1)
    # 12 the slot hall: jingles and chirps everywhere, coins; then the whole hall powers down
    hall = slot_hall(T_DARK - T0(12) + 0.3, r)[:ns(T_DARK - T0(12) + 0.02)]   # cut dead when the power goes
    ev(T0(12), "slot hall", fades(hall, 0.2, 0.02), -14, 0)
    ev(T0(12) + 0.7, "coins", coins(r), -18, 0.4)
    ev(T_DARK, "power down", power_down(r), -11, 0, 0.3)
    ev(T_DARK + 1.3, "room tone", store_tone(max(0.5, T1(12) - T_DARK - 1.0), r), -24, 0)
    steps2(12, "carpet", -5)
    # 13 dawn: birds, a quiet street, a coffee sip; tired steps
    ev(T0(13), "birds", G.bird_chirps(L(13), r, 0.5), -18, 0.3)
    ev(T0(13), "far traffic", traffic(L(13), r, 0.35), -23, 0)
    ev(T0(13) + 1.8, "sip", sip(r), -20, -0.2)
    steps2(13, "concrete", -6, extra=3)
    # 14 the server room: fans, the rack hum; his steps; the marker squeaks round the date
    ev(T0(14), "servers", server_hum(DUR - T0(14) + 0.2, r), -15, 0, 0.3)
    steps2(14, "tile", -5)
    ev(T_CIRCLE, "marker circle", marker(r, 0.7), -13, -0.2, 0.15)


def render_sfx():
    build_sfx()
    dry = np.zeros((2, N)); wet = np.zeros((2, N))
    for t, name, x, db, p, send in EV:
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * dbg(db)
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m <= 0: continue
        dry[:, i:i + m] += y[:, :m]; wet[:, i:i + m] += y[:, :m] * send
    ir = make_ir(1.2, 7, hf=0.6)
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
    os.makedirs(os.path.join(HF, "assets", "audio"), exist_ok=True)
    shutil.copy(os.path.join(HERE, "mix.wav"), os.path.join(HF, "assets", "audio", "mix.wav"))
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# The Two Missing Digits: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0]) if not name.startswith("steps ")]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()

