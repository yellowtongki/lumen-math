/* ═══════════════════════════════════════════════════════════════════
 * v19-227: 💳 수강료 고침 (원장 2026-12-24 「모두 고쳐서 올리기 · 미납 표시, 7·8월 기록 보존, 문구와 시각」)
 *  ① 미납: 파기된 청구서를 «다음 달에» 다시 보낸 것도 알아본다 — 같은 학생·같은 금액을 14일 안에 다시 보냈으면 재발송(ps7Fold).
 *     특강 청구서와 정규 수강료는 서로의 재발송으로 치지 않는다(ps7Kind · payData 의 짝짓기에도 build_app 이 끼움).
 *  ② 보존: 즐겨찾기는 최근 4개월만 보낸다 → 그보다 앞 달은 서버에 있던 것을 남기고 합친다(ps7Merge). 못 읽으면 저장하지 않는다.
 *     청구 합계에서 파기·취소 청구서를 뺀다(paySummary 가 재발송 안 된 파기를 따로 얹으므로 두 번 세던 것).
 *  ③ 시각: 서버의 시각은 표준시(Z) → 읽을 때 한국시로 바꾼다(ps7Kst). 매달 1일 아침 9시 전 결제가 전달로 가던 것도 고쳐짐.
 *  ④ 문구 «새벽 04:40 자동 수집» → 지금 방식(build_app.py >=227).
 *  ※ 문자열 연결로만. 저장 자료는 표준시 그대로 둔다.
 * ═══════════════════════════════════════════════════════════════════ */
var PS7 = { DAYS: 14, KEYS: ['pay_payments', 'pay_bills', 'pay_monthly', 'pay_students'] };
function ps7KstStr(v){
  if (typeof v !== 'string' || !/^\d{4}-\d\d-\d\dT.*Z$/.test(v)) return v;
  var t = Date.parse(v); return isNaN(t) ? v : new Date(t + 9 * 3600000).toISOString().replace('Z', '+09:00');
}
function ps7Kst(o){
  if (!o || typeof o !== 'object') return o || null;
  var r = Object.assign({}, o); if (r.updated) r.updated = ps7KstStr(r.updated);
  if (Array.isArray(r.items)) r.items = r.items.map(function(x){ if (!x) return x; var y = Object.assign({}, x);
    ['approvedAt', 'cancelledAt', 'billedAt', 'paidAt', 'destroyedAt'].forEach(function(k){ if (y[k]) y[k] = ps7KstStr(y[k]); }); return y; });
  return r;
}
function ps7Ym(v){ return String(ps7KstStr(v) || '').slice(0, 7); }
function ps7Kind(b){ return /특강|방학/.test(String((b && b.reason) || '')) ? 'sp' : 'reg'; }
/* 다시 보낸 파기 청구서 고르기 — 뒤에 보낸 것이 또 파기됐으면 그 마지막 것만 남는다 */
function ps7Fold(bills){
  var out = [], who = function(b){ return String(b.name || '').trim() + '#' + String(b.phone4 || ''); };
  (bills || []).forEach(function(d){
    if (!d || !d.destroyedAt || d.paidAt) return;
    var t = Date.parse(d.billedAt);
    if ((bills || []).some(function(b){ if (!b || b === d || who(b) !== who(d) || Number(b.amount) !== Number(d.amount) || ps7Kind(b) !== ps7Kind(d)) return false;
      var gap = Date.parse(b.billedAt) - t; return gap > 0 && gap <= PS7.DAYS * 86400000; })) out.push(d);
  });
  return out;
}
payData = (function(o){ return function(ym){
  var src = PAY.bills, all = (src && src.items) || [], fold = ps7Fold(all); if (!fold.length) return o.apply(this, arguments);
  PAY.bills = Object.assign({}, src, { items: all.filter(function(b){ return fold.indexOf(b) < 0; }) });
  try { var r = o.apply(this, arguments); r.resent = (Number(r.resent) || 0) + fold.filter(function(b){ return payYmOf(b.billedAt) === ym; }).length; return r; }
  finally { PAY.bills = src; }
}; })(payData);
/* 새로 온 자료(p) + 서버에 있던 자료(old) → 저장할 자료 */
function ps7Merge(old, p){
  old = old || {}; var cut = ps7Ym(p.pay_payments.from); if (!/^\d{4}-\d\d$/.test(cut)) throw new Error('자료의 기간을 읽지 못했어요');
  var keep = function(k, f){ return (((old[k] || {}).items) || []).filter(function(x){ var m = x && ps7Ym(f(x)); return m && m < cut; }); };
  var oldP = keep('pay_payments', function(x){ return x.approvedAt || x.cancelledAt; }), oldB = keep('pay_bills', function(x){ return x.billedAt; });
  var newB = (p.pay_bills.items || []), by = {}, was = (old.pay_monthly || {}).byMonth || {}, now = p.pay_monthly.byMonth;
  Object.keys(was).forEach(function(m){ if (m < cut) by[m] = was[m]; });
  Object.keys(now).forEach(function(m){
    var live = newB.filter(function(b){ return ps7Ym(b.billedAt) === m && (b.paidAt || !b.destroyedAt) && b.approvalState !== 'CANCEL'; });
    var sum = function(a){ return a.reduce(function(s, b){ return s + (Number(b.amount) || 0); }, 0); }, amt = sum(live), x = Object.assign({}, now[m]);
    x.billed = { count: live.length, amount: amt };
    x.paid = Object.assign({}, x.paid, { pct: amt ? Math.min(100, Math.round(sum(live.filter(function(b){ return b.paidAt; })) / amt * 1000) / 10) : 0 });
    by[m] = x;
  });
  var from = function(k, had){ return had.length && (old[k] || {}).from ? old[k].from : p[k].from; };
  return {
    pay_payments: Object.assign({}, p.pay_payments, { from: from('pay_payments', oldP), items: (p.pay_payments.items || []).concat(oldP) }),
    pay_bills: Object.assign({}, p.pay_bills, { from: from('pay_bills', oldB), items: newB.concat(oldB) }),
    pay_monthly: Object.assign({}, p.pay_monthly, { byMonth: by }),
    pay_students: Object.assign({}, p.pay_students, { byName: Object.assign({}, (old.pay_students || {}).byName || {}, p.pay_students.byName || {}) })
  };
}
ps5Save = (function(o){ return async function(msg){
  var p = msg && msg.payload;
  if (!p || !PS7.KEYS.every(function(k){ return p[k] && typeof p[k] === 'object'; }) || !Array.isArray(p.pay_payments.items) || !Array.isArray(p.pay_bills.items) || !p.pay_monthly.byMonth) return o.apply(this, arguments);
  var sb = getSupaClient(); if (!sb) throw new Error('서버에 연결하지 못했어요 — 앱을 새로 고친 뒤 다시 해 주세요');
  var r = await sb.from('lumen_store').select('key,value').in('key', PS7.KEYS), old = {};
  if (!r || r.error || !Array.isArray(r.data)) throw new Error('지난 기록을 읽지 못해 저장하지 않았어요 — 잠시 뒤 다시 해 주세요');
  r.data.forEach(function(x){ var v = x.value; if (typeof v === 'string') v = JSON.parse(v); old[x.key] = v; });
  if (!old.pay_payments && PAY.pays) throw new Error('지난 기록을 읽지 못해 저장하지 않았어요 — 앱에 다시 로그인해 주세요');
  return o.call(this, Object.assign({}, msg, { payload: ps7Merge(old, p) }));
}; })(ps5Save);
/* 지난달에 보낸 청구서를 이달에 내면 수납이 청구보다 많아질 수 있다 — 수납률은 100%까지만 */
paySummary = (function(o){ return function(){ var s = o.apply(this, arguments); if (s && s.paid && s.paid.pct > 100) s.paid.pct = 100; return s; }; })(paySummary);
window.paySummary = paySummary;
