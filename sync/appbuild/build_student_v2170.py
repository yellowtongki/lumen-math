# -*- coding: utf-8 -*-
# 학생앱 v2-170 조립 — «v2-168 복사 + 🚑 리커버리 카드 사유(modules/rccard170.js)»
#   원장 2026-12-03 «학생앱도 v2-170으로 만들어» (시안 docs/mockup_student_rccard.html · 학원앱 v19-209 가 rc_calls_pub 에 why·hw·test 를 싣는다)
#   v2-169(아이폰 빈 띠)는 원장 «그대로 두자»라 바탕으로 쓰지 않는다 — v2-168 에서 바로 만든다.
#   실행: python3 sync/appbuild/build_student_v2170.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-168.html'); DST = os.path.join(ROOT, 'student_v2-170.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'rccard170.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-168';", "var STU_VER = 'v2-170';")
CSS = (
  "/* v2-170: 🚑 리커버리 카드 사유 */\n"
  ".rcv170-tags{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}\n"
  ".rcv170-tag{font-size:10.5px;font-weight:900;color:#fff;border-radius:99px;padding:1px 8px;background:rgba(255,255,255,.22);border:1px solid rgba(255,255,255,.45)}\n"
  ".rcv170-hw{display:flex;gap:6px;margin-top:7px}\n"
  ".rcv170-d{flex:1;min-width:0;background:rgba(255,255,255,.16);border-radius:9px;padding:4px 0;text-align:center;font-size:10.5px;font-weight:800;color:#fff;white-space:nowrap}\n"
  ".rcv170-d b{display:block;font-size:13px}.rcv170-d.bad{background:rgba(255,255,255,.34);outline:1.5px solid rgba(255,255,255,.8)}\n"
  "#h3-rcv-x{display:block}\n"
)
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
