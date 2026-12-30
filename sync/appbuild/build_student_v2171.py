# -*- coding: utf-8 -*-
# 학생앱 v2-171 조립 — «v2-170 복사 + 아이폰 홈 화면 앱 아래 빈 띠 고침(modules/iosgap169.js)»
#   원장 2026-12-02 「학생앱 핸드폰에서 비율이 안 맞는다」 — 아래 탭 줄 밑에 약 60px 빈 띠.
#   2026-12-03 밤 원장이 같은 증상(아래 탭 밑 빈 띠)을 다시 캡처해 보냄 → v2-170(리커버리 카드 사유) 위에 같은 고침을 얹는다.
#   실행: python3 sync/appbuild/build_student_v2171.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-170.html'); DST = os.path.join(ROOT, 'student_v2-171.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'iosgap169.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-170';", "var STU_VER = 'v2-171';")
CSS = ("/* v2-169: 아이폰 홈 화면 앱 — 모자란 높이(--iosgap)만큼 화면을 늘리고 아래 탭 줄을 내린다 (iosGapFix 가 켠다) */\n"
       "html.iosgap-on{height:calc(100% + var(--iosgap));overflow:hidden;overscroll-behavior:none}\n"
       "html.iosgap-on .screen{height:calc(var(--scrh, 100vh) + var(--iosgapz))}\n"
       "@supports (height: 100dvh){ html.iosgap-on .screen{height:calc(var(--scrhd, 100dvh) + var(--iosgapz))} }\n"
       "html.iosgap-on .btabs{bottom:calc(-1 * var(--iosgapz))}\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
