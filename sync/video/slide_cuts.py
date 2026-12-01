#!/usr/bin/env python3
"""판서 프로그램 화면이 넘어가는 시각을 찾는다 (시험용) — 영상 자동 분할의 첫 신호.

  python3 sync/video/slide_cuts.py 영상.mp4
  → 화면이 바뀐 시각(초) 목록

방법: 화면 왼쪽 위 «제목 줄»(사람이 거의 가리지 않는 곳)만 0.5초마다 잘라,
앞 2초 평균과 뒤 2초 평균이 3% 넘게 다르면 넘김으로 본다.
제목 줄 위치는 1920x1080 기준 (50~620, 75~125) — 카메라 구도가 바뀌면 맞춰야 한다.
한계: 제목 옆에 손글씨(별표 등)를 써도 약하게 반응한다. 쪽번호(9/22) 읽기·말 신호와 겹쳐 쓸 것.
"""
import sys, cv2, numpy as np

def slide_cuts(path, box=(50, 75, 620, 125), thr=0.03, min_gap=4.0):
    cap = cv2.VideoCapture(path)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    W, H = cap.get(3), cap.get(4)
    x0, y0, x1, y1 = [int(v * (W / 1920 if i % 2 == 0 else H / 1080)) for i, v in enumerate(box)]
    step = max(1, int(fps / 2)); hs, ts, i = [], [], 0
    while True:
        ok, f = cap.read()
        if not ok: break
        if i % step == 0:
            g = cv2.cvtColor(f[y0:y1, x0:x1], cv2.COLOR_BGR2GRAY)
            hs.append((g > 150).astype(np.float32)); ts.append(i / fps)
        i += 1
    cuts, best = [], None
    for k in range(4, len(hs) - 4):
        a = np.mean(hs[k - 4:k], axis=0) > 0.5; b = np.mean(hs[k:k + 4], axis=0) > 0.5
        d = float((a ^ b).mean())
        if d > thr:
            if best and ts[k] - best[0] < min_gap:
                if d > best[1]: best = (ts[k], d)
            else:
                if best: cuts.append(best)
                best = (ts[k], d)
    if best: cuts.append(best)
    return cuts

if __name__ == '__main__':
    for t, d in slide_cuts(sys.argv[1]): print('%.1f\t%.3f' % (t, d))
