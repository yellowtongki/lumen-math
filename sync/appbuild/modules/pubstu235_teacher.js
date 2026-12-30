/* ═══ v19-235 · 📤 발행 센터 학생별 보기 — 피드백 더 많이·글 펼쳐 보기 · 왼쪽 칸 학년별·검색 (원장 2026-12-30) ═══
 * 원장 「피드백이 별로 안보인다. 왼쪽탭은 학년별 정리도 가능하고 학생검색기능도 추가」
 *  ① 학생별 화면: «학원 전체의 최근 수업 21번» 안에서만 찾던 것 → 그 학생의 피드백을 새것부터 30건(수업이 적은 학생도 지난 글이 보인다)
 *     글은 두 줄까지 보이고, 누르면 전체가 펼쳐진다
 *  ② 왼쪽 칸: «반별 / 학년별» 바꾸기 · 이름 검색 · 최근 60일 안에 피드백이 있는 학생
 *  v19-234 부품(pubstu234)의 함수 몇 개를 같은 이름으로 다시 정의한다 · 서버 쓰기 없음 */
PS4.PER = 30; PS4.DAYS = 60; PS4.by = 'grp'; PS4.q = ''; PS4.open = {};
try { var _p5 = localStorage.getItem('lumen_pubc_by'); if (_p5 === 'grade' || _p5 === 'grp') PS4.by = _p5; } catch (e) {}
function ps5Fb(){ return (list || []).filter(function(r){ return r && r.date && ((r.comment || '') + '').trim(); }); }
function ps5Cut(){ var d = new Date(Date.now() - PS4.DAYS * 864e5); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); }
function ps4Rows(name){
  var nm = String(name || '').trim(), st = pcStOf(nm), code = (st && st.lumen_rec_code) ? String(st.lumen_rec_code) : '';
  return ps5Fb().filter(function(r){ return String(r.name || '').trim() === nm; })
    .map(function(r){ return { d: normalizeDate(r.date), x: { r: r, st: st, name: r.name, code: code } }; })
    .sort(function(a, b){ return a.d < b.d ? 1 : (a.d > b.d ? -1 : 0); }).slice(0, PS4.PER);
}
function ps5GradeKey(g){   /* 초 → 중 → 고, 학년 순 */
  g = String(g || ''); var lv = /초/.test(g) ? 1 : /중/.test(g) ? 2 : /고/.test(g) ? 3 : 9, n = (g.match(/(\d)\s*학년/) || g.match(/(\d)/) || [0, 9])[1];
  return lv + '' + n;
}
function ps5GradeLabel(g){ g = String(g || '').trim(); if (!g) return '학년 미정'; return g.replace('초등학교 ', '초').replace('중학교 ', '중').replace('고등학교 ', '고').replace('학년', ''); }
function ps4Names(){
  var cut = ps5Cut(), seen = {}, by = {};
  ps5Fb().forEach(function(r){
    var d = normalizeDate(r.date); if (d < cut) return;
    var nm = String(r.name || '').trim(), o = seen[nm];
    if (!o) { var st = pcStOf(nm); o = seen[nm] = { name: nm, code: (st && st.lumen_rec_code) ? String(st.lumen_rec_code) : '', grp: (st && st.group) || '미배정', grade: (st && st.grade) || '', n: 0, un: 0 }; }
    o.n++;
    try { if (PC.loaded && pcApproved(r) && pcStatusOf(o.code, r) === 'ok') { var rd = pcReadOf(o.code, d, r); if (rd && rd.s === 'stale') o.un++; } } catch (e) {}
  });
  var order = [];
  Object.keys(seen).forEach(function(k){ var o = seen[k], g = PS4.by === 'grade' ? ps5GradeLabel(o.grade) : o.grp; o.sec = g; (by[g] = by[g] || []).push(o); });
  if (PS4.by === 'grade') {
    order = Object.keys(by).sort(function(a, b){ var ka = ps5GradeKey(by[a][0].grade), kb = ps5GradeKey(by[b][0].grade); return ka < kb ? -1 : ka > kb ? 1 : 0; });
  } else {
    order = (typeof groupList !== 'undefined' && Array.isArray(groupList)) ? groupList.filter(function(g){ return by[g]; }) : [];
    Object.keys(by).sort().forEach(function(g){ if (order.indexOf(g) < 0 && g !== '미배정') order.push(g); });
    if (by['미배정']) order.push('미배정');
  }
  return { order: order, by: by, seen: seen };
}
window.ps5By = function(k){ PS4.by = (k === 'grade') ? 'grade' : 'grp'; try { localStorage.setItem('lumen_pubc_by', PS4.by); } catch (e) {} try { renderFuncTab(); } catch (e) { render(); } };
window.ps5Filter = function(v){   /* 다시 그리지 않고 가리기만 — 글자를 치는 동안 칸이 풀리지 않게 */
  PS4.q = String(v || ''); var q = PS4.q.replace(/\s+/g, '').toLowerCase(), any = 0;
  [].forEach.call(document.querySelectorAll('.left-panel [data-ps4]'), function(b){ var hit = !q || String(b.getAttribute('data-ps4')).replace(/\s+/g, '').toLowerCase().indexOf(q) >= 0; b.style.display = hit ? '' : 'none'; if (hit) any++; });
  [].forEach.call(document.querySelectorAll('.left-panel [data-ps5-sec]'), function(s){ var box = s.nextElementSibling, n = box ? [].filter.call(box.querySelectorAll('[data-ps4]'), function(b){ return b.style.display !== 'none'; }).length : 0; s.style.display = n ? '' : 'none'; if (box) box.style.display = n ? '' : 'none'; });
  var e = document.getElementById('ps5-none'); if (e) e.style.display = any ? 'none' : '';
};
function ps4Left(){
  var M = ps4Names();
  var h = '<style>.ps4-left{display:flex;flex-direction:column;gap:4px;margin:2px 10px 10px}'
    + '.ps4-left button{display:flex;align-items:center;gap:8px;width:100%;padding:9px 12px;background:rgba(255,255,255,.06);color:#e8eef6;border:1.5px solid rgba(255,255,255,.12);border-radius:11px;font-size:14.5px;font-weight:800;cursor:pointer;font-family:inherit;text-align:left}'
    + '.ps4-left button:hover{background:rgba(255,255,255,.12)}.ps4-left button.on{background:#1d6fe8;border-color:#1d6fe8;color:#fff}'
    + '.ps4-left button:focus-visible,.ps5-q:focus-visible,.ps5-seg button:focus-visible{outline:3px solid #fdc108;outline-offset:2px}'
    + '.ps4-left .c{margin-left:auto;font-size:11.5px;font-weight:800;color:rgba(232,238,246,.55)}.ps4-left .un{margin-left:auto;background:#fef3c7;color:#b45309;border-radius:50px;padding:1px 8px;font-size:11.5px;font-weight:900}'
    + '.ps5-tools{margin:2px 10px 6px;display:flex;flex-direction:column;gap:6px}'
    + '.ps5-q{width:100%;box-sizing:border-box;padding:9px 12px;border-radius:11px;border:1.5px solid rgba(255,255,255,.2);background:rgba(255,255,255,.1);color:#fff;font-size:14px;font-weight:700;font-family:inherit}.ps5-q::placeholder{color:rgba(232,238,246,.5)}'
    + '.ps5-seg{display:flex;gap:4px;background:rgba(255,255,255,.07);border-radius:11px;padding:3px}.ps5-seg button{flex:1;border:none;background:transparent;color:rgba(232,238,246,.7);border-radius:9px;padding:7px 4px;font-size:13px;font-weight:900;cursor:pointer;font-family:inherit}.ps5-seg button.on{background:#fff;color:#0d2240}</style>';
  h += l3LeftHead('pubc');
  h += '<div class="ps4-left"><button type="button" class="' + (PS4.stu ? '' : 'on') + '" onclick="ps4Pick(\'\')"><span>📅</span><span>날짜별 보기</span></button></div>';
  h += '<div class="l3-sec">학생별 보기</div><div class="ps5-tools">'
    + '<input class="ps5-q" id="ps5-q" type="search" placeholder="🔍 이름 검색" aria-label="학생 이름 검색" value="' + ps4Esc(PS4.q) + '" oninput="ps5Filter(this.value)">'
    + '<div class="ps5-seg" role="group" aria-label="묶는 기준"><button type="button" class="' + (PS4.by === 'grp' ? 'on' : '') + '" onclick="ps5By(\'grp\')">반별</button><button type="button" class="' + (PS4.by === 'grade' ? 'on' : '') + '" onclick="ps5By(\'grade\')">학년별</button></div></div>';
  if (!M.order.length) h += '<div class="l3-sec">최근 ' + PS4.DAYS + '일 안에 피드백이 있는 학생이 없어요</div>';
  M.order.forEach(function(g){
    h += '<div class="l3-sec" data-ps5-sec="1">' + ps4Esc(g) + ' <span style="opacity:.6">' + M.by[g].length + '명</span></div><div class="ps4-left">';
    M.by[g].sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'ko'); }).forEach(function(o){
      h += '<button type="button" data-ps4="' + ps4Esc(o.name) + '" class="' + (PS4.stu === o.name ? 'on' : '') + '" onclick="ps4Pick(\'' + ps4Q(o.name) + '\')"><span>' + ps4Esc(o.name) + '</span>'
        + (o.un ? '<span class="un" title="발행했는데 학부모님이 아직 안 읽은 글">🟡 ' + o.un + '</span>' : '<span class="c">' + o.n + '건</span>') + '</button>';
    });
    h += '</div>';
  });
  h += '<div id="ps5-none" class="l3-sec" style="display:none">찾는 이름이 없어요</div>';
  if (PS4.q) setTimeout(function(){ try { ps5Filter(PS4.q); } catch (e) {} }, 0);
  return h + (typeof l3CommonFold === 'function' ? l3CommonFold() : '');
}
window.ps5Open = function(el){ try { var k = el.getAttribute('data-k'); PS4.open[k] = !PS4.open[k]; el.classList.toggle('open', !!PS4.open[k]); el.setAttribute('aria-expanded', String(!!PS4.open[k])); } catch (e) {} };
function ps4StuView(name){
  pcKick(function(){ render(); });
  var rows = ps4Rows(name), st = pcStOf(name), code = (st && st.lumen_rec_code) ? String(st.lumen_rec_code) : '';
  var h = '<style>.ps5-txt{flex:1;min-width:200px;font-size:14px;color:#334155;font-weight:600;line-height:1.6;cursor:pointer;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line;border:none;background:none;text-align:left;font-family:inherit;padding:2px 4px;border-radius:8px}'
    + '.ps5-txt:hover{background:#f8fafc}.ps5-txt.open{display:block;-webkit-line-clamp:unset;background:#f8fafc;padding:10px 12px}.ps5-txt:focus-visible{outline:3px solid #1d6fe8;outline-offset:2px}'
    + '.ps4g{display:grid;gap:15px;align-items:start;grid-template-columns:minmax(0,1fr)}.ps4g.pv{grid-template-columns:minmax(0,1.1fr) minmax(400px,1fr)}@media(max-width:1000px){.ps4g.pv{grid-template-columns:minmax(0,1fr)}}</style>';
  h += '<div style="padding:20px 24px 40px;max-width:1520px">';
  h += '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:3px"><div style="font-size:21px;font-weight:900;color:#0d2240">📤 발행 센터 · ' + ps4Esc(name) + '</div>'
    + '<button onclick="ps4Pick(\'\')" style="border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;color:#64748b;cursor:pointer;font-family:inherit">📅 날짜별 보기로</button>'
    + '<button onclick="pcReload()" ' + (PC.loading ? 'disabled ' : '') + 'style="border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;cursor:pointer;font-family:inherit">🔄 상태 새로고침</button></div>';
  h += '<div style="font-size:13px;color:#64748b;font-weight:700;margin-bottom:14px">' + ps4Esc((st && st.group) || '') + ((st && st.grade) ? ' · ' + ps4Esc(st.grade) : '') + ' — 이 학생의 피드백을 새것부터 ' + PS4.PER + '건까지 · 글을 누르면 전체가 펼쳐집니다</div>';
  var nRead = 0, nUn = 0, nPub = 0, body = '';
  rows.forEach(function(o){
    var x = o.x, ap = pcApproved(x.r), s = !ap ? 'draft' : (PC.loaded ? pcStatusOf(x.code, x.r) : null);
    var rd = (PC.loaded && (s === 'ok' || s === 'stale')) ? pcReadOf(x.code, o.d, x.r) : null;
    if (s === 'ok' || s === 'stale') nPub++;
    if (rd && rd.s === 'read') nRead++; else if (rd && rd.s === 'stale') nUn++;
    var pa = (s === 'ok' || s === 'stale') ? pcPubAtOf(x.r) : null, pl = pa ? pcPubTimeLabel(pa) : '', k = name + '|' + o.d + '|' + (x.r.id || '');
    var meta = [x.r.testType || '', (x.r.score != null && x.r.score !== '') ? (x.r.score + '점') : ''].filter(Boolean).join(' · ');
    body += '<div class="ps4-row" data-d="' + o.d + '" style="display:flex;align-items:flex-start;gap:10px;padding:11px 4px;border-bottom:1px solid #f1f5f9;flex-wrap:wrap">'
      + '<span style="width:96px;flex-shrink:0"><span style="display:block;font-size:15.5px;font-weight:900;color:#0d2240">' + pcDateLabel(o.d) + '</span>' + (meta ? '<span style="display:block;font-size:11.5px;font-weight:800;color:#94a3b8;margin-top:2px">' + ps4Esc(meta) + '</span>' : '') + '</span>'
      + '<div role="button" tabindex="0" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();ps5Open(this)}" class="ps5-txt' + (PS4.open[k] ? ' open' : '') + '" data-k="' + ps4Esc(k) + '" aria-expanded="' + (!!PS4.open[k]) + '" title="누르면 전체 글" onclick="ps5Open(this)">' + ps4Esc(String(x.r.comment || '').trim()) + '</div>'
      + '<span style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0">' + ps4Pill(s) + (pl ? '<span title="' + ps4Esc(pcPubTimeTip(pa)) + '" style="font-size:11px;font-weight:800;color:#64748b;white-space:nowrap">🕘 ' + ps4Esc(pl) + '</span>' : '') + '</span>'
      + ((s === 'ok' || s === 'stale') && PC.loaded ? pcReadBadge(x.code, o.d, x.r) : '')
      + (s === 'draft' ? '<button onclick="VIEW=\'ultra\';renderFuncTab()" style="border:1px solid #ddd6fe;background:#fff;color:#6d28d9;border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:900;cursor:pointer;font-family:inherit;white-space:nowrap">⚡ 검토하러</button>'
        : '<button onclick="ps4GoDate(\'' + o.d + '\')" style="border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:900;color:#475569;cursor:pointer;font-family:inherit;white-space:nowrap" title="이 날짜의 발행 목록으로 — 발행·재발행·취소는 거기서">이 날짜 열기 ›</button>')
      + '</div>';
  });
  function box(v, l, c){ return '<div style="background:#fff;border:1.5px solid #e6eaf1;border-radius:13px;padding:11px 17px"><div style="font-size:19px;font-weight:900;color:' + c + '">' + v + '</div><div style="font-size:12.5px;color:#94a3b8;font-weight:800">' + l + '</div></div>'; }
  var nDraft = rows.filter(function(o){ return !pcApproved(o.x.r); }).length;
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">' + box('📝 ' + rows.length + '건', '피드백', '#0d2240')
    + (nDraft ? box('✍️ ' + nDraft + '건', '미검토 — 발행 안 됨', '#7c3aed') : '')
    + box(PC.loaded ? ('✅ ' + nPub + '건') : '🔄…', '발행됨', '#059669') + box(PC.loaded ? ('🟢 ' + nRead + '건') : '…', '학부모 읽음', '#15803d') + box(PC.loaded ? ('🟡 ' + nUn + '건') : '…', '아직 안 읽음', '#b45309')
    + (PC.loaded ? '<div style="margin-left:6px">' + pcReadBadge(code, null, null) + '</div>' : '')
    + ((code && PC.meta[code] && PC.meta[code].url) ? '<button onclick="pcPreview(\'' + ps4Q(code) + '\',\'' + ps4Q(name) + '\')" style="margin-left:auto;border:none;background:#1d6fe8;color:#fff;border-radius:11px;padding:11px 18px;font-size:14px;font-weight:900;cursor:pointer;font-family:inherit">👁 학부모앱에 보이는 리포트 보기</button>' : '') + '</div>';
  h += '<div class="ps4g' + (PC.pv && PC.pv.url ? ' pv' : '') + '"><div style="background:#fff;border:1px solid #e6eaf1;border-radius:16px;padding:15px 17px">'
    + '<div style="font-size:15px;font-weight:900;color:#0d2240;margin-bottom:6px">날짜별 피드백 · 학부모 열람</div>'
    + (rows.length ? body : '<div style="padding:18px;color:#94a3b8;font-weight:700;font-size:13px">이 학생의 피드백이 아직 없어요.</div>')
    + '<div style="font-size:12px;color:#94a3b8;font-weight:700;line-height:1.7;margin-top:10px">🟢 읽음 = 그 날짜 글을 본문까지 보신 시각 · 🟡 안 읽음 = 앱은 쓰시는데 그 글은 아직 · ✍️ 미검토 = 울트라일일에서 승인해야 발행됩니다</div></div>';
  if (PC.pv && PC.pv.url) {
    h += '<div class="pc-pv" style="background:#fff;border:2px solid #1d6fe8;border-radius:16px;padding:13px 15px;position:sticky;top:12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:9px;flex-wrap:wrap">'
      + '<span style="font-size:15.5px;font-weight:900;color:#0d2240">👁 ' + ps4Esc(PC.pv.name || '') + ' 리포트 미리보기</span>'
      + '<button onclick="pcPvTab()" style="margin-left:auto;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:6px 12px;font-size:12.5px;font-weight:900;color:#1d6fe8;cursor:pointer;font-family:inherit">🔗 새 창</button>'
      + '<button onclick="pcPvClose()" style="border:none;background:#f1f5f9;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;color:#475569;cursor:pointer;font-family:inherit">✕ 닫기</button></div>'
      + '<iframe src="' + PC.pv.url + '" style="width:100%;height:78vh;min-height:520px;border:1px solid #e6eaf1;border-radius:10px;background:#fff"></iframe></div>';
  }
  return h + '</div></div>';
}
