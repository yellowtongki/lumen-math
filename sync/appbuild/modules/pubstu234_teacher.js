/* ═══ v19-234 · 📤 발행 센터 — 학생별 보기 · 지난 날짜 더 보기 (원장 2026-12-30) ═══
 * 원장 「학부모확인을 학생마다 할 수 있게 왼쪽탭에서 이름선택이 되면 좋겠고, 지난 피드백확인이 일주일이나 10일 전것도 가능하게」
 *  ① 왼쪽 남색 칸에 학생 이름(반별) — 누르면 그 학생의 날짜별 피드백 · 발행 상태 · 학부모 열람을 한 화면에
 *  ② 날짜 칩: 최근 7개 → «지난 날짜 더 보기»로 21개까지
 *  ③ 발행 기록은 학생마다 최근 8건만 서버에 남는다 → 그보다 오래된 글이 «미발행»으로 잘못 보이지 않게,
 *     이 기기에 발행 도장(pubAt)이 있으면 발행한 것으로 본다
 *  문자열 연결로만 · 서버에 새로 쓰는 것 없음 */
var PS4 = { stu: null, more: false, N: 7, MAX: 21 };
var ps4BaseDates = pcDates;
pcDates = function(){
  var set = {};
  (list || []).forEach(function(r){ if (((r.comment || '') + '').trim() && r.date) set[normalizeDate(r.date)] = 1; });
  var all = Object.keys(set).sort().reverse();
  PS4.total = Math.min(all.length, PS4.MAX);
  var ds = all.slice(0, PS4.more ? PS4.MAX : PS4.N);
  try { if (PC.date && ds.indexOf(PC.date) < 0 && all.slice(0, PS4.MAX).indexOf(PC.date) >= 0) { PS4.more = true; ds = all.slice(0, PS4.MAX); } } catch (e) {}
  return ds;
};
function ps4AllDates(){ var m = PS4.more; PS4.more = true; var d = pcDates(); PS4.more = m; return d; }
var ps4BaseStatus = pcStatusOf;
pcStatusOf = function(code, r){
  var s = ps4BaseStatus.apply(this, arguments);
  try {
    if (s === 'none' && r && r.pubAt && !r.pubCancel) {
      var m = PC.meta[code], rc = (m && m.recent) || [];
      if (rc.length >= 8) {
        var old = rc.map(function(x){ return normalizeDate(x.date || ''); }).sort()[0];
        if (old && normalizeDate(r.date || '') < old) return 'ok';
      }
    }
  } catch (e) {}
  return s;
};
function ps4Esc(s){ return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); }
function ps4Q(s){ return ps4Esc(s).replace(/'/g, '&#39;'); }
function ps4Rows(name){   /* 그 학생의 글이 있는 날짜들(새것부터) */
  var out = [];
  ps4AllDates().forEach(function(d){
    pcRowsFor(d).forEach(function(x){ if (x.name === name && ((x.r.comment || '') + '').trim()) out.push({ d: d, x: x }); });
  });
  return out;
}
function ps4Names(){   /* 반별 학생 이름 + 안 읽은 건수 */
  var seen = {}, by = {};
  ps4AllDates().forEach(function(d){ pcRowsFor(d).forEach(function(x){
    if (!((x.r.comment || '') + '').trim()) return;
    var o = seen[x.name]; if (!o) { o = seen[x.name] = { name: x.name, code: x.code, g: (x.st && x.st.group) || '미배정', n: 0, un: 0 }; (by[o.g] = by[o.g] || []).push(o); }
    o.n++;
    try { if (PC.loaded && pcApproved(x.r) && pcStatusOf(x.code, x.r) === 'ok') { var rd = pcReadOf(x.code, d, x.r); if (rd && rd.s === 'stale') o.un++; } } catch (e) {}
  }); });
  var order = (typeof groupList !== 'undefined' && Array.isArray(groupList)) ? groupList.filter(function(g){ return by[g]; }) : [];
  Object.keys(by).sort().forEach(function(g){ if (order.indexOf(g) < 0 && g !== '미배정') order.push(g); });
  if (by['미배정']) order.push('미배정');
  return { order: order, by: by, seen: seen };
}
window.ps4Pick = function(name){ PS4.stu = name || null; try { if (PC.pv) { if (PC.pv.url) URL.revokeObjectURL(PC.pv.url); PC.pv = null; } } catch (e) {} VIEW = 'pubc'; try { renderFuncTab(); } catch (e) { render(); } };
window.ps4More = function(on){ PS4.more = !!on; render(); };
window.ps4GoDate = function(d){ PS4.stu = null; PC.date = d; try { renderFuncTab(); } catch (e) { render(); } };
function ps4LeftOn(){ try { return typeof perViewLeftNav === 'function' && typeof l3LeftHead === 'function' && isDesktop(); } catch (e) { return false; } }
function ps4Left(){
  var M = ps4Names();
  var h = '<style>.ps4-left{display:flex;flex-direction:column;gap:4px;margin:2px 10px 10px}'
    + '.ps4-left button{display:flex;align-items:center;gap:8px;width:100%;padding:9px 12px;background:rgba(255,255,255,.06);color:#e8eef6;border:1.5px solid rgba(255,255,255,.12);border-radius:11px;font-size:14.5px;font-weight:800;cursor:pointer;font-family:inherit;text-align:left}'
    + '.ps4-left button:hover{background:rgba(255,255,255,.12)}.ps4-left button.on{background:#1d6fe8;border-color:#1d6fe8;color:#fff}'
    + '.ps4-left button:focus-visible{outline:3px solid #fdc108;outline-offset:2px}'
    + '.ps4-left .c{margin-left:auto;font-size:11.5px;font-weight:800;color:rgba(232,238,246,.55)}.ps4-left .un{margin-left:auto;background:#fef3c7;color:#b45309;border-radius:50px;padding:1px 8px;font-size:11.5px;font-weight:900}</style>';
  h += l3LeftHead('pubc');
  h += '<div class="ps4-left"><button type="button" class="' + (PS4.stu ? '' : 'on') + '" onclick="ps4Pick(\'\')"><span>📅</span><span>날짜별 보기</span></button></div>';
  if (!M.order.length) h += '<div class="l3-sec">피드백이 있는 학생이 아직 없어요</div>';
  M.order.forEach(function(g){
    h += '<div class="l3-sec">' + ps4Esc(g) + '</div><div class="ps4-left">';
    M.by[g].sort(function(a, b){ return String(a.name).localeCompare(String(b.name), 'ko'); }).forEach(function(o){
      h += '<button type="button" data-ps4="' + ps4Esc(o.name) + '" class="' + (PS4.stu === o.name ? 'on' : '') + '" onclick="ps4Pick(\'' + ps4Q(o.name) + '\')"><span>' + ps4Esc(o.name) + '</span>'
        + (o.un ? '<span class="un" title="발행했는데 학부모님이 아직 안 읽은 글">🟡 ' + o.un + '</span>' : '<span class="c">' + o.n + '건</span>') + '</button>';
    });
    h += '</div>';
  });
  return h + (typeof l3CommonFold === 'function' ? l3CommonFold() : '');
}
if (typeof perViewLeftNav === 'function'){
  perViewLeftNav = (function(o){ return function(v){
    if (v === 'pubc' && ps4LeftOn()) { try { return ps4Left(); } catch (e) { console.warn('[발행센터 왼쪽 칸]', e); } }
    return o.apply(this, arguments);
  }; })(perViewLeftNav);
}
function ps4Pill(s){
  return s === null ? '<span style="font-size:12px;font-weight:800;color:#94a3b8">' + (PC.loading ? '🔄 불러오는 중…' : '⏸ 상태 미확인') + '</span>'
    : s === 'ok' ? '<span style="background:#dcfce7;color:#059669;border-radius:50px;padding:5px 13px;font-size:12.5px;font-weight:900;white-space:nowrap">✅ 발행 확인</span>'
    : s === 'stale' ? '<span style="background:#fef9c3;color:#a16207;border-radius:50px;padding:5px 13px;font-size:12.5px;font-weight:900;white-space:nowrap">🔄 수정 후 재발행 필요</span>'
    : s === 'draft' ? '<span style="background:#ede9fe;color:#6d28d9;border-radius:50px;padding:5px 13px;font-size:12.5px;font-weight:900;white-space:nowrap">✍️ 미검토</span>'
    : s === 'none' ? '<span style="background:#f1f5f9;color:#64748b;border-radius:50px;padding:5px 13px;font-size:12.5px;font-weight:900;white-space:nowrap">⬜ 미발행</span>'
    : '<span style="background:#fee2e2;color:#dc2626;border-radius:50px;padding:5px 13px;font-size:12.5px;font-weight:900;white-space:nowrap">코드 미연결</span>';
}
function ps4StuView(name){
  pcKick(function(){ render(); });
  var rows = ps4Rows(name), st = pcStOf(name), code = (st && st.lumen_rec_code) ? String(st.lumen_rec_code) : '';
  var h = '<div style="padding:20px 24px 40px;max-width:1520px">';
  h += '<div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-bottom:3px"><div style="font-size:21px;font-weight:900;color:#0d2240">📤 발행 센터 · ' + ps4Esc(name) + '</div>'
    + '<button onclick="ps4Pick(\'\')" style="border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;color:#64748b;cursor:pointer;font-family:inherit">📅 날짜별 보기로</button>'
    + '<button onclick="pcReload()" ' + (PC.loading ? 'disabled ' : '') + 'style="border:1px solid #cbd5e1;background:#fff;color:#475569;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;cursor:pointer;font-family:inherit">🔄 상태 새로고침</button></div>';
  h += '<div style="font-size:13px;color:#64748b;font-weight:700;margin-bottom:14px">' + ps4Esc((st && st.group) || '') + ((st && st.grade) ? ' · ' + ps4Esc(st.grade) : '') + ' — 최근 수업 ' + PS4.MAX + '번 안에서 이 학생의 피드백과 학부모님 열람을 날짜순으로 봅니다</div>';
  var nRead = 0, nUn = 0, nPub = 0;
  var body = '';
  rows.forEach(function(o){
    var x = o.x, ap = pcApproved(x.r), s = !ap ? 'draft' : (PC.loaded ? pcStatusOf(x.code, x.r) : null);
    var rd = (PC.loaded && (s === 'ok' || s === 'stale')) ? pcReadOf(x.code, o.d, x.r) : null;
    if (s === 'ok' || s === 'stale') nPub++;
    if (rd && rd.s === 'read') nRead++; else if (rd && rd.s === 'stale') nUn++;
    var pa = (s === 'ok' || s === 'stale') ? pcPubAtOf(x.r) : null, pl = pa ? pcPubTimeLabel(pa) : '';
    body += '<div class="ps4-row" data-d="' + o.d + '" style="display:flex;align-items:center;gap:10px;padding:10px 4px;border-bottom:1px solid #f1f5f9;flex-wrap:wrap">'
      + '<span style="width:92px;font-size:15.5px;font-weight:900;color:#0d2240;flex-shrink:0">' + pcDateLabel(o.d) + '</span>'
      + '<span style="flex:1;min-width:160px;font-size:13.5px;color:#64748b;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + ps4Esc(String(x.r.comment || '').replace(/\s+/g, ' ').slice(0, 60)) + '…</span>'
      + '<span style="display:inline-flex;flex-direction:column;align-items:center;gap:2px;flex-shrink:0">' + ps4Pill(s) + (pl ? '<span title="' + ps4Esc(pcPubTimeTip(pa)) + '" style="font-size:11px;font-weight:800;color:#64748b;white-space:nowrap">🕘 ' + ps4Esc(pl) + '</span>' : '') + '</span>'
      + ((s === 'ok' || s === 'stale') && PC.loaded ? pcReadBadge(x.code, o.d, x.r) : '')
      + '<button onclick="ps4GoDate(\'' + o.d + '\')" style="border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:7px 12px;font-size:12.5px;font-weight:900;color:#475569;cursor:pointer;font-family:inherit;white-space:nowrap" title="이 날짜의 발행 목록으로 — 발행·재발행·취소는 거기서">이 날짜 열기 ›</button>'
      + '</div>';
  });
  function box(v, l, c){ return '<div style="background:#fff;border:1.5px solid #e6eaf1;border-radius:13px;padding:11px 17px"><div style="font-size:19px;font-weight:900;color:' + c + '">' + v + '</div><div style="font-size:12.5px;color:#94a3b8;font-weight:800">' + l + '</div></div>'; }
  h += '<div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-bottom:14px">' + box('📝 ' + rows.length + '건', '피드백', '#0d2240')
    + box(PC.loaded ? ('✅ ' + nPub + '건') : '🔄…', '발행됨', '#059669') + box(PC.loaded ? ('🟢 ' + nRead + '건') : '…', '학부모 읽음', '#15803d') + box(PC.loaded ? ('🟡 ' + nUn + '건') : '…', '아직 안 읽음', '#b45309')
    + (PC.loaded ? '<div style="margin-left:6px">' + pcReadBadge(code, null, null) + '</div>' : '')
    + ((code && PC.meta[code] && PC.meta[code].url) ? '<button onclick="pcPreview(\'' + ps4Q(code) + '\',\'' + ps4Q(name) + '\')" style="margin-left:auto;border:none;background:#1d6fe8;color:#fff;border-radius:11px;padding:11px 18px;font-size:14px;font-weight:900;cursor:pointer;font-family:inherit">👁 학부모앱에 보이는 리포트 보기</button>' : '') + '</div>';
  h += '<style>.ps4g{display:grid;gap:15px;align-items:start;grid-template-columns:minmax(0,1fr)}.ps4g.pv{grid-template-columns:minmax(0,1.1fr) minmax(400px,1fr)}@media(max-width:1000px){.ps4g.pv{grid-template-columns:minmax(0,1fr)}}</style>';
  h += '<div class="ps4g' + (PC.pv && PC.pv.url ? ' pv' : '') + '"><div style="background:#fff;border:1px solid #e6eaf1;border-radius:16px;padding:15px 17px">'
    + '<div style="font-size:15px;font-weight:900;color:#0d2240;margin-bottom:6px">날짜별 피드백 · 학부모 열람</div>'
    + (rows.length ? body : '<div style="padding:18px;color:#94a3b8;font-weight:700;font-size:13px">최근 수업 ' + PS4.MAX + '번 안에 이 학생의 피드백이 없어요.</div>')
    + '<div style="font-size:12px;color:#94a3b8;font-weight:700;line-height:1.7;margin-top:10px">🟢 읽음 = 그 날짜 글을 본문까지 보신 시각 · 🟡 안 읽음 = 앱은 쓰시는데 그 글은 아직 · 미리보기 안에서 날짜를 바꿔 옛 글도 볼 수 있어요(학부모앱에는 최근 리포트가 함께 올라갑니다)</div></div>';
  if (PC.pv && PC.pv.url) {
    h += '<div class="pc-pv" style="background:#fff;border:2px solid #1d6fe8;border-radius:16px;padding:13px 15px;position:sticky;top:12px"><div style="display:flex;align-items:center;gap:8px;margin-bottom:9px;flex-wrap:wrap">'
      + '<span style="font-size:15.5px;font-weight:900;color:#0d2240">👁 ' + ps4Esc(PC.pv.name || '') + ' 리포트 미리보기</span>'
      + '<button onclick="pcPvTab()" style="margin-left:auto;border:1px solid #e2e8f0;background:#fff;border-radius:9px;padding:6px 12px;font-size:12.5px;font-weight:900;color:#1d6fe8;cursor:pointer;font-family:inherit">🔗 새 창</button>'
      + '<button onclick="pcPvClose()" style="border:none;background:#f1f5f9;border-radius:9px;padding:6px 13px;font-size:12.5px;font-weight:900;color:#475569;cursor:pointer;font-family:inherit">✕ 닫기</button></div>'
      + '<iframe src="' + PC.pv.url + '" style="width:100%;height:78vh;min-height:520px;border:1px solid #e6eaf1;border-radius:10px;background:#fff"></iframe></div>';
  }
  return h + '</div></div>';
}
var ps4BaseRPubC = rPubC;
rPubC = function(){
  if (PS4.stu) { try { return ps4StuView(PS4.stu); } catch (e) { console.warn('[발행센터 학생별]', e); PS4.stu = null; } }
  var h = ps4BaseRPubC.apply(this, arguments);
  try {   /* 날짜 칩 줄 끝에 «지난 날짜 더 보기» */
    var mark = '<div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:13px">', i = h.indexOf(mark);
    if (i >= 0 && (PS4.total || 0) > PS4.N) {
      var j = h.indexOf('</div>', i);
      var btn = '<button type="button" id="ps4-more" onclick="ps4More(' + (PS4.more ? 'false' : 'true') + ')" style="border:1.5px dashed #94a3b8;background:#f8fafc;color:#475569;border-radius:50px;padding:8px 15px;font-size:13.5px;font-weight:900;cursor:pointer;font-family:inherit">'
        + (PS4.more ? '▲ 최근 ' + PS4.N + '개만' : '📅 지난 날짜 더 보기 (+' + (PS4.total - PS4.N) + ')') + '</button>';
      h = h.slice(0, j) + btn + h.slice(j);
    }
  } catch (e) {}
  return h;
};
