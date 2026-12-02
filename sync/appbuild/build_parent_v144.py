# -*- coding: utf-8 -*-
# 학부모앱 v1-44 조립 — «v1-43 복사 + 🆕 새로 생겼어요 소식 창(modules/appnews.js · appnews.css)»
#   원장 2026-12-01 「순서대로 진행하자」. lumen_store `app_news`.parent 의 안 본 소식을 한 번 띄운다. parent.html 은 원장 지시로만.
#   실행: python3 sync/appbuild/build_parent_v144.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'parent_v1-43.html'); DST = os.path.join(ROOT, 'parent_v1-44.html')
M = os.path.join(ROOT, 'sync', 'appbuild', 'modules')
MOD = open(os.path.join(M, 'appnews.js'), encoding='utf-8').read(); CSS = open(os.path.join(M, 'appnews.css'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var PAR_VER = 'v1-43';", "var PAR_VER = 'v1-44';")
CFG = ("/* v1-44: 🆕 소식 창 설정 */\n"
       "var APPNEWS_CFG = { app: 'parent',\n"
       "  code: function(){ return (P && P.code) ? String(P.code) : ''; },\n"
       "  db: function(){ return db(); },\n"
       "  ready: function(){ return !!(P && P.st && P.code && !P.loading); },\n"
       "  go: function(tab){ goTab(tab); } };\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + CFG + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
