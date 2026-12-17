# -*- coding: utf-8 -*-
# 학생앱 v2-176 조립 — «v2-175 복사 + 🙈 초등부 «지금 정답 보기» 없애기(modules/seeans176.js)»
#   원장 2026-12-17 「초등부 디딤돌의 경우 정답이 바로 보이나? 아이들이 답만보고 고치는것 같다」 → 해결안 1번 «만들고 배포»
#   실행: python3 sync/appbuild/build_student_v2176.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-175.html'); DST = os.path.join(ROOT, 'student_v2-176.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'seeans176.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-175';", "var STU_VER = 'v2-176';")
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
