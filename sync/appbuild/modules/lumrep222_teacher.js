/* ═══════════════════════════════════════════════════════════════════
 * v19-222: 📘 루멘 리포트 — 학생별 종합 보고서 (원장 12/21 「진도레이스가 끝났다. 푼 문제 수·정오답·리커버리 참여 등이 들어간
 *   보고서를 학생별 출력·관리 · 상담자료나 월별보고서 · 아하노트 녹음 등 모든 것이 보이는 우리 학원앱만의 보고서 · 학부모 상담 기능과 연동」
 *   → 시안(비공개 artifact) → 12/23 「추천대로 v19-222로 만들고 배포해 · 학생마다 학교와 학년이 달라서 시험대비기간이 다르다」)
 *   들어가는 곳: 📞 학부모 상담 화면의 첫 탭 «📘 루멘 리포트» (CNS.tab 'lum'). 보기 = 👤 학생별 / 📋 전체 표.
 *   기간: 🏁 레이스 결산(race_board · 학생마다 자기 시작일) · 월별 · 직접.
 *   읽기만: mf_answer_records(학생 한 명·기간 · lumen_rec_code) · aha_notes · vod_watch_logs ·
 *     lumen_store race_board · school_calendar · submissions_<코드> · sungong_<코드> · stuck_<코드> · pub_reports_<코드>(주간테스트 이력) ·
 *     rc_state(RC) · 학생 기록(lumen_planner · lumen_hw · lumen_attendance) · schoolScores
 *   쓰기(단추를 눌렀을 때만): lumen_store lumrep_<코드> { list:[{ at, pk, from, to, label, nums, op, plan }] } · lumrep_log { p:{ <기간>:{ <코드>:{ print, save } } } }
 *   결정(추천대로): ① 학부모용엔 리그·점수만, 순위는 원장 메모 ② 리커버리 참여 = 리커버리 학습지가 채점됨(앱 ✅ 표시·네이버는 보조)
 *     ③ 레이스 결산 + 월별 같은 틀 ④ 낮은 숫자 그대로 · 문장은 노력 먼저 · 전국 평균 선 끄기 ⑤ 1차 인쇄·PDF ⑥ 한마디 = 규칙 초안 → 원장 수정 · ✨ 다듬기는 단추
 *   🗓 시험 대비 기간은 «학생마다»: 레이스 버프 창(race_board.buff.boost.windows — 학교·학년) + 나이스 학사일정(school_calendar — 시험 3주 전~끝).
 *   ※ 문자열 연결로만 쓴다(템플릿 리터럴 금지).
 * ═══════════════════════════════════════════════════════════════════ */
var LR = { pk: 'race', cf: '', ct: '', view: 'one', data: {}, busy: {}, err: {}, common: null, commonBusy: null, op: {}, plan: {}, showAvg: true,
  all: {}, allBusy: false, allProg: '', sel: {}, sort: 'grade', band: 'all', saving: false, ai: false, savedAt: {} };
if (typeof CNS !== 'undefined') CNS.tab = 'lum';
var LR_ERR_NM = { '연산오류': '연산 오류', '관련개념부족': '관련 개념 부족', '문제잘못읽음': '문제를 잘못 읽음', '문제이해못함': '문제 이해 못 함' };

function lrCode(st){ return String((st && st.lumen_rec_code) || ''); }
function lrGK(st){ try { return shortGradeC(st.grade); } catch(e){ return ''; } }
function lrBandOf(st){ var g = lrGK(st); return /^초/.test(g) ? '초' : (/^고/.test(g) ? '고' : '중'); }
function lrN(v){ return Number(v || 0).toLocaleString('en-US'); }
function lrPct(a, b){ return b ? Math.round(a * 100 / b) : null; }
function lrIso(d){ return new Date(Date.parse(d + 'T00:00:00+09:00')).toISOString(); }
function lrDays(a, b){ return Math.round((crT(b) - crT(a)) / 86400000) + 1; }
function lrSchShort(s){ return String(s || '').replace(/학교$/, '').replace(/(초등|중|고등)$/, function(m){ return m === '초등' ? '초' : (m === '고등' ? '고' : '중'); }); }

/* ── 공통 자료(한 번) ── */
function lrCommon(){
  if (LR.common) return Promise.resolve(LR.common);
  if (LR.commonBusy) return LR.commonBusy;
  LR.commonBusy = (async function(){
    var C = { board: null, cal: [], log: { p: {} } };
    try {
      var sb = getSupaClient();
      if (sb){
        var r = await sb.from('lumen_store').select('key,value').in('key', ['race_board', 'school_calendar', 'lumrep_log']);
        (r.data || []).forEach(function(row){ var v = row.value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } }
          if (!v) return;
          if (row.key === 'race_board') C.board = v; else if (row.key === 'school_calendar') C.cal = v.schools || []; else if (v.p) C.log = v; });
      }
    } catch(e){ console.error(e); }
    var cap = function(p){ return Promise.race([Promise.resolve(p).catch(function(){}), new Promise(function(r){ setTimeout(r, 8000); })]); };   /* 서버가 느리거나 끊겨도 8초 뒤엔 넘어간다 */
    try { if (typeof rcLoad === 'function' && !RC.loaded) await cap(rcLoad()); } catch(e){}
    try { if (typeof bpLoad === 'function') await cap(bpLoad()); } catch(e){}
    LR.common = C; LR.commonBusy = null; return C;
  })();
  return LR.commonBusy;
}
function lrBoard(){ return (LR.common && LR.common.board) || null; }
function lrRaceRow(code){
  var b = lrBoard(); if (!b) return null; var out = null;
  ['mid', 'elem', 'high'].forEach(function(k){ (b[k] || []).forEach(function(r){ if (r && String(r.code) === String(code)){ out = r; out._band = k; } }); });
  return out;
}
/* ── 기간 ── */
function lrMonths(){ var t = crToday(), out = [], y = +t.slice(0, 4), m = +t.slice(5, 7);
  for (var i = 0; i < 4; i++){ out.push(y + '-' + (m < 10 ? '0' : '') + m); m--; if (m < 1){ m = 12; y--; } } return out; }
function lrPeriod(st){
  var b = lrBoard(), pk = LR.pk, today = crToday();
  if (pk === 'race' && !b) pk = lrMonths()[0];
  if (pk === 'race'){ var row = st ? lrRaceRow(lrCode(st)) : null;
    return { pk: 'race', key: 'race_' + (b.seasonId || b.to), from: (row && row.from) || b.from, to: b.to, label: (b.name || '진도 레이스') + ' 결산', race: true }; }
  if (pk === 'custom'){ var f = LR.cf || crAdd(today, -30), t = LR.ct || today; if (f > t){ var x = f; f = t; t = x; }
    return { pk: 'custom', key: f + '_' + t, from: f, to: t, label: crMD(f) + ' ~ ' + crMD(t), race: false }; }
  var y = +pk.slice(0, 4), m = +pk.slice(5, 7), last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return { pk: pk, key: pk, from: pk + '-01', to: last > today ? today : last, label: y + '년 ' + m + '월', race: false };
}
function lrKey(st, P){ return lrCode(st) + '|' + P.from + '|' + P.to; }

/* ── 🗓 그 학생의 시험 대비 기간 (학교·학년마다 다르다) ── */
function lrWindows(st, P){
  var out = [], gk = lrGK(st), sch = String(st.school || ''), b = lrBoard();
  var hit = function(a, z){ return !(z < P.from || a > P.to); };
  if (b && b.buff && b.buff.boost && Array.isArray(b.buff.boost.windows)){
    b.buff.boost.windows.forEach(function(w){ if (!w || !w.from || !w.to) return;
      if (w.sch && sch.indexOf(w.sch) !== 0) return;
      if (w.grs && w.grs.length && w.grs.indexOf(gk) < 0) return;
      if (!w.sch && !(w.grs && w.grs.length)) return;
      if (hit(w.from, w.to)) out.push({ from: w.from, to: w.to, label: (w.sch || gk) + ' 시험 대비', src: 'race' }); });
  }
  var gnum = Number((gk.match(/\d/) || [0])[0]);
  ((LR.common && LR.common.cal) || []).forEach(function(c){ if (!c || c.name !== sch) return;
    (c.exams || []).forEach(function(e){ if (!e || !e.from) return;
      if (e.grades && e.grades.length && e.grades.indexOf(gnum) < 0) return;
      var a = crAdd(e.from, -21), z = e.to || e.from; if (!hit(a, z)) return;
      if (out.some(function(o){ return !(o.to < a || o.from > z); })) return;      /* 레이스 창이 이미 덮은 시험 */
      out.push({ from: a, to: z, label: lrSchShort(sch) + ' ' + (e.label || '시험') + ' 대비', src: 'cal', exam: e.from }); }); });
  return out.sort(function(a, z){ return a.from < z.from ? -1 : 1; });
}

/* ── 학생 한 명 자료 읽기 ── */
async function lrLoad(st){
  await lrCommon();
  var P = lrPeriod(st), key = lrKey(st, P);
  if (LR.data[key]) return LR.data[key];
  if (LR.busy[key]) return LR.busy[key];
  delete LR.err[key];
  LR.busy[key] = (async function(){
    try {
      var sb = getSupaClient(); if (!sb) throw new Error('서버에 연결되지 않았습니다');
      var code = lrCode(st); if (!code) throw new Error('학생 코드가 없는 학생입니다');
      var t0 = lrIso(P.from), t1 = lrIso(crAdd(P.to, 1));
      var recs = await raceFetchAll(sb, 'mf_answer_records', 'source,book_id,result,level,score_datetime,worksheet_title,worksheet_type,worksheet_id,student_worksheet_id,school',
        function(q){ return q.eq('lumen_rec_code', code).gte('score_datetime', t0).lt('score_datetime', t1).order('score_datetime', { ascending: true }).order('id', { ascending: true }); });
      var d = { code: code, P: P, recs: recs || [], aha: [], subs: [], sungong: null, stuck: null, saved: [], tests: [], vod: [] };
      try { var ra = await sb.from('aha_notes').select('id,created_at,status,kind,error_types').eq('student_code', code).gte('created_at', t0).lt('created_at', t1); d.aha = ra.data || []; } catch(e){}
      try { var rk = await sb.from('lumen_store').select('key,value').in('key', ['submissions_' + code, 'sungong_' + code, 'stuck_' + code, 'lumrep_' + code, 'pub_reports_' + code]);
        (rk.data || []).forEach(function(row){ var v = row.value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } } if (!v) return;
          if (row.key.indexOf('submissions_') === 0) d.subs = Array.isArray(v) ? v : [];
          else if (row.key.indexOf('sungong_') === 0) d.sungong = v.weeks || null;
          else if (row.key.indexOf('stuck_') === 0) d.stuck = v.map || null;
          else if (row.key.indexOf('lumrep_') === 0) d.saved = v.list || [];
          else d.tests = (v.hist && v.hist.wk) || []; }); } catch(e){}
      try { var rv = await sb.from('vod_watch_logs').select('video_id,watched_sec,completed,session_start').eq('student_code', code).gte('session_start', t0).lt('session_start', t1); d.vod = rv.data || []; } catch(e){}
      LR.data[key] = d;
    } catch(e){ LR.err[key] = e.message || String(e); }
    delete LR.busy[key];
    return LR.data[key] || null;
  })();
  return LR.busy[key];
}

/* ── 계산 ── */
function lrCompute(st, d){
  var P = d.P, from = P.from, to = P.to, X = { st: st, P: P, code: d.code, days: lrDays(from, to) };
  var inP = function(day){ return day >= from && day <= to; };
  /* 주 틀 */
  var wk0 = crMon(from), wks = [], wi = {};
  for (var w = wk0; w <= to; w = crAdd(w, 7)){ wi[w] = wks.length; wks.push({ wk: w, n: 0, ok: 0, aha: 0, rec: 0, pl: [], }); }
  X.weeks = wks;
  /* 문항 */
  var n = 0, ok = 0, act = {}, lv = [{ t: '하', n: 0, ok: 0 }, { t: '중', n: 0, ok: 0 }, { t: '상', n: 0, ok: 0 }, { t: '최상', n: 0, ok: 0 }], byB = {}, sheets = {}, hi = 0, wsN = 0;
  d.recs.forEach(function(r){
    if (r.result !== 'O' && r.result !== 'X' && r.result !== '?') return;
    var day = crKday(r.score_datetime); if (!inP(day)) return;
    var good = r.result === 'O'; n++; if (good) ok++; act[day] = 1;
    var W = wks[wi[crMon(day)]]; if (W){ W.n++; if (good) W.ok++; }
    var L = lv[Math.max(0, Math.min(3, (Number(r.level) || 1) - 1))]; L.n++; if (good) L.ok++;
    if (r.source === '교재' && r.book_id){ var b = byB[r.book_id] = byB[r.book_id] || { id: String(r.book_id), n: 0, ok: 0, first: day, last: day }; b.n++; if (good) b.ok++; if (day > b.last) b.last = day; if (day < b.first) b.first = day;
      try { if (/^고/.test(String(((BP.books || {})[r.book_id] || {}).g || ''))) hi++; } catch(e){} }
    else { wsN++; if (r.school === 'HIGH') hi++;
      var k = String(r.student_worksheet_id || r.worksheet_title || ''); var s = sheets[k] = sheets[k] || { k: k, wid: r.worksheet_id, t: String(r.worksheet_title || ''), n: 0, ok: 0, day: day };
      s.n++; if (good) s.ok++; if (day > s.day) s.day = day; }
  });
  X.n = n; X.ok = ok; X.rate = lrPct(ok, n); X.actDays = Object.keys(act).length; X.lv = lv; X.hi = hi; X.wsN = wsN;
  X.sheetN = Object.keys(sheets).length;
  X.books = Object.keys(byB).map(function(k){ var b = byB[k]; try { b.name = crBookName(b.id); } catch(e){ b.name = '교재 ' + b.id; } return b; }).sort(function(a, z){ return z.n - a.n; });
  X.bookN = X.books.reduce(function(a, b){ return a + b.n; }, 0);
  /* 레이스 */
  var board = lrBoard(), row = P.race ? lrRaceRow(d.code) : null;
  if (row){
    X.race = { row: row, tiers: (board.bandTiers && board.bandTiers[row._band]) || board.tiers || [], total: (board[row._band] || []).length, name: board.name,
      avgN: board.compare && board.compare[row._band] ? board.compare[row._band].avgN : null };
    var rs = (board[row._band] || []).filter(function(r){ return r.n > 0; });
    X.race.avgRate = rs.length ? Math.round(rs.reduce(function(a, r){ return a + r.rate; }, 0) / rs.length) : null;
    X.n = row.n; X.ok = row.ok; X.rate = row.rate; X.actDays = row.days;                  /* 학생앱에 보인 숫자와 맞춘다 */
  }
  /* 🚑 리커버리 */
  var rcSheets = Object.keys(sheets).map(function(k){ return sheets[k]; }).filter(function(s){ return /리커버리/.test(s.t); }), used = {};
  var att = st.lumen_attendance || {}, calls = [];
  try { Object.keys((RC.state && RC.state.calls) || {}).sort().forEach(function(wk){
    var date = rcRecDate(wk); if (!inP(date)) return;
    var e = RC.state.calls[wk][st.id] || RC.state.calls[wk][st.name]; if (!e || !(e.on || e.done)) return;
    var md = crMD(date), sh = null;
    rcSheets.forEach(function(s){ if (used[s.k]) return; if ((e.ws && e.ws.wsId && String(s.wid) === String(e.ws.wsId)) || s.t.indexOf('리커버리 ' + md + ' ') === 0) sh = sh || s; });
    if (sh) used[sh.k] = 1;
    var a = att[date] || att[date.replace(/-/g, '.')] || null, c = { date: date, score: e.snap ? e.snap.score : null, wsN: e.ws ? e.ws.n : null, sheet: sh, slot: e.slot || '' };
    if (sh && sh.n > 0){ c.rate = lrPct(sh.ok, sh.n); c.st = c.rate >= 50 ? 'done' : 'low'; }
    else if (a && a.status === 'absent'){ c.st = 'absent'; c.why = a.reason || ''; }
    else if (e.noshow) c.st = 'noshow';
    else if (e.done) c.st = 'mark';
    else c.st = 'none';
    calls.push(c); }); } catch(e){}
  rcSheets.forEach(function(s){ if (!used[s.k]) calls.push({ date: s.day, score: null, wsN: s.n, sheet: s, rate: lrPct(s.ok, s.n), st: lrPct(s.ok, s.n) >= 50 ? 'done' : 'low', extra: true }); });
  /* v19-225: 횟수는 «날짜»로 센다(원장 「리커버리 학습지 횟수로 세면 안 된다. 날짜로 · 토요일만 진행」) —
   *   짝 없는 학습지는 제목의 «리커버리 M/D» 날짜로, 없으면 채점한 날 바로 앞 토요일로 보내고 같은 날은 하나로 합친다 */
  var rcSat = function(day){ var t = crT(day), w = new Date(t).getUTCDay(); return crAdd(day, -((w + 1) % 7)); };
  var rcDay = function(c){ if (!c.extra) return c.date; var m = /리커버리\s*(\d{1,2})\/(\d{1,2})/.exec(c.sheet.t || '');
    if (m){ var y = +String(c.date).slice(0, 4), dd = y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); if (dd > crAdd(c.date, 30)) dd = (y - 1) + dd.slice(4); if (lrDays(dd, c.date) <= 60) return dd; }
    return rcSat(c.date); };
  var rcBy = {}, rcOrd = { done: 6, low: 5, mark: 4, absent: 3, noshow: 2, none: 1 };
  calls.forEach(function(c){ var k = rcDay(c), g = rcBy[k];
    if (!g){ g = rcBy[k] = { date: k, score: null, wsN: null, slot: '', st: 'none', why: '', sn: 0, sok: 0, shN: 0, retry: 0, fn: 0, fok: 0 }; }
    if (c.score != null && g.score == null) g.score = c.score; if (c.wsN && !c.sheet) g.wsN = (g.wsN || 0) + c.wsN; if (c.slot) g.slot = c.slot; if (c.why) g.why = c.why;
    if (c.sheet && c.sheet.n > 0){ g.sn += c.sheet.n; g.sok += c.sheet.ok; g.shN++; if (/오답/.test(c.sheet.t || '')) g.retry++; else { g.fn += c.sheet.n; g.fok += c.sheet.ok; } }   /* 제목에 [오답] = 틀린 문제 다시 풀기 */
    if (rcOrd[c.st] > rcOrd[g.st]) g.st = c.st; });
  calls = Object.keys(rcBy).sort().map(function(k){ var g = rcBy[k];
    if (g.sn > 0){ g.sheet = { n: g.sn, ok: g.sok }; g.rate = g.fn ? lrPct(g.fok, g.fn) : lrPct(g.sok, g.sn); g.st = g.rate >= 50 ? 'done' : 'low'; }
    return g; });
  X.rcSheetN = calls.reduce(function(a, c){ return a + (c.shN || 0); }, 0);
  X.rc = calls; X.rcCall = calls.length; X.rcDone = calls.filter(function(c){ return c.st === 'done' || c.st === 'low' || c.st === 'mark'; }).length;
  X.rcQ = calls.reduce(function(a, c){ return a + (c.sheet ? c.sheet.n : 0); }, 0);
  /* 💡 아하노트 */
  var err = {}, kinds = {}, pts = 0, byId = null;
  try { byId = (JSON.parse(localStorage.getItem('aha_scores') || '{}') || {}).byId || null; } catch(e){}
  d.aha.forEach(function(a){ var day = crKday(a.created_at); var W = wks[wi[crMon(day)]]; if (W) W.aha++;
    kinds[a.kind || 'ask'] = (kinds[a.kind || 'ask'] || 0) + 1;
    (Array.isArray(a.error_types) ? a.error_types : []).forEach(function(t){ err[t] = (err[t] || 0) + 1; });
    if (byId && byId[a.id]) pts += Number(byId[a.id].total) || 0; });
  X.aha = { n: d.aha.length, res: d.aha.filter(function(a){ return a.status && a.status !== 'pending'; }).length, kinds: kinds, pts: pts,
    err: Object.keys(err).map(function(k){ return { t: LR_ERR_NM[k] || k, n: err[k] }; }).sort(function(a, z){ return z.n - a.n; }).slice(0, 4) };
  /* 🎙 녹음 */
  var titles = [], recN = 0;
  (d.subs || []).forEach(function(s){ if (!s || !s.submittedAt) return; var day = crKday(s.submittedAt); if (!inP(day)) return; recN++;
    var W = wks[wi[crMon(day)]]; if (W) W.rec++; if (s.title) titles.push(String(s.title)); });
  var full = wks.filter(function(W){ return W.wk >= from && crAdd(W.wk, 6) <= to; });
  X.rec = { n: recN, titles: titles.slice(-3), wkAll: full.length > 1 && full.every(function(W){ return W.rec > 0; }) ? full.length : 0 };
  /* 📒 플래너 */
  var pl = st.lumen_planner || {}, pSum = 0, pN = 0;
  Object.keys(pl).forEach(function(k){ var day = k.replace(/\./g, '-'); if (!inP(day)) return; var v = Number(pl[k]); if (isNaN(v)) return; pN++; pSum += v; var W = wks[wi[crMon(day)]]; if (W) W.pl.push(v); });
  X.pl = { days: pN, avg: pN ? Math.round(pSum * 10 / pN) / 10 : null };
  wks.forEach(function(W){ W.plAvg = W.pl.length ? Math.round(W.pl.reduce(function(a, v){ return a + v; }, 0) * 10 / W.pl.length) / 10 : null; });
  X.sg = []; if (d.sungong) Object.keys(d.sungong).sort().forEach(function(w){ if (crAdd(w, 6) < from || w > to) return; var v = d.sungong[w] || {}; X.sg.push({ w: w, total: Number(v.total) || 0, math: Number((v.subj || {})['수학']) || 0 }); });
  /* 📝 테스트 */
  X.tests = (d.tests || []).filter(function(t){ return t && t.d && inP(t.d) && t.s != null; }).map(function(t){ return { d: t.d, s: Number(t.s), avg: t.avg == null ? null : Number(t.avg), nat: !!t.nat, t: String(t.t || '') }; });
  X.school = [];
  try { ((typeof schoolScores !== 'undefined' && schoolScores[st.id]) || []).forEach(function(r){ var day = String(r.examDate || r.createdAt || '').slice(0, 10); if (!day || day < from || day > crAdd(to, 14)) return;
    var m = (r.subjects || []).filter(function(s){ return s && /수학/.test(s.name || ''); })[0]; if (m && m.score != null && m.score !== '') X.school.push({ t: ((r.semester && r.semester.term) || '') + ' ' + (r.examType || r.examName || '시험'), s: m.score }); }); } catch(e){}
  /* 📚 숙제 · 출결 · VOD · 막힌 문제 */
  var hw = st.lumen_hw || {}, hp = 0, hc = 0, hw2 = 0, hn = 0;
  Object.keys(hw).forEach(function(day){ if (!inP(day)) return; var v = hw[day] || {}; hn++; hp += Number(v.p) || 0; hc += Number(v.c) || 0; hw2 += Number(v.w) || 0; });
  X.hw = hn ? { n: hn, p: Math.round(hp / hn), c: Math.round(hc / hn), w: Math.round(hw2 / hn) } : null;
  var ab = [], mk = 0;
  Object.keys(att).forEach(function(k){ var day = k.replace(/\./g, '-'); if (!inP(day)) return; var v = att[k] || {}; if (v.status === 'absent'){ ab.push(v.reason || ''); if (v.makeupDate) mk++; } });
  X.att = { absent: ab.length, why: ab.filter(Boolean), makeup: mk };
  var vids = {}, sec = 0; (d.vod || []).forEach(function(v){ vids[v.video_id] = 1; sec += Number(v.watched_sec) || 0; });
  X.vod = { videos: Object.keys(vids).length, min: Math.round(sec / 60) };
  X.stuck = 0; if (d.stuck) Object.keys(d.stuck).forEach(function(day){ if (inP(day)) X.stuck += (d.stuck[day] || []).length; });
  X.win = lrWindows(st, P);
  /* 숫자 묶음(저장·비교용) */
  var wkN = Math.max(1, X.days / 7);
  X.nums = { n: X.n, rate: X.rate, days: X.days, act: X.actDays, rcCall: X.rcCall, rcDone: X.rcDone, aha: X.aha.n, rec: X.rec.n, plDays: X.pl.days, plAvg: X.pl.avg,
    hwC: X.hw ? X.hw.c : null, perWk: Math.round(X.n / wkN), recWk: Math.round(X.rec.n * 10 / wkN) / 10 };
  var prev = (d.saved || []).filter(function(r){ return r && r.nums && r.to && (r.to < to || (r.pk !== P.pk && r.to <= to)); }); X.prev = prev.length ? prev[prev.length - 1] : null;
  /* 문장 */
  var hard = lv[3].n >= 20 ? lrPct(lv[3].ok, lv[3].n) : null, tAvg = X.tests.length ? Math.round(X.tests.slice(-3).reduce(function(a, t){ return a + t.s; }, 0) / Math.min(3, X.tests.length)) : null;
  var good = [], weak = [];
  if (X.rec.n && X.rec.n / wkN >= 4) good.push(['하브루타 녹음 ' + X.rec.n + '회', '녹음을 ' + (X.rec.wkAll ? X.rec.wkAll + '주 동안 한 주도 빠지지 않고 ' : '') + X.rec.n + '번 냈습니다']);
  if (X.pl.days && X.pl.days / X.days >= 0.7) good.push(['플래너 ' + X.pl.days + '일', '플래너를 ' + X.days + '일 중 ' + X.pl.days + '일 썼습니다']);
  if (X.race && X.race.avgN && X.n >= X.race.avgN) good.push(['문제 수', '문제 수가 학원 평균(' + lrN(X.race.avgN) + '문제)을 넘었습니다']);
  if (X.rate != null && X.rate >= 80 && X.n >= 100) good.push(['정답률 ' + X.rate + '%', '정답률 ' + X.rate + '%로 정확하게 풉니다']);
  if (X.aha.n >= 10) good.push(['아하노트 ' + X.aha.n + '건', '모르는 문제를 아하노트로 ' + X.aha.n + '번 물었습니다']);
  if (X.rcCall && X.rcDone === X.rcCall) good.push(['리커버리 ' + X.rcDone + '번 모두 참여', '리커버리에 ' + X.rcCall + '번 불렸고 모두 마쳤습니다']);
  if (X.hw && X.hw.c < 50 && X.hw.p >= 60) weak.push(['숙제 채점 단계', '숙제를 풀기는 하는데 채점 단계가 ' + X.hw.c + '%라 틀린 문제가 그대로 남습니다']);
  if (hard != null && hard < 50) weak.push(['어려운 문제 정답률', '최상 난이도 정답률이 ' + hard + '%입니다']);
  if (tAvg != null && tAvg < 60) weak.push(['주간테스트', '최근 주간테스트 평균이 ' + tAvg + '점입니다']);
  if (X.rate != null && X.rate < 65 && X.n >= 50) weak.push(['정답률', '정답률이 ' + X.rate + '%로 낮습니다']);
  if (!X.rec.n) weak.push(['하브루타 녹음', '녹음 제출이 없습니다']);
  if (X.pl.days / X.days < 0.4) weak.push(['플래너', '플래너를 ' + X.days + '일 중 ' + X.pl.days + '일만 썼습니다']);
  if (!X.aha.n && X.n >= 100) weak.push(['아하노트 질문', '아하노트 질문이 한 건도 없습니다']);
  if (X.rcCall && X.rcDone < X.rcCall) weak.push(['리커버리 참여', '리커버리 ' + X.rcCall + '번 중 ' + (X.rcCall - X.rcDone) + '번은 참여하지 못했습니다']);
  X.good = good; X.weak = weak; X.hard = hard; X.tAvg = tAvg;
  X.one = X.days + '일 동안 <b>' + lrN(X.n) + '문제</b>를 풀었습니다.' + (good.length ? ' 돋보인 점은 <b>' + good.slice(0, 2).map(function(g){ return g[0]; }).join(' · ') + '</b>입니다.' : '')
    + (weak.length ? ' 다음 과제는 ' + weak.slice(0, 2).map(function(g){ return g[0]; }).join(', ') + '입니다.' : '');
  X.opDef = (good.length ? '이번 기간에는 ' + good.slice(0, 2).map(function(g){ return g[1]; }).join('. 또 ') + '.' : '이번 기간 ' + lrN(X.n) + '문제를 풀었습니다.')
    + (weak.length ? ' 다만 ' + weak[0][1] + '.' + (weak[1] ? ' ' + weak[1][1] + '.' : '') + ' 다음 달에는 이 부분을 먼저 잡겠습니다.' : ' 지금 흐름을 그대로 이어 가겠습니다.');
  var plan = [];
  if (X.hw && X.hw.c < 50) plan.push('학원: 숙제는 채점·오답 정리까지 마치고 하원');
  var low = calls.filter(function(c){ return c.st === 'low'; }).pop(); if (low) plan.push('학원: 리커버리 ' + crMD(low.date) + ' 학습지(' + low.rate + '%) 다시 풀기');
  if (hard != null && hard < 50) plan.push('학원: 틀린 고난도 문제 다시 풀기(양보다 다시 풀기)');
  if (X.aha.err[0]) plan.push('가정: ' + (X.aha.err[0].t === '문제를 잘못 읽음' ? '문제를 끝까지 읽고 구하는 것에 밑줄 긋기' : X.aha.err[0].t === '연산 오류' ? '풀이를 줄 맞춰 쓰고 검산하기' : '모르는 문제는 그날 아하노트에 올리기') + ' (아하노트에서 가장 많은 원인: ' + X.aha.err[0].t + ')');
  if (X.pl.days / X.days < 0.7) plan.push('가정: 플래너를 매일 쓰고 사진 올리기');
  if (!plan.length) plan.push('학원: 지금 진도와 숙제 흐름 유지', '가정: 플래너·녹음 지금처럼');
  X.planDef = plan.join('\n');
  /* 🔒 원장 메모 */
  var memo = [];
  if (row) memo.push('레이스 순위 ' + X.race.total + '명 중 <b>' + row.rank + '위</b> · ' + lrE(row.label || '') + ' ' + lrN(row.pts) + '점 (학부모용에는 리그·점수만 나갑니다)');
  var nat = X.tests.filter(function(t){ return t.avg != null; }); if (nat.length){ var gap = Math.round(nat.reduce(function(a, t){ return a + (t.s - t.avg); }, 0) / nat.length); memo.push('주간테스트 ' + nat.length + '회 — 전국 평균과 <b>' + (gap >= 0 ? '+' : '') + gap + '점</b> 차이'); }
  if (X.stuck) memo.push('학생앱 «막힌 문제» 표시 ' + X.stuck + '개 · 아하노트 질문 ' + X.aha.n + '건' + (X.stuck > X.aha.n * 3 ? ' → 막힌 것의 일부만 질문으로 올라옵니다' : ''));
  calls.forEach(function(c){ if (c.st === 'absent') memo.push('리커버리 ' + crMD(c.date) + ' 결석' + (c.why ? '(' + lrE(c.why) + ')' : '') + ' · 학습지 채점 없음'); else if (c.st === 'none' || c.st === 'noshow') memo.push('리커버리 ' + crMD(c.date) + (c.st === 'noshow' ? ' 노쇼' : ' 호출') + ' · 학습지 채점 없음'); });
  if (X.att.absent) memo.push('결석 ' + X.att.absent + '번' + (X.att.why.length ? ' (' + lrE(X.att.why.join(' · ')) + ')' : '') + (X.att.makeup ? ' · 보강 ' + X.att.makeup + '번' : ''));
  if (good.length >= 2 && tAvg != null && tAvg < 60) memo.push('성실도는 높은데 점수가 안 따라옵니다 → «양은 충분, 채점·오답 단계»로 상담 방향');
  if (!memo.length) memo.push('특별히 짚을 것이 없습니다.');
  X.memo = memo;
  return X;
}
function lrE(s){ return crE(s); }
function lrX(st){ var P = lrPeriod(st), d = LR.data[lrKey(st, P)]; if (!d) return null; try { return lrCompute(st, d); } catch(e){ console.error(e); return null; } }

/* ── 그래프 ── */
function lrWeekChart(X){
  var d = X.weeks, W = 480, H = 210, L = 34, B = 26, T = 18, mx = Math.max.apply(null, d.map(function(w){ return w.n; }).concat([40]));
  var step = mx > 300 ? 100 : (mx > 120 ? 50 : 20); mx = Math.ceil(mx / step) * step;
  var bw = (W - L - 8) / d.length, Y = function(v){ return H - B - (v / mx) * (H - B - T); }, t0 = crT(d[0].wk), s = '';
  var xOf = function(day){ return L + Math.max(0, Math.min(d.length, (crT(day) - t0) / 604800000)) * bw; };
  X.win.forEach(function(w, i){ var a = xOf(w.from), z = xOf(crAdd(w.to, 1)); if (z - a < 2) return;
    var right = a > W * 0.6;
    s += sR(a, T, z - a, H - B - T, '#ffe9d2', 0.65, 0, w.label + ' ' + crMD(w.from) + '~' + crMD(w.to))
      + sT(right ? Math.min(W - 6, z - 3) : Math.max(L + 4, a + 3), T + 10 + (i % 2) * 11, w.label + ' ' + crMD(w.from) + '~' + crMD(w.to), { fs: 9.5, c: '#b45309', a: right ? 'end' : 'start' }); });
  for (var v = 0; v <= mx; v += step) s += sL(L, Y(v), W - 4, Y(v), CRC.grid, 1) + sT(L - 6, Y(v) + 4, String(v), { a: 'end' });
  var every = d.length > 14 ? 2 : 1;
  d.forEach(function(r, i){ var x = L + i * bw + Math.min(5, bw * 0.15), w = bw - Math.min(10, bw * 0.3);
    if (r.n){ s += sR(x, Y(r.n), w, Y(r.ok) - Y(r.n), '#a9bddb', null, 2, crMD(r.wk) + ' 주 · 틀림·모름 ' + (r.n - r.ok)) + sR(x, Y(r.ok), w, Y(0) - Y(r.ok), '#15233b', null, 0, crMD(r.wk) + ' 주 · 맞음 ' + r.ok)
      + sT(x + w / 2, Y(r.n) - 4, String(r.n), { fs: 10, c: '#15233b', w: 700 }); }
    if (i % every === 0) s += sT(x + w / 2, H - 9, crMD(r.wk), { fs: 10 }); });
  return sSvg(W, H, s, '주마다 푼 문제 수');
}
function lrMini(X, f, mx, color, fmt, label){
  var d = X.weeks, W = 300, H = 120, L = 6, B = 20, T = 14, bw = (W - L * 2) / d.length, Y = function(v){ return H - B - (v / mx) * (H - B - T); }, s = sL(L, Y(0), W - L, Y(0), CRC.grid, 1);
  var every = d.length > 8 ? 2 : 1;
  d.forEach(function(r, i){ var v = f(r), x = L + i * bw + 3, w = Math.max(2, bw - 6);
    if (v){ s += sR(x, Y(Math.min(mx, v)), w, Y(0) - Y(Math.min(mx, v)), color, null, 2, crMD(r.wk) + ' 주 · ' + fmt(v)) + sT(x + w / 2, Y(Math.min(mx, v)) - 3, fmt(v), { fs: 9.5, c: '#15233b' }); }
    if (i % every === 0) s += sT(x + w / 2, H - 6, crMD(r.wk), { fs: 9 }); });
  return sSvg(W, H, s, label);
}
function lrTestChart(X){
  var d = X.tests.slice(-10), W = 480, H = 180, L = 34, B = 24, T = 14, Y = function(v){ return H - B - (v / 100) * (H - B - T); };
  var Xp = function(i){ return d.length < 2 ? (L + W) / 2 : L + 28 + i * ((W - L - 56) / (d.length - 1)); }, s = '';
  [0, 25, 50, 75, 100].forEach(function(v){ s += sL(L, Y(v), W - 4, Y(v), CRC.grid, 1) + sT(L - 6, Y(v) + 4, String(v), { a: 'end' }); });
  if (LR.showAvg){ var ap = []; d.forEach(function(r, i){ if (r.avg != null) ap.push([Xp(i), Y(r.avg)]); else { s += sP(ap, CRC.avg, 2, '4 3'); ap = []; } }); s += sP(ap, CRC.avg, 2, '4 3'); }
  s += sP(d.map(function(r, i){ return [Xp(i), Y(r.s)]; }), '#e0670b', 2.5);
  d.forEach(function(r, i){ s += sC(Xp(i), Y(r.s), 4.5, '#e0670b', crMD(r.d) + ' · ' + r.s + '점 · ' + r.t) + sT(Xp(i), Y(r.s) + (r.s < 12 ? -9 : 17), String(r.s), { fs: 11, w: 700, c: '#15233b' }) + sT(Xp(i), H - 7, crMD(r.d), { fs: 10 }); });
  return sSvg(W, H, s, '주간테스트 점수');
}
function lrTierChart(X){
  var t = X.race.tiers, row = X.race.row, W = 480, H = 58, L = 8, R = W - 8, top = Math.max(row.pts * 1.08, (t.length ? t[t.length - 1].at : 0) * 1.09, 100);
  var Xp = function(v){ return L + (v / top) * (R - L); }, s = sR(L, 22, R - L, 10, CRC.grid, null, 5) + sR(L, 22, Math.max(4, Xp(row.pts) - L), 10, '#15233b', null, 5);
  t.forEach(function(r){ s += sL(Xp(r.at), 19, Xp(r.at), 35, '#fff', 2) + sT(Xp(r.at) + 3, 49, r.n, { a: 'start', fs: 9.5 }); });
  s += sC(Xp(row.pts), 27, 7, '#e0670b') + sT(Math.max(40, Math.min(W - 40, Xp(row.pts))), 13, lrN(row.pts) + '점', { fs: 11, w: 700, c: '#15233b' });
  return sSvg(W, H, s, '리그 눈금 위의 내 점수');
}
function lrHb(rows){ return rows.map(function(r){ return '<div class="lr-hb"><span>' + r[0] + '</span><div class="tr"><i style="width:' + Math.max(0, Math.min(100, r[1])) + '%;background:' + r[3] + '"></i></div><span class="v"><b>' + r[2] + '</b></span></div>'; }).join(''); }

/* ── 보고서 한 장 ── */
var LR_CSS = '.lr{font-family:"Noto Sans KR",-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;color:#15233b;max-width:1000px;margin:0 auto;display:flex;flex-direction:column;gap:12px;font-size:14px;line-height:1.55;font-variant-numeric:tabular-nums}'
  + '.lr *{box-sizing:border-box}.lr-top{background:#15233b;color:#fff;border-radius:10px;padding:14px 18px;display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end}'
  + '.lr-top .br{font-size:11px;letter-spacing:.12em;color:#b9c5db;font-weight:700}.lr-top h1{margin:2px 0 0;font-size:23px;font-weight:900;color:#fff}.lr-top .wh{font-size:13px;color:#dbe3f1;text-align:right}'
  + '.lr-one{border-left:4px solid #e0670b;background:#fff7ef;padding:10px 14px;border-radius:0 8px 8px 0;font-size:15px;font-weight:500}'
  + '.lr-sum{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px}.lr-sum>div{background:#fff;border:1px solid #e3e7ee;border-radius:10px;padding:9px 11px;min-width:0}'
  + '.lr-sum span{display:block;font-size:12px;color:#5f6b80}.lr-sum b{display:block;font-size:24px;font-weight:900;line-height:1.2}.lr-sum small{display:block;font-size:11.5px;color:#5f6b80}.lr-sum small.up{color:#0d9488;font-weight:700}.lr-sum small.dn{color:#b45309;font-weight:700}'
  + '.lr-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.lr-g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}'
  + '.lr-card{background:#fff;border:1px solid #e3e7ee;border-radius:10px;padding:12px 14px 10px;min-width:0}.lr-card h3{margin:0;font-size:14.5px;font-weight:900;color:#15233b}'
  + '.lr-take{margin:1px 0 8px;font-size:12.5px;color:#5f6b80}.lr-take b{color:#15233b}.lr-note{font-size:12px;color:#5f6b80;margin:6px 0 0}'
  + '.lr-legend{display:flex;gap:12px;font-size:11.5px;color:#5f6b80;margin-top:4px;flex-wrap:wrap}.lr-legend i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:4px;vertical-align:-1px}'
  + '.lr table{border-collapse:collapse;width:100%;font-size:12.5px}.lr th{font-weight:700;color:#5f6b80;text-align:left;border-bottom:1px solid #e3e7ee;padding:5px 6px;white-space:nowrap}.lr td{border-bottom:1px solid #eceff4;padding:6px;vertical-align:middle}.lr td.r,.lr th.r{text-align:right}'
  + '.lr-hb{display:grid;grid-template-columns:104px 1fr 62px;gap:8px;align-items:center;font-size:12.5px;margin:5px 0}.lr-hb .tr{background:#eceff4;border-radius:4px;height:14px;overflow:hidden}.lr-hb .tr i{display:block;height:100%;border-radius:4px}.lr-hb .v{text-align:right}'
  + '.lr-rc{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.lr-rc>div{border:1.5px solid #e3e7ee;border-radius:9px;padding:8px 10px;font-size:12px}.lr-rc>div b{display:block;font-size:14px}.lr-rc .done{border-color:#0d9488}.lr-rc .miss{border-color:#e5c7a6;background:#fffaf4}.lr-rc .low{border-color:#b45309}'
  + '.lr-pill{display:inline-block;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700}.lr-pill.ok{background:#e1f3f1;color:#0b6f66}.lr-pill.wa{background:#fdf0dc;color:#b45309}.lr-pill.no{background:#eef0f4;color:#5f6b80}.lr-pill.bd{background:#fde8e8;color:#c81e1e}'
  + '.lr textarea{width:100%;min-height:96px;border:1px dashed #c9d1de;border-radius:8px;padding:8px 10px;background:#f7f8fb;font:inherit;font-size:13px;color:#15233b;resize:vertical;margin-top:6px}.lr-txt{white-space:pre-wrap;font-size:13px;margin-top:6px}'
  + '.lr-memo{border:1.5px dashed #c81e1e;border-radius:10px;padding:10px 14px;background:#fff8f8}.lr-memo h3{margin:0 0 4px;font-size:13.5px;color:#c81e1e}.lr-memo ul{margin:0;padding-left:18px;font-size:12.5px}'
  + '.lr-prev{font-size:12.5px;color:#5f6b80;background:#f7f8fb;border-radius:8px;padding:7px 12px}.lr-prev b{color:#15233b}'
  + '.lr-foot{font-size:11px;color:#5f6b80;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}'
  + '.lr-chip{font-family:inherit;font-size:12.5px;font-weight:800;border-radius:9px;padding:6px 11px;cursor:pointer;border:1.5px solid #cbd5e1;background:#fff;color:#475569}.lr-chip.on{background:#15233b;color:#fff;border-color:#15233b}.lr-chip.act{background:#e0670b;color:#fff;border-color:#e0670b}'
  + '.lr-all{width:100%;border-collapse:collapse;font-size:12.5px;background:#fff;font-variant-numeric:tabular-nums}.lr-all th{font-weight:800;color:#5f6b80;text-align:left;border-bottom:1.5px solid #e3e7ee;padding:7px 8px;white-space:nowrap;position:sticky;top:0;background:#fff}.lr-all td{border-bottom:1px solid #eceff4;padding:7px 8px}.lr-all td.r,.lr-all th.r{text-align:right}.lr-all tr.row{cursor:pointer}.lr-all tr.row:hover{background:#f7f8fb}.lr-all .bad{color:#c81e1e;font-weight:800}'
  + '@media (max-width:820px){.lr-sum{grid-template-columns:repeat(3,minmax(0,1fr))}.lr-g2,.lr-g3{grid-template-columns:minmax(0,1fr)}.lr-rc{grid-template-columns:repeat(2,minmax(0,1fr))}}';
var LR_PRINT_CSS = '@page{size:A4;margin:8mm 8mm 9mm}body{margin:0;padding:0;background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
  + '.lr{max-width:none;gap:7px;font-size:11.5px;line-height:1.45;break-after:page}.lr:last-child{break-after:auto}'
  + '.lr-sum{grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:6px}.lr-g2{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px}.lr-g3{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px}.lr-rc{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:6px}'
  + '.lr-top{padding:8px 12px}.lr-top h1{font-size:18px}.lr-top .wh{font-size:10.5px}.lr-one{font-size:12px;padding:6px 10px}.lr-sum>div{padding:5px 8px}.lr-sum b{font-size:17px}.lr-sum span,.lr-sum small{font-size:9.5px}'
  + '.lr-card{padding:7px 9px 5px}.lr-card h3{font-size:12px}.lr-take{font-size:10px;margin:0 0 3px}.lr-note{font-size:9.5px;margin:3px 0 0}.lr table{font-size:10px}.lr td,.lr th{padding:3px 4px}.lr-hb{font-size:10px;margin:3px 0;grid-template-columns:84px 1fr 50px}.lr-hb .tr{height:10px}'
  + '.lr-rc>div{font-size:9.5px;padding:5px 7px}.lr-rc>div b{font-size:11.5px}.lr-txt{font-size:10.5px}.lr-legend{font-size:9.5px}.lr-prev{font-size:10px;padding:4px 9px}.lr-card,.lr-sum,.lr-top,.lr-one{break-inside:avoid}';
function lrReport(X, mode){
  var st = X.st, P = X.P, scr = mode !== 'print', key = lrKey(st, P), h = '<div class="lr">';
  h += '<div class="lr-top"><div><div class="br">LUMEN MATH · 루멘 리포트</div><h1>' + lrE(st.name) + ' 학생</h1></div><div class="wh">' + lrE(st.school || '') + ' ' + lrE(lrGK(st)) + (st.group ? ' · ' + lrE(st.group) + '반' : '') + '<br>' + lrE(P.label) + ' · ' + crMD(P.from) + ' ~ ' + crMD(P.to) + ' (' + X.days + '일)</div></div>';
  h += '<div class="lr-one">' + X.one + '</div>';
  var R = X.race, sm = function(t, v, sub, cls){ return '<div><span>' + t + '</span><b>' + v + '</b><small' + (cls ? ' class="' + cls + '"' : '') + '>' + (sub || '&nbsp;') + '</small></div>'; };
  h += X.cardsHtml ? X.cardsHtml : '<div class="lr-sum">'   /* v19-224: 칸마다 양호·보통·부족 */
    + (X.avgCard ? sm('푼 문제', lrN(X.n), X.avgCard.n[0], X.avgCard.n[1]) + sm('정답률', X.rate == null ? '—' : X.rate + '%', X.avgCard.r[0], X.avgCard.r[1]) :   /* v19-223: 평균 고르기 */
    sm('푼 문제', lrN(X.n), R && R.avgN ? '학원 평균 ' + lrN(R.avgN) : '채점한 날 ' + X.actDays + '일', R && R.avgN ? (X.n >= R.avgN ? 'up' : 'dn') : '')
      + sm('정답률', X.rate == null ? '—' : X.rate + '%', R && R.avgRate != null ? '학원 평균 ' + R.avgRate + '%' : '맞음 ' + lrN(X.ok), R && R.avgRate != null && X.rate != null ? (X.rate >= R.avgRate ? 'up' : 'dn') : ''))
    + sm('리커버리', X.rcCall ? X.rcCall + '번' : '없음', X.rcCall ? '학습지 ' + X.rcDone + '번 완료' : '호출되지 않음', X.rcCall && X.rcDone === X.rcCall ? 'up' : '')
    + sm('아하노트', X.aha.n + '건', X.aha.n ? X.aha.res + '건 해결' : '')
    + sm('하브루타 녹음', X.rec.n + '회', X.rec.wkAll ? X.rec.wkAll + '주 연속 제출' : '', X.rec.wkAll ? 'up' : '')
    + sm('플래너', X.pl.days + '일', X.pl.avg == null ? '' : '평균 ' + X.pl.avg + '점') + '</div>';
  if (X.prev){ var p = X.prev.nums, dl = function(a, b, u){ if (a == null || b == null) return ''; var v = Math.round((b - a) * 10) / 10; return ' <b style="color:' + (v >= 0 ? '#0d9488' : '#b45309') + '">' + (v >= 0 ? '+' : '') + v + u + '</b>'; };
    h += '<div class="lr-prev">지난 보고서(<b>' + lrE(X.prev.label || '') + '</b>) 대비 — 주마다 푼 문제 ' + (p.perWk == null ? '—' : p.perWk) + ' → ' + X.nums.perWk + dl(p.perWk, X.nums.perWk, '') + ' · 정답률 ' + (p.rate == null ? '—' : p.rate + '%') + ' → ' + (X.rate == null ? '—' : X.rate + '%') + dl(p.rate, X.rate, '%p')
      + ' · 주마다 녹음 ' + (p.recWk == null ? '—' : p.recWk) + ' → ' + X.nums.recWk + dl(p.recWk, X.nums.recWk, '') + (p.hwC != null && X.hw ? ' · 숙제 채점 단계 ' + p.hwC + '% → ' + X.hw.c + '%' + dl(p.hwC, X.hw.c, '%p') : '') + '</div>'; }
  /* 문제 풀이 */
  var best = X.weeks.slice().sort(function(a, z){ return z.n - a.n; })[0], winTxt = X.win.length ? X.win.map(function(w){ return lrE(w.label) + ' ' + crMD(w.from) + '~' + crMD(w.to); }).join(' · ') : '';
  h += '<div class="lr-g2"><div class="lr-card"><h3>주마다 푼 문제</h3><p class="lr-take">' + (best && best.n ? '가장 많이 푼 주는 ' + crMD(best.wk) + ' 주 <b>' + best.n + '문제</b>, 한 주 평균 <b>' + X.nums.perWk + '문제</b>입니다.' : '이 기간에 채점된 문제가 없습니다.') + '</p>' + lrWeekChart(X)
    + '<div class="lr-legend"><span><i style="background:#15233b"></i>맞음</span><span><i style="background:#a9bddb"></i>틀림·모름</span>' + (winTxt ? '<span><i style="background:#ffe9d2"></i>' + winTxt + '</span>' : '') + '</div></div>';
  var lvC = ['#0d9488', '#0d9488', '#15233b', '#b45309'], lvs = X.lv.filter(function(l){ return l.n > 0; });
  h += '<div class="lr-card"><h3>난이도별 정답률</h3><p class="lr-take">' + (X.lv[3].n >= 20 ? '최상 난이도 <b>' + X.lv[3].n + '문제에 도전</b>했고 그중 ' + X.hard + '%를 맞혔습니다.' : (lvs.length ? '가장 많이 푼 난이도는 <b>' + lvs.slice().sort(function(a, z){ return z.n - a.n; })[0].t + '</b>입니다.' : '기록이 없습니다.')) + '</p>'
    + lrHb(X.lv.map(function(l, i){ var r = lrPct(l.ok, l.n); return [l.t + ' · ' + lrN(l.n) + '문제', r || 0, r == null ? '—' : r + '%', lvC[i]]; }))
    + (X.hi ? '<p class="lr-note">푼 문제 중 ' + lrN(X.hi) + '문제(' + lrPct(X.hi, Math.max(1, X.bookN + X.wsN)) + '%)는 고등 과정 문제입니다.</p>' : '') + '</div></div>';
  h += '<div class="lr-g2"><div class="lr-card"><h3>교재별 기록</h3><p class="lr-take">교재 ' + X.books.length + '권 ' + lrN(X.bookN) + '문제 + 학습지 ' + X.sheetN + '장 ' + lrN(X.wsN) + '문제.</p>';
  if (X.books.length){ h += '<table><tr><th>교재</th><th class="r">문제</th><th class="r">정답률</th><th>기간</th></tr>' + X.books.slice(0, 6).map(function(b){ return '<tr><td>' + lrE(b.name) + '</td><td class="r">' + lrN(b.n) + '</td><td class="r">' + lrPct(b.ok, b.n) + '%</td><td>' + crMD(b.first) + '~' + crMD(b.last) + '</td></tr>'; }).join('') + '</table>'; }
  h += '</div>';
  if (R){ var row = R.row, nx = R.tiers.filter(function(t){ return t.at > row.pts; })[0];
    h += '<div class="lr-card"><h3>진도 레이스 결과</h3><p class="lr-take">리그 <b>' + lrE(row.label || row.tierName || '') + '</b> · ' + lrN(row.pts) + '점.' + (nx ? ' 다음 리그 ' + lrE(nx.n) + '까지 ' + lrN(nx.at - row.pts) + '점 남기고 마쳤습니다.' : ' 가장 높은 리그입니다.') + '</p>' + lrTierChart(X)
      + '<table style="margin-top:6px"><tr><td>채점한 날</td><td class="r"><b>' + row.days + '일</b> / ' + X.days + '일</td></tr>' + (row.bonus ? '<tr><td>플래너 꾸준함·시험 대비 보너스</td><td class="r"><b>+' + lrN(row.bonus) + '점</b></td></tr>' : '') + (row.hard ? '<tr><td>어려운 문제 도전</td><td class="r"><b>' + lrN(row.hard) + '문제</b></td></tr>' : '') + '</table></div>'; }
  else h += '<div class="lr-card"><h3>공부한 날</h3><p class="lr-take">' + X.days + '일 가운데 문제를 채점한 날 <b>' + X.actDays + '일</b>, 플래너를 쓴 날 <b>' + X.pl.days + '일</b>입니다.</p>'
    + lrHb([['채점한 날', lrPct(X.actDays, X.days), X.actDays + '일', '#15233b'], ['플래너 쓴 날', lrPct(X.pl.days, X.days), X.pl.days + '일', '#0d9488']]) + '</div>';
  h += '</div>';
  /* 리커버리 */
  if (X.rcBox) h += X.rcBox(scr);   /* v19-225: 학원이 따로 챙긴 보충 상자 */
  else if (X.rc.length){ h += '<div class="lr-card"><h3>리커버리 참여</h3><p class="lr-take">리커버리에 <b>' + X.rcCall + '일</b> 불렸고 그중 <b>' + X.rcDone + '일</b> 참여했습니다. 보충 학습지는 모두 <b>' + (X.rcSheetN || 0) + '번 시도 · ' + lrN(X.rcQ) + '문제</b>입니다.</p><div class="lr-rc">'
    + X.rc.slice(-8).map(function(c){ var lab = { done: ['ok', '완료'], low: ['wa', '완료 · 다시 볼 것'], mark: ['ok', '참여'], absent: ['no', '결석' + (scr && c.why ? '(' + lrE(c.why) + ')' : '')], noshow: ['no', '불참'], none: ['no', '학습지 채점 없음'] }[c.st];
      return '<div class="' + (c.st === 'done' || c.st === 'mark' ? 'done' : c.st === 'low' ? 'low' : 'miss') + '"><span class="lr-pill ' + lab[0] + '">' + lab[1] + '</span><b>' + crMD(c.date) + '</b>' + (c.score != null ? '주간테스트 ' + c.score + '점 →<br>' : '')
        + (c.sheet && c.sheet.n ? '학습지 ' + (c.shN > 1 ? c.shN + '번 시도 · ' : '') + c.sheet.n + '문제 · ' + c.rate + '%' : (c.wsN ? '학습지 ' + c.wsN + '문제 · 채점 없음' : '학습지 없음')) + '</div>'; }).join('') + '</div></div>'; }
  /* 아하 · 녹음 · 플래너 */
  var emx = X.aha.err[0] ? X.aha.err[0].n : 1;
  h += '<div class="lr-g3"><div class="lr-card"><h3>아하노트</h3><p class="lr-take">' + (X.aha.n ? '질문 ' + (X.aha.kinds.ask || 0) + '건' + (X.aha.kinds.explore ? ' · 탐구 ' + X.aha.kinds.explore + '건' : '') + '.' + (X.aha.err[0] ? ' 가장 많은 틀린 이유는 <b>' + lrE(X.aha.err[0].t) + '</b>.' : '') : '이 기간에 올린 아하노트가 없습니다.') + '</p>'
    + (X.aha.err.length ? lrHb(X.aha.err.map(function(e){ return [lrE(e.t), e.n * 100 / emx, e.n + '건', '#e0670b']; })) : lrMini(X, function(w){ return w.aha; }, Math.max(4, Math.max.apply(null, X.weeks.map(function(w){ return w.aha; }))), '#e0670b', function(v){ return String(v); }, '주마다 아하노트'))
    + (X.aha.pts ? '<p class="lr-note">아하 리그 점수 ' + X.aha.pts + '점</p>' : '') + '</div>';
  h += '<div class="lr-card"><h3>하브루타 녹음</h3><p class="lr-take">' + (X.rec.n ? '주마다 평균 <b>' + X.nums.recWk + '회</b>' + (X.rec.wkAll ? ', 한 주도 빠지지 않았습니다.' : ' 제출했습니다.') : '이 기간에 낸 녹음이 없습니다.') + '</p>'
    + lrMini(X, function(w){ return w.rec; }, Math.max(7, Math.max.apply(null, X.weeks.map(function(w){ return w.rec; }))), '#0d9488', function(v){ return String(v); }, '주마다 녹음 제출')
    + (X.rec.titles.length ? '<p class="lr-note">최근 주제: ' + lrE(X.rec.titles.join(' · ')) + '</p>' : '') + '</div>';
  var pw = X.weeks.filter(function(w){ return w.plAvg != null; });
  h += '<div class="lr-card"><h3>플래너</h3><p class="lr-take">' + (X.pl.days ? X.days + '일 중 <b>' + X.pl.days + '일</b> 썼고 평균 <b>' + X.pl.avg + '점</b>' + (pw.length > 2 ? ' (첫 주 ' + pw[0].plAvg + ' → 마지막 주 ' + pw[pw.length - 1].plAvg + ')' : '') + '.' : '이 기간에 쓴 플래너가 없습니다.') + '</p>'
    + lrMini(X, function(w){ return w.plAvg; }, 10, '#15233b', function(v){ return v.toFixed(1); }, '주마다 플래너 평균')
    + (X.sg.length ? '<p class="lr-note">최근 ' + X.sg.slice(-3).length + '주 순공시간 주 ' + X.sg.slice(-3).map(function(s){ return (Math.round(s.total / 6) / 10) + '시간'; }).join(' · ') + ' (수학 ' + X.sg.slice(-3).map(function(s){ return (Math.round(s.math / 6) / 10); }).join(' · ') + '시간)</p>' : '') + '</div></div>';
  /* 테스트 · 숙제 */
  var hasAvg = LR.showAvg && X.tests.some(function(t){ return t.avg != null; });
  h += '<div class="lr-g2"><div class="lr-card"><h3>테스트</h3><p class="lr-take">' + (X.tests.length ? '주간테스트 ' + X.tests.length + '회, 점수 <b>' + Math.min.apply(null, X.tests.map(function(t){ return t.s; })) + '~' + Math.max.apply(null, X.tests.map(function(t){ return t.s; })) + '점</b>.' : '이 기간의 주간테스트 기록이 없습니다.')
    + (X.school.length ? ' 학교 ' + X.school.map(function(s){ return lrE(s.t.trim()) + ' 수학 <b>' + lrE(s.s) + '점</b>'; }).join(' · ') + '.' : '') + '</p>' + (X.tests.length ? lrTestChart(X) + '<div class="lr-legend"><span><i style="background:#e0670b"></i>내 점수</span>' + (hasAvg ? '<span><i style="background:#9aa5b5"></i>전국 평균</span>' : '') + '</div>' : '') + '</div>';
  h += '<div class="lr-card"><h3>수업·숙제</h3>' + (X.hw ? '<p class="lr-take">수업 ' + X.hw.n + '번의 숙제 평균입니다.' + (X.hw.c < 50 && X.hw.p >= 60 ? ' <b>풀이는 하는데 채점 단계가 낮습니다.</b>' : '') + '</p>' + lrHb([['풀이', X.hw.p, X.hw.p + '%', '#15233b'], ['채점', X.hw.c, X.hw.c + '%', X.hw.c < 50 ? '#b45309' : '#0d9488'], ['오답 정리', X.hw.w, X.hw.w + '%', '#0d9488']]) : '<p class="lr-take">이 기간의 숙제 체크 기록이 없습니다.</p>')
    + '<table style="margin-top:8px"><tr><td>출결</td><td class="r">' + (X.att.absent ? '결석 ' + X.att.absent + '번' + (X.att.makeup ? ' · 보강 ' + X.att.makeup + '번' : '') : '결석 없음') + '</td></tr><tr><td>VOD 강의</td><td class="r">' + (X.vod.videos ? X.vod.videos + '편 · ' + X.vod.min + '분 시청' : '시청 기록 없음') + '</td></tr></table></div></div>';
  /* 한마디 · 계획 */
  var op = LR.op[key] != null ? LR.op[key] : X.opDef, pl = LR.plan[key] != null ? LR.plan[key] : X.planDef;
  h += '<div class="lr-g2"><div class="lr-card"><h3>원장 선생님 한마디</h3>' + (scr ? '<textarea id="lr-op" oninput="LR.op[\'' + key + '\']=this.value">' + lrE(op) + '</textarea><p class="lr-note">숫자로 만든 초안입니다. 고쳐 쓰시면 인쇄에 그대로 나갑니다. <button type="button" class="lr-chip" style="padding:2px 8px;font-size:11.5px" onclick="lrAi()"' + (LR.ai ? ' disabled' : '') + '>' + (LR.ai ? '⏳ 다듬는 중…' : '✨ 문장 다듬기') + '</button></p>' : '<div class="lr-txt">' + lrE(op) + '</div>') + '</div>'
    + '<div class="lr-card"><h3>다음 달 계획</h3>' + (scr ? '<textarea id="lr-plan" oninput="LR.plan[\'' + key + '\']=this.value">' + lrE(pl) + '</textarea>' : '<div class="lr-txt">' + crLines(pl).map(function(l){ return '· ' + lrE(l); }).join('\n') + '</div>') + '</div></div>';
  if (scr && CR.memo) h += '<div class="lr-memo"><h3>🔒 원장만 보는 상담 준비 메모 — 인쇄·PDF 에서 빠집니다</h3><ul>' + X.memo.map(function(m){ return '<li>' + m + '</li>'; }).join('') + '</ul></div>';
  h += '<div class="lr-foot"><span>루멘수학 · 옥길동</span><span>자료: 매쓰플랫 채점 기록 · 루멘 학원앱·학생앱 · ' + crToday() + ' 기준</span></div>';
  return h + '</div>';
}

/* ── 기록(인쇄·저장) ── */
function lrLogSet(P, code, what){
  var C = LR.common; if (!C) return Promise.resolve();
  C.log.p = C.log.p || {}; var a = C.log.p[P.key] = C.log.p[P.key] || {}; (a[code] = a[code] || {})[what] = new Date().toISOString();
  var ks = Object.keys(C.log.p).sort(); while (ks.length > 12) delete C.log.p[ks.shift()];
  C.log.upd = new Date().toISOString();
  try { return Promise.resolve(supaSetItem('lumrep_log', C.log)).catch(function(){}); } catch(e){ return Promise.resolve(); }
}
async function lrSaveRec(st, X, extra){
  var sb = getSupaClient(), code = lrCode(st), key = 'lumrep_' + code, k = lrKey(st, X.P);
  var rec = { at: new Date().toISOString(), pk: X.P.pk, from: X.P.from, to: X.P.to, label: X.P.label, nums: X.nums, op: LR.op[k] != null ? LR.op[k] : X.opDef, plan: LR.plan[k] != null ? LR.plan[k] : X.planDef };
  if (extra) Object.keys(extra).forEach(function(q){ rec[q] = extra[q]; });
  var list = [];
  if (sb){ var r = await sb.from('lumen_store').select('value').eq('key', key); var v = r && r.data && r.data[0] ? r.data[0].value : null; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } } list = (v && v.list) || []; }
  list = list.filter(function(o){ return !(o.pk === rec.pk && o.from === rec.from && o.to === rec.to); }); list.push(rec); list = list.slice(-24);
  await supaSetItem(key, { list: list, upd: rec.at });
  if (LR.data[k]) LR.data[k].saved = list;
  LR.savedAt[k] = rec.at; await lrLogSet(X.P, code, 'save');
  return rec;
}
window.lrSave = function(){
  var st = cn2Stu(), X = st ? lrX(st) : null; if (!X || LR.saving) return;
  LR.saving = true; render();
  lrSaveRec(st, X).then(function(){ LR.saving = false; try { ahaToast('📘 루멘 리포트 저장 — 다음 보고서에 «지난 보고서 대비»가 나옵니다'); } catch(e){} render(); },
    function(e){ LR.saving = false; alert('저장 실패: ' + ((e && e.message) || e)); render(); });
};
function lrPrintDoc(w, title, body){
  w.document.open();
  w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>' + lrE(title) + '</title><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700;900&display=swap"><style>' + LR_CSS + LR_PRINT_CSS + '</style></head><body>' + body + '</body></html>');
  w.document.close(); setTimeout(function(){ try { w.focus(); w.print(); } catch(e){} }, 900);
}
window.lrPrint = function(ids){
  var list = (ids && ids.length) ? cn2Roster().filter(function(s){ return ids.indexOf(s.id) >= 0; }) : [cn2Stu()].filter(Boolean);
  if (!list.length) return;
  var w = window.open('', '_blank'); if (!w){ try { plToast('⚠ 팝업이 막혔습니다 — 브라우저에서 팝업을 허용해 주세요'); } catch(e){} return; }
  try { w.document.write('<p style="font-family:sans-serif;padding:30px">📘 보고서 ' + list.length + '장을 준비하는 중…</p>'); } catch(e){}
  (async function(){
    var body = '', done = [];
    for (var i = 0; i < list.length; i++){ var st = list[i]; try { await lrLoad(st); var X = lrX(st); if (X){ body += lrReport(X, 'print'); done.push([st, X]); } } catch(e){ console.error(e); } }
    if (!body){ try { w.close(); } catch(e){} alert('인쇄할 보고서를 만들지 못했습니다.'); return; }
    lrPrintDoc(w, (done.length === 1 ? done[0][0].name + ' ' : '') + '루멘 리포트 ' + done[0][1].P.label, body);
    for (var j = 0; j < done.length; j++){ var C = LR.common; if (C){ C.log.p = C.log.p || {}; var a = C.log.p[done[j][1].P.key] = C.log.p[done[j][1].P.key] || {}; (a[lrCode(done[j][0])] = a[lrCode(done[j][0])] || {}).print = new Date().toISOString(); } }
    if (done.length) await lrLogSet(done[0][1].P, lrCode(done[0][0]), 'print');
    try { if (VIEW === 'counsel') render(); } catch(e){}
  })();
};
/* ✨ 문장 다듬기 — 숫자와 초안만 보낸다(학생 이름·학교는 보내지 않는다) */
window.lrAi = async function(){
  var st = cn2Stu(), X = st ? lrX(st) : null; if (!X || LR.ai) return;
  var apiKey = ''; try { apiKey = localStorage.getItem('or_api_key') || ''; } catch(e){}
  if (!apiKey){ alert('설정에 Claude API 키가 필요합니다.'); return; }
  var k = lrKey(st, X.P), el = document.getElementById('lr-op'), cur = (el ? el.value : (LR.op[k] != null ? LR.op[k] : X.opDef));
  var prompt = '한국 수학학원 원장이 학부모께 드리는 학습 보고서의 «원장 한마디»를 다듬어 줘.\n- 기간 ' + X.days + '일 · 푼 문제 ' + X.n + ' · 정답률 ' + X.rate + '% · 리커버리 ' + X.rcCall + '번 중 ' + X.rcDone + '번 완료 · 아하노트 ' + X.aha.n + '건 · 녹음 ' + X.rec.n + '회 · 플래너 ' + X.pl.days + '일 평균 ' + X.pl.avg + '점'
    + (X.hw ? ' · 숙제 풀이 ' + X.hw.p + '% 채점 ' + X.hw.c + '% 오답 ' + X.hw.w + '%' : '') + '\n- 잘한 점: ' + X.good.map(function(g){ return g[1]; }).join(' / ') + '\n- 보완할 점: ' + X.weak.map(function(g){ return g[1]; }).join(' / ') + '\n- 초안: ' + cur
    + '\n규칙: 3~4문장. 노력한 점을 먼저, 보완할 점은 한 가지만 구체적으로, 마지막은 다음 달에 학원이 할 일. 숫자는 바꾸지 말 것. 학생 이름은 쓰지 말고 «학생»도 쓰지 말 것(주어 생략). 원장이 직접 쓴 것처럼 짧고 담백하게 — 과한 칭찬·상투어 금지. 본문만 출력.';
  LR.ai = true; LR.op[k] = cur; render();
  try {
    var call = function(model){ return fetch('https://api.anthropic.com/v1/messages', { method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' },
      body: JSON.stringify({ model: model, max_tokens: 500, messages: [{ role: 'user', content: prompt }] }) }); };
    var resp = await call('claude-sonnet-5-5'); if (!resp.ok && (resp.status === 404 || resp.status === 400)) resp = await call('claude-sonnet-4-6');
    var j = await resp.json(); var txt = j && j.content && j.content[0] && j.content[0].text;
    if (!txt) throw new Error((j && j.error && j.error.message) || '응답이 비었습니다');
    LR.op[k] = String(txt).trim();
  } catch(e){ alert('다듬기 실패: ' + ((e && e.message) || e)); }
  LR.ai = false; render();
};

/* ── 📋 전체 표 ── */
function lrAllKey(){ var P = lrPeriod(null); return P.key; }
async function lrAllLoad(force){
  if (LR.allBusy) return; await lrCommon();
  var P0 = lrPeriod(null), ak = P0.key; if (LR.all[ak] && !force) return;
  LR.allBusy = true; LR.allProg = '준비 중…'; try { render(); } catch(e){}
  var out = {}, sb = getSupaClient(), ros = cn2Roster().filter(function(s){ return lrCode(s); });
  try {
    var t0 = lrIso(P0.from), t1 = lrIso(crAdd(P0.to, 1)), ahaC = {}, recC = {};
    if (sb){
      try { var ra = await raceFetchAll(sb, 'aha_notes', 'student_code', function(q){ return q.gte('created_at', t0).lt('created_at', t1).order('id', { ascending: true }); }); ra.forEach(function(a){ ahaC[a.student_code] = (ahaC[a.student_code] || 0) + 1; }); } catch(e){}
      for (var i = 0; i < ros.length; i += 8){ LR.allProg = '녹음 기록 ' + Math.min(ros.length, i + 8) + '/' + ros.length;
        try { var rk = await sb.from('lumen_store').select('key,value').in('key', ros.slice(i, i + 8).map(function(s){ return 'submissions_' + lrCode(s); }));
          (rk.data || []).forEach(function(row){ var v = row.value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = []; } }
            recC[row.key.slice(12)] = (Array.isArray(v) ? v : []).filter(function(s){ if (!s || !s.submittedAt) return false; var d = crKday(s.submittedAt); return d >= P0.from && d <= P0.to; }).length; }); } catch(e){} }
    }
    for (var j = 0; j < ros.length; j += 5){
      LR.allProg = '채점 기록 ' + Math.min(ros.length, j + 5) + '/' + ros.length; try { render(); } catch(e){}
      await Promise.all(ros.slice(j, j + 5).map(async function(st){
        var code = lrCode(st), P = lrPeriod(st), row = P.race ? lrRaceRow(code) : null, a0 = lrIso(P.from), a1 = lrIso(crAdd(P.to, 1));
        var o = { n: null, rate: null, days: null, rcCall: 0, rcSheet: 0, aha: ahaC[code] || 0, rec: recC[code] || 0, plDays: 0, plAvg: null, tier: row ? (row.label || '') : '' };
        if (row){ o.n = row.n; o.rate = row.n ? row.rate : null; o.days = row.days; }
        else if (sb){ try {
          var c1 = await sb.from('mf_answer_records').select('id', { count: 'exact', head: true }).eq('lumen_rec_code', code).gte('score_datetime', a0).lt('score_datetime', a1).in('result', ['O', 'X', '?']);
          var c2 = await sb.from('mf_answer_records').select('id', { count: 'exact', head: true }).eq('lumen_rec_code', code).gte('score_datetime', a0).lt('score_datetime', a1).eq('result', 'O');
          o.n = c1.count || 0; o.rate = lrPct(c2.count || 0, o.n); } catch(e){} }
        if (sb){ try { var rs = await sb.from('mf_answer_records').select('student_worksheet_id').eq('lumen_rec_code', code).like('worksheet_title', '%리커버리%').gte('score_datetime', a0).lt('score_datetime', a1).limit(1000);
          var set = {}; (rs.data || []).forEach(function(x){ set[x.student_worksheet_id] = 1; }); o.rcSheet = Object.keys(set).length; } catch(e){} }
        try { Object.keys((RC.state && RC.state.calls) || {}).forEach(function(wk){ var d = rcRecDate(wk); if (d < P.from || d > P.to) return; var e = RC.state.calls[wk][st.id] || RC.state.calls[wk][st.name]; if (e && (e.on || e.done)) o.rcCall++; }); } catch(e){}
        var pl = st.lumen_planner || {}, sum = 0; Object.keys(pl).forEach(function(k){ var d = k.replace(/\./g, '-'); if (d < P.from || d > P.to) return; var v = Number(pl[k]); if (isNaN(v)) return; o.plDays++; sum += v; });
        o.plAvg = o.plDays ? Math.round(sum * 10 / o.plDays) / 10 : null;
        out[st.id] = o;
      }));
    }
    LR.all[ak] = { rows: out, at: new Date().toISOString() };
  } catch(e){ console.error(e); LR.all[ak] = { rows: out, at: new Date().toISOString(), err: e.message || String(e) }; }
  LR.allBusy = false; LR.allProg = ''; try { if (VIEW === 'counsel' || VIEW === 'lumrep') render(); } catch(e){}
}
function lrStatus(st, P){
  var code = lrCode(st), lg = ((LR.common && LR.common.log && LR.common.log.p) || {})[P.key] || {}, me = lg[code] || {}, h = null;
  try { h = cnsHistory(code || st.id)[0] || null; } catch(e){}
  if (h && String(h.at).slice(0, 10) >= P.to) return ['ok', '상담 완료 ' + crMD(String(h.at).slice(0, 10))];
  if (me.print) return ['wa', '인쇄함 ' + crMD(crKday(me.print))];
  if (me.save) return ['wa', '저장함 ' + crMD(crKday(me.save))];
  return ['no', '아직'];
}
function lrAllHtml(){
  var P0 = lrPeriod(null), A = LR.all[P0.key], ros = cn2Roster().filter(function(s){ return lrCode(s) && (LR.band === 'all' || lrBandOf(s) === LR.band); });
  if (!A && !LR.allBusy) setTimeout(function(){ lrAllLoad(); }, 0);
  var rows = (A && A.rows) || {}, V = function(s, k){ var r = rows[s.id]; return r && r[k] != null ? r[k] : -1; };
  ros.sort(function(a, z){ if (LR.sort === 'n') return V(z, 'n') - V(a, 'n'); if (LR.sort === 'rate') return (V(a, 'rate') < 0 ? 999 : V(a, 'rate')) - (V(z, 'rate') < 0 ? 999 : V(z, 'rate'));
    var ga = lrGK(a), gz = lrGK(z), oa = '초중고'.indexOf(ga.charAt(0)) * 10 + (+ga.slice(1) || 0), oz = '초중고'.indexOf(gz.charAt(0)) * 10 + (+gz.slice(1) || 0); return oa - oz || String(a.name).localeCompare(String(z.name), 'ko'); });
  var selN = ros.filter(function(s){ return LR.sel[s.id]; }).length, chip = function(t, f, on){ return '<button type="button" class="lr-chip' + (on ? ' on' : '') + '" onclick="' + f + '">' + t + '</button>'; };
  var h = '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:10px">'
    + [['all', '전체'], ['초', '초등'], ['중', '중등'], ['고', '고등']].map(function(b){ return chip(b[1], 'LR.band=\'' + b[0] + '\';render()', LR.band === b[0]); }).join('')
    + '<span style="width:10px"></span>' + [['grade', '학년·이름순'], ['n', '푼 문제 많은 순'], ['rate', '정답률 낮은 순']].map(function(b){ return chip(b[1], 'LR.sort=\'' + b[0] + '\';render()', LR.sort === b[0]); }).join('')
    + '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + chip('🔄 다시 세기', 'lrAllLoad(true)', false)
    + '<button type="button" class="lr-chip act" onclick="lrPrintSel()"' + (selN ? '' : ' disabled style="opacity:.45"') + '>🖨 고른 ' + selN + '명 인쇄</button></span></div>';
  if (LR.allBusy) h += '<div style="padding:10px 14px;background:#fff7ef;border-radius:9px;font-size:13px;font-weight:700;color:#b45309;margin-bottom:10px">📊 ' + lrE(LR.allProg) + '</div>';
  h += '<div style="overflow-x:auto;background:#fff;border:1px solid #e3e7ee;border-radius:12px"><table class="lr-all"><tr><th><input type="checkbox" onclick="lrSelAll(this.checked)" aria-label="모두 고르기"></th><th>학생</th>' + (P0.race ? '<th>리그</th>' : '') + '<th class="r">푼 문제</th><th class="r">정답률</th>' + (P0.race ? '<th class="r">채점한 날</th>' : '')
    + '<th class="r">리커버리<br>호출 · 채점된 학습지</th><th class="r">아하노트</th><th class="r">녹음</th><th class="r">플래너<br>일 · 평균</th><th>상태</th></tr>';
  ros.forEach(function(s){ var r = rows[s.id], stt = lrStatus(s, lrPeriod(s));
    h += '<tr class="row" onclick="lrOpen(\'' + s.id + '\')"><td onclick="event.stopPropagation()"><input type="checkbox"' + (LR.sel[s.id] ? ' checked' : '') + ' onclick="lrSel(\'' + s.id + '\',this.checked)" aria-label="' + lrE(s.name) + ' 고르기"></td><td><b>' + lrE(s.name) + '</b> <span style="color:#5f6b80">' + lrE(lrGK(s)) + '</span></td>';
    if (!r){ h += '<td colspan="' + (P0.race ? 8 : 6) + '" style="color:#94a3b8">세는 중…</td>'; }
    else { h += (P0.race ? '<td>' + lrE(r.tier || '—') + '</td>' : '') + '<td class="r">' + (r.n == null ? '—' : lrN(r.n)) + '</td><td class="r' + (r.rate != null && r.rate < 65 ? ' bad' : '') + '">' + (r.rate == null ? '—' : r.rate + '%') + '</td>' + (P0.race ? '<td class="r">' + (r.days == null ? '—' : r.days + '일') + '</td>' : '')
      + '<td class="r' + (r.rcCall > 0 && r.rcSheet === 0 ? ' bad' : '') + '">' + r.rcCall + '번 · ' + r.rcSheet + '장</td><td class="r' + (r.aha === 0 ? ' bad' : '') + '">' + r.aha + '</td><td class="r">' + r.rec + '</td><td class="r">' + r.plDays + '일' + (r.plAvg == null ? '' : ' · ' + r.plAvg) + '</td>'; }
    h += '<td><span class="lr-pill ' + stt[0] + '">' + lrE(stt[1]) + '</span></td></tr>'; });
  h += '</table></div><p style="font-size:12px;color:#5f6b80;margin:8px 2px 0">빨간 글씨: 정답률 65% 미만 · 리커버리에 호출됐는데 채점된 학습지가 없음 · 아하노트 0건. 줄을 누르면 그 학생 보고서가 열립니다.'
    + (P0.race ? ' 푼 문제·정답률·채점한 날은 학생앱 레이스 순위표와 같은 숫자입니다.' : '') + '</p>';
  return h;
}
window.lrSel = function(id, on){ if (on) LR.sel[id] = 1; else delete LR.sel[id]; render(); };
window.lrSelAll = function(on){ cn2Roster().forEach(function(s){ if (!lrCode(s) || (LR.band !== 'all' && lrBandOf(s) !== LR.band)) return; if (on) LR.sel[s.id] = 1; else delete LR.sel[s.id]; }); render(); };
window.lrPrintSel = function(){ var ids = Object.keys(LR.sel); if (ids.length) lrPrint(ids); };
window.lrOpen = function(id){ CNS.id = id; LR.view = 'one'; render(); try { window.scrollTo(0, 0); } catch(e){} };
window.lrSetPk = function(pk){ var el1 = document.getElementById('lr-cf'), el2 = document.getElementById('lr-ct'); if (el1) LR.cf = el1.value; if (el2) LR.ct = el2.value; LR.pk = pk; render(); };
window.lrSetView = function(v){ LR.view = v; render(); };

/* ── 탭 본문 ── */
function lrTabHtml(st){
  var P = lrPeriod(st), key = lrKey(st, P), b = lrBoard(), chip = function(t, f, on, cls){ return '<button type="button" class="lr-chip' + (on ? ' ' + (cls || 'on') : '') + '" onclick="' + f + '">' + t + '</button>'; };
  var h = '<style>' + LR_CSS + '</style><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px">'
    + chip('👤 학생별', 'lrSetView(\'one\')', LR.view === 'one') + chip('📋 전체 표', 'lrSetView(\'all\')', LR.view === 'all') + '<span style="width:10px"></span>'
    + (b ? chip('🏁 레이스 결산', 'lrSetPk(\'race\')', P.pk === 'race', 'act') : '')
    + lrMonths().map(function(m){ return chip((+m.slice(5)) + '월', 'lrSetPk(\'' + m + '\')', P.pk === m, 'act'); }).join('') + chip('직접', 'lrSetPk(\'custom\')', P.pk === 'custom', 'act');
  if (P.pk === 'custom') h += '<input type="date" id="lr-cf" value="' + P.from + '" onchange="lrSetPk(\'custom\')" style="font-family:inherit;font-size:12.5px;border:1.5px solid #cbd5e1;border-radius:9px;padding:5px 8px"> ~ <input type="date" id="lr-ct" value="' + P.to + '" onchange="lrSetPk(\'custom\')" style="font-family:inherit;font-size:12.5px;border:1.5px solid #cbd5e1;border-radius:9px;padding:5px 8px">';
  if (LR.view === 'one') h += '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + chip(LR.showAvg ? '전국 평균 선 끄기' : '전국 평균 선 켜기', 'LR.showAvg=!LR.showAvg;render()', false)
    + chip('🔄 다시 읽기', 'lrReload()', false) + '<button type="button" class="lr-chip on" onclick="lrSave()"' + (LR.saving ? ' disabled' : '') + '>' + (LR.saving ? '저장 중…' : '💾 저장') + '</button></span>';
  h += '</div>';
  if (LR.view === 'all') return h + '<div style="font-size:13px;font-weight:800;color:#15233b;margin-bottom:8px">' + lrE(P.label) + ' · ' + crMD(lrPeriod(null).from) + ' ~ ' + crMD(P.to) + (P.race ? ' <span style="font-weight:500;color:#5f6b80">(레이스는 학교마다 시작일이 달라 학생별 시작일로 셉니다)</span>' : '') + '</div>' + lrAllHtml();
  if (!LR.common) return h + '<div style="padding:50px;text-align:center;color:#94a3b8;font-weight:700">📘 기록을 모으는 중…</div>';
  if (LR.err[key]) return h + '<div style="background:#fff;border:1px solid #fecaca;border-radius:12px;padding:18px;color:#b91c1c;font-weight:800">' + lrE(LR.err[key]) + '</div>';
  var X = lrX(st);
  if (!X) return h + '<div style="padding:50px;text-align:center;color:#94a3b8;font-weight:700">📘 ' + lrE(st.name) + ' 학생의 ' + lrE(P.label) + ' 기록을 모으는 중…</div>';
  return h + (LR.savedAt[key] ? '<div style="font-size:12px;color:#0d9488;font-weight:800;margin-bottom:8px">💾 ' + crMD(crKday(LR.savedAt[key])) + ' 저장됨</div>' : '') + lrReport(X, 'screen');
}
window.lrReload = function(){ var st = cn2Stu(); if (!st) return; delete LR.data[lrKey(st, lrPeriod(st))]; delete LR.err[lrKey(st, lrPeriod(st))]; render(); };
function lrKick(st){
  if (!LR.common){ if (!LR.commonBusy) lrCommon().then(function(){ try { if (VIEW === 'counsel') render(); } catch(e){} }); return; }
  var key = lrKey(st, lrPeriod(st)); if (LR.data[key] || LR.busy[key] || LR.err[key]) return;
  setTimeout(function(){ lrLoad(st).then(function(){ try { if (VIEW === 'counsel') render(); } catch(e){} }); }, 0);
}

/* ── 📞 학부모 상담과 잇기 ── */
/* 30초 브리핑에 숫자 여섯 개 */
if (typeof cn2Brief === 'function'){ var _cn2Brief222 = cn2Brief; cn2Brief = function(st, X0){
  if (CNS.tab === 'lum' && LR.view === 'all') return '';
  var h = _cn2Brief222(st, X0), X = null; try { X = lrX(st); } catch(e){}
  if (!X) return h;
  var c = function(t, v){ return '<span style="white-space:nowrap">' + t + ' <b style="color:#15233b;font-size:14px">' + v + '</b></span>'; };
  return h + '<div id="lr-brief" style="background:#fff;border:1px solid #e3e7ee;border-left:4px solid #e0670b;border-radius:10px;padding:8px 14px;margin:-4px 0 12px;font-size:12.5px;color:#5f6b80;display:flex;gap:14px;flex-wrap:wrap;align-items:center"><b style="color:#e0670b">📘 ' + lrE(X.P.label) + '</b>'
    + c('푼 문제', lrN(X.n)) + c('정답률', X.rate == null ? '—' : X.rate + '%') + c('리커버리', X.rcCall ? X.rcDone + '/' + X.rcCall : '없음') + c('아하', X.aha.n) + c('녹음', X.rec.n) + c('플래너', X.pl.days + '일') + '</div>';
}; }
/* 통화 대본에 «칭찬할 것 · 짚을 것» */
if (typeof cnsScript === 'function'){ var _cnsScript222 = cnsScript; cnsScript = function(g, kind){
  var out = _cnsScript222(g, kind);
  try { var X = lrX(g.st); if (!X) return out;
    var add = [];
    if (X.good.length) add.push({ t: '칭찬할 것 — 📘 루멘 리포트', tm: '30초', say: lrE(X.P.label) + ' 동안 ' + X.good.slice(0, 2).map(function(x){ return '<span class="cns-hl">' + x[1] + '</span>'; }).join('. 그리고 ') + '.', why: '📘 루멘 리포트 맨 위 여섯 칸을 같이 보시면서 말씀드리면 좋습니다 (푼 문제 ' + lrN(X.n) + ' · 정답률 ' + X.rate + '%)' });
    if (X.weak.length) add.push({ t: '짚을 것 — 📘 루멘 리포트', tm: '30초', say: '한 가지 말씀드리면, <span class="cns-hl">' + X.weak[0][1] + '</span>. ' + (crLines(X.planDef)[0] ? '그래서 다음 달에는 «' + lrE(crLines(X.planDef)[0].replace(/^(학원|가정): /, '')) + '»부터 하겠습니다.' : ''), why: '노력한 점을 먼저 말씀드린 뒤에 꺼냅니다. 숫자는 리포트 그대로입니다.' });
    if (add.length) out.splice.apply(out, [Math.min(2, out.length), 0].concat(add));
  } catch(e){}
  return out;
}; }
/* 상담 기록 저장 때 보고서 숫자도 같이 */
if (typeof cn2Save === 'function'){ var _cn2Save222 = window.cn2Save; window.cn2Save = function(){
  var st = null, X = null; try { st = cn2Stu(); X = st ? lrX(st) : null; } catch(e){}
  var el = document.getElementById('cns-note'), note = String((el ? el.value : CNS.note) || '').trim();
  var r = _cn2Save222.apply(this, arguments);
  if (st && X && (note || CNS.mood || CNS.saving)){ try { lrSaveRec(st, X, { counsel: true, note: note.slice(0, 200) }).catch(function(e){ console.error(e); }); } catch(e){} }
  return r;
}; }
if (typeof cn2Print === 'function'){ var _cn2Print222 = window.cn2Print; window.cn2Print = function(){ if (CNS.tab === 'lum'){ if (LR.view === 'all') lrPrintSel(); else lrPrint(); } else _cn2Print222(); }; }
/* 화면: 첫 탭으로 넣는다 */
if (typeof rCounsel === 'function'){ var _rCounsel222 = rCounsel; rCounsel = function(){
  var st = null; try { st = cn2Stu(); } catch(e){}
  if (!st) return _rCounsel222();
  lrKick(st);
  var lum = CNS.tab === 'lum', h, keepLog = cn2Log, keepMemo = cn2Memo;
  if (lum){ cn2Log = function(){ return '<!--LR222-->'; }; cn2Memo = function(){ return ''; }; }
  try { h = _rCounsel222(); } finally { cn2Log = keepLog; cn2Memo = keepMemo; }
  var tabBtn = '<button type="button" role="tab" class="cn2-tab' + (lum ? ' on' : '') + '" onclick="cn2Tab(\'lum\')">📘 루멘 리포트<small>기간 결산</small></button>';
  var at = h.indexOf('<button type="button" role="tab" class="cn2-tab'); if (at >= 0) h = h.slice(0, at) + tabBtn + h.slice(at);
  if (lum){
    h = h.replace(/<select onchange="crSetMonths\(this\.value\)"[\s\S]*?<\/select>/, '').replace(/<select onchange="crSetFocus\(this\.value\)"[\s\S]*?<\/select>/, '')
      .replace(/<button type="button" onclick="crMobile\(\)"[\s\S]*?<\/button>/, '').replace(/<button type="button" onclick="CR\.data=null;CR\.err=\\?'\\?';render\(\)"[\s\S]*?<\/button>/, '');
    h = h.replace('<!--LR222-->', function(){ return lrTabHtml(st); });
  }
  return h;
}; }
