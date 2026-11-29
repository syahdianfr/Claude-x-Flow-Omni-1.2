# Sound for "The Clove Island" (Ternate and the clove trade): synthesized SFX (own numpy synthesis + the skill's
# sfx_gen / instruments) and an ORIGINAL gamelan-flavoured score (slendro-like pentatonic, synthesized bronze
# metallophones, pot gongs, hanging gongs and a kendang drum; no samples, no existing piece), laid on the VO (voice
# unchanged). Standard mix: music +3 dB, SFX -6 dB; music ducks -3 dB under the words (keyed from words.json).
# Master -15 LUFS integrated, <= -1.2 dBTP, 48 kHz stereo 24-bit, exact picture length.
# Every time below is a picture time from hyperframes-video/nusantara/src/story.ts + cast.ts (picture locked first).
# Usage: python nusantara_audio.py -> mix.wav, stem_voice/music/sfx.wav, cues.md
import os, sys, json
import numpy as np
from scipy.ndimage import uniform_filter1d, maximum_filter1d
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from dsp import (SR, TAU, ns, tt, rng, lp, hp, bp, colored, smooth_noise, fades, phase, modal, pan, st, make_ir, convolve_st,
                 integrated, momentary_max, true_peak, read_wav, write_wav, dbg, lra)
import instruments as I
import sfx_gen as G

FPS = 30
SENT = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'hyperframes-video', 'cloves', 'assets', 'data', 'sentences.json')))
TOTAL = int(np.ceil((SENT[-1]['e'] + 0.45) * FPS))
sw = lambda i, k: SENT[i]['w'][min(k, len(SENT[i]['w']) - 1)]
DUR = TOTAL / FPS
N = ns(DUR)
ROOT = os.path.dirname(HERE)


def env_ad(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(t - a, 0) / d)

# ---------------------------------------------------------------- gamelan (own synthesis)
SL = [0, 240, 475, 720, 960]  # slendro-like steps (cents)
def sl(deg, base=262.0):
    o, k = divmod(deg, 5)
    return base * 2 ** (o + SL[k] / 1200)

def saron(f, vel=0.7, r=None, dur=1.6):
    """bronze bar on a trough: inharmonic bar modes + a soft mallet knock"""
    m = [(f, 1.0, 0.9), (f * 2.76, 0.35, 0.25), (f * 5.40, 0.14, 0.09), (f * 8.93, 0.06, 0.04)]
    y = modal(dur, [(fr, a, d) for fr, a, d in m], r)
    n = len(y); t = np.arange(n) / SR
    knock = bp((r or rng(1)).standard_normal(n), 900, 3500) * np.exp(-t / 0.006) * 0.25
    return (y + knock) * vel

def bonang(f, vel=0.6, r=None, dur=1.5):
    """kettle (pot) gong: a hummy fundamental, a strong 2nd mode, slight beating"""
    m = [(f, 1.0, 1.1), (f * 1.006, 0.5, 1.0), (f * 2.02, 0.42, 0.5), (f * 3.1, 0.15, 0.22), (f * 4.3, 0.06, 0.1)]
    return modal(dur, m, r) * vel

def gong(f=48.0, vel=0.9, r=None, dur=7.0):
    """gong ageng / kempul: swelling hum with the slow 'ombak' beat of two close modes"""
    n = ns(dur); t = np.arange(n) / SR
    swell = (1 - np.exp(-t / 0.09)) * np.exp(-t / (dur * 0.38))
    y = (np.sin(TAU * f * t) + 0.9 * np.sin(TAU * (f + 0.55) * t) + 0.45 * np.sin(TAU * f * 2.01 * t + 1) + 0.25 * np.sin(TAU * f * 2.93 * t)
         + 0.12 * np.sin(TAU * f * 4.12 * t)) * swell
    hit = lp((r or rng(2)).standard_normal(n), 400) * np.exp(-t / 0.02) * 0.4
    return (y * 0.45 + hit) * vel

def kendang(kind="dhah", vel=0.7, r=None):
    """two-headed drum: 'dhah' = low open stroke with a pitch drop, 'tak' = dry slap, 'dung' = mid"""
    r = r or rng(3)
    if kind == "tak":
        n = ns(0.12); t = np.arange(n) / SR
        return (bp(r.standard_normal(n), 900, 3400) * np.exp(-t / 0.018) + np.sin(phase(420 + 0 * t)) * np.exp(-t / 0.03) * 0.4) * vel
    n = ns(0.6); t = np.arange(n) / SR
    f0 = 118 if kind == "dhah" else 190
    y = np.sin(phase(f0 * (1 + 0.5 * np.exp(-t / 0.03)) * (1 - 0.18 * (1 - np.exp(-t / 0.25))))) * np.exp(-t / (0.22 if kind == "dhah" else 0.12))
    return (y + bp(r.standard_normal(n), 200, 1500) * np.exp(-t / 0.01) * 0.3) * vel

def suling(f, dur, vel=0.5, r=None):
    """bamboo flute: the fife voice, breathier, a little vibrato"""
    y = I.fife(f, dur, vel, r)
    n = len(y); t = np.arange(n) / SR
    return y * (1 + 0.08 * np.sin(TAU * 5.4 * t)) + bp((r or rng(4)).standard_normal(n), 1500, 6000) * 0.012 * vel

class Score:
    def __init__(self): self.dry = np.zeros((2, N)); self.wet = np.zeros((2, N))
    def add(self, x, t, p=0.0, g=1.0, send=0.22):
        if t >= DUR or t < -1: return
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * g
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m > 0: self.dry[:, i:i + m] += y[:, :m]; self.wet[:, i:i + m] += y[:, :m] * send

BEAT = 0.6  # balungan beat (100 bpm)
def balungan(S, r, t0, t1, pattern, base=262.0, g=0.55, bonang_on=True, kendang_on=True, gong_every=16, octave=0):
    """the core melody on saron, bonang elaborating at double speed, kendang groove, kempul / gong on phrase ends"""
    k, t = 0, t0
    while t < t1 - 0.05:
        deg = pattern[k % len(pattern)]
        if deg is not None:
            S.add(saron(sl(deg + 5 * octave, base), 0.55 + 0.1 * (k % 2 == 0), r), t, -0.25, g)
            if bonang_on:
                for h in range(2): S.add(bonang(sl(deg + 5 + (h % 2), base), 0.35, r, 1.0), t + h * BEAT / 2, 0.3, g * 0.55)
        if kendang_on:
            S.add(kendang("dhah" if k % 4 == 0 else "tak", 0.45 if k % 4 == 0 else 0.3, r), t, 0.05, g * 0.8)
            if k % 2 == 1: S.add(kendang("dung", 0.25, r), t + BEAT / 2, 0.05, g * 0.6)
        if (k + 1) % gong_every == 0: S.add(gong(48.0, 0.8, r, 6.0), t + BEAT, 0, g * 1.1, 0.35)
        elif (k + 1) % 4 == 0: S.add(gong(96.0, 0.5, r, 2.6), t + BEAT, 0, g * 0.6, 0.3)
        k += 1; t += BEAT

def tifa(vel=0.7, r=None, high=False):
    """Moluccan tifa (single-headed drum): a short pitched thump with a slap"""
    r = r or rng(5); n = ns(0.5); t = np.arange(n) / SR
    f0 = 165 if high else 105
    y = np.sin(phase(f0 * (1 + 0.6 * np.exp(-t / 0.02)))) * np.exp(-t / (0.12 if high else 0.2))
    return (y + bp(r.standard_normal(n), 400, 2500) * np.exp(-t / 0.012) * 0.35) * vel

def pluck_cn(f, vel=0.5, r=None):
    """guzheng-like plucked string: bright attack, gentle bend down"""
    return I.pluck(f, vel, r, 1.4, 0.75, 0.12)

def compose():
    S, r = Score(), rng(1570)
    A = [2, 3, 2, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 2, 0]
    B = [4, 3, 2, 3, 4, 5, 4, 3, 1, 2, 3, 2, 1, 0, 1, 2]
    e = lambda i: SENT[i]['e']; s = lambda i: SENT[i]['s']
    # hook: a big gong, tifa roll, a totobuang (gong-chime) call
    S.add(gong(46.0, 1.0, r, 7.0), 0.0, 0, 1.0, 0.4)
    for k in range(10): S.add(tifa(0.3 + 0.05 * k, r, k % 2 == 1), 0.05 + k * 0.1, 0.05, 0.7)
    for k, d in enumerate([5, 7, 6, 5, 4, 5, None, 7, 9]):
        if d is not None: S.add(bonang(sl(d), 0.6, r, 1.2), 1.0 + k * 0.26, 0.2, 0.55)
    balungan(S, r, s(1) - 0.1, e(1) + 0.3, A, g=0.5)
    # China: pentatonic plucks; Europe: a lute-like pluck line
    for k, d in enumerate([7, 9, 10, 9, 7, 5, 7, None, 9, 10, 12, 10]):
        if d is not None: S.add(pluck_cn(sl(d, 262.0), 0.45, r), s(2) + k * 0.3, 0.25, 0.5)
    for k, n in enumerate([62, 66, 69, 66, 64, 62]): S.add(I.pluck(I.m2f(n), 0.45, r, 0.9, 0.5), sw(2, 14) + k * 0.25, -0.2, 0.45)
    # the trade: the full balungan with tifa groove
    balungan(S, r, s(3) - 0.1, e(5) + 0.3, B, g=0.5)
    S.add(gong(46.0, 0.9, r, 6.0), sw(5, 12), 0, 0.8, 0.4)
    # the Portuguese: low drone and a falling line; the talks; silence at the murder
    S.add(I.pad([I.m2f(38), I.m2f(45), I.m2f(50)], max(0.5, sw(6, 11) - s(6)), 0.4, r, 0.6, 0.3, 700), s(6), 0, 0.5, 0.3)
    for k, d in enumerate([4, 3, 2, 1]): S.add(saron(sl(d), 0.45, r, 1.6), s(6) + k * 0.6, -0.2, 0.45)
    S.add(gong(40.0, 0.9, r, 6.0), sw(6, 11), 0, 0.9, 0.45)
    # luckily (smug, thin) / unluckily: Baabullah's war drums
    for k in range(4): S.add(bonang(sl(6 - k), 0.4, r, 1.0), s(7) + k * 0.3, 0.2, 0.4)
    t = s(8) - 0.05
    while t < e(9):
        S.add(tifa(0.55, r), t, -0.1, 0.8); S.add(tifa(0.35, r, True), t + 0.15, 0.1, 0.6); t += 0.3
    S.add(gong(46.0, 1.0, r, 6.0), sw(8, 5), 0, 1.0, 0.45)
    balungan(S, r, s(9), e(9) + 0.2, [2, 3, 5, 6, 5, 3, 5, 6], g=0.5, kendang_on=False, gong_every=8)
    # the explanation: the beat steadies; the ice-cream truck plays its music box jingle
    balungan(S, r, s(10) - 0.1, e(10) + 0.2, [2, 3, 2, 1], g=0.45, bonang_on=False, gong_every=8)
    for k, n in enumerate([76, 79, 84, 79, 81, 79, 76, 74, 76, 79, 81, 84]): S.add(I.musicbox(I.m2f(n), 0.5, r, 1.0), s(11) + k * 0.2, 0.3, 0.55)
    # the Dutch: a dark low gong and drone under the fires
    S.add(I.pad([I.m2f(36), I.m2f(43), I.m2f(48)], max(0.5, e(12) - s(12) + 0.3), 0.45, r, 0.4, 0.4, 600), s(12), 0, 0.55, 0.3)
    S.add(gong(40.0, 0.9, r, 6.0), s(12) + 0.2, 0, 0.8, 0.4)
    # the legend at night: sparse saron and suling
    for k, d in enumerate([5, 7, 8, 7, 5, 4]): S.add(suling(sl(d), 0.5, 0.3, r), s(13) + k * 0.55, 0.3, 0.45)
    for k, d in enumerate([2, 4, 5]): S.add(saron(sl(d), 0.35, r, 2.0), s(13) + 0.3 + k * 1.1, -0.2, 0.4)
    # today: light, bright, ends on a gong
    balungan(S, r, s(14) - 0.1, e(14) - 0.2, A, g=0.5, gong_every=99)
    S.add(gong(48.0, 0.9, r, 5.0), e(14) + 0.05, 0, 0.8, 0.4)
    ir = make_ir(1.8, 5, hf=0.5)
    return S.dry + convolve_st(S.wet, ir)[:, :N]

# ---------------------------------------------------------------- SFX
EV = []
def ev(t, name, x, db=0.0, p=0.0, send=0.12):
    EV.append((t, name, x, db, p, send))
def span(i): return T0[i], T1[i] - T0[i] + 0.25

def moo(r, dur=1.1, f0=120.0, relief=False):
    """cow: nasal formant voice on a falling pitch (a contented, sighing low)"""
    n = ns(dur); t = np.arange(n) / SR
    f = f0 * (1.15 - 0.3 * t / dur) * (1 + 0.01 * np.sin(TAU * 5 * t))
    y = sum(np.sin(k * phase(f)) / k for k in range(1, 18))
    y = bp(y, 180, 1400) + 0.4 * bp(y, 600, 900)
    e = np.minimum(1, t / 0.12) * np.minimum(1, (dur - t) / (0.35 if relief else 0.2))
    return lp(y * e, 2000) * 0.6

def snort(r):
    n = ns(0.35); t = np.arange(n) / SR
    return bp(r.standard_normal(n), 250, 1800) * np.exp(-t / 0.08) * np.minimum(1, t / 0.02)

def boom(r, size=1.0, dur=2.6):
    n = ns(dur); t = np.arange(n) / SR; nz = r.standard_normal(n)
    thump = np.sin(phase(46 * (1 + 0.9 * np.exp(-t / 0.05)))) * np.exp(-t / (0.35 * size)) * 2.0
    return fades(thump + bp(nz, 600, 6000, 1) * np.exp(-t / 0.025) * 1.2 + lp(colored(n, r, 1.2), 160) * env_ad(n, 0.08, 1.0 * size) * 2.5, 0.0, 0.4)

def pop(r, f=900):
    t = tt(0.14); return np.sin(phase(f * (1 + 0.8 * np.exp(-t / 0.012)))) * np.exp(-t / 0.04)

def motorbike(r, dur=2.6):
    n = ns(dur); t = np.arange(n) / SR
    prox = np.exp(-((t - dur / 2) / (dur / 3.2)) ** 2)
    f = 62 * (1 + 0.12 * np.tanh((dur / 2 - t) * 3)) * (1 + 0.02 * smooth_noise(n, r, 6))
    y = sum(np.sin(k * phase(f)) / k ** 0.8 for k in range(1, 20))
    return lp(y, 2200) * (0.15 + prox) * 0.5 + bp(r.standard_normal(n), 300, 3000) * prox * 0.15

def build_sfx():
    r = rng(1570)
    s = lambda i: SENT[i]['s']; e = lambda i: SENT[i]['e']
    sea = lambda d, c=0.6: G.water_bed(d, r, c, 0.5) * 0.7 + G.breeze(d, r, 0.9, 0.2, 700) * 0.5
    ev(0, "open sea", sea(sw(0, 14), 0.5), -5, 0)
    ev(sw(0, 14), "grove birds", G.bird_chirps(e(0) - sw(0, 14) + 0.5, r, 0.8), -10, 0.2)
    ev(sw(0, 16), "pop", pop(r, 760), -6, 0.2)
    ev(s(1), "high sea wind", G.breeze(e(1) - s(1) + 0.4, r, 1.0, 0.3, 900), -8, 0)
    for k in range(5): ev(sw(1, 10) + k * 0.22, "chime", I.glock(sl(9 + k % 3), 0.5, r, 1.2), -11, -0.4 + 0.2 * k)
    ev(s(2), "court hush", G.babble(sw(2, 14) - s(2), r, 140, 1.0, 2.5, 0.35), -20, 0)
    ev(sw(2, 12), "court gong", gong(140.0, 0.5, r, 2.5), -10, 0.2)
    ev(sw(2, 16), "coins", sum(G.clink(r, 2600 + 400 * (k % 3), 0.15) for k in range(1)), -8, 0)
    for k in range(6): ev(sw(2, 16) + k * 0.1, "coin", G.clink(r, 2500 + 300 * (k % 3), 0.18), -9, 0.2)
    ev(s(3), "ships at sea", sea(e(3) - s(3) + 0.4, 0.8), -4, 0)
    ev(s(3) + 0.4, "sails", G.flag_flutter(e(3) - s(3), r), -13, 0.2)
    ev(s(4), "port bustle", G.babble(e(4) - s(4) + 0.4, r, 150, 1.0, 4.5, 0.85) + sea(e(4) - s(4) + 0.4, 0.4) * 0.5, -10, 0)
    for k in range(10): ev(s(4) + 0.3 + k * 0.33, "coin", G.clink(r, 2400 + 250 * (k % 4), 0.16), -11, -0.3 + 0.06 * k)
    ev(s(5), "dawn birds", G.bird_chirps(sw(5, 12) - s(5), r, 0.9), -10, 0.2)
    ev(sw(5, 12), "court murmur", G.babble(e(5) - sw(5, 12) + 0.4, r, 160, 1.0, 3.0, 0.5), -16, 0)
    ev(s(6), "harbour", sea(sw(6, 7) - s(6) + 0.3, 0.6), -6, 0)
    ev(s(6) + 0.3, "rigging creak", G.creak(0.8, r, 80, 120), -12, -0.3)
    ev(sw(6, 7), "candle room", G.breeze(e(6) - sw(6, 7) + 0.3, r, 0.3, 0.1, 400), -18, 0)
    ev(sw(6, 11), "candle out", G.whoosh(0.4, r, 0.2, 400, 1600, 0.4, 0.2, 0.1), -10, 0)
    ev(s(7), "gulls and sea", sea(e(7) - s(7) + 0.3, 0.4), -10, 0)
    ev(s(8), "war canoe sea", sea(e(9) - s(8) + 0.3, 0.9), -5, 0)
    for k in range(12): ev(s(8) + k * 0.28, "paddle", lp(G.stroll_step(r, 0.2), 800) * 1.4, -11, (k % 2) * 0.4 - 0.2)
    for tk in [s(9) + 0.3, s(9) + 0.9, s(9) + 1.6]: ev(tk, "cannon", boom(r, 0.8), -6, -0.2)
    ev(sw(9, 9), "flag", G.flag_flutter(1.0, r), -8, 0.2)
    ev(sw(9, 10), "map shimmer", G.breeze(e(9) - sw(9, 10) + 0.3, r, 0.3, 0.1, 1200), -18, 0)
    for k in range(18): ev(sw(9, 11) + k * 0.12, "twinkle", I.glock(sl(10 + k % 4), 0.3, r, 0.8), -16, -0.5 + 0.06 * k)
    ev(s(10), "market crowd", G.babble(e(10) - s(10) + 0.4, r, 150, 1.0, 5.0, 0.95), -8, 0)
    for k in range(6): ev(s(10) + 0.3 + k * 0.22, "coin", G.clink(r, 2600, 0.15), -10, -0.4 + 0.15 * k)
    ev(s(11), "hot street", G.babble(sw(11, 14) - s(11), r, 160, 1.0, 3.5, 0.6) + G.bird_chirps(sw(11, 14) - s(11), r, 0.3) * 0.5, -12, 0)
    ev(sw(11, 14), "sea", sea(e(11) - sw(11, 14) + 0.3, 0.4), -8, 0)
    crack = np.zeros(ns(e(12) - s(12) + 0.4)); rr = rng(9)
    for k in range(int((e(12) - s(12)) * 40)): i = rr.integers(0, len(crack) - 400); crack[i:i + 300] += bp(rr.standard_normal(300), 1200, 6000) * np.exp(-np.arange(300) / 40) * rr.uniform(0.2, 1)
    ev(s(12), "fire crackle", crack + lp(colored(len(crack), r, 1.0), 300) * 0.3, -5, 0)
    ev(s(12) + 0.3, "whoosh flames", G.whoosh(1.2, r, 0.3, 200, 1800, 0.8, 0.5, 0.3), -8, 0)
    ev(s(13), "crickets", G.crickets(e(13) - s(13) + 0.4, r, 4), -10, 0)
    for k in range(6): ev(s(13) + 0.4 + k * 0.45, "tiptoe", hp(G.stroll_step(r, 0.1), 1200) * 0.6, -16, 0.3)
    ev(s(14), "village", G.babble(e(14) - s(14) + 0.5, r, 170, 1.0, 3.5, 0.5) + G.bird_chirps(e(14) - s(14) + 0.5, r, 0.5) * 0.5, -13, 0)
    rake = np.zeros(ns(sw(14, 8) - s(14) + 0.2)); rr2 = rng(11)
    for k in range(int(len(rake) / SR * 2.4)): i = int(k * SR / 2.4); n = ns(0.3); rake[i:i + n] += bp(rr2.standard_normal(min(n, len(rake) - i)), 900, 5000)[:min(n, len(rake) - i)] * 0.25
    ev(s(14), "rakes on cloves", rake, -10, -0.2)
    for k in range(9): ev(sw(14, 8) + 0.1 + k * 0.17, "kretek crackle", hp(G.clink(r, 4200 + 300 * (k % 3), 0.05), 2500), -9, 0.2)

def render_sfx():
    build_sfx()
    dry = np.zeros((2, N)); wet = np.zeros((2, N))
    for t, name, x, db, p, send in EV:
        x = np.asarray(x, np.float64)
        y = (pan(x, p) if x.ndim == 1 else x) * dbg(db)
        i = ns(max(0.0, t)); m = min(N - i, y.shape[1])
        if m <= 0: continue
        dry[:, i:i + m] += y[:, :m]; wet[:, i:i + m] += y[:, :m] * send
    ir = make_ir(1.1, 7, hf=0.6)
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
    words = json.load(open(os.path.join(ROOT, "voice", "words.json")))
    key = np.zeros(N)
    for w in words: key[ns(max(0, w["s"] - 0.08)):ns(w["e"] + 0.12)] = 1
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
    rep = [f"# The Clove Island: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original score: gamelan / tifa / totobuang, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
