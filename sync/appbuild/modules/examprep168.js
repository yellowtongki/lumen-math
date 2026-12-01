/* ═══════════════════════════════════════════════════════════════════
 * v2-168: 📝 기말 대비 — 🏫 우리 학교 기출 · 🔎 개념 O/X  (원장 2026-12-01 「순서대로 진행 · 시험이 얼마 안 남아서 3번까지」)
 *   시안 docs/mockup_ideas_other_app.html ② ③
 *   🏫 우리 학교 기출: sx_<학교>_<학년>(sync/sx_publish.js 가 만든다 — 자기 학교 2학기 기말 기출 · 단원 · 유형 · 정답)
 *      단원을 고르고 → 유형마다 «n번 시험 중 m번 출제» → 문항 그림 → ①~⑤ 누르면 바로 채점(주관식은 정답 보고 스스로)
 *      기록 sx_log_<코드> = { by:{ '시험id/번호': { r:'O'|'X', p:고른 답, at } }, upd } · «틀린 것만» 다시 풀기
 *   🔎 개념 O/X: ox_sets(sync/ox_publish.js · 원장이 켠 on:true 묶음만 · 자기 학년) — 문장 5개 ○/× → 바로 이유
 *      틀린 문장은 «내 말로 다시 쓰기»(선택). 기록 ox_log_<코드> = { sets:{ id:{ best, n, last, at, wrong:{ 번호:{ my, at } } } }, upd }
 *   홈: 📚 숙제 체크 아래 «📝 기말 대비» 띠(자료가 있을 때만). 다른 학교 시험지는 읽지 않는다. ES5 · 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var EXM = { loaded: false, busy: false, sx: null, ox: [], sxLog: { by: {} }, oxLog: { sets: {} }, unit: '', wrongOnly: false, view: [], open: {}, set: null, i: 0, ans: [], t1: 0, t2: 0, tries: 0 };
function exmEsc(t){ return String(t == null ? '' : t).replace(/[&<>"']/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function exmCode(){ return (window.studentInfo && studentInfo.lumen_rec_code) ? String(studentInfo.lumen_rec_code) : ''; }
function exmSchool(){ return String((window.studentInfo && (studentInfo.school || studentInfo.lumen_school)) || '').replace(/\s/g, '').replace('고등학교', '고').replace('중학교', '중'); }
function exmGrade(){ var m = String((window.studentInfo && studentInfo.grade) || '').match(/(중|고)[^0-9]*([1-3])/); return m ? (m[1] + m[2]) : ''; }
/* 📖 출처 — 교과서 쪽 (묶음 book · 문장 page) */
function exmSrc(set, it){ if (!set || !it || !it.page) return ''; return '📖 ' + exmEsc(set.book ? set.book + ' 교과서 ' : '교과서 ') + it.page + '쪽 유형'; }   /* 매쓰플랫 교과서 은행 = 그 쪽 문제와 같은 유형(숫자는 다를 수 있다) */
function exmSb(){ return (typeof tdSb === 'function') ? tdSb() : (window.sb || null); }
/* 주관식 정답의 수식 글자를 읽기 쉽게 */
function exmAns(a){
  return String(a == null ? '' : a).replace(/\\mathrm\{([^}]*)\}/g, '$1').replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2').replace(/\\sqrt\{([^}]*)\}/g, '√$1').replace(/\\pi/g, 'π').replace(/\\times/g, '×').replace(/\\div/g, '÷')
    .replace(/\\leq?/g, '≤').replace(/\\geq?/g, '≥').replace(/\^\{?2\}?/g, '²').replace(/\^\{?3\}?/g, '³').replace(/\\[,;! ]/g, ' ').replace(/\\(left|right)/g, '').replace(/\$/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}
window.exmLoad = async function(force){
  if (EXM.busy) return; if (EXM.loaded && !force) return;
  var code = exmCode(); if (!code || window.isTest || !exmSb()) return;
  EXM.busy = true;
  try {
    var sch = exmSchool(), gr = exmGrade(), keys = ['ox_sets', 'sx_log_' + code, 'ox_log_' + code]; if (sch && gr) keys.push('sx_' + sch + '_' + gr);
    var st = await bkFetchStore(keys);
    var sx = st['sx_' + sch + '_' + gr]; if (sx && Array.isArray(sx.items)) sx.items = sx.items.filter(function(x){ return x && !x.hide; });   /* 학원앱에서 숨긴 문항은 뺀다 */
    EXM.sx = (sx && Array.isArray(sx.items) && sx.items.length) ? sx : null;
    var ox = st['ox_sets']; EXM.ox = ((ox && ox.sets) || []).filter(function(s){ return s && s.on && s.grade === gr && (!s.school || s.school === sch) && Array.isArray(s.items) && s.items.length; });   /* school 이 적힌 묶음 = 그 학교 교과서에서 뽑은 것 */
    var l1 = st['sx_log_' + code]; EXM.sxLog = (l1 && l1.by && typeof l1.by === 'object') ? l1 : { by: {} };
    var l2 = st['ox_log_' + code]; EXM.oxLog = (l2 && l2.sets && typeof l2.sets === 'object') ? l2 : { sets: {} };
    EXM.loaded = true;
  } catch(e){}
  EXM.busy = false; exmHome();
};
function exmSxStat(){ var by = EXM.sxLog.by || {}, n = 0, o = 0; ((EXM.sx && EXM.sx.items) || []).forEach(function(x){ var r = by[x.k]; if (r && r.r){ n++; if (r.r === 'O') o++; } }); return { n: n, o: o, x: n - o }; }
/* ── 홈 띠 ── */
function exmHome(){
  var el = document.getElementById('exm-strip'); if (!el) return;
  if (!EXM.loaded || (!EXM.sx && !EXM.ox.length)){ el.style.display = 'none'; return; }
  var h = '<div class="exm-hd">📝 기말 대비</div><div class="exm-btns">';
  if (EXM.sx){ var s = exmSxStat(); h += '<button type="button" onclick="go(\'screen-sx\')"><span class="ic">🏫</span><b>우리 학교 기출</b><small>' + EXM.sx.items.length + '문항' + (s.n ? ' · 푼 것 ' + s.n : ' · 바로 채점') + '</small></button>'; }
  if (EXM.ox.length){ var d = 0; EXM.ox.forEach(function(x){ if ((EXM.oxLog.sets || {})[x.id]) d++; }); h += '<button type="button" onclick="go(\'screen-ox\')"><span class="ic">🔎</span><b>개념 O/X</b><small>' + EXM.ox.length + '단원' + (d ? ' · 해 본 것 ' + d : ' · 5문장씩') + '</small></button>'; }
  el.innerHTML = h + '</div>'; el.style.display = 'block';
}
/* ── 🏫 우리 학교 기출 ── */
function exmUnits(){
  var m = {}, order = [], nEx = EXM.sx.exams.length;
  EXM.sx.items.forEach(function(x){ if (!m[x.u]){ m[x.u] = { u: x.u, n: 0, ys: {} }; order.push(x.u); } m[x.u].n++; m[x.u].ys[x.y] = 1; });
  return order.map(function(u){ var o = m[u]; o.ex = Object.keys(o.ys).length; o.all = nEx; return o; }).sort(function(a, b){ return (b.ex - a.ex) || (b.n - a.n); });
}
window.exmSxRender = function(){
  var body = document.getElementById('sx-body'); if (!body) return;
  if (!EXM.loaded){ body.innerHTML = '<div class="exm-empty">⏳ 불러오는 중…</div>'; exmLoad().then(function(){ if (EXM.loaded) exmSxRender(); }); return; }
  if (!EXM.sx){ body.innerHTML = '<div class="exm-empty">🏫 아직 우리 학교 기출 자료가 없어요</div>'; return; }
  var sx = EXM.sx, units = exmUnits(), st = exmSxStat(), by = EXM.sxLog.by || {};
  if (!EXM.unit || !units.some(function(u){ return u.u === EXM.unit; })) EXM.unit = units[0].u;
  var h = '<div class="exm-top"><div class="t">' + exmEsc(sx.school) + ' ' + exmEsc(sx.grade.replace(/[^0-9]/g, '')) + '학년 · ' + exmEsc(sx.sem) + '학기 ' + exmEsc(sx.term) + ' 기출</div>'
    + '<div class="s">최근 ' + sx.exams.length + '번 시험 (' + sx.exams.map(function(e){ return e.y + '년'; }).join(' · ') + ') · ' + sx.items.length + '문항</div>'
    + '<div class="p"><span>푼 문제 <b>' + st.n + '</b></span><span>맞은 문제 <b>' + st.o + '</b></span><span class="x">틀린 문제 <b>' + st.x + '</b></span></div></div>';
  h += '<div class="exm-chips">';
  units.forEach(function(u, i){ h += '<button type="button" class="' + (u.u === EXM.unit ? 'on' : '') + '" onclick="exmSxUnit(' + i + ')">' + exmEsc(u.u) + ' <small>' + u.n + '</small></button>'; });
  h += '</div>';
  var cur = units.filter(function(u){ return u.u === EXM.unit; })[0];
  h += '<div class="exm-freq"><span>📊 이 단원은 최근 <b>' + cur.all + '번</b> 시험 중 <b>' + cur.ex + '번</b> 나왔어요 · ' + cur.n + '문항</span>'
    + '<button type="button" class="' + (EXM.wrongOnly ? 'on' : '') + '" onclick="exmSxWrong()">' + (EXM.wrongOnly ? '✓ 틀린 것만' : '틀린 것만 보기') + '</button></div>';
  var list = sx.items.filter(function(x){ return x.u === EXM.unit && (!EXM.wrongOnly || (by[x.k] && by[x.k].r === 'X')); });
  /* 유형별 묶기 — 여러 해에 나온 유형이 위 */
  var tm = {}, to = []; list.forEach(function(x){ var t = x.t || '기타'; if (!tm[t]){ tm[t] = { t: t, items: [], ys: {} }; to.push(t); } tm[t].items.push(x); tm[t].ys[x.y] = 1; });
  var groups = to.map(function(t){ return tm[t]; }).sort(function(a, b){ return (Object.keys(b.ys).length - Object.keys(a.ys).length) || (b.items.length - a.items.length); });
  EXM.view = [];
  if (!list.length) h += '<div class="exm-empty">' + (EXM.wrongOnly ? '👏 이 단원에서 틀린 문제가 없어요' : '문항이 없어요') + '</div>';
  groups.forEach(function(g){
    var ny = Object.keys(g.ys).length;
    h += '<div class="exm-type"><b>' + exmEsc(g.t) + '</b><span>' + (ny > 1 ? '🔥 ' + ny + '번 시험에 출제 · ' : '') + g.items.length + '문항</span></div>';
    g.items.forEach(function(x){ var idx = EXM.view.length; EXM.view.push(x); h += exmSxCard(x, idx); });
  });
  body.innerHTML = h;
};
function exmSxCard(x, idx){
  var r = (EXM.sxLog.by || {})[x.k], done = r && r.r, choice = x.at === 'single_choice' && /^[①②③④⑤]$/.test(x.a);
  var h = '<div class="exm-q' + (done ? (r.r === 'O' ? ' ok' : ' no') : '') + '" id="exm-q-' + idx + '"><div class="m"><b>' + x.y + '년 ' + x.no + '번</b>' + (x.sc ? ' · ' + x.sc + '점' : '') + (x.s && x.s !== x.t ? '<span>' + exmEsc(x.s) + '</span>' : '')
    + (done ? '<i class="' + (r.r === 'O' ? 'o' : 'x') + '">' + (r.r === 'O' ? '○ 맞음' : '✗ 틀림') + '</i>' : '') + '</div>'
    + '<img loading="lazy" alt="' + x.y + '년 ' + x.no + '번 문제" src="' + exmEsc(x.img) + '">';
  if (choice){
    h += '<div class="ch">';
    ['①', '②', '③', '④', '⑤'].forEach(function(c){ var cls = ''; if (done){ if (c === x.a) cls = 'ans'; else if (r.p === c) cls = 'bad'; } h += '<button type="button" class="' + cls + '"' + (done ? ' disabled' : '') + ' onclick="exmSxPick(' + idx + ',\'' + c + '\')">' + c + '</button>'; });
    h += '</div>' + (done ? '<div class="res">정답 <b>' + x.a + '</b>' + (r.r === 'X' ? ' · 내가 고른 답 ' + exmEsc(r.p || '') : '') + '<button type="button" onclick="exmSxRedo(' + idx + ')">다시 풀기</button></div>' : '');
  } else {
    if (done || EXM.open[x.k]) h += '<div class="res">정답 <b>' + exmEsc(exmAns(x.a) || '풀이 참고') + '</b>' + (done ? '<button type="button" onclick="exmSxRedo(' + idx + ')">다시 풀기</button>' : '') + '</div>'
      + (done ? '' : '<div class="self"><button type="button" class="o" onclick="exmSxSelf(' + idx + ',\'O\')">○ 맞았어요</button><button type="button" class="x" onclick="exmSxSelf(' + idx + ',\'X\')">✗ 틀렸어요</button></div>');
    else h += '<div class="self"><button type="button" onclick="exmSxOpen(' + idx + ')">풀고 나서 정답 보기</button></div>';
  }
  return h + '</div>';
}
function exmSxRepaint(idx){ var el = document.getElementById('exm-q-' + idx), x = EXM.view[idx]; if (el && x){ var d = document.createElement('div'); d.innerHTML = exmSxCard(x, idx); el.parentNode.replaceChild(d.firstChild, el); } exmSxTop(); }
function exmSxTop(){ var st = exmSxStat(), p = document.querySelector('#sx-body .exm-top .p'); if (p) p.innerHTML = '<span>푼 문제 <b>' + st.n + '</b></span><span>맞은 문제 <b>' + st.o + '</b></span><span class="x">틀린 문제 <b>' + st.x + '</b></span>'; }
function exmSxSet(x, r, p){ EXM.sxLog.by = EXM.sxLog.by || {}; if (r) EXM.sxLog.by[x.k] = { r: r, p: p || '', at: new Date().toISOString() }; else delete EXM.sxLog.by[x.k]; exmSave('sx'); }
window.exmSxPick = function(idx, c){ var x = EXM.view[idx]; if (!x) return; exmSxSet(x, c === x.a ? 'O' : 'X', c); exmSxRepaint(idx); };
window.exmSxOpen = function(idx){ var x = EXM.view[idx]; if (!x) return; EXM.open[x.k] = 1; exmSxRepaint(idx); };
window.exmSxSelf = function(idx, r){ var x = EXM.view[idx]; if (!x) return; exmSxSet(x, r, ''); exmSxRepaint(idx); };
window.exmSxRedo = function(idx){ var x = EXM.view[idx]; if (!x) return; delete EXM.open[x.k]; exmSxSet(x, '', ''); exmSxRepaint(idx); };
window.exmSxUnit = function(i){ var u = exmUnits()[i]; if (u){ EXM.unit = u.u; exmSxRender(); var b = document.getElementById('sx-body'); if (b && b.scrollIntoView) window.scrollTo(0, 0); } };
window.exmSxWrong = function(){ EXM.wrongOnly = !EXM.wrongOnly; exmSxRender(); };
/* ── 저장(조금 모았다가) ── */
function exmSave(kind){
  var tk = kind === 'sx' ? 't1' : 't2'; if (EXM[tk]) clearTimeout(EXM[tk]);
  EXM[tk] = setTimeout(function(){ EXM[tk] = 0; exmFlush(kind); }, 1200);
}
function exmFlush(kind){
  var s = exmSb(), code = exmCode(); if (!s || !code || window.isTest) return;
  var now = new Date().toISOString(), key = (kind === 'sx' ? 'sx_log_' : 'ox_log_') + code, v = kind === 'sx' ? EXM.sxLog : EXM.oxLog; v.upd = now;
  try { s.from('lumen_store').upsert({ key: key, value: v, updated_at: now }, { onConflict: 'key' }).then(function(){}, function(){}); } catch(e){}
}
/* ── 🔎 개념 O/X ── */
window.exmOxRender = function(){
  var body = document.getElementById('ox-body'); if (!body) return;
  if (!EXM.loaded){ body.innerHTML = '<div class="exm-empty">⏳ 불러오는 중…</div>'; exmLoad().then(function(){ if (EXM.loaded) exmOxRender(); }); return; }
  if (!EXM.ox.length){ body.innerHTML = '<div class="exm-empty">🔎 아직 준비된 개념 점검이 없어요</div>'; return; }
  if (EXM.set) return exmOxPlay();
  var h = '<div class="exm-top"><div class="t">🔎 개념 O/X 점검</div><div class="s">' + (EXM.ox.some(function(x){ return x.book; }) ? '우리 학교 교과서 문제 유형에서 뽑은 문장이에요. ' : '') + '문장 5개가 참인지 거짓인지 골라 보세요. 틀리면 바로 이유가 나와요.</div></div>';
  EXM.ox.forEach(function(s, i){ var l = (EXM.oxLog.sets || {})[s.id];
    h += '<button type="button" class="exm-set" onclick="exmOxStart(' + i + ')"><b>' + exmEsc(s.unit) + '</b><span>' + (l ? '최고 ' + l.best + ' / ' + s.items.length + ' · ' + l.n + '번 해 봄' : '아직 안 해 봤어요') + '</span><i class="' + (l && l.best === s.items.length ? 'full' : '') + '">' + (l ? (l.best === s.items.length ? '💯' : l.best + '/' + s.items.length) : '시작 ›') + '</i></button>'; });
  body.innerHTML = h;
};
window.exmOxStart = function(i){ var s = EXM.ox[i]; if (!s) return; EXM.set = s; EXM.i = 0; EXM.ans = []; exmOxPlay(); window.scrollTo(0, 0); };
function exmOxPlay(){
  var body = document.getElementById('ox-body'), s = EXM.set; if (!body || !s) return;
  if (EXM.i >= s.items.length) return exmOxEnd();
  var it = s.items[EXM.i], a = EXM.ans[EXM.i];
  var h = '<div class="exm-top"><div class="t">' + exmEsc(s.unit) + '</div><div class="s">' + (EXM.i + 1) + ' / ' + s.items.length + '</div><div class="bar"><i style="width:' + Math.round(EXM.i / s.items.length * 100) + '%"></i></div></div>';
  h += '<div class="exm-st">' + exmEsc(it.s) + '</div>';
  if (!a) h += '<div class="exm-ox"><button type="button" class="o" onclick="exmOxPick(true)">○<small>참</small></button><button type="button" class="x" onclick="exmOxPick(false)">×<small>거짓</small></button></div>';
  else {
    h += '<div class="exm-fb ' + (a.ok ? 'ok' : 'no') + '"><b>' + (a.ok ? '⭕ 맞았어요' : '❌ 틀렸어요') + ' — 이 문장은 ' + (it.a ? '참' : '거짓') + '</b><span>' + exmEsc(it.why) + '</span>' + (exmSrc(s, it) ? '<em>' + exmSrc(s, it) + '</em>' : '') + '</div>';
    if (!a.ok) h += '<div class="exm-my"><label for="exm-my">✍️ 왜 ' + (it.a ? '참' : '거짓') + '인지 내 말로 한 줄 써 보기 <small>(선택)</small></label><textarea id="exm-my" rows="2" placeholder="예: 외각의 합은 변의 개수와 상관없이…"></textarea></div>';
    h += '<button type="button" class="exm-next" onclick="exmOxNext()">' + (EXM.i + 1 < s.items.length ? '다음 문장 ›' : '결과 보기 ›') + '</button>';
  }
  h += '<button type="button" class="exm-quit" onclick="exmOxQuit()">그만하고 목록으로</button>';
  body.innerHTML = h;
}
window.exmOxPick = function(v){ var it = EXM.set.items[EXM.i]; EXM.ans[EXM.i] = { p: v, ok: v === it.a, my: '' }; exmOxPlay(); };
window.exmOxNext = function(){ var t = document.getElementById('exm-my'), a = EXM.ans[EXM.i]; if (t && a) a.my = String(t.value || '').trim().slice(0, 300); EXM.i++; exmOxPlay(); window.scrollTo(0, 0); };
window.exmOxQuit = function(){ EXM.set = null; exmOxRender(); };
function exmOxEnd(){
  var body = document.getElementById('ox-body'), s = EXM.set, sc = 0, now = new Date().toISOString();
  EXM.ans.forEach(function(a){ if (a && a.ok) sc++; });
  EXM.oxLog.sets = EXM.oxLog.sets || {}; var l = EXM.oxLog.sets[s.id] || { best: 0, n: 0, wrong: {} };
  l.best = Math.max(l.best || 0, sc); l.n = (l.n || 0) + 1; l.last = sc; l.at = now; l.wrong = l.wrong || {};
  EXM.ans.forEach(function(a, i){ if (a && !a.ok) l.wrong[i] = { my: a.my || ((l.wrong[i] || {}).my || ''), at: now }; else if (a && a.ok && l.wrong[i]) l.wrong[i].fixed = now; });
  EXM.oxLog.sets[s.id] = l; exmSave('ox');
  var h = '<div class="exm-top"><div class="t">' + exmEsc(s.unit) + ' · 결과</div><div class="big">' + sc + '<small> / ' + s.items.length + '</small></div><div class="s">' + (sc === s.items.length ? '💯 다 맞았어요!' : '틀린 문장을 한 번 더 읽어 보세요') + '</div></div>';
  s.items.forEach(function(it, i){ var a = EXM.ans[i] || {};
    h += '<div class="exm-rv ' + (a.ok ? 'ok' : 'no') + '"><b>' + (a.ok ? '⭕' : '❌') + ' ' + exmEsc(it.s) + '</b><span>' + (it.a ? '참' : '거짓') + ' — ' + exmEsc(it.why) + (exmSrc(s, it) ? ' <i>' + exmSrc(s, it) + '</i>' : '') + '</span>' + (a.my ? '<em>내가 쓴 말: ' + exmEsc(a.my) + '</em>' : '') + '</div>'; });
  h += '<button type="button" class="exm-next" onclick="exmOxAgain()">다시 하기</button><button type="button" class="exm-quit" onclick="exmOxQuit()">목록으로</button>';
  body.innerHTML = h; exmHome();
}
window.exmOxAgain = function(){ var i = EXM.ox.indexOf(EXM.set); EXM.set = null; exmOxStart(i < 0 ? 0 : i); };
/* 홈이 보이면 한 번 불러와 띠를 그린다 */
(function tick(){
  if (EXM.loaded || EXM.tries++ > 120) return;
  try { var hm = document.getElementById('screen-home'); if (exmCode() && !window.isTest && hm && hm.classList.contains('active')) exmLoad(); } catch(e){}
  setTimeout(tick, 1000);
})();
