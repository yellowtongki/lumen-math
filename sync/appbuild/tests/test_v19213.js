#!/usr/bin/env node
/* 학원앱 v19-213 검사 — 📅 플래너 «어제 장 + 오늘 장» → 오늘 장 기준 제출 점수 (pltoday213_teacher.js). 가짜 학생만.
 * 실행: node sync/appbuild/tests/test_v19213.js lumen_v19-213.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-213.html');
let pass = 0, fail = 0; const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const pg = await br.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort()); await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  const r = await pg.evaluate(() => {
    const c = (d, s, n, f) => [calcPlannerScoreByPlannerDate(d, s, f || 2, n), classifyPlannerTiming(d, s)].join(' ');
    const mk = (id, setId, date, next, stored, extra) => ({ id, name: '가짜' + id, lumen_planner: { [date]: stored }, lumen_planner_photos: [Object.assign({ setId, reviewed: true, urls: ['a', 'b'], analysis: { date, dateNext: next, studyScore: '2', practiceScore: '1', specificScore: '1', feedbackScore: '1', promptVersion: 'v3.0', fileCount: 2 } }, extra || {})] });
    students = [mk(1, '20261203_2328', '2026.12.02', '2026.12.03', 6), mk(2, '20261203_2328', '2026.12.02', '2026.12.03', 9), mk(3, '20261205_1151', '2026.12.02', '2026.12.03', 6), mk(4, '20261103_2328', '2026.11.02', '2026.11.03', 6)];
    saveStudents = function(){}; publishPlannerDataForStudent = function(){}; plToast = function(){};
    const n = plToday213Fix(true), again = plToday213Fix(true);
    return { ver: APP_VER, a: c('2026.12.02', '20261203_2328', '2026.12.03'), b: c('2026.12.03', '20261204_0130', '2026.12.04'), d: c('2026.12.02', '20261204_0130', '2026.12.03'), e: c('2026.12.02', '20261205_1151', '2026.12.03'), f: c('2026.12.03', '20261203_2328', '2026.12.04'), g: c('2026.12.02', '20261204_1000', '2026.12.03'),
      n, again, s: students.map((x) => Object.values(x.lumen_planner)[0]) };
  });
  t('버전 v19-213', r.ver === 'v19-213');
  t('어제 장 + 오늘 장을 오늘 밤에 → 1장 제출 점수 2 · 정시', r.a === '2 ontime', r.a);
  t('오늘 장 + 내일 장(정상) → 4 · 정시 (그대로)', r.f === '4 ontime' && r.b === '4 ontime', r.f + ' / ' + r.b);
  t('새벽 3시 전 제출은 전날 것으로: 12/4 01:30 에 12.02+12.03 → 오늘 장(12.03) 기준 2 · 정시', r.d === '2 ontime', r.d);
  t('며칠 치 몰아서(12/5 에 12.02) · 다음 날 낮(12/4 10시 에 12.02+12.03) → 그대로 지각 1', r.e === '1 late' && r.g === '1 late', r.e + ' / ' + r.g);
  t('12월 다시 계산: 지각 합계 그대로인 것만 +1 · 손 점수·몰아 낸 것·11월은 그대로 · 두 번째는 0건', r.n === 1 && r.again === 0 && r.s.join(',') === '7,9,6,6', JSON.stringify(r));
  t('페이지 오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); await br.close(); process.exit(fail ? 1 : 0);
})();
