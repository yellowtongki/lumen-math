# -*- coding: utf-8 -*-
# 학생앱 v2-165 조립 — «v2-164 복사 + rep 고침 + 뒤에 modules/plhwstu165.js 붙이기»
#   원장 2026-12-01 「144점 합산으로 하자. 추천대로 만들어」·「학생앱에 플래너규칙 바뀌는 것을 간단하게 정리 · 플래너 제출할 때도 숙제점수가 들어간다는 안내문」
#   (시안 docs/mockup_planner_hwscore.html · 학원앱 v19-206 modules/plhw206_teacher.js 와 짝)
#   ① 📊 플래너 점수: 큰 숫자 = 매일 + 주간 + 숙제 · Top 5 줄마다 «숙제 n» · 📚 숙제 점수 카드(날짜별 · 선생님 확인 전) · 🎁 무료 플래너 300점 · 📢 바뀐 규칙
#   ② 📓 플래너 제출 화면 맨 위: «12월부터 숙제 점수가 랭킹에 들어가요» 안내 + 바뀐 규칙 펼침
#   ③ 홈 플래너 점수 글: 매일 + 주간 + 숙제
#   12월 전 달은 그대로. 고정 주소 student_v1.html 은 원장 지시로만.
#   실행: python3 sync/appbuild/build_student_v2165.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-164.html'); DST = os.path.join(ROOT, 'student_v2-165.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'plhwstu165.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)

rep("var STU_VER = 'v2-164';", "var STU_VER = 'v2-165';")
# ② 플래너 제출 화면 안내 (남색 안내 칸 맨 위)
rep("      <!-- v2-149: 모트모트 안내",
    "      <!-- v2-165: 📚 숙제 점수 안내 (원장 2026-12-01) -->\n"
    "      <div id=\"phs-note\" class=\"phs-note\">\n"
    "        <div class=\"t\">📚 12월부터 랭킹에 숙제 점수가 들어가요</div>\n"
    "        플래너만 내면 순위가 안 올라요. <b>수업마다 숙제 체크를 내고 선생님 확인</b>을 받아야 숙제 점수가 쌓여요 (한 달 최대 144점).\n"
    "        <button type=\"button\" id=\"phs-note-btn\" onclick=\"phsNoteToggle()\">바뀐 규칙 보기 ▾</button>\n"
    "        <div id=\"phs-note-rule\" hidden></div>\n"
    "      </div>\n"
    "      <!-- v2-149: 모트모트 안내")
# ① 점수 화면
rep("<div class=\"ps-summary-big\">' + my.total", "<div class=\"ps-summary-big\" id=\"ps-sum-big\">' + my.total")
rep("html += '<div style=\"font-size:12.5px;color:#fde68a;font-weight:800\">매일 ' + my.daily + ' + 주간 ' + my.weekly + '</div>';",
    "html += '<div id=\"ps-sum-split\" style=\"font-size:12.5px;color:#fde68a;font-weight:800\">매일 ' + my.daily + ' + 주간 ' + my.weekly + '</div>';")
rep("' <span style=\"font-size:11px;color:#94a3b8;font-weight:700\">매일 + 주간 점수</span>'",
    "' <span style=\"font-size:11px;color:#94a3b8;font-weight:700\">' + (rg.ym >= '2026-12' ? '매일 + 주간 + 숙제 점수' : '매일 + 주간 점수') + '</span>'")
rep("      var myRankEl = document.getElementById('ps-my-rank');",
    "      var myRankEl = document.getElementById('ps-my-rank');\n"
    "      try { if (window.phsAfter) phsAfter(rg.ym, rankData, my); } catch(ePhs){}   /* ★ v2-165: 숙제 점수 */")
rep("listHtml += '<div class=\"ps-rank-name\">' + (isMe ? '나 (' + r.maskedName + ')' : r.maskedName) + blkTinyOf(r.code, 14) + '</div>';",
    "listHtml += '<div class=\"ps-rank-name\">' + (isMe ? '나 (' + r.maskedName + ')' : r.maskedName) + blkTinyOf(r.code, 14) + (window.phsSplit ? phsSplit(r) : '') + '</div>';")
rep("listHtml += '<div class=\"ps-rank-name\">나 (' + myRow.maskedName + ')' + blkTinyOf(myRow.code, 14) + '</div>';",
    "listHtml += '<div class=\"ps-rank-name\">나 (' + myRow.maskedName + ')' + blkTinyOf(myRow.code, 14) + (window.phsSplit ? phsSplit(myRow) : '') + '</div>';")
# ③ 홈 플래너 점수 글
rep("rank=r.rank; if(typeof r.weekly==='number'&&isFinite(r.weekly)) weekly=r.weekly; break;",
    "rank=r.rank; if(typeof r.weekly==='number'&&isFinite(r.weekly)) weekly=r.weekly; if(typeof r.hw==='number'&&isFinite(r.hw)) hwp=r.hw; break;")
rep("    var daily=0, weekly=0;\n    if(typeof aggregateMyScores==='function'){ daily=", "    var daily=0, weekly=0, hwp=null;   /* v2-165: hwp = 숙제 점수(랭킹 줄) */\n    if(typeof aggregateMyScores==='function'){ daily=")
rep("    var t=daily+weekly;", "    var t=daily+weekly+(hwp||0);")
rep("el.textContent='매일 '+daily+' + 주간 '+weekly+' = '+t+'점'", "el.textContent='매일 '+daily+' + 주간 '+weekly+(hwp!=null?' + 숙제 '+hwp:'')+' = '+t+'점'")

CSS = (
  "/* v2-165: 📚 숙제 점수 */\n"
  ".phs-note{margin-bottom:12px;padding:11px 13px;background:rgba(16,185,129,.2);border:1.5px solid rgba(52,211,153,.75);border-radius:12px;font-size:13.5px;color:#d1fae5;font-weight:700;line-height:1.7}\n"
  ".phs-note .t{font-size:15px;font-weight:900;color:#fff;margin-bottom:4px}.phs-note b{color:#fff}\n"
  ".phs-note button{display:block;margin-top:7px;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.4);color:#fff;font-weight:800;font-size:12.5px;border-radius:9px;padding:6px 11px;font-family:inherit}\n"
  ".phs-note .phs-rule{color:#ecfdf5;margin:8px 0 0}.phs-note .phs-rule b{color:#fff}\n"
  ".phs-rule{margin:0;padding-left:20px;font-size:13.5px;line-height:1.75;color:#334155;font-weight:600}.phs-rule b{color:#0d2240;font-weight:900}.phs-rule li{margin-bottom:3px}\n"
  "#ps-sum-big{white-space:nowrap;flex:none}#ps-sum-split{min-width:0;line-height:1.35}\n"
  ".phs-split{font-size:11px;font-weight:700;color:#94a3b8;margin-top:1px}.phs-split b{color:#0f9d6b;font-weight:900}\n"
  ".phs-new{font-size:10px;font-weight:900;color:#fff;background:#0f9d6b;border-radius:99px;padding:1px 7px;margin-left:4px;vertical-align:middle}\n"
  ".phs-sum{float:right;font-size:13px;font-weight:900;color:#0f9d6b}\n"
  ".phs-free{font-size:12.5px;font-weight:800;color:#b45309;background:#fff7ed;border-radius:9px;padding:7px 10px;margin-bottom:6px}\n"
  ".phs-row{display:flex;align-items:center;gap:8px;padding:8px 2px;border-bottom:1px dashed #e6eaf1;font-size:13px;font-weight:700}\n"
  ".phs-row .dt{width:62px;flex:none;font-weight:900;color:#0d2240}.phs-row .st{flex:1;min-width:0;color:#8693a8;font-size:12px}\n"
  ".phs-row .pt{flex:none;font-weight:900;color:#0f9d6b}.phs-row .wait{flex:none;font-size:11px;font-weight:900;color:#b45309;background:#fff4e0;border-radius:99px;padding:2px 8px}\n"
  ".phs-empty{font-size:13px;color:#94a3b8;font-weight:700;text-align:center;padding:14px 0;line-height:1.6}\n"
  ".phs-tip{font-size:11.5px;color:#94a3b8;font-weight:700;margin-top:8px;text-align:center}\n"
)
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0
s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s)
print(DST, len(s))
