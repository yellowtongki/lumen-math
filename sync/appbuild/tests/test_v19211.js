#!/usr/bin/env node
/* 학원앱 v19-211 검사 — 🌙 새벽 플래너 결과 다시 가져오기 · 실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19211.js lumen_v19-211.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-211.html');
let pass = 0, fail = 0; const t = (n, ok, i) => { ok ? pass++ : fail++; console.log((ok ? '✅ ' : '❌ ') + n + (ok ? '' : '  ← ' + (i || ''))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await br.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE); await pg.waitForTimeout(2500);
  const r = await pg.evaluate(async () => {
    const o = {}; let calls = 0;
    window.getSupaClient = function(){ calls++; return { from(){ const b = { select(){ return b; }, eq(){ return b; }, single(){ return Promise.resolve({ data: { value: { results: {} } } }); } }; return b; } }; };
    _plannerNightAdopted = false; PN211.at = 0;
    await adoptOvernightPlannerResults(); o.first = calls;
    await adoptOvernightPlannerResults(); o.second = calls;               /* 10분 안 — 다시 안 간다 */
    PN211.at = Date.now() - 11 * 60000;
    await adoptOvernightPlannerResults(); o.third = calls;                /* 10분 지남 — 다시 간다 */
    o.css = Array.from(document.querySelectorAll('style')).some((s) => /\.rp210-go\{[^}]*font-family:inherit;font-size:12\.5px/.test(s.textContent));
    return o;
  });
  t('처음 열 때 가져온다', r.first === 1, JSON.stringify(r));
  t('10분 안에 다시 열면 또 묻지 않는다', r.second === 1, JSON.stringify(r));
  t('10분 지나면 다시 가져온다', r.third === 2, JSON.stringify(r));
  t('리커버리 단추 글꼴 지정이 올바른 꼴', r.css, '');
  t('페이지 오류 없음', !errs.length, errs.slice(0, 3).join(' | '));
  await br.close(); console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})();
