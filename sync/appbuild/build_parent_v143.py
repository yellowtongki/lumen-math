# -*- coding: utf-8 -*-
# 학부모앱 v1-43 조립 — «v1-42 복사 + rep 고침 + modules/parent43.js»
#   원장 2026-12-01 「등수는 빼고 추천대로 만들어」 — 📓 플래너 기록 화면 달력 아래에
#   ① 이번 달 플래너 점수 합계(매일 · 주간 · 숙제)  ② 날짜별 숙제 점수  ③ 바뀐 규칙 안내 (12월부터 · 등수 없음)
#   새로 읽는 자료: student_planner_<코드>(주간 점수) 하나. 쓰기 없음. parent.html 은 원장 지시로만.
#   실행: python3 sync/appbuild/build_parent_v143.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'parent_v1-42.html'); DST = os.path.join(ROOT, 'parent_v1-43.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'parent43.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var PAR_VER = 'v1-42';", "var PAR_VER = 'v1-43';")
rep("'mfrep_pub_'+code]);", "'mfrep_pub_'+code,'student_planner_'+code]);   /* v1-43: 주간 점수 */")
rep("      else if(row.key==='lumen_group_days') P.gdays=v;", "      else if(row.key==='student_planner_'+code) P.spl=v;   // v1-43: 플래너 주간 점수\n      else if(row.key==='lumen_group_days') P.gdays=v;")
rep("P.pub=null; P.prog=null; P.books=null;", "P.spl=null; P.pub=null; P.prog=null; P.books=null;")
rep("점수는 선생님 검토 후 확정됩니다</div></div>';\n  return h;\n}",
    "점수는 선생님 검토 후 확정됩니다</div></div>';\n  try{ h+=p43Planner(P.plYm); }catch(e){}   /* v1-43: 이번 달 플래너 점수 · 숙제 점수 */\n  return h;\n}")
CSS = ("/* v1-43: 플래너 점수 · 숙제 점수 */\n"
       ".p43{display:flex;flex-direction:column;gap:10px;margin:12px 16px 0}\n"
       ".p43sum{background:linear-gradient(135deg,#0d2240,#1d3a60);color:#fff;border-radius:14px;padding:14px 16px}\n"
       ".p43sum .l{font-size:11.5px;font-weight:800;opacity:.75}.p43sum .b{font-size:32px;font-weight:900;line-height:1.15}.p43sum .b small{font-size:14px;opacity:.7;margin-left:3px}\n"
       ".p43sum .chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.p43sum .chips span{background:rgba(255,255,255,.14);border-radius:99px;padding:3px 10px;font-size:11.5px;font-weight:700}\n"
       ".p43sum .chips .hw{background:rgba(52,211,153,.28);color:#d1fae5}.p43sum .chips b{font-weight:900}\n"
       ".p43sum .free{margin-top:9px;font-size:11.5px;font-weight:800;color:#fde68a}\n"
       ".p43card{background:#fff;border:1.5px solid #eef2f7;border-radius:14px;padding:12px 14px}\n"
       ".p43card .t{font-size:13px;font-weight:900;color:#0d2240;margin-bottom:6px;display:flex;justify-content:space-between;align-items:baseline}.p43card .t small{font-size:12px;color:#0f9d6b;font-weight:900}\n"
       ".p43card .r{display:flex;align-items:center;gap:8px;padding:8px 0;border-top:1px dashed #e6eaf1;font-size:12.5px;font-weight:700}\n"
       ".p43card .dt{width:60px;flex:none;font-weight:900;color:#0d2240}.p43card .st{flex:1;min-width:0;color:#8693a8;font-size:11.5px}.p43card .pt{flex:none;font-weight:900;color:#0f9d6b}\n"
       ".p43card .emp{font-size:12px;color:#94a3b8;font-weight:700;padding:10px 0;text-align:center}\n"
       ".p43note{background:#f0fdf7;border:1px solid #c7eedb;border-radius:12px;padding:11px 13px;font-size:11.5px;color:#3f6f5a;font-weight:600;line-height:1.7}.p43note b{color:#0b6b4a;font-weight:900}\n")
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s)
print(DST, len(s))
