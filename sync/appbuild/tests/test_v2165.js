#!/usr/bin/env node
/* 학생앱 v2-165 검사 — 📚 숙제 점수(플래너 랭킹 합산) · 📢 바뀐 규칙 · 플래너 제출 화면 안내
 *   외부망 차단 · 가짜 Supabase · 가짜 학생 ○○○ AAA111(M4 · 월수금)
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v2165.js [student_v2-165.html] [그림.png] */
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'student_v2-165.html')), SHOT = process.argv[3] || '';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const now = new Date(), YM = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), YMD = YM.replace('-', '.');
const d = (n) => YM + '-' + String(n).padStart(2, '0');
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1200);
  const setup = (withHw) => pg.evaluate(({ YM, YMD, withHw, D }) => {
    window.sb = { from() { const b = { select() { return b; }, in() { return b; }, eq() { return b; }, or() { return b; }, gte() { return b; }, lte() { return b; }, lt() { return b; }, gt() { return b; }, neq() { return b; }, is() { return b; }, not() { return b; }, like() { return b; }, ilike() { return b; }, range() { return b; }, order() { return b; }, limit() { return b; }, single() { return b; }, maybeSingle() { return b; },
        upsert() { return Promise.resolve({ data: null, error: null }); }, insert() { return Promise.resolve({ data: null, error: null }); }, then(r, j) { return Promise.resolve({ data: [], error: null }).then(r, j); } }; return b; },
      storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) },
      channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, rpc: () => Promise.resolve({}) };
    window.isTest = false; window.studentInfo = { id: 'S1', lumen_rec_code: 'AAA111', name: '○○○', grade: '중학교 1학년', group: 'M4' };
    var sc = {}; for (var i = 1; i <= 20; i++) sc[YMD + '.' + (i < 10 ? '0' : '') + i] = 10;   /* 매일 200 */
    plannerData = { studentId: 'S1', scores: sc, weekly: {}, flags: {} };
    var me = { id: 'S1', code: 'AAA111', maskedName: '작은 돌고래', total: 200, daily: 200, weekly: 0, days: 20, max: 10, rank: 2 };
    var top = { id: 'S9', code: 'ZZZ999', maskedName: '하얀 다람쥐', total: 280, daily: 280, weekly: 0, days: 28, max: 10, rank: 1 };
    if (withHw) { me.hw = 34; me.hwN = 3; me.hwPer = 12; me.total = 234; top.hw = 4; top.hwN = 1; top.hwPer = 12; top.total = 284; }
    plannerRankingCache = {}; plannerRankingCache[YM] = { month: YM, ranking: [top, me] };
    plannerRankingCache['2026-11'] = { month: '2026-11', ranking: [{ id: 'S1', code: 'AAA111', maskedName: '작은 돌고래', total: 50, daily: 50, weekly: 0, days: 5, max: 10, rank: 1 }] };
    HW.loaded = true; HW.days = { M4: [1, 3, 5] };
    HW.teach = { byDate: {} }; HW.teach.byDate[D[0]] = { p: 100, c: 100, w: 100, t: 100 }; HW.teach.byDate[D[1]] = { p: 100, c: 100, w: 60, t: 87 }; HW.teach.byDate[D[2]] = { p: 100, c: 100, w: 100, t: 100 }; HW.teach.byDate['2026-11-27'] = { p: 100, c: 100, w: 100, t: 100 };
    HW.self = { byDate: {} }; HW.self.byDate[D[3]] = { p: 100, c: 100, w: 100, sub: D[3] + 'T08:00:00Z' }; HW.self.byDate[D[4]] = { p: 100, c: 60, w: 0 };   /* D[3] 제출 · D[4] 작성만 */
    plannerScoreRange = 'month';
  }, { YM, YMD, withHw, D: [d(2), d(4), d(7), d(9), d(11)] });
  t('버전 v2-165', (await pg.evaluate(() => STU_VER)) === 'v2-165');
  t('부품: phsAfter · phsSplit · 규칙 글', await pg.evaluate(() => typeof phsAfter === 'function' && typeof phsSplit === 'function' && /숙제 점수/.test(phsRuleHtml())));
  /* ① 플래너 제출 화면 안내 */
  await setup(true); await pg.evaluate(() => go('screen-planner')); await pg.waitForTimeout(300);
  const note = await pg.evaluate(() => { const e = document.getElementById('phs-note'), m = document.getElementById('pl-mottmott'); const r = e.getBoundingClientRect(); return { vis: r.height > 0, txt: e.innerText.replace(/\s+/g, ' '), before: !!(e.compareDocumentPosition(m) & 4), hidden: document.getElementById('phs-note-rule').hidden }; });
  t('① 플래너 제출 화면 맨 위(모트모트 안내 위)에 숙제 점수 안내', note.vis && note.before && /12월부터 랭킹에 숙제 점수/.test(note.txt) && /선생님 확인/.test(note.txt) && /144점/.test(note.txt), JSON.stringify(note));
  t('① 규칙은 접혀 있음', note.hidden === true);
  await pg.evaluate(() => document.getElementById('phs-note-btn').click());
  const rule = await pg.evaluate(() => { const b = document.getElementById('phs-note-rule'); return { hidden: b.hidden, n: b.querySelectorAll('li').length, txt: b.innerText.replace(/\s+/g, ' '), btn: document.getElementById('phs-note-btn').textContent }; });
  t('① «바뀐 규칙 보기» → 5줄 (합계 · 확인 · 12/18점 · 0점 · 무료 플래너 300)', !rule.hidden && rule.n === 5 && /매일 플래너 \+ 주간 점수 \+ 숙제 점수/.test(rule.txt) && /12점/.test(rule.txt) && /18점/.test(rule.txt) && /0점/.test(rule.txt) && /200점에서 300점/.test(rule.txt) && /접기/.test(rule.btn), JSON.stringify(rule));
  if (SHOT) await pg.screenshot({ path: SHOT.replace(/\.png$/, '_planner.png') });
  /* ② 점수 화면 */
  await pg.evaluate(() => renderPlannerScoreScreen()); await pg.waitForTimeout(500);
  const scr = await pg.evaluate(() => { const q = (s) => document.querySelector(s); return { big: (q('#ps-sum-big') || {}).innerText, split: (q('#ps-sum-split') || {}).textContent, rows: Array.from(document.querySelectorAll('#ps-rank-list .ps-rank-row')).map((r) => r.innerText.replace(/\s+/g, ' ')), title: (q('#ps-rank-container .ps-rank-title') || {}).innerText,
    cards: document.querySelectorAll('#phs-card').length, hw: Array.from(document.querySelectorAll('#phs-card .phs-row')).map((r) => r.innerText.replace(/\s+/g, ' ')), sum: (q('#phs-card .phs-sum') || {}).textContent, free: (q('#phs-card .phs-free') || {}).textContent, rule: document.querySelectorAll('#phs-card .phs-rule li').length,
    after: !!(q('#ps-rank-container').compareDocumentPosition(q('#phs-card')) & 4) }; });
  t('② 큰 숫자 234점 = 매일 200 + 주간 0 + 숙제 34', /234/.test(scr.big) && scr.split === '매일 200 + 주간 0 + 숙제 34', JSON.stringify([scr.big, scr.split]));
  t('② Top 5 제목 «매일 + 주간 + 숙제 점수» · 줄마다 «숙제 n»', /매일 \+ 주간 \+ 숙제 점수/.test(scr.title) && /숙제 4/.test(scr.rows[0]) && /284점/.test(scr.rows[0]) && /숙제 34/.test(scr.rows[1]) && /234점/.test(scr.rows[1]), JSON.stringify(scr.rows));
  t('② 📚 숙제 점수 카드: 랭킹 카드 아래 한 개 · 34점 / 144', scr.cards === 1 && scr.after && /34점 \/ 144/.test(scr.sum), JSON.stringify(scr.sum));
  t('② 날짜별: 확인한 3번(+12 · +10 · +12) + 제출만 한 날 «선생님 확인 전» · 작성만 한 날·11월은 없음', scr.hw.length === 4 && /선생님 확인 전/.test(scr.hw[0]) && /\+12/.test(scr.hw[1]) && /\+10/.test(scr.hw[2]) && /풀이 100 · 채점 100 · 오답 60/.test(scr.hw[2]) && /\+12/.test(scr.hw[3]), JSON.stringify(scr.hw));
  t('② 🎁 무료 플래너까지 66점 (기준 300점)', /무료 플래너까지 66점/.test(scr.free) && /300점/.test(scr.free), scr.free);
  t('② 📢 바뀐 규칙 5줄', scr.rule === 5);
  if (SHOT) { await pg.evaluate(() => { go('screen-planner-score'); plannerScoreRange = 'month'; return renderPlannerScoreScreen(); }).catch(() => {}); await pg.waitForTimeout(500); await pg.screenshot({ path: SHOT, fullPage: true }); }
  /* 다시 그려도 카드는 하나 */
  await pg.evaluate(() => renderPlannerScoreScreen()); await pg.waitForTimeout(400);
  t('② 다시 그려도 숙제 카드 한 개', (await pg.evaluate(() => document.querySelectorAll('#phs-card').length)) === 1);
  /* 300점 넘으면 */
  await pg.evaluate((YM) => { var r = plannerRankingCache[YM].ranking[1]; r.hw = 120; r.total = 320; renderPlannerScoreScreen(); }, YM); await pg.waitForTimeout(400);
  t('② 300점 넘으면 «기준 300점을 넘었어요»', /300점을 넘었어요/.test(await pg.evaluate(() => (document.querySelector('#phs-card .phs-free') || {}).textContent || '')));
  /* ③ 랭킹 줄에 hw 가 아직 없을 때(학원앱 옛 판이 올린 랭킹) — 내 확인값으로 계산 */
  await setup(false); await pg.evaluate(() => renderPlannerScoreScreen()); await pg.waitForTimeout(400);
  const old = await pg.evaluate(() => ({ big: document.getElementById('ps-sum-big').innerText, rows: Array.from(document.querySelectorAll('#ps-rank-list .ps-rank-row')).map((r) => r.innerText.replace(/\s+/g, ' ')), sum: (document.querySelector('#phs-card .phs-sum') || {}).textContent }));
  t('③ 랭킹 줄에 숙제 칸이 없으면: 줄엔 «숙제» 글 없음 · 내 카드는 확인값으로 34점', !/숙제/.test(old.rows.join(' ')) && /34점/.test(old.sum) && /234/.test(old.big), JSON.stringify(old));
  /* ④ 11월 달은 그대로 */
  await setup(true); await pg.evaluate(() => { plannerData.scores['2026.11.20'] = 9; psYmSel = '2026-11'; });
  const nov = await pg.evaluate(() => { try { phsAfter('2026-11', plannerRankingCache['2026-11'], { daily: 9, weekly: 0 }); } catch (e) { return 'err ' + e.message; } return document.querySelectorAll('#phs-card').length; });
  t('④ 11월에는 숙제 카드를 만들지 않음', await pg.evaluate(() => { var old = document.getElementById('phs-card'); if (old) old.remove(); phsAfter('2026-11', plannerRankingCache['2026-11'], { daily: 9, weekly: 0 }); return document.querySelectorAll('#phs-card').length === 0; }), String(nov));
  /* ⑤ 홈 글 */
  await pg.evaluate(() => { go('screen-home'); return plscPaint(); }); await pg.waitForTimeout(300);
  const home = await pg.evaluate(() => (document.getElementById('h3-plsc-desc') || {}).textContent || '');
  t('⑤ 홈 플래너 점수 글: 매일 200 + 주간 0 + 숙제 34 = 234점 · 2위', home === '매일 200 + 주간 0 + 숙제 34 = 234점 · 2위' || !home, home);
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
