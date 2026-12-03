# Sound for "The Tower Built in 410 Days": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and
# an ORIGINAL score (our own climbing "Manhattan" theme in F, no existing tune): a jaunty stride-and-brushes foxtrot for
# the 1929 race, tiptoe pizzicato for the secret spire and a rising brass swell as it goes up, a tuba "wah-wah" for the
# record that lasted less than a year, a snare roll into the march for the start of work, a thin minor pad for the
# Depression, an airy horn over high glock for the high steel, a rising pluck ladder for the steel going straight up,
# double-time clockwork for four and a half floors a week, full brass for the tallest building in the world, a cheeky
# "ta-da" for under budget, an airy waltz and a tremolo for the airship, a lonely music box for the Empty State
# Building (with a glock plink on every lamp switched on), a majestic reprise for forty years, and the foxtrot again
# for the lunch beam with a comic button on "here". Footsteps land on the walkers' actual footfalls (picture timeline).
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/empire/scripts/export_timeline.sh first) python3 empire_audio.py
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
TL = json.load(open(os.path.join(ROOT, '..', '..', 'hyperframes-video', 'empire', 'assets', 'data', 'timeline.json')))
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
# picture events (story.ts / sets.ts / cast.ts): the spire rises over shot 3's span; lamps come on as the janitor
# passes (x = -11.6 + 1.3 t, lamp k lit at x > -11.1 + 1.4 k + 0.3); the decade jumps at the quarters of shot 16;
# the lunch line stops 2.6 s into shot 17 and each man sits 0.1 + 0.07 i s later
LAMPS = [SP0(15) + (0.8 + 1.4 * k) / 1.3 for k in range(14) if SP0(15) + (0.8 + 1.4 * k) / 1.3 < T1(15) - 0.1]
DECADES = [SP0(16) + (SP1(16) - SP0(16)) * k / 4 for k in (1, 2, 3)]
STOP17 = SP0(17) + 2.6
SITS = [STOP17 + 0.1 + 0.07 * i for i in range(11)]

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

BEAT = 0.5               # 120 bpm foxtrot
E8 = BEAT / 2
BAR = 4 * BEAT
# our own theme (F major): a syncopated figure that climbs like floors and keeps going up; (midi, beats)
THEME = [(65, 0.5), (69, 0.5), (72, 0.5), (77, 1.0), (76, 0.5), (74, 0.5), (72, 1.0), (70, 0.5), (69, 0.5), (70, 0.5), (72, 1.0),
         (74, 0.5), (77, 0.5), (81, 1.5), (79, 0.5), (77, 2.0)]
CHORDS = [[53, 57, 60, 65], [50, 54, 57, 60], [55, 58, 62, 65], [48, 52, 55, 58], [53, 57, 60, 65], [58, 62, 65, 69], [48, 52, 55, 58], [53, 57, 60, 65]]
def chord_at(t, t0): return CHORDS[int((t - t0) // BAR) % len(CHORDS)]

def theme(S, r, t0, t1, lead="horn", g=0.5, tr=0, speed=1.0, start=0, p=0.15):
    t, k = t0, start
    while t < t1 - 0.05:
        n, b = THEME[k % len(THEME)]; d = b * BEAT * speed
        if lead == "horn": S.add(I.brass(m2f(n + tr), d * 0.9, 0.55, r, "horn"), t, p, g)
        elif lead == "mute": S.add(lp(I.brass(m2f(n + tr), d * 0.7, 0.5, r, "stab"), 2600), t, p, g)
        elif lead == "soft": S.add(I.brass(m2f(n + tr), d * 0.95, 0.45, r, "soft"), t, p, g)
        elif lead == "glock": S.add(I.glock(m2f(n + 12 + tr), 0.5, r, 1.2), t, p, g * 0.6)
        elif lead == "vibes": S.add(I.vibes(m2f(n + tr), 0.5, r, 1.6), t, p, g * 0.7)
        elif lead == "box": S.add(I.musicbox(m2f(n + 12 + tr), 0.5, r, 1.4), t, p, g * 0.6)
        t += d; k += 1

def stride(S, r, t0, t1, g=0.5, tuba=False):
    """foxtrot rhythm section: bass on 1 and 3 (pluck or tuba), off-beat chords, brushes on every beat"""
    t, k = t0, 0
    while t < t1 - 0.05:
        c = chord_at(t, t0)
        if k % 2 == 0:
            if tuba: S.add(I.brass(m2f(c[0] - 12 + (7 if k % 4 == 2 else 0)), BEAT * 0.5, 0.6, r, "tuba"), t, -0.1, g * 0.75)
            else: S.add(I.pluck(m2f(c[0] - 12 + (7 if k % 4 == 2 else 0)), 0.7, r, 0.45, 0.5), t, -0.1, g * 0.9)
        else:
            for i, n in enumerate(c[1:]): S.add(I.pluck(m2f(n), 0.4, r, 0.25, 0.7), t, -0.3 + 0.3 * i, g * 0.22)
        S.add(I.brush(0.35 if k % 2 else 0.22, r, 0.3, swish=k % 4 == 3), t, 0.15, g * 0.5)
        t += BEAT; k += 1

def drums(S, r, t0, t1, g=0.5, kick=True):
    t, k = t0, 0
    while t < t1 - 0.02:
        acc = k % 4 == 0
        S.add(I.snare(0.45 if acc else 0.22, r, 0.25), t, -0.1, g * 0.5)
        if k % 8 == 6: S.add(I.snare(0.28, r, 0.2), t + E8 / 2, -0.1, g * 0.35)
        if kick and k % 4 == 0: S.add(bassdrum(r, 0.6), t, 0, g * 0.6)
        t += E8; k += 1

def clockwork(S, r, t0, t1, g=0.45, root=65, rate=1.0):
    """pizzicato arpeggio and a glock tick: the frame going up storey by storey (rate 2 = double time)"""
    arp = [0, 7, 12, 7, 4, 7, 12, 16]; t, k, step = t0, 0, E8 / rate
    while t < t1 - 0.02:
        S.add(I.pluck(m2f(root + arp[k % 8] - 12 + 2 * (k // 16)), 0.5, r, 0.4, 0.7), t, 0.25 * (-1) ** k, g)
        if k % 2 == 0: S.add(I.glock(m2f(root + 24 + [0, 4, 7, 4][(k // 2) % 4] + 2 * (k // 16)), 0.3, r, 0.35), t, -0.2, g * 0.32)
        t += step; k += 1

def chord(S, r, notes, t, dur, g=0.4, kind="soft"):
    for i, n in enumerate(notes): S.add(I.brass(m2f(n), dur, 0.5, r, kind), t, -0.3 + 0.2 * i, g)

def compose():
    S, r = Score(), rng(1931)
    # A 1929, the race: the foxtrot (muted horn theme over stride and brushes)
    tA = 0.05
    stride(S, r, tA, s_(1) - 0.05, g=0.5)
    theme(S, r, tA + BAR * 0.5, s_(1) - 0.05, lead="mute", g=0.42)
    # B the secret spire: tiptoe pizzicato in D minor; on "raising" a timpani roll and a rising brass swell, a cymbal at the top
    tr_ = wt(1, "raising")
    t, k = s_(1) - 0.05, 0
    while t < tr_ - 0.1:
        S.add(I.pluck(m2f([50, 57, 53, 57, 50, 56, 53, 56][k % 8]), 0.55, r, 0.35, 0.6), t, 0.3 * (-1) ** k, 0.5)
        if k % 4 == 3: S.add(I.brush(0.25, r), t, -0.2, 0.25)
        t += E8; k += 1
    for tq, v in I.snare_roll(tr_ - 0.1, s_(2) - 0.4, 0.15, 0.5, r, 16): S.add(I.timpani(m2f(41), v, r, 0.5), tq, 0, 0.45)
    for j, c in enumerate([[53, 57, 60], [55, 58, 62], [57, 60, 64], [58, 62, 65], [60, 64, 67]]):
        tj = tr_ + j * (s_(2) - tr_ - 0.3) / 5
        chord(S, r, c, tj, (s_(2) - tr_) / 5 + 0.05, 0.22, "soft")
    S.add(I.cymbal(0.5, r, 1.8), s_(2) - 0.3, 0, 0.32, 0.3)
    # C the record lasted less than a year: the foxtrot back, a tuba "wah-wah" falling on "year"
    stride(S, r, s_(2) - 0.15, s_(3) - 0.1, g=0.45, tuba=True)
    ty = wt(2, "year")
    for k, n in enumerate([46, 45]): S.add(I.brass(m2f(n), 0.32 if k == 0 else 0.6, 0.6, r, "tuba", fall=-300 if k else 0), ty + 0.05 + k * 0.34, 0, 0.45)
    # D work began: a snare roll into the march (horn theme, tuba stride, snare)
    tD = wt(3, "work")
    for tq, v in I.snare_roll(s_(3) + 0.1, tD, 0.05, 0.45, r, 22): S.add(I.snare(v, r, 0.12), tq, -0.1, 0.38)
    theme(S, r, tD - 0.02, s_(4) - 0.1, lead="horn", g=0.44)
    stride(S, r, tD - 0.02, s_(4) - 0.1, g=0.45, tuba=True); drums(S, r, tD - 0.02, s_(4) - 0.1, g=0.36)
    # E the Depression: a thin D minor pad, a slow soft horn, one brush a beat
    S.add(I.pad([m2f(50), m2f(57), m2f(62), m2f(65)], s_(5) - s_(4) + 0.3, 0.42, r, 0.6, 0.6, 700), s_(4) - 0.1, 0, 0.5, 0.4)
    theme(S, r, s_(4) + 0.2, s_(5) - 0.2, lead="soft", g=0.3, tr=-12, speed=1.8, start=7)
    t = s_(4)
    while t < s_(5) - 0.1: S.add(I.brush(0.22, r), t, 0.1, 0.3); t += BEAT
    # F the high steel: an airy pad, the theme on soft horn, high glock sparkle
    S.add(I.pad([m2f(53), m2f(60), m2f(65), m2f(69), m2f(72)], s_(6) - s_(5) + 0.3, 0.38, r, 0.7, 0.6, 1600), s_(5) - 0.1, 0, 0.42, 0.45)
    theme(S, r, s_(5) + 0.1, s_(6) - 0.15, lead="soft", g=0.36, speed=1.3)
    for k in range(int((s_(6) - s_(5)) / 0.5)): S.add(I.glock(m2f([89, 93, 96, 101][k % 4]), 0.3, r, 1.0), s_(5) + 0.25 + k * 0.5, 0.35 * (-1) ** k, 0.22)
    # G just in time, straight up: a rising pluck ladder and brass chords stepping up on "straight up"
    t, k = s_(6) - 0.05, 0
    while t < s_(7) - 0.1:
        S.add(I.pluck(m2f(53 + [0, 4, 7, 12][k % 4] + 2 * (k // 4)), 0.55, r, 0.35, 0.7), t, 0.25 * (-1) ** k, 0.5); t += E8; k += 1
    tu = wt(6, "straight")
    for j, c in enumerate([[60, 65, 69], [62, 67, 71], [64, 69, 72]]): chord(S, r, c, tu + j * 0.22, 0.3 if j < 2 else 0.7, 0.22, "stab")
    # H four and a half floors a week: double-time clockwork, the theme on glock on top
    clockwork(S, r, s_(7) - 0.05, s_(8) - 0.12, 0.55, rate=2.0)
    theme(S, r, s_(7), s_(8) - 0.12, lead="glock", g=0.5, speed=0.6)
    # I tallest building in the world: timpani, cymbal, full brass theme, stride and drums
    tT = wt(8, "tallest")
    S.add(I.timpani(m2f(41), 0.9, r, 2.4), s_(8) - 0.05, 0, 0.6); S.add(bassdrum(r, 0.8), s_(8) - 0.05, 0, 0.55)
    theme(S, r, s_(8) - 0.05, s_(9) - 0.1, lead="horn", g=0.46)
    stride(S, r, s_(8) - 0.05, s_(9) - 0.1, g=0.45, tuba=True); drums(S, r, s_(8) - 0.05, s_(9) - 0.1, g=0.4)
    chord(S, r, [53, 60, 65, 69, 72], tT - 0.03, 1.2, 0.24, "soft"); S.add(I.cymbal(0.55, r, 2.0), tT - 0.03, 0, 0.35, 0.3)
    # J under budget: a cheeky "ta-da" (two stabs) and a glock wink
    tb_ = wt(9, "budget")
    for k, c in enumerate([[60, 64, 67], [65, 69, 72, 77]]): chord(S, r, c, tb_ + 0.3 + k * 0.22, 0.18 if k == 0 else 0.7, 0.26, "stab")
    S.add(I.glock(m2f(89), 0.5, r, 1.4), tb_ + 0.9, 0.3, 0.35)
    t = s_(9) - 0.05
    while t < tb_ + 0.25: S.add(I.pluck(m2f(chord_at(t, s_(9))[0] - 12), 0.5, r, 0.45, 0.5), t, -0.1, 0.4); S.add(I.brush(0.25, r), t, 0.1, 0.3); t += BEAT
    # K the mooring mast: an airy waltz (vibes over a pad); "one held on": a tremolo pad, resolved at the end of the line
    t1k = wt(10, "one"); W3 = 0.42
    S.add(I.pad([m2f(53), m2f(60), m2f(64), m2f(69)], t1k - s_(10) + 0.3, 0.32, r, 0.5, 0.5, 1200), s_(10) - 0.1, 0, 0.4, 0.4)
    t, k = s_(10), 0
    while t < t1k - 0.1:
        S.add(I.vibes(m2f([65, 69, 72][k % 3] + (0 if (k // 3) % 2 == 0 else 2)), 0.45 if k % 3 == 0 else 0.3, r, 1.2), t, 0.2, 0.42); t += W3; k += 1
    trem = lambda tt_: 0.7 + 0.3 * np.sin(TAU * 7.5 * tt_)
    S.add(I.pad([m2f(55), m2f(60), m2f(62), m2f(67)], s_(11) - t1k, 0.36, r, 0.3, 0.3, 1500, trem=trem), t1k - 0.05, 0, 0.42, 0.3)
    for tq, v in I.snare_roll(e_(10) - 0.9, e_(10) - 0.05, 0.05, 0.3, r, 18): S.add(I.snare(v, r, 0.12), tq, -0.1, 0.3)
    chord(S, r, [53, 60, 65, 69], e_(10), s_(11) - e_(10) + 0.2, 0.2, "soft")
    # L the Empty State Building: everything falls away to a lonely music box; a tuba "wah-wah" after the nickname
    tE = we(11, "building") + 0.1
    S.add(I.pad([m2f(53), m2f(60), m2f(64)], s_(13) - s_(11), 0.25, r, 0.8, 0.8, 700), s_(11) - 0.05, 0, 0.32, 0.4)
    theme(S, r, s_(11), s_(13) - 0.1, lead="box", g=0.5, speed=1.5)
    for k, n in enumerate([46, 45]): S.add(I.brass(m2f(n), 0.3 if k == 0 else 0.6, 0.55, r, "tuba", fall=-300 if k else 0), tE + k * 0.32, 0, 0.4)
    # M lights on in empty floors: a glock plink on every lamp switched on, climbing
    for k, tl_ in enumerate(LAMPS): S.add(I.glock(m2f(77 + [0, 2, 4, 5, 7, 9, 12][k % 7]), 0.45, r, 1.2), tl_ + 0.03, 0.2, 0.36)
    # N tallest for almost forty years: the majestic reprise (slower horn theme, tuba stride, timpani)
    theme(S, r, s_(13) - 0.05, s_(14) - 0.1, lead="horn", g=0.46, speed=1.15)
    stride(S, r, s_(13) - 0.05, s_(14) - 0.1, g=0.42, tuba=True)
    S.add(I.timpani(m2f(41), 0.8, r, 2.0), s_(13) - 0.05, 0, 0.55); S.add(I.cymbal(0.4, r, 1.6), s_(13) - 0.05, 0, 0.3, 0.3)
    for td in DECADES: S.add(I.cymbal(0.25, r, 0.8, 1.3), td, 0.2, 0.25, 0.2)
    # O the lunch beam: the foxtrot once more; on "here" a comic button (stab, fall), then a held soft chord to the end
    th = wt(14, "here")
    stride(S, r, s_(14) - 0.05, th - 0.05, g=0.45)
    theme(S, r, s_(14) - 0.05, th - 0.1, lead="mute", g=0.4)
    S.add(I.brass(m2f(72), 0.16, 0.6, r, "stab"), th + 0.02, 0.1, 0.34)
    S.add(I.brass(m2f(65), 0.7, 0.6, r, "stab", fall=-250), th + 0.24, 0.1, 0.34)
    S.add(I.pluck(m2f(41), 0.9, r, 0.6, 0.5), th + 0.24, -0.1, 0.5)
    tz = th + 1.0
    if tz < DUR - 0.3: chord(S, r, [53, 57, 60, 65], tz, DUR - tz, 0.16, "soft")
    ir = make_ir(1.6, 5, hf=0.55)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))

def foot(kind, r):
    if kind == "concrete": return hp(G.stroll_step(r, 0.3), 200) * 0.8
    if kind == "asphalt": return lp(hp(G.stroll_step(r, 0.5), 150), 5000) * 0.75
    if kind == "lino": return hp(G.stroll_step(r, 0.15), 250) * 0.7
    if kind == "gravel":
        n = ns(0.3); y = lp(G.stroll_step(r, 0.9), 2500) * 0.55
        y[:n] += bp(r.standard_normal(n), 1800, 7000) * np.exp(-tt(0.3) / 0.035) * 0.22
        return y
    if kind == "steel":  # a boot on a steel beam: a dull thud and a short low ring
        y = hp(G.stroll_step(r, 0.2), 150) * 0.7; t = tt(0.35)
        ring = np.sin(TAU * r.uniform(310, 360) * t) * np.exp(-t / 0.05) * 0.18 + np.sin(TAU * r.uniform(740, 820) * t) * np.exp(-t / 0.03) * 0.08
        y[:len(ring)] += ring[:len(y)]; return y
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
        for j in range(extra): ev(t + r.uniform(0.06, 0.4), f"steps {kind}", foot(kind, r), db - 6 - 2 * j, r.uniform(-0.5, 0.5))

def klaxon(r, f0=330.0):
    """a 1929 motor horn: a buzzy 'ah-OO-gah' (pitch up then settling)"""
    t = tt(0.7); f = f0 * (1 + 0.55 * np.clip(t / 0.18, 0, 1) - 0.15 * np.clip((t - 0.3) / 0.3, 0, 1))
    ph = phase(f); y = np.sign(np.sin(ph)) * 0.4 + np.sin(2 * ph) * 0.3
    return fades(bp(y, 250, 3200) * 0.5, 0.02, 0.12)
def horn(r, f1=400.0, f2=500.0, dur=0.45):
    """a later car horn: two tones together"""
    t = tt(dur); y = np.sign(np.sin(TAU * f1 * t)) * 0.3 + np.sign(np.sin(TAU * f2 * t)) * 0.3
    return fades(bp(y, 300, 3000) * 0.45, 0.01, 0.06)
def engine(dur, r, f=38.0, lvl=1.0):
    n = ns(dur); t = np.arange(n) / SR
    y = lp(np.sign(np.sin(TAU * f * t + 0.3 * np.sin(TAU * 3 * t))) * 0.3 + colored(n, r, -1.0) * 0.4, 500)
    return fades(y * lvl, 0.2, 0.3)
def traffic(dur, r, era=29):
    """a street: cars passing (swelling engine noise), a murmur; era picks the horn"""
    n = ns(dur); y = np.zeros(n); t = r.uniform(0, 1.0)
    while t < dur - 0.5:
        L = r.uniform(2.0, 3.5); m = min(n - ns(t), ns(L)); env = np.sin(np.pi * np.arange(m) / max(1, m)) ** 2
        y[ns(t):ns(t) + m] += lp(colored(m, r, -1.0), r.uniform(500, 900)) * env * 0.35
        t += r.uniform(0.8, 1.8)
    return fades(y + G.babble(dur, r, 140, 1.0, 3.0, 0.3) * 0.15, 0.3, 0.3)
def wind(dur, r, lvl=1.0, gust=0.35, bright=900):
    return G.breeze(dur, r, lvl, gust, bright)
def rivet_gun(r, dur=0.7):
    """a pneumatic riveting hammer: a fast metallic chatter with a ring"""
    n = ns(dur); y = np.zeros(n); t = 0.0; rate = r.uniform(17, 22)
    while t < dur - 0.03:
        m = min(n - ns(t), ns(0.04)); tl = np.arange(m) / SR
        y[ns(t):ns(t) + m] += (hp(r.standard_normal(m), 1500) * 0.6 + np.sin(TAU * 1250 * tl) * 0.4) * np.exp(-tl / 0.008)
        t += 1 / rate
    return fades(y * 0.55, 0.01, 0.05)
def winch(dur, r, f0=90.0, f1=180.0):
    """a derrick winch hauling: a rising motor whine, gear clicks, cable creak"""
    n = ns(dur); t = np.arange(n) / SR; f = f0 + (f1 - f0) * (t / dur)
    ph = phase(f); y = (np.sin(ph) * 0.25 + np.sin(3 * ph) * 0.1 + np.sin(5 * ph) * 0.04) * (0.8 + 0.2 * np.sin(TAU * 11 * t))
    y += G.rattle(dur, r, 26.0) * 0.15
    return fades(lp(y, 2500), 0.2, 0.3)
def click(r, f=1400.0):
    t = tt(0.08); return (np.sin(TAU * f * t) * np.exp(-t / 0.006) + hp(r.standard_normal(len(t)), 2500) * np.exp(-t / 0.003)) * 0.7
def switch(r):
    """a 1930s rotary/toggle light switch: a firm snap"""
    a = click(r, 1700); b = click(r, 900) * 0.5; y = np.zeros(ns(0.1)); y[:len(a)] += a; y[ns(0.012):ns(0.012) + len(b)] += b[:ns(0.1) - ns(0.012)]
    return y
def kaching(r):
    """a cash register: two keys, the bell, the drawer sliding out"""
    y = np.zeros(ns(1.2))
    for k, tk in enumerate((0.0, 0.09)): c = click(r, 1100 + 200 * k) * 0.6; y[ns(tk):ns(tk) + len(c)] += c
    t = tt(1.0); bell = (np.sin(TAU * 2637 * t) + 0.6 * np.sin(TAU * 3951 * t) + 0.3 * np.sin(TAU * 5274 * t)) * np.exp(-t / 0.35) * 0.35
    y[ns(0.2):ns(0.2) + len(bell)] += bell
    d = G.rattle(0.35, r, 40.0) * 0.4; y[ns(0.25):ns(0.25) + len(d)] += d
    return y
def rustle(r, dur=0.35):
    n = ns(dur); return fades(bp(r.standard_normal(n), 1500, 7000) * (0.5 + 0.5 * smooth_noise(n, r, 30)) * 0.3, 0.02, 0.08)
def drone(dur, r, f=62.0):
    """an airship's engines far off: a low hum with a propeller beat"""
    n = ns(dur); t = np.arange(n) / SR
    y = (np.sin(TAU * f * t) * 0.4 + np.sin(TAU * 2 * f * t) * 0.2 + bp(r.standard_normal(n), 100, 600) * 0.2) * (0.75 + 0.25 * np.sin(TAU * 8.5 * t))
    return fades(lp(y, 900), 0.4, 0.4)
def tick(dur, r, period=1.0):
    n = ns(dur); y = np.zeros(n); t = 0.2
    while t < dur - 0.05:
        c = click(r, 2600) * 0.3; m = min(n - ns(t), len(c)); y[ns(t):ns(t) + m] += c[:m]; t += period
    return y
def whoosh(r, dur=0.5): return G.whoosh(dur, r, 0.25, 300, 1800, 0.7, 0.3, 0.15)

def build_sfx():
    r = rng(1930)
    # transitions between places: a soft air whoosh on every crossfade
    for i in (2, 3, 4, 5, 7, 8, 9, 10, 12, 14, 15, 16, 17): ev(T0(i) - 0.25, "transition", whoosh(r), -21, 0)
    # 1 the avenue, 1929: traffic, a klaxon, a riveter far up; two pairs of shoes on the pavement
    ev(0, "avenue traffic", traffic(T1(1) + 0.3, r), -13, 0)
    ev(0.9, "klaxon", klaxon(r), -15, -0.4)
    for k in range(3): ev(0.6 + k * 1.3, "riveter far", rivet_gun(r, 0.5), -27, 0.5 - 0.3 * k)
    steps(1, "concrete", -6, extra=1)
    # 2 inside the crown: wind round the stainless, a creak, the section's weight; shoes on concrete
    ev(T0(2), "crown wind", wind(T1(2) - T0(2) + 0.3, r, 0.8, 0.4, 600), -15, 0, 0.3)
    ev(T0(2) + 0.6, "creak", G.creak(1.0, r, 60, 90, rough=0.2), -20, 0.3, 0.3)
    steps(2, "concrete", -6, extra=1)
    # 3 the spire goes up: winch and a long metal groan, wind at 300 m
    ev(SP0(3), "spire winch", winch(SP1(3) - SP0(3), r, 80, 160), -11, 0.1)
    ev(SP0(3) + 0.2, "spire groan", G.chain_groan(SP1(3) - SP0(3) - 0.3, r, 0.3, 0.8), -18, 0.1)
    ev(T0(3), "high wind", wind(T1(3) - T0(3) + 0.3, r, 1.0, 0.4, 1100), -15, 0)
    # 4 the newsboy: the avenue again, his paper flapping, a klaxon
    ev(T0(4), "avenue traffic", traffic(T1(4) - T0(4) + 0.3, r), -14, 0)
    for k in range(int((T1(4) - T0(4)) / 0.9)): ev(T0(4) + 0.2 + k * 0.9, "paper", rustle(r, 0.25), -17, -0.1)
    ev(T0(4) + 1.4, "klaxon", klaxon(r, 300), -17, 0.4)
    steps(4, "concrete", -5, extra=1)
    # 5 the empty lot: wind across it, traffic beyond the fence, a tripod clink; feet on gravel
    ev(T0(5), "lot wind", wind(T1(6) - T0(5) + 0.3, r, 0.7, 0.3, 700), -15, 0)
    ev(T0(5), "street beyond", traffic(T1(6) - T0(5) + 0.3, r) * 0.6, -18, 0)
    ev(T0(5) + 0.5, "tripod", G.clink(r, 2200, 0.15), -16, 0.2)
    steps(5, "gravel", -6, extra=1)
    # 6 the Depression line: a murmur of many men, many feet on gravel
    ev(T0(6), "the line", G.babble(T1(6) - T0(6) + 0.3, r, 120, 1.0, 3.0, 0.5), -19, 0)
    steps(6, "gravel", -6, extra=6)
    # 7 the high steel: wind at 250 m, riveters' chatter, a boot on steel
    ev(T0(7), "steel wind", wind(T1(7) - T0(7) + 0.3, r, 1.1, 0.45, 1200), -12, 0)
    for k in range(4): ev(T0(7) + 0.3 + k * 1.05, "riveter", rivet_gun(r, 0.6), -20, (-0.5, 0.4, -0.2, 0.5)[k])
    steps(7, "steel", -5, extra=1)
    # 8 the site: the truck idling, the derrick winch hauling the beam up, chains; shoes on asphalt
    ev(T0(8), "truck idle", engine(T1(8) - T0(8) + 0.3, r, 30, 0.8), -16, -0.3)
    ev(SP0(8) + 0.5, "derrick winch", winch(SP1(8) - SP0(8) - 0.4, r, 100, 210), -11, 0.1)
    ev(SP0(8) + 0.55, "chain", G.chain_whip(r), -14, 0.1)
    steps(8, "asphalt", -6)
    # 9 the time-lapse: riveting chatter speeding up, wind over the roof; shoes on the roof
    tt9 = T0(9) + 0.1; gap = 0.6
    while tt9 < T1(9) - 0.2: ev(tt9, "riveter lapse", rivet_gun(r, 0.25), -18, r.uniform(-0.5, 0.5)); tt9 += gap; gap = max(0.18, gap * 0.85)
    ev(T0(9), "roof wind", wind(T1(9) - T0(9) + 0.3, r, 0.6, 0.3, 800), -17, 0)
    steps(9, "concrete", -6)
    # 10 the avenue, 1931: traffic, a klaxon; four pairs of work boots
    ev(T0(10), "avenue traffic", traffic(T1(10) - T0(10) + 0.3, r), -14, 0)
    ev(T0(10) + 0.8, "klaxon", klaxon(r, 350), -18, -0.4)
    steps(10, "concrete", -5, extra=3)
    # 11 under budget: the lobby door, shoes on stone, the cash register on "budget"
    ev(T0(11), "street", traffic(T1(11) - T0(11) + 0.3, r) * 0.7, -17, 0)
    steps(11, "concrete", -5)
    ev(wt(9, "budget") + 0.05, "ka-ching", kaching(r), -5, 0.15)
    # 12 / 13 the deck and the mast: wind, gusts, the airship's engines far off then close, rope creak
    ev(T0(12), "deck wind", wind(T1(13) - T0(12) + 0.3, r, 1.1, 0.5, 1100), -12, 0)
    ev(T0(12), "airship far", drone(T1(12) - T0(12) + 0.3, r) * 0.5, -20, 0.4)
    steps(12, "concrete", -6, extra=1)
    ev(T0(13), "airship engines", drone(T1(13) - T0(13) + 0.3, r, 58), -14, 0.1)
    ev(T0(13) + 0.4, "mooring creak", G.creak(1.4, r, 40, 70, rough=0.25), -15, -0.2)
    ev(T0(13) + 2.0, "gust", wind(1.6, r, 1.4, 0.6, 1400), -12, 0.3)
    # 14 the empty corridor: footsteps echoing, a clock ticking, the clerk whistling to himself
    ev(T0(14), "clock", tick(T1(14) - T0(14) + 0.3, r), -20, 0.4, 0.4)
    steps(14, "lino", -4, )
    for k, x in enumerate(EV):
        if x[1].startswith("step lino") and T0(14) - 0.1 <= x[0] <= T1(14) + 0.1: EV[k] = (x[0], x[1], x[2], x[3], x[4], 0.6)
    tw0 = T0(14) + 0.35
    _, wh = I.whistle([(tw0 + k * 0.3, 0.28 if k % 4 != 3 else 0.55, n, 0.8) for k, n in enumerate([77, 81, 84, 89, 88, 86, 84, 81, 82, 84])], r)
    ev(tw0 - 0.15, "whistle", wh, -9, -0.1, 0.45)
    # 15 lights on at night: the janitor's shoes on lino, the broom, a switch snap for every lamp, the city far off
    ev(T0(15), "city night", traffic(T1(15) - T0(15) + 0.3, r) * 0.25, -22, 0)
    steps(15, "lino", -6)
    for tl_ in LAMPS: ev(tl_, "light switch", switch(r), -6, 0.2)
    # 16 forty years on the avenue: traffic, a horn of each decade, a whoosh at each jump
    ev(T0(16), "avenue traffic", traffic(T1(16) - T0(16) + 0.3, r), -14, 0)
    ev(T0(16) + 0.4, "klaxon 1931", klaxon(r), -17, -0.4)
    for td, h in zip(DECADES, (horn(r, 380, 480), horn(r, 300, 380, 0.5), horn(r, 420, 525, 0.35))):
        ev(td - 0.18, "decade whoosh", whoosh(r, 0.35), -16, 0); ev(td + 0.35, "decade horn", h, -18, -0.3)
    steps(16, "concrete", -6)
    # 17 the lunch beam: wind at 260 m, boots on steel until they stop, pails set down, laughter and chatter, paper
    ev(T0(17), "beam wind", wind(T1(17) - T0(17) + 0.3, r, 1.0, 0.45, 1100), -13, 0)
    steps(17, "steel", -5, extra=5)
    for k, ts_ in enumerate(SITS): ev(ts_ + 0.05, "pail down", G.clink(r, 1400 + 120 * (k % 4), 0.2, 0.7), -18, -0.5 + 0.1 * k)
    ev(STOP17 + 0.3, "lunch chatter", G.babble(max(0.5, T1(17) - STOP17), r, 125, 1.1, 4.5, 0.7), -18, 0)
    ev(STOP17 + 0.6, "paper", rustle(r, 0.5), -18, 0.2)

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
    for name, s in [("voice", voice), ("music", music), ("sfx", sfx)]: write_wav(os.path.join(HERE, f"stem_{name}.wav"), s * g)
    rep = [f"# The Tower Built in 410 Days: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
