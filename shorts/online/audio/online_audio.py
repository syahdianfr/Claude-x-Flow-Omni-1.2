# Sound for "The Decade America Logged On": synthesized SFX (own numpy synthesis + the skill's sfx_gen / instruments) and
# an ORIGINAL score (our own 96 bpm groove in D major, no existing tune): a tine electric piano, a synth bass, a drum
# machine, plucks and a glockenspiel hook of our own. It grows from piano and bass in 1990 to the full groove for Mosaic,
# stops dead for the dial-up handshake (the screech plays alone in the pause after "waited for this"), returns for the
# phone line and the free discs, climbs with the IPO board (a rising arpeggio and a riser into a crash on "billion"),
# mellows for the Seattle garage, drops to one chord for the deadpan laser-pointer collector, builds again for the
# Menlo Park garage and the money years, then a tape-stop on "burst" with the bubble's pop; a sparse minor piano for the
# crash, a warm pad for "the people stayed online" and the full groove resolving on a big D major chord for today.
# SFX: footsteps on the walkers' actual footfalls (picture timeline), the 1990 street and a payphone coin, campus wind
# and snow, keyboard clicks and the modem handshake (dial tone, DTMF, answer tone, FSK, line probes, the hiss), Mum's
# handset with the handshake faint in the receiver, birds and a mower in the suburb, the trading street with a brick
# phone ringing and a cheer on "billion", Seattle rain on the garage with a tape gun and boxes, a parcel, the pointer
# clicking into the case, a car in Menlo Park, a cash-register ding and fluttering banknotes, the bubble stretching and
# popping, gasps, an emptier street, crickets and a TV at dusk, and today's notification chimes.
# Standard mix: music +3 dB, SFX -6 dB, voice unchanged; music ducks -3 dB under the words. Master -15 LUFS, <= -1.2
# dBTP, 48 kHz, exact length.
# Usage: (hyperframes-video/online/scripts/export_timeline.sh first) python3 online_audio.py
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
HF = os.path.join(ROOT, '..', '..', 'hyperframes-video', 'online')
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
T_SCREECH, T_SCREECH_END, T_CONNECT, T_PICKUP = BT['screech'], BT['screechEnd'], BT['connect'], BT['pickup']
T_BOARD0, T_BOARD1, T_POP = BT['board0'], BT['board1'], BT['pop']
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

BPM = 96
BEAT = 60 / BPM
STEP = BEAT / 4
BAR = 4 * BEAT
SWING = 0.1 * STEP
# our own progressions, (bass, voicing): Dmaj9 Bm11 Gmaj9 A11 / Bm Gmaj7 Em7 F#7
CH_MAJ = [(38, [54, 57, 61, 64]), (35, [52, 57, 62, 66]), (43, [54, 57, 59, 62]), (45, [52, 55, 59, 62])]
CH_MIN = [(35, [50, 54, 57, 62]), (43, [50, 54, 59, 62]), (40, [50, 55, 59, 62]), (42, [49, 52, 58, 61])]
# our own hook (four bars, 16th steps: (step, midi, length))
HOOK = [[(0, 69, 3), (3, 66, 3), (6, 69, 2), (8, 71, 4), (12, 69, 2), (14, 66, 2)],
        [(0, 64, 4), (4, 62, 2), (6, 64, 2), (8, 66, 6)],
        [(0, 69, 3), (3, 66, 3), (6, 69, 2), (8, 74, 4), (12, 73, 2), (14, 71, 2)],
        [(0, 69, 6), (8, 66, 2), (10, 64, 2), (12, 62, 4)]]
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

def compose():
    S, r = Score(), rng(1990)
    # A 1990: piano, bass and hats; Mosaic: the full groove with the hook; "plugged into the phone line": thins, and
    # stops dead for the handshake
    groove(S, 0.0, s_(1) - 0.05, 1, r=r, hats=0.7)
    S.add(I.cymbal(0.35, r, 2.2, 1.2), np.ceil(s_(1) / STEP) * STEP, 0, 0.22, 0.4)
    groove(S, s_(1) - 0.05, s_(2) - 0.05, 2, hook='glock', r=r)
    groove(S, s_(2) - 0.05, T_SCREECH, 1, r=r, until=T_SCREECH + 0.02, hats=0.6)
    # B connected: a quick rising Dmaj9 "ta-da", then the bass line (nobody could call); the free discs: full groove
    tB = T_SCREECH_END + 0.05
    for j, n in enumerate([62, 66, 69, 73, 76]): S.add(epiano(m2f(n + 12), 0.5), tB + 0.05 * j, -0.3 + 0.15 * j, 0.22, 0.4)
    groove(S, tB + 0.3, s_(4) - 0.05, 1, r=r)
    groove(S, s_(4) - 0.05, s_(5) - 0.05, 2, hook='pluck', r=r)
    # C Netscape: level 3; from "sold" a rising arpeggio and a riser into a crash on "billion"
    groove(S, s_(5) - 0.05, s_(6) - 0.05, 3, hook=None, r=r)
    t, k = T_BOARD0, 0
    while t < T_BOARD1:
        n = [62, 66, 69, 73][k % 4] + 12 * min(2, k // 8); S.add(I.pluck(m2f(n), 0.55, r, 0.3, 0.8), t, 0.3, 0.2, 0.3); t += STEP; k += 1
    S.add(riser(T_BOARD1 - T_BOARD0, r), T_BOARD0, 0, 0.5, 0.3)
    S.add(I.cymbal(0.6, r, 2.6, 1.3), T_BOARD1, 0, 0.3, 0.4)
    S.add(kick(1.0), T_BOARD1, 0, 0.6, 0.05)
    # D Seattle: mellow piano, bass, soft hats; eBay: the hook on vibes over the groove
    groove(S, s_(6) - 0.05, s_(7) - 0.05, 1, r=r, hats=0.6)
    groove(S, s_(7) - 0.05, s_(8) - 0.05, 2, hook='vibes', r=r)
    # E the collector: one held chord under the deadpan line, two glock notes after it; Menlo Park: the build again
    for j, n in enumerate(CH_MAJ[0][1]): S.add(epiano(m2f(n), 0.4, 3.5), s_(8) - 0.05 + 0.012 * j, -0.2 + 0.13 * j, 0.3, 0.35)
    S.add(I.glock(m2f(81), 0.5, r, 1.2), e_(8) + 0.12, 0.2, 0.3, 0.4); S.add(I.glock(m2f(86), 0.5, r, 1.6), e_(8) + 0.12 + STEP * 2, 0.2, 0.3, 0.4)
    groove(S, s_(9) - 0.05, s_(10) - 0.05, 2, hook='ep', r=r)
    # F the money years: everything, the hook on glock; "the bubble burst": tension on the A chord with a riser; a
    # tape-stop on the pop (the band slows to a halt)
    SB = Score()
    S.add(I.cymbal(0.5, r, 2.4, 1.3), np.ceil((s_(10) - 0.05) / STEP) * STEP, 0, 0.26, 0.4)
    groove(SB, s_(10) - 0.05, s_(11) - 0.05, 3, hook='glock', r=r)
    groove(SB, s_(11) - 0.05, T_POP + 1.0, 2, chords=[CH_MAJ[3]], r=r, hats=1.2)
    SB.add(riser(T_POP - s_(11) + 0.05, r), s_(11) - 0.05, 0, 0.4, 0.3)
    dry = tape_stop(SB.dry, T_POP, 0.7); wet = tape_stop(SB.wet, T_POP, 0.7)
    S.dry += dry; S.wet += wet
    # G the crash: sparse minor piano, a low pad
    tG = T_POP + 1.1
    groove(S, tG, s_(13) - 0.1, 0, chords=CH_MIN, r=r, g=0.9)
    S.add(I.pad([m2f(n) for n in [35, 47, 54]], s_(13) - tG, 0.3, r, 1.2, 1.4, 700, 6), tG, 0, 0.16, 0.4)
    # H "but the people stayed online": warm major chords and a pad, the hook's opening softly on the piano
    tH = s_(13) - 0.1
    groove(S, tH, s_(14) - 0.05, 0, r=r)
    S.add(I.pad([m2f(n) for n in [50, 57, 62, 66, 69]], s_(14) - tH, 0.35, r, 0.8, 1.0, 1200, 7), tH, 0, 0.16, 0.4)
    # I today: the full groove with the hook, resolving on a big Dmaj9 after the last word
    tI = s_(14) - 0.05; tz = e_(14) + 0.15
    S.add(I.cymbal(0.4, r, 2.2, 1.2), np.ceil(tI / STEP) * STEP, 0, 0.22, 0.4)
    groove(S, tI, tz - 0.05, 3, hook='glock', r=r, until=tz + 0.1)
    for j, n in enumerate([38, 50, 57, 61, 64, 66, 69, 73]): S.add(epiano(m2f(n), 0.55, 4.0), tz + 0.02 * j, -0.35 + 0.1 * j, 0.3, 0.4)
    S.add(I.pad([m2f(n) for n in [50, 57, 61, 64, 69]], DUR - tz, 0.4, r, 0.2, 0.8, 1500, 7), tz, 0, 0.2, 0.45)
    S.add(I.cymbal(0.45, r, 3.0, 1.2), tz, 0, 0.25, 0.4); S.add(kick(1.0), tz, 0, 0.55, 0.05)
    S.add(I.glock(m2f(86), 0.5, r, 2.5), tz + 0.02, 0.2, 0.25, 0.4)
    ir = make_ir(1.8, 5, hf=0.6)
    out = S.dry + convolve_st(S.wet, ir)[:, :N]
    i0, i1 = ns(T_SCREECH + 0.05), ns(T_SCREECH_END)   # nothing but the modem in the pause
    out[:, i0:i1] *= np.clip(1 - np.arange(i1 - i0) / ns(0.08), 0, 1)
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

def build_sfx():
    r = rng(1995)
    for i in (2, 3, 5, 6, 7, 8, 9, 10, 11, 13, 14, 15): ev(T0(i) - 0.25, "transition", whoosh(r), -24, 0)
    # 1 1990 Main Street: traffic, a payphone coin, birds; the townspeople's shoes
    ev(0, "street 1990", traffic(T1(1) + 0.3, r, 0.8), -15, 0)
    ev(0.1, "birds", G.bird_chirps(T1(1) + 0.3, r, 0.4), -22, 0.3)
    ev(T0(1) + 0.6, "payphone coins", coins(r), -16, 0.35)
    steps(1, "concrete", -6, extra=2)
    # 2 the snowy campus: wind, snow under the students' boots
    ev(T0(2), "campus wind", wind(T1(2) - T0(2) + 0.3, r, 0.8, 0.35, 800), -16, 0)
    steps(2, "snow", -6, extra=2)
    # 3 the den: room tone and the computer's fan; the teen's steps on the carpet; keys, Enter; the handshake alone
    ev(T0(3), "den room tone", roomtone(T1(3) - T0(3) + 0.3, r), -22, 0, 0.3)
    steps(3, "carpet", -5)
    ts3 = tstop(3) + 0.3
    if ts3 < T_SCREECH - 0.6:
        t = ts3
        while t < T_SCREECH - 0.4: ev(t, "keys", keyclick(r), -16, 0.15, 0.2); t += r.uniform(0.09, 0.2)
    ev(T_SCREECH - 0.2, "enter", keyclick(r), -13, 0.15, 0.2)
    ev(T_SCREECH, "modem handshake", modem(T_SCREECH_END - T_SCREECH - 0.05, r), 0, 0.1, 0.25)
    # 4 the kitchen: Mum's steps on the lino, the handset off the hook, the handshake faint in the receiver
    ev(T0(4), "kitchen room tone", roomtone(T1(4) - T0(4) + 0.3, r, 50), -23, 0, 0.3)
    steps(4, "lino", -5)
    ev(T_PICKUP, "handset lifted", handset(r), -12, -0.2, 0.2)
    ev(T_PICKUP + 0.2, "modem in the receiver", receiver_hiss(min(2.4, T1(4) - T_PICKUP), r), -21, -0.2, 0.1)
    # 5 the suburb: birds, a mower far off, a mailbox lid; the carrier's shoes; the neighbour's discs rattling
    ev(T0(5), "birds", G.bird_chirps(T1(5) - T0(5) + 0.3, r, 0.6), -18, 0.2)
    ev(T0(5), "mower far", engine(T1(5) - T0(5) + 0.3, r, 28, 0.5), -27, -0.5)
    ev(T0(5) + 1.2, "mailbox lid", metal_clank(r), -17, 0.3)
    ev(T0(5) + 0.4, "discs rattle", disc_clatter(T1(5) - T0(5) - 0.4, r), -20, -0.3)
    steps(5, "concrete", -6)
    # 6 the trading street: traffic, an excited murmur, a brick phone ringing; a cheer on "billion"
    ev(T0(6), "street", traffic(T1(6) - T0(6) + 0.3, r), -15, 0)
    ev(T0(6), "traders", murmur(T1(6) - T0(6) + 0.3, r, 7, 1.0, (4.0, 5.5)), -17, 0)
    ev(T0(6) + 0.8, "brick phone", brickring(2.6, r), -17, 0.4)
    ev(T_BOARD1 - 0.1, "cheer", G.applause(min(2.5, T1(6) - T_BOARD1 + 0.6), r, 24) * 0.6 + 0, -16, 0)
    for k in range(3): ev(T_BOARD1 + 0.05 * k, "whoop", G.hurrah(r, r.uniform(150, 210), 1.0), -18, -0.3 + 0.3 * k)
    steps(6, "asphalt", -6, extra=2)
    # 7 the Seattle garage: rain on the roof, a tape gun, boxes set down; his steps on the concrete floor
    ev(T0(7), "rain", rain(T1(7) - T0(7) + 0.3, r), -15, 0)
    ev(T0(7) + 0.5, "tape gun", tape_rip(r), -14, -0.3)
    ev(T0(7) + 2.3, "box down", box_thump(r), -14, -0.3)
    ev(T0(7) + 3.6, "tape gun", tape_rip(r, 0.45), -15, -0.3)
    steps(7, "concrete", -6)
    # 8 the suburb: birds, a jogger's quick steps on the far pavement, the parcel rustling; the buyer's shoes
    ev(T0(8), "birds", G.bird_chirps(T1(8) - T0(8) + 0.3, r, 0.6), -18, 0.2)
    ev(T0(8), "parcel", paper(T1(8) - T0(8), r, 0.4), -22, 0)
    t = T0(8) + 0.1
    while t < T1(8): ev(t, "jogger", foot("concrete", r), -19, -0.4); t += 0.36
    steps(8, "concrete", -6)
    # 9 the collector's den: wood floor, the pointer clicking into its slot
    ev(T0(9), "den", roomtone(T1(9) - T0(9) + 0.3, r), -23, 0, 0.3)
    steps(9, "wood", -5)
    tin = tstop(9) + 1.0
    if tin < T1(9): ev(tin, "pointer in the case", G.clink(r, 2900, 0.08, 0.7) + 0, -12, 0.2, 0.2)
    # 10 Menlo Park: birds, a car passing on the street; the students' steps with their computers
    ev(T0(10), "birds", G.bird_chirps(T1(10) - T0(10) + 0.3, r, 0.5), -19, 0.3)
    ev(T0(10), "car passing", car_pass(T1(10) - T0(10) + 0.3, r, 2.0), -17, 0.2)
    steps(10, "asphalt", -6, extra=1)
    # 11 money pours in: the street, a happy murmur, a cash-register ding, banknotes fluttering
    ev(T0(11), "street", traffic(T1(11) - T0(11) + 0.3, r, 0.8), -16, 0)
    ev(T0(11), "happy crowd", murmur(T1(11) - T0(11) + 0.3, r, 5, 0.9), -19, 0)
    ev(T0(11), "banknotes", paper(T1(11) - T0(11) + 0.3, r), -16, 0.1)
    ev(T0(11) + 0.6, "cha-ching", register(r), -12, 0.3)
    steps(11, "concrete", -6, extra=3)
    # 12 the bubble stretches and pops; gasps; the notes fall
    ev(T0(12), "street", traffic(T1(12) - T0(12) + 0.3, r, 0.7), -17, 0)
    ev(T_POP - 0.7, "bubble stretch", stretch(r, 0.7), -14, 0, 0.3)
    ev(T_POP, "POP", pop(r), -2, 0, 0.35)
    for k in range(4): ev(T_POP + 0.3 + 0.08 * k, "gasp", G.whoa(r), -15, -0.4 + 0.25 * k)
    ev(T_POP + 0.2, "notes falling", paper(max(0.5, T1(12) - T_POP), r, 0.8), -17, 0)
    steps(12, "concrete", -6, extra=3)
    # 13 2000-2002: wind on an emptier street, boxes carried out; far traffic
    ev(T0(13), "wind", wind(T1(13) - T0(13) + 0.3, r, 0.9, 0.4, 700), -16, 0)
    ev(T0(13), "far traffic", traffic(T1(13) - T0(13) + 0.3, r, 0.4), -22, 0)
    steps(13, "concrete", -6, extra=2)
    # 14 dusk: crickets, a TV through a window; the couple's steps
    ev(T0(14), "crickets", G.crickets(T1(14) - T0(14) + 0.3, r, 3), -19, 0.2)
    ev(T0(14), "tv in a window", tv_voice(T1(14) - T0(14) + 0.3, r), -25, -0.4, 0.2)
    steps(14, "concrete", -6, extra=1)
    # 15 today: the street, birds, phones chiming and buzzing in the crowd
    ev(T0(15), "street today", traffic(DUR - T0(15) + 0.2, r, 0.7), -16, 0)
    ev(T0(15), "birds", G.bird_chirps(DUR - T0(15) + 0.2, r, 0.4), -21, 0.3)
    for k, dt in enumerate((0.6, 1.5, 2.3, 3.4, 4.6)):
        if T0(15) + dt < T1(15) - 0.3: ev(T0(15) + dt, "phone chime", chime(r, k), -17, (-0.5, 0.4, -0.1, 0.6, -0.3)[k])
    ev(T0(15) + 2.9, "phone buzz", buzz(r), -18, 0.3)
    steps(15, "concrete", -6, extra=4)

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
    rep = [f"# The Decade America Logged On: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0]) if not name.startswith("steps ")]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
