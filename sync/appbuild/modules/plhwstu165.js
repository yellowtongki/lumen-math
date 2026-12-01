/* ═══════════════════════════════════════════════════════════════════
 * v2-165: 📚 숙제 점수 — 플래너 랭킹에 더하기 (원장 결정 2026-12-01 「144점 합산」 · 학원앱 v19-206 과 짝)
 *   랭킹 줄(planner_ranking_<달>.ranking[])의 hw · hwN · hwPer 를 읽어 보여 준다(계산은 학원앱).
 *   내 날짜별 숙제 점수 = hw_teach_<코드>.byDate(선생님 확인값) × 회당 만점 — 학원앱 phwCellPt 와 같은 식.
 *   냈지만 선생님 확인 전인 날 = hw_self_<코드>.byDate[날짜].sub 가 있고 hw_teach 에 없는 날 → 「선생님 확인 전」(0점).
 *   12월 전 달에는 아무것도 안 보인다. ES5 · 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var PHS = { FROM: '2026-12', MAX: 144, FREE: 300, FREE_OLD: 200 };
function phsOn(ym){ return String(ym || '') >= PHS.FROM; }
function phsEsc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function phsMyCode(){ return (window.studentInfo && studentInfo.lumen_rec_code) ? String(studentInfo.lumen_rec_code) : ''; }
/* 회당 만점 — 랭킹 줄 값이 먼저, 없으면 내 반 수업 요일(2일이면 18, 아니면 12) */
function phsPer(row){
  if (row && typeof row.hwPer === 'number' && row.hwPer > 0) return row.hwPer;
  var d = null; try { d = (typeof hwDays === 'function') ? hwDays() : null; } catch(e){}
  return (d && d.length && d.length <= 2) ? 18 : 12;
}
function phsCellPt(v, per){ return Math.round(per * ((Number(v.p) || 0) + (Number(v.c) || 0) + (Number(v.w) || 0)) / 300); }
/* 랭킹 줄 아래 작은 나눔 글 */
function phsSplit(r){
  if (!r || typeof r.hw !== 'number') return '';
  return '<div class="phs-split">매일 ' + (Number(r.daily) || 0) + ' · 주간 ' + (Number(r.weekly) || 0) + ' · <b>숙제 ' + r.hw + '</b></div>';
}
/* 바뀐 규칙 — 플래너 제출 화면 · 점수 화면 두 곳에서 같은 글 */
function phsRuleHtml(){
  return '<ol class="phs-rule">'
    + '<li><b>랭킹 점수 = 매일 플래너 + 주간 점수 + 숙제 점수</b> (숙제 점수가 새로 생겼어요)</li>'
    + '<li>수업마다 <b>숙제 체크를 내고 선생님이 확인</b>하면 숙제 점수가 들어와요. 풀이 · 채점 · 오답을 다 하면 만점이에요.</li>'
    + '<li>한 번에 최대 12점(주 2번 오는 반은 18점) · 한 달 최대 ' + PHS.MAX + '점</li>'
    + '<li>숙제 체크를 안 냈거나 선생님 확인 전이면 <b>0점</b>이에요.</li>'
    + '<li>무료 플래너 기준이 ' + PHS.FREE_OLD + '점에서 <b>' + PHS.FREE + '점</b>으로 바뀌어요.</li>'
    + '</ol>';
}
function phsMyRow(rankData){
  var rows = (rankData && rankData.ranking) || [], c = phsMyCode();
  var myId = (window.plannerData && plannerData.studentId != null) ? plannerData.studentId : (window.studentInfo ? studentInfo.id : null);
  for (var i = 0; i < rows.length; i++){ var r = rows[i]; if ((r.code && c && String(r.code) === c) || (myId != null && r.id === myId)) return r; }
  return null;
}
/* 점수 화면: 랭킹을 받은 뒤 — 큰 숫자·나눔 글 고치고 📚 숙제 점수 카드 · 바뀐 규칙 카드 */
window.phsAfter = function(ym, rankData, my){
  try {
    if (!phsOn(ym)) return;
    var row = phsMyRow(rankData), per = phsPer(row);
    var paint = function(){
      var teach = (window.HW && HW.teach && HW.teach.byDate) || {}, self = (window.HW && HW.self && HW.self.byDate) || {};
      var rows = [], sum = 0;
      Object.keys(teach).forEach(function(d){ if (d.slice(0, 7) !== ym || !teach[d]) return; var pt = phsCellPt(teach[d], per); sum += pt; rows.push({ d: d, v: teach[d], pt: pt }); });
      Object.keys(self).forEach(function(d){ if (d.slice(0, 7) !== ym || teach[d] || !self[d] || !self[d].sub) return; rows.push({ d: d, wait: 1 }); });
      rows.sort(function(a, b){ return a.d < b.d ? 1 : -1; });
      if (sum > PHS.MAX) sum = PHS.MAX;
      var hw = (row && typeof row.hw === 'number') ? row.hw : sum;   /* 랭킹 줄 값 = 랭킹 숫자 */
      var total = (Number(my && my.daily) || 0) + (Number(my && my.weekly) || 0) + hw;
      var big = document.getElementById('ps-sum-big'); if (big) big.innerHTML = total + '<span class="unit">점</span>';
      var sp = document.getElementById('ps-sum-split'); if (sp) sp.textContent = '매일 ' + (Number(my && my.daily) || 0) + ' + 주간 ' + (Number(my && my.weekly) || 0) + ' + 숙제 ' + hw;
      var old = document.getElementById('phs-card'); if (old && old.parentNode) old.parentNode.removeChild(old);
      var dn = ['일', '월', '화', '수', '목', '금', '토'];
      var h = '<div id="phs-card"><div class="ps-rank-card"><div class="ps-rank-title">📚 숙제 점수 <span class="phs-new">새로</span><span class="phs-sum">' + hw + '점 / ' + PHS.MAX + '</span></div>';
      h += '<div class="phs-free">' + (total >= PHS.FREE ? '🎁 무료 플래너 기준 ' + PHS.FREE + '점을 넘었어요!' : '🎁 무료 플래너까지 ' + (PHS.FREE - total) + '점 남았어요 (기준 ' + PHS.FREE + '점)') + '</div>';
      if (!rows.length) h += '<div class="phs-empty">아직 선생님이 확인한 숙제가 없어요.<br>수업 날 숙제 체크를 내면 여기에 점수가 쌓여요.</div>';
      rows.forEach(function(x){
        var dt = new Date(x.d + 'T00:00:00Z'), lab = (+x.d.slice(5, 7)) + '/' + (+x.d.slice(8, 10)) + ' ' + dn[dt.getUTCDay()];
        if (x.wait) h += '<div class="phs-row"><div class="dt">' + lab + '</div><div class="st">숙제 체크를 냈어요</div><div class="wait">선생님 확인 전</div></div>';
        else h += '<div class="phs-row"><div class="dt">' + lab + '</div><div class="st">풀이 ' + (Number(x.v.p) || 0) + ' · 채점 ' + (Number(x.v.c) || 0) + ' · 오답 ' + (Number(x.v.w) || 0) + '</div><div class="pt">+' + x.pt + '</div></div>';
      });
      h += '<div class="phs-tip">선생님이 확인하면 한 번에 최대 ' + (Math.round(per * 10) / 10) + '점이 들어와요.</div></div>';
      h += '<div class="ps-rank-card"><div class="ps-rank-title">📢 12월부터 바뀐 규칙</div>' + phsRuleHtml() + '</div></div>';
      var anchor = document.getElementById('ps-rank-container');
      if (anchor) anchor.insertAdjacentHTML('afterend', h);
    };
    paint();
    if (typeof hwLoad === 'function' && !(window.HW && HW.loaded)){ var p = hwLoad(); if (p && p.then) p.then(paint, function(){}); }
  } catch(e){}
};
/* 플래너 제출 화면 안내 — 「바뀐 규칙 보기」 펼침 */
window.phsNoteToggle = function(){
  var b = document.getElementById('phs-note-rule'); if (!b) return;
  if (!b.innerHTML) b.innerHTML = phsRuleHtml();
  b.hidden = !b.hidden;
  var t = document.getElementById('phs-note-btn'); if (t) t.textContent = b.hidden ? '바뀐 규칙 보기 ▾' : '접기 ▴';
};
