#!/usr/bin/env python3
"""흰 배경 인물 사진 → 배경 제거 + 흰 테두리(스티커) + 흑백 + 넥타이 색 바꾸기 (시험용).

  python3 sync/video/portrait_variants.py 사진.jpg 출력폴더 "#f9b521"
  → cut.png(배경 제거) · sticker.png(흰 테두리) · bw_tie.png(흑백 + 넥타이 = 과목색)

사진 원본은 저장소에 올리지 않는다(공개 저장소). 넥타이 찾기는 «남색 계열·어두움·몸 가운데»
조건이라 다른 옷 사진에는 맞춰야 한다.
"""
import sys, os, cv2, numpy as np

def main(src, outdir, hexcol):
    os.makedirs(outdir, exist_ok=True)
    im = cv2.imread(src); H, W = im.shape[:2]
    white = (im.min(axis=2) > 236).astype(np.uint8)
    n, lab = cv2.connectedComponents(white)
    edge = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fg = 1 - np.isin(lab, list(edge)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(fg); fg = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    c, _ = cv2.findContours(fg, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); fg = np.zeros_like(fg); cv2.drawContours(fg, c, -1, 1, -1)
    a = cv2.GaussianBlur(cv2.erode(fg, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.5)
    cv2.imwrite(f'{outdir}/cut.png', np.dstack([im, (a * 255).astype(np.uint8)]))
    k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (41, 41))
    oa = cv2.GaussianBlur(cv2.dilate(fg, k).astype(np.float32), (0, 0), 1.5)
    A = (np.clip(oa, 0, 1) * 255).astype(np.uint8); a3 = a[..., None]
    cv2.imwrite(f'{outdir}/sticker.png', np.dstack([(im * a3 + 255 * (1 - a3)).astype(np.uint8), A]))
    # 넥타이
    hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    m = ((hsv[..., 0] > 100) & (hsv[..., 0] < 135) & (hsv[..., 1] > 70) & (hsv[..., 2] < 140)).astype(np.uint8)
    reg = np.zeros_like(m); reg[int(H * .44):, int(W * .42):int(W * .62)] = 1; m &= reg
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8)); m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    n, lab, s, _ = cv2.connectedComponentsWithStats(m)
    tm = np.zeros((H, W, 1), np.float32)
    if n > 1:
        m = (lab == 1 + np.argmax(s[1:, 4])).astype(np.uint8)
        c, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE); m = np.zeros_like(m); cv2.drawContours(m, c, -1, 1, -1)
        tm = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 2)[..., None]
    g = cv2.cvtColor(im, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    gc = np.clip((g - 0.5) * 1.35 + 0.5, 0, 1) ** 1.08; G = np.dstack([gc * 255] * 3)
    r, gg, b = [int(hexcol.lstrip('#')[i:i + 2], 16) for i in (0, 2, 4)]
    col = np.array([b, gg, r], np.float32); dark = col * 0.55
    t = np.clip((g - 0.05) / 0.5, 0, 1)[..., None]
    tie = dark + (col - dark) * np.clip(t * 1.6, 0, 1) + (255 - col) * np.clip((t - 0.6) * 2.5, 0, 1)
    rgb = G * (1 - tm) + tie * tm
    rgb = np.where((a3 < 0.5), 255, rgb)
    cv2.imwrite(f'{outdir}/bw_tie.png', np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), A]))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else '#f9b521')
