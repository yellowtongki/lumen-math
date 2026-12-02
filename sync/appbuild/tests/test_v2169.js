#!/usr/bin/env node
/* 학생앱 v2-169 검사 — 아이폰 홈 화면 앱에서 아래 탭 밑 빈 띠 고침 (흉내: navigator.standalone · screen.height 를 바꿔 끼움)
 *   ※ 진짜 아이폰의 그리기 동작은 여기서 못 본다 — 숫자(높이·탭 자리)만 확인한다. 실제 확인은 원장 폰에서.
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v2169.js [student_v2-169.html] */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', '..', 'student_v2-169.html'));
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (standalone, screenH, zoom) => {
    const ctx = await br.newContext({ viewport: { width: 430, height: 873 }, isMobile: true, hasTouch: true });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.route(/^https?:\/\//, (r) => r.abort());
    await pg.addInitScript(({ standalone, screenH }) => { try { Object.defineProperty(navigator, 'standalone', { get: () => standalone }); Object.defineProperty(screen, 'height', { get: () => screenH }); Object.defineProperty(screen, 'width', { get: () => 430 }); } catch (e) {} }, { standalone, screenH });
    await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(700);
    await pg.evaluate((zoom) => { window.isTest = false; window.studentInfo = { id: 'S1', lumen_rec_code: 'AAA111', name: '○○○', grade: '중학교 1학년', group: 'M4' }; try { localStorage.setItem('lumen_news_seen', '{}'); } catch (e) {}
      go('screen-home'); const n = document.getElementById('btabs'); if (n) n.style.display = 'grid'; if (zoom) { document.body.style.zoom = zoom; } iosGapFix(); }, zoom || 0);
    await pg.waitForTimeout(300);
    const m = await pg.evaluate(() => { const de = document.documentElement, n = document.getElementById('btabs'), h = document.getElementById('screen-home'); const r = n.getBoundingClientRect(), hr = h.getBoundingClientRect(); return { on: de.classList.contains('iosgap-on'), gap: de.style.getPropertyValue('--iosgap'), tabBottom: Math.round(r.bottom), homeBottom: Math.round(hr.bottom), inner: window.innerHeight, ver: STU_VER }; });
    await ctx.close(); return { m, errs };
  };
  let o = await open(true, 932);
  t('버전 v2-169', o.m.ver === 'v2-169');
  t('① 홈 화면 앱 · 화면 932 인데 873 이라고 알려 줌 → 모자란 59px 를 잡음', o.m.on && o.m.gap === '59px', JSON.stringify(o.m));
  t('① 아래 탭 줄 바닥이 진짜 화면 끝(932)까지 내려감 · 홈 화면 높이도 932', o.m.tabBottom === 932 && o.m.homeBottom === 932, JSON.stringify(o.m));
  o = await open(true, 932, 1.1);
  t('② 글씨 크게(1.1배)여도 탭 줄 바닥이 932 (±1)', o.m.on && Math.abs(o.m.tabBottom - 932) <= 1, JSON.stringify(o.m));
  o = await open(true, 873);
  t('③ 높이가 맞는 아이폰(차이 0)은 그대로 — 탭 줄 바닥 873', !o.m.on && o.m.tabBottom === 873, JSON.stringify(o.m));
  o = await open(false, 932);
  t('④ 사파리로 연 경우(홈 화면 앱 아님)는 그대로', !o.m.on && o.m.tabBottom === 873, JSON.stringify(o.m));
  o = await open(true, 1100);
  t('⑤ 차이가 너무 크면(227px) 건드리지 않음', !o.m.on && o.m.tabBottom === 873, JSON.stringify(o.m));
  t('페이지 오류 없음', o.errs.length === 0, o.errs.join('|'));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
