/* ═══ v19-232 · ✍️ 서술형 첨삭 — 📥 채팅 결과 넣기 · ⚠ 검산 (2026-12-27) ═══
 * 큰 시험은 채팅(Claude Code)에서 스캔을 읽고, 그 «결과 파일»만 앱에 넣는다 → 앱의 Claude 열쇠를 쓰지 않고 같은 검토 화면·리포트를 쓴다.
 *   결과 파일 꼴: docs/essay_chat_import.md  (format "lumen-essay-chat/1")
 *  ① 목록 화면 «📥 채팅 결과 넣기» — 파일 고르기·붙여 넣기 → 확인 화면(학생마다 명단에서 고르기 · 검산) → 저장
 *  ② 이름은 등록부(paRoster = or_studentdb)에서 가장 비슷한 학생을 미리 골라 둔다. 없으면 «명단에 없음 — 건너뜀»
 *  ③ 검산(es32Verify · 순수 함수): 점수 합≠적힌 점수 · 배점 초과 · 단계와 점수 모순 · 배점 합≠만점 · 불확실 문항·확인할 것
 *     → 결과 JSON 의 verify:{ok,issues[]} · 색인의 verify:{ok,n,first[]} · 카드·검토 화면에 «⚠ 확인 필요»
 *     앱이 직접 가채점한 결과에도 똑같이 건다(esSaveStudent 를 다시 정의).
 *  ④ 저장 길은 그대로: 색인 lumen_store 'essay_index' + Storage school_pdfs/essay/{학생코드}/{sid}.json
 *     회차에 source:'chat'. 제목+시험일이 같은 채팅 회차가 있으면 물어보고 덮어쓴다(새 회차를 또 만들지 않는다).
 *  ⑤ 답안 사진이 없는 결과(pages:[])는 검토 화면 가운데 칸에 안내·검산·읽은 풀이를 보여 준다.
 *  바탕(v18-154 es 블록)은 그대로 두고: esSaveStudent·esSessCard 는 다시 정의, rEssay·esRvRender·esRvSave 는 감싼다.
 *  문자열 연결로만(중첩 템플릿 리터럴 금지). */
var ES32 = { step:'', file:null, rows:[], roster:[], err:'', busy:false, fold:{} };

/* ───────── 순수 함수(화면·서버를 건드리지 않는다 — node 로 떼어 검사한다) ───────── */
function es32N(v, d){ var n = Number(v); return (v === null || v === undefined || v === '' || !isFinite(n)) ? (d || 0) : n; }
function es32R(x){ return Math.round(Number(x) * 100) / 100; }
function es32Has(v){ return !(v === null || v === undefined || v === '') && isFinite(Number(v)); }
function es32Str(v){ return v === null || v === undefined ? '' : String(v); }
function es32List(v){
  if (Array.isArray(v)) return v.map(es32Str).map(function(s){ return s.trim(); }).filter(Boolean);
  if (v === null || v === undefined || v === '') return [];
  return String(v).split(/\n+/).map(function(s){ return s.trim(); }).filter(Boolean);
}
function es32Verdict(v){
  var s = es32Str(v).trim();
  if (!s) return '';
  if (/^(O|o|○|◯|⭕|정답|맞음)$/.test(s)) return 'O';
  if (/^(△|▲|세모|부분|부분점수)$/.test(s)) return '△';
  if (/^(X|x|×|✗|✕|오답|틀림)$/.test(s)) return 'X';
  return '';
}
function es32StepOk(v){ return v === true || v === 1 || v === 'true' || v === 'O' || v === 'o' || v === '✓'; }

/* 검산 — d = { items[], reportedTotal?, maxTotalDeclared?, checks?, importIssues? } → { ok, issues:[{code,no?,msg}] } */
function es32Verify(d){
  d = d || {};
  var iss = [], items = Array.isArray(d.items) ? d.items : [], sum = 0, mx = 0;
  items.forEach(function(it){
    it = it || {};
    var sc = es32N(it.score), m = es32N(it.maxScore), no = it.no;
    sum += sc; mx += m;
    var raw = es32Has(it.scoreRaw) ? Number(it.scoreRaw) : sc;
    if (raw > m) iss.push({ code:'over', no:no, msg: no + '번: 점수 ' + raw + '점이 배점 ' + m + '점보다 큽니다' + (raw !== sc ? ' (배점까지만 넣었습니다)' : '') });
    if (raw < 0) iss.push({ code:'neg', no:no, msg: no + '번: 점수가 0보다 작습니다 (' + raw + '점 → 0점으로 넣었습니다)' });
    var st = Array.isArray(it.steps) ? it.steps : [];
    if (st.length) {
      var okN = st.filter(function(s){ return s && s.ok; }).length;
      if (okN === st.length && sc < m) iss.push({ code:'step_all_ok', no:no, msg: no + '번: 단계는 모두 맞음인데 ' + es32R(m - sc) + '점이 깎여 있습니다' });
      if (okN === 0 && m > 0 && sc >= m) iss.push({ code:'step_all_ng', no:no, msg: no + '번: 단계는 모두 틀림인데 만점입니다' });
    }
    if (it.uncertain) iss.push({ code:'uncertain', no:no, msg: no + '번: 글씨 판독이 불확실한 문항입니다' + (it.uncertainNote ? ' — ' + it.uncertainNote : '') });
    if (es32Has(it.confidence) && Number(it.confidence) < 0.6) iss.push({ code:'lowconf', no:no, msg: no + '번: AI 가 자신 없어 한 채점입니다' });
  });
  sum = es32R(sum); mx = es32R(mx);
  if (es32Has(d.reportedTotal) && Math.abs(Number(d.reportedTotal) - sum) > 0.001)
    iss.push({ code:'sum', msg: '문항 점수를 더하면 ' + sum + '점인데 시험지에 적힌 점수는 ' + Number(d.reportedTotal) + '점입니다' });
  if (es32Has(d.maxTotalDeclared) && Math.abs(Number(d.maxTotalDeclared) - mx) > 0.001)
    iss.push({ code:'max', msg: '문항 배점을 더하면 ' + mx + '점인데 만점은 ' + Number(d.maxTotalDeclared) + '점으로 적혀 있습니다' });
  es32List(d.checks).forEach(function(c){ iss.push({ code:'checks', msg: '확인할 것: ' + c }); });
  (Array.isArray(d.importIssues) ? d.importIssues : []).forEach(function(x){ if (x && x.msg) iss.push({ code:x.code || 'import', no:x.no, msg:x.msg }); });
  return { ok: iss.length === 0, issues: iss };
}
function es32VSum(v){
  v = v || { ok:true, issues:[] };
  return { ok: !!v.ok, n: (v.issues || []).length, first: (v.issues || []).slice(0, 3).map(function(x){ return x.msg; }) };
}

/* 채팅 결과의 학생 한 명 → 앱이 가채점했을 때(esAnalyze)와 같은 꼴 */
function es32Normalize(src, defaults){
  src = src || {}; defaults = defaults || {};
  var notes = [], seen = {};
  var items = (Array.isArray(src.items) ? src.items : []).map(function(it, i){
    it = it || {};
    var no = es32Has(it.no) ? Number(it.no) : (function(){ var m = es32Str(it.no).match(/\d+/); return m ? Number(m[0]) : (i + 1); })();
    var hasMax = es32Has(it.maxScore) && Number(it.maxScore) > 0;
    var mx = hasMax ? es32R(it.maxScore) : 10;
    if (!hasMax) notes.push({ code:'nomax', no:no, msg: no + '번: 배점이 적혀 있지 않아 10점으로 넣었습니다' });
    if (!es32Has(it.score)) notes.push({ code:'noscore', no:no, msg: no + '번: 점수가 적혀 있지 않아 0점으로 넣었습니다' });
    var raw = es32R(es32N(it.score, 0));
    var sc = Math.max(0, Math.min(mx, raw));
    var verdict = sc >= mx ? 'O' : (sc > 0 ? '△' : 'X');
    var gv = es32Verdict(it.verdict);
    if (gv && gv !== verdict) notes.push({ code:'verdict', no:no, msg: no + '번: 파일에는 ' + gv + ' 로 적혀 있는데 점수(' + sc + '/' + mx + ')로는 ' + verdict + ' 입니다' });
    if (seen[no]) notes.push({ code:'dup', no:no, msg: no + '번이 두 번 들어 있습니다' });
    seen[no] = 1;
    var o = { no:no, maxScore:mx, score:sc, verdict:verdict, found: it.found !== false, pageRef: es32N(it.pageRef, 1),
      errorType: es32Str(it.errorType), confidence: es32Has(it.confidence) ? Number(it.confidence) : null,
      steps: (Array.isArray(it.steps) ? it.steps : []).map(function(s){ s = s || {}; return { label: es32Str(s.label), ok: es32StepOk(s.ok), note: es32Str(s.note) }; }),
      comment: es32Str(it.comment), fix: es32Str(it.fix), concept: es32Str(it.concept), img:null, solImg:null, answer: es32Str(it.answer),
      uncertain: !!it.uncertain };
    if (typeof it.uncertain === 'string' && it.uncertain.trim()) o.uncertainNote = it.uncertain.trim();
    if (es32Str(it.work)) o.work = es32Str(it.work);
    if (raw !== sc) o.scoreRaw = raw;
    return o;
  }).sort(function(a, b){ return a.no - b.no; });
  var d = { items: items };
  d.total = es32R(items.reduce(function(s, i){ return s + i.score; }, 0));
  d.maxTotal = es32R(items.reduce(function(s, i){ return s + i.maxScore; }, 0));
  d.headline = es32Str(src.headline);
  d.overall = Array.isArray(src.overall) ? src.overall.map(es32Str).filter(Boolean) : es32Str(src.overall).split(/\n{2,}/).map(function(s){ return s.trim(); }).filter(Boolean);
  d.strengths = es32List(src.strengths); d.next = es32List(src.next); d.note = es32Str(src.note);
  d.source = 'chat';
  d.readName = es32Str(src.name).trim();
  d.readCode = es32Str(src.code).trim();
  d.reportedTotal = es32Has(src.reportedTotal) ? Number(src.reportedTotal) : null;
  var mt = es32Has(src.maxTotal) ? src.maxTotal : defaults.maxTotal;
  d.maxTotalDeclared = es32Has(mt) ? Number(mt) : null;
  d.checks = es32List(src.checks);
  d.parentDraft = es32Str(src.parentDraft);
  d.importIssues = notes;
  d.verify = es32Verify(d);
  return d;
}

/* 이름 맞추기 — 한글을 자모로 풀어 견준다(손글씨 판독은 한 글자의 자음·모음 하나가 틀리는 일이 많다) */
function es32Jamo(s){
  var out = [], t = es32Str(s).replace(/\s/g, '');
  for (var i = 0; i < t.length; i++) {
    var c = t.charCodeAt(i);
    if (c >= 0xAC00 && c <= 0xD7A3) {
      var x = c - 0xAC00, jong = x % 28;
      out.push('c' + Math.floor(x / 588)); out.push('v' + Math.floor((x % 588) / 28)); if (jong) out.push('t' + jong);
    } else out.push(t.charAt(i).toLowerCase());
  }
  return out;
}
function es32Lev(a, b){
  var n = a.length, m = b.length, i, j;
  if (!n) return m; if (!m) return n;
  var prev = [], cur = [];
  for (j = 0; j <= m; j++) prev[j] = j;
  for (i = 1; i <= n; i++) {
    cur = [i];
    for (j = 1; j <= m; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[m];
}
function es32Sim(a, b){
  var x = es32Str(a).replace(/\s/g, ''), y = es32Str(b).replace(/\s/g, '');
  if (!x || !y) return 0;
  if (x === y) return 1;
  var ja = es32Jamo(x), jb = es32Jamo(y);
  var sim = 1 - es32Lev(ja, jb) / Math.max(ja.length, jb.length);
  if (x.length >= 2 && y.length >= 2 && (x.indexOf(y) >= 0 || y.indexOf(x) >= 0)) sim = Math.max(sim, 0.9);
  /* 세 글자 이상에서 한 글자만 다르면(예: 가나다 ↔ 가나라) 후보로 올린다 */
  if (x.length >= 3 && y.length >= 3 && es32Lev(x.split(''), y.split('')) <= 1) sim = Math.max(sim, 0.62);
  return Math.round(sim * 1000) / 1000;
}
/* → { idx(-1 = 못 고름), how:'code'|'exact'|'similar'|'tie'|'samename'|'none', score, cands:[{idx,score}], warn } */
function es32NameMatch(readName, roster, code){
  roster = Array.isArray(roster) ? roster : [];
  var name = es32Str(readName).replace(/\s/g, ''), cd = es32Str(code).trim().toUpperCase();
  var cands = [];
  roster.forEach(function(r, i){ var s = es32Sim(name, r && r.name); if (s >= 0.6) cands.push({ idx:i, score:s }); });
  cands.sort(function(a, b){ return b.score - a.score || a.idx - b.idx; });
  var top = cands.slice(0, 4);
  if (cd) {
    var ci = -1;
    roster.forEach(function(r, i){ if (ci < 0 && r && es32Str(r.code).trim().toUpperCase() === cd) ci = i; });
    if (ci >= 0) {
      var sc = es32Sim(name, roster[ci].name);
      return { idx:ci, how:'code', score:sc, cands:top, warn: (name && sc < 0.6) ? '학생 코드는 맞는데 읽힌 이름과 다릅니다' : ((name && sc < 1) ? '학생 코드로 찾았습니다 — 읽힌 이름과 조금 다릅니다' : '') };
    }
  }
  if (!name) return { idx:-1, how:'none', score:0, cands:top, warn:'이름이 없습니다' };
  var exact = cands.filter(function(c){ return c.score === 1; });
  if (exact.length === 1) return { idx:exact[0].idx, how:'exact', score:1, cands:top, warn: (cd ? '파일의 학생 코드가 명단에 없습니다' : '') };
  if (exact.length > 1) return { idx:-1, how:'samename', score:1, cands:top, warn:'같은 이름이 ' + exact.length + '명 있습니다 — 골라 주세요' };
  if (!cands.length) return { idx:-1, how:'none', score:0, cands:[], warn:'' };
  if (cands.length > 1 && cands[0].score - cands[1].score < 0.05) return { idx:-1, how:'tie', score:cands[0].score, cands:top, warn:'비슷한 이름이 여럿입니다 — 골라 주세요' };
  return { idx:cands[0].idx, how:'similar', score:cands[0].score, cands:top, warn:'읽힌 이름과 조금 다릅니다 — 확인해 주세요' };
}

/* 결과 파일 글자 → { ok, err, file } */
function es32Parse(text){
  var s = es32Str(text).replace(/^\uFEFF/, '').trim();
  if (!s) return { ok:false, err:'내용이 비어 있습니다.' };
  s = s.replace(/^```[a-zA-Z]*\s*/, '').replace(/```\s*$/, '').trim();
  var a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b < a) return { ok:false, err:'결과 파일 모양이 아닙니다 ( { … } 로 시작하고 끝나야 합니다 ).' };
  var f = null;
  try { f = JSON.parse(s.slice(a, b + 1)); } catch (e) { return { ok:false, err:'파일을 읽지 못했습니다 — 글자가 잘렸거나 따옴표·쉼표가 어긋났습니다. (' + e.message + ')' }; }
  if (!f || typeof f !== 'object' || Array.isArray(f)) return { ok:false, err:'결과 파일 모양이 아닙니다.' };
  if (es32Str(f.format).indexOf('lumen-essay-chat/') !== 0) return { ok:false, err:'이 화면에 넣는 파일이 아닙니다 — 첫머리에 "format":"lumen-essay-chat/1" 이 있어야 합니다.' };
  if (!Array.isArray(f.students) || !f.students.length) return { ok:false, err:'학생 결과(students)가 하나도 없습니다.' };
  var out = { format: es32Str(f.format), title: es32Str(f.title).trim(), examDate: es32Str(f.examDate).trim().slice(0, 10), school: es32Str(f.school).trim(),
    grade: es32Str(f.grade).trim(), subject: es32Str(f.subject).trim(), maxTotal: es32Has(f.maxTotal) ? Number(f.maxTotal) : null, students: f.students };
  if (!out.title) out.title = [out.school, out.grade, out.subject, '서술형'].filter(Boolean).join(' ');
  return { ok:true, err:'', file: out };
}
function es32Key(title, examDate){ return es32Str(title).replace(/\s+/g, ' ').trim() + '|' + es32Str(examDate).trim().slice(0, 10); }
/* 같은 학생을 두 줄에서 골랐는지 → 겹친 줄 번호 묶음 */
function es32DupPicks(rows){
  var by = {}, dup = {};
  (rows || []).forEach(function(r, i){ if (r && r.pick >= 0) { if (by[r.pick] !== undefined) { dup[i] = 1; dup[by[r.pick]] = 1; } else by[r.pick] = i; } });
  return dup;
}

/* ───────── 저장 — 바탕의 esSaveStudent 를 다시 정의(같은 길 · 검산과 채팅 결과의 덧붙은 칸까지 함께 저장) ───────── */
async function esSaveStudent(sess, group, d, opt){
  opt = opt || {};
  var st = group.student || {}, pages = group.pages || [];
  var code = String(st.code || '').replace(/[^A-Za-z0-9_-]/g, '') || 'unknown';
  var sid = opt.sid || (sess.id + '_' + code + '_' + Math.random().toString(36).slice(2, 6));
  var pageUrls = [];
  for (var i = 0; i < pages.length; i++) {
    var u = await esUpload('essay/' + code + '/' + sid + '_p' + (i + 1) + '.jpg', esDataUrlToBlob(pages[i].dataUrl), 'image/jpeg');
    pageUrls.push(u || pages[i].dataUrl); // 올리기 실패 시 그림을 그대로 넣는다(무거움)
  }
  try { d.verify = es32Verify(d); } catch (e) { d.verify = { ok:true, issues:[] }; }
  var now = new Date().toISOString();
  var data = { schema:'essay-1.0', sid:sid, sessId:sess.id, title:sess.title, wsId:sess.wsId, wsTitle:sess.wsTitle, rubricSource:sess.rubricSource,
    student:{ name:st.name || '', code:st.code || '', grade:st.grade || '' }, pages:pageUrls, items:d.items, total:d.total, maxTotal:d.maxTotal,
    headline:d.headline, overall:d.overall, strengths:d.strengths, next:d.next, note:d.note, status:'검토대기', createdAt:now, savedAt:now, verify:d.verify };
  ['source', 'readName', 'reportedTotal', 'maxTotalDeclared', 'checks', /* parentDraft 는 저장하지 않는다 — 보관함 주소가 공개라서(2026-12-28) */ 'importIssues', 'exam'].forEach(function(k){ if (d[k] !== undefined) data[k] = d[k]; });
  var jurl = await esUpload('essay/' + code + '/' + sid + '.json', new Blob([JSON.stringify(data)], { type:'application/json' }), 'application/json');
  if (!jurl) throw new Error('결과 저장(Storage) 실패 — 클라우드 연결을 확인하세요');
  var rec = { sid:sid, code:st.code || '', name:st.name || '', grade:st.grade || '', total:d.total, maxTotal:d.maxTotal, headline:d.headline, status:'검토대기', json:jurl, url:null, pages:pageUrls.length,
    verify: es32VSum(d.verify) };
  if (es32Has(d.reportedTotal)) rec.reportedTotal = Number(d.reportedTotal);
  return rec;
}

/* ───────── 목록 화면: 버튼 · 카드 ───────── */
if (typeof rEssay === 'function') {
  rEssay = (function(o){ return function(){
    var h = o.apply(this, arguments);
    try {
      var mark = '📄 PDF 올려서 시작</button>';
      var btn = '<button onclick="es32Open()" style="border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.12);color:#fff;font-weight:800;font-size:13px;padding:10px 16px;border-radius:10px;cursor:pointer;font-family:inherit;margin-left:8px">📥 채팅 결과 넣기</button>'
        + '<div style="font-size:11px;opacity:.82;margin-top:8px;line-height:1.55">큰 시험은 채팅에서 스캔을 읽고 <b>결과 파일만</b> 넣으면 AI 요금 없이 같은 검토 화면을 씁니다.</div>';
      if (h.indexOf(mark) >= 0) h = h.replace(mark, mark + btn);
      else if (h.indexOf('불러오는 중') < 0) h = '<div style="padding:12px 26px 0;max-width:1000px;margin:0 auto"><button onclick="es32Open()" style="border:none;background:#0d2240;color:#fff;font-weight:800;font-size:13px;padding:10px 16px;border-radius:10px;cursor:pointer;font-family:inherit">📥 채팅 결과 넣기</button></div>' + h;
    } catch (e) {}
    return h;
  }; })(rEssay);
  window.rEssay = rEssay;
}
/* 카드 — 바탕 것을 그대로 옮기고 «채팅 판독» 딱지 · 시험일 · «⚠ 확인 필요»를 더했다 */
function esSessCard(s){
  var stus = s.students || [];
  var pend = stus.filter(function(t){ return (t.status || '검토대기') !== '검토완료'; }).length;
  var warnN = stus.filter(function(t){ return t.verify && t.verify.ok === false && t.status !== '검토완료'; }).length;
  var h = '<div style="background:#fff;border:1px solid #e7e9ef;border-radius:12px;padding:13px 16px;margin-bottom:10px">';
  h += '<div style="display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:8px">';
  h += '<span style="font-size:14.5px;font-weight:800;color:#0d2240">' + esEsc(s.title || s.wsTitle || '서술형 첨삭') + '</span>';
  if (s.source === 'chat') h += '<span class="es32-chat" style="font-size:10.5px;font-weight:800;color:#5b21b6;background:#f3e8ff;border:1px solid #ddd0fb;border-radius:999px;padding:2px 9px">💬 채팅 판독</span>';
  if (s.wsTitle && s.title !== s.wsTitle) h += '<span style="font-size:11px;color:#6b7280">' + esEsc(s.wsTitle) + '</span>';
  h += '<span style="font-size:11px;color:#94a3b8">' + (s.examDate ? '시험 ' + esEsc(s.examDate) + ' · ' : '') + esEsc(String(s.createdAt || '').slice(0, 10)) + ' · ' + stus.length + '명 · ' + esEsc(s.maxTotal || '') + '점 만점</span>';
  if (warnN) h += '<span class="es32-warn" style="font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:#fff1e6;color:#c2410c;border:1px solid #fdc9a0">⚠ 확인 필요 ' + warnN + '명</span>';
  h += (pend ? '<span style="margin-left:auto;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:#fff7ea;color:#e08a00;border:1px solid #f3dcae">🟡 검토 대기 ' + pend + '</span>'
             : '<span style="margin-left:auto;font-size:11.5px;font-weight:800;padding:3px 10px;border-radius:999px;background:#eafaf0;color:#16a34a;border:1px solid #bdeccb">✅ 모두 완료</span>');
  h += '<button onclick="esDelete(\'' + esEsc(s.id) + '\')" title="회차 삭제" style="font-size:12px;border-radius:8px;padding:5px 9px;border:1px solid #f3d0d4;background:#fff;color:#c0392b;cursor:pointer;font-family:inherit">🗑</button>';
  h += '</div>';
  h += '<div style="display:flex;flex-direction:column;gap:6px">';
  stus.forEach(function(t){
    var done = (t.status === '검토완료');
    var warn = !!(t.verify && t.verify.ok === false && !done);
    var pct = t.maxTotal ? Math.round(100 * esNum(t.total) / t.maxTotal) : null;
    var col = pct == null ? '#6b7280' : (pct >= 90 ? '#16a34a' : (pct >= 70 ? '#e08a00' : '#e8192c'));
    h += '<div style="padding:8px 10px;border:1px solid ' + (warn ? '#fdc9a0' : '#eef0f4') + ';border-radius:10px;background:' + (done ? '#fbfffc' : '#fffdf8') + '">';
    h += '<div style="display:flex;align-items:center;gap:9px">';
    h += '<span style="width:26px;height:26px;border-radius:50%;background:#e9ebf2;color:#7b8094;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none">' + esEsc((t.name || '?').charAt(0)) + '</span>';
    h += '<span style="font-size:13.5px;font-weight:800;color:#0d2240">' + esEsc(t.name || '?') + '</span><span style="font-size:11px;color:#6b7280">' + esEsc(t.grade || '') + '</span>';
    h += '<span style="font-size:13px;font-weight:800;color:' + col + '">' + esNum(t.total) + ' / ' + esEsc(t.maxTotal || s.maxTotal || '') + '점' + (pct != null ? ' (' + pct + '%)' : '') + '</span>';
    if (warn) h += '<span class="es32-warn" style="font-size:11px;font-weight:800;color:#c2410c;background:#fff1e6;border:1px solid #fdc9a0;border-radius:999px;padding:2px 8px;flex:none">⚠ 확인 필요 ' + esNum(t.verify.n) + '</span>';
    if (t.headline) h += '<span style="font-size:11.5px;color:#4b5563;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:280px">' + esEsc(t.headline) + '</span>';
    h += '<span style="margin-left:auto;display:flex;gap:6px">';
    h += '<button onclick="esReview(\'' + esEsc(s.id) + '\',\'' + esEsc(t.sid) + '\')" style="font-size:12px;font-weight:800;border-radius:8px;padding:6px 10px;border:none;background:' + (done ? '#eef2f7' : '#e8192c') + ';color:' + (done ? '#0d2240' : '#fff') + ';cursor:pointer;font-family:inherit">' + (done ? '✏️ 다시 보기' : '🔍 검토하기') + '</button>';
    if (t.url) h += '<button onclick="window.open(\'' + esEsc(t.url) + '\',\'_blank\')" style="font-size:12px;font-weight:700;border-radius:8px;padding:6px 10px;border:1px solid #e7e9ef;background:#fff;color:#0d2240;cursor:pointer;font-family:inherit">👁 리포트</button>';
    h += '</span></div>';
    if (warn && (t.verify.first || []).length) h += '<div class="es32-why" style="font-size:11px;color:#9a3412;margin:5px 0 0 35px;line-height:1.5">' + t.verify.first.map(esEsc).join(' · ') + (esNum(t.verify.n) > t.verify.first.length ? ' · 그 밖에 ' + (esNum(t.verify.n) - t.verify.first.length) + '건' : '') + '</div>';
    h += '</div>';
  });
  h += '</div></div>';
  return h;
}

/* ───────── 넣기 창 ───────── */
function es32Card(inner, wide){
  return '<div style="background:#fff;border-radius:16px;max-width:' + (wide ? '860px' : '600px') + ';width:100%;max-height:92vh;overflow:auto;box-shadow:0 20px 60px rgba(13,34,64,.4)">'
    + '<div style="background:#0d2240;color:#fff;padding:13px 17px;display:flex;align-items:center;justify-content:space-between;position:sticky;top:0;z-index:1"><b style="font-size:14px">📥 채팅 결과 넣기</b>'
    + (ES32.busy ? '' : '<button onclick="es32Close()" style="background:rgba(255,255,255,.15);border:none;color:#fff;border-radius:7px;padding:5px 10px;cursor:pointer;font-family:inherit">닫기</button>')
    + '</div><div style="padding:16px">' + inner + '</div></div>';
}
function es32Set(html){ var o = document.getElementById('es32-ov'); if (o) o.innerHTML = html; }
function es32Close(){ var o = document.getElementById('es32-ov'); if (o) o.remove(); ES32.busy = false; ES32.step = ''; }
function es32Open(){
  var ov = document.getElementById('es32-ov'); if (ov) ov.remove();
  ES32 = { step:'pick', file:null, rows:[], roster:[], err:'', busy:false, fold:ES32.fold || {} };
  ov = document.createElement('div'); ov.id = 'es32-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(13,34,64,.5);z-index:99997;display:flex;align-items:center;justify-content:center;padding:18px;font-family:inherit';
  ov.innerHTML = es32PickHtml();
  document.body.appendChild(ov);
}
function es32PickHtml(){
  var h = '<div style="font-size:12.5px;color:#4b5563;line-height:1.65;margin-bottom:12px">채팅에서 스캔 답안을 읽고 만든 <b>결과 파일(.json)</b>을 고르거나, 내용을 아래 칸에 붙여 넣으세요. 넣기 전에 <b>학생 이름과 점수 검산</b>을 한 번 보여 드립니다.</div>';
  if (ES32.err) h += '<div id="es32-err" style="font-size:12px;color:#a01624;background:#fdeced;border:1px solid #f3c7cc;border-radius:9px;padding:9px 11px;margin-bottom:11px;font-weight:700">' + esEsc(ES32.err) + '</div>';
  h += '<label style="display:block;border:1.5px dashed #c9d2e3;border-radius:12px;padding:16px;text-align:center;cursor:pointer;background:#f8fafc;margin-bottom:11px">';
  h += '<div style="font-size:13px;font-weight:800;color:#0d2240">📄 결과 파일 고르기</div><div style="font-size:11px;color:#6b7280;margin-top:3px">.json 파일</div>';
  h += '<input id="es32-file" type="file" accept=".json,application/json,text/plain" onchange="es32File(this)" style="display:none"></label>';
  h += '<div style="font-size:11.5px;font-weight:800;color:#6b7280;margin-bottom:5px">또는 붙여 넣기</div>';
  h += '<textarea id="es32-text" rows="7" placeholder=\'{ "format": "lumen-essay-chat/1", … }\' style="width:100%;border:1px solid #dde3ec;border-radius:10px;padding:9px 11px;font-size:12px;font-family:ui-monospace,Menlo,monospace;line-height:1.5;resize:vertical"></textarea>';
  h += '<button onclick="es32Read((document.getElementById(\'es32-text\')||{}).value)" style="width:100%;border:none;background:#e8192c;color:#fff;font-weight:800;font-size:13.5px;padding:12px;border-radius:11px;cursor:pointer;font-family:inherit;margin-top:10px">읽고 확인 화면으로</button>';
  return es32Card(h);
}
function es32File(inp){
  var f = inp && inp.files && inp.files[0]; if (!f) return;
  var rd = new FileReader();
  rd.onload = function(){ es32Read(String(rd.result || '')); };
  rd.onerror = function(){ ES32.err = '파일을 열지 못했습니다.'; es32Set(es32PickHtml()); };
  rd.readAsText(f, 'utf-8');
}
function es32Read(text){
  var p = es32Parse(text);
  if (!p.ok) { ES32.err = p.err; ES32.step = 'pick'; es32Set(es32PickHtml()); return; }
  ES32.err = ''; ES32.file = p.file;
  ES32.roster = (typeof paRoster === 'function' ? paRoster() : []).slice().sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'ko'); });
  ES32.rows = p.file.students.map(function(src){
    src = src || {};
    var d = es32Normalize(src, { maxTotal: p.file.maxTotal });
    var m = es32NameMatch(d.readName, ES32.roster, d.readCode);
    return { d:d, match:m, pick:m.idx, err: d.items.length ? '' : '문항 결과가 없습니다' };
  });
  ES32.step = 'confirm';
  es32Set(es32ConfirmHtml());
  /* 같은 회차가 이미 있는지 미리 알려 준다(읽기만) */
  try { esLoadIndex().then(function(){ if (ES32.step === 'confirm' && document.getElementById('es32-ov')) es32Set(es32ConfirmHtml()); }); } catch (e) {}
}
function es32Old(){
  var f = ES32.file; if (!f || !Array.isArray(ES_INDEX)) return null;
  var k = es32Key(f.title, f.examDate);
  return ES_INDEX.find(function(s){ return s && s.source === 'chat' && es32Key(s.title, s.examDate) === k; }) || null;
}
function es32SetPick(i, v){ var r = ES32.rows[i]; if (!r) return; r.pick = (v === '' ? -1 : Number(v)); r.touched = true; es32Set(es32ConfirmHtml()); }
function es32ConfirmHtml(){
  var f = ES32.file, rows = ES32.rows, roster = ES32.roster, dup = es32DupPicks(rows);
  var go = rows.filter(function(r, i){ return r.pick >= 0 && !r.err && !dup[i]; }).length;
  var skip = rows.length - go, warnN = rows.filter(function(r){ return !r.d.verify.ok; }).length;
  var meta = [f.school, f.grade, f.subject].filter(Boolean).join(' · ');
  var h = '<div style="font-size:15px;font-weight:900;color:#0d2240">' + esEsc(f.title) + '</div>';
  h += '<div style="font-size:11.5px;color:#6b7280;margin:3px 0 10px">' + (f.examDate ? '시험일 ' + esEsc(f.examDate) + ' · ' : '') + (meta ? esEsc(meta) + ' · ' : '') + '학생 ' + rows.length + '명' + (f.maxTotal != null ? ' · ' + f.maxTotal + '점 만점' : '') + '</div>';
  if (!f.examDate) h += '<div style="font-size:11px;color:#9a3412;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:6px 10px;margin-bottom:9px">시험일(examDate)이 없습니다 — 같은 제목의 채팅 회차가 있으면 그것을 같은 회차로 봅니다.</div>';
  if (!roster.length) h += '<div style="font-size:11.5px;color:#a01624;background:#fdeced;border:1px solid #f3c7cc;border-radius:8px;padding:8px 10px;margin-bottom:9px;font-weight:700">학생 명단을 읽지 못했습니다. 학생 관리에 학생이 있는지 확인해 주세요.</div>';
  var old = es32Old();
  if (old) h += '<div id="es32-old" style="font-size:11.5px;color:#1d4ed8;background:#eef4ff;border:1px solid #cfe0ff;border-radius:8px;padding:8px 10px;margin-bottom:9px;line-height:1.55"><b>같은 제목·시험일의 채팅 회차가 이미 있습니다</b> (' + (old.students || []).length + '명). 넣으면 새 회차를 만들지 않고 <b>그 회차를 덮어씁니다</b> — 그때 한 번 더 여쭙니다.</div>';
  h += '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:10px">';
  h += '<span style="font-size:11.5px;font-weight:800;color:#16a34a;background:#eafaf0;border:1px solid #bdeccb;border-radius:999px;padding:3px 10px">넣을 학생 ' + go + '명</span>';
  if (skip) h += '<span style="font-size:11.5px;font-weight:800;color:#6b7280;background:#f1f5f9;border:1px solid #e2e8f0;border-radius:999px;padding:3px 10px">건너뜀 ' + skip + '명</span>';
  if (warnN) h += '<span style="font-size:11.5px;font-weight:800;color:#c2410c;background:#fff1e6;border:1px solid #fdc9a0;border-radius:999px;padding:3px 10px">⚠ 확인 필요 ' + warnN + '명</span>';
  h += '</div>';
  rows.forEach(function(r, i){
    var d = r.d, m = r.match, picked = r.pick >= 0 ? roster[r.pick] : null, isDup = !!dup[i];
    var opts = '<option value="">명단에 없음 — 건너뜀</option>';
    var candSet = {}; (m.cands || []).forEach(function(c){ candSet[c.idx] = c.score; });
    if ((m.cands || []).length) {
      opts += '<optgroup label="비슷한 이름">';
      m.cands.forEach(function(c){ var x = roster[c.idx]; opts += '<option value="' + c.idx + '"' + (c.idx === r.pick ? ' selected' : '') + '>' + esEsc(x.name) + (x.grade ? ' (' + esEsc(x.grade) + ')' : '') + '</option>'; });
      opts += '</optgroup><optgroup label="전체 명단">';
    }
    roster.forEach(function(x, xi){ if (candSet[xi] !== undefined) return; opts += '<option value="' + xi + '"' + (xi === r.pick ? ' selected' : '') + '>' + esEsc(x.name) + (x.grade ? ' (' + esEsc(x.grade) + ')' : '') + '</option>'; });
    if ((m.cands || []).length) opts += '</optgroup>';
    var st;
    if (r.err) st = '<span style="font-size:10.5px;font-weight:800;color:#a01624">' + esEsc(r.err) + ' — 건너뜀</span>';
    else if (isDup) st = '<span style="font-size:10.5px;font-weight:800;color:#a01624">같은 학생을 두 번 골랐습니다</span>';
    else if (!picked) st = '<span style="font-size:10.5px;font-weight:800;color:#6b7280">' + esEsc(m.warn || '명단에 없음 — 건너뜀') + '</span>';
    else if (r.touched) st = '<span style="font-size:10.5px;font-weight:800;color:#1d4ed8">원장님이 고름</span>';
    else if (m.how === 'exact' || (m.how === 'code' && !m.warn)) st = '<span style="font-size:10.5px;font-weight:800;color:#16a34a">명단 일치 ✓</span>' + (m.warn ? ' <span style="font-size:10.5px;color:#9a3412">' + esEsc(m.warn) + '</span>' : '');
    else st = '<span style="font-size:10.5px;font-weight:800;color:#e08a00">' + esEsc(m.warn || '확인') + '</span>';
    var bad = isDup || !!r.err;
    h += '<div class="es32-row" data-i="' + i + '" style="border:1px solid ' + (bad ? '#f3c7cc' : (!d.verify.ok ? '#fdc9a0' : '#e6eaf2')) + ';border-radius:12px;padding:10px 12px;margin-bottom:8px;background:' + (picked && !bad ? '#fff' : '#f8fafc') + '">';
    h += '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">';
    h += '<span style="font-size:11px;color:#6b7280">읽힌 이름</span><b style="font-size:13.5px;color:#0d2240">' + esEsc(d.readName || '(없음)') + '</b><span style="color:#94a3b8">→</span>';
    h += '<select onchange="es32SetPick(' + i + ',this.value)" style="font-size:13px;font-weight:800;color:#0d2240;border:1px solid ' + (picked ? '#dde3ec' : '#f3c7cc') + ';border-radius:8px;padding:6px 9px;font-family:inherit;max-width:230px">' + opts + '</select>';
    h += st;
    h += '<span style="margin-left:auto;font-size:13px;font-weight:900;color:#0d2240">' + d.total + ' / ' + d.maxTotal + '점</span>';
    if (d.reportedTotal != null) h += '<span style="font-size:11px;color:' + (Math.abs(d.reportedTotal - d.total) > 0.001 ? '#c2410c' : '#6b7280') + '">적힌 점수 ' + d.reportedTotal + '</span>';
    h += '<span style="font-size:11px;color:#94a3b8">' + d.items.length + '문항</span>';
    h += '</div>';
    if (!d.verify.ok) {
      h += '<div class="es32-iss" style="margin-top:7px;font-size:11.5px;color:#9a3412;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;padding:7px 10px;line-height:1.6"><b>⚠ 확인 필요 ' + d.verify.issues.length + '건</b>';
      d.verify.issues.forEach(function(x){ h += '<div>· ' + esEsc(x.msg) + '</div>'; });
      h += '</div>';
    }
    h += '</div>';
  });
  h += '<div style="font-size:11px;color:#6b7280;line-height:1.6;margin:8px 0 10px">⚠ 표시가 있어도 넣을 수 있습니다. 검토 화면 위에 같은 사유가 그대로 뜨니 거기서 종이 답안과 대조해 고치시면 됩니다. 채팅 결과에는 답안 사진이 들어 있지 않습니다.</div>';
  h += '<div style="display:flex;gap:8px"><button onclick="ES32.step=\'pick\';es32Set(es32PickHtml())" style="border:1px solid #dde3ec;background:#fff;color:#0d2240;font-weight:800;font-size:13px;padding:12px 16px;border-radius:11px;cursor:pointer;font-family:inherit">← 다른 파일</button>';
  h += '<button id="es32-go" onclick="es32Save()"' + (go ? '' : ' disabled') + ' style="flex:1;border:none;background:' + (go ? '#e8192c' : '#cbd5e1') + ';color:#fff;font-weight:800;font-size:13.5px;padding:12px;border-radius:11px;cursor:' + (go ? 'pointer' : 'default') + ';font-family:inherit">' + (go ? go + '명 넣기 (검토 대기로)' : '넣을 학생이 없습니다') + '</button></div>';
  return es32Card(h, true);
}
async function es32Save(){
  if (ES32.busy) return;
  var f = ES32.file, roster = ES32.roster, dup = es32DupPicks(ES32.rows);
  var todo = ES32.rows.filter(function(r, i){ return r.pick >= 0 && !r.err && !dup[i]; });
  if (!todo.length) { alert('넣을 학생이 없습니다.'); return; }
  if (Object.keys(dup).length && !confirm('같은 학생을 두 번 고른 줄은 건너뜁니다. 계속할까요?')) return;
  ES32.busy = true;
  es32Set(es32Card('<div id="es32-prog" style="padding:22px 6px;text-align:center;font-size:13px;font-weight:800;color:#0d2240">저장 준비 중…</div>'));
  var prog = function(t){ var p = document.getElementById('es32-prog'); if (p) p.textContent = t; };
  try { await esLoadIndex(true); } catch (e) {}
  if (!Array.isArray(ES_INDEX)) ES_INDEX = [];
  var old = es32Old();
  if (old && !confirm('「' + (old.title || '') + '」' + (old.examDate ? ' (' + old.examDate + ')' : '') + ' 회차가 이미 있습니다.\n새 회차를 만들지 않고 이 회차를 덮어쓸까요?\n\n· 이번 파일에 있는 학생은 새 내용으로 바뀌고 «검토 대기»로 돌아갑니다(전에 고친 점수·첨삭도 바뀝니다).\n· 이번 파일에 없는 학생은 그대로 둡니다.')) {
    ES32.busy = false; es32Set(es32ConfirmHtml()); return;
  }
  var sess = old || { id:'es_' + Date.now().toString(36), wsId:'', wsTitle:'', createdAt:new Date().toISOString(), students:[] };
  sess.title = f.title; sess.source = 'chat'; sess.rubricSource = 'chat'; sess.examDate = f.examDate || ''; sess.school = f.school || ''; sess.grade = f.grade || ''; sess.subject = f.subject || '';
  sess.importedAt = new Date().toISOString();
  if (!Array.isArray(sess.students)) sess.students = [];
  var done = [], failed = [];
  for (var i = 0; i < todo.length; i++) {
    var r = todo[i], st = roster[r.pick], d = r.d;
    prog('저장 중 ' + (i + 1) + ' / ' + todo.length + ' · ' + st.name);
    var pi = -1;
    sess.students.forEach(function(t, ti){ if (pi < 0 && ((st.code && t.code === st.code) || (!st.code && !t.code && t.name === st.name))) pi = ti; });
    d.exam = { examDate:sess.examDate, school:sess.school, grade:sess.grade, subject:sess.subject };
    try {
      var rec = await esSaveStudent(sess, { student:st, pages:[] }, d, { sid: pi >= 0 ? sess.students[pi].sid : null });
      if (pi >= 0) sess.students[pi] = rec; else sess.students.push(rec);
      done.push({ name:st.name, total:d.total, maxTotal:d.maxTotal, ok:d.verify.ok, n:d.verify.issues.length });
    } catch (e) { console.error('[ES32]', e); failed.push({ name:st.name, msg:String(e && e.message || e) }); }
  }
  var saved = false;
  if (done.length) {
    sess.maxTotal = f.maxTotal != null ? f.maxTotal : (sess.students[0] ? sess.students[0].maxTotal : null);
    if (!old) ES_INDEX.push(sess);
    saved = await esSaveIndex();
  }
  ES32.busy = false; ES32.step = 'done';
  var h = '<div style="text-align:center;padding:6px 2px 12px"><div style="font-size:30px">' + (saved ? '✅' : '⚠️') + '</div><div id="es32-done" style="font-size:14px;font-weight:800;color:#0d2240;margin-top:8px">'
    + (saved ? (old ? '덮어썼습니다' : '넣었습니다') + ' — 검토 대기 ' + done.length + '명' : '저장하지 못했습니다 — 클라우드 연결을 확인해 주세요') + '</div></div>';
  if (saved) done.forEach(function(x){ h += '<div style="border:1px solid ' + (x.ok ? '#e6eaf2' : '#fdc9a0') + ';border-radius:10px;padding:9px 12px;margin-bottom:7px;font-size:12.5px;font-weight:700;color:#0d2240">' + esEsc(x.name) + ' ' + x.total + '/' + x.maxTotal + '점 · ' + (x.ok ? '🟡 검토 대기' : '<span style="color:#c2410c">⚠ 확인 필요 ' + x.n + '건</span>') + '</div>'; });
  failed.forEach(function(x){ h += '<div style="border:1px solid #f3c7cc;border-radius:10px;padding:9px 12px;margin-bottom:7px;font-size:12px;color:#a01624">' + esEsc(x.name) + ' · 실패: ' + esEsc(x.msg).slice(0, 120) + '</div>'; });
  h += '<button onclick="es32Close();if(typeof render===\'function\')render();" style="width:100%;border:none;background:#0d2240;color:#fff;font-weight:800;font-size:13px;padding:11px;border-radius:10px;cursor:pointer;font-family:inherit;margin-top:6px">검토 목록으로</button>';
  es32Set(es32Card(h));
  try { if (VIEW === 'essay') render(); } catch (e) {}
}

/* ───────── 검토 화면: 검산 띠 · 채팅 결과 칸 · 답안 사진이 없을 때 ───────── */
function es32FoldSet(k, open){ ES32.fold = ES32.fold || {}; ES32.fold[k] = !!open; }
function es32ItemOk(){
  var it = ESR && ESR.data.items[ESR.qi]; if (!it) return;
  it.uncertain = false; delete it.uncertainNote; delete it.scoreRaw; if (es32Has(it.confidence) && Number(it.confidence) < 0.6) it.confidence = null;
  ESR.dirty = true; esRvRender();
}
function es32RvPanel(d, v){
  var fold = ES32.fold || {}, h = '';
  var done = d.status === '검토완료';
  if (!v.ok) {
    h += '<div id="es32-verify" style="border:1px solid #fdc9a0;background:#fff7ed;border-radius:11px;padding:10px 12px;margin-bottom:10px;font-size:12px;color:#9a3412;line-height:1.6;text-align:left">';
    h += '<b style="font-size:12.5px">⚠ 확인 필요 ' + v.issues.length + '건</b>' + (done ? ' <span style="font-weight:700;color:#6b7280">(검토 완료로 표시된 결과입니다)</span>' : '');
    v.issues.forEach(function(x){ h += '<div>· ' + esEsc(x.msg) + '</div>'; });
    h += '<div style="font-size:10.5px;color:#b45309;margin-top:4px">고치면 이 칸이 바로 바뀝니다. 그대로 두고 «검토 완료»를 눌러도 됩니다.</div></div>';
  } else if (d.source === 'chat' || d.verify) {
    h += '<div id="es32-verify" style="border:1px solid #bdeccb;background:#f0fbf4;border-radius:11px;padding:8px 12px;margin-bottom:10px;font-size:12px;color:#15803d;font-weight:800;text-align:left">✓ 검산 이상 없음</div>';
  }
  if (d.source === 'chat') {
    var bits = [];
    if (d.readName) bits.push('읽힌 이름 «' + esEsc(d.readName) + '»');
    if (es32Has(d.reportedTotal)) bits.push('시험지에 적힌 점수 ' + Number(d.reportedTotal) + '점');
    if (d.exam && d.exam.examDate) bits.push('시험일 ' + esEsc(d.exam.examDate));
    if (bits.length) h += '<div style="font-size:11.5px;color:#4b5563;margin-bottom:9px;text-align:left">' + bits.join(' · ') + '</div>';
  }
  var ck = es32List(d.checks);
  if (ck.length) {
    h += '<details id="es32-checks"' + (fold.checks ? ' open' : '') + ' ontoggle="es32FoldSet(\'checks\',this.open)" style="border:1px solid #e3e6ec;border-radius:10px;margin-bottom:8px;background:#fff;text-align:left"><summary style="cursor:pointer;padding:8px 11px;font-size:12px;font-weight:800;color:#0d2240">🔎 채팅이 남긴 확인할 것 ' + ck.length + '건</summary><div style="padding:2px 12px 10px;font-size:12px;color:#374151;line-height:1.6">';
    ck.forEach(function(c){ h += '<div>· ' + esEsc(c) + '</div>'; });
    h += '</div></details>';
  }
  if (es32Str(d.parentDraft).trim()) {
    h += '<details id="es32-parent"' + (fold.parent ? ' open' : '') + ' ontoggle="es32FoldSet(\'parent\',this.open)" style="border:1px solid #e3e6ec;border-radius:10px;margin-bottom:8px;background:#fff;text-align:left"><summary style="cursor:pointer;padding:8px 11px;font-size:12px;font-weight:800;color:#0d2240">✉️ 학부모 글 초안 <span style="font-weight:600;color:#94a3b8">(보관만 — 아직 어디에도 보내지 않습니다)</span></summary><div style="padding:2px 12px 10px;font-size:12.5px;color:#374151;line-height:1.65;white-space:pre-line">' + esEsc(d.parentDraft) + '</div></details>';
  }
  return h;
}
function es32RvDecorate(){
  var w = document.getElementById('es-rv'); if (!w || !ESR || !ESR.data) return;
  var d = ESR.data, it = d.items[ESR.qi] || null, v = es32Verify(d);
  var noPages = !(d.pages || []).length;
  var t = w.querySelector('.esr-top .t');
  if (t) {
    var tag = '';
    if (d.source === 'chat') tag += ' <span class="es32-chat" style="font-size:10.5px;font-weight:800;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);border-radius:999px;padding:2px 8px;margin-left:6px">💬 채팅 판독</span>';
    if (!v.ok) tag += ' <span class="es32-warn" style="font-size:10.5px;font-weight:800;background:#fb923c;color:#fff;border-radius:999px;padding:2px 8px;margin-left:4px">⚠ 확인 필요 ' + v.issues.length + '</span>';
    if (tag) t.insertAdjacentHTML('beforeend', tag);
  }
  var flag = {}; v.issues.forEach(function(x){ if (x.no !== undefined && x.no !== null) flag[x.no] = 1; });
  var qs = w.querySelectorAll('.esr-list .esr-q');
  d.items.forEach(function(x, i){ if (flag[x.no] && qs[i]) { var sc = qs[i].querySelector('.sc'); if (sc) sc.insertAdjacentHTML('beforebegin', '<span class="es32-q" title="확인 필요" style="color:#ea580c;font-weight:900;font-size:11px">⚠</span>'); } });
  var panel = es32RvPanel(d, v);
  var side = w.querySelector('.esr-side'), mid = w.querySelector('.esr-mid');
  if (noPages && mid) {
    var m = '<div id="es32-nopage" style="flex:1;overflow:auto;padding:18px 20px">';
    m += '<div style="max-width:640px;margin:0 auto">';
    m += '<div style="background:#fff;border:1px solid #cfd5df;border-radius:12px;padding:13px 15px;margin-bottom:12px;text-align:left"><div style="font-size:13.5px;font-weight:900;color:#0d2240">📄 답안 사진이 없는 결과입니다</div><div style="font-size:12px;color:#4b5563;line-height:1.65;margin-top:4px">' + (d.source === 'chat' ? '채팅에서 스캔을 읽고 결과만 넣은 것이라 이 칸에 답안 그림이 없습니다. ' : '') + '종이 답안지나 스캔 파일을 옆에 두고, 오른쪽 점수·단계·첨삭을 대조해 주세요.</div></div>';
    m += panel;
    if (it) {
      m += '<div style="background:#fff;border:1px solid #e3e6ec;border-radius:12px;padding:12px 15px;text-align:left"><div style="font-size:12px;font-weight:800;color:#6b7280;margin-bottom:5px">' + it.no + '번 · 채팅이 읽은 학생 풀이</div>';
      m += '<div id="es32-work" style="font-size:13px;color:#1f2937;line-height:1.7;white-space:pre-line">' + (es32Str(it.work).trim() ? esEsc(it.work) : '<span style="color:#94a3b8">파일에 옮겨 적은 풀이가 없습니다.</span>') + '</div></div>';
    }
    m += '</div></div>';
    mid.innerHTML = m;
  } else if (side && panel) {
    side.insertAdjacentHTML('afterbegin', panel);
  }
  if (side && it && (it.uncertain || es32Has(it.scoreRaw) || (es32Has(it.confidence) && Number(it.confidence) < 0.6))) {
    var why = [];
    if (it.uncertain) why.push('글씨 판독이 불확실합니다' + (it.uncertainNote ? ' — ' + esEsc(it.uncertainNote) : ''));
    if (es32Has(it.scoreRaw)) why.push('파일의 점수는 ' + Number(it.scoreRaw) + '점이었습니다(배점 ' + it.maxScore + '점)');
    if (es32Has(it.confidence) && Number(it.confidence) < 0.6) why.push('AI 가 자신 없어 한 채점입니다');
    var box = '<div id="es32-item" style="border:1px solid #fdc9a0;background:#fff7ed;border-radius:10px;padding:8px 11px;margin-bottom:10px;font-size:12px;color:#9a3412;line-height:1.55"><b>⚠ ' + it.no + '번 확인</b> · ' + why.join(' · ')
      + '<div style="margin-top:6px"><button onclick="es32ItemOk()" style="border:1px solid #fdba74;background:#fff;color:#9a3412;font-weight:800;font-size:11.5px;border-radius:8px;padding:5px 10px;cursor:pointer;font-family:inherit">✓ 대조해서 확인했습니다</button></div></div>';
    /* 검산 칸들 아래 · 문항 머리 위 */
    var anchors = side.querySelectorAll('#es32-verify, #es32-checks, #es32-parent'), last = anchors.length ? anchors[anchors.length - 1] : null;
    if (last && !noPages) last.insertAdjacentHTML('afterend', box); else side.insertAdjacentHTML('afterbegin', box);
  }
}
if (typeof esRvRender === 'function') {
  esRvRender = (function(o){ return function(){
    var r = o.apply(this, arguments);
    try { es32RvDecorate(); } catch (e) { console.warn('[ES32] 검토 화면 덧붙이기', e); }
    return r;
  }; })(esRvRender);
}
/* 저장할 때마다 검산을 다시 해 결과 JSON 과 색인에 남긴다 */
if (typeof esRvSave === 'function') {
  esRvSave = (function(o){ return async function(){
    try { if (ESR && ESR.data) { esRvRecalc(); var v = es32Verify(ESR.data); ESR.data.verify = v; ESR.stu.verify = es32VSum(v); } } catch (e) {}
    return o.apply(this, arguments);
  }; })(esRvSave);
  window.esRvSave = esRvSave;
}
try {
  window.es32Open = es32Open; window.es32Close = es32Close; window.es32File = es32File; window.es32Read = es32Read; window.es32SetPick = es32SetPick; window.es32Save = es32Save;
  window.es32ItemOk = es32ItemOk; window.es32FoldSet = es32FoldSet; window.es32Verify = es32Verify; window.es32Normalize = es32Normalize; window.es32NameMatch = es32NameMatch;
} catch (e) {}
