#!/usr/bin/env node
/* 학원앱 v19-218 검사 — 🙈 정답 보기 스위치 · 학생별 정답 보기 횟수 · 리커버리 새 자료 저절로 읽기
 *   가짜 자료 · 외부망 차단.   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19218.js lumen_v19-218.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-218.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const o = await pg.evaluate(async () => {
    const out = {};
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.fetch = () => Promise.reject(new Error('외부망 차단')); window.alert = () => {}; window.confirm = () => true;
    students = [{ id: 's1', name: '가나다', lumen_rec_code: 'AAA111', grade: '초등학교 5학년', group: 'E1' },
                { id: 's2', name: '라마바', lumen_rec_code: 'BBB222', grade: '중학교 2학년', group: 'M2' }];
    /* ① 스위치 */
    out.inList = SF_LIST.some((f) => f.k === 'seeans');
    SFA.cfg = {}; SFA.loaded = true;
    out.def = JSON.stringify(sfaOf('seeans'));
    SFA.cfg = { seeans: { on: true, off: [] } };
    out.kept = JSON.stringify(sfaOf('seeans'));
    SFA.cfg = {}; VIEW = 'stufeat'; render();
    out.feat = document.body.innerText;
    /* ② 정답 보기 표 */
    const now = Date.now(), iso = (ms) => new Date(ms).toISOString();
    const at = iso(now - 3600000);
    HWB.loaded = true; HWB.kicked = true; HWB._model = null;
    HWB.scores = {
      AAA111: { a1: { r: 'X', at, seen: iso(now - 3600000 + 20000) }, a2: { r: 'X', at, seen: iso(now - 1800000) }, a3: { r: 'X', at }, a4: { r: 'O', at },
                old: { r: 'X', at: iso(now - 20 * 86400000), seen: iso(now - 20 * 86400000) } },
      BBB222: { b1: { r: 'X', at }, b2: { r: 'O', at } } };
    HWB.sync = {}; HWB.synced = {};
    out.rows = hwb218Seen();
    HWB.seenOpen = true;
    out.book = rHwBook();
    /* ③ 리커버리 */
    let calls = 0; const real = window.rc154Reload;
    window.rc154Reload = () => { calls++; return Promise.resolve(); };
    WK.loaded = true; RCF218.loadT = now - 3 * 3600000; RCF218.seenAt = null; RCF218.lastAuto = 0; RCF218.busy = false;
    RC154.at = iso(now - 3600000);       /* 앱을 연 뒤에 서버가 새로 모음 */
    rcf218Check(); await new Promise((r) => setTimeout(r, 30));
    out.c1 = calls; out.seenAt1 = RCF218.seenAt === RC154.at;
    rcf218Check(); await new Promise((r) => setTimeout(r, 30));
    out.c2 = calls;                       /* 같은 시각이면 또 읽지 않음 */
    RCF218.loadT = now; RCF218.seenAt = null; RC154.at = iso(now - 7200000);
    rcf218Check(); await new Promise((r) => setTimeout(r, 30));
    out.c3 = calls;                       /* 앱 자료가 더 새로우면 안 읽음 */
    RCF218.lastAuto = 0; RC154.at = iso(now + 1000);
    rcf218Check(); await new Promise((r) => setTimeout(r, 30));
    out.c4 = calls;                       /* 그 뒤 새 수집 → 다시 읽음 */
    window.rc154Reload = real;
    VIEW = 'recovery'; try { render(); } catch (e) { out.recErr = String(e); }
    return out;
  });
  t('기능 목록에 «지금 정답 보기»', o.inList);
  t('설정 없음 → 초등 학년 꺼짐', /초5/.test(o.def) && !/중2/.test(o.def), o.def);
  t('저장된 설정은 그대로', o.kept === '{"on":true,"off":[]}', o.kept);
  t('기능 화면에 줄이 보임', /지금 정답 보기/.test(o.feat));
  const a = o.rows.find((r) => r.code === 'AAA111'), b = o.rows.find((r) => r.code === 'BBB222');
  t('학생별 세기: 틀림 3 · 정답 보기 2 · 1분 안 1 (20일 전 것 뺌)', a && a.x === 3 && a.seen === 2 && a.fast === 1, JSON.stringify(a));
  t('정답 안 본 학생: 틀림 1 · 정답 보기 0', b && b.x === 1 && b.seen === 0, JSON.stringify(b));
  t('교재 채점 화면에 표', /최근 7일 정답 보기/.test(o.book) && /가나다/.test(o.book) && /67%/.test(o.book), '');
  t('리커버리: 서버가 더 새로우면 다시 읽음', o.c1 === 1 && o.seenAt1, JSON.stringify(o));
  t('리커버리: 같은 시각이면 또 안 읽음', o.c2 === 1);
  t('리커버리: 앱 자료가 더 새로우면 안 읽음', o.c3 === 1);
  t('리커버리: 다음 수집 때 다시 읽음', o.c4 === 2);
  t('리커버리 화면 그리기 오류 없음', !o.recErr, o.recErr);
  t('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(`\n${pass}/${pass + fail}` + (fail ? ' ❌' : ' ✅')); await br.close(); process.exit(fail ? 1 : 0);
})();
