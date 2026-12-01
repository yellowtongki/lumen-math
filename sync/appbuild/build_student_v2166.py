# -*- coding: utf-8 -*-
# 학생앱 v2-166 조립 — «v2-165 복사 + rep 고침»
#   원장 2026-12-01 「학생앱에서 별명을 썼으니 학년이 나오면 안 된다」 — 🔥 연속 랭킹 TOP 5 의 «(중3)» 학년 표시를 뺀다.
#   (서버 sync/streak_board.js 도 학년을 더는 담지 않는다 · 부품 modules/stkstu164.js 도 같이 고침)
#   실행: python3 sync/appbuild/build_student_v2166.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-165.html'); DST = os.path.join(ROOT, 'student_v2-166.html')
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-165';", "var STU_VER = 'v2-166';")
rep("stkEsc(x.n || '○○○') + (x.g ? ' <small>(' + stkEsc(x.g) + ')</small>' : '') + '</span>", "stkEsc(x.n || '○○○') + '</span>")
open(DST, 'w', encoding='utf-8').write(s)
print(DST, len(s))
