# -*- coding: utf-8 -*-
# 학생앱 v2-168 조립 — «v2-167 복사 + 📝 기말 대비(modules/examprep168.js)»
#   원장 2026-12-01 「순서대로 진행 · 시험이 얼마 안 남아서 3번까지」 (docs/mockup_ideas_other_app.html ② 개념 O/X · ③ 우리 학교 기출)
#   홈 📚 숙제 체크 아래 «📝 기말 대비» 띠 → 🏫 우리 학교 기출(screen-sx) · 🔎 개념 O/X(screen-ox)
#   자료: sx_<학교>_<학년>(sync/sx_publish.js) · ox_sets(sync/ox_publish.js, 원장이 켠 것만) · 기록 sx_log_<코드> · ox_log_<코드>
#   실행: python3 sync/appbuild/build_student_v2168.py
import os
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, 'student_v2-167.html'); DST = os.path.join(ROOT, 'student_v2-168.html')
MOD = open(os.path.join(ROOT, 'sync', 'appbuild', 'modules', 'examprep168.js'), encoding='utf-8').read()
s = open(SRC, encoding='utf-8').read()
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:70], s.count(a)); s = s.replace(a, b)
rep("var STU_VER = 'v2-167';", "var STU_VER = 'v2-168';")
rep('    <div id="hw-home" class="hwh hwk" style="display:none"></div>\n',
    '    <div id="hw-home" class="hwh hwk" style="display:none"></div>\n'
    '    <!-- v2-168: 📝 기말 대비 띠 (exmHome — 우리 학교 기출 · 개념 O/X, 자료가 있을 때만) -->\n'
    '    <div id="exm-strip" class="exm-strip" style="display:none"></div>\n')
rep("<!-- ══ 녹음제출 ══ -->",
    "<!-- ══ v2-168: 🏫 우리 학교 기출 ══ -->\n<div class=\"screen\" id=\"screen-sx\">\n  <div class=\"sub-hdr\">\n    <button class=\"back-btn\" onclick=\"go('screen-home')\">←</button>\n"
    "    <div class=\"sub-title\">🏫 우리 학교 기출</div>\n  </div>\n  <div class=\"exm-body\" id=\"sx-body\"></div>\n</div>\n\n"
    "<!-- ══ v2-168: 🔎 개념 O/X ══ -->\n<div class=\"screen\" id=\"screen-ox\">\n  <div class=\"sub-hdr\">\n    <button class=\"back-btn\" onclick=\"go('screen-home')\">←</button>\n"
    "    <div class=\"sub-title\">🔎 개념 O/X</div>\n  </div>\n  <div class=\"exm-body\" id=\"ox-body\"></div>\n</div>\n\n<!-- ══ 녹음제출 ══ -->")
rep("  if (id === 'screen-streak') { if (window.stkRender) stkRender(); }  // v2-164: 🔥 연속 기록",
    "  if (id === 'screen-streak') { if (window.stkRender) stkRender(); }  // v2-164: 🔥 연속 기록\n"
    "  if (id === 'screen-sx') { if (window.exmSxRender) exmSxRender(); }  // v2-168: 🏫 우리 학교 기출\n"
    "  if (id === 'screen-ox') { if (window.exmOxRender){ EXM.set = null; exmOxRender(); } }  // v2-168: 🔎 개념 O/X\n"
    "  if (id === 'screen-home') { if (window.exmHome) exmHome(); }  // v2-168: 📝 기말 대비 띠")
CSS = (
  "/* v2-168: 📝 기말 대비 */\n"
  ".exm-strip{background:linear-gradient(135deg,#fff7ed,#ffedd5);border:2px solid #fdba74;border-radius:18px;padding:10px 12px;box-shadow:0 4px 12px rgba(234,88,12,.1)}\n"
  ".exm-hd{font-size:13px;font-weight:900;color:#9a3412;margin-bottom:7px}\n"
  ".exm-btns{display:flex;gap:8px}.exm-btns button{flex:1;min-width:0;background:#fff;border:1.5px solid #fed7aa;border-radius:14px;padding:9px 10px;text-align:left;font-family:inherit;display:grid;grid-template-columns:auto 1fr;column-gap:8px;align-items:center}\n"
  ".exm-btns .ic{grid-row:1 / span 2;font-size:24px}.exm-btns b{font-size:14px;font-weight:900;color:#0d2240;white-space:nowrap}.exm-btns small{font-size:11px;font-weight:700;color:#c2410c;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n"
  ".exm-body{padding:12px 14px 60px;display:flex;flex-direction:column;gap:10px}\n"
  ".exm-empty{text-align:center;color:#94a3b8;font-weight:800;font-size:14px;padding:40px 10px;line-height:1.7}\n"
  ".exm-top{background:linear-gradient(135deg,#0d2240,#1d3a60);color:#fff;border-radius:18px;padding:14px 16px}\n"
  ".exm-top .t{font-size:16px;font-weight:900}.exm-top .s{font-size:12.5px;font-weight:700;opacity:.8;margin-top:3px;line-height:1.55}\n"
  ".exm-top .p{display:flex;gap:6px;margin-top:10px}.exm-top .p span{flex:1;background:rgba(255,255,255,.12);border-radius:10px;padding:6px 4px;text-align:center;font-size:11px;font-weight:700}.exm-top .p b{display:block;font-size:18px;font-weight:900}.exm-top .p .x b{color:#fca5a5}\n"
  ".exm-top .big{font-size:44px;font-weight:900;line-height:1.1;margin-top:4px}.exm-top .big small{font-size:18px;opacity:.7}\n"
  ".exm-top .bar{height:6px;border-radius:99px;background:rgba(255,255,255,.2);margin-top:9px;overflow:hidden}.exm-top .bar i{display:block;height:100%;background:#fbbf24}\n"
  ".exm-chips{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;-webkit-overflow-scrolling:touch}\n"
  ".exm-chips button{flex:none;border:1.5px solid #e2e8f0;background:#fff;border-radius:99px;padding:7px 13px;font-size:13px;font-weight:800;color:#55627a;font-family:inherit;white-space:nowrap}\n"
  ".exm-chips button.on{background:#0d2240;border-color:#0d2240;color:#fff}.exm-chips small{font-size:11px;opacity:.7}\n"
  ".exm-freq{background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:9px 11px;font-size:12.5px;font-weight:700;color:#9a3412;display:flex;align-items:center;gap:8px}.exm-freq span{flex:1;min-width:0;line-height:1.5}.exm-freq b{font-weight:900}\n"
  ".exm-freq button{flex:none;border:1.5px solid #fdba74;background:#fff;border-radius:99px;padding:5px 11px;font-size:11.5px;font-weight:900;color:#c2410c;font-family:inherit}.exm-freq button.on{background:#dc2626;border-color:#dc2626;color:#fff}\n"
  ".exm-type{display:flex;align-items:baseline;gap:8px;margin-top:6px;padding:0 2px}.exm-type b{font-size:14.5px;font-weight:900;color:#0d2240}.exm-type span{font-size:11.5px;font-weight:800;color:#c2410c;margin-left:auto;white-space:nowrap}\n"
  ".exm-q{background:#fff;border:1.5px solid #e6eaf1;border-radius:16px;padding:11px 12px}.exm-q.ok{border-color:#86efac}.exm-q.no{border-color:#fca5a5}\n"
  ".exm-q .m{font-size:12px;font-weight:700;color:#8693a8;display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px}.exm-q .m b{color:#0d2240;font-weight:900;font-size:13px}.exm-q .m span{font-size:11px}\n"
  ".exm-q .m i{margin-left:auto;font-style:normal;font-weight:900;font-size:12px;border-radius:99px;padding:2px 9px}.exm-q .m i.o{background:#dcfce7;color:#15803d}.exm-q .m i.x{background:#fee2e2;color:#dc2626}\n"
  ".exm-q img{display:block;width:100%;height:auto;border-radius:8px;background:#f8fafc;min-height:60px}\n"
  ".exm-q .ch{display:flex;gap:6px;margin-top:10px}.exm-q .ch button{flex:1;height:44px;border-radius:12px;border:1.5px solid #e2e8f0;background:#f8fafc;font-size:19px;font-weight:900;color:#0d2240;font-family:inherit}\n"
  ".exm-q .ch button.ans{background:#dcfce7;border-color:#16a34a;color:#15803d}.exm-q .ch button.bad{background:#fee2e2;border-color:#dc2626;color:#dc2626}.exm-q .ch button:disabled{opacity:1}\n"
  ".exm-q .res{margin-top:9px;font-size:13px;font-weight:700;color:#55627a;display:flex;align-items:center;gap:6px;flex-wrap:wrap}.exm-q .res b{color:#15803d;font-weight:900;font-size:15px}\n"
  ".exm-q .res button{margin-left:auto;border:none;background:#eef2f7;border-radius:9px;padding:6px 11px;font-size:11.5px;font-weight:900;color:#55627a;font-family:inherit}\n"
  ".exm-q .self{display:flex;gap:6px;margin-top:10px}.exm-q .self button{flex:1;border-radius:12px;border:1.5px solid #e2e8f0;background:#f8fafc;padding:11px 0;font-size:13.5px;font-weight:900;color:#0d2240;font-family:inherit}\n"
  ".exm-q .self .o{background:#dcfce7;border-color:#86efac;color:#15803d}.exm-q .self .x{background:#fee2e2;border-color:#fca5a5;color:#dc2626}\n"
  ".exm-set{display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;background:#fff;border:1.5px solid #e6eaf1;border-radius:16px;padding:13px 14px;text-align:left;font-family:inherit}\n"
  ".exm-set b{font-size:15px;font-weight:900;color:#0d2240}.exm-set span{grid-column:1;font-size:12px;font-weight:700;color:#8693a8}.exm-set i{grid-row:1 / span 2;grid-column:2;font-style:normal;font-weight:900;font-size:14px;color:#1d4ed8;background:#e6eeff;border-radius:99px;padding:5px 12px}.exm-set i.full{background:#dcfce7;color:#15803d}\n"
  ".exm-st{background:#fff;border:1.5px solid #e6eaf1;border-radius:18px;padding:22px 16px;font-size:18px;font-weight:800;color:#0d2240;line-height:1.6;text-align:center;word-break:keep-all}\n"
  ".exm-ox{display:flex;gap:10px}.exm-ox button{flex:1;border-radius:18px;padding:16px 0 12px;font-size:40px;font-weight:900;line-height:1;font-family:inherit;border:2px solid}.exm-ox small{display:block;font-size:13px;margin-top:6px}\n"
  ".exm-ox .o{background:#dcfce7;border-color:#86efac;color:#15803d}.exm-ox .x{background:#fee2e2;border-color:#fca5a5;color:#dc2626}\n"
  ".exm-fb{border-radius:16px;padding:13px 14px;border:1.5px solid}.exm-fb.ok{background:#f0fdf4;border-color:#86efac}.exm-fb.no{background:#fef2f2;border-color:#fca5a5}\n"
  ".exm-fb b{display:block;font-size:15px;font-weight:900;color:#0d2240}.exm-fb span{display:block;font-size:14px;font-weight:600;color:#334155;line-height:1.65;margin-top:5px;word-break:keep-all}\n"
  ".exm-fb em{display:block;font-style:normal;font-size:12px;font-weight:800;color:#1d4ed8;margin-top:6px}.exm-rv i{font-style:normal;font-weight:800;color:#1d4ed8;white-space:nowrap}\n"
  ".exm-my label{display:block;font-size:13px;font-weight:900;color:#9a3412;margin-bottom:5px}.exm-my small{font-weight:700;color:#94a3b8}.exm-my textarea{width:100%;box-sizing:border-box;border:1.5px solid #fed7aa;background:#fff7ed;border-radius:12px;padding:10px 12px;font-size:15px;font-family:inherit;resize:vertical}\n"
  ".exm-next{background:#0d2240;color:#fff;border:none;border-radius:14px;padding:14px 0;font-size:15.5px;font-weight:900;font-family:inherit}\n"
  ".exm-quit{background:none;border:none;color:#94a3b8;font-size:12.5px;font-weight:800;padding:8px 0;font-family:inherit}\n"
  ".exm-rv{background:#fff;border:1.5px solid #e6eaf1;border-radius:14px;padding:11px 13px}.exm-rv.no{border-color:#fca5a5;background:#fef2f2}\n"
  ".exm-rv b{display:block;font-size:14px;font-weight:800;color:#0d2240;line-height:1.55;word-break:keep-all}.exm-rv span{display:block;font-size:12.5px;font-weight:600;color:#55627a;line-height:1.6;margin-top:4px}.exm-rv em{display:block;font-style:normal;font-size:12px;font-weight:700;color:#9a3412;margin-top:4px}\n"
)
i = s.find("</style>"); assert i > 0; s = s[:i] + CSS + s[i:]
j = s.rfind("</script>"); assert j > 0; s = s[:j] + "\n" + MOD + "\n" + s[j:]
open(DST, 'w', encoding='utf-8').write(s); print(DST, len(s))
