#!/usr/bin/env node
/* 학원앱 v19-212 검사 — 📅 과제 계획 (hwplan212_teacher.js)
 * 서버는 가짜. 책 번호표는 실제 것을 폴더에서 읽는다(저장소에 넣지 않음):
 *   <자료폴더>/bank_marks_<책>.json · bank_examples_<책>.json  (lumen_store 에서 받은 [{value:…}] 그대로)
 * 실행: FIX=<자료폴더> node sync/appbuild/tests/test_v19212.js lumen_v19-212.html [그림폴더] */
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-212.html'), SHOT = process.argv[3] || '', FIX = process.env.FIX || '.';
let pass = 0, fail = 0;
const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
const store = {};
for (const f of fs.readdirSync(FIX)) { const m = f.match(/^(bank_(marks|examples)_mf\d+)\.json$/); if (m) store[m[1]] = JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8'))[0].value; }
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  t('버전 v19-212', (await pg.evaluate(() => APP_VER)) === 'v19-212');
  await pg.evaluate((store) => {
    window.__store = store; window.__writes = []; window.__rec = [];
    const q = (table) => { const f = { table, like: null, inn: null, eq: {}, range: null };
      const res = () => { let data = [];
        if (table === 'lumen_store') { let keys = Object.keys(window.__store); if (f.like) { const p = f.like.replace('%', ''); keys = keys.filter((k) => k.indexOf(p) === 0); } if (f.inn) keys = keys.filter((k) => f.inn.indexOf(k) >= 0);
          data = keys.map((k) => (f.like ? { key: k, title: window.__store[k]['교재'] } : { key: k, value: window.__store[k] })); }
        else if (table === 'mf_answer_records') { data = window.__rec.filter((r) => f.inn.indexOf(String(r.book_id)) >= 0); if (f.range) data = data.slice(f.range[0], f.range[1] + 1); }
        return Promise.resolve({ data, error: null }); };
      const o = { select: () => o, like: (c, v) => { f.like = v; return o; }, in: (c, v) => { f.inn = v.map(String); return o; }, eq: (c, v) => { f.eq[c] = v; return o; }, range: (a, b) => { f.range = [a, b]; return o; }, or: () => o,
        upsert: (row) => { window.__writes.push(row); window.__store[row.key] = row.value; return Promise.resolve({ error: null }); }, then: (a, b) => res().then(a, b) };
      return o; };
    window.plSb = () => ({ from: q });
    students = [{ name: '가짜학생', grade: '중3', lumen_rec_code: 'TEST01' }];
    VIEW = 'hwplan'; hwpKick(true);
  }, store);
  await pg.waitForTimeout(300);
  t('책 목록 7권', (await pg.evaluate(() => HWP.list.length)) === 7, await pg.evaluate(() => JSON.stringify(HWP.list)));
  const wait = () => pg.waitForTimeout(250);
  await pg.evaluate(() => hwpPick('TEST01')); await wait();
  await pg.evaluate(() => { HWP.plan.start = '2026-12-11'; HWP.plan.end = '2027-02-28'; hwpAddBook('mf3119976'); }); await wait();
  await pg.evaluate(() => { hwpBk(0, 'from', 153); hwpBk(0, 'fu', '2027-01-14'); hwpBk(0, 'fn', 20); });
  const a = await pg.evaluate(() => ({ n: hwpItems(HWP.plan.books[0]).length, d1: HWP.plan.days['2026-12-11'][0], d36: HWP.plan.days['2027-01-15'][0], sum: Object.keys(HWP.plan.days).reduce((s, d) => s + hwpTot(HWP.plan, d), 0), days: Object.keys(HWP.plan.days).length }));
  t('마플시너지 공수1 — 153번부터 TOUGH·왕중요·대표유형 890문제', a.n === 890, JSON.stringify(a));
  t('1/14까지 하루 20 · 1/15부터 고르게(4~5) · 합 890 · 80일', a.d1.n === 20 && a.d1.q[0] === 154 && (a.d36.n === 4 || a.d36.n === 5) && a.sum === 890 && a.days === 80, JSON.stringify(a));
  await pg.evaluate(() => hwpAddBook('mf3129991')); await wait();
  await pg.evaluate(() => hwpBk(1, 's', '2027-01-15'));
  const b = await pg.evaluate(() => ({ cats: hwpCats('mf3129991'), sel: HWP.plan.books[1].cats, n: hwpItems(HWP.plan.books[1]).length, e: HWP.plan.days['2027-01-15'].filter((x) => x.k === 'mf3129991')[0] }));
  t('개념원리 공수2 — 필수·발전·확인체크 기본 선택 535문제(연습 제외)', b.n === 535 && b.sel.indexOf('STEP1') < 0 && b.cats.indexOf('STEP2') >= 0, JSON.stringify(b));
  t('첫날 글 = 쪽 + 필수 번호 + 확인체크 번호', /^p\.11~13 · 필수 01~04 · 1~8번$/.test(b.e.x) && b.e.n === 12 && b.e.e === 4, JSON.stringify(b.e));
  await pg.evaluate(() => hwpAddBook('mf3129989')); await wait();
  await pg.evaluate(() => hwpBk(2, 's', '2027-01-15'));
  const c = await pg.evaluate(() => ({ n: hwpItems(HWP.plan.books[2]).length, cats: hwpCats('mf3129989'), e: HWP.plan.days['2027-01-15'].filter((x) => x.k === 'mf3129989')[0] }));
  t('RPM 공수2 전체 1,073문제 · 첫날 범위로 표시', c.n === 1073 && /^p\.7~8 · 1~23번$/.test(c.e.x), JSON.stringify(c));
  await pg.evaluate(() => hwpCat(2, '그 밖 문제'));
  const d = await pg.evaluate(() => ({ n: hwpItems(HWP.plan.books[2]).length, e: HWP.plan.days['2027-01-15'].filter((x) => x.k === 'mf3129989')[0] }));
  t('RPM 대표문제만 177문제 · 번호를 하나씩 적음', d.n === 177 && /18 · 22/.test(d.e.x), JSON.stringify(d));
  await pg.evaluate(() => hwpSave()); await wait();
  const w = await pg.evaluate(() => ({ n: window.__writes.length, key: window.__writes[0] && window.__writes[0].key, show: window.__writes[0] && window.__writes[0].value.show, dirty: HWP.dirty, size: JSON.stringify(window.__writes[0].value).length }));
  t('저장 = hwplan_<코드> 한 줄 · 학생앱에 보임', w.n === 1 && w.key === 'hwplan_TEST01' && w.show === true && w.dirty === false, JSON.stringify(w));
  // 밀림 · 다시 나누기: 오늘을 12/14 로 두고 12/11 것만 매쓰플랫 채점, 12/12 는 학생 체크, 12/13 은 안 함
  const r = await pg.evaluate(() => {
    hwpToday = () => '2026-12-14';
    HWP.plan.days['2026-12-11'][0].q.forEach((n) => { (HWP.solved['3119976'] = HWP.solved['3119976'] || {})[n] = 'O'; });
    HWP.done = { '2026-12-12': { mf3119976: 1 } };
    const behind = hwpBehind(HWP.plan).n, capEnd = hwpCapEnd(HWP.plan, 40), capEnd10 = hwpCapEnd(HWP.plan, 10); const before = JSON.stringify(HWP.plan.days['2026-12-14']);
    hwpRedo(); const pre = { same: JSON.stringify(HWP.plan.days['2026-12-14']) === before, redo: !!HWP.redo };
    hwpRedoOk(true);
    return { behind, capEnd, capEnd10, pre, after: hwpBehind(HWP.plan).n, first: HWP.plan.days['2026-12-14'][0].q[0], past: HWP.plan.days['2026-12-13'][0].n, sum: Object.keys(HWP.plan.days).filter((d) => d >= '2026-12-14').reduce((s, d) => s + (HWP.plan.days[d].filter((x) => x.k === 'mf3119976')[0] || { n: 0 }).n, 0), redoAt: HWP.plan.redoAt, writes: window.__writes.length };
  });
  t('밀린 문제 = 12/13 하루치 20 (채점된 날 · 학생이 체크한 날은 뺌)', r.behind === 20, JSON.stringify(r));
  t('미리 보기만으로는 계획이 안 바뀜 → 「이대로」 눌러야 바뀌고 저장', r.pre.same && r.pre.redo && r.writes === 2 && r.redoAt === '2026-12-14', JSON.stringify(r));
  t('다시 나눈 뒤 밀림 0 · 12/13에 못 한 번호부터 다시 · 지난 날은 그대로 · 남은 850', r.after === 0 && r.first === 237 && r.past === 20 && r.sum === 850, JSON.stringify(r));
  t('하루 한도: 40이면 2/28 · 10이면 그보다 늦음', r.capEnd <= '2027-02-28' && r.capEnd10 > '2027-02-28', JSON.stringify(r));
  await pg.evaluate(() => { render(); }); await wait();
  const ui = await pg.evaluate(() => { const el = document.querySelector('.hwp'); return el ? { cards: el.querySelectorAll('.hwp-card').length, txt: el.innerText.slice(0, 200) } : null; });
  t('화면에 카드 5장(머리 · 책 · 한도 · 다시 나누기 · 날짜별)', !!ui && ui.cards === 5, JSON.stringify(ui));
  if (SHOT) { await pg.evaluate(() => { const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none'; hwpToday = () => '2027-01-20'; HWP.all = false; render(); const el = document.querySelector('.hwp'); el.scrollIntoView(); }); await wait(); const el = await pg.$('.hwp'); await el.screenshot({ path: path.join(SHOT, 'hwplan212.png') }); }
  t('페이지 오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); await br.close(); process.exit(fail ? 1 : 0);
})();
