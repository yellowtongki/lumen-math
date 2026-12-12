#!/usr/bin/env python3
"""boardfix 가 쓰는 색 표(cube) 3개를 만든다.  한 번만 돌리면 된다.

  python make_cubes.py 출력폴더 [zscale 이 들어 있는 ffmpeg 경로]
  python make_cubes.py 출력폴더 --sdr      HDR 을 끄고 찍은 영상용(12/4 원장 확정 «G»: 진한 초록 바탕 + 순백색 글씨)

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
ffmpeg = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '--sdr' else '/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg'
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

def board_sdr(c):
    """HDR 을 끄고 찍은 영상용 board.cube.  밝기만 곡선으로 벌리고(색은 비율 유지),
    어두운 바탕은 칠판 초록으로 모으고, 밝은 글씨는 순백색으로 보낸다(빨강·파랑 분필은 색을 지킨다)."""
    ss = lambda x, a, b: np.clip((x - a) / (b - a), 0, 1) ** 2 * (3 - 2 * np.clip((x - a) / (b - a), 0, 1))
    r, g, b = c[:, 0], c[:, 1], c[:, 2]
    Y = 0.2126 * r + 0.7152 * g + 0.0722 * b
    pts = [(0, 0), (0.25, 0.055), (0.37, 0.125), (0.48, 0.36), (0.60, 0.74), (0.72, 0.94), (0.85, 0.985), (1, 1)]
    Y2 = np.interp(Y, [p[0] for p in pts], [p[1] for p in pts])
    base = c * (Y2 / np.maximum(Y, 1e-6))[:, None]
    over = np.maximum(base.max(1), 1.0)                    # 넘치면 밝기를 지키며 흰색 쪽으로
    base = np.where((over > 1)[:, None], Y2[:, None] + (base - Y2[:, None]) * ((1 - Y2) / np.maximum(over - Y2, 1e-6))[:, None], base)
    gc = np.array([0.40, 1.0, 0.42]); gc = gc / (0.2126 * gc[0] + 0.7152 * gc[1] + 0.0722 * gc[2])
    w = (np.clip((0.45 - Y2) / 0.30, 0, 1) * 0.7)[:, None]
    o = base * (1 - w) + gc[None, :] * Y2[:, None] * w     # 어두운 바탕만 초록
    mx = np.maximum(c.max(1), 1e-6)
    keep = np.maximum(ss((r - b) / mx, 0.02, 0.09), ss((b - g) / mx, 0.03, 0.10))
    wt = (ss(Y2, 0.45, 0.72) * (1 - keep))[:, None]
    o = o * (1 - wt) + Y2[:, None] * wt                    # 밝은 글씨는 순백색
    if '--yellow' not in sys.argv: return o
    # 노란 필기: 흰 글씨에 낀 칠판빛(TINT)을 걷어 낸 뒤 색상이 노랑이면 흰색으로 보내지 않고 노랗게 칠한다
    wb = c / np.array(TINT)[None, :]
    h, s, v = hsv(wb)
    # 12/10: 멀리서 찍힌 영상은 획이 가늘어 칠판 초록과 더 섞인다 → 노랑의 색상이 70~100°까지 밀리고 밝기도 낮다.
    # 색상 윗끝을 100~114°로 넓히되, 흰 필기(빨강<파랑)와 가르려고 원본의 (빨강-파랑)/최대 가 0보다 큰 것만 받는다.
    ky = ss(h, 36, 46) * (1 - ss(h, 100, 114)) * ss(s, 0.05, 0.12) * ss(Y2, 0.30, 0.60) * ss((r - b) / mx, 0.0, 0.04)
    yel = np.array(YELLOW)[None, :] * np.minimum(Y2 / 0.90, 1.0)[:, None]
    return o * (1 - ky[:, None]) + yel * ky[:, None]

TINT = (0.816, 1.0, 0.838)      # 12/5 영상에서 잰 흰 필기의 색(초록 칠판빛이 낀 정도)
YELLOW = (1.0, 0.90, 0.25)      # 노란 필기를 칠할 색

if '--sdr' in sys.argv:
    # boardfix 는 이렇게 부른다:  --cubes 이폴더 --gop 1 --sharp 0.5 --refr 0.27 --refg 0.40 --refb 0.34
    save('board.cube', board_sdr(rgb))
    h, s, v = hsv(rgb)
    m = ((h > 94) & (h < 186) & (s > 0.20) & (v < 0.82)).astype(float)
    save('mask.cube', np.stack([m, m, m], 1))
    sys.exit()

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
