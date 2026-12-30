#!/usr/bin/env node
/* 학생앱 v2-170 검사 — 🚑 리커버리 카드 사유 (why t · h · th · 옛 발행)
 * 실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v2170.js student_v2-170.html [그림폴더] */
const { chromium } = require('playwright');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'student_v2-170.html'), SHOT = process.argv[3] || '';
let pass = 0, fail = 0;
const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  t('버전 v2-170', (await pg.evaluate(() => STU_VER)) === 'v2-170');
  const run = async (item, shot) => {
    const out = await pg.evaluate(async (item) => {
      const dt = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
      isTest = false; studentInfo = { lumen_rec_code: 'C1', name: '가짜' };
      sb = { from: () => ({ select: () => ({ eq: () => ({ single: () => Promise.resolve({ data: { value: { week: dt, date: dt, items: { C1: item } } } }) }) }) }) };
      document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active'));
      const h = document.getElementById('screen-home'); if (h) h.classList.add('active');
      const lo = document.getElementById('login-screen'); if (lo) lo.style.display = 'none';
      await rcvHomeLoad();
      const el = document.getElementById('h3-rcv');
      return { show: el.style.display, ic: el.querySelector('.ic').textContent, txt: el.innerText.replace(/\s+/g, ' '), d: el.querySelectorAll('.rcv170-d').length, bad: el.querySelectorAll('.rcv170-d.bad').length, tags: el.querySelectorAll('.rcv170-tag').length };
    }, item);
    if (SHOT && shot) { try {
      await pg.evaluate(() => { let w = document.getElementById('__shot'); if (w) w.remove(); w = document.createElement('div'); w.id = '__shot';
        w.style.cssText = 'position:fixed;left:0;top:0;width:360px;padding:12px;background:#f4f6fb;z-index:2147483647'; const c = document.getElementById('h3-rcv').cloneNode(true); c.id = ''; w.appendChild(c); document.body.appendChild(w); });
      await (await pg.$('#__shot')).screenshot({ path: path.join(SHOT, shot) });
      await pg.evaluate(() => document.getElementById('__shot').remove());
    } catch (e) { console.log('그림 건너뜀: ' + e.message.split('\n')[0]); } }
    return out;
  };
  const hw = [{ d: '2026-11-27', t: 100, s: 'T' }, { d: '2026-11-29', t: 20, s: 'S' }, { d: '2026-12-02', t: 0, s: 'N' }];
  const a = await run({ name: '가짜', slot: '10:30', units: ['일차부등식 활용'], why: 't', test: { score: 56, date: '2026-12-02' } }, 'rc_t.png');
  t('주간만 — 🔥 · 리커버리 수업 · 주간테스트 56점 · 숙제 칸 없음', a.show === 'flex' && a.ic === '🔥' && /리커버리 수업/.test(a.txt) && /주간테스트 56점/.test(a.txt) && a.d === 0 && /일차부등식/.test(a.txt), JSON.stringify(a));
  const b = await run({ name: '가짜', slot: '', units: [], why: 'h', hw }, 'rc_h.png');
  t('숙제만 — 📚 · 숙제 리커버리 · 칸 3개(덜 끝난 날 2) · ✗', b.show === 'flex' && b.ic === '📚' && /숙제 리커버리/.test(b.txt) && b.d === 3 && b.bad === 2 && /✗/.test(b.txt) && /3번 중 2번 덜 끝남/.test(b.txt) && !/주간테스트/.test(b.txt), JSON.stringify(b));
  const c = await run({ name: '가짜', slot: '09:00', units: ['이차방정식'], why: 'th', hw, test: { score: 48 } }, 'rc_th.png');
  t('둘 다 — 🔥 · 태그 2개 · 밀린 숙제부터 · 이차방정식', c.ic === '🔥' && c.tags === 2 && /밀린 숙제부터/.test(c.txt) && /이차방정식/.test(c.txt) && c.d === 3, JSON.stringify(c));
  const d = await run({ name: '가짜', slot: '', units: ['도형'] }, '');
  t('옛 발행(why 없음) — 지금 문구 그대로 · 태그 없음', d.show === 'flex' && d.tags === 0 && /함께 다질 부분: 도형/.test(d.txt) && d.ic === '🔥', JSON.stringify(d));
  const e = await run({ name: '가짜', slot: '', units: [], why: 't' }, '');
  t('다시 그려도 사유 칸이 겹치지 않음', (await pg.evaluate(() => document.querySelectorAll('#h3-rcv-x').length)) === 1);
  const real = errs.filter((x) => !/^window\.sb\.from/.test(x)); t('페이지 오류 없음(검사용 가짜 서버가 못 받는 요청 빼고)', real.length === 0, real.join(' | '));
  console.log('\n' + pass + '/' + (pass + fail) + (fail ? ' ❌' : ' ✅'));
  await br.close(); process.exit(fail ? 1 : 0);
})();
