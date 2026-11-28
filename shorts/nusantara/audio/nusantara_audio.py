# Sound for "No Army Needed" (the spread of Islam in Indonesia): synthesized SFX (own numpy synthesis + the skill's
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

FPS, TOTAL = 30, 2328
DUR = TOTAL / FPS
N = ns(DUR)
ROOT = os.path.dirname(HERE)
SHOTS = [0, 56, 130, 266, 330, 438, 527, 605, 668, 747, 860, 937, 1009, 1134, 1235, 1330, 1406, 1498, 1564, 1657, 1760, 1862, 1956, 2079, 2176, 2255, TOTAL]
T0 = {i + 1: SHOTS[i] / FPS for i in range(26)}
T1 = {i + 1: SHOTS[i + 1] / FPS for i in range(26)}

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

def compose():
    S, r = Score(), rng(1414)
    A = [2, 3, 2, 1, 2, 3, 4, 3, 2, 1, 0, 1, 2, 3, 2, 0]           # our own balungan lines (slendro degrees)
    B = [4, 3, 2, 3, 4, 5, 4, 3, 1, 2, 3, 2, 1, 0, 1, 2]
    # A hook (0-4.2): big gong, kendang roll, saron call
    S.add(gong(46.0, 1.0, r, 7.0), 0.0, 0, 1.0, 0.4)
    for k in range(8): S.add(kendang("tak" if k % 2 else "dung", 0.3 + 0.05 * k, r), 0.05 + k * 0.12, 0.05, 0.7)
    for k, d in enumerate([5, 6, 7, 6, 5, 4, 5, None, 3, 4, 5]):
        if d is not None: S.add(saron(sl(d), 0.7, r), 1.0 + k * 0.28, -0.2, 0.55)
    S.add(gong(48.0, 0.9, r, 5.0), 4.23, 0, 0.9, 0.4)
    # B (4.3-14.6): the spice ports: lilting balungan
    balungan(S, r, 4.3, 14.6, A)
    for k, d in enumerate([7, 8, 7, 6, 7, None, 5, 6, 7, 8, 9, 8]):
        if d is not None: S.add(suling(sl(d), 0.5, 0.35, r), 8.9 + k * 0.42, 0.3, 0.5)
    # C (14.6-17.6): luckily: rising saron run into a bright gong
    for k in range(14): S.add(saron(sl(3 + k), 0.6, r, 1.0), 14.75 + k * 0.11, -0.2 + 0.03 * k, 0.5)
    S.add(gong(96.0, 0.7, r, 2.5), 16.3, 0, 0.6)
    balungan(S, r, 16.4, 17.6, [5, 6, 5, 4], bonang_on=True, kendang_on=True, gong_every=99)
    # D (17.6-20.2): unluckily: everything stops, one falling saron line and a low kempul
    for k, d in enumerate([4, 3, 2, 1]): S.add(saron(sl(d), 0.45, r, 1.8), 17.75 + k * 0.5, -0.1, 0.45)
    S.add(gong(72.0, 0.6, r, 3.5), 19.57, 0, 0.6)
    # E (20.3-31.2): settling, the wedding, Malacca: warm and fuller; gong on "converts"
    balungan(S, r, 20.3, 31.2, B, g=0.5)
    for k, d in enumerate([5, 7, 8, 7, 5, None, 6, 7, 6, 5, 4, None, 5, 7, 9, 8, 7, None, 6, 5]):
        if d is not None: S.add(suling(sl(d), 0.48, 0.35, r), 20.6 + k * 0.5, 0.3, 0.45)
    S.add(gong(46.0, 0.9, r, 6.0), 28.81, 0, 0.8, 0.4)
    # F (31.2-37.8): good for business: faster, busier; bonang accents on the three mosques
    t = 31.3
    while t < 37.7:
        S.add(kendang("tak", 0.35, r), t, 0.05, 0.6); S.add(kendang("dung", 0.3, r), t + 0.15, 0.05, 0.5)
        t += 0.3
    balungan(S, r, 31.3, 37.8, [2, 3, 5, 3, 2, 3, 5, 6], g=0.5, kendang_on=False, gong_every=99)
    for tp in [34.35, 35.95, 37.15]:
        for h, d in enumerate([5, 7, 9]): S.add(bonang(sl(d), 0.6, r, 1.2), tp + h * 0.07, 0.2, 0.6)
    # G (37.8-41.2): dawn on Java: one long gong, slow saron, suling line
    S.add(gong(46.0, 0.8, r, 7.0), 37.9, 0, 0.75, 0.45)
    for k, d in enumerate([2, 4, 5, 4]): S.add(saron(sl(d), 0.4, r, 2.2), 38.1 + k * 0.8, -0.2, 0.45)
    for k, d in enumerate([7, 8, 9, 8, 7, 5]): S.add(suling(sl(d), 0.62, 0.32, r), 38.3 + k * 0.48, 0.3, 0.45)
    # H (41.2-49.9): the wayang night: the gamelan proper
    balungan(S, r, 41.25, 47.0, A, g=0.55, gong_every=8)
    for tk in [44.5, 45.6, 46.3]: S.add(G.rattle(0.18, r, 60) * 0.5, tk, 0.4, 0.5)  # kecrek: the dalang's metal plates
    for k, d in enumerate([4, 5, 4, 3, 2]): S.add(saron(sl(d), 0.4, r, 2.0), 47.1 + k * 0.55, -0.2, 0.4)
    S.add(gong(48.0, 0.7, r, 5.0), 48.34, 0, 0.6, 0.4)
    # I (49.9-55.2): Kudus: gentle bonang over a slow balungan
    balungan(S, r, 50.0, 55.2, [3, 2, 3, 5, 6, 5, 3, 2], g=0.42, kendang_on=False, gong_every=8)
    # J (55.2-62.1): the analogy: the same steady beat; at "new words over a beat" a new melody joins on top
    balungan(S, r, 55.3, 62.1, [2, 3, 2, 1], g=0.5, bonang_on=False, gong_every=8)
    for k, d in enumerate([9, 8, 7, 9, 10, 9, 8, 7, 8, 9]): S.add(I.vibes(sl(d, 262.0), 0.45, r, 1.0), 60.2 + k * 0.19, 0.35, 0.45)
    # K (62.1-69.3): remix, then the map: full ensemble, pad swells as the lights spread
    balungan(S, r, 62.2, 69.3, B, g=0.52, gong_every=8)
    S.add(I.pad([sl(0, 131), sl(2, 131), sl(4, 131), sl(7, 131)], 4.2, 0.4, r, 1.2, 1.2, 900), 65.3, 0, 0.55, 0.4)
    # L (69.3-77.6): today: grand phrase, then the comic tag on "not beef" and the last gong
    S.add(gong(46.0, 1.0, r, 7.0), 69.43, 0, 0.9, 0.45)
    balungan(S, r, 69.5, 75.6, A, g=0.55, gong_every=99)
    for h, d in enumerate([7, 5]): S.add(bonang(sl(d), 0.7, r, 1.4), 76.55 + h * 0.22, 0.2, 0.7)
    S.add(gong(48.0, 0.9, r, 5.0), 77.05, 0, 0.8, 0.4)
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

def pop(r, f=900):
    t = tt(0.14); return np.sin(phase(f * (1 + 0.8 * np.exp(-t / 0.012)))) * np.exp(-t / 0.04)

def motorbike(r, dur=2.6):
    n = ns(dur); t = np.arange(n) / SR
    prox = np.exp(-((t - dur / 2) / (dur / 3.2)) ** 2)
    f = 62 * (1 + 0.12 * np.tanh((dur / 2 - t) * 3)) * (1 + 0.02 * smooth_noise(n, r, 6))
    y = sum(np.sin(k * phase(f)) / k ** 0.8 for k in range(1, 20))
    return lp(y, 2200) * (0.15 + prox) * 0.5 + bp(r.standard_normal(n), 300, 3000) * prox * 0.15

def build_sfx():
    r = rng(1414)
    sea = lambda d, c=0.6: G.water_bed(d, r, c, 0.5) * 0.7 + G.breeze(d, r, 0.9, 0.2, 700) * 0.5
    # 1 modern plaza at golden hour: crowd, birds
    ev(0, "plaza crowd", G.babble(T1[1] + 0.3, r, 150, 1.0, 3.5, 0.8), -10, 0)
    ev(0, "evening birds", G.bird_chirps(T1[1] + 0.3, r, 0.6), -14, 0.3)
    # 2 at sea: waves, rope creaks, sail
    t0, d = span(2); ev(t0, "sea", sea(d, 0.8), -4, 0); ev(t0 + 0.3, "rope creak", G.creak(0.9, r, 90, 140), -12, -0.3); ev(t0 + 0.6, "sail", G.flag_flutter(d - 0.6, r), -14, 0.2)
    # 3 port town: market murmur, birds; sack pat on "sell"
    t0, d = span(3); ev(t0, "market", G.babble(d, r, 160, 1.0, 4.0, 0.7), -13, 0); ev(t0, "birds", G.bird_chirps(d, r, 0.5), -13, -0.3); ev(t0, "breeze", G.breeze(d, r, 0.7, 0.2, 800), -12, 0)
    ev(7.52, "sack pat", G.stroll_step(r, 0.9), -6, 0.1)
    # 4-5 harbour: water lapping, creaks; sacks thump on the pier on the spice words; footsteps forward
    t0, d = span(4); ev(t0, "harbour", sea(d + T1[5] - T1[4], 0.5), -6, 0)
    for tk in [9.4, 10.0, 10.65]: ev(tk, "hull creak", G.creak(0.6, r, 80, 120), -14, (tk - 10) * 0.6)
    for tk in [11.25, 11.78, 12.44]: ev(tk, "sack thump", lp(G.stroll_step(r, 0.2), 900) * 2.2, -3, 0)
    for k in range(3): ev(13.0 + k * 0.17, "step", G.stroll_step(r, 0.4), -9, -0.2 + 0.2 * k)
    t0, d = span(5); ev(t0, "port murmur", G.babble(d, r, 140, 1.0, 3.8, 0.6), -18, 0)
    # 6 luckily: the monsoon whoosh, full sails flapping, spray
    t0, d = span(6); ev(t0, "open sea", sea(d, 0.9), -3, 0)
    ev(14.65, "monsoon gust", G.whoosh(1.6, r, 0.35, 250, 2600, 0.9, 0.6, 0.3), 0, -0.3)
    ev(15.3, "sails fill", G.flag_flutter(2.0, r), -6, 0.2)
    # 7 unluckily: wind dies, a limp flag, a sigh, a thud on the kick
    t0, d = span(7); ev(t0, "still harbour", G.water_bed(d, r, 0.35, 0.3), -9, 0)
    ev(17.75, "wind dies", G.whoosh(0.9, r, 0.1, 300, 1200, 0.6, 0.8, 0.1), -8, 0.2)
    ev(18.6, "sigh", G.oof(r, "oof"), -14, -0.2)
    ev(19.57, "pier thud", lp(G.stroll_step(r, 0.1), 600) * 2.0, -4, 0)
    # 8 wedding: guests cheer softly; 9 kids' laughter as patter of steps
    t0, d = span(8); ev(t0, "village", G.babble(d, r, 180, 1.1, 4.5, 0.8), -14, 0); ev(t0 + 0.4, "birds", G.bird_chirps(d, r, 0.5), -15, 0.3)
    ev(21.6, "guests cheer", G.hurrah(r, 190, 1.0), -14, 0)
    t0, d = span(9); ev(t0, "village", G.babble(d, r, 210, 1.15, 5.0, 0.6), -17, 0)
    for k in range(10): ev(22.4 + k * 0.2, "kid step", G.stroll_step(r, 0.3), -14, -0.3 + 0.06 * k)
    # 10-12 Malacca: busy port; royal hush; coins and a handshake
    t0, d = span(10); ev(t0, "busy port", G.babble(d, r, 150, 1.0, 5.0, 0.9) + sea(d, 0.4) * 0.6, -8, 0)
    for tk in [25.6, 26.9, 27.8]: ev(tk, "rigging creak", G.creak(0.5, r, 100, 160), -15, 0.4)
    t0, d = span(11); ev(t0, "court murmur", G.babble(d, r, 160, 1.0, 3.0, 0.5), -18, 0)
    t0, d = span(12); ev(t0, "pier crowd", G.babble(d, r, 170, 1.05, 5.0, 0.9), -11, 0)
    ev(31.95, "handshake", hp(G.stroll_step(r, 0.9), 800), -8, 0)
    for k in range(9): ev(32.0 + k * 0.13, "coin", G.clink(r, 2600 + 300 * (k % 3), 0.18), -8, -0.4 + 0.1 * k)
    # 13 the mosques pop up: whoosh up + pop + chime
    t0, d = span(13); ev(t0, "coast breeze", G.breeze(d, r, 0.8, 0.25, 900) + G.water_bed(d, r, 0.3, 0.4) * 0.5, -9, 0)
    for tp in [34.35, 35.95, 37.15]:
        ev(tp - 0.25, "rise", G.whoosh(0.4, r, 0.7, 500, 3000, 0.6, 0.1, 0.2), -8, 0)
        ev(tp, "pop", pop(r, 700), -4, 0); ev(tp + 0.02, "chime", I.glock(sl(9), 0.6, r, 1.4), -10, 0.2)
    # 14 dawn terraces: birds, water trickle, soft steps
    t0, d = span(14); ev(t0, "dawn birds", G.bird_chirps(d, r, 0.9), -10, 0.2); ev(t0, "paddy water", G.water_bed(d, r, 0.2, 1.2), -16, -0.3)
    for k in range(9): ev(38.0 + k * 0.36, "step", G.stroll_step(r, 0.6), -16, 0)
    # 15-17 the wayang night: crickets, audience hush; puppets swish; torch crackle at the gate
    t0, d = span(15); dn = T1[17] - t0; ev(t0, "crickets", G.crickets(dn, r, 4), -11, 0)
    ev(t0, "audience", G.babble(T1[15] - t0, r, 150, 1.0, 2.5, 0.4), -20, 0)
    for tk in [43.6, 44.75, 46.1]: ev(tk, "puppet swish", G.whoosh(0.35, r, 0.4, 600, 3500, 0.5, 0.1, 0.25), -10, 0.1)
    t0, d = span(17)
    crack = np.zeros(ns(d)); rr = rng(9)
    for k in range(int(d * 14)): i = rr.integers(0, len(crack) - 400); crack[i:i + 300] += bp(rr.standard_normal(300), 1500, 6000) * np.exp(-np.arange(300) / 40) * rr.uniform(0.2, 1)
    ev(t0, "torch crackle", crack, -12, 0)
    ev(49.25, "gate creak", G.creak(0.7, r, 70, 110), -12, -0.2)
    # 18-19 Kudus: birds, breeze; the cow's contented low; garland
    t0, d = span(18); dk = T1[19] - t0; ev(t0, "kudus day", G.bird_chirps(dk, r, 0.6) + G.breeze(dk, r, 0.6, 0.2, 800) * 0.6, -11, 0)
    ev(53.4, "moo", moo(r, 1.2, 118), -8, 0.2)
    ev(54.3, "content moo", moo(r, 0.9, 112, True), -12, 0.2)
    # 20-21 analogy at night: crickets; the order (whoosh + thud)
    t0, d = span(20); ev(t0, "crickets", G.crickets(T1[21] - t0, r, 3), -14, 0)
    ev(57.7, "point", G.whoosh(0.3, r, 0.4, 500, 2500, 0.4, 0.1, 0.2), -9, -0.2)
    # 22 golden Kudus; 23 map twinkles as the lights spread
    t0, d = span(22); ev(t0, "evening", G.bird_chirps(d, r, 0.5) + G.breeze(d, r, 0.6, 0.15, 700) * 0.5, -12, 0)
    tw = rng(23)
    for k in range(28): tk = 65.45 + tw.uniform(0, 3.6); ev(tk, "twinkle", I.glock(sl(int(tw.integers(10, 14))), 0.3, tw, 1.0), -16, float(tw.uniform(-0.6, 0.6)))
    # 24 today's crowd; 25-26 the street: a motorbike, spoons, the buffalo's snort, the relieved cow
    t0, d = span(24); ev(t0, "big crowd", G.babble(d, r, 150, 1.0, 5.0, 0.95), -8, 0); ev(t0, "evening birds", G.bird_chirps(d, r, 0.5), -15, 0.3)
    t0, d = span(25); dd = TOTAL / FPS - t0; ev(t0, "street", G.babble(dd, r, 160, 1.0, 4.0, 0.6) + G.breeze(dd, r, 0.5, 0.2, 900) * 0.5, -14, 0)
    ev(72.9, "motorbike", motorbike(r, 2.6), -9, -0.4)
    for tk in [73.6, 74.4, 75.2]: ev(tk, "spoon", G.clink(r, 3300, 0.1), -14, 0.3)
    ev(75.72, "bowl clink", G.clink(r, 2100, 0.25, 0.8), -8, -0.1)
    ev(75.95, "buffalo snort", snort(r), -6, 0.2)
    ev(76.62, "relieved moo", moo(r, 0.95, 105, True), -6, 0.3)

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
    rep = [f"# No Army Needed: sound cues ({DUR:.3f} s, 48 kHz stereo)", "",
           f"- master: {integrated(out):.2f} LUFS integrated, true peak {true_peak(out):.2f} dBTP, LRA {lra(out):.1f} LU",
           f"- voice {integrated(voice * g):.2f} LUFS, music {integrated(music * g):.2f} LUFS (original gamelan-style score, ducked -3 dB under words), sfx {integrated(sfx * g):.2f} LUFS", "",
           "| t (s) | frame | event | dB | pan |", "|---|---|---|---|---|"]
    rep += [f"| {t:.2f} | {round(t * FPS)} | {name} | {db:+.0f} | {p:+.1f} |" for t, name, x, db, p, s in sorted(EV, key=lambda e: e[0])]
    open(os.path.join(HERE, "cues.md"), "w").write("\n".join(rep) + "\n")
    print("\n".join(rep[:5]))

if __name__ == "__main__":
    main()
