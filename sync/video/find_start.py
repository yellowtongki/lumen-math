#!/usr/bin/env python3
"""강의 영상에서 «수업이 시작되는 시점»을 소리 크기만으로 찾는다 (시험용).

  python3 sync/video/find_start.py 영상.mov
  → 첫 말소리 0.3초 앞 시각(초)을 출력

방법: 0.2초 단위 소리 크기(dB)를 재서, 말소리 수준(-45dB 이상)이 3초 창의 절반 넘게
이어지는 첫 지점을 찾는다. 녹화 버튼 누르는 소리·발소리 같은 짧은 소리는 건너뛴다.
한계: 말의 «내용»은 모른다 — 인사·잡담으로 시작하면 그대로 남는다.
      맥미니에서는 음성 인식(Whisper)으로 바꿀 것 (docs/handoff_video.md).
"""
import subprocess, sys, struct, math

def levels(path, sr=16000, hop=0.2):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-vn', '-ac', '1', '-ar', str(sr),
                          '-f', 's16le', '-'], capture_output=True, check=True).stdout
    n = len(raw) // 2
    s = struct.unpack('<%dh' % n, raw[:n * 2])
    h = int(sr * hop)
    out = []
    for i in range(0, n - h, h):
        c = s[i:i + h]
        r = math.sqrt(sum(x * x for x in c) / len(c))
        out.append(20 * math.log10(max(r, 1) / 32768))
    return out, hop

def find_start(path, speech_db=-45.0, window=3.0, ratio=0.5, lead=0.3):
    lv, hop = levels(path)
    w = int(window / hop)
    for i in range(len(lv) - w):
        if lv[i] >= speech_db and sum(1 for x in lv[i:i + w] if x >= speech_db) >= w * ratio:
            return max(0.0, i * hop - lead)
    return 0.0

if __name__ == '__main__':
    print('%.1f' % find_start(sys.argv[1]))
