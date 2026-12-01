#!/usr/bin/env python3
"""편집본 확인 화면 만들기 — 다 재생하지 않고도 무음 구간·장면을 한눈에 본다.

  python review.py 편집본.mov 출력폴더 [무음기준dB=-35] [무음최소초=0.7]

출력폴더에  확인.html / proxy.mp4(가벼운 재생용) / thumbs.jpg(5초마다 장면)  를 만든다.
"""
import subprocess, sys, os, json, re
import numpy as np

FF = '/opt/homebrew/bin/ffmpeg'
src, out = sys.argv[1], sys.argv[2]
db = sys.argv[3] if len(sys.argv) > 3 else '-35'
mind = sys.argv[4] if len(sys.argv) > 4 else '0.7'
os.makedirs(out, exist_ok=True)
run = lambda *a, **k: subprocess.run(a, capture_output=True, **k)

dur = float(run('/opt/homebrew/bin/ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', src).stdout)
# 가벼운 재생용(720p) — 4K 원본은 브라우저에서 넘겨 보기 무겁다
run(FF, '-y', '-i', src, '-vf', 'scale=1280:-2', '-c:v', 'h264_videotoolbox', '-b:v', '2500k', '-g', '30',
    '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', f'{out}/proxy.mp4')
# 5초마다 장면, 한 줄 = 1분(12장)
run(FF, '-y', '-i', f'{out}/proxy.mp4', '-vf', 'fps=1/5,scale=200:112,tile=12x%d' % (int(dur // 60) + 1),
    '-frames:v', '1', '-q:v', '4', f'{out}/thumbs.jpg')
# 소리 크기(0.1초마다 최댓값)
pcm = np.frombuffer(run(FF, '-i', src, '-vn', '-ac', '1', '-ar', '8000', '-f', 's16le', '-').stdout, '<i2').astype(np.float32) / 32768
n = len(pcm) // 800
peak = np.abs(pcm[:n * 800]).reshape(n, 800).max(1)
# 무음 구간
log = run(FF, '-i', src, '-vn', '-af', f'silencedetect=n={db}dB:d={mind}', '-f', 'null', '-').stderr.decode()
st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', log)]
en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', log)]
sil = [[round(a, 2), round(b, 2)] for a, b in zip(st, en + [dur] * (len(st) - len(en)))]

data = dict(name=os.path.basename(src), dur=dur, peak=[round(float(p), 3) for p in peak], sil=sil)
html = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'review_template.html'), encoding='utf-8').read()
open(f'{out}/확인.html', 'w', encoding='utf-8').write(html.replace('/*DATA*/', json.dumps(data, ensure_ascii=False)))
tot = sum(b - a for a, b in sil)
print(f'길이 {dur:.1f}초 · 무음 {len(sil)}곳(합 {tot:.0f}초) · 2초 넘는 무음 {sum(1 for a, b in sil if b - a >= 2)}곳')
