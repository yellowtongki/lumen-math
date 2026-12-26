#!/usr/bin/env node
/* 학원앱 v19-227 검사 — 💳 수강료: 다음 달 재발송 · 지난 기록 보존 · 청구 합계 · 한국시 · 문구
 *  가짜 서버 · 가짜 이름 · 외부망 전부 차단.  실행: node sync/appbuild/tests/test_v19227.js lumen_v19-227.html */
const { chromium } = require('playwright'); const path = require('path'); const PSV4 = require('../../payssam_v4.js');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-227.html'); let pass = 0, fail = 0;
const t = (n, ok, i) => { ok ? pass++ : fail++; console.log((ok ? '✅ ' : '❌ ') + n + (ok ? '' : '  ← ' + JSON.stringify(i))); };
const B = (id, name, amount, at, x) => Object.assign({ billId: id, txID: null, name, phone4: '', amount, billedAt: at, paidAt: null, destroyedAt: null, approvalState: null, reason: '수강료' }, x || {});
(async () => {
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const pg = await (await br.newContext({ viewport: { width: 1400, height: 900 }, timezoneId: 'Asia/Seoul' })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const bills = [
    B('1', '가1', 450000, '2026-10-20T06:00:00.000Z', { destroyedAt: '2026-10-25T06:00:00.000Z' }), B('2', '가1', 450000, '2026-10-27T06:00:00.000Z', { destroyedAt: '2026-11-01T06:00:00.000Z' }), B('3', '가1', 450000, '2026-11-02T06:00:00.000Z', { paidAt: '2026-11-02T07:00:00.000Z', txID: '3' }),
    B('4', '가2', 400000, '2026-10-20T06:00:00.000Z', { destroyedAt: '2026-10-25T06:00:00.000Z' }), B('5', '가2', 400000, '2026-11-20T06:00:00.000Z', { paidAt: '2026-11-21T06:00:00.000Z', txID: '5' }),
    B('6', '가3', 250000, '2026-10-04T06:00:00.000Z', { destroyedAt: '2026-10-09T06:00:00.000Z', reason: '특강B 10월' }), B('7', '가3', 450000, '2026-10-20T06:00:00.000Z', { paidAt: '2026-10-21T06:00:00.000Z', txID: '7' }),
    B('8', '가4', 300000, '2026-10-05T06:00:00.000Z', { paidAt: '2026-09-30T23:30:00.000Z', txID: '8' })];
  const pays = bills.filter((b) => b.paidAt).map((b) => ({ txID: b.txID, name: b.name, amount: b.amount, approvedAt: b.paidAt, cancelledAt: null }));
  const r = await pg.evaluate(async ({ bills, pays }) => {
    const store = { pay_payments: { from: '2026-07-01', items: [{ txID: 'o1', name: '가9', amount: 100000, approvedAt: '2026-07-05T03:00:00.000Z' }, { txID: 'dup', name: '가9', amount: 1, approvedAt: '2026-09-05T03:00:00.000Z' }] },
      pay_bills: { from: '2026-07-01', items: [{ billId: 'o1', name: '가9', amount: 100000, billedAt: '2026-07-04T03:00:00.000Z', paidAt: '2026-07-05T03:00:00.000Z', txID: 'o1' }] },
      pay_monthly: { byMonth: { '2026-07': { billed: { count: 1, amount: 100000 }, paid: { count: 1, amount: 100000 }, unpaid: { count: 0, amount: 0 } } } }, pay_students: { byName: { 가9: { lastPaidAt: 'x' } } } };
    let broken = false; const q = { select() { return q; }, in() { return Promise.resolve(broken ? { data: null, error: { message: 'x' } } : { data: Object.keys(store).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(store[k])) })) }); } };
    getSupaClient = () => ({ from: () => q }); let w = []; supaSetItem = async (k, v) => { w.push(k); store[k] = v; return true; };
    students.length = 0; ['가1', '가2', '가3', '가4'].forEach((n, i) => students.push({ id: 'S' + i, name: n, grade: '고등학교 1학년', group: 'H1' }));
    const mk = () => ({ count: 0, amount: 0 }), by = {}; ['2026-09', '2026-10', '2026-11', '2026-12'].forEach((m) => { const a = bills.filter((b) => b.billedAt.slice(0, 7) === m); by[m] = { billed: { count: a.length, amount: a.reduce((s, b) => s + b.amount, 0) }, paid: mk(), unpaid: mk() }; });
    const iso = '2026-12-24T07:49:00.000Z', msg = { type: 'lumen-payssam-v4', payload: { pay_payments: { updated: iso, from: '2026-09-01T03:00:00.000Z', items: pays }, pay_bills: { updated: iso, from: '2026-09-01T03:00:00.000Z', items: bills }, pay_monthly: { updated: iso, byMonth: by }, pay_students: { updated: iso, byName: { 가1: {} } } } };
    await ps5Save(msg); const saved = JSON.parse(JSON.stringify(store)), wn = w.length; await ps5Save(msg); const again = store.pay_payments.items.length;
    broken = true; w = []; let err = ''; try { await ps5Save(msg); } catch (e) { err = e.message; } broken = false; const wBad = w.length;
    await payLoad(true); const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none'; VIEW = 'tuition'; render();
    const D = payData('2026-10'), st = (n) => { const x = D.rows.find((y) => y.st.name === n); return { nDead: x.o ? x.o.nDead : 0, state: x.state }; };
    return { saved, wn, again, err, wBad, g1: st('가1'), g2: st('가2'), g3: st('가3'), sum: paySummary('2026-10'), pct: (function(){ PAY.monthly.byMonth['2026-11'].paid = { count: 9, amount: 99999999 }; return paySummary('2026-11').paid.pct; })(), ev9: finPaidEvents('2026-09').length, ev10: finPaidEvents('2026-10').map((x) => x.date), txt: document.body.innerText, items: PAY.bills.items.length };
  }, { bills, pays });
  const s = r.saved;
  t('버전', (await pg.evaluate(() => APP_VER)) === (FILE.match(/v19-\d+/) || [])[0], '');
  t('네 칸 저장', r.wn === 4, r.wn);
  t('7월 기록 보존(결제·청구·합계·학생)', s.pay_payments.items.some((x) => x.txID === 'o1') && s.pay_bills.items.some((x) => x.billId === 'o1') && !!s.pay_monthly.byMonth['2026-07'] && !!s.pay_students.byName['가9'], '');
  t('겹치는 달(9월)은 새 자료로 바뀜', !s.pay_payments.items.some((x) => x.txID === 'dup'), '');
  t('두 번 눌러도 늘지 않음', r.again === s.pay_payments.items.length, r.again);
  t('지난 기록을 못 읽으면 저장 안 함', r.wBad === 0 && /읽지 못해/.test(r.err), r.err);
  t('파기 두 번 → 다음 달 재발송·납부: 미납 아님', r.g1.nDead === 0, r.g1);
  t('한 달 뒤 정기 청구서는 재발송이 아님(미납 유지)', r.g2.nDead === 1, r.g2);
  t('파기된 특강은 정규 청구서로 덮이지 않음', r.g3.nDead === 1, r.g3);
  t('10월 청구 합계 = 산 것 2 + 재발송 안 된 파기 2', r.sum.billed.count === 4 && r.sum.billed.amount === 1400000 && r.sum.unpaid.count === 2, r.sum);
  t('수납률은 100%까지만', r.pct === 100, r.pct);
  t('10/1 아침 8시 30분 결제는 10월', r.ev9 === 0 && r.ev10.indexOf('2026-10-01') >= 0, r.ev10);
  t('마지막 수집 = 한국 시각 16:49', /2026\.12\.24 16:49/.test(r.txt), (r.txt.match(/마지막 수집[^\n]*/) || [])[0]);
  t('«새벽 04:40» 문구 없음', !/새벽 04:40/.test(r.txt), '');
  const P = PSV4.transform([], [], '2026-12-24T07:49:00.000Z', 4, [{ billId: 'x', billSearchStatus: 'DESTROYED', billSentAt: '2026-11-20 10:00:00', billDestroyedAt: '2026-11-25 10:00:00', billTotalAmount: 1000, hissamStudentName: '가1' }]);
  t('변환기도 파기는 청구 합계에서 뺌', P.pay_monthly.byMonth['2026-11'].billed.count === 0, '');
  t('페이지 오류 없음', errs.length === 0, errs);
  await br.close(); console.log('\n' + pass + '/' + (pass + fail) + (fail ? ' ❌' : ' ✅')); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
