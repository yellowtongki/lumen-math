/* ═══════════════════════════════════════════════════════════════════
 * 💳 결제선생 v4 자료 → 학원앱 수강료 모양 (원장 2026-12-01 「반자동: 학원앱에서 누르면 결제선생 로그인 → 그때 자료 수집」)
 * ═══════════════════════════════════════════════════════════════════
 * 결제선생이 10월 말 내부 주소를 바꾸고(manager-api.payssam.kr → gateway.payssam.kr/manager/api) 로그인에 휴대폰 보안문자를 넣어
 * 새벽 자동 수집(sync/payssam_collector.js)이 멈췄다. 이제는 «원장님이 로그인한 결제선생 화면»에서 즐겨찾기
 * «루멘 수납 보내기»(docs/payssam_send.html)를 누르면, 그 화면의 열쇠로 아래 두 목록을 읽어 이 파일의 transform 으로
 * 학원앱이 원래 쓰던 모양(docs/payssam_contract.md §1: pay_payments · pay_bills · pay_monthly · pay_students)으로 바꾼다.
 *
 *   결제 목록  POST https://gateway.payssam.kr/manager/api/v4/payments/list
 *     {merchantCode, paymentSearchStatus:'ALL', billSearchType:'ALL', paymentSearchType:'ALL', billSearchStatus:'ALL',
 *      taxType:'ALL', search:'', approvedFrom:'YYYY-MM-DD', approvedTo:'YYYY-MM-DD', rowNumber, currentPage}
 *     → {info:[{paymentId, billId, paymentSearchStatus, approvedAt, canceledAt, billTotalAmount, paymentTotalAmount,
 *              paymentSearchType, acquirerName, issuerName, customerName, customerPhone, hissamStudentSeq,
 *              hissamStudentName, billingReason, supplyAmount, vatAmount, …}], pageInfo:{totalCount,currentPage,totalPage}}
 *   등록 청구서 POST https://gateway.payssam.kr/manager/api/bill/management/v2/bills
 *     {keyword, merchantCode, orderType:'REGISTER_DATE_DESCENDING'}
 *     → {info:[{seq, customerName, customerPhone, amount, reason, registerDatetime, studentSeq, studentUseFlag}]}
 *
 * «미납»: 결제선생 새 화면에서 «보낸 청구서»별 납부 여부 목록은 아직 못 찾았다. 그래서 등록 청구서(학생마다 매달 청구하는 것)를
 *   달마다 한 장 «청구됨»으로 보고, 그 달에 같은 학생(학생번호 · 없으면 이름)의 취소 안 된 결제가 있으면 «납부»로 맞춘다.
 *   등록일 이전 달 · 사용 안 함(studentUseFlag false) 학생은 넣지 않는다. 이번 달은 1일부터 «청구됨».
 * 2026-12-24: «보낸 청구서» 목록을 찾았다 — POST …/manager/api/v4/bills/list
 *     {merchantCode, billSearchStatus:'ALL', createdFrom, createdTo, search:'', taxType:'ALL', rowNumber:100, currentPage}
 *     → {info:[{billId, billSearchStatus:'PAID|UNPAID|DESTROYED|…', billSentAt, latestApprovedAt, billDestroyedAt, billTotalAmount,
 *              hissamStudentName, hissamStudentSeq, billingReason, resendCount, latestPayment, …}], pageInfo}
 *   이 목록(billRows)을 주면 청구·미납·파기는 추정이 아니라 실제 값이다. 위 «등록 청구서 × 달» 추정은 목록이 없을 때만 쓴다.
 *   ⚠ 결제선생은 요청이 틀려도 HTTP 200 에 code '9999' 를 준다 — 부르는 쪽은 code '0000' 인지 꼭 본다.
 * 브라우저(즐겨찾기)와 Node(검사 sync/test_payssam_v4.js) 둘 다에서 돈다. 개인정보는 전화 뒤 4자리만 남긴다.
 * ═══════════════════════════════════════════════════════════════════ */
(function (root) {
  'use strict';
  function phone4(v) { var d = String(v == null ? '' : v).replace(/\D/g, ''); return d.length >= 4 ? d.slice(-4) : ''; }
  function num(v) { if (v == null || v === '') return 0; var n = Number(String(v).replace(/[^0-9.-]/g, '')); return isFinite(n) ? n : 0; }
  /* 결제선생 시각: 숫자(ms·초) · 'YYYY-MM-DD HH:mm:ss'(한국 시각) · ISO → ISO */
  function toIso(v) {
    if (v == null || v === '' || v === 0) return null;
    if (typeof v === 'number' || /^\d{9,}$/.test(String(v))) { var ms = Number(v); if (ms < 1e12) ms *= 1000; var d0 = new Date(ms); return isNaN(d0.getTime()) ? null : d0.toISOString(); }
    var s = String(v).trim(), m = s.match(/^(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
    if (m) { var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - 9 * 3600000; return new Date(t).toISOString(); }
    var d = new Date(s); return isNaN(d.getTime()) ? null : d.toISOString();
  }
  function monthOf(iso) { if (!iso) return null; var d = new Date(iso); if (isNaN(d.getTime())) return null; return new Date(d.getTime() + 9 * 3600000).toISOString().slice(0, 7); }
  function round1(n) { return Math.round(n * 10) / 10; }
  function monthsBack(nowIso, n) { var k = new Date(new Date(nowIso).getTime() + 9 * 3600000), y = k.getUTCFullYear(), mo = k.getUTCMonth(), out = [];
    for (var i = n - 1; i >= 0; i--) { var d = new Date(Date.UTC(y, mo - i, 1)); out.push(d.toISOString().slice(0, 7)); } return out; }
  function firstOfMonthIso(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1, 3)).toISOString(); }   /* 그 달 1일 낮 12시(KST) — 학원앱은 ISO 앞 7자리로 달을 나눈다 */

  function parsePayments(rows) {
    return (rows || []).map(function (r) {
      var cancelled = !!r.canceledAt || /CANCEL|취소/i.test(String(r.paymentSearchStatus || ''));
      return {
        txID: r.paymentId == null ? null : String(r.paymentId),
        billId: r.billId == null ? null : String(r.billId),
        name: String(r.hissamStudentName || r.customerName || '').trim(),
        payer: String(r.customerName || '').trim(),
        phone4: phone4(r.hissamStudentPhoneNumber || r.customerPhone),
        amount: num(r.paymentTotalAmount != null ? r.paymentTotalAmount : r.billPaidAmount),
        approvedAt: toIso(r.approvedAt),
        cancelledAt: cancelled ? (toIso(r.canceledAt) || toIso(r.approvedAt)) : null,
        state: r.paymentSearchStatus == null ? null : String(r.paymentSearchStatus),
        approvalState: cancelled ? 'CANCEL' : 'APPROVAL',
        monthly: num(r.installmentMonth),
        reason: String(r.billingReason || ''),
        payType: r.paymentSearchType == null ? null : String(r.paymentSearchType),
        ledger: String(r.acquirerName || r.issuerName || '') || null,
        studentSeq: r.hissamStudentSeq == null ? null : r.hissamStudentSeq,
        supply: num(r.supplyAmount),
        tax: num(r.vatAmount),
        src: 'v4',
      };
    });
  }
  /* 등록 청구서 × 달 → 청구 줄 (그 달 결제와 맞춰 납부 여부) */
  function buildBills(regRows, payments, months, nowIso) {
    var used = {}, out = [];
    (regRows || []).forEach(function (b) {
      if (b.studentUseFlag === false || String(b.studentUseFlag) === 'false') return;
      var regM = monthOf(toIso(b.registerDatetime)) || months[0], name = String(b.customerName || '').trim(), seq = b.studentSeq == null ? null : b.studentSeq;
      months.forEach(function (ym) {
        if (ym < regM) return;
        var billedAt = firstOfMonthIso(ym); if (billedAt > nowIso) return;
        var hit = null;
        payments.forEach(function (p) {
          if (hit || p.cancelledAt || used[p.txID] || monthOf(p.approvedAt) !== ym) return;
          var same = (seq != null && p.studentSeq != null) ? String(seq) === String(p.studentSeq) : (p.name === name || p.payer === name);
          if (same) hit = p;
        });
        if (hit) used[hit.txID] = 1;
        out.push({ billId: 'reg' + b.seq + '-' + ym, txID: hit ? hit.txID : null, name: name, phone4: phone4(b.customerPhone), amount: num(b.amount),
          billedAt: billedAt, paidAt: hit ? hit.approvedAt : null, state: 'SENT', approvalState: hit ? 'APPROVAL' : null,
          reason: String(b.reason || ''), payType: hit ? hit.payType : null, studentSeq: seq, resendCount: 0, destroyedAt: null, src: 'reg' });
      });
    });
    return out;
  }
  /* 보낸 청구서 목록 → 청구 줄 (실제 값). 다 낸 청구서는 txID = billId 로 두고, 그 청구서의 결제도 같은 txID 로 맞춰
   * 학원앱이 «같은 결제»를 한 번만 세게 한다(나눠서 결제는 결제가 여러 줄). 일부만 낸 청구서는 미납으로 두고 낸 결제는 따로 센다. */
  function buildSentBills(billRows, payments) {
    var full = {}, out = (billRows || []).map(function (b) {
      var st = String(b.billSearchStatus || ''), id = String(b.billId), cancelled = /CANCEL/i.test(st);
      var destroyed = !!b.billDestroyedAt || /DESTROY/i.test(st), paidAt = st === 'PAID' ? toIso(b.latestApprovedAt) : null, lp = b.latestPayment || {};
      if (paidAt) full[id] = 1;
      return { billId: id, txID: paidAt ? id : null, name: String(b.hissamStudentName || b.customerName || '').trim(), phone4: phone4(b.hissamStudentPhoneNumber || b.customerPhone),
        amount: num(b.billTotalAmount), billedAt: toIso(b.billSentAt), paidAt: paidAt, state: st, approvalState: paidAt ? 'APPROVAL' : (cancelled ? 'CANCEL' : null),
        reason: String(b.billingReason || ''), payType: paidAt && lp.paymentSearchType ? String(lp.paymentSearchType) : null,
        studentSeq: b.hissamStudentSeq == null ? null : b.hissamStudentSeq, resendCount: num(b.resendCount),
        destroyedAt: (destroyed || cancelled) ? (toIso(b.billDestroyedAt) || toIso(lp.canceledAt) || toIso(b.billSentAt)) : null   /* 취소도 파기처럼 «다시 보내야 함»(옛 수집기와 같음) */, src: 'sent' };
    }).filter(function (b) { return b.billedAt; });
    payments.forEach(function (p) { if (!p.cancelledAt && p.billId && full[p.billId]) p.txID = p.billId; });
    return out;
  }
  function buildMonthly(payments, bills, months) {
    var byMonth = {};
    months.forEach(function (m) {
      var mb = bills.filter(function (b) { return monthOf(b.billedAt) === m; }), mp = payments.filter(function (p) { return monthOf(p.approvedAt || p.cancelledAt) === m; });
      var sum = function (a) { return a.reduce(function (s, x) { return s + num(x.amount); }, 0); };
      var paidB = mb.filter(function (b) { return b.paidAt; }), deadB = mb.filter(function (b) { return b.destroyedAt && !b.paidAt && b.approvalState !== 'CANCEL'; });
      var unpaidB = mb.filter(function (b) { return !b.paidAt && !b.destroyedAt && b.approvalState !== 'CANCEL'; });
      var okP = mp.filter(function (p) { return !p.cancelledAt; }), cxP = mp.filter(function (p) { return p.cancelledAt; });
      var liveB = mb.filter(function (b) { return (b.paidAt || !b.destroyedAt) && b.approvalState !== 'CANCEL'; });   /* 파기·취소는 청구 합계에서 뺀다 — 학원앱이 «재발송 안 된 파기»를 따로 얹는다 */
      var billed = { count: liveB.length, amount: sum(liveB) }, paid = { count: okP.length, amount: sum(okP), pct: 0 };
      paid.pct = billed.amount ? Math.min(100, round1(sum(paidB) / billed.amount * 100)) : 0;
      byMonth[m] = { billed: billed, paid: paid, unpaid: { count: unpaidB.length, amount: sum(unpaidB) }, cancelled: { count: cxP.length, amount: sum(cxP) },
        destroyed: { count: deadB.length, amount: sum(deadB) }, sales: { approval: sum(okP) + sum(cxP), cancel: sum(cxP), total: sum(okP), count: mp.length, byMethod: [] } };
    });
    return byMonth;
  }
  function buildStudents(payments, bills) {
    var by = {};
    function touch(name, seq, ph, billedAt, paidAt) { name = String(name || '').trim(); if (!name) return; var e = by[name] || (by[name] = { studentSeq: seq, phone4: ph || '', lastBilledAt: null, lastPaidAt: null });
      if (seq != null && e.studentSeq == null) e.studentSeq = seq; if (ph && !e.phone4) e.phone4 = ph;
      if (billedAt && (!e.lastBilledAt || billedAt > e.lastBilledAt)) e.lastBilledAt = billedAt; if (paidAt && (!e.lastPaidAt || paidAt > e.lastPaidAt)) e.lastPaidAt = paidAt; }
    bills.forEach(function (b) { touch(b.name, b.studentSeq, b.phone4, b.billedAt, b.paidAt); });
    payments.forEach(function (p) { touch(p.name, p.studentSeq, p.phone4, null, p.cancelledAt ? null : p.approvedAt); });
    return by;
  }
  /* 한 번에: 원본 두 목록 → 학원앱 네 칸 */
  function transform(payRows, regRows, nowIso, nMonths, billRows) {
    nowIso = nowIso || new Date().toISOString(); nMonths = nMonths || 4;
    var months = monthsBack(nowIso, nMonths), payments = parsePayments(payRows).filter(function (p) { return p.approvedAt || p.cancelledAt; });
    var sent = Array.isArray(billRows), bills = sent ? buildSentBills(billRows, payments) : buildBills(regRows, payments, months, nowIso), from = firstOfMonthIso(months[0]);
    var meta = { updated: nowIso, from: from, to: nowIso, src: 'payssam-v4-bookmarklet' };
    return {
      pay_payments: Object.assign({}, meta, { items: payments }),
      pay_bills: Object.assign({}, meta, { items: bills, note: sent ? '보낸 청구서 목록 (실제)' : '등록 청구서 × 달 (보낸 청구서 목록 대신)' }),
      pay_monthly: { updated: nowIso, byMonth: buildMonthly(payments, bills, months), src: meta.src },
      pay_students: { updated: nowIso, byName: buildStudents(payments, bills), src: meta.src },
    };
  }
  var api = { transform: transform, parsePayments: parsePayments, buildBills: buildBills, buildSentBills: buildSentBills, buildMonthly: buildMonthly, toIso: toIso, monthOf: monthOf, monthsBack: monthsBack };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PSV4 = api;
})(typeof window !== 'undefined' ? window : this);
