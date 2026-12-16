# Sound for "The Smell That Saved London": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments)
# and an ORIGINAL score (our own 96 bpm groove in D, no existing tune): a jaunty groove that turns sour, a tuba fall as
# the government runs, a sinking glissando for the vanishing card, a sticky minor bed for the heatwave, warm "luckily" /
# minor "unluckily", a build to the vote, the band for the engineer, the e-piano for the gutter, a whoosh as the tunnel
# doubles, a sparse minor for cholera, the whole band as it stops, and a resolved chord with a flush at the end.
# SFX: the river lapping, flies, pipes pouring, a plop, bubbles popping, cicadas in the heat, gasps and "eughs", dripping
# sheets, suitcases, "ayes", hammers and wheelbarrows, rain and a gurgling downpipe, a dripping tunnel, a creaking pump,
# hooves, a dog, a steamer's horn, a flush.
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/stink/scripts/export_timeline.sh first) python3 stink_audio.py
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
HF = os.path.join(ROOT, '..', '..', 'hyperframes-video', 'stink')
TL = json.load(open(os.path.join(HF, 'assets', 'data', 'timeline.json')))
FPS, TOTAL, SENT = TL['fps'], TL['total'], TL['sentences']
DUR = TOTAL / FPS
N = ns(DUR)
SH = {s['id']: s for s in TL['shots']}
T0 = lambda i: SH[i]['a'] / FPS
T1 = lambda i: SH[i]['b'] / FPS
SP0 = lambda i: SH[i]['span'][0] / FPS
SP1 = lambda i: SH[i]['span'][1] / FPS
XF = {2, 7, 8, 9, 10, 11, 12, 13, 14, 15}   # shots that start with a crossfade (story.ts XFADE)
s_ = lambda i: SENT[i]['s']
e_ = lambda i: SENT[i]['e']
BT = TL['beats']
(T_DROP, T_ONCE, T_COOK, T_UNLUCK, T_SOAK, T_LIME, T_VOTED, T_TWICE, T_DIDNT, T_DIRTY, T_STOPPED, T_FLUSH) = (BT[k] for k in (
    'drop', 'once', 'cook', 'unluck', 'soak', 'lime', 'voted', 'twice', 'didnt', 'dirty', 'stopped', 'flush'))
WORDS = json.load(open(os.path.join(ROOT, 'voice', 'words.json')))
def wt(i, w, n=0):
    for x in WORDS:
        if x['sent'] == i and x['w'] == w:
            if n == 0: return x['s']
            n -= 1
    raise KeyError((i, w))
def wto(i, w, fb):
    try: return wt(i, w)
    except KeyError: return s_(i) + fb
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

BPM = 96
BEAT = 60 / BPM
STEP = BEAT / 4
BAR = 4 * BEAT
SWING = 0.08 * STEP
# our own progressions in D, (bass, voicing): Dmaj9 Bm9 Gmaj9 A11 / Bm Gmaj7 Em7 F#7
CH_MAJ = [(38, [54, 57, 61, 64]), (35, [57, 61, 62, 66]), (43, [54, 57, 59, 62]), (45, [55, 59, 62, 64])]
CH_MIN = [(35, [54, 57, 62, 66]), (43, [54, 59, 62, 66]), (40, [55, 59, 62, 67]), (42, [52, 58, 61, 64])]
# our own hook (four bars, 16th steps: (step, midi, length)): it climbs a fourth and keeps climbing, like looking up
HOOK = [[(0, 69, 2), (2, 74, 2), (4, 76, 4), (8, 78, 6), (14, 76, 2)],
        [(0, 74, 3), (3, 73, 3), (6, 71, 2), (8, 69, 8)],
        [(0, 69, 2), (2, 74, 2), (4, 76, 2), (6, 78, 2), (8, 81, 4), (12, 78, 4)],
        [(0, 76, 6), (8, 74, 2), (10, 73, 2), (12, 74, 4)]]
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

def lyre(f, vel=0.55, r=None):
    """a lyre-like pluck: a bright plucked string with a soft body resonance"""
    x = I.pluck(f, vel, r, 1.4, 0.65, 0.12); t = np.arange(len(x)) / SR
    return x + np.sin(TAU * f * 2 * t) * np.exp(-t / 0.25) * 0.05 * vel

def sparkle_up(S, t, r, base=74, g=0.22):
    for j, n in enumerate([base, base + 4, base + 7, base + 12, base + 16]): S.add(I.glock(m2f(n + 12), 0.45, r, 1.2), t + 0.06 * j, -0.3 + 0.15 * j, g, 0.4)

def hit(S, t, r, g=1.0):
    tq = np.ceil(t / STEP - 0.3) * STEP
    S.add(I.cymbal(0.55, r, 2.6, 1.2), tq, 0, 0.24 * g, 0.4); S.add(kick(1.0), tq, 0, 0.55 * g, 0.05)

def choir_aah(notes, dur, r, vel=0.5):
    """a small choir on "aah": one additive voice per note, slow vibrato, soft attack and release"""
    n = ns(dur); t = np.arange(n) / SR; y = np.zeros(n)
    for j, m in enumerate(notes):
        f0 = m2f(m) * (1 + 0.006 * np.sin(TAU * (5.1 + 0.3 * j) * t + j))
        y += G.vox(f0, G.vowel_track(n, [(0, 'a'), (dur, 'A')]), np.ones(n), r, scale=1.15 if m > 60 else 1.0, breath=0.08) / len(notes)
    return fades(lp(y, 4200) * vel * 0.5, min(0.25, dur / 3), min(0.4, dur / 3))

def tower_bell(f=196.0, dur=4.5, r=None):
    """a big bronze bell: hum, prime, minor third, fifth, octave partials with long decays and a strike"""
    r = r or rng(3)
    y = modal(dur, [(f * 0.5, 0.6, 2.6), (f, 1.0, 1.8), (f * 1.2, 0.55, 1.4), (f * 1.5, 0.35, 1.1), (f * 2.0, 0.5, 0.9), (f * 2.51, 0.25, 0.5), (f * 3.0, 0.2, 0.35)], r)
    y += bp(r.standard_normal(len(y)), 1500, 6000) * np.exp(-tt(dur) / 0.01) * 0.3
    return fades(y * 0.35, 0.001, 0.3)

def drone(dur, notes, r, vel=0.4):
    """a soft medieval drone (D and A) under the lyre"""
    return I.pad([m2f(n) for n in notes], dur, vel, r, 0.4, 0.8, 900, 3)

def lyre_line(S, t0, t1, r, g=0.32):
    """a plucked line in D dorian on 8ths, our own pattern"""
    pat = [62, 69, 67, 65, 64, 62, 64, 65, 67, 69, 72, 69, 67, 65, 64, 60]
    k = int(np.ceil(t0 / (BEAT / 2)))
    while k * BEAT / 2 < t1:
        S.add(lyre(m2f(pat[k % len(pat)]), 0.5, r), k * BEAT / 2, -0.2 + 0.1 * (k % 4), g, 0.35); k += 1

def compose():
    S, r = Score(), rng(1858)
    # A hook: a jaunty groove; a tuba fall as they run away
    groove(S, 0.0, s_(1) - 0.05, 1, hook='pluck', r=r, hats=0.6)
    S.add(I.brass(m2f(50), 1.3, 0.6, r, "tuba", fall=-7.0), e_(0) - 0.6, 0, 0.3, 0.3)
    # B the toilets: the groove goes on, a low tuba "plonk" on "Thames"
    groove(S, s_(1) - 0.05, s_(2) - 0.05, 1, hook='pluck', r=r, hats=0.5)
    S.add(I.brass(m2f(38), 0.8, 0.6, r, "tuba"), wto(1, 'thames', 3.0), 0, 0.3, 0.3)
    # C the card: the e-piano, a sinking run as it vanishes
    groove(S, s_(2) - 0.05, s_(3) - 0.05, 0, hook='ep', r=r, hats=0.4)
    for j, n in enumerate([74, 71, 69, 66, 62]): S.add(musicbox(m2f(n), 0.45, r), T_DROP + 0.25 + 0.14 * j, 0.2, 0.3, 0.4)
    # D the heatwave: a sticky minor drone, a bubbling low synth on "cook"
    S.add(drone(max(0.5, s_(4) - s_(3)), [38, 45, 48], r), s_(3) - 0.05, 0, 0.2, 0.4)
    S.add(I.pad([m2f(n) for n in [50, 53, 57]], max(0.5, s_(4) - s_(3)), 0.3, r, 0.3, 0.5, 1100, 4), s_(3) - 0.05, 0, 0.14, 0.5)
    # E luckily: warm major; F unluckily: minor, a tuba fall on "river"
    groove(S, s_(4) - 0.05, s_(5) - 0.05, 2, hook='glock', r=r)
    groove(S, s_(5) - 0.05, s_(6) - 0.05, 0, chords=CH_MIN, r=r, until=s_(6))
    S.add(I.brass(m2f(45), 1.1, 0.6, r, "tuba", fall=-6.0), T_UNLUCK, 0, 0.3, 0.3)
    # G the curtains and the escape: minor, plucky
    groove(S, s_(6) - 0.05, s_(7) - 0.05, 1, chords=CH_MIN, hook='pluck', r=r, hats=0.6)
    # H the vote: a build, a hit on "voted"
    groove(S, s_(7) - 0.05, s_(8) - 0.05, 2, hook='pluck', r=r)
    S.add(riser(max(0.4, T_VOTED - s_(7)), r), s_(7), 0, 0.25, 0.3)
    hit(S, T_VOTED + 0.05, r, 0.7)
    # I the engineer: the band
    groove(S, s_(8) - 0.05, s_(9) - 0.05, 3, hook='glock', r=r)
    # J the gutter: the e-piano
    groove(S, s_(9) - 0.05, s_(10) - 0.05, 1, hook='ep', r=r, hats=0.5)
    # K twice as wide: the vibes, a hit on "twice"
    groove(S, s_(10) - 0.05, s_(11) - 0.05, 2, hook='vibes', r=r)
    hit(S, T_TWICE + 0.05, r, 0.6)
    # L cholera: sparse minor, a tuba on "dirty"
    groove(S, s_(11) - 0.05, s_(12) - 0.05, 0, chords=CH_MIN, r=r, until=s_(12))
    S.add(I.brass(m2f(41), 1.0, 0.6, r, "tuba", fall=-4.0), T_DIRTY, 0, 0.28, 0.3)
    # M it stopped: the whole band, a sparkle on "stopped"
    groove(S, s_(12) - 0.05, s_(13) - 0.05, 3, hook='glock', r=r)
    sparkle_up(S, T_STOPPED + 0.1, r)
    # N the end: the band until "flushes", then a resolved chord
    tz = T_FLUSH - 0.1
    groove(S, s_(13) - 0.05, tz, 2, hook='glock', r=r, until=tz + 0.1)
    for j, n in enumerate([38, 50, 57, 62, 66, 69, 74]): S.add(epiano(m2f(n), 0.5, 4.0), tz + 0.05 + 0.02 * j, -0.35 + 0.1 * j, 0.3, 0.4)
    S.add(I.pad([m2f(n) for n in [50, 57, 62, 66, 69]], max(0.5, DUR - tz), 0.4, r, 0.2, 0.8, 1400, 7), tz, 0, 0.18, 0.45)
    ir = make_ir(1.8, 5, hf=0.6)
    return S.dry + convolve_st(S.wet, ir)[:, :N]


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

# ---------------------------------------------------------------- Hubble sound effects of our own
def bwomp(r, dur=0.6):
    """a comic sliding synth-bass 'bwomp' down an octave"""
    t = tt(dur); f = 196 * 2 ** (-t / dur * 1.0); saw = 2 * ((np.cumsum(f) / SR) % 1.0) - 1
    y = lp(saw, 900) * 0.6 + np.sin(phase(f)) * 0.5
    return fades(np.tanh(y * np.minimum(1, t / 0.01) * np.exp(-t / 0.45) * 1.5) * 0.7, 0.002, 0.08)
def surf(dur, r, lvl=1.0):
    """waves on the beach: slow swells of pink rumble with a hissing wash on each break"""
    n = ns(dur); t = np.arange(n) / SR; ph = r.uniform(0, 6)
    sw = 0.45 + 0.55 * np.sin(np.pi * ((t + ph) / 5.2) % 1.0) ** 2
    wash = np.clip(np.sin(TAU * (t + ph) / 5.2 - 1.2), 0, 1) ** 3
    y = lp(colored(n, r, 0.8), 900) * 0.35 * sw + hp(lp(r.standard_normal(n), 7000), 1500) * 0.07 * wash
    return fades(y * lvl, 0.4, 0.4)
def rocket_far(dur, r, lvl=1.0):
    """a shuttle climbing miles away: a deep crackling roar"""
    n = ns(dur); y = lp(colored(n, r, 1.2), 160) * 0.6 * (0.8 + 0.2 * smooth_noise(n, r, 2))
    cr = np.zeros(n)
    for p in r.integers(0, n - ns(0.02), int(dur * 120)):
        c = bp(r.standard_normal(ns(0.012)), 300, 2200) * np.exp(-tt(0.012) / 0.003) * r.uniform(0.05, 0.25); cr[p:p + len(c)] += c
    return fades((y + lp(cr, 1800)) * lvl, 0.6, 0.6)
def hvac(dur, r, lvl=1.0):
    """a clean room's laminar flow: a steady soft air rush with a faint fan hum"""
    n = ns(dur); t = np.arange(n) / SR
    return fades((bp(colored(n, r, 0.5), 250, 5000) * 0.18 + np.sin(TAU * 120 * t) * 0.01 + np.sin(TAU * 87 * t) * 0.012) * lvl, 0.3, 0.3)
def tyvek(r):
    """a bunny suit's crinkle on each step"""
    t = tt(0.22); n = len(t)
    return fades(bp(r.standard_normal(n), 2000, 9000) * (np.abs(smooth_noise(n, r, 60)) ** 2) * np.exp(-t / 0.08) * 0.5, 0.005, 0.03)
def blur_swell(r, dur=1.0):
    """the soft 'blur' of a fuzzy star: a breathy swell with two beating tones"""
    t = tt(dur); u = t / dur; env = np.sin(np.pi * u) ** 1.5
    y = (np.sin(TAU * 880 * t) + np.sin(TAU * 893 * t) + 0.5 * np.sin(TAU * 1324 * t)) * 0.08 + bp(r.standard_normal(len(t)), 600, 3000) * 0.12
    return fades(lp(y * env, 2500), 0.01, 0.05)
def gobble(r, dur=0.75):
    """a turkey's gobble: a fast warbling throaty trill with falling pitch"""
    t = tt(dur); u = t / dur
    f0 = 520 * (1 - 0.35 * u) * (1 + 0.18 * np.sign(np.sin(TAU * 13 * t)))
    saw = 2 * ((np.cumsum(f0) / SR) % 1.0) - 1
    am = (0.5 + 0.5 * np.sin(TAU * 26 * t)) ** 1.5
    y = bp(saw, 700, 2600) * am * np.minimum(1, t / 0.02) * np.clip((dur - t) / 0.12, 0, 1)
    return fades(np.tanh(y * 2.0) * 0.5, 0.002, 0.03)
def shutter(r):
    """a film camera's shutter: a click, a short whirr of the winder"""
    t = tt(0.25); n = len(t)
    c = bp(r.standard_normal(n), 1500, 7000) * (np.exp(-t / 0.004) + 0.6 * np.exp(-np.maximum(0, t - 0.035) / 0.004) * (t > 0.035))
    wind_ = bp(np.sign(np.sin(TAU * 420 * t)), 800, 4000) * ((t > 0.07) & (t < 0.2)) * 0.12
    return fades(c * 0.6 + wind_, 0.0005, 0.02)
def flash_whine(r, dur=0.6):
    """a flashgun recharging: a thin rising whine"""
    t = tt(dur); y = np.sin(phase(2500 + 4500 * (t / dur) ** 0.6)) * 0.04 * np.exp(-t / 0.4)
    return fades(y, 0.005, 0.05)
def glass_clink(r): return G.clink(r, r.uniform(2800, 4200), 0.25, 1.0) * 0.6
def laser_hum(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return fades((np.sin(TAU * 2830 * t) * (0.6 + 0.4 * np.sin(TAU * 0.7 * t)) * 0.02 + np.sin(TAU * 120 * t) * 0.03), 0.3, 0.3)
def fleck_tick(r):
    """a flake of paint ticking off the cap and pattering down"""
    y = np.zeros(ns(0.7))
    for k, (d, a) in enumerate([(0.0, 0.6), (0.31, 0.25), (0.45, 0.12)]):
        c = G.clink(r, r.uniform(5000, 6500), 0.03, 1.0) * a; i = ns(d); y[i:i + len(c)] += c[:len(y) - i]
    return y
def polisher(dur, r):
    """the polishing machine: a geared motor hum, the turntable's rhythmic swish of the pad on glass"""
    n = ns(dur); t = np.arange(n) / SR
    motor = lp(np.sign(np.sin(TAU * 50 * t)) * 0.2 + colored(n, r, 1.0) * 0.3, 600) + np.sin(TAU * 1300 * t) * 0.006
    swish = bp(colored(n, r, 0.3), 700, 5000) * (0.4 + 0.6 * np.sin(np.pi * t * 1.4) ** 2) * 0.25
    return fades(motor * 0.5 + swish, 0.3, 0.3)
def sparkle(r):
    y = np.zeros(ns(1.0))
    for j, f in enumerate((3136, 3951, 4699, 5274)):
        x = modal(0.6, [(f, 1.0, 0.15), (f * 2.4, 0.3, 0.05)], r) * 0.2; i = ns(0.05 * j); y[i:i + len(x)] += x[:len(y) - i]
    return fades(y, 0.001, 0.1)
def chair_unfold(r):
    """an aluminium lawn chair snapping open: a rattle and two clacks"""
    y = np.zeros(ns(0.7)); ra = bp(G.rattle(0.25, r, 30.0), 1500, 7000) * 0.3; y[:len(ra)] += ra
    for d in (0.22, 0.4):
        c = metal_clank(r, r.uniform(900, 1200)) * 0.5; i = ns(d); y[i:i + len(c)] += c[:len(y) - i]
    return y
def shop_bell(r):
    y = np.zeros(ns(1.4))
    for j, f in enumerate((2093, 2637, 2093)):
        x = modal(1.0, [(f, 1.0, 0.35), (f * 2.76, 0.3, 0.1)], r) * 0.25; i = ns(0.11 * j); y[i:i + len(x)] += x[:len(y) - i]
    return fades(y, 0.001, 0.2)
def focus_click(r):
    """the glasses going on: a small hinge click and a crisp bright 'focus' shimmer"""
    t = tt(0.6); n = len(t)
    c = bp(r.standard_normal(n), 2500, 8000) * np.exp(-t / 0.003) * 0.6
    sh = (np.sin(TAU * 2637 * t) + np.sin(TAU * 3951 * t) * 0.6) * np.exp(-t / 0.18) * 0.12 * (t > 0.03)
    return fades(c + sh, 0.0005, 0.05)
def quindar(f=2525.0, dur=0.25):
    """the 'beep' that opened (2525 Hz) and closed (2475 Hz) every mission-control transmission"""
    t = tt(dur); return fades(np.sin(TAU * f * t) * 0.18, 0.004, 0.01)
def radio(dur, r):
    """space-to-ground chatter with no words: band-limited babble and hiss through a small speaker"""
    y = bp(G.babble(dur, r, 120, 1.0, 4.5, 0.8), 400, 3000) * 1.4 + bp(r.standard_normal(ns(dur)), 500, 3500) * 0.05
    return fades(np.tanh(y * 1.5) * 0.5, 0.02, 0.05)
def breathing(dur, r, period=3.2):
    """breathing inside a helmet: slow inhale and exhale, close and soft"""
    n = ns(dur); t = np.arange(n) / SR; ph = (t % period) / period
    env = np.where(ph < 0.4, np.sin(np.pi * ph / 0.4), 0.7 * np.sin(np.pi * np.clip((ph - 0.45) / 0.45, 0, 1))) ** 2
    y = bp(colored(n, r, 0.4), 300, 2500) * env * 0.25 + lp(colored(n, r, 1.0), 300) * 0.05
    return fades(y, 0.3, 0.3)
def suit_hum(dur, r):
    n = ns(dur); t = np.arange(n) / SR
    return fades(lp(colored(n, r, 0.8), 500) * 0.12 + np.sin(TAU * 400 * t) * 0.005, 0.3, 0.3)
def latch(r):
    m = lp(metal_clank(r, 700), 1500) * 0.8; b = lp(box_thump(r), 800) * 0.4; y = np.zeros(max(len(m), len(b))); y[:len(m)] += m; y[:len(b)] += b
    return fades(y, 0.001, 0.05)
def hall_tone(dur, r): return fades(lp(colored(ns(dur), r, 1.0), 400) * 0.12, 0.4, 0.4)

def foot3(kind, r):
    if kind == "sand": return lp(G.stroll_step(r, 0.8), 1400) * 0.5
    if kind == "grass":
        x = lp(G.stroll_step(r, 0.6), 2000) * 0.4; s = bp(r.standard_normal(ns(0.15)), 2000, 7000) * np.exp(-tt(0.15) / 0.05) * 0.08
        y = np.zeros(max(len(x), len(s))); y[:len(x)] += x; y[:len(s)] += s; return y
    if kind == "bootie": return lp(G.stroll_step(r, 0.25), 1800) * 0.5
    return foot2(kind, r)

def steps3(i, kind, db, p=0.0, r=None, extra=0, add=None):
    """the walker's footfalls (phase 0 / 0.5 of a 1 Hz cycle) while moving and on screen; add(t) adds per-step extras"""
    r = r or rng(100 + i)
    off = TL['phase'].get(str(i), 0.0)
    a = max(SP0(i) + TL['walks'][str(i)]['delay'], T0(i) - 0.05)
    b = min(T1(i) + 0.05, tstop(i))
    k = int(np.floor((a + off) * 2))
    while True:
        t = k * 0.5 - off; k += 1
        if t >= b: break
        if t < a: continue
        ev(t, f"step {kind}", foot3(kind, r), db, p + (0.08 if k % 2 else -0.08))
        if add: add(t)
        for j in range(extra): ev(t + r.uniform(0.06, 0.4), f"steps {kind}", foot3(kind, r), db - 6 - 1.2 * j, r.uniform(-0.5, 0.5))

# ---------------------------------------------------------------- the electric short's own sounds
def cicadas(dur, r, lvl=1.0):
    """a Greek summer: cicadas, a fast buzzing pulse high up, swelling and fading"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.zeros(n)
    for k in range(3):
        f = r.uniform(4200, 5600); pulse = (np.sin(TAU * r.uniform(38, 52) * t) > 0.2).astype(float)
        y += bp(r.standard_normal(n), f - 600, f + 600) * uniform_filter1d(pulse, ns(0.003)) * (0.6 + 0.4 * np.sin(TAU * t / r.uniform(3, 6) + r.uniform(0, 6))) * 0.12
    return fades(y * lvl, 0.5, 0.5)
def rub(dur, r):
    """amber rubbed fast on a wool cloak: a soft brushy swish back and forth"""
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.4), 700, 5000) * (0.3 + 0.7 * np.abs(np.sin(TAU * 7 * t / 2))) ** 2 * 0.35, 0.05, 0.1)
def straw_rustle(r, dur=0.9):
    """the straw bits flicking up: a crackle of tiny dry ticks"""
    y = np.zeros(ns(dur)); n = len(y)
    for p in np.sort(r.uniform(0, 0.75, 40)):
        c = bp(r.standard_normal(ns(0.008)), 2500, 8000) * np.exp(-tt(0.008) / 0.0015) * r.uniform(0.2, 0.6); i = ns(p); y[i:i + len(c)] += c[:n - i]
    return fades(y, 0.001, 0.05)
def static_zap(r, dur=0.3, big=1.0):
    """a static spark: a sharp crack and a buzzy sizzle"""
    t = tt(dur); n = len(t)
    crack = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.004) * 0.9
    sizzle = bp(r.standard_normal(n), 1500, 7000) * np.abs(np.sin(TAU * 120 * t)) ** 3 * np.exp(-t / (0.05 * big)) * 0.5
    return fades((crack + sizzle) * min(1.0, big), 0.0005, 0.04)
def thunder(r, dur=4.0, near=0.5):
    """thunder: a crack (louder when near), then a long rolling rumble"""
    t = tt(dur); n = len(t)
    crack = hp(r.standard_normal(n), 900) * np.exp(-t / 0.05) * near
    roll = lp(colored(n, r, 1.0), 260) * (np.exp(-t / (1.2 + 0.6 * (1 - near))) * (0.7 + 0.3 * np.abs(smooth_noise(n, r, 4)))) * 1.1
    return fades(crack + roll * np.minimum(1, t / (0.02 + 0.25 * (1 - near))), 0.002, 0.4)
def hooves(dur, r, rate=2.6):
    """a horse and cart passing: clip-clop on cobbles and wheels rumbling"""
    n = ns(dur); y = lp(colored(n, r, 0.8), 400) * 0.08; t = 0.1
    while t < dur - 0.1:
        for d in (0.0, 0.09):
            c = modal(0.08, [(r.uniform(900, 1300), 1.0, 0.015), (r.uniform(2200, 2800), 0.5, 0.008)], r) * 0.4; i = ns(t + d); y[i:i + len(c)] += c[:n - i]
        t += 1 / rate
    return fades(y, 0.3, 0.3)
def lamp_on(r):
    """an arc lamp coming on: a click and a soft rising hum"""
    t = tt(0.6); n = len(t)
    return fades(bp(r.standard_normal(n), 2000, 7000) * np.exp(-t / 0.004) * 0.4 + np.sin(TAU * 120 * t) * np.minimum(1, t / 0.2) * np.exp(-t / 0.5) * 0.05, 0.0005, 0.1)
def crank(dur, r):
    """the copper disc cranked round: a rhythmic squeak and a brush rubbing on the rim"""
    n = ns(dur); t = np.arange(n) / SR
    sq = bp(np.sin(phase(1200 + 300 * np.sin(TAU * 0.8 * t))), 800, 3000) * (np.sin(TAU * 0.8 * t) > 0.6) * 0.1
    brush = bp(colored(n, r, 0.5), 2000, 7000) * 0.05
    return fades(sq + brush, 0.1, 0.2)
def turbine_swish(dur, r, period=1.9):
    """wind-turbine blades sweeping round: a slow whoosh every blade pass"""
    n = ns(dur); t = np.arange(n) / SR
    return fades(bp(colored(n, r, 0.6), 200, 1500) * np.sin(np.pi * ((t / period) % 1)) ** 4 * 0.3, 0.4, 0.4)
def gen_hum(dur, r):
    """the generator: a deep 50 Hz hum with its harmonics, a fan rush and a high whine"""
    n = ns(dur); t = np.arange(n) / SR
    return fades(sum(np.sin(TAU * 50 * k * t) * a for k, a in ((1, 0.12), (2, 0.08), (3, 0.04), (6, 0.02))) + lp(colored(n, r, 0.8), 1500) * 0.12 + np.sin(TAU * 1500 * t) * 0.004, 0.3, 0.3)
def balloon_squeak(r, dur=0.5):
    """a balloon rubbed on hair: a rubbery squeak and a crackle of static"""
    t = tt(dur); u = t / dur
    y = bp(np.sign(np.sin(phase(380 + 220 * np.sin(TAU * 3 * t)))), 400, 3000) * np.sin(np.pi * u) * 0.12
    return fades(y + static_zap(r, dur, 0.3)[:len(t)] * 0.15, 0.01, 0.05)
def disc_clink(r): return G.clink(r, r.uniform(2600, 3600), 0.1, 0.7) * 0.6
def splash_swirl(dur, r): return fades(G.water_bed(dur, r, 1.0, 1.2) * 0.8, 0.3, 0.3)

def horn(r, dur=1.6):
    """a ship's horn far off: two low reedy tones a fifth apart"""
    t = tt(dur); env = np.minimum(1, t / 0.15) * np.clip((dur - t) / 0.3, 0, 1)
    y = sum(np.sign(np.sin(TAU * f * t + 0.2 * np.sin(TAU * 5 * t))) * a for f, a in ((110, 0.5), (165, 0.3)))
    return fades(lp(y, 700) * env * 0.4, 0.01, 0.1)
def breath_in(r, dur=0.5):
    """a kid's breath blown into a balloon: a soft breathy puff with the rubber's faint squeak"""
    t = tt(dur); n = len(t); env = np.sin(np.pi * t / dur) ** 1.5
    return fades(bp(colored(n, r, 0.5), 400, 3000) * env * 0.3 + bp(np.sin(phase(300 + 200 * t / dur)), 200, 2000) * env * 0.04, 0.01, 0.03)
def sweep(r, dur=0.45):
    """a broom stroke on the boards"""
    t = tt(dur); n = len(t); env = np.sin(np.pi * t / dur) ** 2
    return fades(bp(colored(n, r, 0.3), 1500, 7000) * env * 0.35, 0.01, 0.03)
def slosh(r, dur=0.5): return fades(G.water_bed(dur, r, 1.0, 2.0) * 0.5, 0.02, 0.05)

# ---------------------------------------------------------------- the burr short's own sounds
def bark(r, f0=520.0, dur=0.16):
    """a small dog's bark: a falling harmonic burst through a mouth formant, a breathy edge"""
    t = tt(dur); f = f0 * (1.0 - 0.35 * t / dur)
    saw = 2 * ((np.cumsum(f) / SR) % 1.0) - 1
    y = bp(saw, 600, 2600) * 0.8 + bp(r.standard_normal(len(t)), 900, 3500) * 0.25
    return fades(y * np.minimum(1, t / 0.01) * np.exp(-t / 0.06) * 0.6, 0.002, 0.03)
def pant(dur, r, rate=4.2):
    """a dog panting: quick breathy in-out puffs"""
    n = ns(dur); y = np.zeros(n); t = 0.0
    while t < dur - 0.2:
        m = ns(0.11); i = ns(t); x = bp(r.standard_normal(m), 700 if int(t * rate) % 2 else 1100, 3200) * np.hanning(m) * 0.25
        y[i:i + m] += x[:max(0, min(m, n - i))]; t += 1 / rate + r.uniform(-0.02, 0.02)
    return fades(y, 0.05, 0.1)
def paw(r):
    """a paw on the ground: a soft short pat"""
    t = tt(0.06); return fades(lp(r.standard_normal(len(t)), 1800) * np.exp(-t / 0.012) * 0.35, 0.001, 0.01)
def burr_tick(r):
    """a burr catching on cloth: a dry little tick with a scratch"""
    t = tt(0.08); return fades(bp(r.standard_normal(len(t)), 1800, 7000) * np.exp(-t / 0.01) * 0.5, 0.0005, 0.02)
def loom_clack(r):
    """a loom's beater: a woody double clack"""
    out = np.zeros(ns(0.3))
    for d, g in [(0.0, 1.0), (0.11, 0.6)]:
        f = r.uniform(380, 460); x = modal(0.12, [(f, 1.0, 0.03), (f * 2.7, 0.5, 0.02), (f * 5.1, 0.25, 0.012)], r) * g * 0.5; i = ns(d); out[i:i + len(x)] += x[:len(out) - i]
    return fades(out, 0.001, 0.03)
def cowbells(dur, r):
    """cowbells far off on the mountainside"""
    n = ns(dur); y = np.zeros(n); t = r.uniform(0, 0.6)
    while t < dur - 0.6:
        f = r.uniform(780, 980); x = modal(0.6, [(f, 1.0, 0.25), (f * 2.4, 0.5, 0.12), (f * 3.9, 0.3, 0.06)], r) * 0.18; i = ns(t); y[i:i + len(x)] += x[:max(0, n - i)]; t += r.uniform(0.35, 1.1)
    return fades(lp(y, 3000), 0.2, 0.2)
def sewing(dur, r, rate=11.0):
    """a treadle sewing machine: a fast mechanical tick-tack over a soft whirr"""
    n = ns(dur); y = lp(colored(n, r, 0.6), 700) * 0.06; t = 0.0
    while t < dur - 0.05:
        x = tick(r) * 0.5; i = ns(t); y[i:i + len(x)] += x[:max(0, n - i)]; t += 1 / rate
    return fades(y, 0.05, 0.1)
def thup(r):
    """two strips of hook tape pressed together: a soft muffled thump with a fizz"""
    t = tt(0.12); return fades(lp(r.standard_normal(len(t)), 900) * np.exp(-t / 0.02) * 0.5 + bp(r.standard_normal(len(t)), 3000, 8000) * np.exp(-t / 0.03) * 0.15, 0.001, 0.02)

# ---------------------------------------------------------------- the microwave short's own sounds
def mag_hum(dur, r):
    """the magnetron rig: a 120 Hz transformer buzz, a faint high whine, a little crackle"""
    n = ns(dur); t = np.arange(n) / SR
    y = sum(np.sin(TAU * 120 * k * t + r.uniform(0, TAU)) / k ** 1.3 for k in range(1, 7)) * 0.1
    y += np.sin(TAU * 2450 * t) * 0.006 * (1 + 0.3 * smooth_noise(n, r, 3))
    y += hp(r.standard_normal(n), 4000) * (r.random(n) < 0.0008) * 0.3
    return fades(lp(y, 6000), 0.2, 0.2)
def corn_pop(r):
    t = tt(0.25); n = len(t); f = r.uniform(500, 900)
    crack = hp(r.standard_normal(n), 2500) * np.exp(-t / 0.003)
    body = np.sin(phase(f * (1 + 0.6 * np.exp(-t / 0.01)))) * np.exp(-t / 0.025)
    return fades(crack * 0.8 + body * 0.5, 0.0003, 0.05)
def egg_crack(r):
    y = np.zeros(ns(0.35))
    for k in range(5): i = ns(0.03 * k + r.uniform(0, 0.02)); c = hp(r.standard_normal(ns(0.02)), 3000) * np.exp(-tt(0.02) / 0.003) * 0.5; y[i:i + len(c)] += c[:len(y) - i]
    return fades(y, 0.0005, 0.05)
def splat(r):
    t = tt(0.6); n = len(t)
    thud = lp(r.standard_normal(n), 500) * np.exp(-t / 0.05) * 1.2
    wet = bp(r.standard_normal(n), 600, 3500) * np.exp(-t / 0.12) * 0.5 * (1 + 0.5 * np.abs(smooth_noise(n, r, 40)))
    y = thud + wet; sl = np.atleast_2d(slosh(r, 0.4)).mean(0); y[ns(0.05):ns(0.05) + len(sl)] += sl[:n - ns(0.05)] * 0.6
    return fades(y, 0.0005, 0.1)
def mw_hum(dur, r):
    """a microwave running: a low drone, a fan, the turntable motor"""
    n = ns(dur); t = np.arange(n) / SR
    y = np.sin(TAU * 100 * t) * 0.08 + np.sin(TAU * 200 * t) * 0.03 + bp(colored(n, r, 0.6), 200, 2500) * 0.08
    return fades(y, 0.08, 0.08)
def radar_ping(r, f=1300.0):
    t = tt(1.2); y = np.sin(TAU * f * t) * np.exp(-t / 0.25) * 0.25 + np.sin(TAU * f * 1.5 * t) * np.exp(-t / 0.12) * 0.06
    return fades(y, 0.003, 0.2)
def kettle_clink(r): return fades(modal(0.5, [(1240, 1.0, 0.12), (2950, 0.5, 0.06), (4600, 0.2, 0.03)], r) * 0.35, 0.0005, 0.08)
def wrapper(r, dur=0.6):
    n = ns(dur); return fades(bp(colored(n, r, 0.2), 2000, 9000) * np.abs(smooth_noise(n, r, 25)) ** 3 * 0.7, 0.02, 0.05)

def slink(r, f0=2600.0, dur=0.22, lvl=0.5):
    """the spring landing: a dispersive metallic chirp falling in pitch (a spring's "shing"), a soft ring and a clink"""
    t = tt(dur); f = f0 * np.exp(-t / 0.045) + 520 * r.uniform(0.9, 1.1)
    y = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.06) + 0.5 * np.sin(TAU * np.cumsum(f * 2.7) / SR) * np.exp(-t / 0.03)
    y += bp(r.standard_normal(len(t)), 4000, 11000) * np.exp(-t / 0.02) * 0.3
    return fades(y * lvl, 0.001, 0.04) + np.r_[G.clink(r, r.uniform(3200, 4400), 0.08, 0.5) * 0.25, np.zeros(max(0, len(t) - len(G.clink(r, 3600, 0.08, 0.5))))][:len(t)]

def groan(r, dur=1.6, f0=70.0, f1=48.0, lvl=0.6):
    """stone under strain: a low rough moan falling in pitch, grit on top"""
    t = tt(dur); f = f0 + (f1 - f0) * (t / dur)
    y = np.sin(TAU * np.cumsum(f) / SR) * (1 + 0.5 * smooth_noise(len(t), r, 12))
    y += lp(r.standard_normal(len(t)), 400) * 0.6 + bp(r.standard_normal(len(t)), 1500, 5000) * np.abs(smooth_noise(len(t), r, 30)) * 0.15
    return fades(lp(y, 1600) * lvl * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.5, 0.05, 0.3)

def squelch(r, dur=0.9):
    t = tt(dur); y = lp(r.standard_normal(len(t)), 600) * np.abs(smooth_noise(len(t), r, 9)) ** 1.5
    return fades(y * 0.8 + np.sin(TAU * np.cumsum(140 * np.exp(-t / 0.4) + 60) / SR) * 0.3 * np.exp(-t / 0.4), 0.02, 0.2)

def baa(r, f0=None, dur=0.7):
    f0 = f0 or r.uniform(330, 420); n = ns(dur); t = tt(dur)
    f = f0 * (1 + 0.04 * np.sin(TAU * 11 * t)) * (1 - 0.08 * t / dur)
    return fades(G.vox(f, G.vowel_track(n, [(0, 'e'), (dur * 0.3, 'a'), (dur, 'a')]), np.ones(n), r, scale=1.3, breath=0.2) * 0.4, 0.04, 0.15)

def gate_clang(r): return fades(modal(1.0, [(310, 1.0, 0.25), (790, 0.6, 0.14), (1420, 0.4, 0.09), (2300, 0.2, 0.05)], r) * 0.5 + G.clink(r, 2600, 0.1, 0.6)[:ns(1.0)].sum() * 0, 0.001, 0.1)

def shutter_click(r): return shutter(r)

def flies(dur, r, lvl=1.0):
    """a couple of flies buzzing about"""
    t = tt(dur); y = np.zeros(len(t))
    for k in range(2):
        f = 210 + 40 * k + 30 * smooth_noise(len(t), r, 3.0)
        y += np.sin(TAU * np.cumsum(f) / SR) * (0.5 + 0.5 * np.abs(smooth_noise(len(t), r, 1.5)))
    return fades(bp(np.tanh(2.5 * y), 180, 3000) * 0.18 * lvl, 0.3, 0.3)

def build_sfx():
    r = rng(1858)
    for i in range(2, 16):
        if i in XF: ev(T0(i) - 0.25, "transition", whoosh(r), -24, 0)
    L = lambda i: T1(i) - T0(i) + 0.3
    river = lambda i, db=-26: ev(T0(i), "river", G.water_bed(L(i), r, 0.6, 0.6), db, 0, 0.3)
    # 1 hook: the river, flies, hurried steps, gasps
    river(1); ev(0, "flies", flies(L(1), r), -24, 0.3, 0.2)
    steps3(1, "concrete", -9, extra=2)
    ev(0.6, "eugh", G.oof(r, "oof"), -20, -0.2, 0.2); ev(1.9, "gasp", breath_in(r, 0.4), -20, 0.2, 0.2)
    # 2 the pipes pour into the river; gulls; steps
    river(2, -24); ev(T0(2), "pour", G.water_bed(L(2), r, 1.0, 2.2), -22, -0.2, 0.3)
    ev(T0(2), "gulls", G.bird_chirps(L(2), r, 0.4), -28, 0.3, 0.3)
    steps3(2, "concrete", -10, extra=1)
    # 3 the card: steps, a little plop, gone
    river(3); steps3(3, "concrete", -10)
    ev(T_DROP + 0.5, "plop", pop(r), -14, 0.1, 0.2)
    # 4 the heatwave: cicadas, flies, bubbles popping (more on "cook")
    ev(T0(4), "cicadas", cicadas(L(4), r), -26, 0, 0.3); ev(T0(4), "flies", flies(L(4), r, 1.2), -22, -0.3, 0.2)
    k = 0; t = T0(4) + 0.3
    while t < T1(4): ev(t, "bubble", pop(r), -22 if t < T_COOK else -17, r.uniform(-0.6, 0.6), 0.2); t += (0.55 if t < T_COOK else 0.22) * r.uniform(0.6, 1.3); k += 1
    steps3(4, "concrete", -11, extra=1)
    # 5 luckily: birds, the river, a pleasant murmur, steps
    river(5, -28); ev(T0(5), "birds", G.bird_chirps(L(5), r, 0.6), -26, 0.3, 0.3); steps3(5, "concrete", -10, extra=2)
    # 6 unluckily: the same, then flies and three "eughs" on "river"
    river(6, -28); ev(T0(6), "birds", G.bird_chirps(L(6), r, 0.6), -26, 0.3, 0.3); steps3(6, "concrete", -10, extra=2)
    ev(T_UNLUCK, "flies", flies(max(0.5, T1(6) - T_UNLUCK + 0.3), r, 1.3), -20, 0, 0.2)
    for j in range(3): ev(T_UNLUCK + 0.15 + 0.22 * j, "eugh", G.oof(r, "oof"), -17, -0.4 + 0.4 * j, 0.2)
    # 7 the chamber: room tone, steps on the boards, drips from the sheet
    ev(T0(7), "room", roomtone(L(7), r, 50), -28, 0, 0.3); steps3(7, "wood", -10, extra=1)
    t = T0(7) + 0.2
    while t < T1(7): ev(t, "drip", tick(r), -20, r.uniform(-0.4, 0.4), 0.4); t += r.uniform(0.25, 0.5)
    # 8 the escape: hurried steps, suitcase knocks, the river
    river(8); steps3(8, "concrete", -9, extra=2)
    for j in range(3): ev(T0(8) + 0.5 + 0.9 * j, "case", box_thump(r), -20, -0.3 + 0.3 * j, 0.2)
    # 9 the vote: a murmuring chamber, steps, "aye!" on "voted"
    ev(T0(9), "chamber", murmur(L(9), r, 8, 0.8), -24, 0, 0.4); steps3(9, "wood", -10, extra=2)
    for k, (b0, sc) in enumerate([(120, 1.0), (150, 1.1), (110, 0.95)]): ev(T_VOTED + 0.05 + 0.06 * k, "aye", G.hurrah(r, b0, sc), -16, -0.45 + 0.3 * k, 0.4)
    # 10 the works: hammers, shovels, the river, steps on gravel
    river(10, -28)
    for k in range(int(L(10) / 0.7)): ev(T0(10) + 0.2 + 0.7 * k + r.uniform(0, 0.25), "hammer", G.hammer_hit(r, 0.45), -24, r.uniform(-0.6, 0.6), 0.4)
    steps3(10, "concrete", -10, extra=2)
    # 11 rain on the street; the downpipe gurgles
    ev(T0(11), "rain", rain(L(11), r), -20, 0, 0.3); ev(T0(11), "gurgle", G.water_bed(L(11), r, 1.0, 2.4), -24, 0.3, 0.2)
    steps3(11, "concrete", -12, extra=1)
    # 12 the tunnel: echoing drips and steps; a deep whoosh as it doubles on "twice"
    ev(T0(12), "tunnel", roomtone(L(12), r, 45), -26, 0, 0.5)
    for k in range(int(L(12) / 0.6)): ev(T0(12) + 0.3 + 0.6 * k + r.uniform(0, 0.2), "drip", tick(r), -20, r.uniform(-0.5, 0.5), 0.8)
    steps3(12, "concrete", -10, extra=1)
    ev(T_TWICE - 0.1, "whoomp", bwomp(r, 0.7), -12, 0, 0.5)
    # 13 the street: hooves, a murmur, the pump creaks, brown water pours on "dirty"
    ev(T0(13), "street", murmur(L(13), r, 5, 0.6), -26, 0, 0.3); ev(T0(13), "hooves", hooves(L(13), r), -26, -0.4, 0.3)
    steps3(13, "concrete", -10, extra=2)
    ev(T_DIRTY - 0.5, "pump", G.creak(0.6, r), -16, 0.2, 0.2); ev(T_DIRTY - 0.1, "pour", slosh(r, 1.0), -16, 0.2, 0.2)
    # 14 the embankment: birds, the river, a dog bark, a laugh
    river(14, -28); ev(T0(14), "birds", G.bird_chirps(L(14), r, 0.7), -24, 0.3, 0.3)
    steps3(14, "concrete", -10, extra=2)
    ev(T0(14) + 1.1, "bark", bark(r), -18, 0.3, 0.2); ev(T0(14) + 2.4, "laugh", G.whoa(r), -22, -0.2, 0.2)
    # 15 today: the river, visitors, a steamer's horn, and a flush on "flushes"
    river(15, -28); ev(T0(15), "visitors", murmur(L(15), r, 7, 0.8), -26, 0, 0.3)
    steps3(15, "concrete", -11, extra=1)
    ev(T0(15) + 0.8, "horn", horn(r, 1.4), -22, 0.4, 0.4)
    ev(T_FLUSH + 0.1, "flush", splash_swirl(1.8, r), -12, 0, 0.2)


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
    rep = [f"# The Smell That Saved London: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0]) if not name.startswith("steps ")]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()

