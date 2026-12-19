/* ═════════════════════════════════════════════════════════════════
 * v19-219: 📈 성적 한눈에 + 🎓 학교성적 → 한 화면으로
 *   (원장 2026-12-18 「성적 한눈에와 학교성적 탭을 통합하자. 왼쪽 빈 공간을 활용하자. 학교 점수가 주간테스트 위로
 *    보여야 한다. 학교성적이 보기 불편하다. 학년별과 이름 검색 기능을 만들자」)
 *  ① 왼쪽(PC 900px 이상): 🔎 이름 검색 · 학년 칩 · 학교 고르기 · 보기(👤 학생별 / 📋 학년 성적표) · 정렬 · 학생 목록
 *     · 🎓 학교성적 넣기(➕ 빠른 추가 — 고른 학생이 미리 골라짐 · 📸 캡처 추출 · 📊 통계/분석) · 접힌 공용 메뉴
 *  ② 가운데 👤 학생별: 학생 목록이 왼쪽으로 가서 넓게 — 🎓 학교 시험(수학 점수 막대 + 시험별 줄) → 🌐 전국주간 → 📝 일일
 *     📋 학년 성적표: 고른 학년·학교의 시험별 수학 점수 표 · 직전 시험 대비 ↑↓ · 평균 · «입력 n/명» · 최근 주간 점수
 *  ③ 위 탭 «🎓 학교성적»은 없앴다 — 왼쪽 공용 메뉴의 «학교성적»도 이 화면(성적표)으로 온다.
 *     빠른 추가·캡처·통계 화면은 그대로 두고 맨 위에 «← 📈 성적 한눈에로» 줄.
 *  ④ 학교 시험 이름 «중1학년 2학기학기» → «중1 2학기 기말» (학생 프로필 «📈 성적» 탭도 같은 그림)
 *  읽기만 · 서버 쓰기 없음 · 폰(900px 미만)은 예전 목록 + 검색칸.  ※ 문자열 연결로만 HTML
 * ═════════════════════════════════════════════════════════════════ */
SO.q = SO.q || ''; SO.mode = SO.mode || 'stu'; SO.sch = SO.sch || ''; SO.all = !!SO.all;

/* ── 위 탭 정리: «학교성적» 빼고 «성적 한눈에»에 이름을 함께 ── */
(function(){
  try {
    (GROUPS || []).forEach(function(g){
      if (!g || !Array.isArray(g.subs)) return;
      var i = -1; g.subs.forEach(function(s, k){ if (s && s.v === 'schoolscore') i = k; });
      if (i >= 0 && g.subs.some(function(s){ return s && s.v === 'scoreov'; })) g.subs.splice(i, 1);
      g.subs.forEach(function(s){ if (s && s.v === 'scoreov'){ s.label = '성적 · 학교성적'; var o = s.act; s.act = function(){ if (o) o(); VIEW = 'scoreov'; }; } });
    });
  } catch(e){ console.warn('성적 탭 정리', e); }
})();
if (typeof rList === 'function'){
  rList = (function(o){ return function(){
    var h = o.apply(this, arguments);
    return typeof h === 'string' ? h.split("SS_MAIN_TAB='students';VIEW='schoolscore';render()").join("VIEW='scoreov';SO.mode='table';render()") : h;
  }; })(rList);
}
/* 예전 «학생 목록» 하위 탭으로 오면 성적표로 · 나머지 하위 탭은 맨 위에 돌아가는 줄 */
if (typeof rSchoolScoreMain === 'function'){
  rSchoolScoreMain = (function(o){ return function(){
    if (SS_MAIN_TAB === 'students'){ VIEW = 'scoreov'; SO.mode = 'table'; return rScoreOv(); }
    var h = o.apply(this, arguments);
    return '<div style="padding:12px 14px 0;max-width:1400px;margin:0 auto"><button type="button" onclick="VIEW=\'scoreov\';render()" style="border:1.5px solid #cbd5e1;background:#fff;border-radius:10px;padding:7px 14px;font:inherit;font-size:12.5px;font-weight:800;color:#0d2240;cursor:pointer">← 📈 성적 한눈에로</button></div>' + h;
  }; })(rSchoolScoreMain);
}

/* ── 학교 시험 이름 ── */
function so219Lv(g){ g = String(g || ''); var m = g.match(/(초|중|고)\D*(\d)/); if (m) return m[1] + m[2]; return /^\d$/.test(g) ? g + '학년' : g; }
function so219Term(t){ t = String(t || ''); return !t ? '' : (/학기$/.test(t) ? t : t + '학기'); }
function so219Exam(x){ x = String(x || ''); return /중간/.test(x) ? '중간' : (/기말/.test(x) ? '기말' : x); }
/* 시험 하나의 차례 키 (학년 → 학기 → 중간/기말) */
function so219Ord(rc){
  var s = rc.semester || {}, lv = so219Lv(s.grade), m = lv.match(/(초|중|고)(\d)/);
  var a = m ? ({ '초': 0, '중': 1, '고': 2 }[m[1]] * 10 + Number(m[2])) : 99;
  var t = Number(String(s.term || '').replace(/\D/g, '')) || 0, e = so219Exam(rc.examType || rc.examName);
  return a * 100 + t * 10 + (e === '중간' ? 1 : e === '기말' ? 2 : 3);
}
function so219Key(rc){ var s = rc.semester || {}; return so219Lv(s.grade) + ' ' + so219Term(s.term) + ' ' + so219Exam(rc.examType || rc.examName); }
function so219Math(rc){ var m = null; (rc.subjects || []).forEach(function(sj){ if (!m && sj && /수학/.test(String(sj.name || ''))) m = sj; }); return m; }
/* 학생의 학교 시험 (차례대로) — [{key, ord, rc, m}] */
function so219Sch(st){
  var recs = []; try { recs = (schoolScores && schoolScores[st.id]) || []; } catch(e){}
  return recs.map(function(rc){ return { key: so219Key(rc).trim(), ord: so219Ord(rc), rc: rc, m: so219Math(rc) }; })
    .sort(function(a, b){ return (a.ord - b.ord) || (String(a.rc.createdAt || '') < String(b.rc.createdAt || '') ? -1 : 1); });
}
function so219Num(v){ var n = Number(v); return (v === '' || v == null || !isFinite(n)) ? null : n; }

/* ── 🎓 학교 시험 카드 ── */
function so219SchCard(st){
  var L = so219Sch(st), ms = L.filter(function(x){ return x.m && so219Num(x.m.score) != null; }), o220 = soOf(st);
  so220CalLoad();
  var h = '<div class="so-card"><div class="so-ct">🎓 학교 시험 <small>실제 성적표 · 수학</small>'
    + '<button type="button" class="so-btn" style="margin-left:8px" onclick="so219Add(\'' + soE(st.id) + '\')">➕ 성적 넣기</button></div>';
  if (!L.length) return h + '<p class="so-note">아직 입력한 학교 성적이 없어요. «➕ 성적 넣기»로 넣으면 여기에 이어집니다.</p></div>';
  if (ms.length){
    var last = ms[ms.length - 1], prev = ms.length > 1 ? ms[ms.length - 2] : null, d = prev ? so219Num(last.m.score) - so219Num(prev.m.score) : null;
    h += '<div class="so-kp"><b>' + soE(last.m.score) + '점</b><span class="so-note" style="font-weight:800;color:#0d2240">' + soE(last.key) + '</span>'
      + (d == null ? '' : '<span class="' + (d >= 0 ? 'so-up' : 'so-dn') + '">' + (d >= 0 ? '↑' : '↓') + Math.abs(Math.round(d * 10) / 10) + ' <small style="font-weight:700;color:#64748b">' + soE(prev.key) + ' 대비</small></span>')
      + (last.m.grade ? '<span class="so-note">' + soE(last.m.grade) + '등급</span>' : '') + '</div>';
    /* 수학 점수 막대 */
    h += '<div style="display:flex;gap:10px;align-items:flex-end;height:150px;margin:6px 0 10px;overflow-x:auto">';
    ms.forEach(function(x, i){
      var sc = so219Num(x.m.score), cur = i === ms.length - 1, col = sc >= 90 ? '#059669' : sc >= 80 ? '#1d6fe8' : sc >= 70 ? '#b45309' : '#dc2626';
      h += '<div style="flex:1 0 64px;max-width:110px;display:flex;flex-direction:column;align-items:center;gap:3px">'
        + '<b style="font-size:15px;color:' + col + '">' + sc + '</b>'
        + '<div style="width:70%;height:' + Math.max(6, Math.round(sc * 1.0)) + 'px;background:' + col + ';border-radius:7px 7px 2px 2px;opacity:' + (cur ? 1 : .55) + '"></div>'
        + '<span style="font-size:11px;color:#64748b;font-weight:800;white-space:nowrap;text-align:center;line-height:1.35">' + soE(x.key.split(' ').slice(1).join(' ')) + '<br><small style="font-weight:700;color:#94a3b8">' + soE(x.key.split(' ')[0]) + '</small></span></div>';
    });
    h += '</div>';
  }
  h += '<table class="so-tbl"><thead><tr><th>시험</th><th>수학</th><th title="학교 시험 첫날 전 4주 동안 학원에서 본 시험 평균 → 학교 점수와의 차이">시험 전 4주 학원 → 학교</th><th>등급·석차</th><th>학교 평균</th><th>다른 과목</th></tr></thead><tbody>';
  L.slice().reverse().forEach(function(x){
    var k = st.id + '_' + (x.rc.id || x.key), op = !!SO.more[k], oth = (x.rc.subjects || []).filter(function(sj){ return sj && sj !== x.m; });
    h += '<tr><td><b>' + soE(x.key) + '</b>' + (x.rc.school ? '<br><small class="so-note">' + soE(x.rc.school) + '</small>' : '') + '</td>'
      + '<td><b style="font-size:14px">' + (x.m && x.m.score !== '' && x.m.score != null ? soE(x.m.score) + '점' : '—') + '</b></td>'
      + '<td style="white-space:normal">' + so220PreHtml(so220Pre(st, x, o220), x.m ? so219Num(x.m.score) : null) + '</td>'
      + '<td>' + soE([x.m && x.m.grade ? x.m.grade + '등급' : '', x.m && x.m.achievement ? x.m.achievement : '', x.m && x.m.rank ? x.m.rank : ''].filter(Boolean).join(' · ') || '—') + '</td>'
      + '<td>' + (x.m && x.m.average ? soE(x.m.average) : '—') + '</td><td style="white-space:normal">'
      + (oth.length ? (op ? oth.map(function(sj){ return soE(sj.name) + ' <b>' + soE(sj.score) + '</b>'; }).join(' · ') + ' ' : '')
        + '<button type="button" class="so-more" style="margin:0" onclick="soMore(\'' + soE(k) + '\')">' + (op ? '접기' : '＋ ' + oth.length + '과목') + '</button>' : '—') + '</td></tr>';
  });
  return h + '</tbody></table>' + SO220_NOTE + '</div>';
}
/* 학생 한 명 — 학교 시험을 맨 위로 (바탕 soDetail 을 잘라서 순서만 바꾼다) */
if (typeof soDetail === 'function'){
  soDetail = (function(o){ return function(st, inProfile){
    var h = o.apply(this, arguments);
    try {
      var iW = h.indexOf('<div class="so-card"><div class="so-ct">🌐'),
          iT = h.indexOf('</div><div class="so-two"><div class="so-card"><div class="so-ct">🎓'),
          iD = h.indexOf('</div><div class="so-card"><div class="so-ct">📝');
      if (iW < 0 || iT < iW || iD < iT) return h;
      var head = h.slice(0, iW), W = h.slice(iW, iT) + '</div>', D = h.slice(iD + 6, h.length - 6);
      return head + so219SchCard(st) + W + D;
    } catch(e){ return h; }
  }; })(soDetail);
}
window.so219Add = function(id){ try { SS_MAIN_QUICK_STUDENT = id; } catch(e){} SS_MAIN_TAB = 'add'; VIEW = 'schoolscore'; render(); };
window.so219Go = function(tab){ SS_MAIN_TAB = tab; if (tab === 'add' && SO.sel){ try { SS_MAIN_QUICK_STUDENT = SO.sel; } catch(e){} } VIEW = 'schoolscore'; render(); };

/* ── 거르기 · 정렬 ── */
function so219Grades(all){
  var gs = []; all.forEach(function(s){ var g = soShortGrade(s.grade); if (g && gs.indexOf(g) < 0) gs.push(g); });
  var ord = { '초': 0, '중': 1, '고': 2 }; return gs.sort(function(a, b){ return (ord[a[0]] - ord[b[0]]) || (a < b ? -1 : 1); });
}
function so219Schools(all){ var s = []; all.forEach(function(x){ var n = String(x.school || ''); if (n && s.indexOf(n) < 0) s.push(n); }); return s.sort(); }
function so219Last(st){ var ms = so219Sch(st).filter(function(x){ return x.m && so219Num(x.m.score) != null; }); return ms.length ? ms[ms.length - 1] : null; }
function so219List(){
  var q = String(SO.q || '').replace(/\s+/g, '');
  var L = soStudents().filter(function(s){
    if (SO.g !== 'all' && soShortGrade(s.grade) !== SO.g) return false;
    if (SO.sch && String(s.school || '') !== SO.sch) return false;
    if (q && String(s.name || '').replace(/\s+/g, '').indexOf(q) < 0) return false;
    return true;
  }).map(function(s){ return { st: s, o: soOf(s), ls: so219Last(s) }; });
  var nm = function(a, b){ return String(a.st.name).localeCompare(String(b.st.name), 'ko'); };
  if (SO.sort === 'rank') L.sort(function(a, b){ var x = soPct(soLast(soNatList(a.o))), y = soPct(soLast(soNatList(b.o))); return ((x == null ? 9 : x) - (y == null ? 9 : y)) || nm(a, b); });
  else if (SO.sort === 'drop') L.sort(function(a, b){ return (soDrop(b.o) - soDrop(a.o)) || nm(a, b); });
  else if (SO.sort === 'school') L.sort(function(a, b){ var x = a.ls ? so219Num(a.ls.m.score) : -1, y = b.ls ? so219Num(b.ls.m.score) : -1; return (y - x) || nm(a, b); });
  else L.sort(nm);
  return L;
}
window.so219Q = function(v){
  SO.q = String(v || ''); render();
  setTimeout(function(){ var el = document.getElementById('SO219_Q'); if (el){ el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch(e){} } }, 0);
};
window.so219Mode = function(m){ SO.mode = m; render(); };
window.so219SetSch = function(v){ SO.sch = v; render(); };
window.so219Pick = function(id){ SO.sel = id; SO.mode = 'stu'; render(); };
window.so219All = function(){ SO.all = !SO.all; render(); };

/* ── 왼쪽 칸 ── */
var SO219_CSS = '<style>'
  + '.so219-q{display:block;width:calc(100% - 20px);margin:4px 10px 6px;box-sizing:border-box;border:0;border-radius:10px;padding:9px 12px;font:inherit;font-size:14px;font-weight:700;background:rgba(255,255,255,.95);color:#0d2240;outline:none}'
  + '.so219-ch{display:flex;flex-wrap:wrap;gap:5px;padding:2px 10px 6px}.so219-ch button{border:1.5px solid rgba(255,255,255,.22);background:transparent;color:#e8eef6;border-radius:999px;padding:4px 10px;font:inherit;font-size:12px;font-weight:800;cursor:pointer}'
  + '.so219-ch button.on{background:#fff;color:#0d2240;border-color:#fff}'
  + '.so219-sel{display:block;width:calc(100% - 20px);margin:2px 10px 6px;border:0;border-radius:9px;padding:7px 10px;font:inherit;font-size:12.5px;font-weight:800;background:rgba(255,255,255,.12);color:#fff}'
  + '.so219-sel option{color:#0d2240}'
  + '.so219-sc{flex:none;text-align:right;font-size:13px;font-weight:900}.so219-sc small{display:block;font-size:10.5px;font-weight:700;margin:0}'
  + '.so219-tb{width:100%;border-collapse:collapse;font-size:13px;background:#fff}.so219-tb th{position:sticky;top:0;background:#f5f7fb;text-align:center;font-size:11.5px;color:#475569;font-weight:800;padding:8px 6px;border-bottom:1px solid #e2e8f0;white-space:nowrap}'
  + '.so219-tb td{padding:8px 6px;border-bottom:1px solid #eef2f7;text-align:center;white-space:nowrap}.so219-tb td.n{text-align:left;cursor:pointer}.so219-tb td.n:hover b{color:#1d6fe8;text-decoration:underline}'
  + '.so219-tb tr.avg td{background:#f8fafc;font-weight:800;color:#475569}.so219-tb .mi{color:#cbd5e1;font-weight:700}'
  + '</style>';
function so219Left(){
  var all = soStudents(), gs = so219Grades(all), ss = so219Schools(all), L = so219List();
  if (!SO.sel || !L.some(function(x){ return x.st.id === SO.sel; })) SO.sel = L.length ? L[0].st.id : null;
  var h = SO219_CSS + l3LeftHead('scoreov');
  h += '<input id="SO219_Q" class="so219-q" type="search" placeholder="🔎 이름 검색" value="' + soE(SO.q) + '" oninput="so219Q(this.value)">';
  h += '<div class="l3-sec">학년</div><div class="so219-ch"><button type="button" class="' + (SO.g === 'all' ? 'on' : '') + '" onclick="soSetG(\'all\')">전체</button>'
    + gs.map(function(g){ return '<button type="button" class="' + (SO.g === g ? 'on' : '') + '" onclick="soSetG(\'' + soE(g) + '\')">' + soE(g) + '</button>'; }).join('') + '</div>';
  if (ss.length > 1) h += '<select class="so219-sel" onchange="so219SetSch(this.value)"><option value="">🏫 학교 전체</option>'
    + ss.map(function(s){ return '<option value="' + soE(s) + '"' + (SO.sch === s ? ' selected' : '') + '>' + soE(s) + '</option>'; }).join('') + '</select>';
  h += '<div class="l3-sec">보기</div><div class="so219-ch">'
    + [['stu', '👤 학생별'], ['table', '📋 학년 성적표']].map(function(x){ return '<button type="button" class="' + (SO.mode === x[0] ? 'on' : '') + '" onclick="so219Mode(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="l3-sec">정렬</div><div class="so219-ch">'
    + [['name', '이름'], ['school', '학교 점수'], ['rank', '전국 위치'], ['drop', '최근 하락']].map(function(x){ return '<button type="button" class="' + (SO.sort === x[0] ? 'on' : '') + '" onclick="soSetSort(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('') + '</div>';
  h += '<div class="l3-sec">학생 ' + L.length + '명</div>';
  if (!L.length) h += '<div class="l3-sec" style="font-weight:700;letter-spacing:0">찾는 학생이 없어요</div>';
  L.forEach(function(x){
    var w = soLast(soNatList(x.o)), on = SO.mode === 'stu' && SO.sel === x.st.id;
    h += '<button type="button" class="l3-lb' + (on ? ' on' : '') + '" onclick="so219Pick(\'' + soE(x.st.id) + '\')"><span>' + soE(x.st.name)
      + '<small>' + soE(soShortGrade(x.st.grade)) + (x.st.group ? ' · ' + soE(x.st.group) : '') + (x.st.school ? ' · ' + soE(String(x.st.school).replace(/학교$/, '')) : '') + '</small></span>'
      + '<span class="so219-sc">' + (x.ls ? '🎓 ' + soE(x.ls.m.score) : '<span style="opacity:.45">🎓 —</span>') + '<small>' + (w ? '주간 ' + w.s : '') + '</small></span></button>';
  });
  h += '<div class="l3-sec">🎓 학교성적 넣기</div>'
    + '<button type="button" class="l3-lb" onclick="so219Go(\'add\')"><span>➕ 빠른 추가<small>지금 고른 학생으로 열려요</small></span></button>'
    + '<button type="button" class="l3-lb" onclick="so219Go(\'capture\')"><span>📸 캡처 자동 추출<small>통지표·분포표 사진 → AI</small></span></button>'
    + '<button type="button" class="l3-lb" onclick="so219Go(\'stats\')"><span>📊 통계/분석</span></button>';
  return h + l3CommonFold();
}
if (typeof perViewLeftNav === 'function'){
  perViewLeftNav = (function(o){ return function(v){
    if (v === 'scoreov' && isDesktop()) return so219Left();
    return o.apply(this, arguments);
  }; })(perViewLeftNav);
}

/* ── 📋 학년 성적표 ── */
function so219Table(L){
  var cols = {}, rows = L.map(function(x){ var S = so219Sch(x.st), by = {}; S.forEach(function(e){ if (e.m && so219Num(e.m.score) != null){ by[e.key] = e; cols[e.key] = Math.max(cols[e.key] || 0, e.ord); } }); return { x: x, by: by }; });
  var sample = {}; rows.forEach(function(r){ Object.keys(r.by).forEach(function(k){ if (!sample[k]) sample[k] = r.by[k].rc; }); });
  so220CalLoad();
  var keys = Object.keys(cols).sort(function(a, b){ return cols[a] - cols[b]; });
  var more = keys.length > 4 && !SO.all; if (more) keys = keys.slice(-4);
  var h = '<div class="so-card" style="padding:0;overflow:hidden"><div class="so-ct" style="padding:12px 14px 4px">📋 학년 성적표 <small>' + soE(SO.g === 'all' ? '전체 학년' : SO.g) + (SO.sch ? ' · ' + soE(SO.sch) : '') + ' · 수학 · 이름을 누르면 학생별로</small></div>';
  if (!keys.length) return h + '<p class="so-note" style="padding:0 14px 14px">이 학생들은 아직 학교 성적이 없어요. 왼쪽 «➕ 빠른 추가»로 넣어 주세요.</p></div>';
  var last = keys[keys.length - 1];
  rows.sort(function(a, b){ var x = a.by[last] ? so219Num(a.by[last].m.score) : -1, y = b.by[last] ? so219Num(b.by[last].m.score) : -1; return (y - x) || String(a.x.st.name).localeCompare(String(b.x.st.name), 'ko'); });
  h += '<div style="padding:0 14px 8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">'
    + keys.map(function(k){ var n = rows.filter(function(r){ return r.by[k]; }).length; return '<span class="so-rk" style="background:' + (n < rows.length ? '#fef3c7;color:#b45309' : '#ecfdf5;color:#059669') + '">' + soE(k) + ' 입력 ' + n + '/' + rows.length + '명</span>'; }).join('')
    + (Object.keys(cols).length > 4 ? '<button type="button" class="so-more" style="margin:0" onclick="so219All()">' + (SO.all ? '최근 4개만' : '지난 시험 ' + (Object.keys(cols).length - 4) + '개 더 보기') + '</button>' : '') + '</div>';
  h += '<div style="overflow:auto;max-height:calc(100vh - 300px)"><table class="so219-tb"><thead><tr><th style="text-align:left">학생</th><th>학년·학교</th>'
    + keys.map(function(k){ return '<th>' + soE(k) + '</th>'; }).join('') + '<th>직전 대비</th><th title="' + soE(last) + ' 첫날 전 4주 학원 시험 평균 → 학교 점수 차이">시험 전 4주 학원 → 학교</th><th>🌐 최근 주간</th></tr></thead><tbody>';
  rows.forEach(function(r){
    var st = r.x.st, w = soLast(soNatList(r.x.o));
    var have = keys.filter(function(k){ return r.by[k]; }), d = null;
    if (r.by[last]){ var ix = keys.indexOf(last), pk = null; for (var i = ix - 1; i >= 0; i--){ if (r.by[keys[i]]){ pk = keys[i]; break; } } if (pk) d = so219Num(r.by[last].m.score) - so219Num(r.by[pk].m.score); }
    h += '<tr><td class="n" onclick="so219Pick(\'' + soE(st.id) + '\')"><b>' + soE(st.name) + '</b></td><td style="color:#64748b;font-size:12px">' + soE(soShortGrade(st.grade)) + (st.school ? ' · ' + soE(String(st.school).replace(/학교$/, '')) : '') + '</td>';
    keys.forEach(function(k){ var e = r.by[k]; h += '<td>' + (e ? '<b style="font-size:14px">' + soE(e.m.score) + '</b>' + (e.m.grade ? '<small class="so-note"> ' + soE(e.m.grade) + '등급</small>' : '') : '<span class="mi">—</span>') + '</td>'; });
    h += '<td>' + (d == null ? '<span class="mi">—</span>' : '<span class="' + (d >= 0 ? 'so-up' : 'so-dn') + '">' + (d >= 0 ? '↑' : '↓') + Math.abs(Math.round(d * 10) / 10) + '</span>') + '</td>'
      + '<td>' + (r.by[last] ? so220PreHtml((r.pre = so220Pre(st, r.by[last], r.x.o)), so219Num(r.by[last].m.score)) : '<span class="mi">—</span>') + '</td>'
      + '<td>' + (w ? '<b>' + w.s + '</b> ' + soRk(w.r, w.n) : '<span class="mi">—</span>') + '</td></tr>';
    void have;
  });
  h += '<tr class="avg"><td>평균</td><td></td>' + keys.map(function(k){ var v = rows.map(function(r){ return r.by[k] ? so219Num(r.by[k].m.score) : null; }).filter(function(n){ return n != null; });
    return '<td>' + (v.length ? Math.round(v.reduce(function(a, b){ return a + b; }, 0) / v.length * 10) / 10 : '—') + '</td>'; }).join('') + '<td></td><td>' + so220GapAvg(rows, last) + '</td><td></td></tr>';
  h += '</tbody></table></div>' + SO220_NOTE.replace('margin:8px 0 0', 'margin:8px 14px 12px') + '</div>';
  return h + so220Missing(rows, last, sample[last]);
}

/* ── 가운데 ── */
if (typeof rScoreOv === 'function'){
  rScoreOv = (function(o){ return function(){
    if (!isDesktop()){
      /* 폰: 예전 화면 + 이름 검색 (목록을 검색으로 거른다) */
      var keep = soStudents;
      var q = String(SO.q || '').replace(/\s+/g, '');
      if (q) soStudents = function(){ return keep().filter(function(s){ return String(s.name || '').replace(/\s+/g, '').indexOf(q) >= 0; }); };
      var h0; try { h0 = o.apply(this, arguments); } finally { soStudents = keep; }
      return SO219_CSS.replace('.so219-q{', '.so219-q{background:#fff;border:1.5px solid #cbd5e1!important;') + '<input id="SO219_Q" class="so219-q" style="width:100%;margin:0 0 10px;border:1.5px solid #cbd5e1" type="search" placeholder="🔎 이름 검색" value="' + soE(SO.q) + '" oninput="so219Q(this.value)">' + h0;
    }
    soLoad(false);
    var L = so219List();
    if (!SO.sel || !L.some(function(x){ return x.st.id === SO.sel; })) SO.sel = L.length ? L[0].st.id : null;
    var h = SO_CSS + SO219_CSS + '<div style="max-width:1400px">';
    h += '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px">'
      + [['stu', '👤 학생별'], ['table', '📋 학년 성적표']].map(function(x){ return '<button type="button" class="so-chip' + (SO.mode === x[0] ? ' on' : '') + '" style="font-size:13px;padding:6px 14px" onclick="so219Mode(\'' + x[0] + '\')">' + x[1] + '</button>'; }).join('')
      + '<span class="so-note" style="margin-left:6px">' + soE(SO.g === 'all' ? '전체 학년' : SO.g) + (SO.sch ? ' · ' + soE(SO.sch) : '') + (SO.q ? ' · «' + soE(SO.q) + '»' : '') + ' · ' + L.length + '명 — 거르기는 왼쪽에서</span>'
      + (SO.busy && !SO.loaded ? '<b class="so-note">불러오는 중…</b>' : '')
      + '<span style="flex:1"></span><button type="button" class="so-btn" onclick="soReload()">↻ 새로</button></div>';
    if (SO.mode === 'table') h += so219Table(L);
    else {
      var sel = L.filter(function(x){ return x.st.id === SO.sel; })[0];
      h += sel ? soDetail(sel.st, false) : '<p class="so-note">왼쪽에서 학생을 골라 주세요.</p>';
    }
    return h + '</div>';
  }; })(rScoreOv);
}

/* ═════════════════════════════════════════════════════════════════
 * v19-220: ② 학원 시험 vs 실제 학교 점수 · ⑤ 아직 안 넣은 학생 바로 넣기 (원장 2026-12-19 「추천대로 2번 5번」)
 *  ② «시험 전 4주 학원 → 학교»: 학교 시험 첫날(나이스 학사일정 school_calendar · 지난 학년이면 어림 날짜) 전 28일 동안
 *     학원에서 본 🌐 전국주간 · 📝 일일테스트 평균 → 학교 수학 점수와의 차이(+ 는 학교가 더 높음). 학생별 표 · 성적표 둘 다.
 *     (기출모의·자체모의·백지테스트는 11월 이후 기록이 없어 주간·일일을 쓴다)
 *  ⑤ 성적표 아래 «✍️ 아직 안 넣은 학생»: 맨 오른쪽 시험(가장 최근)에 점수가 없는 같은 학년 학생 — 점수 칸에 적고 Enter/저장.
 *     저장은 빠른 추가와 같은 길(addSchoolScore → school_scores · 서버 동기화). 같은 시험이 이미 있으면 넣지 않는다.
 * ═════════════════════════════════════════════════════════════════ */
var SO220 = { cal: null, calBusy: false, inp: {}, sample: null };
var SO220_NOTE = '<p class="so-note" style="margin:8px 0 0">«시험 전 4주 학원 → 학교» = 학교 시험 첫날(나이스 학사일정) 전 4주 동안 학원에서 본 전국주간·일일테스트 평균 → 학교 수학 점수와의 차이. <b class="so-up">+</b> 는 학교 점수가 학원 시험 평균보다 높다는 뜻 · 비교는 주간이 있으면 주간, 없으면 일일.</p>';
function so220CalLoad(){
  if (SO220.cal || SO220.calBusy) return;
  var sb = null; try { sb = getSupaClient(); } catch(e){} if (!sb) return;
  SO220.calBusy = true;
  sb.from('lumen_store').select('value').eq('key', 'school_calendar').then(function(r){
    var v = r && r.data && r.data[0] ? r.data[0].value : null;
    if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } }
    SO220.cal = (v && v.schools) || []; SO220.calBusy = false;
    try { if (VIEW === 'scoreov' || VIEW === 'student_detail') render(); } catch(e){}
  }, function(){ SO220.cal = []; SO220.calBusy = false; });
}
function so220GNum(lv){ var m = String(lv || '').match(/(초|중|고)(\d)/); return m ? ({ '초': 0, '중': 6, '고': 9 }[m[1]] + Number(m[2])) : null; }
function so220SchoolYear(){ var d = new Date(Date.now() + 9 * 3600000); return d.getUTCMonth() >= 2 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; }
var SO220_DEF = { '1학기 중간': '04-27', '1학기 기말': '07-01', '2학기 중간': '10-01', '2학기 기말': '12-10' };
/* 그 학교 시험 첫날 */
function so220ExamDate(st, x){
  if (x.rc.examDate) return String(x.rc.examDate).slice(0, 10);
  var s = x.rc.semester || {}, lv = so219Lv(s.grade), gn = so220GNum(lv), cur = so220GNum(soShortGrade(st.grade));
  var lab = so219Term(s.term) + ' ' + so219Exam(x.rc.examType || x.rc.examName);
  var y = so220SchoolYear() - ((cur != null && gn != null) ? (cur - gn) : 0);
  if (cur != null && gn === cur && SO220.cal){
    var sc = SO220.cal.filter(function(c){ return c && c.name === st.school; })[0];
    if (sc){
      var g = Number(lv.slice(1));
      var e = (sc.exams || []).filter(function(e){ return e && e.label === lab && (!e.grades || !e.grades.length || e.grades.indexOf(g) >= 0); })[0];
      if (e && e.from) return e.from;
    }
  }
  var md = SO220_DEF[lab]; return md ? y + '-' + md : '';
}
function so220Pre(st, x, o){
  var d = so220ExamDate(st, x); if (!d) return null;
  var t0 = new Date(Date.parse(d) - 28 * 86400000).toISOString().slice(0, 10);
  var inW = function(e){ return e && e.d >= t0 && e.d < d && isFinite(Number(e.s)); };
  var wk = (o.wk || []).filter(inW), dy = (o.dy || []).filter(inW);
  var av = function(a){ return a.length ? Math.round(a.reduce(function(s, e){ return s + Number(e.s); }, 0) / a.length * 10) / 10 : null; };
  return { date: d, wk: av(wk), wn: wk.length, dy: av(dy), dn: dy.length };
}
function so220Gap(p, sc){ if (!p || sc == null) return null; var b = p.wn ? p.wk : (p.dn ? p.dy : null); return b == null ? null : Math.round((sc - b) * 10) / 10; }
function so220PreHtml(p, sc){
  if (!p || (!p.wn && !p.dn)) return '<span class="mi" style="color:#cbd5e1">—</span>';
  var parts = [];
  if (p.wn) parts.push('주간 ' + p.wk + '<small class="so-note">(' + p.wn + '회)</small>');
  if (p.dn) parts.push('일일 ' + p.dy + '<small class="so-note">(' + p.dn + '회)</small>');
  var g = so220Gap(p, sc);
  return parts.join(' · ') + (g == null ? '' : ' → <b class="' + (g >= 0 ? 'so-up' : 'so-dn') + '">' + (g >= 0 ? '+' : '') + g + '</b>');
}
function so220GapAvg(rows, last){
  var v = rows.map(function(r){ return r.by[last] ? so220Gap(r.pre, so219Num(r.by[last].m.score)) : null; }).filter(function(n){ return n != null; });
  if (!v.length) return '';
  var a = Math.round(v.reduce(function(s, n){ return s + n; }, 0) / v.length * 10) / 10;
  return '<b class="' + (a >= 0 ? 'so-up' : 'so-dn') + '">' + (a >= 0 ? '+' : '') + a + '</b><small class="so-note"> (' + v.length + '명)</small>';
}
/* ⑤ 아직 안 넣은 학생 */
function so220Missing(rows, last, smp){
  if (!smp) return '';
  var lv = so219Lv((smp.semester || {}).grade);
  var miss = rows.filter(function(r){ return !r.by[last] && soShortGrade(r.x.st.grade) === lv; });
  SO220.sample = { key: last, semester: { term: (smp.semester || {}).term, grade: (smp.semester || {}).grade }, examType: smp.examType || smp.examName || '' };
  if (!miss.length) return '<div class="so-card" style="border-color:#bbf7d0;background:#f0fdf4"><b style="color:#059669">✅ ' + soE(last) + ' — 이 목록 학생은 모두 넣었어요</b></div>';
  var h = '<div class="so-card" style="border-color:#fde68a"><div class="so-ct">✍️ 아직 안 넣은 학생 <small>' + soE(last) + ' · ' + miss.length + '명 · 수학 점수만 적고 Enter</small></div>'
    + '<div style="display:flex;flex-direction:column;gap:6px">';
  miss.forEach(function(r){
    var st = r.x.st, id = soE(st.id);
    h += '<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;border:1px solid #e2e8f0;border-radius:10px;padding:7px 10px">'
      + '<b style="min-width:70px">' + soE(st.name) + '</b><span class="so-note">' + soE(soShortGrade(st.grade)) + (st.school ? ' · ' + soE(String(st.school).replace(/학교$/, '')) : '') + (st.group ? ' · ' + soE(st.group) : '') + '</span>'
      + '<span style="flex:1"></span>'
      + '<input id="SO220_' + id + '" type="number" inputmode="decimal" min="0" max="100" step="0.1" placeholder="점수" value="' + soE(SO220.inp[st.id] || '') + '" oninput="SO220.inp[\'' + id + '\']=this.value" onkeydown="if(event.key===\'Enter\')so220Save(\'' + id + '\')" style="width:84px;border:1.5px solid #cbd5e1;border-radius:9px;padding:6px 8px;font:inherit;font-size:14px;font-weight:800">'
      + '<button type="button" class="so-btn" style="background:#0d2240;color:#fff" onclick="so220Save(\'' + id + '\')">저장</button>'
      + '<button type="button" class="so-more" style="margin:0" onclick="so219Add(\'' + id + '\')">다른 과목·등급까지</button></div>';
  });
  return h + '</div></div>';
}
window.so220Save = function(id){
  var smp = SO220.sample; if (!smp) return;
  var el = document.getElementById('SO220_' + id), raw = el ? el.value : SO220.inp[id];
  var v = Number(String(raw == null ? '' : raw).trim());
  if (raw === '' || raw == null || !isFinite(v) || v < 0 || v > 100){ try { plToast('0~100 사이 점수를 적어 주세요'); } catch(e){ alert('0~100 사이 점수를 적어 주세요'); } if (el) el.focus(); return; }
  var st = soStudents().filter(function(s){ return s.id === id; })[0]; if (!st) return;
  if (so219Sch(st).some(function(x){ return x.key === smp.key; })){ try { plToast('이미 ' + smp.key + ' 기록이 있어요'); } catch(e){} return; }
  addSchoolScore(id, { memo: '', examDate: '', examName: '', examType: smp.examType, semester: { term: smp.semester.term, grade: smp.semester.grade },
    subjects: [{ name: '수학', score: v, grade: null, rank: '', achievement: '' }] });
  delete SO220.inp[id];
  try { plToast('✅ ' + st.name + ' ' + smp.key + ' ' + v + '점 저장'); } catch(e){}
  render();
  setTimeout(function(){ var nx = document.querySelector('input[id^="SO220_"]'); if (nx) nx.focus(); }, 0);
};
