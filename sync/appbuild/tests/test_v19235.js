#!/usr/bin/env node
/* 학원앱 v19-235 검사 — 📤 발행 센터 학생별: 피드백 30건·글 펼치기 · 왼쪽 칸 이름 검색·반별/학년별 · 가짜 자료 · 외부망 차단
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19235.js lumen_v19-235.html   (SHOT=폴더 이면 화면 그림) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-235.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info === undefined ? '' : String(info).slice(0, 400))))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await br.newContext({ viewport: { width: 1500, height: 1000 } });
  await ctx.route(/^https?:\/\//, (r) => r.request().url() === 'http://lumen.test/app.html' ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) }) : r.abort());
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(() => {
    document.getElementById('login-overlay').style.display = 'none'; window.fetch = () => Promise.reject(new Error('차단')); try { localStorage.removeItem('lumen_pubc_by'); } catch (e) {}
    students = [{ id: 's1', name: '가나다', grade: '중학교 1학년', group: 'M3', lumen_rec_code: 'AAAAAA' }, { id: 's2', name: '라마바', grade: '고등학교 1학년', group: 'H1', lumen_rec_code: 'BBBBBB' },
      { id: 's3', name: '사아자', grade: '중학교 1학년', group: 'M4', lumen_rec_code: 'CCCCCC' }, { id: 's4', name: '차카타', grade: '초등학교 6학년', group: 'M3', lumen_rec_code: 'DDDDDD' }, { id: 's5', name: '옛학생', grade: '중학교 3학년', group: 'M5', lumen_rec_code: 'EEEEEE' }];
    const day = (i) => { const d = new Date(Date.now() - i * 864e5); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
    window.__day = day; list.length = 0;
    for (let i = 0; i < 40; i++) list.push({ id: 'a' + i, name: '가나다', date: day(i + 1), comment: '안녕하세요 가나다 ' + i + '번째 글입니다.\n둘째 줄 내용이고\n셋째 줄 내용이며\n넷째 줄 끝문장입니다', ultraApproved: true, ultraDaily: true, testType: '일일테스트', score: 80, pubAt: new Date(Date.now() - i * 864e5).toISOString() });
    [3, 30, 44].forEach((i) => list.push({ id: 'b' + i, name: '라마바', date: day(i), comment: '라마바 ' + i + '일 전 글', ultraApproved: i > 3, ultraDaily: true }));
    list.push({ id: 'c', name: '사아자', date: day(5), comment: '사아자 글', ultraApproved: true, ultraDaily: true });
    list.push({ id: 'd', name: '차카타', date: day(6), comment: '차카타 글', ultraApproved: true, ultraDaily: true });
    list.push({ id: 'e', name: '옛학생', date: day(90), comment: '석 달 전 글', ultraApproved: true, ultraDaily: true });
    PC.loaded = true; PC.loading = false; PC.meta = {}; PC.reads = {}; PC.opens = {}; PC.readDates = {};
    go('home'); VIEW = 'pubc'; renderFuncTab();
  });
  await pg.waitForTimeout(500);
  const left = () => pg.evaluate(() => ({ secs: [...document.querySelectorAll('.left-panel [data-ps5-sec]')].filter((e) => e.style.display !== 'none').map((e) => e.innerText.replace(/\s+/g, ' ').trim()),
    names: [...document.querySelectorAll('.left-panel [data-ps4]')].filter((e) => e.style.display !== 'none').map((e) => e.getAttribute('data-ps4')), q: !!document.getElementById('ps5-q'), seg: (document.querySelector('.ps5-seg button.on') || {}).innerText, none: (document.getElementById('ps5-none') || { style: {} }).style.display }));
  let o = await left();
  t('왼쪽 칸에 검색 칸과 «반별/학년별»', o.q && o.seg === '반별', JSON.stringify(o));
  t('반별 묶음 — 최근 60일 안에 글이 있는 4명(석 달 전 학생은 빠짐)', o.names.length === 4 && o.names.indexOf('옛학생') < 0 && /M3 2명/.test(o.secs.join('|')), JSON.stringify(o));
  await pg.click('.ps5-seg button:nth-child(2)'); await pg.waitForTimeout(300); o = await left();
  t('학년별 — 초6 → 중1 → 고1 순서', o.seg === '학년별' && o.secs.map((s) => s.split(' ')[0]).join() === '초6,중1,고1' && /중1 2명/.test(o.secs.join('|')), o.secs.join('|'));
  t('고른 묶는 기준을 기억한다', await pg.evaluate(() => localStorage.getItem('lumen_pubc_by')) === 'grade');
  await pg.fill('#ps5-q', '사아'); await pg.waitForTimeout(200); o = await left();
  t('검색 — 맞는 이름만 남고 빈 묶음 제목은 숨는다', o.names.join() === '사아자' && o.secs.length === 1 && /중1/.test(o.secs[0]), JSON.stringify(o));
  t('글자를 치는 동안 검색 칸이 그대로 있다(다시 그리지 않음)', await pg.evaluate(() => document.activeElement && document.activeElement.id === 'ps5-q'));
  await pg.fill('#ps5-q', '없는이름'); await pg.waitForTimeout(200); o = await left();
  t('없는 이름이면 «찾는 이름이 없어요»', o.names.length === 0 && o.none === '', JSON.stringify(o));
  await pg.fill('#ps5-q', '라마'); await pg.waitForTimeout(200);
  await pg.evaluate(() => document.querySelector('.left-panel [data-ps4="라마바"]').click()); await pg.waitForTimeout(400);
  o = await pg.evaluate(() => ({ rows: [...document.querySelectorAll('.ps4-row')].map((r) => r.innerText.replace(/\s+/g, ' ')), q: (document.getElementById('ps5-q') || {}).value, vis: [...document.querySelectorAll('.left-panel [data-ps4]')].filter((e) => e.style.display !== 'none').length }));
  t('수업이 적은 학생도 지난 글이 다 보인다(3일·30일·44일 전)', o.rows.length === 3 && /44일 전 글/.test(o.rows[2]), o.rows.join(' || '));
  t('미검토 글에는 «검토하러»', /미검토/.test(o.rows[0]) && /검토하러/.test(o.rows[0]) && /이 날짜 열기/.test(o.rows[1]), o.rows[0]);
  t('학생을 골라도 검색어와 걸러진 목록이 유지된다', o.q === '라마' && o.vis === 1, JSON.stringify({ q: o.q, vis: o.vis }));
  await pg.fill('#ps5-q', ''); await pg.waitForTimeout(150);
  await pg.evaluate(() => document.querySelector('.left-panel [data-ps4="가나다"]').click()); await pg.waitForTimeout(400);
  o = await pg.evaluate(() => { const rs = [...document.querySelectorAll('.ps4-row')], b = rs[0].querySelector('.ps5-txt'); return { n: rs.length, h0: b.getBoundingClientRect().height, ch: b.clientHeight, sh: b.scrollHeight, lh: parseFloat(getComputedStyle(b).lineHeight), meta: rs[0].innerText, last: rs[rs.length - 1].innerText }; });
  t('글이 많은 학생은 새것부터 30건', o.n === 30 && /29번째/.test(o.last), o.n + ' ' + o.last.slice(0, 60));
  t('글은 두 줄까지만 보인다(넷째 줄까지 있는 글이 잘려 있다)', o.ch <= o.lh * 2 + 6 && o.sh > o.ch + 10, o.ch + ' / ' + o.sh + ' / ' + o.lh);
  t('날짜 아래에 시험 종류·점수', /일일테스트 · 80점/.test(o.meta), o.meta.slice(0, 80));
  await pg.click('.ps4-row .ps5-txt'); await pg.waitForTimeout(150);
  let p = await pg.evaluate(() => { const b = document.querySelector('.ps4-row .ps5-txt'); return { h: b.getBoundingClientRect().height, open: b.classList.contains('open'), ex: b.getAttribute('aria-expanded'), txt: b.innerText }; });
  t('글을 누르면 전체가 펼쳐진다', p.open && p.ex === 'true' && p.h > o.h0 + 20 && /넷째 줄 끝문장/.test(p.txt), JSON.stringify({ h: p.h, h0: o.h0 }));
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pubc_235.png' });
  await pg.evaluate(() => render()); await pg.waitForTimeout(200);
  t('다시 그려도 펼친 글은 펼쳐진 채', await pg.evaluate(() => document.querySelector('.ps4-row .ps5-txt').classList.contains('open')));
  t('오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
