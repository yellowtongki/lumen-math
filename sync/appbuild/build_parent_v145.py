# -*- coding: utf-8 -*-
# 학부모앱 v1-45 조립 — «v1-44 복사 + 📑 월간 보고서 도착 팝업(modules/mrpop145.js · mrpop145.css)»
#   원장 2026-12-05 「학부모앱도 학생앱처럼 화면에 팝업이 띄게 하자 · 매쓰플랫 학부모앱 공개도 안내」. parent.html 은 원장 지시로만.
#   실행: python3 sync/appbuild/build_parent_v145.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'parent_v1-44.html'); DST = os.path.join(ROOT, 'parent_v1-45.html')
M = os.path.join(ROOT, 'sync', 'appbuild', 'modules')
MOD = open(os.path.join(M, 'mrpop145.js'), encoding='utf-8').read(); CSS = open(os.path.join(M, 'mrpop145.css'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var PAR_VER = 'v1-44';", "var PAR_VER = 'v1-45';")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
