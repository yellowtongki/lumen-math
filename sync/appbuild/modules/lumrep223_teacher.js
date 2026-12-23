/* ═══ v19-223 · 📘 루멘 리포트를 «📈 진도·리포트» 묶음의 독립 화면으로 (원장 2026-12-23) ═══
 * 원장 「진도리포트 탭으로 이전하거나 독립된 리포트탭 운영 필요 · 학생과 반 선택은 왼쪽 빈 칸을 쓰자(홈처럼 반별로) ·
 *        학생을 체크하면 체크한 학생만 출력」
 *  · 화면 VIEW='lumrep' — 메뉴 «📈 진도·리포트 ▸ 📘 루멘 리포트»(월간보고서 바로 뒤)
 *  · 왼쪽 칸: 이름 검색 · 반별로 접고 펴기 · 반 체크(반 전체) · 학생 체크 · «고른 n명 인쇄»
 *  · 📞 학부모 상담: 탭에서는 빼고(상담 리포트가 다시 첫 탭) 숫자 띠·통화 대본·상담 기록 저장 연결은 그대로 + 서로 건너가는 단추
 *  규칙: 문자열 연결로만(템플릿 리터럴 금지) · 앞 부품(lumrep222) 함수를 그대로 쓴다 */
LR.fold = {}; LR.q = '';
if (typeof CNS !== 'undefined' && CNS.tab === 'lum') CNS.tab = 'rep';
function lr3Here(){ return VIEW === 'counsel' || VIEW === 'lumrep'; }
lrKick = function(st){
  if (!LR.common){ if (!LR.commonBusy) lrCommon().then(function(){ try { if (lr3Here()) render(); } catch(e){} }); return; }
  var key = lrKey(st, lrPeriod(st)); if (LR.data[key] || LR.busy[key] || LR.err[key]) return;
  setTimeout(function(){ lrLoad(st).then(function(){ try { if (lr3Here()) render(); } catch(e){} }); }, 0);
};
function lr3Roster(){ return cn2Roster().filter(function(s){ return lrCode(s); }); }
function lr3Stu(){ var r = lr3Roster(), st = r.filter(function(x){ return x.id === CNS.id; })[0]; if (!st && r.length){ st = r[0]; CNS.id = st.id; } return st || null; }
function lr3GName(s){ return String((s && s.group) || '').trim() || '반 없음'; }
function lr3Groups(){
  var q = String(LR.q || '').trim(), m = {}, order = [];
  lr3Roster().forEach(function(s){ if (q && String(s.name || '').indexOf(q) < 0) return; var g = lr3GName(s); if (!m[g]){ m[g] = []; order.push(g); } m[g].push(s); });
  order.sort(function(a, z){ if (a === '반 없음') return 1; if (z === '반 없음') return -1; return a.localeCompare(z, 'ko', { numeric: true }); });
  return order.map(function(g){ m[g].sort(function(a, z){ return String(a.name).localeCompare(String(z.name), 'ko'); }); return { g: g, list: m[g] }; });
}
function lr3SelN(){ var ok = {}; lr3Roster().forEach(function(s){ ok[s.id] = 1; }); return Object.keys(LR.sel).filter(function(id){ return ok[id]; }).length; }
function lr3Open(g){ var cur = lr3Stu(); if (String(LR.q || '').trim()) return true; if (LR.fold[g] != null) return !!LR.fold[g]; return !!(cur && lr3GName(cur) === g); }
window.lr3Fold = function(i){ var G = lr3Groups()[i]; if (!G) return; LR.fold[G.g] = !lr3Open(G.g); render(); };
window.lr3SelG = function(i, on){ var G = lr3Groups()[i]; if (!G) return; G.list.forEach(function(s){ if (on) LR.sel[s.id] = 1; else delete LR.sel[s.id]; }); render(); };
window.lr3SelAll = function(on){ if (!on){ LR.sel = {}; render(); return; } lr3Groups().forEach(function(G){ G.list.forEach(function(s){ LR.sel[s.id] = 1; }); }); render(); };
window.lr3Pick = function(id){ CNS.id = id; LR.view = 'one'; render(); try { var c = document.getElementById('CONTENT'); if (c) c.scrollTop = 0; window.scrollTo(0, 0); } catch(e){} };
window.lr3Q = function(v){ LR.q = String(v || ''); render();
  setTimeout(function(){ var el = document.getElementById('LR3_Q'); if (el){ el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch(e){} } }, 0); };
window.lr3PrintSel = function(){ var ok = {}; lr3Roster().forEach(function(s){ ok[s.id] = 1; }); var ids = Object.keys(LR.sel).filter(function(id){ return ok[id]; }); if (ids.length) lrPrint(ids); };
window.lr3Go = function(id){ if (id) CNS.id = id; LR.view = 'one'; VIEW = 'lumrep'; try { GRP = 'score'; GRP_LAST.score = 'lumrep'; } catch(e){} try { renderFuncTab(); } catch(e){ render(); } };
var LR3_CSS = '<style>'
  + '.lr3-q{display:block;width:calc(100% - 20px);margin:4px 10px 8px;box-sizing:border-box;border:0;border-radius:10px;padding:9px 12px;font:inherit;font-size:14px;font-weight:700;background:rgba(255,255,255,.95);color:#0d2240;outline:none}'
  + '.lr3-pr{display:block;width:calc(100% - 20px);margin:0 10px 6px;border:0;border-radius:11px;padding:11px 12px;font:inherit;font-size:14px;font-weight:900;background:#e0670b;color:#fff;cursor:pointer}.lr3-pr:disabled{background:rgba(255,255,255,.12);color:rgba(255,255,255,.45);cursor:default}'
  + '.lr3-mini{display:flex;gap:6px;padding:0 10px 8px}.lr3-mini button{flex:1;border:1.5px solid rgba(255,255,255,.22);background:transparent;color:#e8eef6;border-radius:999px;padding:5px 8px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}.lr3-mini button.on{background:#fff;color:#0d2240;border-color:#fff}'
  + '.lr3-g{display:flex;align-items:center;gap:8px;margin:4px 10px 0;padding:0 4px 0 12px;border-radius:11px;background:rgba(255,255,255,.07)}'
  + '.lr3-g input,.lr3-s input{width:17px;height:17px;flex:none;accent-color:#e0670b;cursor:pointer;margin:0}'
  + '.lr3-g button{flex:1;display:flex;justify-content:space-between;align-items:center;gap:8px;background:transparent;border:0;color:#e8eef6;font:inherit;font-size:14.5px;font-weight:900;padding:11px 8px 11px 0;cursor:pointer;text-align:left}'
  + '.lr3-g button span{font-size:12px;font-weight:800;color:rgba(232,238,246,.7);white-space:nowrap}'
  + '.lr3-s{display:flex;align-items:center;gap:8px;margin:2px 10px 0 22px;padding:0 4px 0 10px;border-radius:9px}.lr3-s.on{background:#1d6fe8}.lr3-s:hover{background:rgba(255,255,255,.09)}.lr3-s.on:hover{background:#1d6fe8}'
  + '.lr3-s button{flex:1;display:flex;justify-content:space-between;align-items:center;gap:6px;background:transparent;border:0;color:#e8eef6;font:inherit;font-size:13.5px;font-weight:800;padding:8px 6px 8px 0;cursor:pointer;text-align:left}'
  + '.lr3-s button small{font-size:11px;font-weight:700;color:rgba(232,238,246,.6);white-space:nowrap}.lr3-s.on button small{color:rgba(255,255,255,.85)}'
  + '</style>';
function lr3Left(){
  var Gs = lr3Groups(), cur = lr3Stu(), selN = lr3SelN(), tot = 0; Gs.forEach(function(G){ tot += G.list.length; });
  var h = LR3_CSS + l3LeftHead('lumrep');
  h += '<input id="LR3_Q" class="lr3-q" type="search" placeholder="🔎 이름 검색" value="' + lrE(LR.q) + '" oninput="lr3Q(this.value)">';
  h += '<button type="button" class="lr3-pr" onclick="lr3PrintSel()"' + (selN ? '' : ' disabled') + '>🖨 ' + (selN ? '고른 ' + selN + '명 인쇄·PDF' : '체크한 학생만 인쇄') + '</button>';
  if (typeof lr6LeftBtn === 'function') h += lr6LeftBtn(selN);
  h += '<div class="lr3-mini"><button type="button" onclick="lr3SelAll(true)">모두 고르기</button><button type="button" onclick="lr3SelAll(false)">모두 풀기</button></div>';
  h += '<div class="lr3-mini"><button type="button" class="' + (LR.view === 'one' ? 'on' : '') + '" onclick="lrSetView(\'one\')">👤 학생별</button><button type="button" class="' + (LR.view === 'all' ? 'on' : '') + '" onclick="lrSetView(\'all\')">📋 전체 표</button></div>';
  if (typeof lr5View === 'function') h += '<div class="lr3-mini"><button type="button" class="' + (LR.view === 'rc' ? 'on' : '') + '" onclick="lrSetView(\'rc\')">🚑 리커버리 결산 (학원 전체)</button></div>';
  h += '<div class="l3-sec">반 · 학생 ' + tot + '명</div>';
  if (!Gs.length) h += '<div class="l3-sec" style="font-weight:700;letter-spacing:0">찾는 학생이 없어요</div>';
  Gs.forEach(function(G, i){
    var n = G.list.filter(function(s){ return LR.sel[s.id]; }).length, open = lr3Open(G.g);
    h += '<div class="lr3-g"><input type="checkbox"' + (n === G.list.length ? ' checked' : '') + ' onclick="lr3SelG(' + i + ',this.checked)" aria-label="' + lrE(G.g) + ' 반 전체 고르기">'
      + '<button type="button" onclick="lr3Fold(' + i + ')" aria-expanded="' + (open ? 'true' : 'false') + '">👥 ' + lrE(G.g) + '<span>' + (n ? '✓' + n + ' / ' : '') + G.list.length + '명 ' + (open ? '▲' : '▼') + '</span></button></div>';
    if (!open) return;
    G.list.forEach(function(s){
      var stt = null; try { if (LR.common) stt = lrStatus(s, lrPeriod(s)); } catch(e){}
      var mark = stt && stt[1] && !/^(—|아직|미)/.test(stt[1]) ? ' · ' + stt[1] : '';
      h += '<div class="lr3-s' + (LR.view === 'one' && cur && cur.id === s.id ? ' on' : '') + '"><input type="checkbox"' + (LR.sel[s.id] ? ' checked' : '') + ' onclick="lrSel(\'' + lrE(s.id) + '\',this.checked)" aria-label="' + lrE(s.name) + ' 고르기">'
        + '<button type="button" onclick="lr3Pick(\'' + lrE(s.id) + '\')">' + lrE(s.name) + '<small>' + lrE(lrGK(s)) + lrE(mark) + '</small></button></div>';
    });
  });
  return h + l3CommonFold();
}
if (typeof perViewLeftNav === 'function'){
  perViewLeftNav = (function(o){ return function(v){
    if (v === 'lumrep' && isDesktop()) return lr3Left();
    return o.apply(this, arguments);
  }; })(perViewLeftNav);
}
function rLumRep(){
  var st = lr3Stu();
  if (!st) return '<div style="padding:50px;text-align:center;color:#94a3b8;font-weight:700">학생앱 코드가 있는 학생이 없습니다. 학생 등록부를 먼저 확인해 주세요.</div>';
  lrKick(st);
  var selN = lr3SelN(), btn = 'font-family:inherit;font-size:13px;font-weight:800;border-radius:10px;padding:8px 14px;cursor:pointer;';
  var h = '<div style="padding:14px 18px 70px"><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-bottom:12px">'
    + '<b style="font-size:19px;color:#0d2240">📘 루멘 리포트</b>';
  if (!isDesktop()) h += '<select onchange="lr3Pick(this.value)" style="font-family:inherit;font-size:14px;font-weight:800;border:1.5px solid #cbd5e1;border-radius:10px;padding:7px 10px">'
    + lr3Groups().map(function(G){ return '<optgroup label="' + lrE(G.g) + '">' + G.list.map(function(s){ return '<option value="' + lrE(s.id) + '"' + (s.id === st.id ? ' selected' : '') + '>' + lrE(s.name) + '</option>'; }).join('') + '</optgroup>'; }).join('') + '</select>';
  h += '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">';
  if (LR.view === 'one') h += '<button type="button" onclick="lrPrint([\'' + lrE(st.id) + '\'])" style="' + btn + 'background:#0d2240;color:#fff;border:0">🖨 ' + lrE(st.name) + ' 인쇄·PDF</button>';
  if (LR.view === 'one' && typeof lr6Files === 'function') h += '<button type="button" onclick="lr6Files([\'' + lrE(st.id) + '\'])" style="' + btn + 'background:#0d9488;color:#fff;border:0"' + (LR6.busy ? ' disabled' : '') + '>' + (LR6.busy ? '📄 만드는 중…' : '📄 PDF 파일로 저장') + '</button>';
  if (selN) h += '<button type="button" onclick="lr3PrintSel()" style="' + btn + 'background:#e0670b;color:#fff;border:0">🖨 고른 ' + selN + '명 인쇄·PDF</button>';
  if (!isDesktop() && typeof lr5View === 'function') h += '<button type="button" onclick="lrSetView(\'' + (LR.view === 'rc' ? 'one' : 'rc') + '\')" style="' + btn + 'background:#e6f6f1;color:#0f766e;border:1.5px solid #0d9488">' + (LR.view === 'rc' ? '👤 학생별로' : '🚑 리커버리 결산') + '</button>';
  if (LR.view === 'one') h += '<button type="button" onclick="cnsOpen(\'' + lrE(st.id) + '\')" style="' + btn + 'background:#fff;color:#0d2240;border:1.5px solid #cbd5e1">📞 이 학생 상담 화면</button>';
  h += '</span></div>';
  if (LR.view === 'rc' && typeof lr5View === 'function') return h + lr5View() + '</div>';
  if (typeof lr5Kick === 'function') lr5Kick();
  var body = lrTabHtml(st);
  if (isDesktop()) body = body.replace(/<button type="button" class="lr-chip[^"]*" onclick="lrSetView\('one'\)">[\s\S]*?<\/button><button type="button" class="lr-chip[^"]*" onclick="lrSetView\('all'\)">[\s\S]*?<\/button><span style="width:10px"><\/span>/, '');
  if (LR.view === 'one') h += lr3AvgBar(st);
  return h + body + '</div>';
}
/* 메뉴: «📈 진도·리포트» 묶음, 월간보고서 바로 뒤 */
(function(){
  try {
    var g = (GROUPS || []).filter(function(x){ return x.key === 'score'; })[0]; if (!g) return;
    if (g.subs.some(function(s){ return s.v === 'lumrep'; })) return;
    var at = -1; g.subs.forEach(function(s, i){ if (s.v === 'mfrep') at = i; });
    g.subs.splice(at < 0 ? g.subs.length : at + 1, 0, { v: 'lumrep', icon: '📘', label: '루멘 리포트', act: function(){ VIEW = 'lumrep'; } });
  } catch(e){ try { console.error('[루멘 리포트 메뉴]', e); } catch(_){} }
})();
/* 📞 학부모 상담: 탭에서는 뺀다(숫자 띠에 건너가는 단추) */
if (typeof cn2Brief === 'function'){ var _cn2Brief223 = cn2Brief; cn2Brief = function(st, X0){
  var h = _cn2Brief223(st, X0);
  if (h.indexOf('id="lr-brief"') < 0) return h;
  var at = h.lastIndexOf('</div>');
  return h.slice(0, at) + '<button type="button" onclick="lr3Go(\'' + lrE(st.id) + '\')" style="margin-left:auto;font-family:inherit;font-size:12.5px;font-weight:800;border:1.5px solid #e0670b;background:#fff;color:#e0670b;border-radius:999px;padding:4px 12px;cursor:pointer">📘 보고서 열기 ›</button>' + h.slice(at);
}; }
if (typeof rCounsel === 'function'){ var _rCounsel223 = rCounsel; rCounsel = function(){
  if (CNS.tab === 'lum') CNS.tab = 'rep';
  var h = _rCounsel223();
  return h.replace(/<button type="button" role="tab" class="cn2-tab[^"]*" onclick="cn2Tab\('lum'\)">[\s\S]*?<\/button>/, '');
}; }
/* ── 평균 고르기: 학원 평균 · 같은 학년 평균 (원장 2026-12-23 「푼 문제 수는 학원 평균과 해당 학년 평균을 보여주자. 또는 내가 선택」) ──
 *  레이스 결산 = 순위표(race_board)에 있는 학생 전원 · 월별/직접 = 📋 전체 표에서 센 숫자(아직 안 셌으면 «평균 세기») */
LR.avgMode = 'both';
try { var _lrAm = localStorage.getItem('lumrep_avgmode'); if (_lrAm && /^(both|acad|grade|off)$/.test(_lrAm)) LR.avgMode = _lrAm; } catch(e){}
window.lr3AvgMode = function(v){ LR.avgMode = v; try { localStorage.setItem('lumrep_avgmode', v); } catch(e){} render(); };
function lr3Pool(P){
  var out = [], byCode = {}, byId = {}; cn2Roster().forEach(function(s){ if (lrCode(s)) byCode[lrCode(s)] = s; byId[s.id] = s; });
  if (P.race){ var b = lrBoard(); if (!b) return null;
    ['mid', 'elem', 'high'].forEach(function(k){ (b[k] || []).forEach(function(r){ var s = r && byCode[String(r.code)]; if (r && r.n > 0) out.push({ n: r.n, rate: r.rate, g: s ? lrGK(s) : '' }); }); });
    return out; }
  var A = LR.all[P.key]; if (!A || !A.rows) return null;
  Object.keys(A.rows).forEach(function(id){ var r = A.rows[id], s = byId[id]; if (r && r.n > 0) out.push({ n: r.n, rate: r.rate, g: s ? lrGK(s) : '' }); });
  return out.length ? out : null;
}
function lr3Avg(list){ if (!list.length) return null; var rs = list.filter(function(x){ return x.rate != null; });
  return { c: list.length, n: Math.round(list.reduce(function(a, x){ return a + x.n; }, 0) / list.length), rate: rs.length ? Math.round(rs.reduce(function(a, x){ return a + x.rate; }, 0) / rs.length) : null }; }
if (typeof lrCompute === 'function'){ var _lrCompute223 = lrCompute; lrCompute = function(st, d){
  var P = d.P || lrPeriod(st), pool = null, g = lrGK(st), m = LR.avgMode, b = lrBoard(), keep = b ? b.compare : null;
  try { pool = lr3Pool(P); } catch(e){}
  var A = pool ? lr3Avg(pool) : null, G = pool && g ? lr3Avg(pool.filter(function(x){ return x.g === g; })) : null;
  if (G && G.c < 2) G = null;                                   /* 같은 학년이 혼자면 학년 평균은 뜻이 없다 */
  var useA = A && (m === 'both' || m === 'acad' || (m === 'grade' && !G)), useG = G && (m === 'both' || m === 'grade'), X;
  var ref = m === 'off' ? null : (m === 'grade' && G ? G : A);
  if (b) b.compare = { mid: { avgN: ref ? ref.n : null }, elem: { avgN: ref ? ref.n : null }, high: { avgN: ref ? ref.n : null } };   /* 문장에 쓰는 기준도 같은 평균으로 */
  try { X = _lrCompute223(st, d); } finally { if (b) b.compare = keep; }
  if (!X) return X;
  var nm = ref === G && G ? g + ' 평균' : '학원 평균';
  if (nm !== '학원 평균'){ var fx = function(t){ return typeof t === 'string' ? t.split('학원 평균').join(nm) : t; };
    (X.good || []).forEach(function(x){ x[1] = fx(x[1]); }); X.opDef = fx(X.opDef); X.one = fx(X.one); }
  var line = function(f, unit){ var a = [];
    if (useA && A[f] != null) a.push('학원 평균 ' + (unit ? A[f] + unit : lrN(A[f])));
    if (useG && G[f] != null) a.push(lrE(g) + ' 평균 ' + (unit ? G[f] + unit : lrN(G[f])));
    return a.join('<br>'); };
  var cls = function(v, f){ var r = useG ? G : (useA ? A : null); return r && r[f] != null && v != null ? (v >= r[f] ? 'up' : 'dn') : ''; };
  X.avgCard = { n: [line('n') || ('채점한 날 ' + X.actDays + '일'), cls(X.n, 'n')], r: [line('rate', '%') || ('맞음 ' + lrN(X.ok)), cls(X.rate, 'rate')] };
  X.avgInfo = { A: A, G: G, g: g, pool: !!pool };
  return X;
}; }
function lr3AvgBar(st){
  var P = lrPeriod(st), X = null; try { X = lrX(st); } catch(e){}
  var I = X && X.avgInfo, opt = [['both', '학원 + 학년 평균'], ['acad', '학원 평균만'], ['grade', '학년 평균만'], ['off', '평균 안 보임']];
  var h = '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px;font-size:12.5px;color:#5f6b80"><label for="LR3_AVG" style="font-weight:800;color:#15233b">푼 문제·정답률 옆 비교</label>'
    + '<select id="LR3_AVG" onchange="lr3AvgMode(this.value)" style="font-family:inherit;font-size:12.5px;font-weight:800;border:1.5px solid #cbd5e1;border-radius:9px;padding:5px 8px">'
    + opt.map(function(o){ return '<option value="' + o[0] + '"' + (LR.avgMode === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
  if (I && I.pool){ h += '<span>학원 ' + I.A.c + '명' + (I.G ? ' · ' + lrE(I.g) + ' ' + I.G.c + '명' : (I.g ? ' · ' + lrE(I.g) + '은(는) 한 명뿐이라 학년 평균이 없어요' : '')) + ' 기준 (인쇄에도 그대로 나갑니다)</span>'; }
  else if (X && !P.race && LR.avgMode !== 'off') h += '<span>이 기간 평균은 아직 세지 않았어요.</span><button type="button" class="lr-chip" onclick="lrAllLoad()"' + (LR.allBusy ? ' disabled' : '') + '>' + (LR.allBusy ? '세는 중… ' + lrE(LR.allProg || '') : '📊 평균 세기 (10초쯤)') + '</button>';
  return h + '</div>';
}
