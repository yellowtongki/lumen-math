/* ═══════════════════════════════════════════════════════════════════
 * v19-207: 📝 기말 대비 · 소식 관리 — 학생앱에 보이는 것을 학원앱에서 보고 고친다
 *   원장 2026-12-01 「학생앱에 표시되는 기능은 당연히 학원앱에서 보여지고 수정가능해야 한다」
 *   메뉴 「📱 학생앱」 › 📝 기말 대비 · 소식 (VIEW='exmadmin') — 탭 세 개
 *   🆕 소식      app_news {student:[묶음], parent:[묶음]} 고치기 · 새 묶음 · 누가 확인했나(news_read_<코드>)
 *   🔎 개념 O/X  ox_sets 묶음 켜고 끄기(학생앱에 보이기) · 문장·참/거짓·이유 고치기 · 묶음 추가/삭제 · 학생 결과(ox_log_<코드>)
 *   🏫 학교 기출 sx_<학교>_<학년> 문항 보기 · 숨기기 · 정답 고치기 · 학생 풀이 기록(sx_log_<코드>)
 *   화면이 서버에서 바로 읽고 「💾 저장」 때만 쓴다(이 기기 사본 없음). 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var EXA = { tab: 'news', loaded: false, busy: false, news: { student: [], parent: [] }, ox: [], sx: {}, reads: {}, oxLog: {}, sxLog: {}, grade: '', sxKey: '', unit: '', dirty: {}, msg: '', who: 'student' };
function exaSb(){ try { return (typeof plSb === 'function') ? plSb() : getSupaClient(); } catch(e){ return null; } }
function exaE(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function exaName(code){ var s = (students || []).filter(function(x){ return x && x.lumen_rec_code === code; })[0]; return s ? s.name : code; }
function exaActive(){ return (students || []).filter(function(s){ return s && !s.withdrawn && s.lumen_rec_code; }); }
function exaGradeOf(st){ var m = String((st && st.grade) || '').match(/(중|고)[^0-9]*([1-3])/); return m ? (m[1] + m[2]) : ''; }
function exaSchoolOf(st){ return String((st && st.school) || '').replace(/\s/g, '').replace('고등학교', '고').replace('중학교', '중'); }
window.exaKick = function(force){
  if (EXA.busy) return; if (EXA.loaded && !force) return; var sb = exaSb(); if (!sb) return;
  EXA.busy = true;
  sb.from('lumen_store').select('key,value').or('key.like.sx_%,key.like.ox_%,key.eq.app_news,key.like.news_read_%').then(function(r){
    var sx = {}, reads = {}, ol = {}, sl = {}, ox = [], news = { student: [], parent: [] };
    ((r && r.data) || []).forEach(function(row){
      var k = String(row.key), v = row.value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } } if (!v) return;
      if (k === 'app_news'){ news.student = Array.isArray(v.student) ? v.student : []; news.parent = Array.isArray(v.parent) ? v.parent : []; }
      else if (k === 'ox_sets') ox = Array.isArray(v.sets) ? v.sets : [];
      else if (k.indexOf('ox_log_') === 0) ol[k.slice(7)] = v;
      else if (k.indexOf('sx_log_') === 0) sl[k.slice(7)] = v;
      else if (k.indexOf('news_read_') === 0) reads[k.slice(10)] = v;
      else if (k.indexOf('sx_') === 0 && Array.isArray(v.items)) sx[k] = v;
    });
    EXA.news = news; EXA.ox = ox; EXA.sx = sx; EXA.reads = reads; EXA.oxLog = ol; EXA.sxLog = sl; EXA.loaded = true; EXA.busy = false; EXA.dirty = {};
    if (VIEW === 'exmadmin') render();
  }, function(){ EXA.busy = false; });
};
function exaSave(key, value, tag){
  var sb = exaSb(); if (!sb) return; var now = new Date().toISOString();
  sb.from('lumen_store').upsert({ key: key, value: value, updated_at: now }, { onConflict: 'key' }).then(function(r){
    if (r && r.error){ EXA.msg = '⚠️ 저장 실패 — 다시 눌러 주세요'; } else { EXA.msg = '✅ 저장했어요 — 학생앱에 바로 반영돼요'; delete EXA.dirty[tag]; }
    if (VIEW === 'exmadmin') render(); setTimeout(function(){ if (EXA.msg){ EXA.msg = ''; if (VIEW === 'exmadmin') render(); } }, 3500);
  }, function(){ EXA.msg = '⚠️ 저장 실패 — 다시 눌러 주세요'; if (VIEW === 'exmadmin') render(); });
}
function exaDirty(tag){ if (!EXA.dirty[tag]){ EXA.dirty[tag] = 1; var b = document.getElementById('exa-save-' + tag); if (b) b.className = 'exa-save on'; } }
window.exaTab = function(t){ EXA.tab = t; render(); };
var EXA_CSS = '<style>.exa{padding:14px;display:flex;flex-direction:column;gap:12px;max-width:1100px}.exa-tabs{display:flex;gap:6px;flex-wrap:wrap}.exa-tabs button,.exa-chips button{border:1.5px solid #e2e8f0;background:#fff;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:800;color:#475569;cursor:pointer;font-family:inherit}'
  + '.exa-tabs button.on,.exa-chips button.on{background:#0d2240;border-color:#0d2240;color:#fff}.exa-chips{display:flex;gap:6px;flex-wrap:wrap}.exa-card{background:#fff;border:1.5px solid #e8edf5;border-radius:14px;padding:14px}'
  + '.exa-card h3{margin:0 0 8px;font-size:14.5px;font-weight:900;color:#0d2240;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.exa-card h3 small{font-size:11.5px;color:#94a3b8;font-weight:700}'
  + '.exa-note{font-size:12px;font-weight:700;color:#64748b;line-height:1.6}.exa input[type=text],.exa textarea,.exa select{border:1.5px solid #e2e8f0;border-radius:8px;padding:7px 9px;font-size:13px;font-family:inherit;box-sizing:border-box;width:100%}'
  + '.exa-row{display:grid;gap:6px;align-items:center;padding:7px 0;border-top:1px dashed #e8edf5}.exa-row.n{grid-template-columns:54px 1fr 2fr 170px 30px}.exa-row.o{grid-template-columns:64px 1.3fr 1.5fr 76px}'
  + '.exa-btn{border:1.5px solid #e2e8f0;background:#f8fafc;border-radius:8px;padding:6px 10px;font-size:12px;font-weight:800;color:#475569;cursor:pointer;font-family:inherit;white-space:nowrap}.exa-btn.r{color:#dc2626;border-color:#fecaca;background:#fef2f2}'
  + '.exa-save{border:none;background:#cbd5e1;color:#fff;border-radius:10px;padding:9px 18px;font-size:13px;font-weight:900;cursor:pointer;font-family:inherit}.exa-save.on{background:#0f9d6b}'
  + '.exa-tf{border:1.5px solid;border-radius:8px;padding:6px 0;font-size:12.5px;font-weight:900;cursor:pointer;font-family:inherit;width:100%}.exa-tf.t{background:#dcfce7;border-color:#86efac;color:#15803d}.exa-tf.f{background:#fee2e2;border-color:#fca5a5;color:#dc2626}'
  + '.exa-sw{border:1.5px solid #e2e8f0;border-radius:99px;padding:4px 12px;font-size:12px;font-weight:900;cursor:pointer;font-family:inherit;background:#f1f5f9;color:#94a3b8}.exa-sw.on{background:#dcfce7;border-color:#86efac;color:#15803d}'
  + '.exa-q{display:grid;grid-template-columns:150px 1fr auto;gap:10px;align-items:center;padding:8px 0;border-top:1px dashed #e8edf5;font-size:12.5px;font-weight:700;color:#475569}.exa-q img{width:150px;max-height:110px;object-fit:contain;object-position:left top;border:1px solid #e8edf5;border-radius:6px;background:#fff;cursor:zoom-in}'
  + '.exa-q.hide{opacity:.45}.exa-q b{color:#0d2240}.exa-pill{display:inline-block;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:900;background:#eef2f7;color:#475569;margin-right:4px}.exa-pill.g{background:#dcfce7;color:#15803d}.exa-pill.r{background:#fee2e2;color:#dc2626}'
  + '.exa-msg{font-size:12.5px;font-weight:900;color:#0f9d6b}</style>';
function rExmAdmin(){
  if (!EXA.loaded){ exaKick(); return '<div style="padding:40px;text-align:center;color:#94a3b8;font-weight:700">⏳ 학생앱 자료 불러오는 중…</div>'; }
  var h = EXA_CSS + '<div class="exa"><div class="exa-card"><h3>📝 기말 대비 · 소식 <small>학생앱·학부모앱에 보이는 그대로 · 고치고 «💾 저장»을 눌러야 반영돼요</small><span style="margin-left:auto" class="exa-msg" id="exa-msg">' + exaE(EXA.msg) + '</span><button class="exa-btn" onclick="exaKick(true)">🔄 새로 읽기</button></h3>'
    + '<div class="exa-tabs">' + [['news', '🆕 소식'], ['ox', '🔎 개념 O/X'], ['sx', '🏫 학교 기출']].map(function(t){ return '<button class="' + (EXA.tab === t[0] ? 'on' : '') + '" onclick="exaTab(\'' + t[0] + '\')">' + t[1] + '</button>'; }).join('') + '</div></div>';
  h += EXA.tab === 'news' ? exaNewsHtml() : (EXA.tab === 'ox' ? exaOxHtml() : exaSxHtml());
  return h + '</div>';
}
window.rExmAdmin = rExmAdmin;
/* ── 🆕 소식 ── */
var EXA_GO = { student: [['', '단추 없음'], ['screen-planner-score', '내 플래너 점수'], ['screen-planner', '플래너 제출'], ['screen-sx', '우리 학교 기출'], ['screen-ox', '개념 O/X'], ['screen-streak', '연속 기록']], parent: [['', '단추 없음'], ['planner', '플래너 기록'], ['hw', '숙제'], ['score', '성적'], ['rec', '녹음 기록']] };
function exaNewsHtml(){
  var who = EXA.who, list = EXA.news[who] || [], act = exaActive();
  var h = '<div class="exa-card"><h3>🆕 «새로 생겼어요» 소식 창 <small>앱을 열면 안 본 소식이 한 번 떠요 · 「보이는 날까지」가 지나면 안 떠요</small></h3><div class="exa-chips">'
    + [['student', '📱 학생앱'], ['parent', '👪 학부모앱']].map(function(t){ return '<button class="' + (who === t[0] ? 'on' : '') + '" onclick="EXA.who=\'' + t[0] + '\';render()">' + t[1] + ' ' + (EXA.news[t[0]] || []).length + '</button>'; }).join('')
    + '<button class="exa-btn" style="margin-left:auto" onclick="exaNewsAdd()">＋ 새 소식 묶음</button><button id="exa-save-news" class="exa-save' + (EXA.dirty.news ? ' on' : '') + '" onclick="exaNewsSave()">💾 저장</button></div></div>';
  if (!list.length) h += '<div class="exa-card exa-note">아직 소식이 없어요. «＋ 새 소식 묶음»으로 만들어 보세요.</div>';
  list.forEach(function(b, bi){
    var seen = 0, not = []; act.forEach(function(s){ var r = EXA.reads[s.lumen_rec_code]; if (r && r.seen && r.seen[b.id] && r[who]) seen++; else not.push(s.name); });
    h += '<div class="exa-card"><h3>📅 <input type="text" style="width:110px" value="' + exaE(b.date) + '" onchange="exaNewsSet(' + bi + ',-1,\'date\',this.value)" aria-label="날짜 글"> <small>보이는 날까지</small><input type="text" style="width:120px" placeholder="2026-12-31" value="' + exaE(b.until || '') + '" onchange="exaNewsSet(' + bi + ',-1,\'until\',this.value)" aria-label="보이는 날까지">'
      + '<span class="exa-pill g">확인 ' + seen + ' / ' + act.length + '명</span><button class="exa-btn r" style="margin-left:auto" onclick="exaNewsDel(' + bi + ',-1)">묶음 삭제</button></h3>';
    (b.items || []).forEach(function(it, ii){
      h += '<div class="exa-row n"><input type="text" value="' + exaE(it.ic || '') + '" onchange="exaNewsSet(' + bi + ',' + ii + ',\'ic\',this.value)" aria-label="그림 글자"><input type="text" value="' + exaE(it.t || '') + '" placeholder="제목" onchange="exaNewsSet(' + bi + ',' + ii + ',\'t\',this.value)">'
        + '<input type="text" value="' + exaE(it.d || '') + '" placeholder="설명" onchange="exaNewsSet(' + bi + ',' + ii + ',\'d\',this.value)"><select onchange="exaNewsSet(' + bi + ',' + ii + ',\'go\',this.value)" aria-label="바로 가기">'
        + EXA_GO[who].map(function(g){ return '<option value="' + g[0] + '"' + ((it.go || '') === g[0] ? ' selected' : '') + '>' + (g[0] ? '바로 가기: ' : '') + g[1] + '</option>'; }).join('') + '</select><button class="exa-btn r" onclick="exaNewsDel(' + bi + ',' + ii + ')" aria-label="항목 삭제">✕</button></div>';
    });
    h += '<div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="exa-btn" onclick="exaNewsItem(' + bi + ')">＋ 항목</button>'
      + (who === 'student' && not.length && seen ? '<span class="exa-note">아직 안 본 학생: ' + exaE(not.slice(0, 14).join(' · ')) + (not.length > 14 ? ' 외 ' + (not.length - 14) + '명' : '') + '</span>' : (seen ? '' : '<span class="exa-note">아직 확인한 사람이 없어요 (앱 새 판을 배포한 뒤부터 뜹니다)</span>')) + '</div></div>';
  });
  return h;
}
window.exaNewsSet = function(bi, ii, k, v){ var b = EXA.news[EXA.who][bi]; if (!b) return; if (ii < 0) b[k] = String(v).trim(); else { b.items[ii][k] = String(v).trim(); if (k === 'go'){ var g = EXA_GO[EXA.who].filter(function(x){ return x[0] === v; })[0]; b.items[ii].goLabel = v && g ? g[1] + ' 보기' : ''; } } exaDirty('news'); };
window.exaNewsAdd = function(){ var d = new Date(Date.now() + 9 * 3600000), iso = d.toISOString().slice(0, 10), u = new Date(d.getTime() + 14 * 86400000).toISOString().slice(0, 10), list = EXA.news[EXA.who], id = iso, n = 2; while (list.some(function(b){ return b.id === id; })) id = iso + '-' + (n++);
  list.unshift({ id: id, date: (d.getUTCMonth() + 1) + '월 ' + d.getUTCDate() + '일', until: u, items: [{ ic: '✨', t: '', d: '', go: '' }] }); EXA.dirty.news = 1; render(); };
window.exaNewsItem = function(bi){ EXA.news[EXA.who][bi].items.push({ ic: '✨', t: '', d: '', go: '' }); EXA.dirty.news = 1; render(); };
window.exaNewsDel = function(bi, ii){ var l = EXA.news[EXA.who]; if (ii < 0){ if (!confirm('이 소식 묶음을 지울까요?')) return; l.splice(bi, 1); } else l[bi].items.splice(ii, 1); EXA.dirty.news = 1; render(); };
window.exaNewsSave = function(){
  var out = { upd: new Date().toISOString() }; ['student', 'parent'].forEach(function(w){ out[w] = (EXA.news[w] || []).map(function(b){ return { id: b.id, date: b.date, until: b.until || '', items: (b.items || []).filter(function(it){ return it.t; }) }; }).filter(function(b){ return b.items.length; }); });
  exaSave('app_news', out, 'news');
};
/* ── 🔎 개념 O/X ── */
function exaOxStat(id, n){ var cnt = 0, sum = 0, wrong = [], my = []; for (var i = 0; i < n; i++) wrong.push(0);
  Object.keys(EXA.oxLog).forEach(function(code){ var l = ((EXA.oxLog[code] || {}).sets || {})[id]; if (!l) return; cnt++; sum += Number(l.best) || 0; Object.keys(l.wrong || {}).forEach(function(i){ if (+i < n) wrong[+i]++; var m = l.wrong[i].my; if (m) my.push({ who: exaName(code), i: +i, my: m }); }); });
  return { cnt: cnt, avg: cnt ? Math.round(sum / cnt * 10) / 10 : 0, wrong: wrong, my: my }; }
function exaOxHtml(){
  var grades = []; EXA.ox.forEach(function(s){ if (grades.indexOf(s.grade) < 0) grades.push(s.grade); }); ['중1', '중2', '중3', '고1', '고2'].forEach(function(g){ if (grades.indexOf(g) < 0) grades.push(g); });
  if (!EXA.grade) EXA.grade = grades[0];
  var cnt = {}; EXA.ox.forEach(function(s){ cnt[s.grade] = cnt[s.grade] || [0, 0]; cnt[s.grade][0]++; if (s.on) cnt[s.grade][1]++; });
  var h = '<div class="exa-card"><h3>🔎 개념 O/X <small>켜 둔 묶음만 그 학년 학생앱에 보여요 · 문장 5개씩</small></h3><div class="exa-chips">'
    + grades.map(function(g){ var c = cnt[g] || [0, 0]; return '<button class="' + (EXA.grade === g ? 'on' : '') + '" onclick="EXA.grade=\'' + g + '\';render()">' + g + ' <small>' + c[1] + '/' + c[0] + ' 켜짐</small></button>'; }).join('')
    + '<button class="exa-btn" style="margin-left:auto" onclick="exaOxAll(true)">이 학년 모두 켜기</button><button class="exa-btn" onclick="exaOxAll(false)">모두 끄기</button><button class="exa-btn" onclick="exaOxAdd()">＋ 단원 묶음</button><button id="exa-save-ox" class="exa-save' + (EXA.dirty.ox ? ' on' : '') + '" onclick="exaOxSave()">💾 저장</button></div></div>';
  EXA.ox.forEach(function(s, si){ if (s.grade !== EXA.grade) return; var st = exaOxStat(s.id, s.items.length);
    h += '<div class="exa-card"><h3><button class="exa-sw' + (s.on ? ' on' : '') + '" onclick="exaOxOn(' + si + ')">' + (s.on ? '● 학생앱에 보임' : '○ 꺼짐') + '</button><input type="text" style="width:260px;font-weight:900" value="' + exaE(s.unit) + '" onchange="exaOxSet(' + si + ',-1,\'unit\',this.value)" aria-label="단원 이름">'
      + (s.school || s.book ? '<span class="exa-pill">' + exaE((s.school || '모든 학교') + (s.book ? ' · ' + s.book + ' 교과서' : '')) + '</span>' : '') + (st.cnt ? '<span class="exa-pill g">해 본 학생 ' + st.cnt + '명 · 평균 ' + st.avg + ' / ' + s.items.length + '</span>' : '<span class="exa-pill">아직 푼 학생 없음</span>') + '<button class="exa-btn r" style="margin-left:auto" onclick="exaOxDel(' + si + ')">묶음 삭제</button></h3>';
    s.items.forEach(function(it, ii){
      h += '<div class="exa-row o"><button class="exa-tf ' + (it.a ? 't' : 'f') + '" onclick="exaOxTf(' + si + ',' + ii + ')">' + (it.a ? '참 ○' : '거짓 ×') + '</button><textarea rows="2" onchange="exaOxSet(' + si + ',' + ii + ',\'s\',this.value)" aria-label="문장">' + exaE(it.s) + '</textarea>'
        + '<textarea rows="2" onchange="exaOxSet(' + si + ',' + ii + ',\'why\',this.value)" aria-label="이유">' + exaE(it.why) + '</textarea><span>' + (it.page ? '<span class="exa-pill" title="교과서 ' + it.page + '쪽 ' + exaE(it.no || '') + '">📖 ' + it.page + '쪽</span>' : '') + (st.wrong[ii] ? '<span class="exa-pill r">틀림 ' + st.wrong[ii] + '</span>' : '') + '</span></div>';
    });
    if (st.my.length) h += '<div class="exa-note" style="margin-top:8px"><b>✍️ 학생이 쓴 말</b><br>' + st.my.slice(0, 12).map(function(m){ return exaE(m.who) + ' · ' + (m.i + 1) + '번: ' + exaE(m.my); }).join('<br>') + '</div>';
    h += '</div>';
  });
  return h;
}
window.exaOxOn = function(si){ EXA.ox[si].on = !EXA.ox[si].on; EXA.dirty.ox = 1; render(); };
window.exaOxAll = function(v){ EXA.ox.forEach(function(s){ if (s.grade === EXA.grade) s.on = v; }); EXA.dirty.ox = 1; render(); };
window.exaOxTf = function(si, ii){ var it = EXA.ox[si].items[ii]; it.a = !it.a; EXA.dirty.ox = 1; render(); };
window.exaOxSet = function(si, ii, k, v){ var s = EXA.ox[si]; if (!s) return; if (ii < 0) s[k] = String(v).trim(); else s.items[ii][k] = String(v).trim(); exaDirty('ox'); };
window.exaOxAdd = function(){ var items = []; for (var i = 0; i < 5; i++) items.push({ s: '', a: true, why: '' }); EXA.ox.push({ id: 'my-' + Date.now(), grade: EXA.grade, unit: '새 단원', on: false, items: items }); EXA.dirty.ox = 1; render(); };
window.exaOxDel = function(si){ if (!confirm('이 묶음을 지울까요? 학생 기록은 남지만 학생앱에서 사라져요.')) return; EXA.ox.splice(si, 1); EXA.dirty.ox = 1; render(); };
window.exaOxSave = function(){
  var bad = EXA.ox.filter(function(s){ return s.on && s.items.some(function(it){ return !it.s || !it.why; }); });
  if (bad.length){ alert('켜 둔 묶음 «' + bad[0].unit + '»에 빈 문장이나 빈 이유가 있어요. 채우거나 끄고 저장해 주세요.'); return; }
  exaSave('ox_sets', { upd: new Date().toISOString(), sets: EXA.ox }, 'ox');
};
/* ── 🏫 학교 기출 ── */
function exaSxHtml(){
  var keys = Object.keys(EXA.sx).sort(); if (!keys.length) return '<div class="exa-card exa-note">학교 기출 자료가 없어요 (sync/sx_publish.js 로 만듭니다).</div>';
  if (!EXA.sx[EXA.sxKey]) EXA.sxKey = keys[0];
  var sx = EXA.sx[EXA.sxKey], sch = sx.school, gr = sx.grade, mine = exaActive().filter(function(s){ return exaSchoolOf(s) === sch && exaGradeOf(s) === gr; });
  var units = []; sx.items.forEach(function(x){ if (units.indexOf(x.u) < 0) units.push(x.u); }); if (units.indexOf(EXA.unit) < 0) EXA.unit = units[0];
  var h = '<div class="exa-card"><h3>🏫 우리 학교 기출 <small>학생은 자기 학교·학년 것만 봐요 · ' + exaE(sx.sem) + '학기 ' + exaE(sx.term) + '</small></h3><div class="exa-chips">'
    + keys.map(function(k){ var v = EXA.sx[k], n = exaActive().filter(function(s){ return exaSchoolOf(s) === v.school && exaGradeOf(s) === v.grade; }).length; return '<button class="' + (k === EXA.sxKey ? 'on' : '') + '" onclick="EXA.sxKey=\'' + exaE(k) + '\';EXA.unit=\'\';render()">' + exaE(v.school + ' ' + v.grade) + ' <small>' + v.items.length + '문항 · 학생 ' + n + '</small></button>'; }).join('') + '</div></div>';
  /* 학생별 기록 */
  h += '<div class="exa-card"><h3>👀 학생 풀이 기록 <small>' + exaE(sch + ' ' + gr) + ' 학생 ' + mine.length + '명</small></h3>';
  if (!mine.length) h += '<div class="exa-note">이 학교·학년 재원생이 없어요.</div>';
  else h += '<div class="exa-note">' + mine.map(function(s){ var by = ((EXA.sxLog[s.lumen_rec_code] || {}).by) || {}, n = 0, o = 0; sx.items.forEach(function(x){ var r = by[x.k]; if (r && r.r){ n++; if (r.r === 'O') o++; } }); return '<span class="exa-pill' + (n ? ' g' : '') + '">' + exaE(s.name) + ' ' + (n ? o + '/' + n : '아직') + '</span>'; }).join(' ') + '</div>';
  h += '</div><div class="exa-card"><h3>문항 <small>' + sx.exams.map(function(e){ return e.y + '년(' + e.n + ')'; }).join(' · ') + '</small><button id="exa-save-sx" class="exa-save' + (EXA.dirty.sx ? ' on' : '') + '" style="margin-left:auto" onclick="exaSxSave()">💾 저장</button></h3><div class="exa-chips">'
    + units.map(function(u, i){ return '<button class="' + (u === EXA.unit ? 'on' : '') + '" onclick="EXA.unit=EXA_UNITS[' + i + '];render()">' + exaE(u) + ' <small>' + sx.items.filter(function(x){ return x.u === u; }).length + '</small></button>'; }).join('') + '</div>';
  window.EXA_UNITS = units;
  sx.items.forEach(function(x, i){ if (x.u !== EXA.unit) return; var tried = 0, ok = 0; mine.forEach(function(s){ var r = (((EXA.sxLog[s.lumen_rec_code] || {}).by) || {})[x.k]; if (r && r.r){ tried++; if (r.r === 'O') ok++; } });
    h += '<div class="exa-q' + (x.hide ? ' hide' : '') + '"><img loading="lazy" src="' + exaE(x.img) + '" alt="' + x.y + '년 ' + x.no + '번" onclick="window.open(this.src,\'_blank\')"><div><b>' + x.y + '년 ' + x.no + '번</b> · ' + (x.sc || 0) + '점 · ' + exaE(x.t) + (x.s && x.s !== x.t ? '<br><span style="color:#94a3b8">' + exaE(x.s) + '</span>' : '')
      + '<br>정답 <input type="text" style="width:150px" value="' + exaE(x.a) + '" onchange="exaSxAns(' + i + ',this.value)" aria-label="정답"> ' + (tried ? '<span class="exa-pill ' + (ok === tried ? 'g' : 'r') + '">학생 ' + ok + '/' + tried + ' 맞음</span>' : '') + (x.ed ? '<span class="exa-pill">정답 고침</span>' : '') + '</div>'
      + '<button class="exa-sw' + (x.hide ? '' : ' on') + '" onclick="exaSxHide(' + i + ')">' + (x.hide ? '○ 숨김' : '● 보임') + '</button></div>'; });
  return h + '</div>';
}
window.exaSxHide = function(i){ var x = EXA.sx[EXA.sxKey].items[i]; if (x.hide) delete x.hide; else x.hide = true; EXA.dirty.sx = 1; render(); };
window.exaSxAns = function(i, v){ var x = EXA.sx[EXA.sxKey].items[i]; x.a = String(v).trim(); x.ed = 1; exaDirty('sx'); };
window.exaSxSave = function(){ var v = EXA.sx[EXA.sxKey]; if (v) exaSave(EXA.sxKey, v, 'sx'); };
/* ── 메뉴: 「📱 학생앱」 묶음 맨 끝 ── */
(function(){
  try {
    var g = (GROUPS || []).filter(function(x){ return x.key === 'studentapp'; })[0]; if (!g) return;
    if (g.subs.some(function(s){ return s.v === 'exmadmin'; })) return;
    g.subs.push({ v: 'exmadmin', icon: '📝', label: '기말 대비 · 소식', act: function(){ VIEW = 'exmadmin'; exaKick(true); } });
  } catch(e){ try { console.error('[기말 대비 메뉴]', e); } catch(_){} }
})();
