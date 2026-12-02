#!/usr/bin/env node
/* 학원앱 v19-208 검사 — 🔁 매쓰플랫 반 → 학원앱 반 맞추기 (가짜 학생 · 가짜 서버 · 외부망 차단)
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19208.js lumen_v19-208.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-208.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const STU = [{ id: 'S1', name: '○○○1', group: 'M530', lumen_rec_code: 'AAA111' }, { id: 'S2', name: '○○○2', group: 'M7', lumen_rec_code: 'AAA222' }, { id: 'S3', name: '○○○3', group: 'T630', lumen_rec_code: 'AAA333' },
  { id: 'S4', name: '○○○4', group: 'T3', lumen_rec_code: 'AAA444' }, { id: 'S5', name: '○○○5', group: 'X9', lumen_rec_code: 'AAA555' }, { id: 'S6', name: '○○○6', group: 'M7', lumen_rec_code: 'AAA666', withdrawn: true }];
const SYNC = { at: '2026-12-02T10:00:00Z', byCode: { AAA111: 'M730', AAA222: 'M730', AAA333: 'T6', AAA444: 'T3', AAA666: 'M730' }, groups: ['M730', 'T3', 'T6'], days: { M730: [1, 3, 5], T6: [2, 4, 6], T3: [1, 1] } };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1300, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(({ STU, SYNC }) => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.T = { store: { mf_group_sync: SYNC }, toast: [] };
    const mk = () => { const b = { k: null, select() { return b; }, eq(c, v) { b.k = v; return b; }, in() { return b; }, or() { return b; }, like() { return b; }, order() { return b; }, limit() { return b; }, maybeSingle() { b.one = 1; return b; }, single() { b.one = 1; return b; }, upsert() { return Promise.resolve({ error: null }); },
      then(r, j) { const v = b.k && T.store[b.k] !== undefined ? { key: b.k, value: JSON.parse(JSON.stringify(T.store[b.k])) } : null; return Promise.resolve({ data: b.one ? v : (v ? [v] : []), error: null }).then(r, j); } }; return b; };
    const cli = { from: mk, rpc: () => Promise.resolve({}), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, storage: { from: () => ({ list: () => Promise.resolve({ data: [] }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) } };
    window.getSupaClient = () => cli; window.plSb = () => cli; window.fetch = () => Promise.reject(new Error('외부망 차단')); window.plToast = (m) => T.toast.push(m);
    students.length = 0; JSON.parse(JSON.stringify(STU)).forEach((s) => students.push(s)); localStorage.setItem('or_studentdb', JSON.stringify(students));
    groupList = ['M530', 'M7', 'T3', 'T630', 'X9']; localStorage.setItem('or_groups', JSON.stringify(groupList));
    groupDays = { M530: [1, 3, 5], M7: [1, 3, 5], T3: [2, 4], T630: [2, 4, 6], X9: [0] }; saveGroupDays();
    try { localStorage.removeItem('lumen_grpsync_at'); } catch (e) {}
    gsyCheck();
  }, { STU, SYNC });
  await pg.waitForTimeout(500);
  const r = await pg.evaluate(() => ({ g: students.map((s) => s.name.slice(-1) + ':' + s.group).join(' '), list: groupList.slice(), days: JSON.parse(JSON.stringify(groupDays)), stamp: localStorage.getItem('lumen_grpsync_at'), toast: T.toast.slice(), saved: JSON.parse(localStorage.getItem('or_studentdb')).map((s) => s.group).join(','), last: GSY.last }));
  t('부품이 붙음 · 버전 v19-208', await pg.evaluate(() => typeof gsyApply === 'function' && APP_VER === 'v19-208'));
  t('① 코드가 맞는 재원생 반이 바뀜(M530·M7 → M730 · T630 → T6) · 같은 반(T3)·표에 없는 학생(X9)은 그대로 · 퇴원생은 안 건드림', r.g === '1:M730 2:M730 3:T6 4:T3 5:X9 6:M7', r.g);
  t('① 등록부에 저장됨', r.saved === 'M730,M730,T6,T3,X9,M7', r.saved);
  t('② 반 목록 = 매쓰플랫 반 + 아직 재원생이 쓰는 옛 반(X9) · 안 쓰는 옛 반(M530·M7·T630)은 빠짐', JSON.stringify(r.list) === JSON.stringify(['M730', 'T3', 'T6', 'X9']), JSON.stringify(r.list));
  t('③ 수업 요일: 이미 있던 T3 는 그대로[2,4] · 새 반은 보내 준 값 · 옛 반 요일은 지움', JSON.stringify(r.days) === JSON.stringify({ M730: [1, 3, 5], T3: [2, 4], T6: [2, 4, 6], X9: [0] }), JSON.stringify(r.days));
  t('④ 알림 한 번 «매쓰플랫 반에 맞췄어요 — 학생 3명 · 반 목록» · 적용 표시 남김', r.toast.length === 1 && /학생 3명 · 반 목록/.test(r.toast[0]) && r.stamp === '2026-12-02T10:00:00Z', JSON.stringify([r.toast, r.stamp]));
  await pg.evaluate(() => { students[0].group = 'M4'; T.toast = []; gsyCheck(); }); await pg.waitForTimeout(400);
  t('⑤ 같은 묶음은 다시 적용하지 않음(원장이 그 뒤 손으로 바꾼 반을 되돌리지 않는다)', await pg.evaluate(() => students[0].group === 'M4' && T.toast.length === 0));
  await pg.evaluate(() => { T.store.mf_group_sync.at = '2026-12-09T00:00:00Z'; gsyCheck(); }); await pg.waitForTimeout(400);
  t('⑥ 새 묶음(at 이 다름)이 오면 다시 적용', await pg.evaluate(() => students[0].group === 'M730' && localStorage.getItem('lumen_grpsync_at') === '2026-12-09T00:00:00Z'));
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
