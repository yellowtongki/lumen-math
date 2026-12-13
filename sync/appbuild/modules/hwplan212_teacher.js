/* ═══════════════════════════════════════════════════════════════════
 * v19-212: 📅 과제 계획 — 학생별로 문제집·범위를 고르면 날짜별 과제와 «언제 끝나는지»를 계산한다
 *   원장 2026-12-10 「학생별로 문제집을 택하고 하루에 몇문제를 풀면 이문제집이 끝나는지를 학원,학생앱에 보여주는 기능」
 *   · 체크 = 학생이 직접 + 매쓰플랫 채점 자동(둘 다) · 다시 나누기 = 원장이 누를 때만 · 계획은 원장만 정한다
 *   메뉴 「🗓️ 수업·출결」 › 📅 과제 계획 (VIEW='hwplan')
 *   책 번호표   lumen_store bank_marks_<책> (번호·쪽·표시) · bank_examples_<책> (개념원리 필수·발전) — 맥미니 문항 DB 세션이 올린다
 *   계획        lumen_store hwplan_<학생코드>  {start,end,off,cap,show,books[],days{날짜:[{k,t,n,x,q,e}]}}  ← 학생앱이 읽는다
 *   학생 체크   lumen_store hwplan_done_<학생코드> {날짜:{책:1}}  ← 학생앱이 쓴다(학원앱은 읽기만)
 *   채점        mf_answer_records (학생코드 + book_id + number) — O/X 가 있으면 푼 것으로 본다
 *   화면이 서버에서 바로 읽고 「💾 저장」 때만 쓴다(이 기기 사본 없음). 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var HWP = { list: null, busy: false, code: '', plan: null, done: {}, solved: {}, books: {}, dirty: false, msg: '', all: false, redo: null, loading: false };
function hwpSb(){ try { return (typeof plSb === 'function') ? plSb() : getSupaClient(); } catch(e){ return null; } }
function hwpE(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function hwpYmd(d){ return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function hwpDate(s){ var a = String(s).split('-'); return new Date(+a[0], +a[1] - 1, +a[2]); }
function hwpAdd(s, n){ var d = hwpDate(s); d.setDate(d.getDate() + n); return hwpYmd(d); }
function hwpToday(){ return hwpYmd(new Date()); }
function hwpMd(s){ var d = hwpDate(s); return (d.getMonth() + 1) + '/' + d.getDate() + ' (' + '일월화수목금토'.charAt(d.getDay()) + ')'; }
function hwpActive(){ return (students || []).filter(function(s){ return s && !s.withdrawn && s.lumen_rec_code; }).sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'ko'); }); }
function hwpName(code){ var s = (students || []).filter(function(x){ return x && x.lumen_rec_code === code; })[0]; return s ? s.name : code; }
function hwpVal(v){ if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } } return v; }
/* ── 날짜 목록 (쉬는 요일 빼고) ── */
function hwpDays(a, b, off){ var out = [], d = a, g = 0; off = off || []; while (d <= b && g++ < 800){ if (off.indexOf(hwpDate(d).getDay()) < 0) out.push(d); d = hwpAdd(d, 1); } return out; }
/* ── 책 한 권의 문항 목록 (쪽 순서 · 개념원리는 필수·발전이 같은 쪽의 확인체크 앞) ── */
function hwpIsMarple(bk){ return bk && bk.cols && bk.cols.indexOf('단계') >= 0; }
function hwpBase(title){ return /개념원리/.test(String(title)) ? '확인체크' : '그 밖 문제'; }
function hwpCats(key){
  var bk = HWP.books[key]; if (!bk) return [];
  if (hwpIsMarple(bk)) return ['BASIC', 'NORMAL', 'TOUGH', '대표유형', '왕중요'];
  var seen = {}, out = [];
  (bk.ex || []).forEach(function(x){ if (!seen[x[1]]){ seen[x[1]] = 1; out.push(x[1]); } });
  var base = hwpBase(bk.title), order = [base, '대표문제', 'STEP1', 'STEP2', '실력 UP'];
  bk.rows.forEach(function(r){ var t = r[4] || base; if (!seen[t]){ seen[t] = 1; out.push(t); } });
  return out.sort(function(a, b){ var i = order.indexOf(a), j = order.indexOf(b); var ea = ['필수', '발전', '특강'].indexOf(a), eb = ['필수', '발전', '특강'].indexOf(b); return (ea >= 0 ? ea : 10 + (i < 0 ? 9 : i)) - (eb >= 0 ? eb : 10 + (j < 0 ? 9 : j)); });
}
function hwpCount(key, cat){
  var bk = HWP.books[key]; if (!bk) return 0;
  if (hwpIsMarple(bk)) return bk.rows.filter(function(r){ return r[3] === cat || (cat === '대표유형' && r[4]) || (cat === '왕중요' && r[5]); }).length;
  var base = hwpBase(bk.title); return bk.rows.filter(function(r){ return (r[4] || base) === cat; }).length + (bk.ex || []).filter(function(x){ return x[1] === cat; }).length;
}
function hwpItems(b){
  if (b.manual){ var o = []; for (var i = +b.lo || 1; i <= (+b.hi || 0); i++) o.push({ n: i, p: null }); return o; }
  var bk = HWP.books[b.key]; if (!bk) return [];
  var cats = b.cats || [], from = +b.from || 0, out = [], last = 1, firstPage = null;
  var rows = bk.rows.slice().sort(function(x, y){ return (+x[0]) - (+y[0]); });
  rows.forEach(function(r){ if (r[1] == null) r[1] = last; last = r[1]; });
  if (hwpIsMarple(bk)){
    rows.forEach(function(r){ var n = +r[0]; if (n < from) return; if (cats.indexOf(r[3]) >= 0 || (r[4] && cats.indexOf('대표유형') >= 0) || (r[5] && cats.indexOf('왕중요') >= 0)) out.push({ n: n, p: r[1] }); });
    return out;
  }
  var base = hwpBase(bk.title), mix = [];
  rows.forEach(function(r, i){ var n = +r[0]; if (n < from) return; if (firstPage == null) firstPage = r[1]; if (cats.indexOf(r[4] || base) >= 0) mix.push({ n: n, p: r[1], o: 1, i: i }); });
  (bk.ex || []).forEach(function(x, i){ if (cats.indexOf(x[1]) < 0) return; if (from > 1 && firstPage != null && x[3] < firstPage) return; mix.push({ ex: x[1] + ' ' + String(x[2]).replace('특강', '').replace(/^\s+/, ''), k: x[1], no: String(x[2]).replace('특강', '').replace(/^\s+/, ''), p: x[3], o: 0, i: i }); });
  mix.sort(function(a, b){ return (a.p - b.p) || (a.o - b.o) || (a.i - b.i); });
  return mix;
}
/* ── 하루치 묶음을 글로 ── */
function hwpText(b, it, whole){
  if (!it.length) return '';
  var nums = it.filter(function(x){ return x.n != null; }), exs = it.filter(function(x){ return x.ex; }), parts = [];
  var p0 = it[0].p, p1 = it[it.length - 1].p;
  if (p0 != null && !hwpIsMarple(HWP.books[b.key])) parts.push(p0 === p1 ? 'p.' + p0 : 'p.' + p0 + '~' + p1);
  if (exs.length){ var g = []; exs.forEach(function(x){ if (g.length && g[g.length - 1][0] === x.k) g[g.length - 1][2] = x.no; else g.push([x.k, x.no, x.no]); }); parts.push(g.map(function(x){ return x[0] + ' ' + (x[1] === x[2] ? x[1] : x[1] + '~' + x[2]); }).join(' · ')); }
  if (nums.length){
    var a = nums[0].n, z = nums[nums.length - 1].n;
    /* 책의 그 사이 문항을 전부 골랐으면 범위로, 아니면(표시된 것만) 적으면 번호를 다 적고 많으면 범위 + 안내. whole = 책 전체 번호의 차례 */
    var gap = (whole && whole[a] != null && whole[z] != null) ? (whole[z] - whole[a] + 1) !== nums.length : (z - a + 1) !== nums.length;
    if (!gap) parts.push(a === z ? a + '번' : a + '~' + z + '번');
    else if (nums.length <= 10) parts.push(nums.map(function(x){ return x.n; }).join(' · ') + '번');
    else parts.push(a + '~' + z + '번 중 표시된 ' + nums.length + '문제');
  }
  return parts.join(' · ');
}
function hwpShort(t){ return String(t).replace(/\s*-\s*/, ' ').replace('공통수학', '공수'); }
/* ── 한 권을 날짜에 깔기: fu(앞 구간 끝 날)까지 하루 fn, 나머지는 고르게 ── */
function hwpSpread(b, items, ds){
  var out = {}, i = 0, rest = ds;
  if (b.fu && +b.fn > 0){ var front = ds.filter(function(d){ return d <= b.fu; }); rest = ds.filter(function(d){ return d > b.fu; }); front.forEach(function(d){ out[d] = items.slice(i, i + (+b.fn)); i += +b.fn; }); if (!rest.length && i < items.length && front.length){ /* 뒤 구간이 없으면 남은 것을 마지막 날에 */ out[front[front.length - 1]] = out[front[front.length - 1]].concat(items.slice(i)); i = items.length; } }
  var left = items.slice(i), acc = 0, cum = 0;
  rest.forEach(function(d){ acc += left.length / rest.length; var q = Math.round(acc) - cum; out[d] = left.slice(cum, cum + q); cum += q; });
  return out;
}
/* ── 계획 전체 계산. fromDay 가 있으면 그날부터만 다시 깔고(남은 문항), 앞 날짜는 그대로 둔다 ── */
function hwpBuild(plan, fromDay){
  var days = {}, k;
  if (fromDay){ for (k in (plan.days || {})) if (k < fromDay) days[k] = plan.days[k]; }
  (plan.books || []).forEach(function(b){
    var items = hwpItems(b), whole = null, bk0 = HWP.books[b.key]; if (bk0 && !b.manual){ whole = {}; bk0.rows.map(function(r){ return +r[0]; }).sort(function(x, y){ return x - y; }).forEach(function(n, i){ whole[n] = i; }); }
    var s = b.s || plan.start, e = b.e || plan.end; if (s < plan.start) s = plan.start;
    if (fromDay){ items = hwpLeft(plan, b, items, fromDay); if (s < fromDay) s = fromDay; }
    var sp = hwpSpread(b, items, hwpDays(s, e, plan.off));
    for (var d in sp){ var it = sp[d]; if (!it.length) continue; (days[d] = days[d] || []).push({ k: b.key, t: hwpShort(b.title), n: it.length, x: hwpText(b, it, whole), q: it.filter(function(x){ return x.n != null; }).map(function(x){ return x.n; }), e: it.filter(function(x){ return x.ex; }).length }); }
  });
  plan.days = days; return plan;
}
/* ── 푼 것 판단: 번호 문항 = 매쓰플랫 채점(O/X) · 학생이 그날 칸을 체크했으면 그날 것 전부 ── */
function hwpBid(key){ var m = String(key).match(/^mf(\d+)$/); return m ? m[1] : ''; }
function hwpEntryLeft(d, en){
  if ((HWP.done[d] || {})[en.k]) return 0;
  var sv = HWP.solved[hwpBid(en.k)] || {}, left = (en.q || []).filter(function(n){ return !sv[n]; }).length;
  /* 필수·발전(번호 없는 것)은 매쓰플랫에 없다 → 같은 날 번호 문항을 다 풀었으면 함께 한 것으로 본다 */
  return left + ((en.e && (left > 0 || !(en.q || []).length)) ? en.e : 0);
}
function hwpLeft(plan, b, items, fromDay){
  var sv = HWP.solved[hwpBid(b.key)] || {}, gone = {}, exGone = 0, d;
  for (d in (plan.days || {})){ if (d >= fromDay) continue; (plan.days[d] || []).forEach(function(en){ if (en.k !== b.key) return; var all = !!(HWP.done[d] || {})[en.k]; if (all) (en.q || []).forEach(function(n){ gone[n] = 1; }); if (en.e && hwpEntryLeft(d, en) === 0) exGone += en.e; else if (en.e && all) exGone += en.e; }); }
  var exSeen = 0;
  return items.filter(function(x){ if (x.n != null) return !sv[x.n] && !gone[x.n]; exSeen++; return exSeen > exGone; });
}
function hwpBehind(plan){ var t = hwpToday(), sum = 0, by = {}, d; for (d in (plan.days || {})){ if (d >= t || (plan.redoAt && d < plan.redoAt)) continue;   /* 다시 나눈 날 앞의 것은 이미 뒤로 옮겼다 */
    plan.days[d].forEach(function(en){ var l = hwpEntryLeft(d, en); if (l){ sum += l; by[en.t] = (by[en.t] || 0) + l; } }); } return { n: sum, by: by }; }
function hwpTot(plan, d){ return ((plan.days || {})[d] || []).reduce(function(a, en){ return a + en.n; }, 0); }
/* ── 하루 한도로 풀면 언제 끝나나 ── */
function hwpCapEnd(plan, cap){
  var t = hwpToday(), d0 = plan.start > t ? plan.start : t, back = hwpBehind(plan).n, d = d0, last = d0, g = 0, keys = Object.keys(plan.days || {}).sort(), endKey = keys.length ? keys[keys.length - 1] : plan.end;
  while (g++ < 1500){ if ((plan.off || []).indexOf(hwpDate(d).getDay()) < 0 || hwpTot(plan, d)){ back += hwpTot(plan, d); var doit = Math.min(cap, back); if (doit > 0) last = d; back -= doit; } if (d >= endKey && back <= 0) break; d = hwpAdd(d, 1); }
  return last;
}
/* ── 읽기 ── */
window.hwpKick = function(force){
  var sb = hwpSb(); if (!sb || HWP.busy) return; if (HWP.list && !force) return; HWP.busy = true;
  sb.from('lumen_store').select('key,title:value->>교재').like('key', 'bank_marks_%').then(function(r){
    HWP.list = ((r && r.data) || []).map(function(x){ return { key: String(x.key).replace('bank_marks_', ''), title: x.title || x.key }; }).sort(function(a, b){ return a.title.localeCompare(b.title, 'ko'); });
    HWP.busy = false; if (VIEW === 'hwplan') render();
  }, function(){ HWP.busy = false; HWP.list = []; if (VIEW === 'hwplan') render(); });
};
function hwpLoadBooks(keys, cb){
  var sb = hwpSb(), need = keys.filter(function(k){ return k && !HWP.books[k] && /^mf\d+$/.test(k); }); if (!need.length || !sb) return cb();
  var names = []; need.forEach(function(k){ names.push('bank_marks_' + k); names.push('bank_examples_' + k); });
  sb.from('lumen_store').select('key,value').in('key', names).then(function(r){
    ((r && r.data) || []).forEach(function(row){ var v = hwpVal(row.value); if (!v) return; var k = String(row.key).replace(/^bank_(marks|examples)_/, ''); var bk = HWP.books[k] = HWP.books[k] || { rows: [], ex: [], cols: [], title: v['교재'] || k };
      if (/^bank_marks_/.test(row.key)){ bk.rows = v['줄'] || []; bk.cols = v['열'] || []; bk.title = v['교재'] || bk.title; } else bk.ex = v['줄'] || []; });
    cb();
  }, function(){ cb(); });
}
function hwpLoadSolved(code, keys, cb){
  var sb = hwpSb(), bids = keys.map(hwpBid).filter(Boolean); HWP.solved = {}; if (!sb || !bids.length) return cb();
  var off = 0; (function page(){
    sb.from('mf_answer_records').select('book_id,number,result').eq('lumen_rec_code', code).in('book_id', bids).range(off, off + 999).then(function(r){
      var rows = (r && r.data) || []; rows.forEach(function(x){ if (x.result !== 'O' && x.result !== 'X') return; var n = parseInt(x.number, 10); if (!n) return; (HWP.solved[x.book_id] = HWP.solved[x.book_id] || {})[n] = x.result; });
      if (rows.length === 1000 && off < 20000){ off += 1000; page(); } else cb();
    }, function(){ cb(); });
  })();
}
window.hwpPick = function(code){
  HWP.code = code; HWP.plan = null; HWP.done = {}; HWP.solved = {}; HWP.dirty = false; HWP.redo = null; HWP.msg = ''; if (!code){ render(); return; }
  var sb = hwpSb(); if (!sb) return; HWP.loading = true; render();
  sb.from('lumen_store').select('key,value').in('key', ['hwplan_' + code, 'hwplan_done_' + code]).then(function(r){
    var plan = null, done = {};
    ((r && r.data) || []).forEach(function(row){ var v = hwpVal(row.value); if (!v) return; if (row.key === 'hwplan_' + code) plan = v; else done = v; });
    if (!plan){ var t = hwpToday(); plan = { v: 1, code: code, start: t, end: hwpAdd(t, 59), off: [], cap: 40, show: true, books: [], days: {} }; }
    plan.books = plan.books || []; plan.off = plan.off || []; plan.days = plan.days || {};
    HWP.done = done || {};
    var keys = plan.books.map(function(b){ return b.key; });
    hwpLoadBooks(keys, function(){ hwpLoadSolved(code, keys, function(){ if (HWP.code !== code) return; HWP.plan = plan; HWP.loading = false; if (VIEW === 'hwplan') render(); }); });
  }, function(){ HWP.loading = false; HWP.msg = '⚠️ 읽지 못했어요 — 다시 골라 주세요'; render(); });
};
/* ── 고치기 (모두 «처음부터 다시 계산» — 밀린 문제는 «다시 나누기»를 눌러야만 옮겨진다) ── */
function hwpRecalc(){ delete HWP.plan.redoAt; hwpBuild(HWP.plan, null); HWP.dirty = true; HWP.redo = null; render(); }
window.hwpSet = function(f, v){ var p = HWP.plan; if (!p) return; if (f === 'cap'){ p.cap = +v || 40; HWP.dirty = true; var el = document.getElementById('hwp-cap'); if (el) el.innerHTML = hwpCapHtml(); return; } if (f === 'show'){ p.show = !p.show; HWP.dirty = true; render(); return; } if ((f === 'start' || f === 'end') && !/^\d{4}-\d\d-\d\d$/.test(v)) return; p[f] = v; if (p.end < p.start) p.end = p.start; hwpRecalc(); };
window.hwpOff = function(w){ var p = HWP.plan, i = p.off.indexOf(w); if (i >= 0) p.off.splice(i, 1); else p.off.push(w); hwpRecalc(); };
window.hwpAddBook = function(key){
  if (!key) return; var p = HWP.plan;
  if (key === '__manual'){ var t = prompt('책 이름 (번호표가 없는 책 — 몇 번부터 몇 번까지만 계산해요)'); if (!t) return; var lo = parseInt(prompt('시작 번호', '1'), 10), hi = parseInt(prompt('끝 번호', '100'), 10); if (!lo || !hi || hi < lo) return; p.books.push({ key: 'x' + Date.now(), title: t, manual: true, lo: lo, hi: hi }); hwpRecalc(); return; }
  if (p.books.some(function(b){ return b.key === key; })){ alert('이미 들어 있는 책이에요.'); return; }
  hwpLoadBooks([key], function(){ var bk = HWP.books[key]; if (!bk){ alert('이 책의 번호표를 읽지 못했어요.'); return; } var cats = hwpCats(key), def = hwpIsMarple(bk) ? ['TOUGH', '대표유형', '왕중요'] : cats.filter(function(c){ return ['STEP1', 'STEP2', '실력 UP'].indexOf(c) < 0; });
    p.books.push({ key: key, title: bk.title, cats: def, from: 1 }); hwpLoadSolved(HWP.code, p.books.map(function(b){ return b.key; }), function(){ hwpRecalc(); }); });
};
window.hwpDel = function(i){ if (!confirm('이 책을 계획에서 뺄까요?')) return; HWP.plan.books.splice(i, 1); hwpRecalc(); };
window.hwpCat = function(i, c){ var b = HWP.plan.books[i], j = b.cats.indexOf(c); if (j >= 0) b.cats.splice(j, 1); else b.cats.push(c); hwpRecalc(); };
window.hwpBk = function(i, f, v){ var b = HWP.plan.books[i]; if (f === 'from' || f === 'fn' || f === 'lo' || f === 'hi') v = parseInt(v, 10) || 0; if ((f === 's' || f === 'e' || f === 'fu') && v && !/^\d{4}-\d\d-\d\d$/.test(v)) return; if (v === '' || v === 0 && f !== 'from') delete b[f]; else b[f] = v; hwpRecalc(); };
window.hwpAll = function(){ HWP.all = !HWP.all; render(); };
/* ── 다시 나누기: 먼저 결과를 보여 주고, 「이대로 나누기」를 눌러야 바뀐다 ── */
function hwpNext7(plan){ var t = hwpToday(), s = 0, c = 0; for (var i = 0; i < 7; i++){ var d = hwpAdd(t, i); if (d > plan.end) break; s += hwpTot(plan, d); c++; } return c ? s / c : 0; }
window.hwpRedo = function(){
  var p = HWP.plan, t = hwpToday(); if (t > p.end){ alert('끝나는 날이 지났어요. 끝나는 날을 먼저 늦춰 주세요.'); return; }
  var copy = JSON.parse(JSON.stringify(p)); hwpBuild(copy, t < p.start ? p.start : t);
  HWP.redo = { plan: copy, before: hwpNext7(p), after: hwpNext7(copy), behind: hwpBehind(p).n }; render();
};
window.hwpRedoOk = function(ok){ if (ok && HWP.redo){ HWP.plan = HWP.redo.plan; HWP.plan.redoAt = hwpToday(); HWP.redo = null; hwpSave(); return; } HWP.redo = null; render(); };
/* ── 저장 (= 학생앱에 반영) ── */
window.hwpSave = function(){
  var sb = hwpSb(), p = HWP.plan; if (!sb || !p) return; p.at = new Date().toISOString(); p.code = HWP.code;
  sb.from('lumen_store').upsert({ key: 'hwplan_' + HWP.code, value: p, updated_at: p.at }, { onConflict: 'key' }).then(function(r){
    if (r && r.error) HWP.msg = '⚠️ 저장 실패 — 다시 눌러 주세요'; else { HWP.msg = p.show ? '✅ 저장했어요 — 학생앱에 보여요' : '✅ 저장했어요 (학생앱에는 숨김)'; HWP.dirty = false; }
    if (VIEW === 'hwplan') render(); setTimeout(function(){ if (HWP.msg){ HWP.msg = ''; if (VIEW === 'hwplan') render(); } }, 3500);
  }, function(){ HWP.msg = '⚠️ 저장 실패 — 다시 눌러 주세요'; if (VIEW === 'hwplan') render(); });
};
/* ── 인쇄 (A4 가로) ── */
window.hwpPrint = function(){
  var p = HWP.plan, keys = Object.keys(p.days).sort(), bk = p.books, w = window.open('', '_blank'); if (!w){ alert('팝업이 막혀 있어요. 팝업을 허용해 주세요.'); return; }
  var h = '<!doctype html><meta charset="utf-8"><title>' + hwpE(hwpName(HWP.code)) + ' 과제표</title><style>@page{size:A4 landscape;margin:9mm}body{font:9pt/1.35 "Noto Sans KR",sans-serif;color:#111}h1{font-size:15pt;margin:0 0 4px}p{margin:0 0 6px;color:#555;font-size:8.5pt}table{width:100%;border-collapse:collapse}th,td{border:1px solid #cfd4de;padding:3px 5px;text-align:center}th{background:#eef1f6;font-size:8.5pt}td.x{text-align:left;font-size:8.5pt}td.n{font-weight:800;font-size:11pt;width:2.4em}td.s{font-weight:800;font-size:11pt;background:#f0f0f0}tr{break-inside:avoid}</style>'
    + '<h1>' + hwpE(hwpName(HWP.code)) + ' 과제표 <span style="font-size:10pt;color:#555">— ' + hwpMd(p.start) + ' ~ ' + hwpMd(p.end) + '</span></h1><p>다 하면 ☐에 ✓ · 틀린 문제는 아하노트</p><table><tr><th>날짜</th>' + bk.map(function(b){ return '<th colspan="3">' + hwpE(hwpShort(b.title)) + '</th>'; }).join('') + '<th>합계</th></tr>';
  keys.forEach(function(d){ var row = p.days[d], t = 0; h += '<tr><td style="white-space:nowrap">' + hwpMd(d) + '</td>' + bk.map(function(b){ var en = row.filter(function(x){ return x.k === b.key; })[0]; if (!en) return '<td class="x" style="color:#bbb">—</td><td class="n"></td><td></td>'; t += en.n; return '<td class="x">' + hwpE(en.x) + '</td><td class="n">' + en.n + '</td><td>☐</td>'; }).join('') + '<td class="s">' + t + '</td></tr>'; });
  w.document.write(h + '</table><script>setTimeout(function(){window.print()},300)<\/script>'); w.document.close();
};
/* ── 화면 ── */
var HWP_CSS = '<style>.hwp{padding:14px;display:flex;flex-direction:column;gap:12px;max-width:1180px}.hwp-card{background:#fff;border:1.5px solid #e8edf5;border-radius:14px;padding:14px}.hwp-card h3{margin:0 0 8px;font-size:14.5px;font-weight:900;color:#0d2240;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.hwp-card h3 small{font-size:11.5px;color:#94a3b8;font-weight:700}'
  + '.hwp select,.hwp input[type=date],.hwp input[type=number]{border:1.5px solid #e2e8f0;border-radius:8px;padding:6px 8px;font-size:13px;font-family:inherit;box-sizing:border-box}.hwp input[type=number]{width:74px}.hwp-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px;font-weight:700;color:#475569}'
  + '.hwp-chip{border:1.5px solid #cbd5e1;border-radius:99px;padding:4px 11px;font-size:12px;font-weight:800;cursor:pointer;background:#fff;color:#64748b;font-family:inherit}.hwp-chip.on{border-color:#1d6fe8;background:#1d6fe8;color:#fff}.hwp-chip small{font-weight:700;opacity:.8}'
  + '.hwp-btn{border:1.5px solid #e2e8f0;background:#f8fafc;border-radius:9px;padding:8px 13px;font-size:12.5px;font-weight:800;color:#475569;cursor:pointer;font-family:inherit;white-space:nowrap}.hwp-btn.p{background:#cbd5e1;border-color:#cbd5e1;color:#fff}.hwp-btn.p.on{background:#0f9d6b;border-color:#0f9d6b}.hwp-btn.o{background:#d35400;border-color:#d35400;color:#fff}.hwp-btn.r{color:#dc2626;border-color:#fecaca;background:#fef2f2;padding:5px 9px}'
  + '.hwp-per{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.hwp-per div{border-radius:10px;padding:8px 10px;background:#f8fafc;border:1px solid #e2e8f0;font-size:11.5px;color:#64748b;font-weight:700}.hwp-per b{display:block;font-size:22px;color:#0d2240}.hwp-per .w{background:#fffbeb;border-color:#fcd34d}.hwp-per .h{background:#fee2e2;border-color:#fca5a5}'
  + '.hwp-hm{display:flex;gap:2px;flex-wrap:wrap;margin-top:8px}.hwp-hm i{width:13px;height:13px;border-radius:3px;display:block}.hwp-bk{border-top:1px dashed #e8edf5;padding:10px 0}.hwp-bk b.t{font-size:14px;color:#0d2240}.hwp-meta{margin-left:auto;font-size:12px;color:#64748b;font-weight:700}.hwp-meta b{font-size:15px;color:#d35400}'
  + '.hwp-res{border-radius:10px;padding:9px 12px;font-size:13px;font-weight:700;margin-top:8px}.hwp-res.ok{background:#dcfce7;color:#166534}.hwp-res.bad{background:#fee2e2;color:#991b1b}.hwp-ba{display:grid;grid-template-columns:1fr 30px 1fr;gap:8px;align-items:center;margin:8px 0}.hwp-ba div{background:#f8fafc;border:1.5px solid #e2e8f0;border-radius:10px;padding:8px 10px;font-size:12.5px;font-weight:700;color:#475569}.hwp-ba b{font-size:18px;color:#0d2240;display:block}.hwp-ba span{text-align:center;color:#94a3b8;font-size:18px}.hwp-ba .af{border-color:#1d6fe8;background:#eff6ff}'
  + '.hwp table{width:100%;border-collapse:collapse;font-size:12px}.hwp th,.hwp td{border-bottom:1px solid #eef2f7;padding:6px 6px;text-align:center}.hwp th{background:#f8fafc;color:#64748b;font-size:11.5px}.hwp td.x{text-align:left;color:#475569}.hwp td b{font-size:14px;color:#0d2240}.hwp tr.td td{background:#eff6ff}.hwp tr.past td{opacity:.75}.hwp .ok{color:#16a34a;font-weight:900}.hwp .late{color:#dc2626;font-weight:900}.hwp-msg{font-size:12.5px;font-weight:900;color:#0f9d6b}</style>';
function hwpCapHtml(){
  var p = HWP.plan, cap = +p.cap || 40, keys = Object.keys(p.days).sort(); if (!keys.length) return '<div class="hwp-row">책을 넣으면 계산해요.</div>';
  var endPlan = keys[keys.length - 1], end = hwpCapEnd(p, cap), over = Math.round((hwpDate(end) - hwpDate(endPlan)) / 864e5), t = hwpToday(), mx = 0; keys.forEach(function(d){ if (d >= t) mx = Math.max(mx, hwpTot(p, d)); });
  return '<div class="hwp-row"><span>하루 최대</span><input type="range" min="10" max="80" value="' + cap + '" style="flex:1;min-width:200px;accent-color:#1d6fe8" oninput="hwpSet(\'cap\',this.value)"><b style="font-size:22px;color:#0d2240">' + cap + '</b><span>문제</span></div>'
    + (over <= 0 ? '<div class="hwp-res ok">하루 ' + cap + '문제 안에서 <b>' + hwpMd(end) + '</b>에 끝나요. 지금 계획에서 가장 많은 날은 ' + mx + '문제예요.</div>' : '<div class="hwp-res bad">하루 ' + cap + '문제로는 <b>' + hwpMd(end) + '</b>에 끝나요 — 계획보다 <b>' + over + '일 늦음</b>. 범위를 줄이거나 끝나는 날을 늦춰야 해요. (가장 많은 날 ' + mx + '문제)</div>');
}
function rHwPlan(){
  if (!HWP.list){ hwpKick(); return '<div style="padding:40px;text-align:center;color:#94a3b8;font-weight:700">⏳ 책 번호표 목록 불러오는 중…</div>'; }
  var p = HWP.plan, h = HWP_CSS + '<div class="hwp"><div class="hwp-card"><h3>📅 과제 계획 <small>학생마다 책·범위를 고르면 날짜별 과제와 끝나는 날을 계산해요 · «💾 저장»을 눌러야 학생앱에 반영돼요</small><span style="margin-left:auto" class="hwp-msg">' + hwpE(HWP.msg) + '</span></h3>'
    + '<div class="hwp-row"><select onchange="hwpPick(this.value)"><option value="">학생 고르기…</option>' + hwpActive().map(function(s){ return '<option value="' + hwpE(s.lumen_rec_code) + '"' + (s.lumen_rec_code === HWP.code ? ' selected' : '') + '>' + hwpE(s.name) + (s.grade ? ' · ' + hwpE(s.grade) : '') + '</option>'; }).join('') + '</select>';
  if (HWP.loading) return h + '<span>⏳ 불러오는 중…</span></div></div></div>';
  if (!p) return h + '<span>학생을 고르면 그 학생의 계획이 열려요.</span></div></div></div>';
  var t = hwpToday(), keys = Object.keys(p.days).sort(), behind = hwpBehind(p);
  h += '<span>시작</span><input type="date" value="' + p.start + '" onchange="hwpSet(\'start\',this.value)"><span>끝</span><input type="date" value="' + p.end + '" onchange="hwpSet(\'end\',this.value)"><span>쉬는 요일</span>'
    + [1, 2, 3, 4, 5, 6, 0].map(function(w){ return '<button class="hwp-chip' + (p.off.indexOf(w) >= 0 ? ' on' : '') + '" onclick="hwpOff(' + w + ')">' + '일월화수목금토'.charAt(w) + '</button>'; }).join('')
    + '<button class="hwp-chip' + (p.show ? ' on' : '') + '" onclick="hwpSet(\'show\')" style="margin-left:auto">📱 학생앱에 ' + (p.show ? '보임' : '숨김') + '</button><button class="hwp-btn" onclick="hwpPrint()">🖨 과제표 인쇄</button><button class="hwp-btn p' + (HWP.dirty ? ' on' : '') + '" onclick="hwpSave()">💾 저장</button></div>';
  /* 요약 */
  var fut = keys.filter(function(d){ return d >= t; }), tot = 0, mx = 0, mxd = ''; fut.forEach(function(d){ var n = hwpTot(p, d); tot += n; if (n > mx){ mx = n; mxd = d; } });
  var cap = +p.cap || 40, col = function(n){ return n > cap ? '#f87171' : n > cap * 0.75 ? '#fcd34d' : n > cap * 0.5 ? '#93c5fd' : n ? '#dbeafe' : '#f1f5f9'; };
  h += '<div class="hwp-per" style="margin-top:10px"><div>오늘 · ' + hwpMd(t) + '<b>' + hwpTot(p, t) + '</b>문제</div><div class="' + (mx > cap ? 'h' : mx > cap * 0.75 ? 'w' : '') + '">가장 많은 날' + (mxd ? ' · ' + hwpMd(mxd) : '') + '<b>' + mx + '</b>문제</div><div>남은 문제 (오늘부터)<b>' + tot.toLocaleString() + '</b>' + fut.length + '일 · 하루 평균 ' + (fut.length ? (tot / fut.length).toFixed(1) : 0) + '</div><div class="' + (behind.n ? 'h' : '') + '">밀린 문제<b>' + behind.n + '</b>' + (behind.n ? Object.keys(behind.by).map(function(k){ return hwpE(k) + ' ' + behind.by[k]; }).join(' · ') : '없어요') + '</div></div>'
    + '<div class="hwp-hm">' + hwpDays(p.start, p.end, []).map(function(d){ var n = hwpTot(p, d); return '<i title="' + hwpMd(d) + ' · ' + n + '문제" style="background:' + col(n) + (d === t ? ';outline:2px solid #f5b301' : '') + '"></i>'; }).join('') + '</div><div class="hwp-row" style="font-size:11px;margin-top:4px;color:#94a3b8">칸 하나 = 하루 · 진할수록 많은 날 · 빨강 = 하루 한도(' + cap + ') 넘는 날 · 노란 테두리 = 오늘</div></div>';
  /* 책 */
  h += '<div class="hwp-card"><h3>📚 책과 범위 <small>바꾸면 처음부터 다시 계산해요 (밀린 문제는 아래 «다시 나누기»를 눌러야만 옮겨져요)</small></h3>';
  p.books.forEach(function(b, i){
    var items = hwpItems(b), s = b.s || p.start, e = b.e || p.end, nd = hwpDays(s < p.start ? p.start : s, e, p.off).length, sv = HWP.solved[hwpBid(b.key)] || {}, dn = items.filter(function(x){ return x.n != null && sv[x.n]; }).length;
    h += '<div class="hwp-bk"><div class="hwp-row"><b class="t">' + hwpE(b.title) + '</b>' + (b.manual ? '<span>번호표 없는 책</span>' : '') + '<span class="hwp-meta">고른 문제 <b>' + items.length.toLocaleString() + '</b> · ' + nd + '일 · 하루 평균 <b>' + (nd ? (items.length / nd).toFixed(1) : 0) + '</b>' + (dn ? ' · 매쓰플랫 채점 ' + dn : '') + '</span><button class="hwp-btn r" onclick="hwpDel(' + i + ')">빼기</button></div>';
    if (b.manual) h += '<div class="hwp-row" style="margin-top:6px"><span>번호</span><input type="number" value="' + (b.lo || 1) + '" onchange="hwpBk(' + i + ',\'lo\',this.value)"><span>~</span><input type="number" value="' + (b.hi || '') + '" onchange="hwpBk(' + i + ',\'hi\',this.value)"></div>';
    else h += '<div class="hwp-row" style="margin-top:6px">' + hwpCats(b.key).map(function(c){ return '<button class="hwp-chip' + (b.cats.indexOf(c) >= 0 ? ' on' : '') + '" onclick="hwpCat(' + i + ',\'' + c + '\')">' + hwpE(c) + ' <small>' + hwpCount(b.key, c) + '</small></button>'; }).join('') + '<span style="margin-left:8px">시작 번호</span><input type="number" min="1" value="' + (b.from || 1) + '" onchange="hwpBk(' + i + ',\'from\',this.value)"></div>';
    h += '<div class="hwp-row" style="margin-top:6px"><span>시작 날</span><input type="date" value="' + (b.s || '') + '" onchange="hwpBk(' + i + ',\'s\',this.value)"><span>끝 날</span><input type="date" value="' + (b.e || '') + '" onchange="hwpBk(' + i + ',\'e\',this.value)"><span style="color:#94a3b8">(비우면 전체 기간)</span><span style="margin-left:8px">앞 구간:</span><input type="date" value="' + (b.fu || '') + '" onchange="hwpBk(' + i + ',\'fu\',this.value)"><span>까지 하루</span><input type="number" min="0" value="' + (b.fn || '') + '" onchange="hwpBk(' + i + ',\'fn\',this.value)"><span>문제, 그 뒤는 고르게</span></div></div>';
  });
  h += '<div class="hwp-row" style="border-top:1px dashed #e8edf5;padding-top:10px"><select onchange="hwpAddBook(this.value);this.value=\'\'"><option value="">＋ 책 넣기…</option>' + HWP.list.map(function(x){ return '<option value="' + hwpE(x.key) + '">' + hwpE(x.title) + '</option>'; }).join('') + '<option value="__manual">번호표 없는 책 (번호 범위만)</option></select><span style="color:#94a3b8">번호표가 있는 책은 TOUGH · 왕중요 · 필수 · 확인체크 · 대표문제처럼 책 표시로 고를 수 있어요.</span></div></div>';
  /* 하루 한도 */
  h += '<div class="hwp-card"><h3>⏱ 하루 한도 <small>「하루 최대 몇 문제」로 풀면 언제 끝나는지 알려 줘요 (계획은 바뀌지 않아요)</small></h3><div id="hwp-cap">' + hwpCapHtml() + '</div></div>';
  /* 다시 나누기 */
  h += '<div class="hwp-card"><h3>🔁 밀린 문제 다시 나누기 <small>원장님이 누를 때만 바뀌어요 · 누르기 전에 결과를 먼저 보여 줘요</small></h3>';
  if (HWP.redo){ var R = HWP.redo; h += '<div class="hwp-ba"><div>지금<b>' + R.behind + '문제 밀림</b>앞으로 7일 하루 평균 ' + R.before.toFixed(1) + '문제</div><span>→</span><div class="af">다시 나누면<b>하루 평균 ' + R.after.toFixed(1) + '문제</b>오늘부터 끝나는 날까지 고르게 · 밀린 문제 0</div></div><div class="hwp-row"><button class="hwp-btn o" onclick="hwpRedoOk(true)">이대로 나누고 저장</button><button class="hwp-btn" onclick="hwpRedoOk(false)">그냥 두기</button></div>'; }
  else h += '<div class="hwp-row"><span>' + (behind.n ? '지금 <b class="late">' + behind.n + '문제</b>가 밀려 있어요. (학생 체크와 매쓰플랫 채점 어느 쪽에도 없는 문제)' : '밀린 문제가 없어요.') + '</span><button class="hwp-btn o" style="margin-left:auto" onclick="hwpRedo()">다시 나누기 미리 보기</button></div>';
  h += '</div>';
  /* 날짜별 */
  var show = HWP.all ? keys : keys.filter(function(d){ return d >= hwpAdd(t, -3) && d <= hwpAdd(t, 10); }); if (!show.length) show = keys.slice(0, 14);
  h += '<div class="hwp-card"><h3>🗓 날짜별 과제 <small>' + (HWP.all ? '전체 ' + keys.length + '일' : '오늘 앞뒤 2주') + '</small><button class="hwp-btn" style="margin-left:auto" onclick="hwpAll()">' + (HWP.all ? '오늘 앞뒤만 보기' : '전체 보기') + '</button></h3><table><tr><th>날짜</th>' + p.books.map(function(b){ return '<th>' + hwpE(hwpShort(b.title)) + '</th>'; }).join('') + '<th>합계</th><th>상태</th></tr>';
  show.forEach(function(d){ var row = p.days[d] || [], left = 0; row.forEach(function(en){ left += hwpEntryLeft(d, en); });
    h += '<tr class="' + (d === t ? 'td' : d < t ? 'past' : '') + '"><td style="white-space:nowrap">' + hwpMd(d) + '</td>' + p.books.map(function(b){ var en = row.filter(function(x){ return x.k === b.key; })[0]; if (!en) return '<td style="color:#cbd5e1">—</td>'; var l = hwpEntryLeft(d, en); return '<td class="x">' + hwpE(en.x) + ' <b>' + en.n + '</b>' + (d <= t ? (l === 0 ? ' <span class="ok">✓</span>' : (d < t ? ' <span class="late">' + l + ' 남음</span>' : '')) : '') + '</td>'; }).join('') + '<td><b>' + hwpTot(p, d) + '</b></td><td>' + (d > t ? '' : left === 0 ? '<span class="ok">다 함</span>' : d < t ? '<span class="late">' + left + ' 밀림</span>' : left + ' 남음') + '</td></tr>'; });
  h += '</table><div class="hwp-row" style="font-size:11.5px;color:#94a3b8;margin-top:8px">✓ = 학생이 학생앱에서 체크했거나, 매쓰플랫에 그 번호가 채점(O/X)돼 있을 때. 필수·발전처럼 매쓰플랫에 없는 문제는 같은 날 번호 문제를 다 풀면 함께 한 것으로 봐요.</div></div></div>';
  return h;
}
/* ── 메뉴: 「🗓️ 수업·출결」 묶음 ── */
(function(){
  try {
    var g = (GROUPS || []).filter(function(x){ return x.key === 'class'; })[0]; if (!g) return;
    if (g.subs.some(function(s){ return s.v === 'hwplan'; })) return;
    g.subs.push({ v: 'hwplan', icon: '📅', label: '과제 계획', act: function(){ VIEW = 'hwplan'; hwpKick(); } });
  } catch(e){ try { console.error('[과제 계획 메뉴]', e); } catch(_){} }
})();
