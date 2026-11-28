import subprocess, sys, numpy as np
W,H=180,320
p=subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-vf",f"scale={W}:{H}","-f","rawvideo","-pix_fmt","gray","-"],capture_output=True).stdout
a=np.frombuffer(p,np.uint8).reshape(-1,H,W).astype(np.float32)
off=int(sys.argv[2]) if len(sys.argv)>2 else 0
# tiled defect: frame nearly identical to itself shifted by 1/8 height (tile period 40 rows at 320) AND horizontally by half
bad=[]
for i,f in enumerate(a):
    per=np.abs(f[:-40]-f[40:]).mean(); perx=np.abs(f[:,:-90]-f[:,90:]).mean()
    if per<2.5 and perx<4: bad.append(i+off)
print(len(a),"frames; tiled:",bad)
