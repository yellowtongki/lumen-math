# 홍보 영상(릴스·당근) 만들기 — `sync/reel/`

글자·그림을 코드로 움직여 세로 영상(1080×1920, 30fps)을 뽑는다. 2026-12-22 클라우드 채팅에서 처음 만들었다.
영상 엔진은 [Remotion](https://www.remotion.dev/)(깃허브 `video-shotcraft` 가 쓰는 것과 같다), 수식 애니메이션은 Manim.
**완성 영상(mp4)은 저장소에 올리지 않는다**(용량) — 필요하면 아래 명령으로 다시 뽑는다.

## 들어 있는 것

| 파일 | 내용 |
|---|---|
| `src/result.tsx` | 블로그 글 「9명 중 8명이 87점을 넘었습니다」(2026-12 중등부 기말) 홍보 영상 · 30초 · 8장면 |
| `src/living.tsx` | **그림 한 장을 조각별로 움직이는 부품**(`Living`) + 그림 다섯 장의 조각 좌표(`P1`~`P5`) |
| `src/hero.tsx` | 대표 그림 한 장만 움직여 본 시험본(8초). `living.tsx` 로 옮기기 전 모습 |
| `src/winter.tsx` | 2027 겨울방학 특강 안내 쇼츠 · 24초 · 6장면 (내용 = `blog/2027-winter-special`) |
| `manim/short1.py` | Manim 문제풀이 쇼츠 샘플(곱셈공식의 변형, 22초) |
| `public/` | 블로그 글에 실린 그림 다섯 장(`b1`~`b5`) · 로고 · 겨울 특강 표지에서 자른 학생 그림 |

## 뽑는 법

```bash
cd sync/reel && npm install
npx remotion render src/result.tsx Result out/result.mp4 --crf=18
npx remotion render src/winter.tsx Reel   out/winter.mp4 --crf=18
npx remotion still  src/result.tsx Result out/f300.png --frame=300   # 한 장면만 확인
```

- 글꼴을 컴퓨터에 먼저 깔아 둔다: **Pretendard**(본문) · **Jua**(큰 제목) · Noto Sans KR(겨울 특강). 없으면 다른 글꼴로 바뀌어 줄이 틀어진다.
- 클라우드 세션에서는 브라우저를 따로 알려 준다:
  `--browser-executable=/opt/pw-browsers/chromium_headless_shell-*/chrome-headless-shell-linux64/chrome-headless-shell`
- Manim: `pip install manim`(파이썬 가상환경에서) + LaTeX. `manim -qh manim/short1.py Short1`

## 새 영상을 만들 때

- **문구만 바꾸기**: `result.tsx` 맨 아래 `Result` 안의 `kicker`·`head`·`cap`, 숫자 장면은 `S2` 의 `Stat`. 장면 길이는 `D` 배열(프레임 수, 30 = 1초).
- **그림 바꾸기**: `public/` 에 넣고 `living.tsx` 에 `Pic` 을 하나 더 만든다. 조각은 «타원»(`cx, cy, rx, ry` = 그림 원본 픽셀)으로 떼고 `t` 에 움직임을 적는다.
  - 머리 `bob(박자)` · 주먹 `fist(박자)` · 한 번 툭 커지기 `pop(시작프레임, 크기)`.
  - ⚠ 조각이 **옆 글자를 덮으면 글자가 두 겹**으로 보인다(첫 시도에서 트로피 조각이 「넘었습니다!」를 건드림). 조각을 줄이거나 `solid`(또렷한 범위 %)를 키운다. 움직임은 작게 — 크게 하면 이음매가 보인다.
  - 팔을 새로 들거나 표정이 바뀌는 움직임은 이 방식으로 안 된다 → 그림→영상 AI(힉스필드 등, 맥미니)로 컷을 만들어 그림 자리에 끼운다.
- 인스타 릴스는 위 220px · 아래 360px 쯤이 버튼에 가려진다 → 글자는 y 230~1560 안에 둔다.
- 소리는 넣지 않았다. 올릴 때 앱에서 음악을 고른다(저작권).
- 숫자·문구는 **블로그 글에 있는 것만** 쓴다. 학생 이름·개별 점수는 넣지 않는다.
