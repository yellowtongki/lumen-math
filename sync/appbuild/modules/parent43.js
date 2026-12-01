/* ═══════════════════════════════════════════════════════════════════
 * v1-43: 📓 플래너 기록 화면에 «이번 달 플래너 점수»(매일 · 주간 · 숙제) + 날짜별 숙제 점수 + 바뀐 규칙
 *   원장 2026-12-01 「등수는 빼고 추천대로 만들어」 — 학원앱 v19-206 · 학생앱 v2-165 와 같은 계산.
 *   매일 = 등록부 lumen_planner · 주간 = student_planner_<코드>.weekly(그 주 일요일이 든 달) · 숙제 = 등록부 lumen_hw(선생님 확정값)
 *   회당 만점 = 반 수업 요일이 2일이면 18, 아니면 12 (요일표가 없으면 T3 만 18) · 한 달 144 상한 · 12월 전 달은 안 그림 · 등수 없음
 * ═══════════════════════════════════════════════════════════════════ */
var P43 = { FROM: '2026-12', MAX: 144, FREE: 300 };
function p43Per(){
  var g = String((P.st && P.st.group) || '').trim(), d = (P.gdays && P.gdays[g]) || null;
  if (d && d.length) return d.length <= 2 ? 18 : 12;
  return g === 'T3' ? 18 : 12;
}
function p43Norm(v){
  if (!v) return null;
  if (typeof v === 'string') return v === 'done' ? { p: 100, c: 100, w: 100 } : (v === 'weak' ? { p: 0, c: 0, w: 0 } : null);
  return { p: Number(v.p) || 0, c: Number(v.c) || 0, w: Number(v.w) || 0 };
}
function p43Add(iso, n){ var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function p43Planner(plYm){
  var ym = String(plYm || '').replace('.', '-'); if (ym < P43.FROM || !P.st) return '';
  var st = P.st, per = p43Per(), daily = 0, weekly = 0, hw = 0, rows = [];
  var pl = st.lumen_planner || {}, pre = ym.replace('-', '.') + '.';
  Object.keys(pl).forEach(function(k){ if (k.indexOf(pre) === 0) daily += Number(pl[k]) || 0; });
  var wk = (P.spl && P.spl.weekly) || {};
  Object.keys(wk).forEach(function(W){ if (p43Add(W, 6).slice(0, 7) === ym) weekly += Number((wk[W] || {}).t) || 0; });
  var h0 = st.lumen_hw || {};
  Object.keys(h0).sort().forEach(function(iso){
    if (iso.slice(0, 7) !== ym) return; var n = p43Norm(h0[iso]); if (!n) return;
    var pt = Math.round(per * (n.p + n.c + n.w) / 300); hw += pt; rows.push({ d: iso, n: n, pt: pt });
  });
  if (hw > P43.MAX) hw = P43.MAX;
  rows.reverse();
  var total = daily + weekly + hw, dn = ['일', '월', '화', '수', '목', '금', '토'];
  var h = '<div class="p43">';
  h += '<div class="p43sum"><div class="l">' + (+ym.slice(5)) + '월 플래너 점수</div><div class="b">' + total + '<small>점</small></div>'
    + '<div class="chips"><span>매일 <b>' + daily + '</b></span><span>주간 <b>' + weekly + '</b></span><span class="hw">숙제 <b>' + hw + '</b></span></div>'
    + '<div class="free">' + (total >= P43.FREE ? '🎁 무료 플래너 기준 ' + P43.FREE + '점을 넘었어요' : '🎁 무료 플래너 기준 ' + P43.FREE + '점까지 ' + (P43.FREE - total) + '점') + '</div></div>';
  h += '<div class="p43card"><div class="t">📚 숙제 점수 <small>' + hw + '점 / ' + P43.MAX + '</small></div>';
  if (!rows.length) h += '<div class="emp">이번 달에 선생님이 확인한 숙제가 아직 없어요</div>';
  rows.forEach(function(r){
    var dt = new Date(r.d + 'T00:00:00Z');
    h += '<div class="r"><div class="dt">' + (+r.d.slice(5, 7)) + '/' + (+r.d.slice(8, 10)) + ' ' + dn[dt.getUTCDay()] + '</div><div class="st">풀이 ' + r.n.p + ' · 채점 ' + r.n.c + ' · 오답 ' + r.n.w + '</div><div class="pt">+' + r.pt + '</div></div>';
  });
  h += '</div>';
  h += '<div class="p43note"><b>12월부터 플래너 점수에 숙제 점수가 들어갑니다.</b><br>수업마다 숙제를 얼마나 해왔는지(풀이 · 채점 · 오답)를 선생님이 확인하면 한 번에 최대 ' + per + '점, 한 달 최대 ' + P43.MAX + '점이 더해집니다. 숙제 양이 아니라 <b>받은 숙제를 해온 비율</b>로 봅니다.</div>';
  return h + '</div>';
}
