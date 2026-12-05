/* ═══════════════════════════════════════════════════════════════════
 * v1-45: 📑 월간 보고서 도착 — 앱을 켜자마자 팝업 (원장 2026-12-05 「학부모앱도 학생앱처럼 화면에 팝업이 띄게 하자.
 *        매쓰플랫 학부모앱에도 공개가 되었나? 그 부분도 안내하면 좋겠다」)
 *  · 띄우는 조건은 홈 «도착» 카드(p39ArriveCard)와 같다 — 가장 최근 달 · 공개 14일 안 · 이 폰에서 아직 안 연 달
 *  · 「보고서 보기」 → 보고서 화면(읽음 표시) · 「나중에」/바깥/Esc → 이번만 닫음(다음에 앱을 켜면 또 뜬다 · 홈 카드는 그대로)
 *  · 매쓰플랫 학부모앱에도 공개된 달(months[ym].mf — 서버 mf_report_worker 가 적음)이면 그 안내를 함께 보인다
 *  · 🆕 소식 창(apn-wrap)이 떠 있으면 닫힐 때까지 기다린다. ES5 · 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var MRP145 = { done: false, tries: 0 };
function mrp145Esc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function mrp145Pick(){
  try {
    var ms = p39Months(); if (!ms.length) return null;
    var ym = ms[0], m = p39Get(ym); if (!m) return null;
    if (p39Seen() >= ym) return null;
    var at = Date.parse(m.at || ''); if (!isNaN(at) && Date.now() - at > 14 * 864e5) return null;
    return { ym: ym, m: m };
  } catch(e){ return null; }
}
function mrp145MfNote(m){
  if (!m || !m.mf) return '';
  return '<div class="mrp145-mf"><b>📱 매쓰플랫 학부모앱에도 올렸어요</b><span>같은 보고서를 매쓰플랫 학부모앱에서도 보실 수 있어요. 루멘 앱 보고서에는 숙제 이행 · 아하노트 질문 · 플래너 기록이 함께 담겨 있어요.</span></div>';
}
function mrp145Html(x){
  var m = x.m, nm = (P && P.st && P.st.name) ? String(P.st.name) : '';
  var h = '<div class="mrp145-box" role="dialog" aria-label="월간 학습 보고서 도착">';
  h += '<div class="mrp145-ic">📑</div><div class="mrp145-t">' + mrp145Esc(p39Ml(x.ym)) + ' 학습 보고서가 도착했어요</div>';
  h += '<div class="mrp145-s">' + (nm ? mrp145Esc(nm) + ' 학생의 ' : '') + '한 달 공부를 정리했습니다</div>';
  h += '<div class="mrp145-n"><div><b>' + mrp145Esc(m.rate != null ? m.rate + '%' : '-') + '</b><span>정답률</span></div><div><b>' + mrp145Esc(m.count != null ? m.count : '-') + '</b><span>푼 문항</span></div></div>';
  h += mrp145MfNote(m);
  h += '<div class="mrp145-ft"><button type="button" onclick="mrp145Close()">나중에</button><button type="button" class="on" onclick="mrp145Go(\'' + x.ym + '\')">보고서 보기</button></div></div>';
  return h;
}
window.mrp145Close = function(){ var w = document.getElementById('mrp145'); if (w) w.remove(); };
window.mrp145Go = function(ym){ mrp145Close(); try { p39Open(ym); } catch(e){} };
function mrp145Show(){
  if (MRP145.done) return true;
  var apn = document.getElementById('apn-wrap'); if (apn && apn.style.display !== 'none' && apn.innerHTML) return false;   /* 소식 창 먼저 */
  var x = mrp145Pick(); MRP145.done = true; if (!x) return true;
  var w = document.createElement('div'); w.id = 'mrp145'; w.className = 'mrp145-wrap'; w.innerHTML = mrp145Html(x);
  w.addEventListener('click', function(e){ if (e.target === w) mrp145Close(); });
  document.body.appendChild(w);
  return true;
}
try { document.addEventListener('keydown', function(e){ if (e.key === 'Escape') mrp145Close(); }); } catch(e){}
(function tick(){
  if (MRP145.done || MRP145.tries++ > 180) return;
  var ok = false; try { ok = !!(P && P.st && P.code && !P.loading && P.tab !== 'mrep'); } catch(e){}
  if (ok && MRP145.tries > 2 && mrp145Show()) return;
  setTimeout(tick, 1000);
})();
/* 보고서 화면 맨 위에도 같은 안내 */
if (typeof vMrep === 'function') vMrep = (function(orig){ return function(){
  var h = orig.apply(this, arguments);
  try {
    var n = mrp145MfNote(p39Get(P39.ym)); if (!n) return h;
    var j = h.indexOf('</div>'); if (j > 0) h = h.slice(0, j + 6) + n + h.slice(j + 6);
  } catch(e){}
  return h;
}; })(vMrep);
