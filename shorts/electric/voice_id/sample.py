# Indonesian voice sample with Chatterbox + the Apache-2.0 Indonesian fine-tune (grandhigh/Chatterbox-TTS-Indonesian).
# Usage: HF_HOME=... /tmp/claude-0/cbenv/bin/python sample.py out.wav [ref.wav|-] [exaggeration] [cfg]
import os, sys, torch, torchaudio as ta
from chatterbox.tts import ChatterboxTTS
from huggingface_hub import hf_hub_download
from safetensors.torch import load_file
torch.set_num_threads(int(os.environ.get("TTS_THREADS", "4")))
LINES = [
    "Listrik dinamai dari segumpal getah pohon yang membatu.",
    "Orang Yunani kuno menggosok batu ambar dengan bulu, dan batu itu langsung menarik jerami dari tanah.",
    "Sekarang, baterai Volta muat di saku kamu. Power bank, charger, sampai smart plug yang bisa kamu nyalakan dari HP.",
]
out, ref = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != "-" else None)
ex = float(sys.argv[3]) if len(sys.argv) > 3 else 0.7
cfg = float(sys.argv[4]) if len(sys.argv) > 4 else 0.4
m = ChatterboxTTS.from_pretrained(device="cpu")
m.t3.load_state_dict(load_file(hf_hub_download("grandhigh/Chatterbox-TTS-Indonesian", "t3_cfg.safetensors"), device="cpu"))
m.t3.eval()
torch.manual_seed(7)
wavs = []
for s in LINES:
    w = m.generate(s, audio_prompt_path=ref, exaggeration=ex, cfg_weight=cfg)
    wavs += [w, torch.zeros(1, int(0.35 * m.sr))]
    print(round(w.shape[1] / m.sr, 2), "s", s[:50], flush=True)
ta.save(out, torch.cat(wavs, 1), m.sr)
