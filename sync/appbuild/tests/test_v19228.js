#!/usr/bin/env node
/* 학원앱 v19-228 검사 — 💳 수강료 기준 = 결제선생. 가짜 이름 · 외부망 차단.  실행: node sync/appbuild/tests/test_v19228.js lumen_v19-228.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-228.html'); let pass = 0, fail = 0;
const t = (n, ok, i) => { ok ? pass++ : fail++; console.log((ok ? '✅ ' : '❌ ') + n + (ok ? '' : '  ← ' + JSON.stringify(i))); };
(async () => {
  const br = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const pg = await (await br.newContext({ viewport: { width: 1400, height: 900 }, timezoneId: 'Asia/Seoul' })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message)); await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.clock.setFixedTime(new Date('2026-12-24T08:00:00Z')); await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const b = (name, amount, at, x) => Object.assign({ billId: name + at, name, phone4: '', amount, billedAt: at + 'T06:00:00.000Z', paidAt: at + 'T07:00:00.000Z', txID: name + at, destroyedAt: null, reason: '수강료' }, x || {});
    const items = [ b('나1', 280000, '2026-11-20'), b('나1', 288000, '2026-12-23'), b('나2', 360000, '2026-11-20'), b('나2', 360000, '2026-12-20'), b('나2', 350000, '2026-12-23', { reason: '특강A 1월' }), b('나2', 30000, '2026-12-23', { reason: '교재비' }),
      b('나3', 252000, '2026-12-01'), b('나3', 252000, '2026-12-23'), b('나4', 400000, '2026-09-20'), b('나6', 320000, '2026-11-20'), b('나6', 999000, '2026-12-20', { paidAt: null, txID: null, destroyedAt: '2026-12-23T06:00:00.000Z' }) ];
    const store = { pay_bills: { items }, pay_payments: { items: [] }, pay_monthly: { updated: '2026-12-24T07:49:00.000Z', byMonth: {} }, pay_students: {}, fin_rule: { base: { 초: 1, 중: 1, 고: 1 }, siblingPct: 10, byStudent: { T1: 5 }, siblingIds: ['T1', 'T2'] } };
    const q = { select() { return q; }, in() { return Promise.resolve({ data: Object.keys(store).map((k) => ({ key: k, value: store[k] })) }); } }; getSupaClient = () => ({ from: () => q });
    students.length = 0; ['나1', '나2', '나3', '나4', '나5', '나6'].forEach((n, i) => students.push({ id: 'T' + (i + 1), name: n, grade: i === 1 ? '고등학교 2학년' : '초등학교 6학년', group: 'H1' }));
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    VIEW = 'tuition'; await payLoad(true); payGoMonth('2026-12');
    const c = finChecks('2026-12'), txt = (k) => { payTab(k); return document.body.innerText; };
    return { amt: students.map(finRuleAmount), total: finRuleTotal(), n: ps8Count(), diff: c.diff.map((x) => x.st.name + x.want + '>' + x.billed), sum: c.miss.length + c.dup.length + c.dead.length + c.late.length, tot: c.total, chk: txt('chk'), rule: txt('rule'), pl: txt('pl'), tax: txt('tax').length, inputs: (payTab('rule'), document.querySelectorAll('#fin-rule-list input').length), avg: ps8BandAvg('고') };
  });
  t('버전', (await pg.evaluate(() => APP_VER)) === (FILE.match(/v19-\d+/) || [])[0], '');
  t('최근 정규 청구액 그대로(형제 할인·예외 덧붙지 않음)', r.amt[0] === 288000 && r.amt[2] === 252000, r.amt);
  t('특강·교재비는 빼고 정규 금액', r.amt[1] === 360000, r.amt);
  t('45일 넘게 청구 없음 · 청구 기록 없음 → 0원', r.amt[3] === 0 && r.amt[4] === 0, r.amt);
  t('파기된 청구서는 기준이 아님', r.amt[5] === 320000, r.amt);
  t('합계 · 인원', r.total === 1220000 && r.n === 4, r);
  t('금액 바뀜: 나1만 280,000 → 288,000', r.diff.join() === '나1280000>288000', r.diff);
  t('바뀜은 점검 건수에 안 들어감', r.sum === r.tot, [r.sum, r.tot]);
  t('점검 화면 글', /금액 바뀜 1명/.test(r.chk) && /280,000 → 288,000원/.test(r.chk) && !/금액 다름/.test(r.chk), '');
  t('학생별 수강료 칸: 보기만 · 결제선생 기준', /결제선생 기준/.test(r.rule) && /최근 청구서 없음/.test(r.rule) && r.inputs === 0, r.inputs);
  t('다음 달 예상도 같은 합계', /예상 청구 \(4명/.test(r.pl) && /1,220,000원/.test(r.pl), '');
  t('시뮬레이션 한 명 = 학년대 평균 · 화면 열림', r.avg === 360000 && r.tax > 500, [r.avg, r.tax]);
  t('페이지 오류 없음', errs.length === 0, errs);
  await br.close(); console.log('\n' + pass + '/' + (pass + fail) + (fail ? ' ❌' : ' ✅')); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
