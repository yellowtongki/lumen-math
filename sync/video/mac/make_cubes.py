#!/usr/bin/env python3
"""boardfix 가 쓰는 색 표(cube) 3개를 만든다.  한 번만 돌리면 된다.

  python make_cubes.py 출력폴더 [zscale 이 들어 있는 ffmpeg 경로]

  hdr2sdr.cube  아이폰 HDR(HLG, BT.2020) 값 → 일반 색(BT.709).
                클라우드에서 쓰던 «zscale 선형화 → hable → bt709» 를 ffmpeg 로 실제 돌려 표로 옮긴다.
  board.cube    ⑥ 칠판 보정의 색 부분: 대비 곡선 + 채도 0.85   (board_fix.py 와 같은 값)
  mask.cube     초록 칠판인지 아닌지 (H 94°~186°, S > 25/255)   (board_fix.py 와 같은 값)

표는 float32 RGBA, 빨강이 가장 빨리 변하는 순서(Core Image CIColorCube 형식).
"""
import subprocess, sys, os
import numpy as np

N = 64
out = sys.argv[1]
ffmpeg = sys.argv[2] if len(sys.argv) > 2 else '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
os.makedirs(out, exist_ok=True)

ax = np.linspace(0, 1, N)
B, G, R = np.meshgrid(ax, ax, ax, indexing='ij')          # R 이 가장 빨리 변한다
rgb = np.stack([R, G, B], -1).reshape(-1, 3)              # (N^3, 3)

def save(name, c):
    a = np.concatenate([np.clip(c, 0, 1), np.ones((len(c), 1))], 1).astype('<f4')
    a.tofile(os.path.join(out, name))
    print(name, a.shape)

def hsv(c):
    mx, mn = c.max(1), c.min(1)
    d = mx - mn
    s = np.where(mx > 0, d / np.maximum(mx, 1e-9), 0)
    r, g, b = c[:, 0], c[:, 1], c[:, 2]
    dd = np.maximum(d, 1e-9)
    h = np.where(mx == r, (g - b) / dd % 6, np.where(mx == g, (b - r) / dd + 2, (r - g) / dd + 4)) * 60
    h = np.where(d == 0, 0, h)
    return h, s, mx

def unhsv(h, s, v):
    c = v * s
    hp = h / 60
    x = c * (1 - np.abs(hp % 2 - 1))
    z = np.zeros_like(c)
    i = np.floor(hp).astype(int) % 6
    r = np.choose(i, [c, x, z, z, x, c]); g = np.choose(i, [x, c, c, x, z, z]); b = np.choose(i, [z, z, x, c, c, x])
    m = v - c
    return np.stack([r + m, g + m, b + m], 1)

# ── board.cube : 곡선(채널별) → 채도 0.85
pts = [(0, 0), (0.45, 0.08), (0.60, 0.26), (0.76, 0.84), (1, 1)]
x = np.interp(rgb, [p[0] for p in pts], [p[1] for p in pts])
h, s, v = hsv(x)
save('board.cube', unhsv(h, s * 0.85, v))

# ── mask.cube : OpenCV H 47~93(= 94°~186°), S > 25/255
h, s, v = hsv(rgb)
m = ((h > 94) & (h < 186) & (s > 0.20) & (v < 0.82)).astype(float)   # 연한 초록빛이 비친 흰 벽·회색 바지는 뺀다
save('mask.cube', np.stack([m, m, m], 1))

if len(sys.argv) < 3: sys.exit()      # hdr2sdr 는 이제 쓰지 않는다(애플 기본 변환 사용). 경로를 주면 참고용으로 만든다
# ── hdr2sdr.cube : 격자 값을 HLG 영상인 것처럼 ffmpeg 에 넣고 결과를 받는다
side = int(round(N ** 1.5))                                # 64^3 = 512 x 512
src = (rgb * 65535 + 0.5).astype('<u2').tobytes()
vf = ('format=gbrpf32le,zscale=tin=arib-std-b67:pin=bt2020:min=gbr:rin=full:t=linear:p=bt2020:m=gbr:r=full:npl=100,'
      'tonemap=hable,zscale=t=bt709:p=bt709,format=rgb48le')
p = subprocess.run([ffmpeg, '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-s', f'{side}x{side}',
                    '-i', '-', '-vf', vf, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb48le', '-'],
                   input=src, capture_output=True)
if p.returncode:
    sys.exit(p.stderr.decode())
res = np.frombuffer(p.stdout, '<u2').reshape(-1, 3) / 65535
save('hdr2sdr.cube', res)
