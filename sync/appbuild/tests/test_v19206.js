#!/usr/bin/env node
/* 학원앱 v19-206 검사 — 📚 숙제 점수 → 플래너 랭킹 합산 (한 달 144점)
 *   ① 회당 만점: 주 3일 반 12 · 주 2일 반 18   ② 칸 점수(풀이+채점+오답 평균) · 11월 칸은 0 · 한 달 144 상한
 *   ③ 발행 랭킹 합계·hw·hwN·hwPer · 11월 줄에는 hw 없음 · 순위 뒤집힘   ④ 입력 표 합계 · 🏆 랭킹 화면 «숙제 n» · 🎁 300점 · 안내 글
 *   ⑤ 숙제체크 칸 저장(hwcSave) → 몇 초 뒤 planner_ranking_<이번 달> 다시 올림 · 11월 칸 저장은 안 올림
 *   가짜 학생 · 가짜 서버(lumen_store 흉내) · 외부망 차단 — 실서버에 쓰지 않는다.
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19206.js lumen_v19-206.html [그림.png] */
const { chromium } = require('playwright');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-206.html'), SHOT = process.argv[3] || '';
const WANT = (FILE.match(/v19-\d+/) || ['v19-206'])[0];
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const now = new Date(), YM = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0'), YMD = YM.replace('-', '.');
const d = (n) => YM + '-' + String(n).padStart(2, '0');
const full = { p: 100, c: 100, w: 100 };
const pl = (n, sc) => { const o = {}; for (let i = 1; i <= n; i++) o[YMD + '.' + String(i).padStart(2, '0')] = sc; return o; };
const STUDENTS = [
  /* S1 플래너만(28일×10=280) · 숙제 확정 1번 30/30/30 → 4점 → 284 */
  { id: 'S1', name: '○○○1', grade: '중학교 3학년', group: 'M4', lumen_rec_code: 'AAA111', lumen_planner: pl(28, 10), lumen_hw: { [d(2)]: { p: 30, c: 30, w: 30 } } },
  /* S2 플래너 24일×10=240 · 숙제 6번 만점 72 → 312 (역전 · 🎁) */
  { id: 'S2', name: '○○○2', grade: '중학교 1학년', group: 'M4', lumen_rec_code: 'AAA222', lumen_planner: pl(24, 10), lumen_hw: { [d(1)]: full, [d(3)]: full, [d(5)]: full, [d(8)]: full, [d(10)]: full, [d(12)]: full, '2026-11-27': full } },
  /* S3 주 2일 반 · 숙제 2번(만점 18 · 100/60/30 → 11) */
  { id: 'S3', name: '○○○3', grade: '초등학교 5학년', group: 'T3', lumen_rec_code: 'BBB333', lumen_planner: pl(10, 8), lumen_hw: { [d(2)]: full, [d(4)]: { p: 100, c: 60, w: 30 } } },
  /* S4 상한: 13번 만점 = 156 → 144 */
  { id: 'S4', name: '○○○4', grade: '중학교 1학년', group: 'M4', lumen_rec_code: 'AAA444', lumen_planner: {}, lumen_hw: (() => { const o = {}; for (let i = 1; i <= 13; i++) o[d(i * 2)] = full; return o; })() },
  /* S5 옛 글자값 'done' = 100/100/100 */
  { id: 'S5', name: '○○○5', grade: '중학교 1학년', group: 'M4', lumen_rec_code: 'AAA555', lumen_planner: {}, lumen_hw: { [d(3)]: 'done', [d(5)]: 'weak' } }
];
const STORE = { lumen_group_days: { M4: [1, 3, 5], T3: [2, 4] } };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: SHOT ? 2 : 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(({ STORE, STUDENTS }) => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    const clone = (v) => JSON.parse(JSON.stringify(v));
    window.T = { store: clone(STORE), ups: [] };
    const mk = (tbl) => {
      const b = { f: [], one: false,
        select() { return b; }, eq(k, v) { b.f.push((x) => x === v); return b; }, in(k, a) { b.f.push((x) => a.indexOf(x) >= 0); return b; },
        like(k, p) { const pre = p.replace(/%$/, ''); b.f.push((x) => x.indexOf(pre) === 0); return b; },
        or(str) { const cs = String(str).split(',').map((c) => { const m = c.match(/^key\.(like|eq)\.(.*)$/); if (!m) return () => false; if (m[1] === 'eq') return (x) => x === m[2]; const pre = m[2].replace(/%$/, ''); return (x) => x.indexOf(pre) === 0; }); b.f.push((x) => cs.some((fn) => fn(x))); return b; },
        order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, not() { return b; }, filter() { return b; }, is() { return b; },
        single() { b.one = true; return b; }, maybeSingle() { b.one = true; return b; }, update() { return b; }, delete() { return b; },
        insert() { return Promise.resolve({ data: null, error: null }); },
        upsert(row) { const arr = Array.isArray(row) ? row : [row]; T.ups.push({ tbl, keys: arr.map((r) => r.key) }); if (tbl === 'lumen_store') arr.forEach((r) => { T.store[r.key] = clone(r.value); }); return Promise.resolve({ data: null, error: null }); },
        then(r, j) { if (tbl !== 'lumen_store') return Promise.resolve({ data: b.one ? null : [], error: null }).then(r, j);
          const data = Object.keys(T.store).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: clone(T.store[k]), updated_at: '2026-12-01T00:00:00Z' }));
          return Promise.resolve({ data: b.one ? (data[0] || null) : data, error: null }).then(r, j); } };
      return b; };
    const cli = { from: mk, rpc: () => Promise.resolve({ data: null, error: null }), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
      storage: { from: () => ({ upload: (p) => Promise.resolve({ data: { path: p }, error: null }), getPublicUrl: (p) => ({ data: { publicUrl: 'about:blank#' + p } }), list: () => Promise.resolve({ data: [], error: null }) }) } };
    window.getSupaClient = () => cli; window.plSb = () => cli;
    window.supaSetItem = (k, v) => { T.store[k] = clone(v); T.ups.push({ tbl: 'lumen_store', keys: [k] }); return Promise.resolve(true); };
    window.fetch = () => Promise.reject(new Error('외부망 차단')); window.confirm = () => true; window.alert = () => {};
    students.length = 0; clone(STUDENTS).forEach((s) => students.push(s)); try { localStorage.setItem('or_studentdb', JSON.stringify(students)); } catch (e) {}
  }, { STORE, STUDENTS });
  await pg.evaluate(() => { try { rk113LsSet('lumen_plw_pub_stamp', rk113Stamp()); } catch (e) {} });   /* 플래너 화면을 열 때 한 번 도는 자동 올리기(v19-113)는 이 검사에서 끈다 */
  await pg.evaluate(() => plwLoad()); await pg.waitForTimeout(300);
  t('버전 ' + WANT, (await pg.evaluate(() => APP_VER)) === WANT);
  t('부품이 붙음 · 주간 자료 읽힘', await pg.evaluate(() => typeof PHW === 'object' && PHW.MAX === 144 && PHW.FROM === '2026-12' && PHW.FREE === 300 && PWB.loaded));
  const S = (id) => `students.find(function(x){return x.id==='${id}';})`;
  const per = await pg.evaluate(`[phwPer(${S('S1')}), phwPer(${S('S3')}), phwN(${S('S1')}), phwN(${S('S3')})]`);
  t('① 회당 만점: 주 3일 반 12점(12회) · 주 2일 반 18점(8회)', per[0] === 12 && per[1] === 18 && per[2] === 12 && per[3] === 8, JSON.stringify(per));
  t('① 요일 자료가 없어도 T3 는 8회', await pg.evaluate(`(function(){ var k=PWB.days; PWB.days={}; var r=[phwN({group:'T3'}), phwN({group:'M4'})]; PWB.days=k; return r[0]===8&&r[1]===12; })()`));
  const m = await pg.evaluate(`['S1','S2','S3','S4','S5'].map(function(id){ var s=students.find(function(x){return x.id===id;}); var r=phwMonth(s,'${YM}'); return [r.pt,r.n]; })`);
  t('② S1 30/30/30 한 번 → 4점', m[0][0] === 4 && m[0][1] === 1, JSON.stringify(m[0]));
  t('② S2 만점 6번 → 72점 (11월 칸은 안 셈)', m[1][0] === 72 && m[1][1] === 6, JSON.stringify(m[1]));
  t('② S3 주 2일 반: 18 + (100/60/30 → 11) = 29', m[2][0] === 29 && m[2][1] === 2, JSON.stringify(m[2]));
  t('② S4 13번 만점 156 → 상한 144', m[3][0] === 144 && m[3][1] === 13, JSON.stringify(m[3]));
  t('② S5 옛 글자값 done=12 · weak=0', m[4][0] === 12 && m[4][1] === 2, JSON.stringify(m[4]));
  t('② 11월은 0점(규칙 전)', await pg.evaluate(`phwMonth(${S('S2')},'2026-11').pt===0 && phwRange(${S('S2')},'2026-11-01','2026-11-30')===0`));
  t('② 기간 합: 이번 달 1~5일 S2 = 36', (await pg.evaluate(`phwRange(${S('S2')},'${d(1)}','${d(5)}')`)) === 36);
  const rk = await pg.evaluate(`calcPlannerRankingForMonth('${YM}').map(function(r){ return { id:r.id, rank:r.rank, total:r.total, daily:r.daily, hw:r.hw, hwN:r.hwN, hwPer:r.hwPer }; })`);
  const by = {}; rk.forEach((r) => { by[r.id] = r; });
  t('③ 랭킹 합계 = 매일 + 주간 + 숙제 (S2 240+72=312 · S1 280+4=284)', by.S2 && by.S2.total === 312 && by.S2.hw === 72 && by.S1.total === 284 && by.S1.hw === 4, JSON.stringify(rk));
  t('③ 숙제로 순위 뒤집힘: S2 1위 · S1 2위', by.S2.rank === 1 && by.S1.rank === 2, JSON.stringify(rk));
  t('③ 줄에 hwN · hwPer(12 / 18)', by.S2.hwN === 6 && by.S2.hwPer === 12 && by.S3.hwPer === 18 && by.S3.total === 80 + 29, JSON.stringify(by.S3));
  t('③ 플래너 0점이어도 숙제 점수만으로 줄에 나옴(S4 144)', by.S4 && by.S4.total === 144);
  const nov = await pg.evaluate(`(function(){ var s=${S('S2')}; s.lumen_planner['2026.11.20']=9; var r=calcPlannerRankingForMonth('2026-11'); delete s.lumen_planner['2026.11.20']; return r; })()`);
  t('③ 11월 랭킹은 그대로: hw 칸 없음 · 합계 9', nov.length === 1 && nov[0].total === 9 && nov[0].hw === undefined, JSON.stringify(nov));
  const g = await pg.evaluate(`plrGridTotal(${S('S2')},'${YMD}',240,'')`);
  t('④ 입력 표 합계 312 · «숙제 72»', />312</.test(g) && /숙제 72/.test(g), g);
  t('④ 입력 표 11월은 숙제 글 없음', !/숙제/.test(await pg.evaluate(`plrGridTotal(${S('S2')},'2026.11',100,'')`)));
  await pg.evaluate(`VIEW='planner'; PLANNER_MONTH='${YMD}'; window.PLANNER_RANK_MODE='month'; void 0`);
  const html = await pg.evaluate(() => rPlannerRanking());
  t('④ 🏆 랭킹 화면: 312점 · 숙제 72 · 숙제 안내 글', /312점/.test(html) && /phw-rk[^>]*>숙제 72</.test(html) && /phw-note/.test(html) && /한 달 만점 144점/.test(html), html.slice(0, 200));
  t('④ 🎁 무료 플래너 300점: S2(312)만 · S1(284)는 없음', (html.match(/phw-free/g) || []).length === 1);
  if (SHOT) { await pg.evaluate((h) => { document.body.innerHTML = '<div style="max-width:760px;margin:0 auto;background:#f1f5f9">' + h + '</div>'; }, html); await pg.screenshot({ path: SHOT, fullPage: true }); await pg.goto('about:blank'); await br.close(); console.log('그림 저장 — 검사는 그림 없이 다시 돌리세요'); return; }
  /* ⑤ 숙제체크 칸 저장 → 랭킹 다시 올림 */
  /* 플래너 화면을 열면 도는 다른 자동 올리기(안 올라간 학생 채우기 등)가 잠잠해질 때까지 기다린다 */
  for (let i = 0, last = -1, same = 0; i < 40 && same < 4; i++) { await pg.waitForTimeout(1000); const n = await pg.evaluate(() => T.ups.length); same = (n === last) ? same + 1 : 0; last = n; }
  await pg.evaluate(() => { T.ups = []; });
  await pg.waitForTimeout(5000);
  t('⑤ (바탕) 아무것도 안 누르면 랭킹을 올리지 않는다', !(await pg.evaluate(() => T.ups.some((u) => u.keys.some((k) => /^planner_ranking_/.test(k))))), JSON.stringify(await pg.evaluate(() => T.ups)));
  await pg.evaluate(`hwcSave(${S('S1')}, '2026-11-28', {p:100,c:100,w:100}); void 0`); await pg.waitForTimeout(5200);
  t('⑤ 11월 칸 저장 → 랭킹 안 올림', !(await pg.evaluate(() => T.ups.some((u) => u.keys.some((k) => /^planner_ranking_/.test(k))))));
  await pg.evaluate(`hwcSave(${S('S1')}, '${d(4)}', {p:100,c:100,w:100}); hwcSave(${S('S1')}, '${d(6)}', {p:100,c:100,w:60}); void 0`);
  t('⑤ 저장 직후엔 아직(몇 초 모음)', !(await pg.evaluate(() => T.ups.some((u) => u.keys.some((k) => /^planner_ranking_/.test(k))))));
  await pg.waitForTimeout(5500);
  const pub = await pg.evaluate((ym) => { const v = T.store['planner_ranking_' + ym]; const n = T.ups.filter((u) => u.keys.indexOf('planner_ranking_' + ym) >= 0).length; const r = v && v.ranking.find((x) => x.id === 'S1'); return { n, r }; }, YM);
  t('⑤ 이번 달 칸 두 번 저장 → 랭킹 한 번 올림 · S1 숙제 4+12+10=26 · 합계 306', pub.n === 1 && pub.r && pub.r.hw === 26 && pub.r.total === 306, JSON.stringify(pub));
  t('⑤ 선생님 확인값 발행(hw_teach_)도 그대로', await pg.evaluate((k) => { const v = T.store['hw_teach_AAA111']; return !!(v && v.byDate && v.byDate[k] && v.byDate[k].p === 100); }, d(4)));
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
