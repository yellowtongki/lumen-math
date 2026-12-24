/* ═══════════════════════════════════════════════════════════════════
 * v19-228: 💳 수강료 기준 = 결제선생 (원장 2026-12-24 「결제선생을 기준으로 한다」)
 *  ① 학생별 수강료 = 결제선생에서 가장 최근에 보낸 정규 청구서 금액(ps8Last). 특강·방학·교재비는 빼고, 파기(안 낸) 청구서도 뺀다.
 *     학년대 기본·형제 할인·학생별 예외는 더 쓰지 않는다(할인은 청구 금액에 이미 들어 있다). 45일 넘게 청구가 없으면 0원.
 *  ② 점검 «금액 다름» → «금액 바뀜»: 그달 마지막 정규 청구서가 바로 앞 정규 청구서와 다를 때. 참고용이라 점검 건수에는 안 넣는다.
 *  ③ «⚙ 수강료 규칙» 칸 → «⚙ 학생별 수강료»: 적는 칸 없이 보기만.
 *  ※ 저장하는 것 없음. 문자열 연결로만.
 * ═══════════════════════════════════════════════════════════════════ */
var PS8 = { DAYS: 45, src: null, map: null };
/* 학생 키 → 정규 청구서(보낸 순서) */
function ps8Map(){
  var items = (PAY.bills && PAY.bills.items) || null; if (!items) return {};
  if (PS8.src === items && PS8.n === students.length) return PS8.map;
  var m = {};
  items.forEach(function(b){
    if (!b || !b.billedAt || !(Number(b.amount) > 0) || (b.destroyedAt && !b.paidAt) || b.approvalState === 'CANCEL') return;
    if (ps7Kind(b) !== 'reg' || /교재|책값/.test(String(b.reason || ''))) return;
    var st = payFindStudent(b.name, b.phone4); if (!st) return;
    var k = payStuKey(st); (m[k] = m[k] || []).push(b);
  });
  Object.keys(m).forEach(function(k){ m[k].sort(function(a, b){ return Date.parse(a.billedAt) - Date.parse(b.billedAt); }); });
  PS8.src = items; PS8.n = students.length; PS8.map = m; return m;
}
function ps8Last(st){ var a = ps8Map()[payStuKey(st)] || [], b = a[a.length - 1]; return (b && Date.now() - Date.parse(b.billedAt) <= PS8.DAYS * 86400000) ? b : null; }
finRuleAmount = function(st){ var b = st ? ps8Last(st) : null; return b ? Number(b.amount) || 0 : 0; };
window.finRuleAmount = finRuleAmount;
function ps8Count(){ return activeStudents().filter(function(s){ return finRuleAmount(s) > 0; }).length; }
/* 그달에 금액이 바뀐 학생 */
function ps8Changed(ym){
  var m = ps8Map(), out = [];
  paySortedStudents().forEach(function(st){
    var a = m[payStuKey(st)] || [], i = -1; a.forEach(function(b, j){ if (payYmOf(b.billedAt) === ym) i = j; });
    if (i > 0 && Number(a[i].amount) !== Number(a[i - 1].amount)) out.push({ st: st, want: Number(a[i - 1].amount), billed: Number(a[i].amount) });
  });
  return out;
}
finChecks = (function(o){ return function(ym){ var c = o.apply(this, arguments); c.total -= c.diff.length; c.diff = ps8Changed(ym); return c; }; })(finChecks);
window.finChecks = finChecks;
payPanelRule = function(){
  var list = paySortedStudents(), th = '<th style="padding:8px 11px', td = '<td style="padding:7px 11px;';
  var h = '<div style="font-size:14px;font-weight:900;color:#0d2240;margin-bottom:4px">⚙ 학생별 수강료 <span style="font-size:11.5px;font-weight:700;color:#94a3b8">결제선생 기준</span></div>'
    + '<div style="font-size:12px;color:#64748b;font-weight:700;line-height:1.7;margin-bottom:9px">결제선생에서 <b>가장 최근에 보낸 정규 청구서</b> 금액입니다(특강·교재비는 뺌). 형제 할인도 청구 금액에 이미 들어 있습니다. 금액은 결제선생에서 고쳐 보내신 뒤 「💳 결제선생 자료 가져오기」를 누르면 바뀝니다.</div>'
    + '<div id="fin-rule-total" style="background:#fff;border:1px solid #e6eaf1;border-radius:13px;padding:12px 14px;font-size:13px;font-weight:900;color:#0d2240">' + ps8Count() + '명 합계 = ' + Number(finRuleTotal()).toLocaleString() + '원'
    + ' <span style="font-size:11px;font-weight:700;color:#94a3b8">(최근 ' + PS8.DAYS + '일 안에 보낸 청구서가 있는 학생만)</span></div>'
    + '<div style="margin-top:12px;background:#fff;border:1px solid #e6eaf1;border-radius:13px;overflow:auto"><table id="fin-rule-list" style="width:100%;border-collapse:collapse;font-size:12.5px"><thead><tr style="background:#f8fafc;color:#64748b;font-size:11px;font-weight:800;text-align:left">'
    + th + '">학생</th>' + th + '">최근 정규 청구서</th>' + th + ';text-align:right">수강료</th></tr></thead><tbody>';
  list.forEach(function(s){
    var b = ps8Last(s);
    h += '<tr class="fin-rule-row" style="border-top:1px solid #eef2f7">' + td + 'font-weight:800;color:#0d2240">' + esc2(s.name || '') + ' <span style="font-size:10.5px;color:#94a3b8;font-weight:700">' + esc2(s.group || '-') + ' · ' + esc2(s.grade || '-') + '</span></td>'
      + td + 'color:#64748b;font-weight:700">' + (b ? (esc2(payDayLabel(b.billedAt)) + ' · ' + esc2(b.reason || '')) : '<span style="color:#b45309">최근 청구서 없음</span>') + '</td>'
      + td + 'text-align:right;font-weight:800;color:#0d2240">' + (b ? (Number(b.amount).toLocaleString() + '원') : '—') + '</td></tr>';
  });
  return h + '</tbody></table></div>';
};
/* 시뮬레이션의 «한 명» = 그 학년대가 지금 내는 평균(천 원 단위) · 아무도 없으면 옛 기본 금액 */
function ps8BandAvg(band){
  var a = activeStudents().filter(function(s){ return finGradeBand(s.grade) === band; }).map(finRuleAmount).filter(function(x){ return x > 0; });
  return a.length ? Math.round(a.reduce(function(s, x){ return s + x; }, 0) / a.length / 1000) * 1000 : (Number((finRule().base || {})[band]) || 0);
}
