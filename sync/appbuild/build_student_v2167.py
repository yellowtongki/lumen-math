# -*- coding: utf-8 -*-
# 학생앱 v2-167 조립 — «v2-166 복사 + 🆕 새로 생겼어요 소식 창(modules/appnews.js · appnews.css)»
#   원장 2026-12-01 「순서대로 진행하자」(다른 학원 앱에서 가져올 것 ① — docs/mockup_ideas_other_app.html)
#   앱을 열면 lumen_store `app_news`.student 의 안 본 소식을 한 번 띄운다. 읽음 = news_read_<코드>.
#   실행: python3 sync/appbuild/build_student_v2167.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-166.html'); DST = os.path.join(ROOT, 'student_v2-167.html')
M = os.path.join(ROOT, 'sync', 'appbuild', 'modules')
MOD = open(os.path.join(M, 'appnews.js'), encoding='utf-8').read(); CSS = open(os.path.join(M, 'appnews.css'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-166';", "var STU_VER = 'v2-167';")
CFG = ("/* v2-167: 🆕 소식 창 설정 */\n"
       "var APPNEWS_CFG = { app: 'student',\n"
       "  code: function(){ return (window.studentInfo && studentInfo.lumen_rec_code) ? String(studentInfo.lumen_rec_code) : ''; },\n"
       "  db: function(){ return (typeof tdSb === 'function') ? tdSb() : (window.sb || null); },\n"
       "  ready: function(){ var h = document.getElementById('screen-home'); return !!(window.studentInfo && studentInfo.lumen_rec_code && !window.isTest && h && h.classList.contains('active')); },\n"
       "  go: function(sc){ if (sc === 'screen-planner-score' && typeof setPlannerScoreRange === 'function'){ go(sc); setPlannerScoreRange('month'); return; } go(sc); } };\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + CFG + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
