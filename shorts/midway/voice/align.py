# forced-align SCRIPT.md VO text to a wav -> words.json [{w,s,e}] (seconds)
import re, json, sys, subprocess, numpy as np
from pocketsphinx import Decoder, Config
wav, out = sys.argv[1], sys.argv[2]
txt = open(sys.argv[3]).read().split('## Script (VO)')[1]
txt = txt.replace('1942', 'nineteen forty two')
words = re.findall(r"[A-Za-z']+", txt)
pcm = subprocess.run(["ffmpeg","-v","error","-i",wav,"-ac","1","-ar","16000","-f","s16le","-"],capture_output=True).stdout
dec = Decoder(samprate=16000, bestpath=False)
dec.add_word("nagumo", "N AA G UW M OW", False)
dec.add_word("unluckily", "AH N L AH K AH L IY", True)
dec.set_align_text(" ".join(w.lower() for w in words))
dec.start_utt(); dec.process_raw(pcm, full_utt=True); dec.end_utt()
seg = [(s.word, s.start_frame/100, (s.end_frame+1)/100) for s in dec.seg() if s.word not in ("<s>","</s>","<sil>","(NULL)")]
seg = [(re.sub(r"\(\d+\)$","",w),a,b) for w,a,b in seg]
print(len(seg), "aligned of", len(words))
json.dump([{"w":w,"s":round(a,3),"e":round(b,3)} for w,a,b in seg], open(out,"w"), indent=0)
for w,a,b in seg: print(f"{a:6.2f} {b:6.2f} {w}")
