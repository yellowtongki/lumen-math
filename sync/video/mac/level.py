"""수평·수직 맞추기 + 칠판 나무틀 위 흰 벽 잘라내기 + 전자칠판 창 제목 줄 덮기.
  level.py 보정본.mov 시각(초)  →  ffmpeg -filter_complex 문자열([0:v] → [v])을 출력
"""
import numpy as np, sys, math, subprocess
W,H=3840,2160; FF='/opt/homebrew/bin/ffmpeg'
src_mov,t=sys.argv[1],sys.argv[2]
def frame(vf=None):
    c=[FF,'-v','error','-ss',t,'-i',src_mov,'-frames:v','1']+(['-filter_complex',vf,'-map','[v]'] if vf else [])+['-f','rawvideo','-pix_fmt','rgb24','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.uint8).reshape(H,W,3).astype(int)
def tanmask(a): return (a[...,0]-a[...,2]>35)&(a[...,0]>a[...,1])&(a[...,0]>120)
a=frame(); tan=tanmask(a)
def hline(sl,first):
    xs,ys=[],[]
    for x in range(200,2600,50):
        idx=np.where(tan[sl,x-3:x+4].mean(1)>0.5)[0]
        if len(idx)>5: xs.append(x); ys.append(sl.start+(idx[0] if first else idx[-1]))
    p=np.polyfit(xs,ys,1); r=np.abs(np.polyval(p,xs)-ys)<6; return np.polyfit(np.array(xs)[r],np.array(ys)[r],1)
def vline(first):
    ys,xs=[],[]
    for y in range(300,1750,50):
        idx=np.where(tan[y-3:y+4,0:400].mean(0)>0.5)[0]
        if len(idx)>5: ys.append(y); xs.append(idx[0] if first else idx[-1])
    p=np.polyfit(ys,xs,1); r=np.abs(np.polyval(p,ys)-xs)<6; return np.polyfit(np.array(ys)[r],np.array(xs)[r],1)
pt=hline(slice(0,220),False); pb=hline(slice(1700,2160),True); pv=vline(False)
pto=hline(slice(0,220),True); pvo=vline(True)          # 나무틀 바깥쪽 가장자리
def inter(ph,pv=pv):
    y=(ph[0]*pv[1]+ph[1])/(1-ph[0]*pv[0]); return (pv[0]*y+pv[1],y)
TL,BL=inter(pt),inter(pb); XR=3700
TR=(XR,pt[0]*XR+pt[1]); BR=(XR,pb[0]*XR+pb[1])
xl=(TL[0]+BL[0])/2; yt=(TL[1]+TR[1])/2; yb=(BL[1]+BR[1])/2
S=np.array([TL,TR,BL,BR],float); D=np.array([(xl,yt),(XR,yt),(xl,yb),(XR,yb)],float)
def homog(s,d):
    A=[];b=[]
    for (x,y),(u,v) in zip(s,d):
        A+=[[x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]]; b+=[u,v]
    return np.append(np.linalg.solve(np.array(A),np.array(b)),1).reshape(3,3)
Hf=homog(S,D); Hi=np.linalg.inv(Hf)
def ap(M,p): q=M@np.array([p[0],p[1],1.0]); return q[:2]/q[2]
# 편 화면에서 나무틀 바깥 가장자리(위·왼쪽)가 가장 안쪽으로 들어온 곳
ytop=max(ap(Hf,(x,pto[0]*x+pto[1]))[1] for x in range(0,W,60))+6
xleft=max(ap(Hf,(pvo[0]*y+pvo[1],y))[0] for y in range(0,H,60))+6
# 창: 위는 ytop, 16:9, 네 모서리가 원본 안에 들 때까지 아래·오른쪽을 줄인다
h=H-ytop
while True:
    w=h*16/9; x0=max(0,min(xleft,W-w)) if w<=W else 0
    win=[(x0,ytop),(x0+w,ytop),(x0,ytop+h),(x0+w,ytop+h)]
    q=[ap(Hi,p) for p in win]
    if w<=W and all(0<=x<=W-1 and 0<=y<=H-1 for x,y in q): break
    h-=2
persp='perspective='+':'.join('%.2f'%v for p in q for v in p)+':sense=source:interpolation=cubic'
print('기울기 위 %.2f° 아래 %.2f° 왼쪽 %.2f° · 확대 %.1f%% · 왼쪽 %d px, 위 %d px 잘라냄'%(math.degrees(math.atan(pt[0])),math.degrees(math.atan(pb[0])),math.degrees(math.atan(pv[0])),(H/h-1)*100,x0,ytop),file=sys.stderr)
# 제목 줄 찾기(편 화면에서)
b=frame(f'[0:v]{persp}[v]'); Y=(0.2126*b[...,0]+0.7152*b[...,1]+0.0722*b[...,2]); tb=tanmask(b)
wood=np.where(tb[:,400:2400].mean(1)>0.5)[0]; wy=wood[wood<300].max()        # 위 나무틀 아래 끝
base=np.median(Y[wy+200:wy+500,400:2400])
rows=Y[wy+1:wy+260,1800:3000].mean(1); br=np.where(rows>base+40)[0]
if len(br)==0: print('제목 줄 못 찾음',file=sys.stderr); print(f'[0:v]{persp}[v]'); sys.exit()
y1=wy+1+br[0]-4; y2=wy+1+br[br<br[0]+120].max()+5
cols=Y[y1+4:y2-4,:].mean(0); bc=np.where(cols>base+30)[0]; bc=bc[bc>300]
x2=min(W,bc.max()+8)
lw=np.where(tb[wy+300:wy+900,:500].mean(0)>0.5)[0]; x1=(lw.max()+3) if len(lw) else 0
bh=y2-y1; bw=x2-x1; bw-=bw%2
print(f'제목 줄 x {x1}~{x2}, y {y1}~{y2}',file=sys.stderr)
print(f'[0:v]{persp},split[m][s];[s]crop={bw}:6:{x1}:{y2+4},scale={bw}:{bh}:flags=bilinear,gblur=sigma=6:steps=1[p];[m][p]overlay={x1}:{y1}[v]')
