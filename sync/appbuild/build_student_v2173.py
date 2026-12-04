# -*- coding: utf-8 -*-
# 학생앱 v2-173 조립 — «v2-171 복사 + 앱을 켜면 리커버리 팝업(modules/rcpop173.js) + 숙제 챙기기 문구 + 아래 탭 밑 덮개»
#   원장 2026-12-04 「홈 화면에 추가가 아니고 처음 앱을 켰을 때 팝업으로 알림이 뜨는 것」 → v2-172(카드를 홈으로 옮김)는 쓰지 않는다.
#   카드는 원래대로 🔔 알림 서랍 안 · 종 배지 숫자도 원래대로.
#   실행: python3 sync/appbuild/build_student_v2173.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-171.html'); DST = os.path.join(ROOT, 'student_v2-173.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'rcpop173.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-171';", "var STU_VER = 'v2-173';")
#   숙제 사유인데 덜 끝낸 날이 0번이면(원장이 손으로 켠 경우) «3번 중 0번» 대신 «숙제 챙기기»
rep("📚 숙제 ' + (hw.length ? hw.length + '번 중 ' + bad + '번' + (T ? '' : ' 덜 끝남') : '미흡')",
    "📚 숙제 ' + (hw.length && bad ? hw.length + '번 중 ' + bad + '번' + (T ? '' : ' 덜 끝남') : '챙기기')")
CSS = ("/* v2-172: 아래 탭 줄 밑 빈 띠 덮개 — 아이폰 홈 화면 앱이 높이를 짧게 알려도 탭 줄 색으로 채운다(빈 띠가 없으면 화면 밖) */\n"
       ".btabs::after{content:'';position:absolute;left:0;right:0;top:100%;height:160px;background:#fff;pointer-events:none}\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
