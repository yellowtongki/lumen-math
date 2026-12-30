#!/usr/bin/env node
/* 학원앱 v19-231 검사 — 📘 루멘 리포트: 다른 탭에서 고친 학교성적이 바로 보이는지 · 홈 왼쪽 칸 배너 · 가짜 자료 · 외부망 차단
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19231.js lumen_v19-231.html   (SHOT=폴더 이면 화면 그림) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-231.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info === undefined ? '' : String(info).slice(0, 400))))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await br.newContext({ viewport: { width: 1400, height: 1000 } });
  await ctx.route(/^https?:\/\//, (r) => r.request().url() === 'http://lumen.test/app.html' ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) }) : r.abort());
  const today = new Date().toISOString().slice(0, 10);
  const seed = (score) => ({ s1: [{ id: 'sc_1', examDate: today, examType: '기말고사', examName: '', semester: { term: '2학기', grade: '중1' }, subjects: [{ name: '수학', score: score }], createdAt: today + 'T01:00:00.000Z', memo: '' }] });
  await ctx.addInitScript((v) => { try { if (!localStorage.getItem('school_scores')) localStorage.setItem('school_scores', JSON.stringify(v)); } catch (e) {} }, seed(89));
  const prep = async (pg) => { await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
    await pg.evaluate(() => { document.getElementById('login-overlay').style.display = 'none'; window.fetch = () => Promise.reject(new Error('차단'));
      students = [{ id: 's1', name: '가나다', grade: '중학교 1학년', group: 'M3', school: '가중', lumen_rec_code: 'AAAAAA' }]; }); };
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); await prep(pg);
  const school = (p) => p.evaluate(() => { const st = students[0], to = new Date().toISOString().slice(0, 10), from = new Date(Date.now() - 60 * 86400000).toISOString().slice(0, 10);
    try { const X = lrCompute(st, { P: { pk: 'm', label: '검사', from: from, to: to }, recs: [], subs: [], sg: [], stuck: [], pub: null, saved: [] }); return (X.school || []).map((s) => s.s).join(); }
    catch (e) { ss231Fresh(); return 'G:' + ((schoolScores.s1 || [])[0].subjects[0].score); } });
  let v = await school(pg);
  t('처음에는 저장된 점수(89)를 읽는다', /89/.test(v), v);
  /* 다른 탭에서 고친다 */
  const pg2 = await ctx.newPage(); await prep(pg2);
  await pg2.evaluate(() => { updateSchoolScore('s1', 'sc_1', { subjects: [{ name: '수학', score: 85 }] }); });
  const ls = await pg2.evaluate(() => JSON.parse(localStorage.getItem('school_scores')).s1[0].subjects[0].score);
  t('다른 탭에서 고치면 저장소에 85 가 들어간다', ls === 85, ls);
  await pg.waitForTimeout(400);
  const g = await pg.evaluate(() => schoolScores.s1[0].subjects[0].score);
  t('켜 둔 탭이 신호를 받고 바로 85 로 바뀐다(storage)', g === 85, g);
  v = await school(pg);
  t('리포트 계산에도 85 가 나온다', /85/.test(v) && !/89/.test(v), v);
  /* 신호 없이 저장소만 바뀐 경우(같은 탭의 서버 동기화) */
  await pg.evaluate((x) => { localStorage.setItem('school_scores', JSON.stringify(x)); }, seed(92));
  const stale = await pg.evaluate(() => schoolScores.s1[0].subjects[0].score);
  v = await school(pg);
  t('동기화로 저장소만 바뀌어도 리포트를 그릴 때 다시 읽는다(92)', stale === 85 && /92/.test(v), stale + ' / ' + v);
  await pg.evaluate(() => { localStorage.setItem('school_scores', '{깨진글'); });
  const keep = await pg.evaluate(() => { ss231Fresh(); return schoolScores.s1[0].subjects[0].score; });
  t('저장소가 깨져 있으면 화면 값을 그대로 둔다', keep === 92, keep);
  await pg.evaluate((x) => { localStorage.setItem('school_scores', JSON.stringify(x)); }, seed(92));
  /* 홈 왼쪽 칸 배너 */
  await pg.evaluate(() => { go('home'); }); await pg.waitForTimeout(600);
  const b = await pg.evaluate(() => { const bs = [...document.querySelectorAll('.left-panel button')]; const i = bs.findIndex((x) => /루멘 리포트/.test(x.innerText)), j = bs.findIndex((x) => /성적 한눈에/.test(x.innerText)), k = bs.findIndex((x) => /수학풀이분석/.test(x.innerText));
    const r = i >= 0 ? bs[i].getBoundingClientRect() : null; return { i, j, k, vis: !!r && r.height > 30 && r.width > 150, txt: i >= 0 ? bs[i].innerText.replace(/\s+/g, ' ') : '' }; });
  t('홈 왼쪽 칸에 «루멘 리포트» 배너가 보인다', b.vis, JSON.stringify(b));
  t('«성적 한눈에» 바로 아래 · «수학풀이분석» 위', b.i === b.j + 1 && (b.k < 0 || b.i < b.k), JSON.stringify(b));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/home_banner.png' });
  const clicked = await pg.evaluate(() => { const x = [...document.querySelectorAll('.left-panel button')].filter((e) => /루멘 리포트/.test(e.innerText))[0]; if (!x) return false; x.click(); return true; }); await pg.waitForTimeout(800);
  t('배너가 눌린다', clicked);
  const view = await pg.evaluate(() => ({ v: VIEW, grp: (typeof GRP !== 'undefined' ? GRP : ''), tab: (document.querySelector('.side-menu-item.on, [class*=sub].on') || {}).innerText || '', body: document.body.innerText.indexOf('루멘 리포트') >= 0 }));
  t('배너를 누르면 루멘 리포트 화면으로 간다', view.v === 'lumrep', JSON.stringify(view));
  t('오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
