/* ═══════════════════════════════════════════════════════════════════
 * v19-209: 🚑 리커버리 사유 «주 · 숙» — 숙제 미흡도 리커버리로 (원장 2026-12-03 «추천대로 만들어» · 시안 docs/mockup_recovery_hwcheck.html)
 *  ① 명단 이름 앞 체크 두 개: 주 = 주간테스트 미달(지금처럼 점수로 자동) · 숙 = 숙제 미흡(숙제체크 자동). 눌러서 끄고 켠다(손으로 바꾼 값은 rc_state 의 e.why 에).
 *  ② 숙제 미흡 = 최근 수업일 3번 중 2번 이상 종합 < 숙제체크 «미흡 기준»(기본 60%) — 숙제체크 «🚑 후보»와 같은 잣대.
 *     날마다 원장 확인값(lumen_hw) → 없으면 학생앱에서 «제출»한 값(hw_self_) → 둘 다 없고 수업 요일이 지났으면 «미제출» 0%.
 *     결석(lumen_attendance status absent)인 날 · 그 학생 숙제 기록이 처음 생긴 날보다 앞선 날은 세지 않는다. 오늘 아직 기록 없으면 건너뛴다.
 *  ③ 숙만 켜진 학생도 명단 후보로 올라온다(기준 통과 줄 → 후보 줄). 주+숙 둘 다면 🔥 1순위.
 *  ④ 학부모 안내문: 주만 = 지금 글 그대로 · 숙만 = 숙제 리커버리 글 · 둘 다 = 합친 글. 예약 줄 · 끝인사는 지금 글에서 그대로 가져온다.
 *  ⑤ 호출하면 e.rsn 에 사유를 적는다('h' = 숙제만 → 서버 리커버리 학습지 만들기가 건너뛴다 · 원장 결정 «숙제만이면 밀린 숙제 마무리, 학습지 없음»).
 *  ⑥ 학생앱 알림(rc_calls_pub)에 why('t' · 'h' · 'th') 와 숙제 근거를 함께 싣는다 — 학생앱 카드는 다음 판에서 읽는다.
 *  ※ 바탕 함수는 감싸기만 한다. 문자열 연결로만 HTML. 학생 이름은 화면에만.
 * ═══════════════════════════════════════════════════════════════════ */
(function(){
  try {
    var css = document.createElement('style');
    css.textContent = '.rh209-ck{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;margin-right:3px;border-radius:6px;border:1.5px solid #cbd5e1;background:#fff;color:#94a3b8;font-family:inherit;font-size:11px;font-weight:800;line-height:1;cursor:pointer;padding:0;vertical-align:middle}'
      + '.rh209-ck.t.on{background:#ea580c;border-color:#ea580c;color:#fff}.rh209-ck.h.on{background:#7c3aed;border-color:#7c3aed;color:#fff}'
      + '.rh209-ck.man{box-shadow:0 0 0 2px #fde68a}.rh209-ck:focus-visible{outline:2px solid #1d4ed8;outline-offset:1px}'
      + '.rb174-pill.rh209-hw{background:#f5f3ff;color:#6d28d9;border:1px solid #ddd6fe}.rb174-pill.rh209-hw.on{background:#ede9fe;color:#5b21b6;border-color:#a78bfa}';
    (document.head || document.documentElement).appendChild(css);
  } catch(e){}
})();
var RH209 = { at: -1, busy: false };
function rh209Weak(){ try { return hwkWeak(); } catch(e){ return 60; } }
function rh209Iso(d){ var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return z.toISOString().slice(0, 10); }
function rh209Dow(iso){ return ['일', '월', '화', '수', '목', '금', '토'][new Date(iso + 'T00:00:00Z').getUTCDay()]; }
function rh209Md(iso){ try { return hwsMD(iso) + ' ' + rh209Dow(iso); } catch(e){ return iso; } }
function rh209Stu(k){ return (students || []).filter(function(x){ return x && String(x.id || x.name) === String(k); })[0] || null; }

/* 최근 숙제 3번 — [{iso, tot, src:'T'(원장 확인)|'S'(학생 제출)|'N'(미제출), p, c, w}] 최근 것부터 */
function rh209Days(st){
  if (!st) return [];
  var code = st.lumen_rec_code ? String(st.lumen_rec_code) : '', hw = st.lumen_hw || {}, att = st.lumen_attendance || {};
  var self = {}; try { self = (code && HWSF.by[code] && HWSF.by[code].byDate) || {}; } catch(e){ self = {}; }
  var first = '';
  Object.keys(hw).concat(Object.keys(self)).forEach(function(k){ if (/^\d{4}-\d\d-\d\d$/.test(k) && (!first || k < first)) first = k; });
  if (!first) return [];
  var today = rh209Iso(new Date()), base = new Date(today + 'T12:00:00'), out = [];
  for (var i = 0; i <= 70 && out.length < 3; i++) {
    var iso = rh209Iso(new Date(base.getTime() - i * 86400000));
    if (iso < first) break;
    var a = att[iso]; if (a && a.status === 'absent') continue;
    var v = null; try { v = hwcOf(st, iso); } catch(e){ v = null; }
    if (v) { out.push({ iso: iso, tot: hwcTotalFor(st, iso), src: 'T', p: v.p, c: v.c, w: v.w }); continue; }
    var s = null; try { s = code ? hwsOf(code, iso) : null; } catch(e){ s = null; }
    if (s && s.sub) { out.push({ iso: iso, tot: hwsTot(s), src: 'S', p: s.p, c: s.c, w: s.w }); continue; }
    var les = false; try { les = hwsLesson(st, iso); } catch(e){ les = false; }
    if (les && iso < today) out.push({ iso: iso, tot: 0, src: 'N' });
  }
  return out;
}
function rh209Info(st){
  var d = rh209Days(st), wk = rh209Weak();
  var bad = d.filter(function(x){ return x.tot < wk; });
  return { days: d, bad: bad, weak: d.length >= 2 && bad.length >= 2 };
}
/* 사유 — auto(자동) · 손으로 바꾼 값(e.why) · 최종 */
function rh209Flags(k, row, e, info){
  e = e || {};
  var aT = !!(row && row.testHit), aH = !!(info && info.weak), w = e.why || {};
  return { T: (typeof w.t === 'boolean') ? w.t : aT, H: (typeof w.h === 'boolean') ? w.h : aH, aT: aT, aH: aH,
    mT: typeof w.t === 'boolean', mH: typeof w.h === 'boolean' };
}
function rh209Row(k){ try { return rcRows().filter(function(x){ return String(x.stKey) === String(k); })[0] || null; } catch(e){ return null; } }
/* 서버 학습지 만들기용 사유: 'h' = 숙제만(시험·단원 사유 없음) */
function rh209Rsn(f, row){
  var unit = !!(row && ((row.unitHits && row.unitHits.length) || (row.carryHits && row.carryHits.length)));
  if (f.T && f.H) return 'th';
  if (f.T) return 't';
  if (f.H) return unit ? 'hu' : 'h';
  return unit ? 'u' : '';
}
function rh209Stamp(k){
  var wk = rcWeekKey(), W = RC.state.calls[wk] = RC.state.calls[wk] || {}, e = W[k]; if (!e) return;
  var row = rh209Row(k), f = rh209Flags(k, row, e, rh209Info(rh209Stu(k)));
  e.rsn = rh209Rsn(f, row);
}

/* ── 체크 누르기 ── */
window.rh209Tog = function(k, kind){
  var wk = rcWeekKey(), W = RC.state.calls[wk] = RC.state.calls[wk] || {}, e = W[k] = W[k] || {};
  var row = rh209Row(k), f = rh209Flags(k, row, e, rh209Info(rh209Stu(k)));
  var cur = kind === 't' ? f.T : f.H, auto = kind === 't' ? f.aT : f.aH;
  e.why = e.why || {};
  if (!cur === auto) delete e.why[kind]; else e.why[kind] = !cur;
  if (!Object.keys(e.why).length) delete e.why;
  rh209Stamp(k);
  rcSaveState(); render();
};
/* 호출 켤 때 — 숙제만 학생은 스냅샷이 없으니 이름·반을 적어 두고, 사유를 남긴다 */
if (typeof window.rcToggleCall === 'function') window.rcToggleCall = (function(orig){ return function(k){
  orig.apply(this, arguments);
  try {
    var wk = rcWeekKey(), e = (RC.state.calls[wk] || {})[k];
    if (e && e.on) {
      if (!e.snap) { var st = rh209Stu(k); if (st) e.snap = { name: st.name, group: st.group || '', grade: st.grade || '', score: null, rx: [], units: [] }; }
      rh209Stamp(k); rcSaveState();
    }
  } catch(err){}
}; })(window.rcToggleCall);

/* ── 명단: 숙제 미흡이면 «기준 통과» 줄을 후보로 ── */
if (typeof rb174List === 'function') rb174List = (function(orig){ return function(wk){
  var out = orig.apply(this, arguments);
  out.forEach(function(x){
    var st = x.st || rh209Stu(x.k);
    x.hwi = rh209Info(st);
    x.rf = rh209Flags(x.k, x.row, x.e, x.hwi);
    if ((x.rf.H || x.rf.T) && x.pass) { x.pass = false; x.pri = 2; }
    if (x.rf.T && x.rf.H) x.pri = 0;
    else if (x.rf.H && !x.row) x.pri = Math.min(x.pri == null ? 2 : x.pri, 2);
  });
  return out;
}; })(rb174List);
if (typeof rb174Why === 'function') rb174Why = (function(orig){ return function(x, full){
  var h = orig.apply(this, arguments);
  var I = x && x.hwi; if (!I || !I.days.length) return h;
  var wk = rh209Weak();
  var tip = '최근 숙제 ' + I.days.length + '번 (미흡 기준 ' + wk + '% 미만이 2번 이상이면 «숙»)\n' + I.days.map(function(d){
    return rh209Md(d.iso) + ' ' + d.tot + '% · ' + (d.src === 'T' ? '원장 확인' : (d.src === 'S' ? '학생 체크' : '미제출'));
  }).join('\n');
  var txt = '숙제 ' + I.days.map(function(d){ return d.src === 'N' ? '✗' : d.tot; }).join('·') + '%';
  if (x.pri === 0 && x.rf && x.rf.T && x.rf.H && h.indexOf('🔥') < 0) h = rb174Pill('fire', '🔥', '주간테스트 + 숙제 둘 다 — 1순위') + h;
  return h + rb174Pill('rh209-hw' + (I.weak ? ' on' : ''), rb174Q(txt), tip);
}; })(rb174Why);
if (typeof rb174Row === 'function') rb174Row = (function(orig){ return function(x, dt){
  var h = orig.apply(this, arguments);
  if (!x) return h;
  var f = x.rf || { T: false, H: false }, kq = rb174Q(rb174K(x.k));
  var ck = '<button type="button" class="rh209-ck t' + (f.T ? ' on' : '') + (f.mT ? ' man' : '') + '" aria-pressed="' + (f.T ? 'true' : 'false') + '" data-rh209="t" title="주간테스트 미달' + (f.mT ? ' (손으로 바꿈)' : ' (자동)') + ' — 누르면 바꾸기" onclick="event.stopPropagation();rh209Tog(\'' + kq + '\',\'t\')">주</button>'
    + '<button type="button" class="rh209-ck h' + (f.H ? ' on' : '') + (f.mH ? ' man' : '') + '" aria-pressed="' + (f.H ? 'true' : 'false') + '" data-rh209="h" title="숙제 미흡' + (f.mH ? ' (손으로 바꿈)' : ' (자동)') + ' — 누르면 바꾸기" onclick="event.stopPropagation();rh209Tog(\'' + kq + '\',\'h\')">숙</button>';
  return h.replace('<td class="rb174-nm">', '<td class="rb174-nm">' + ck);
}; })(rb174Row);

/* ── 학부모 안내문 ── */
function rh209Cnt(n){ return ['', '한 번은', '두 번은', '세 번은'][n] || (n + '번은'); }
function rh209Num(n){ return ['', '한', '두', '세'][n] || String(n); }
/* 빠진 단계 문장 — fin: 'mid'(…있어) · 'end'(…있었습니다) */
function rh209Miss(I, fin){
  var wk = rh209Weak(), N = 0, P = 0, CW = 0;
  I.bad.forEach(function(d){ if (d.src === 'N') N++; else if ((Number(d.p) || 0) < wk) P++; else CW++; });
  var parts = [];
  if (N) parts.push([N, '숙제를 내지 않았고', '숙제를 내지 않아', '숙제를 내지 않았습니다']);
  if (P) parts.push([P, '풀이를 끝내지 못했고', '풀이를 끝내지 못해', '풀이를 끝내지 못했습니다']);
  if (CW) parts.push([CW, '채점과 오답 정리가 빠져 있었고', '채점과 오답 정리가 빠져 있어', '채점과 오답 정리가 빠져 있었습니다']);
  return parts.map(function(p, i){ return rh209Cnt(p[0]) + ' ' + (i < parts.length - 1 ? p[1] : (fin === 'end' ? p[3] : p[2])); }).join(', ');
}
if (typeof r145Text === 'function') r145Text = (function(orig){ return function(c){
  var base = orig.apply(this, arguments);
  try {
    var st = rh209Stu(c.k), I = rh209Info(st), f = rh209Flags(c.k, c.row, c.e, I);
    if (!f.H || !I.days.length) return base;
    var L = base.split('\n'), bi = -1;
    for (var i = 0; i < L.length; i++) if (/^네이버 예약/.test(L[i])) { bi = i; break; }
    var head = (typeof R145_NICK !== 'undefined' && R145_NICK) ? L.slice(0, 3) : L.slice(0, 1);
    var tail = bi >= 0 ? L.slice(bi) : L.slice(-1);
    var p = r145Parts(c), body = [];
    var dates = I.days.slice().reverse().map(function(d){ return rh209Md(d.iso); }).join(' · ');
    var nn = rh209Num(I.days.length);
    if (!f.T) {
      body.push('최근 ' + nn + ' 번의 숙제(' + dates + ') 중 ' + rh209Miss(I, 'mid') + ' ' + p.when + ' 숙제 리커버리를 하려고 합니다.');
      body.push('학원에서 밀린 채점과 오답 정리를 함께 마무리하고, 다음 숙제부터 혼자 끝낼 수 있도록 순서를 다시 잡아 주겠습니다.');
    } else {
      var t = p.test;
      body.push(t ? ('이번 주 ' + (t.kind || '주간테스트') + (t.md ? '(' + t.md + ')' : '') + '에서 ' + (t.detail ? t.detail + '을 맞혀 ' : '') + t.score + '점이 나왔습니다.') : '최근 학습 점검에서 보완이 필요한 단원이 있었습니다.');
      body.push('최근 숙제도 ' + nn + ' 번 중 ' + rh209Miss(I, 'end'));
      body.push('숙제에서 놓친 부분이 시험으로 이어진 것으로 보여 ' + p.when + ' 리커버리 보충수업에서 두 가지를 함께 잡으려고 합니다.');
      body.push('보충 내용: 밀린 숙제 마무리' + (p.rx ? ' + ' + p.rx : '') + '.');
    }
    return head.concat(body, tail).join('\n');
  } catch(e){ return base; }
}; })(r145Text);

/* ── 학생앱 알림 — 사유와 숙제 근거를 함께 ── */
window.rcPublishCalls = async function(){
  var list = rcConfirmed().filter(function(c){ return !(c.e && c.e.done) && !(c.e && c.e.noshow); });
  if (!list.length) { alert('발행할 확정 학생이 없습니다.'); return; }
  var wk = rcWeekKey(), dt = rcRecDate(wk), items = {}, noCode = [];
  list.forEach(function(c){
    var st = rh209Stu(c.k), code = st && (st.lumen_rec_code || st.code);
    if (!code) { noCode.push(c.name); return; }
    var units = (c.e && c.e.snap && c.e.snap.units) ? c.e.snap.units.map(function(u){ return u.n; }).slice(0, 3) : [];
    var I = rh209Info(st), f = rh209Flags(c.k, c.row, c.e, I);
    var it = { name: c.name, slot: (c.e && c.e.slot) || '', units: units, why: (f.T ? 't' : '') + (f.H ? 'h' : '') };
    if (f.H) it.hw = I.days.slice().reverse().map(function(d){ return { d: d.iso, t: d.tot, s: d.src }; });
    if (f.T && c.row && c.row.testHit) it.test = { score: c.row.testHit.score, date: c.row.testHit.date };
    items[String(code)] = it;
  });
  if (!Object.keys(items).length) { alert('학생 코드가 있는 확정 학생이 없습니다.'); return; }
  try {
    await supaSetItem('rc_calls_pub', { week: wk, date: dt, updated: new Date().toISOString(), items: items });
    plToast('📣 학생앱에 ' + Object.keys(items).length + '명 알림 발행' + (noCode.length ? ' (코드 없음 제외: ' + noCode.join(', ') + ')' : ''));
  } catch(e){ alert('발행 실패: ' + e.message); }
};

/* ── 리커버리 화면을 열면 학생앱 숙제 체크(hw_self_)도 읽는다 — 새로 읽혔을 때만 다시 그린다 ── */
if (typeof rRecovery === 'function') rRecovery = (function(orig){ return function(){
  try {
    if (typeof hwsLoad === 'function' && !RH209.busy) {
      RH209.busy = true;
      hwsLoad(false).then(function(){
        RH209.busy = false;
        var at = (typeof HWSF !== 'undefined' && HWSF) ? HWSF.at : 0;
        if (at !== RH209.at) { RH209.at = at; if (VIEW === 'recovery') render(); }
      }, function(){ RH209.busy = false; });
    }
  } catch(e){ RH209.busy = false; }
  return orig.apply(this, arguments);
}; })(rRecovery);
