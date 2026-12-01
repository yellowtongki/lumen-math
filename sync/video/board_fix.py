# 칠판(초록)만 보정 — ⑥ 강 · 차분한 색.  stdin: bgr24 raw frames, stdout: bgr24
import sys, cv2, numpy as np
W,H=int(sys.argv[1]),int(sys.argv[2]); k=W/3840
pts=[(0,0),(0.45,0.08),(0.60,0.26),(0.76,0.84),(1,1)]
lut=(np.interp(np.arange(256)/255,[p[0] for p in pts],[p[1] for p in pts])*255).astype(np.uint8)
def odd(n): n=max(3,int(round(n))); return n|1
kc=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(odd(25*k),odd(25*k)))
ko=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(odd(15*k),odd(15*k)))
n=W*H*3; rd=sys.stdin.buffer; wr=sys.stdout.buffer
while True:
    b=rd.read(n)
    if len(b)<n: break
    f=np.frombuffer(b,np.uint8).reshape(H,W,3)
    hsv=cv2.cvtColor(f,cv2.COLOR_BGR2HSV)   # H 0..179
    g=((hsv[...,0]>47)&(hsv[...,0]<93)&(hsv[...,1]>25)).astype(np.uint8)
    g=cv2.morphologyEx(g,cv2.MORPH_CLOSE,kc); g=cv2.morphologyEx(g,cv2.MORPH_OPEN,ko)
    c,lab,st,_=cv2.connectedComponentsWithStats(g)
    keep=np.zeros(c,np.uint8); keep[1:]=st[1:,cv2.CC_STAT_AREA]>0.01*W*H
    m=cv2.GaussianBlur(keep[lab].astype(np.float32),(0,0),max(1.5,6*k))[...,None]
    x=cv2.LUT(f,lut)
    h2=cv2.cvtColor(x,cv2.COLOR_BGR2HSV); h2[...,1]=(h2[...,1]*0.85).astype(np.uint8); x=cv2.cvtColor(h2,cv2.COLOR_HSV2BGR)
    bl=cv2.GaussianBlur(x,(0,0),max(1.0,3*k)); x=cv2.addWeighted(x,2.0,bl,-1.0,0)
    out=(x*m+f*(1-m)).astype(np.uint8)
    wr.write(out.tobytes())
