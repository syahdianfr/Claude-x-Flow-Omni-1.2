# Assemble the cloned VO: trim each F5-TTS take, join with natural gaps -> voice_raw.wav (48 kHz), speed 1.3x
# (rubberband) -> voice.wav; align every take on its own (pocketsphinx forced alignment) -> words.json and the
# per-sentence timings the picture reads (hyperframes-video/note/assets/data/sentences.json). Times are in the 1.3x VO.
import os, re, json, subprocess
import numpy as np, soundfile as sf
from pocketsphinx import Decoder
HERE = os.path.dirname(os.path.abspath(__file__)); TEMPO, GAP, SR = 1.3, 0.34, 48000
SENT_OUT = os.path.join(HERE, "..", "..", "..", "hyperframes-video", "slinky", "assets", "data", "sentences.json")
TOK_OUT = SENT_OUT.replace("sentences.json", "words_script.json")
# raw seconds before the 1.3x speed-up: a beat after the hook, a breath before the explanation, a long beat after "cheap"
GAP_AFTER = {0: 0.7, 1: 0.4, 2: 0.5, 3: 0.5, 4: 0.6, 5: 0.5, 6: 0.5, 7: 0.5, 8: 0.9, 9: 0.5, 10: 0.6, 11: 0.5, 12: 0.5, 13: 0.6}
script = open(os.path.join(HERE, "..", "SCRIPT.md")).read().split("## Script (VO)")[1].split("\n## ")[0].strip()
lines = [l.strip() for l in script.splitlines() if l.strip()]
if os.environ.get("ONLY"): lines = lines[: int(os.environ["ONLY"])]
SPELL = {}
DICT = {"unluckily": "AH N L AH K AH L IY", "minnesota": "M IH N AH S OW T AH", "idaho": "AY D AH HH OW", "spencer": "S P EH N S ER", "hymn": "HH IH M", "dabs": "D AE B Z"}
def words_of(l):
    for k, v in SPELL.items(): l = l.replace(k, v)
    return [w.lower() for w in re.findall(r"[A-Za-z']+", l)]
def load(i):
    x, sr = sf.read(os.path.join(HERE, "takes", f"s{i:02d}.wav"), dtype="float32")
    if x.ndim > 1: x = x.mean(1)
    x = np.interp(np.arange(0, len(x) * SR / sr) * sr / SR, np.arange(len(x)), x).astype(np.float32)
    env = np.convolve(np.abs(x), np.ones(480) / 480, "same"); on = np.where(env > 0.012)[0]
    a, b = max(0, on[0] - int(0.04 * SR)), min(len(x), on[-1] + int(0.08 * SR))
    return x[a:b]
dec = Decoder(samprate=16000, bestpath=False)
NEW = [w for w in DICT if dec.lookup_word(w) is None]   # add_word fails on a word the dictionary already has
for w in NEW: dec.add_word(w, DICT[w], w == NEW[-1])
pieces, sents, words_all, cur = [], [], [], 0.0
for i, line in enumerate(lines):
    x = load(i); ws = words_of(line)
    m3 = len(x) // 3 * 3; pcm16 = x[:m3].reshape(-1, 3).mean(1)  # 48k -> 16k
    seg = None
    for pad in (0.0, 0.3, 0.6):   # a take the grammar can't finish: retry with a little silence after it
        p16 = np.concatenate([pcm16, np.zeros(int(pad * 16000), np.float32)])
        dec.set_align_text(" ".join(ws)); dec.start_utt(); dec.process_raw((np.clip(p16, -1, 1) * 32767).astype(np.int16).tobytes(), full_utt=True); dec.end_utt()
        try: seg = [(re.sub(r"\(\d+\)$", "", s.word), s.start_frame / 100, (s.end_frame + 1) / 100) for s in dec.seg() if s.word not in ("<s>", "</s>", "<sil>", "(NULL)")]
        except TypeError: seg = None
        if seg and len(seg) == len(ws): break
    if not seg or len(seg) != len(ws):   # last resort: spread the words over the take by their length
        print("FALLBACK sentence", i); L = len(x) / SR - 0.12; cw = np.cumsum([0] + [len(w) + 2 for w in ws]); cw = cw / cw[-1]
        seg = [(w, 0.04 + L * cw[k], 0.04 + L * cw[k + 1] - 0.03) for k, w in enumerate(ws)]
    if len(seg) != len(ws): print("WARN sentence", i, "aligned", len(seg), "of", len(ws))
    on = [(cur + a) / TEMPO for _, a, _ in seg]; en = [(cur + b) / TEMPO for _, _, b in seg]
    sents.append({"s": round(on[0], 3), "e": round(en[-1], 3), "w": [round(v, 3) for v in on]})
    words_all += [{"w": w, "s": round((cur + a) / TEMPO, 3), "e": round((cur + b) / TEMPO, 3), "sent": i} for w, a, b in seg]
    g = GAP_AFTER.get(i, GAP); pieces += [x, np.zeros(int(g * SR), np.float32)]; cur += len(x) / SR + g
raw = np.concatenate([np.zeros(int(0.05 * SR), np.float32)] + pieces)
for s in sents: s["s"] += 0.05 / TEMPO; s["e"] += 0.05 / TEMPO; s["w"] = [v + 0.05 / TEMPO for v in s["w"]]
for w in words_all: w["s"] += 0.05 / TEMPO; w["e"] += 0.05 / TEMPO
sf.write(os.path.join(HERE, "voice_raw.wav"), raw / max(1e-6, np.abs(raw).max()) * 0.9, SR)
subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", os.path.join(HERE, "voice_raw.wav"), "-af", f"rubberband=tempo={TEMPO}:pitchq=quality", "-ar", str(SR), os.path.join(HERE, "voice.wav")], check=True)
json.dump(words_all, open(os.path.join(HERE, "words.json"), "w"), indent=0)
json.dump(sents, open(SENT_OUT, "w"))
json.dump([words_of(l) for l in lines], open(TOK_OUT, "w"))
print("VO", round(len(raw) / SR / TEMPO, 2), "s;", len(words_all), "words;", "sentence starts", [round(s["s"], 2) for s in sents])
