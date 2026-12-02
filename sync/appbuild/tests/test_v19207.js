#!/usr/bin/env node
/* 학원앱 v19-207 검사 — 📝 기말 대비 · 소식 관리 (학생앱에 보이는 것을 학원앱에서 보고 고침)
 *   가짜 학생 · 가짜 서버 · 외부망 차단.   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19207.js lumen_v19-207.html [그림.png] */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-207.html'), SHOT = process.argv[3] || '';
const WANT = (FILE.match(/v19-\d+/) || ['v19-207'])[0];
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const px = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const STUDENTS = [
  { id: 'S1', name: '○○○1', grade: '중학교 1학년', school: '옥길중학교', group: 'M4', lumen_rec_code: 'AAA111' },
  { id: 'S2', name: '○○○2', grade: '중학교 1학년', school: '옥길중학교', group: 'M4', lumen_rec_code: 'AAA222' },
  { id: 'S3', name: '○○○3', grade: '고등학교 2학년', school: '범박고등학교', group: 'M7', lumen_rec_code: 'BBB333' }];
const five = (p) => [0, 1, 2, 3, 4].map((i) => ({ s: p + ' 문장 ' + (i + 1), a: i % 2 === 0, why: p + ' 이유 ' + (i + 1) }));
const STORE = {
  app_news: { student: [{ id: '2026-12-01', date: '12월 1일', until: '2026-12-31', items: [{ ic: '📚', t: '숙제 점수', d: '설명', go: 'screen-planner-score', goLabel: '내 플래너 점수 보기' }] }], parent: [] },
  news_read_AAA111: { seen: { '2026-12-01': 'x' }, student: 'x' },
  ox_sets: { sets: [{ id: 'm1-a', grade: '중1', unit: '다각형', on: false, items: five('다각형') }, { id: 'm1-b', grade: '중1', unit: '통계', on: true, items: five('통계') }, { id: 'h2-a', grade: '고2', unit: '정적분', on: false, items: five('정적분') }] },
  ox_log_AAA111: { sets: { 'm1-b': { best: 4, n: 2, wrong: { 1: { my: '내가 쓴 말', at: 'x' } } } } },
  'sx_옥길중_중1': { school: '옥길중', grade: '중1', sem: '2', term: '기말', exams: [{ id: 1, y: 2025, n: 2 }], items: [{ k: '1/1', y: 2025, no: 1, sc: 4, a: '①', at: 'single_choice', img: px, u: '통계', t: '상대도수', s: '상대도수' }, { k: '1/2', y: 2025, no: 2, sc: 4, a: '③', at: 'single_choice', img: px, u: '다각형', t: '대각선', s: '대각선' }] },
  'sx_범박고_고2': { school: '범박고', grade: '고2', sem: '2', term: '기말', exams: [{ id: 2, y: 2025, n: 1 }], items: [{ k: '2/1', y: 2025, no: 1, sc: 4, a: '②', at: 'single_choice', img: px, u: '정적분', t: '정적분', s: '정적분' }] },
  sx_log_AAA111: { by: { '1/1': { r: 'O', p: '①' } } }, sx_log_AAA222: { by: { '1/1': { r: 'X', p: '②' } } } };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1400, height: 1000 }, deviceScaleFactor: SHOT ? 2 : 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(({ STORE, STUDENTS }) => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    const clone = (v) => JSON.parse(JSON.stringify(v));
    window.T = { store: clone(STORE), ups: [] };
    const mk = (tbl) => { const b = { f: [], one: false, select() { return b; }, eq(k, v) { b.f.push((x) => x === v); return b; }, in(k, a) { b.f.push((x) => a.indexOf(x) >= 0); return b; },
        like(k, p) { const pre = p.replace(/%$/, ''); b.f.push((x) => x.indexOf(pre) === 0); return b; },
        or(str) { const cs = String(str).split(',').map((c) => { const m = c.match(/^key\.(like|eq)\.(.*)$/); if (!m) return () => false; if (m[1] === 'eq') return (x) => x === m[2]; const pre = m[2].replace(/%$/, ''); return (x) => x.indexOf(pre) === 0; }); b.f.push((x) => cs.some((fn) => fn(x))); return b; },
        order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, not() { return b; }, filter() { return b; }, is() { return b; },
        single() { b.one = true; return b; }, maybeSingle() { b.one = true; return b; }, update() { return b; }, delete() { return b; }, insert() { return Promise.resolve({ data: null, error: null }); },
        upsert(row) { const arr = Array.isArray(row) ? row : [row]; arr.forEach((r) => { T.ups.push(r.key); if (tbl === 'lumen_store') T.store[r.key] = clone(r.value); }); return Promise.resolve({ data: null, error: null }); },
        then(r, j) { if (tbl !== 'lumen_store') return Promise.resolve({ data: b.one ? null : [], error: null }).then(r, j); const data = Object.keys(T.store).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: clone(T.store[k]) })); return Promise.resolve({ data: b.one ? (data[0] || null) : data, error: null }).then(r, j); } }; return b; };
    const cli = { from: mk, rpc: () => Promise.resolve({ data: null, error: null }), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), getPublicUrl: (p) => ({ data: { publicUrl: '' } }) }) } };
    window.getSupaClient = () => cli; window.plSb = () => cli; window.fetch = () => Promise.reject(new Error('외부망 차단')); window.confirm = () => true; window.alert = (m) => { T.alert = m; };
    students.length = 0; clone(STUDENTS).forEach((s) => students.push(s));
  }, { STORE, STUDENTS });
  t('버전 ' + WANT, (await pg.evaluate(() => APP_VER)) === WANT);
  t('메뉴 「📱 학생앱」 묶음에 📝 기말 대비 · 소식', await pg.evaluate(() => { const g = GROUPS.filter((x) => x.key === 'studentapp')[0]; return !!g && g.subs.some((s) => s.v === 'exmadmin' && /기말 대비/.test(s.label)); }));
  await pg.evaluate(() => { const g = GROUPS.filter((x) => x.key === 'studentapp')[0]; g.subs.filter((s) => s.v === 'exmadmin')[0].act(); render(); }); await pg.waitForTimeout(500);
  const txt = () => pg.evaluate(() => (document.querySelector('.exa') || { innerText: '' }).innerText.replace(/\s+/g, ' '));
  let x = await txt();
  t('① 화면이 그려짐 · 탭 3개 · 기본 🆕 소식', /기말 대비 · 소식/.test(x) && (await pg.evaluate(() => document.querySelectorAll('.exa-tabs button').length)) === 3 && /새로 생겼어요/.test(x), x.slice(0, 160));
  const nv = await pg.evaluate(() => ({ title: document.querySelector('.exa-row.n input[placeholder="제목"]').value, pill: Array.from(document.querySelectorAll('.exa-pill')).map((p) => p.innerText).join('|'), note: document.querySelector('.exa').innerText }));
  t('② 소식: 서버 글 그대로 · «확인 1 / 3명» · 안 본 학생 이름', nv.title === '숙제 점수' && /확인 1 \/ 3명/.test(nv.pill) && /아직 안 본 학생: ○○○2 · ○○○3/.test(nv.note), JSON.stringify(nv.pill));
  await pg.evaluate(() => { const i = document.querySelector('.exa-row.n input[placeholder="제목"]'); i.value = '숙제 점수가 생겼어요'; i.dispatchEvent(new Event('change')); });
  t('② 고치면 «💾 저장» 단추가 초록으로', await pg.evaluate(() => document.getElementById('exa-save-news').classList.contains('on')));
  await pg.evaluate(() => { exaNewsAdd(); }); await pg.waitForTimeout(100);
  await pg.evaluate(() => { const i = document.querySelectorAll('.exa-row.n input[placeholder="제목"]')[0]; i.value = '새 소식'; i.dispatchEvent(new Event('change')); const s = document.querySelectorAll('.exa-row.n select')[0]; s.value = 'screen-sx'; s.dispatchEvent(new Event('change')); exaNewsSave(); }); await pg.waitForTimeout(300);
  const ns = await pg.evaluate(() => T.store.app_news);
  t('② 새 묶음 + 저장 → app_news 2묶음 · 고친 제목 · 바로 가기(screen-sx · 단추 글)', ns.student.length === 2 && ns.student[0].items[0].t === '새 소식' && ns.student[0].items[0].go === 'screen-sx' && /우리 학교 기출 보기/.test(ns.student[0].items[0].goLabel) && ns.student[1].items[0].t === '숙제 점수가 생겼어요' && Array.isArray(ns.parent), JSON.stringify(ns.student));
  /* O/X */
  await pg.evaluate(() => exaTab('ox')); await pg.waitForTimeout(200); x = await txt();
  t('③ O/X: 학년 칩(중1 1/2 켜짐) · 중1 묶음 2개 · 학생 결과(1명 · 평균 4) · 학생이 쓴 말', /중1 1\/2 켜짐/.test(x) && (await pg.evaluate(() => document.querySelectorAll('.exa-row.o').length)) === 10 && /해 본 학생 1명 · 평균 4 \/ 5/.test(x) && /○○○1 · 2번: 내가 쓴 말/.test(x) && /틀림 1/.test(x), x.slice(0, 300));
  await pg.evaluate(() => { exaOxOn(0); exaOxTf(0, 0); }); await pg.waitForTimeout(100);
  await pg.evaluate(() => { const ta = document.querySelector('.exa-row.o textarea'); ta.value = '고친 문장'; ta.dispatchEvent(new Event('change')); exaOxSave(); }); await pg.waitForTimeout(300);
  const os = await pg.evaluate(() => T.store.ox_sets.sets);
  t('③ 켜기 · 참↔거짓 · 문장 고치기 → 저장(ox_sets) · 다른 학년 묶음은 그대로', os[0].on === true && os[0].items[0].a === false && os[0].items[0].s === '고친 문장' && os[2].on === false && os[2].items.length === 5, JSON.stringify(os[0].items[0]));
  await pg.evaluate(() => { exaOxAdd(); EXA.ox[EXA.ox.length - 1].on = true; T.alert = ''; exaOxSave(); }); await pg.waitForTimeout(200);
  t('③ 빈 문장이 있는 묶음을 켠 채 저장하면 막고 알림', /빈 문장/.test(await pg.evaluate(() => T.alert || '')) && (await pg.evaluate(() => T.store.ox_sets.sets.length)) === 3);
  /* 학교 기출 */
  await pg.evaluate(() => { EXA.sxKey = 'sx_옥길중_중1'; exaTab('sx'); }); await pg.waitForTimeout(200); x = await txt();
  t('④ 학교 기출: 학교·학년 칩 2개(학생 수) · 학생 기록(○○○1 1/1 · ○○○2 0/1) · 문항에 «학생 1/2 맞음»', /옥길중 중1 2문항 · 학생 2/.test(x) && /범박고 고2 1문항 · 학생 1/.test(x) && /○○○1 1\/1/.test(x) && /○○○2 0\/1/.test(x) && /학생 1\/2 맞음/.test(x), x.slice(0, 400));
  if (SHOT) await pg.screenshot({ path: SHOT, fullPage: true });
  await pg.evaluate(() => { exaSxHide(0); }); await pg.waitForTimeout(100);
  await pg.evaluate(() => { const i = document.querySelector('.exa-q input'); i.value = '②'; i.dispatchEvent(new Event('change')); exaSxSave(); }); await pg.waitForTimeout(300);
  const ss = await pg.evaluate(() => T.store['sx_옥길중_중1'].items);
  t('④ 문항 숨기기 · 정답 고치기 → 저장(그 학교 키만)', ss[0].hide === true && ss[0].a === '②' && ss[0].ed === 1 && !ss[1].hide && (await pg.evaluate(() => T.ups.filter((k) => /^sx_범박고/.test(k)).length)) === 0, JSON.stringify(ss[0]));
  t('⑤ 시작 때 받지 않는 목록에 sx_ · ox_ · app_news · news_read_', await pg.evaluate(() => { const h = document.documentElement.innerHTML; return h.indexOf("'rec_review_', 'sx_', 'ox_', 'app_news', 'news_read_']") >= 0; }));
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
