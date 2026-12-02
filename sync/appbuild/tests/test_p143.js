#!/usr/bin/env node
/* 학부모앱 v1-43 검사 — 📓 플래너 기록: 이번 달 플래너 점수(매일 · 주간 · 숙제) · 날짜별 숙제 점수 · 바뀐 규칙 · 등수 없음
 *   가짜 서버 · 외부망 차단 · 가짜 이름(홍길동 AAA111) · 2026-12-15 고정
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_p143.js parent_v1-43.html  (P143_SHOT=파일.png → 그림) */
const { chromium } = require('playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'parent_v1-43.html'));
const SHOT = process.env.P143_SHOT || '';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
async function open(br, group, days){
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR', deviceScaleFactor: SHOT ? 2 : 1 });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.clock.setFixedTime(new Date('2026-12-15T20:00:00+09:00'));
  await pg.addInitScript((M) => {
    window.__KEYS = []; window.__W = [];
    var pl = {}; for (var i = 1; i <= 12; i++) pl['2026.12.' + (i < 10 ? '0' : '') + i] = 10; pl['2026.11.30'] = 9;   /* 12월 매일 120 */
    var gd = {}; gd[M.group] = M.days;
    window.__STORE = {
      or_studentdb: [{ id: 's1', name: '홍길동', lumen_rec_code: 'AAA111', grade: '중학교 2학년', group: M.group, lumen_planner: pl,
        lumen_hw: { '2026-11-27': { p: 100, c: 100, w: 100 }, '2026-12-02': { p: 100, c: 100, w: 100 }, '2026-12-04': { p: 100, c: 100, w: 60 }, '2026-12-09': 'done', '2026-12-11': { p: 30, c: 0, w: 0 } } }],
      lumen_group_days: gd,
      student_planner_AAA111: { studentId: 's1', scores: {}, weekly: { '2026-11-23': { t: 9 }, '2026-11-30': { t: 15 }, '2026-12-07': { t: 18 } } } };   /* 일요일 11/29(11월) · 12/6 · 12/13 → 33 */
    const mk = (tbl) => { const b = { f: [], op: 'select', one: false,
      select() { return b; }, eq(k, v) { if (k === 'key') { __KEYS.push(v); b.f.push((x) => x === v); } return b; },
      in(k, a) { if (k === 'key') { a.forEach((x) => __KEYS.push(x)); b.f.push((x) => a.indexOf(x) >= 0); } return b; },
      like() { return b; }, ilike() { return b; }, or() { return b; }, order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, not() { return b; }, is() { return b; },
      single() { b.one = true; return b; }, maybeSingle() { b.one = true; return b; },
      update() { b.op = 'u'; __W.push(tbl + ':update'); return b; }, delete() { b.op = 'd'; __W.push(tbl + ':delete'); return b; }, insert() { __W.push(tbl + ':insert'); return Promise.resolve({ error: null }); },
      upsert(row) { (Array.isArray(row) ? row : [row]).forEach((r) => __W.push(tbl + ':' + r.key)); return Promise.resolve({ error: null }); },
      then(r, j) { let data = [];
        if (tbl === 'lumen_store' && b.op === 'select') data = Object.keys(__STORE).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(__STORE[k])) }));
        if (b.one) data = data[0] || null;
        return Promise.resolve({ data, error: null }).then(r, j); } }; return b; };
    const fake = { from: mk, rpc: () => Promise.resolve({ data: null }), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
      storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), upload: () => Promise.resolve({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), createSignedUrl: () => Promise.resolve({ data: null }) }) } };
    const sbo = { createClient: () => fake };
    Object.defineProperty(window, 'supabase', { configurable: false, get: () => sbo, set: () => {} });
  }, { group, days });
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(600);
  await pg.fill('#pcode', 'AAA111'); await pg.click('.login button'); await pg.waitForTimeout(900);
  return { pg, errs, ctx };
}
const read = (pg) => pg.evaluate(() => { const q = (s) => document.querySelector(s); const p = q('.p43'); if (!p) return null;
  return { big: q('.p43sum .b').innerText.replace(/\s+/g, ''), chips: Array.from(document.querySelectorAll('.p43sum .chips span')).map((x) => x.innerText.replace(/\s+/g, ' ')), free: q('.p43sum .free').innerText,
    head: q('.p43card .t').innerText.replace(/\s+/g, ' '), rows: Array.from(document.querySelectorAll('.p43card .r')).map((x) => x.innerText.replace(/\s+/g, ' ')), note: q('.p43note').innerText.replace(/\s+/g, ' '), all: p.innerText,
    afterCal: !!(q('.cal').compareDocumentPosition(p) & 4) }; });
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let o = await open(br, 'T5', [1, 3, 5]);
  t('버전 v1-43', (await o.pg.evaluate(() => PAR_VER)) === 'v1-43');
  t('주간 점수 자료(student_planner_<코드>)를 읽음', await o.pg.evaluate(() => __KEYS.indexOf('student_planner_AAA111') >= 0 && !!P.spl));
  await o.pg.evaluate(() => goTab('planner')); await o.pg.waitForTimeout(300);
  let c = await read(o.pg);
  /* 주 3일 반: 12 + 10(100/100/60 → 10.4) + 12(done) + 1(30/0/0 → 1.2) = 35 */
  t('① 달력 아래에 플래너 점수 카드', !!c && c.afterCal, JSON.stringify(c));
  t('① 합계 188점 = 매일 120 + 주간 33 + 숙제 35', !!c && c.big === '188점' && /매일 120/.test(c.chips[0]) && /주간 33/.test(c.chips[1]) && /숙제 35/.test(c.chips[2]), JSON.stringify(c && [c.big, c.chips]));
  t('① 무료 플래너 기준 300점까지 112점', !!c && /300점까지 112점/.test(c.free), c && c.free);
  t('② 숙제 점수 35점 / 144 · 날짜별 4줄(최근이 위) · 11월 칸은 없음', !!c && /35점 \/ 144/.test(c.head) && c.rows.length === 4 && /^12\/11 금/.test(c.rows[0]) && /\+1$/.test(c.rows[0]) && /^12\/9 수/.test(c.rows[1]) && /\+12$/.test(c.rows[1]) && /풀이 100 · 채점 100 · 오답 60/.test(c.rows[2]) && /\+10$/.test(c.rows[2]) && /^12\/2 수/.test(c.rows[3]), JSON.stringify(c && c.rows));
  t('③ 바뀐 규칙 안내: 12월부터 · 한 번에 최대 12점 · 한 달 144점 · 해온 비율', !!c && /12월부터 플래너 점수에 숙제 점수/.test(c.note) && /최대 12점/.test(c.note) && /144점/.test(c.note) && /해온 비율/.test(c.note), c && c.note);
  t('④ 등수·순위 글 없음', !!c && !/위|등수|순위|랭킹/.test(c.all.replace(/최대|위에|위해/g, '')), c && c.all);
  if (SHOT) { await o.pg.evaluate(() => { const p = document.querySelector('.p43'); if (p) p.scrollIntoView(); }); await o.pg.screenshot({ path: SHOT, fullPage: true }); }
  await o.pg.evaluate(() => plShift(-1)); await o.pg.waitForTimeout(200);
  t('⑤ 11월 달로 넘기면 카드 없음(규칙 전)', (await read(o.pg)) === null);
  await o.pg.evaluate(() => plShift(1)); await o.pg.waitForTimeout(200);
  t('⑤ 12월로 돌아오면 다시 보임', !!(await read(o.pg)));
  t('쓰기 없음(원래 있던 읽음·열림 기록 빼고) · 페이지 오류 없음', (await o.pg.evaluate(() => __W.filter((x) => !/rep_read_|parent_open_/.test(x)).length)) === 0 && o.errs.length === 0, JSON.stringify([await o.pg.evaluate(() => __W), o.errs]));
  await o.ctx.close();
  /* 주 2일 반: 회당 18 → 18 + 16(15.6) + 18 + 2(1.8) = 54 */
  o = await open(br, 'T3', [2, 4]); await o.pg.evaluate(() => goTab('planner')); await o.pg.waitForTimeout(300); c = await read(o.pg);
  t('⑥ 주 2일 반: 회당 18점 → 숙제 54 · 안내 «최대 18점»', !!c && /숙제 54/.test(c.chips[2]) && /최대 18점/.test(c.note), JSON.stringify(c && [c.chips, c.note]));
  await o.ctx.close();
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
