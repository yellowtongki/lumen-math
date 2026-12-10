#!/usr/bin/env node
/* 학생앱 v2-174 검사 — 📅 오늘의 과제 카드 (hwplan174.js). 서버는 가짜.
 * 실행: node sync/appbuild/tests/test_v2174.js student_v2-174.html [그림폴더] */
const { chromium } = require('playwright');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'student_v2-174.html'), SHOT = process.argv[3] || '';
let pass = 0, fail = 0;
const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  t('버전 v2-174', (await pg.evaluate(() => STU_VER)) === 'v2-174');
  const setup = (show) => pg.evaluate(async (show) => {
    const T = hwp174Today(), Y = hwp174Add(T, -1), N = hwp174Add(T, 1);
    const day = (a) => [{ k: 'mf3119976', t: '마플시너지 공수1', n: 4, x: a + '~' + (a + 9) + '번 중 표시된 것', q: [a, a + 2, a + 5, a + 9], e: 0 }, { k: 'mf3129991', t: '개념원리 공수2', n: 12, x: 'p.11~13 · 필수 01~04 · 1~8번', q: [1, 2, 3, 4, 5, 6, 7, 8], e: 4 }];
    window.__st = { hwplan_C1: { v: 1, show: show, start: Y, end: N, books: [{ key: 'mf3119976', title: '마플시너지 공통수학1' }, { key: 'mf3129991', title: '개념원리 - 공통수학2' }], days: { [Y]: day(100), [T]: day(200), [N]: day(300) } } };
    window.__rec = [200, 202, 205, 209].map((n) => ({ book_id: 3119976, number: String(n), result: n === 205 ? 'X' : 'O' })); window.__w = [];
    const q = (table) => { const f = { inn: null, eq: {} };
      const res = () => Promise.resolve({ data: table === 'lumen_store' ? Object.keys(window.__st).filter((k) => !f.inn || f.inn.indexOf(k) >= 0).map((k) => ({ key: k, value: window.__st[k] })) : window.__rec.slice(), error: null });
      const o = { select: () => o, in: (c, v) => { if (c === 'key') f.inn = v; return o; }, eq: (c, v) => { f.eq[c] = v; return o; }, range: () => o, single: () => Promise.resolve({ data: null }), maybeSingle: () => Promise.resolve({ data: window.__st[f.eq.key] ? { value: window.__st[f.eq.key] } : null }),
        upsert: (row) => { window.__w.push(row); window.__st[row.key] = row.value; return Promise.resolve({ error: null }); }, then: (a, b) => res().then(a, b) };
      return o; };
    isTest = false; studentInfo = { lumen_rec_code: 'C1', name: '가짜' }; window.sb = { from: q }; HWP174.at = 0; HWP174.code = '';
    document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
    const h = document.getElementById('screen-home'); if (h) h.classList.add('active'); const lo = document.getElementById('login-screen'); if (lo) lo.style.display = 'none';
    try { await rcvHomeLoad(); } catch (e) {}
    await new Promise((r) => setTimeout(r, 300));
    const el = document.getElementById('hwp174'); return el ? { show: el.style.display, txt: el.innerText.replace(/\s+/g, ' '), its: el.querySelectorAll('.hwp174-it').length, done: el.querySelectorAll('.hwp174-it.done').length, before: el.nextElementSibling && el.nextElementSibling.className } : null;
  }, show);
  const hid = await setup(false);
  t('학원앱에서 숨김이면 카드 없음', !!hid && hid.show === 'none', JSON.stringify(hid));
  const a = await setup(true);
  t('카드가 «📌 오늘 할 일» 바로 위에 뜸', !!a && a.show === 'block' && /td4/.test(a.before), JSON.stringify(a));
  t('오늘 16문제 · 책 2칸 · 마플은 매쓰플랫 채점으로 자동 ✓', /오늘의 과제/.test(a.txt) && /16문제/.test(a.txt) && a.its === 2 && a.done === 1 && /매쓰플랫 채점 4 \/ 4/.test(a.txt), JSON.stringify(a));
  t('지난 과제 16문제 남음 안내 · 끝나는 날 표시', /지난 과제 16문제/.test(a.txt) && /끝나는 날/.test(a.txt), a.txt);
  if (SHOT) { const el = await pg.$('#hwp174'); await el.screenshot({ path: path.join(SHOT, 'hwp174.png') }); }
  await pg.evaluate(() => document.querySelectorAll('#hwp174 .hwp174-it')[1].click()); await pg.waitForTimeout(200);
  const b = await pg.evaluate(() => ({ done: document.querySelectorAll('#hwp174 .hwp174-it.done').length, txt: document.getElementById('hwp174').innerText.replace(/\s+/g, ' '), w: window.__w.map((x) => x.key), v: window.__w[0] && window.__w[0].value }));
  t('✓ 누르면 다 함 100% · hwplan_done_<코드> 에만 씀(계획은 안 건드림)', b.done === 2 && /100%/.test(b.txt) && b.w.length === 1 && b.w[0] === 'hwplan_done_C1' && Object.values(b.v)[0].mf3129991 === 1, JSON.stringify(b));
  await pg.evaluate(() => document.querySelectorAll('#hwp174 .hwp174-it')[0].click()); await pg.waitForTimeout(150);
  t('매쓰플랫 채점으로 ✓ 된 칸은 눌러도 그대로', (await pg.evaluate(() => document.querySelectorAll('#hwp174 .hwp174-it.done').length)) === 2);
  await pg.evaluate(() => hwp174Go(1));
  const c = await pg.evaluate(() => document.getElementById('hwp174').innerText.replace(/\s+/g, ' '));
  t('▶ 다음 날 · «오늘» 단추', /300~309번/.test(c) && /오늘/.test(c), c);
  const real = errs.filter((x) => !/is not a function|Cannot read prop/.test(x)); t('페이지 오류 없음(검사용 가짜 서버가 못 받는 요청 빼고)', real.length === 0, real.join(' | '));
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); await br.close(); process.exit(fail ? 1 : 0);
})();
