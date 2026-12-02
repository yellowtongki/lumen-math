#!/usr/bin/env node
/* 🆕 «새로 생겼어요» 소식 창 검사 — 학생앱 v2-167 · 학부모앱 v1-44 (같은 부품 modules/appnews.js)
 *   가짜 서버 · 외부망 차단 · 가짜 학생 AAA111
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_appnews.js [student_v2-167.html] [parent_v1-44.html]  (NEWS_SHOT=폴더 → 그림) */
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const STU = path.resolve(process.argv[2] || path.join(ROOT, 'student_v2-167.html')), PAR = path.resolve(process.argv[3] || path.join(ROOT, 'parent_v1-44.html'));
const SHOT = process.env.NEWS_SHOT || '';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const NEWS = {
  student: [
    { id: '2026-12-01', date: '12월 1일', until: '2099-01-01', items: [{ ic: '📚', t: '플래너 랭킹에 숙제 점수', d: '숙제 체크를 내고 선생님 확인을 받으면 점수가 더해져요.', go: 'screen-planner-score', goLabel: '내 플래너 점수 보기' }, { ic: '🎁', t: '무료 플래너 기준 300점', d: '200점에서 올랐어요.' }] },
    { id: '2026-11-01', date: '11월 1일', until: '2026-11-15', items: [{ ic: '🕰', t: '기한 지난 소식', d: '안 떠야 한다' }] },
    { id: '2026-11-20', date: '11월 20일', items: [{ ic: '👀', t: '이미 본 소식', d: '안 떠야 한다' }] } ],
  parent: [{ id: '2026-12-01', date: '12월 1일', items: [{ ic: '📓', t: '플래너 기록에 숙제 점수', d: '이번 달 플래너 점수와 날짜별 숙제 점수를 볼 수 있어요.', go: 'planner', goLabel: '플래너 기록 보기' }] }] };
const modal = (pg) => pg.evaluate(() => { const w = document.getElementById('apn-wrap'); if (!w || w.style.display === 'none' || !w.innerHTML) return null;
  return { txt: w.innerText.replace(/\s+/g, ' '), items: w.querySelectorAll('.apn-it').length, go: w.querySelectorAll('.apn-go').length, btn: Array.from(w.querySelectorAll('.apn-ft button')).map((b) => b.textContent) }; });
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  /* ── 학생앱 ── */
  const openStu = async (ls) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.route(/^https?:\/\//, (r) => r.abort());
    await pg.addInitScript((ls) => { try { Object.keys(ls).forEach((k) => localStorage.setItem(k, ls[k])); } catch (e) {} }, ls || {});
    await pg.goto('file://' + STU, { waitUntil: 'load' }); await pg.waitForTimeout(800);
    await pg.evaluate((NEWS) => {
      window.__W = []; window.__ST = { app_news: NEWS };
      window.sb = { from() { const b = { k: null, select() { return b; }, in() { return b; }, eq(c, v) { if (c === 'key') b.k = v; return b; }, or() { return b; }, gte() { return b; }, lte() { return b; }, lt() { return b; }, gt() { return b; }, neq() { return b; }, is() { return b; }, not() { return b; }, like() { return b; }, ilike() { return b; }, range() { return b; }, order() { return b; }, limit() { return b; },
          single() { b.one = 1; return b; }, maybeSingle() { b.one = 1; return b; }, upsert(r) { __W.push(r.key); __ST[r.key] = r.value; return Promise.resolve({ data: null, error: null }); }, insert() { return Promise.resolve({ error: null }); },
          then(r, j) { const v = b.k && __ST[b.k] !== undefined ? { key: b.k, value: __ST[b.k] } : null; return Promise.resolve({ data: b.one ? v : (v ? [v] : []), error: null }).then(r, j); } }; return b; },
        storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) }, channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, rpc: () => Promise.resolve({}) };
      window.isTest = false; window.studentInfo = { id: 'S1', lumen_rec_code: 'AAA111', name: '○○○', grade: '중학교 1학년', group: 'M4' };
      go('screen-home');
    }, NEWS);
    await pg.waitForTimeout(2600);
    return { pg, errs, ctx };
  };
  let o = await openStu({ lumen_news_seen: JSON.stringify({ '2026-11-20': 'x' }) });
  t('학생앱 버전 v2-167', (await o.pg.evaluate(() => STU_VER)) === 'v2-167');
  let m = await modal(o.pg);
  t('① 홈을 열면 소식 창이 뜬다 · 안 본 12/1 묶음만(기한 지난 것 · 본 것 빼고)', !!m && m.items === 2 && /12월 1일/.test(m.txt) && !/기한 지난|이미 본/.test(m.txt), JSON.stringify(m));
  t('① 단추: 오늘 하루 안 보기 · 확인 · 바로 가기 1개', !!m && m.btn.join('|') === '오늘 하루 안 보기|확인' && m.go === 1, JSON.stringify(m && m.btn));
  if (SHOT) await o.pg.screenshot({ path: path.join(SHOT, 'news_student.png') });
  await o.pg.evaluate(() => document.querySelector('.apn-go').click()); await o.pg.waitForTimeout(500);
  const after = await o.pg.evaluate(() => ({ closed: !document.getElementById('apn-wrap').innerHTML, scr: document.getElementById('screen-planner-score').classList.contains('active'), range: plannerScoreRange, seen: JSON.parse(localStorage.getItem('lumen_news_seen') || '{}'), w: __W.slice(), sv: __ST['news_read_AAA111'] }));
  t('② 「바로 가기」 → 창 닫힘 · 내 플래너 점수 화면(이번 달)', after.closed && after.scr && after.range === 'month', JSON.stringify(after));
  t('② 읽음 기록: 이 기기 + 서버 news_read_AAA111', !!after.seen['2026-12-01'] && after.w.indexOf('news_read_AAA111') >= 0 && after.sv && after.sv.seen && !!after.sv.seen['2026-12-01'] && !!after.sv.student, JSON.stringify(after.sv));
  t('학생앱 페이지 오류 없음', o.errs.length === 0, o.errs.join(' | ')); await o.ctx.close();
  /* 이미 다 본 기기 */
  o = await openStu({ lumen_news_seen: JSON.stringify({ '2026-12-01': 'x', '2026-11-20': 'x' }) });
  t('③ 다 본 기기에서는 안 뜬다', (await modal(o.pg)) === null); await o.ctx.close();
  /* 오늘 하루 안 보기 */
  o = await openStu({});
  await o.pg.evaluate(() => apnSnooze()); await o.pg.waitForTimeout(200);
  const sn = await o.pg.evaluate(() => ({ closed: !document.getElementById('apn-wrap').innerHTML, snz: localStorage.getItem('lumen_news_snooze'), seen: localStorage.getItem('lumen_news_seen'), w: __W.length }));
  t('④ 「오늘 하루 안 보기」 → 닫힘 · 읽음으로 치지 않음(내일 다시)', sn.closed && /^\d{4}-\d{2}-\d{2}$/.test(sn.snz) && !sn.seen && sn.w === 0, JSON.stringify(sn));
  const snz = sn.snz; await o.ctx.close();
  o = await openStu({ lumen_news_snooze: snz });
  t('④ 같은 날 다시 열면 안 뜬다', (await modal(o.pg)) === null); await o.ctx.close();
  o = await openStu({ lumen_news_snooze: '2026-01-01' });
  t('④ 다른 날이면 다시 뜬다 · 「확인」 → 닫힘 + 읽음', !!(await modal(o.pg)) && await o.pg.evaluate(() => { apnOk(); return !document.getElementById('apn-wrap').innerHTML && !!JSON.parse(localStorage.getItem('lumen_news_seen'))['2026-12-01']; })); await o.ctx.close();
  /* ── 학부모앱 ── */
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', deviceScaleFactor: SHOT ? 2 : 1 });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.addInitScript((NEWS) => {
    window.__W = [];
    window.__STORE = { or_studentdb: [{ id: 's1', name: '홍길동', lumen_rec_code: 'AAA111', grade: '중학교 2학년', group: 'T5', lumen_planner: {}, lumen_hw: {} }], lumen_group_days: { T5: [1, 3, 5] }, app_news: NEWS };
    const mk = (tbl) => { const b = { f: [], one: false, select() { return b; }, eq(k, v) { if (k === 'key') b.f.push((x) => x === v); return b; }, in(k, a) { if (k === 'key') b.f.push((x) => a.indexOf(x) >= 0); return b; },
      like() { return b; }, ilike() { return b; }, or() { return b; }, order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, not() { return b; }, is() { return b; },
      single() { b.one = true; return b; }, maybeSingle() { b.one = true; return b; }, update() { return b; }, delete() { return b; }, insert() { return Promise.resolve({ error: null }); },
      upsert(row) { (Array.isArray(row) ? row : [row]).forEach((r) => { __W.push(r.key); __STORE[r.key] = r.value; }); return Promise.resolve({ error: null }); },
      then(r, j) { let data = []; if (tbl === 'lumen_store') data = Object.keys(__STORE).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(__STORE[k])) })); if (b.one) data = data[0] || null; return Promise.resolve({ data, error: null }).then(r, j); } }; return b; };
    const fake = { from: mk, rpc: () => Promise.resolve({ data: null }), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }), createSignedUrl: () => Promise.resolve({ data: null }) }) } };
    Object.defineProperty(window, 'supabase', { configurable: false, get: () => ({ createClient: () => fake }), set: () => {} });
  }, NEWS);
  await pg.goto('file://' + PAR, { waitUntil: 'load' }); await pg.waitForTimeout(600);
  t('⑤ 학부모앱: 로그인 전에는 안 뜬다', (await modal(pg)) === null);
  await pg.fill('#pcode', 'AAA111'); await pg.click('.login button'); await pg.waitForTimeout(2800);
  t('학부모앱 버전 v1-44', (await pg.evaluate(() => PAR_VER)) === 'v1-44');
  m = await modal(pg);
  t('⑤ 로그인 뒤 학부모용 소식 1개(학생용 글은 없음)', !!m && m.items === 1 && /플래너 기록에 숙제 점수/.test(m.txt) && !/무료 플래너 기준/.test(m.txt), JSON.stringify(m));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'news_parent.png') });
  await pg.evaluate(() => document.querySelector('.apn-go').click()); await pg.waitForTimeout(400);
  const pa = await pg.evaluate(() => ({ tab: P.tab, w: __W.slice(), sv: __STORE['news_read_AAA111'] }));
  t('⑤ 「플래너 기록 보기」 → 플래너 탭 · 서버 읽음(parent)', pa.tab === 'planner' && pa.w.indexOf('news_read_AAA111') >= 0 && pa.sv && !!pa.sv.parent && !!pa.sv.seen['2026-12-01'], JSON.stringify(pa));
  t('학부모앱 페이지 오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
