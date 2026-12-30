/* ═══ v19-225 · 🚑 리커버리 통계 — 학원이 얼마나 따로 챙겼나 (원장 2026-12-23) ═══
 * 원장 「리커버리를 위한 통계도 만들어줘. 학원에서 얼마나 신경 썼나를 보여주는 거다」 → 시안 → 「추천대로 만들고 한 번에 배포」
 *  ① 🚑 리커버리 결산(학원 전체) — 📘 루멘 리포트의 세 번째 보기(LR.view='rc'): 연 날 · 부른 학생 · 참여 · 맞춤 학습지 · 다시 풀기 · 날짜별 · 학생별
 *  ② 학생 보고서의 «🚑 리커버리 — 학원이 따로 챙긴 보충» 상자(X.rcBox): 부른 날 · 참여한 날 · 맞춤 학습지 · 다시 풀기 · 날짜별 칸 · 학원 전체 한 줄
 *  셈법: 날짜 = 학습지 제목의 «리커버리 M/D»(없으면 채점한 날 바로 앞 토요일) · 같은 날은 하루 · «다시 풀기» = 제목에 [오답] 이 든 학습지 수 · O/X 만 센다
 *  읽기: mf_answer_records 에서 제목에 «리커버리»가 든 줄을 기간으로 한 번(전 학생) + RC.state(호출). 쓰기 없음.
 *  문자열 연결로만(템플릿 리터럴 금지) */
LR.rcAll = {}; LR.rcBusy = {}; LR.rcErr = {};
function lr5P(){ return lrPeriod(null); }
function lr5SheetDay(title, day){
  var m = /리커버리\s*(\d{1,2})\/(\d{1,2})/.exec(title || '');
  if (m){ var y = +String(day).slice(0, 4), dd = y + '-' + ('0' + m[1]).slice(-2) + '-' + ('0' + m[2]).slice(-2); if (dd > crAdd(day, 30)) dd = (y - 1) + dd.slice(4); if (lrDays(dd, day) <= 60) return dd; }   /* 예정일보다 며칠 먼저 푼 것도 그 날짜 ·   /* 늦게 채점해도 제목의 날짜가 그날이다 */
  var w = new Date(crT(day)).getUTCDay(); return crAdd(day, -((w + 1) % 7));
}
function lr5Build(P, recs){
  var ros = cn2Roster(), byId = {}, byCode = {}, per = {}, dates = {}, T = { stu: ros.length, score: [], rx: 0, made: 0, madeQ: 0 };
  ros.forEach(function(s){ byId[s.id] = s; if (lrCode(s)) byCode[lrCode(s)] = s; });
  var PP = function(id){ return per[id] = per[id] || { id: id, days: {}, score: [], sheets: 0, retry: 0, q: 0, ok: 0, fn: 0, fok: 0 }; };
  var DD = function(d){ return dates[d] = dates[d] || { call: 0, part: 0, q: 0, sheets: 0, retry: 0 }; };
  try { Object.keys((RC.state && RC.state.calls) || {}).forEach(function(wk){ var date = rcRecDate(wk); if (date < P.from || date > P.to) return;
    var o = RC.state.calls[wk] || {}; Object.keys(o).forEach(function(k){ var e = o[k]; if (!e || !(e.on || e.done)) return;
      var s = byId[k] || ros.filter(function(x){ return x.name === k; })[0]; if (!s) return;
      var p = PP(s.id); p.days[date] = p.days[date] || { call: 1, sheets: 0, retry: 0 }; p.days[date].call = 1;
      if (e.snap && e.snap.score != null){ p.score.push(+e.snap.score); T.score.push(+e.snap.score); }
      if (e.snap && Array.isArray(e.snap.rx)) T.rx += e.snap.rx.length;
      if (e.ws && e.ws.n){ T.made++; T.madeQ += +e.ws.n || 0; } }); }); } catch(e){}
  var sh = {};
  (recs || []).forEach(function(r){ if (r.result !== 'O' && r.result !== 'X') return; if (!/리커버리/.test(r.worksheet_title || '')) return; var s = byCode[String(r.lumen_rec_code)]; if (!s) return;
    var day = crKday(r.score_datetime), d = lr5SheetDay(r.worksheet_title, day); if (d < P.from || d > P.to) return;
    var k = s.id + '|' + (r.student_worksheet_id || r.worksheet_title), o = sh[k] = sh[k] || { id: s.id, day: d, retry: /오답/.test(r.worksheet_title || ''), n: 0, ok: 0 };
    o.n++; if (r.result === 'O') o.ok++; });
  Object.keys(sh).forEach(function(k){ var o = sh[k], p = PP(o.id), x = p.days[o.day] = p.days[o.day] || { call: 0, sheets: 0, retry: 0 }, D = DD(o.day);
    x.sheets++; p.sheets++; p.q += o.n; p.ok += o.ok; D.q += o.n; D.sheets++;
    if (o.retry){ x.retry++; p.retry++; D.retry++; } else { p.fn += o.n; p.fok += o.ok; } });
  T.callStu = 0; T.dayN = 0; T.part = 0; T.sheets = 0; T.retry = 0; T.q = 0; T.fn = 0; T.fok = 0; T.rq = 0; T.maxRetry = 0; T.rd = [0, 0, 0, 0, 0];
  var rows = Object.keys(per).map(function(id){ var p = per[id], ds = Object.keys(p.days); p.call = ds.length; p.part = 0; p.maxRetry = 0;
    ds.forEach(function(d){ var x = p.days[d], D = DD(d); D.call++; if (x.sheets){ p.part++; D.part++; T.rd[Math.min(4, x.retry)]++; if (x.retry > p.maxRetry) p.maxRetry = x.retry; } });
    p.st = byId[id]; p.first = p.fn ? lrPct(p.fok, p.fn) : null; p.sc = p.score.length ? Math.round(p.score.reduce(function(a, b){ return a + b; }, 0) / p.score.length) : null;
    T.callStu++; T.dayN += p.call; T.part += p.part; T.sheets += p.sheets; T.retry += p.retry; T.q += p.q; T.fn += p.fn; T.fok += p.fok; if (p.maxRetry > T.maxRetry) T.maxRetry = p.maxRetry;
    return p; }).sort(function(a, z){ return z.q - a.q || z.call - a.call; });
  T.days = Object.keys(dates).filter(function(d){ return dates[d].call; }).length; T.first = T.fn ? lrPct(T.fok, T.fn) : null; T.rq = T.q - T.fn;
  T.scAvg = T.score.length ? Math.round(T.score.reduce(function(a, b){ return a + b; }, 0) / T.score.length) : null;
  var wd = {}; Object.keys(dates).forEach(function(d){ if (!dates[d].call) return; var w = new Date(crT(d)).getUTCDay(); wd[w] = (wd[w] || 0) + 1; }); T.wd = wd;
  return { P: P, T: T, dates: dates, rows: rows, at: new Date().toISOString() };
}
async function lr5Load(force){
  await lrCommon();
  var P = lr5P(), k = P.key;
  if (LR.rcAll[k] && !force) return LR.rcAll[k];
  if (LR.rcBusy[k]) return LR.rcBusy[k];
  delete LR.rcErr[k];
  LR.rcBusy[k] = (async function(){
    try { var sb = getSupaClient(); if (!sb) throw new Error('서버에 연결되지 않았습니다');
      var t0 = lrIso(crAdd(P.from, -1)), t1 = lrIso(crAdd(P.to, 16));          /* 다시 풀기는 며칠 뒤에 채점되기도 한다 */
      var recs = await raceFetchAll(sb, 'mf_answer_records', 'lumen_rec_code,score_datetime,result,worksheet_title,student_worksheet_id',
        function(q){ return q.like('worksheet_title', '%리커버리%').gte('score_datetime', t0).lt('score_datetime', t1).order('score_datetime', { ascending: true }).order('id', { ascending: true }); });
      LR.rcAll[k] = lr5Build(P, recs || []);
    } catch(e){ try { console.error('[리커버리 결산]', e); } catch(_){} LR.rcErr[k] = (e && e.message) || String(e); }
    delete LR.rcBusy[k];
    try { if (VIEW === 'lumrep' || VIEW === 'counsel') render(); } catch(e){}
    return LR.rcAll[k];
  })();
  return LR.rcBusy[k];
}
function lr5Kick(){ var k = lr5P().key; if (!LR.common || LR.rcAll[k] || LR.rcBusy[k] || LR.rcErr[k]) return; setTimeout(function(){ lr5Load(); }, 0); }
window.lr5Reload = function(){ var k = lr5P().key; delete LR.rcAll[k]; delete LR.rcErr[k]; lr5Load(true); render(); };
function lr5Line(A){ var T = A.T; return '이번 기간 루멘수학은 ' + T.days + '일 동안 학생 ' + T.callStu + '명을 모두 ' + T.dayN + '번 따로 불렀고, 한 명 한 명에게 맞춘 학습지 ' + lrN(T.sheets) + '장 · ' + lrN(T.q) + '문제를 풀렸습니다.'; }
window.lr5Copy = function(){ var A = LR.rcAll[lr5P().key]; if (!A) return; var t = lr5Line(A) + ' (' + A.P.label + ' · ' + crMD(A.P.from) + '~' + crMD(A.P.to) + ')';
  try { navigator.clipboard.writeText(t).then(function(){ try { plToast('📋 문장을 복사했습니다'); } catch(e){} }); } catch(e){ try { window.prompt('복사해 쓰세요', t); } catch(_){} } };
var LR5_CSS = '.lr5-hero{background:#e6f6f1;border:2px solid #0d9488;border-radius:14px;padding:14px 18px;margin-bottom:12px;font-size:16px;color:#15233b;line-height:1.6}.lr5-hero b{color:#0f766e}'
  + '.lr5-t{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}.lr5-t>div{background:#fff;border:1px solid #e3e7ee;border-top:4px solid #0d9488;border-radius:12px;padding:10px 13px;min-width:0}'
  + '.lr5-t span{display:block;font-size:12.5px;color:#5f6b80}.lr5-t b{display:block;font-size:25px;font-weight:900;line-height:1.25;color:#15233b}.lr5-t small{font-size:12px;color:#5f6b80}'
  + '.lr5-two{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}.lr5-hb{display:grid;grid-template-columns:104px 1fr 50px;gap:8px;align-items:center;font-size:13px;margin:7px 0}.lr5-hb .tr{background:#e9edf3;border-radius:6px;height:12px;overflow:hidden}.lr5-hb i{display:block;height:100%}.lr5-hb b{text-align:right}'
  + '.lr5-tb{width:100%;border-collapse:collapse;font-size:13px;min-width:700px}.lr5-tb th{font-size:12px;color:#5f6b80;text-align:right;padding:7px 6px;border-bottom:1px solid #e3e7ee;white-space:nowrap;font-weight:700}.lr5-tb th:first-child,.lr5-tb td:first-child{text-align:left}'
  + '.lr5-tb td{padding:7px 6px;border-bottom:1px solid #eef2f7;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.lr5-tb tr.row{cursor:pointer}.lr5-tb tr.row:hover td{background:#f5f9ff}.lr5-tb .wa{color:#c2410c;font-weight:800}'
  + '.lr5-box{border:2px solid #0d9488!important}.lr5-s{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:0 0 10px}.lr5-s>div{background:#e6f6f1;border-radius:10px;padding:8px 11px}.lr5-s span{display:block;font-size:12px;color:#0f766e;font-weight:700}.lr5-s b{font-size:19px;font-weight:900;color:#0f766e}'
  + '.lr5-d{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.lr5-d>div{border:1px solid #e3e7ee;border-left:4px solid #0d9488;border-radius:9px;padding:8px 10px;font-size:12px;color:#5f6b80;line-height:1.5}.lr5-d>div.miss{border-left-color:#c2410c;background:#fffaf4}'
  + '.lr5-d b{font-size:14.5px;color:#15233b;margin-right:6px}.lr5-d strong{color:#0f766e}.lr5-p{font-size:11px;font-weight:800;border-radius:999px;padding:2px 8px;background:#e6f6f1;color:#0f766e}.lr5-p.no{background:#fff1e7;color:#c2410c}'
  + '@media (max-width:820px){.lr5-t,.lr5-s,.lr5-d{grid-template-columns:repeat(2,minmax(0,1fr))}.lr5-two{grid-template-columns:minmax(0,1fr)}}'
  + '@media print{.lr5-d{grid-template-columns:repeat(4,minmax(0,1fr))!important}.lr5-s{grid-template-columns:repeat(4,minmax(0,1fr))!important}}';
function lr5Chart(A){
  var ds = Object.keys(A.dates).filter(function(d){ return A.dates[d].call; }).sort(); if (!ds.length) return '';
  var W = 640, H = 210, L = 34, B = 30, mx = 5; ds.forEach(function(d){ mx = Math.max(mx, A.dates[d].call); }); mx = Math.ceil(mx / 5) * 5;
  var bw = (W - L - 10) / ds.length, Y = function(v){ return H - B - v * (H - B - 18) / mx; }, s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="날짜별 부른 학생과 참여한 학생" style="width:100%;height:auto;display:block">';
  for (var v = 0; v <= mx; v += 5) s += '<line x1="' + L + '" x2="' + (W - 6) + '" y1="' + Y(v) + '" y2="' + Y(v) + '" stroke="#e3e7ee"/><text x="' + (L - 6) + '" y="' + (Y(v) + 4) + '" text-anchor="end" font-size="11" fill="#5f6b80">' + v + '</text>';
  ds.forEach(function(d, i){ var o = A.dates[d], x = L + i * bw + bw * 0.16, w = Math.min(44, bw * 0.68), wk = new Date(crT(d)).getUTCDay();
    s += '<rect x="' + x + '" y="' + Y(o.call) + '" width="' + w + '" height="' + (H - B - Y(o.call)) + '" rx="3" fill="#cfe9e3"/><rect x="' + x + '" y="' + Y(o.part) + '" width="' + w + '" height="' + (H - B - Y(o.part)) + '" rx="3" fill="#0d9488"/>'
      + '<text x="' + (x + w / 2) + '" y="' + (Y(o.call) - 5) + '" text-anchor="middle" font-size="11.5" font-weight="700" fill="#15233b">' + o.part + '/' + o.call + '</text>'
      + '<text x="' + (x + w / 2) + '" y="' + (H - 11) + '" text-anchor="middle" font-size="11" fill="#5f6b80">' + crMD(d) + (wk === 6 ? '' : '(' + '일월화수목금토'.charAt(wk) + ')') + '</text>'; });
  return s + '</svg><div style="font-size:12.5px;color:#5f6b80;display:flex;gap:14px;margin-top:4px"><span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#0d9488;margin-right:5px"></i>참여</span><span><i style="display:inline-block;width:11px;height:11px;border-radius:3px;background:#cfe9e3;margin-right:5px"></i>불렀지만 못 옴</span></div>';
}
function lr5View(){
  var P = lr5P(), k = P.key, b = lrBoard(), chip = function(t, f, on, cls){ return '<button type="button" class="lr-chip' + (on ? ' ' + (cls || 'on') : '') + '" onclick="' + f + '">' + t + '</button>'; };
  if (!LR.common && !LR.commonBusy) lrCommon().then(function(){ try { if (VIEW === 'lumrep') render(); } catch(e){} });
  var h = '<style>' + LR_CSS + LR5_CSS + '</style><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:12px">'
    + (b ? chip('🏁 레이스 결산', 'lrSetPk(\'race\')', P.pk === 'race', 'act') : '') + lrMonths().map(function(m){ return chip((+m.slice(5)) + '월', 'lrSetPk(\'' + m + '\')', P.pk === m, 'act'); }).join('') + chip('직접', 'lrSetPk(\'custom\')', P.pk === 'custom', 'act');
  if (P.pk === 'custom') h += '<input type="date" id="lr-cf" value="' + P.from + '" onchange="lrSetPk(\'custom\')" style="font-family:inherit;font-size:12.5px;border:1.5px solid #cbd5e1;border-radius:9px;padding:5px 8px"> ~ <input type="date" id="lr-ct" value="' + P.to + '" onchange="lrSetPk(\'custom\')" style="font-family:inherit;font-size:12.5px;border:1.5px solid #cbd5e1;border-radius:9px;padding:5px 8px">';
  h += '<span style="margin-left:auto;display:flex;gap:6px">' + chip('📋 문장 복사', 'lr5Copy()', false) + chip('🔄 다시 세기', 'lr5Reload()', false) + '</span></div>';
  h += '<div class="lr"><div style="font-size:17px;font-weight:900;color:#15233b;margin-bottom:8px">🚑 리커버리 결산 <span style="font-size:13px;font-weight:500;color:#5f6b80">' + lrE(P.label) + ' · ' + crMD(P.from) + ' ~ ' + crMD(P.to) + ' · 학원이 따로 챙긴 보충</span></div>';
  if (LR.rcErr[k]) return h + '<div style="background:#fff;border:1px solid #fecaca;border-radius:12px;padding:18px;color:#b91c1c;font-weight:800">' + lrE(LR.rcErr[k]) + '</div></div>';
  var A = LR.rcAll[k]; if (!A){ if (LR.common) lr5Kick(); return h + '<div style="padding:50px;text-align:center;color:#94a3b8;font-weight:700">🚑 리커버리 기록을 모으는 중…</div></div>'; }
  var T = A.T; if (!T.dayN) return h + '<div class="lr-card">이 기간에는 리커버리 기록이 없습니다.</div></div>';
  var wdT = Object.keys(T.wd).sort(function(a, z){ return T.wd[z] - T.wd[a]; }).map(function(w){ return '일월화수목금토'.charAt(+w) + '요일 ' + T.wd[w] + '번'; }).join(' · ');
  var tile = function(t, v, sub){ return '<div><span>' + t + '</span><b>' + v + '</b><small>' + (sub || '&nbsp;') + '</small></div>'; };
  h += '<div class="lr5-hero">이번 기간 루멘수학은 <b>' + T.days + '일</b> 동안 학생 <b>' + T.callStu + '명</b>을 <b>모두 ' + T.dayN + '번</b> 따로 불렀고, 한 명 한 명에게 맞춘 학습지 <b>' + lrN(T.sheets) + '장 · ' + lrN(T.q) + '문제</b>를 풀렸습니다.</div>';
  h += '<div class="lr5-t">' + tile('리커버리를 연 날', T.days + '일', wdT) + tile('따로 부른 학생', T.callStu + '명', '재원생 ' + T.stu + '명 중 · 모두 ' + T.dayN + '번')
    + tile('참여', T.part + '번', '부른 것의 ' + lrPct(T.part, T.dayN) + '%') + tile('맞춤 학습지', (T.sheets - T.retry) + '장', '학생마다 자기 오답으로 만든 것')
    + tile('틀린 문제 다시 풀기', T.retry + '번', lrN(T.rq) + '문제 · 맞을 때까지') + tile('푼 문제', lrN(T.q), T.first == null ? '' : '처음 풀 때 정답률 ' + T.first + '%')
    + tile('부를 때 주간테스트', T.scAvg == null ? '—' : T.scAvg + '점', '불린 학생 평균') + tile('단원 처방', T.rx + '건', '«이 단원 이 쪽을 보강» 안내') + '</div>';
  var best = null; Object.keys(A.dates).forEach(function(d){ if (!best || A.dates[d].call > A.dates[best].call) best = d; });
  var rdN = T.rd.reduce(function(a, x){ return a + x; }, 0), rdLab = ['한 번에 끝', '1번 다시', '2번 다시', '3번 다시', '4번 이상 다시'];
  h += '<div class="lr5-two"><div class="lr-card"><h3>날짜별 — 부른 학생과 참여한 학생</h3><p class="lr-take">가장 많이 부른 날은 <b>' + crMD(best) + '</b>(' + A.dates[best].call + '명 중 ' + A.dates[best].part + '명 참여)입니다.</p>' + lr5Chart(A) + '</div>'
    + '<div class="lr-card"><h3>틀린 문제를 몇 번 더 풀었나</h3><p class="lr-take">참여 ' + rdN + '번 가운데 <b>' + (rdN - T.rd[0]) + '번</b>은 틀린 문제를 다시 풀었습니다.' + (T.maxRetry ? ' 가장 많이는 ' + T.maxRetry + '번까지.' : '') + '</p>'
    + T.rd.map(function(n, i){ return '<div class="lr5-hb"><span>' + rdLab[i] + '</span><div class="tr"><i style="width:' + (rdN ? Math.round(n * 100 / rdN) : 0) + '%;background:' + (i ? '#0d9488' : '#94a3b8') + '"></i></div><b>' + n + '회</b></div>'; }).join('') + '</div></div>';
  h += '<div class="lr-card"><h3>학생별</h3><p class="lr-take">줄을 누르면 그 학생 보고서로 갑니다. 참여한 날이 불린 날보다 적으면 주황색입니다.</p><div style="overflow-x:auto"><table class="lr5-tb"><tr><th>학생</th><th>불린 날</th><th>참여한 날</th><th>맞춤 학습지</th><th>다시 풀기</th><th>푼 문제</th><th>부를 때 점수</th><th>처음 정답률</th><th>하루 최대 다시</th></tr>';
  A.rows.forEach(function(p){ var s = p.st; if (!s) return;
    h += '<tr class="row" onclick="lr3Pick(\'' + lrE(s.id) + '\')"><td><b>' + lrE(s.name) + '</b> <span style="color:#5f6b80;font-size:12px">' + lrE(lrGK(s)) + (s.group ? ' · ' + lrE(s.group) : '') + '</span></td><td>' + p.call + '일</td><td' + (p.part < p.call ? ' class="wa"' : '') + '>' + p.part + '일</td><td>' + (p.sheets - p.retry) + '장</td><td>' + p.retry + '번</td><td>' + lrN(p.q) + '</td><td>' + (p.sc == null ? '—' : p.sc + '점') + '</td><td>' + (p.first == null ? '—' : p.first + '%') + '</td><td>' + (p.maxRetry ? p.maxRetry + '번' : '—') + '</td></tr>'; });
  h += '</table></div><p style="font-size:12px;color:#5f6b80;margin:8px 2px 0">셈법: 날짜는 학습지 제목의 «리커버리 M/D» 기준(같은 날은 하루) · «다시 풀기»는 제목에 [오답]이 붙은 학습지 수 · 채점(O/X)된 문제만 셉니다. 한 번도 불리지 않은 학생 ' + Math.max(0, T.stu - T.callStu) + '명은 표에 없습니다.</p></div>';
  return h + '</div>';
}
/* ── 학생 보고서의 상자 ── */
function lr5Box(X, scr){
  var k = lr5P().key, A = LR.rcAll[k], rc = X.rc || [], css = '<style>' + LR5_CSS + '</style>';
  var acad = A && A.T.dayN ? ' 이번 기간 루멘수학 전체로는 ' + A.T.callStu + '명에게 ' + A.T.dayN + '번, 맞춤 학습지 ' + lrN(A.T.sheets) + '장을 풀렸습니다.' : '';
  if (!rc.length) return css + '<div class="lr-card"><h3>🚑 리커버리</h3><p class="lr-take" style="margin:0">이번 기간에는 따로 부를 일이 없었습니다.' + lrE(acad) + '</p></div>';
  var first = 0, retry = 0, fn = 0, fok = 0, sc = [];
  rc.forEach(function(c){ if (c.shN){ first += c.shN - (c.retry || 0); retry += c.retry || 0; } fn += c.fn || 0; fok += c.fok || 0; if (c.score != null) sc.push(+c.score); });
  var scAvg = sc.length ? Math.round(sc.reduce(function(a, b){ return a + b; }, 0) / sc.length) : null, fr = fn ? lrPct(fok, fn) : null;
  var h = css + '<div class="lr-card lr5-box"><h3>🚑 리커버리 — 학원이 따로 챙긴 보충</h3><p class="lr-take">주간테스트나 숙제가 기준에 못 미친 주마다 따로 불러, 이 학생이 틀린 문제로 만든 학습지를 풀렸습니다.</p>'
    + '<div class="lr5-s"><div><span>따로 부른 날</span><b>' + X.rcCall + '일</b></div><div><span>참여한 날</span><b>' + X.rcDone + '일</b></div><div><span>맞춤 학습지</span><b>' + first + '장 · ' + lrN(fn) + '문제</b></div><div><span>틀린 문제 다시 풀기</span><b>' + retry + '번' + (retry ? ' · ' + lrN(Math.max(0, (X.rcQ || 0) - fn)) + '문제' : '') + '</b></div></div><div class="lr5-d">';
  rc.slice(-12).forEach(function(c){ var ok = c.shN > 0 || c.st === 'mark';
    h += '<div class="' + (ok ? '' : 'miss') + '"><b>' + crMD(c.date) + '</b>';
    if (c.shN > 0) h += '<span class="lr5-p">참여</span><br>' + (c.fn ? '맞춤 학습지 ' + c.fn + '문제 · ' + c.rate + '%' : '학습지 ' + c.sheet.n + '문제 · ' + c.rate + '%') + (c.retry ? '<br>틀린 문제 <strong>' + c.retry + '번 더</strong> 풀기' : '<br>한 번에 마침');
    else if (c.st === 'mark') h += '<span class="lr5-p">참여</span>';
    else h += '<span class="lr5-p no">' + (c.st === 'absent' ? '결석' + (scr && c.why ? '(' + lrE(c.why) + ')' : '') : '불참') + '</span><br>' + (c.wsN ? '학습지는 만들어 두었습니다' : '부르기만 했습니다');
    if (scr && c.score != null) h += '<br><span style="color:#94a3b8">🔒 주간테스트 ' + c.score + '점</span>';
    h += '</div>'; });
  h += '</div><p style="font-size:12px;color:#5f6b80;margin:10px 0 0">' + (scAvg != null && fr != null ? '부를 때 주간테스트 평균 ' + scAvg + '점 → 리커버리 학습지 처음 정답률 ' + fr + '%.' : '') + lrE(acad) + '</p></div>';
  return h;
}
if (typeof lrCompute === 'function'){ var _lrCompute225 = lrCompute; lrCompute = function(st, d){
  var X = _lrCompute225(st, d);
  if (X) X.rcBox = function(scr){ try { return lr5Box(X, scr); } catch(e){ try { console.error('[리커버리 상자]', e); } catch(_){} return ''; } };
  return X;
}; }
