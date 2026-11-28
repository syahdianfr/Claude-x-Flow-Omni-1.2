# forced-align SCRIPT.md VO text to the RAW (1.0x) wav, then scale to the 1.3x voice.wav -> words.json [{w,s,e}] (s)
import re, json, sys, subprocess
from pocketsphinx import Decoder
wav, out, script = sys.argv[1], sys.argv[2], sys.argv[3]
TEMPO = float(sys.argv[4]) if len(sys.argv) > 4 else 1.3
txt = open(script).read().split('## Script (VO)')[1].split('##')[0]
txt = (txt.replace("1300s", "thirteen hundreds").replace("1414", "fourteen fourteen")
          .replace("240", "two hundred and forty"))
words = re.findall(r"[A-Za-z']+", txt)
pcm = subprocess.run(["ffmpeg","-v","error","-i",wav,"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout
dec = Decoder(samprate=16000, bestpath=False)
for w, p in {"pasai":"P AA S AY", "wali":"W AA L IY", "songo":"S AO NG G OW", "sunan":"S UW N AA N",
             "kalijaga":"K AA L IY JH AA G AH", "kudus":"K UW D UW S", "unluckily":"AH N L AH K AH L IY", "remix":"R IY M IH K S"}.items():
    dec.add_word(w, p, w == "unluckily")
dec.set_align_text(" ".join(w.lower() for w in words))
dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
seg = [(s.word, s.start_frame/100/TEMPO, (s.end_frame+1)/100/TEMPO) for s in dec.seg() if s.word not in ("<s>","</s>","<sil>","(NULL)")]
seg = [(re.sub(r"\(\d+\)$","",w),a,b) for w,a,b in seg]
print(len(seg), "aligned of", len(words))
json.dump([{"w":w,"s":round(a,3),"e":round(b,3)} for w,a,b in seg], open(out,"w"), indent=0)
for w,a,b in seg: print(f"{a:6.2f} {b:6.2f} {w}")
