# Clone the previous short's narrator (ElevenLabs VO, shorts/nusantara/voice/voice_raw.wav) with F5-TTS (open source,
# CPU) and speak SCRIPT.md sentence by sentence; numbers and names are spelled for the TTS. Output: voice_raw.wav
# (natural pace, 48 kHz mono) + per-sentence takes in takes/. Run in the f5env venv:
#   HF_HOME=... HF_HUB_DISABLE_XET=1 /tmp/claude-0/f5env/bin/python clone_vo.py [sentence_index ...]
import os, re, sys
import numpy as np, soundfile as sf
from f5_tts.api import F5TTS
HERE = os.path.dirname(os.path.abspath(__file__))
REF = os.path.join(HERE, "ref.wav")
REF_TEXT = ("The country with the most Muslims on Earth was never conquered by a single Muslim army. It's the thirteen "
            "hundreds, and the Hindu and Buddhist kingdoms of these islands sell the world its spices.")
SAY = {"1400s": "fourteen hundreds", "1486": "fourteen eighty-six", "1570": "fifteen seventy", "1770": "seventeen seventy",
       "Ternate": "Ter-nah-teh", "Baabullah": "Bah-boo-lah", "Hairun": "Hai-roon", "kretek": "kreh-tek", "Gujarat": "Goo-ja-raht"}
script = open(os.path.join(HERE, "..", "SCRIPT.md")).read().split("## Script (VO)")[1].strip()
lines = [l.strip() for l in script.splitlines() if l.strip()]
def spoken(s):
    for k, v in SAY.items(): s = s.replace(k, v)
    return s
os.makedirs(os.path.join(HERE, "takes"), exist_ok=True)
only = [int(a) for a in sys.argv[1:]]
tts = F5TTS(model="F5TTS_v1_Base", device="cpu")
for i, line in enumerate(lines):
    if only and i not in only: continue
    wav, sr, _ = tts.infer(REF, REF_TEXT, spoken(line), nfe_step=32, speed=1.0, seed=1486 + i, remove_silence=False)
    sf.write(os.path.join(HERE, "takes", f"s{i:02d}.wav"), wav, sr)
    print(i, round(len(wav) / sr, 2), "s", line[:60], flush=True)
