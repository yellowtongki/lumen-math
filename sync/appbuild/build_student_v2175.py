# -*- coding: utf-8 -*-
# 학생앱 v2-175 조립 — «v2-174 복사 + 🎬 강의실 개념 묶음 · 영상 시청 화면(modules/vodwatch175.js)»
#   원장 2026-12-13 「태블릿으로 볼 때 … 화면의 일부에서 동영상을 틀면서 다른 빈 공간에 개념 등 도움이 되는 영상시청화면의 업그레이드가 우선」
#   학원앱 v19-216 의 개념 묶음(= 단원)을 카드로 보여 주고, 넓은 화면에서는 영상 옆에 도움 칸(이 개념의 영상 · 이전/다음 · 먼저 풀어 봤나요)을 둔다.
#   실행: python3 sync/appbuild/build_student_v2175.py   (새 버전 파일까지만 — student_v1.html 은 원장님 지시가 있을 때만)
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-174.html'); DST = os.path.join(ROOT, 'student_v2-175.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'vodwatch175.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-174';", "var STU_VER = 'v2-175';")
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
