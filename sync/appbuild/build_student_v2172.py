# -*- coding: utf-8 -*-
# 학생앱 v2-172 조립 — «v2-171 복사 + 리커버리 카드를 홈 맨 위로(modules/rchome172.js) + 아래 탭 밑 빈 띠 덮개»
#   원장 2026-12-04 「리커버리 알림이 종소리 알림을 눌러야 보인다 · 앱을 켜자마자 보이게 · 아직 하단 비율이 안 맞는다」
#   ① #h3-rcv 를 공지 위로 옮기고 종 배지 숫자에서 뺀다
#   ② 숙제 사유인데 덜 끝낸 날이 0번이면(원장이 손으로 켠 경우) «3번 중 0번» 대신 «📚 숙제 챙기기»
#   ③ 아래 탭 줄 밑에 흰 덮개(::after) — 아이폰 홈 화면 앱이 화면 높이를 짧게 알려 빈 띠가 생겨도 탭 줄 색으로 채운다(빈 띠가 없으면 화면 밖이라 안 보임)
#   실행: python3 sync/appbuild/build_student_v2172.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-171.html'); DST = os.path.join(ROOT, 'student_v2-172.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'rchome172.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-171';", "var STU_VER = 'v2-172';")
rep("  if(shown($('h3-rcv'))) n++;\n", "")
rep("var any=n>0 || shown($('hn-strip')) || shown($('h3-rcv')) || shown(rt)", "var any=n>0 || shown($('hn-strip')) || shown(rt)")
rep("📚 숙제 ' + (hw.length ? hw.length + '번 중 ' + bad + '번' + (T ? '' : ' 덜 끝남') : '미흡')",
    "📚 숙제 ' + (hw.length && bad ? hw.length + '번 중 ' + bad + '번' + (T ? '' : ' 덜 끝남') : '챙기기')")
CSS = ("/* v2-172: 리커버리 카드 — 홈 맨 위 */\n"
       ".h3-rcv.rcv172-home{margin:0 0 12px}\n"
       "/* v2-172: 아래 탭 줄 밑 빈 띠 덮개 */\n"
       ".btabs::after{content:'';position:absolute;left:0;right:0;top:100%;height:160px;background:#fff;pointer-events:none}\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
