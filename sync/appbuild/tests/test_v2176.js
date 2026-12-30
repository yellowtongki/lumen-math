#!/usr/bin/env node
/* 학생앱 v2-176 검사 — 초등부는 「지금 정답 보기」를 없앤다 (원장 2026-12-17) · 외부망 차단 · 가짜 Supabase
 * 실행: SP=<폴더> node sync/appbuild/tests/test_v2176.js student_v2-176.html   (SP 에 화면 사진을 남긴다) */
const { chromium } = require('playwright');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'student_v2-176.html');
const SP = process.env.SP || '/tmp';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 400, height: 860 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  const run = async (grade, cfg) => pg.evaluate(async ([grade, cfg]) => {
    const out = { ver: STU_VER };
    const idle = async () => { await new Promise((r) => setTimeout(r, 5)); for (let i = 0; i < 200 && BK.busy; i++) await new Promise((r) => setTimeout(r, 10)); };
    const txt = (h) => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const store = {};
    const fakeSb = { from() { const b = { f: {}, select() { return b; }, eq(k, v) { b.f.eq = v; return b; }, in(k, v) { b.f.in = v; return b; }, or() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, is() { return b; }, like() { return b; }, ilike() { return b; }, contains() { return b; }, range() { return b; }, maybeSingle() { return Promise.resolve({ data: null, error: null }); }, insert() { return Promise.resolve({ data: null, error: null }); }, update() { return b; }, delete() { return b; }, order() { return b; }, limit() { return b; }, single() { return Promise.resolve({ data: null, error: null }); },
      upsert(row) { (Array.isArray(row) ? row : [row]).forEach((x) => { if (x && x.key) store[x.key] = JSON.parse(JSON.stringify(x.value)); }); return Promise.resolve({ error: null }); },
      then(r, j) { let keys = Object.keys(store); if (b.f.in) keys = keys.filter((k) => b.f.in.indexOf(k) >= 0); if (b.f.eq) keys = keys.filter((k) => k === b.f.eq); return Promise.resolve({ data: keys.map((k) => ({ key: k, value: store[k] })), error: null }).then(r, j); } }; return b; } };
    window.sb = fakeSb; SF.cfg = cfg; BK.rt = null; window.isTest = false; window.studentInfo = { lumen_rec_code: 'AAA111', name: '○○○', grade: grade, group: 'T5' };
    window.go = (id) => { document.querySelectorAll('.screen').forEach((s) => s.classList.remove('active')); const el = document.getElementById(id); if (el) el.classList.add('active'); };
    window.confirm = () => true; window.alert = () => {};
    const P = (wpId, num, type, answer, extra) => Object.assign({ wpId, num, type, answer, result: '-', userAnswer: '', shape: 'num', parts: [{ kind: 'num', unit: '', label: '' }], cnt: 1, self: false, gradable: true }, extra || {});
    const w = { swId: 9201, wid: 7201, title: 'RPM 중2(하) 127P', date: '2026-11-04', status: '학습가능', n: 3, auto: true, problems: [
      P(738, '738', 'SINGLE_CHOICE', '1', { optionCount: 5 }), P(739, '739', 'SHORT_ANSWER', '161'), P(740, '740', 'SHORT_ANSWER', '3') ] };
    BK.wsq = { list: [w] }; BK.scores = {}; BK.loaded = true;
    await bkOpenWs(9201);
    const probs = BK.ans['ws_9201'].pages['w9201'].problems;
    const find = (id) => probs.find((p) => String(p.wpId) === String(id));
    const body = () => txt(document.getElementById('bkq-body').innerHTML);
    bkPick('738', 2); await idle();
    await bkGrade('739', '161', { vals: ['161'], sh: bkShape(find(739)) });
    await bkGrade('740', '3', { vals: ['3'], sh: bkShape(find(740)) });
    out.slot = document.getElementById('bkq-body').innerHTML;
    const p = find(738), m = BK.scores['ws_9201_738'];
    BK.rt = { round: 2 };
    out.done2 = bkRtDoneHtml({}, probs, [p], 1);
    BK.rt = { round: 3 };
    out.done3 = bkRtDoneHtml({}, probs, [p], 1);
    BK.rt = { round: 2 };
    let seeCalled = 0;
    out.seeOk = bk176SeeOk();
    await window.bkSeeAns('738'); out.seen = !!(BK.scores['ws_9201_738'] || {}).seen;
    BK.rt = null;
    return out;
  }, [grade, cfg]);
  const E = await run('초등학교 5학년', null);
  const M = await run('중학교 2학년', null);
  const E2 = await run('초등학교 5학년', { seeans: { on: true, off: [] } });
  const M2 = await run('중학교 2학년', { seeans: { on: true, off: ['중2'] } });
  t('버전 v2-176', E.ver === 'v2-176', E.ver);
  t('초등(설정 없음): 지금 정답 보기 단추 없음', !/bk-seeans/.test(E.slot), '');
  t('초등: 다시 도전 안내 문구', /다시 도전에서 맞히거나 기회를 다 쓰면/.test(E.slot));
  t('초등: 2차 뒤 «정답과 해설 보기» 없음', !/bkRtShowAll/.test(E.done2) && /3차 도전을 마치면/.test(E.done2), E.done2.slice(0, 300));
  t('초등: 3차 뒤에는 열림', /bkRtShowAll/.test(E.done3), E.done3.slice(0, 300));
  t('초등: bkSeeAns 눌러도 안 열림', !E.seen);
  t('중등(설정 없음): 단추 그대로', /bk-seeans/.test(M.slot));
  t('중등: 2차 뒤 열기 그대로', /bkRtShowAll/.test(M.done2));
  t('중등: bkSeeAns 열림', M.seen);
  t('스위치로 초등 켬 → 단추 보임', /bk-seeans/.test(E2.slot));
  t('스위치로 중2 끔 → 단추 없음', !/bk-seeans/.test(M2.slot) && !M2.seen);
  t('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(`\n${pass}/${pass + fail}` + (fail ? ' ❌' : ' ✅')); await br.close(); process.exit(fail ? 1 : 0);
})();
