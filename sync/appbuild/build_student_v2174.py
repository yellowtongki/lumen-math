# -*- coding: utf-8 -*-
# 학생앱 v2-174 조립 — «v2-173 복사 + 📅 오늘의 과제 카드(modules/hwplan174.js)»
#   원장 2026-12-10 「학생별로 문제집을 택하고 하루에 몇문제를 풀면 이문제집이 끝나는지를 학원,학생앱에 보여주는 기능」
#   학원앱 v19-212 «📅 과제 계획»에서 저장한 hwplan_<코드> 를 홈 «📌 오늘 할 일» 위에 보여 준다. 계획이 없으면 아무것도 안 뜬다.
#   실행: python3 sync/appbuild/build_student_v2174.py   (새 버전 파일까지만 — student_v1.html 은 원장님 지시가 있을 때만)
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-173.html'); DST = os.path.join(ROOT, 'student_v2-174.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'hwplan174.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-173';", "var STU_VER = 'v2-174';")
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
