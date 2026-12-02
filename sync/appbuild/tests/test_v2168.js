#!/usr/bin/env node
/* 학생앱 v2-168 검사 — 📝 기말 대비: 🏫 우리 학교 기출 · 🔎 개념 O/X
 *   외부망 차단 · 가짜 Supabase · 가짜 학생 ○○○ AAA111(옥길중학교 · 중학교 1학년) · O/X 문장은 sync/ox_sets.json 그대로(중1만 켬)
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v2168.js [student_v2-168.html]  (EXM_SHOT=폴더 → 그림) */
const { chromium } = require('playwright');
const path = require('path'); const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'student_v2-168.html')), SHOT = process.env.EXM_SHOT || '';
const OX = JSON.parse(fs.readFileSync(path.join(ROOT, 'sync', 'ox_sets.json'), 'utf8'));
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
/* 문장 자료 자체 검사 */
(() => {
  const ids = {}; let bad = [];
  OX.sets.forEach((s) => { if (ids[s.id]) bad.push('중복 ' + s.id); ids[s.id] = 1; if (s.items.length !== 5) bad.push(s.id + ' 5개 아님'); const nT = s.items.filter((x) => x.a === true).length; if (nT === 0 || nT === 5) bad.push(s.id + ' 참·거짓 한쪽뿐'); s.items.forEach((x) => { if (typeof x.a !== 'boolean' || !x.s || !x.why) bad.push(s.id + ' 모양'); }); });
  const g = {}; OX.sets.forEach((s) => { g[s.grade] = (g[s.grade] || 0) + 1; });
  const tb = OX.sets.filter((x) => /^tb-/.test(x.id)); const tbBad = tb.filter((x) => !x.school || !x.book || x.items.some((y) => !(y.page > 0)));
  t('문장 자료: 묶음 ' + OX.sets.length + '개 · 묶음마다 5문장 · 참/거짓 섞임 · 교과서 묶음 ' + tb.length + '개는 학교·출판사·쪽수 있음', bad.length === 0 && tb.length >= 29 && tbBad.length === 0, bad.join(' / ') + JSON.stringify(tbBad.map((x) => x.id)));
})();
const px = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
const it = (k, y, no, a, at, u, tt, s) => ({ k, y, no, sc: 4, a, at, d: 3, img: px, u, t: tt, s: s || tt });
const SX = { school: '옥길중', grade: '중1', sem: '2', term: '기말', at: '2026-12-01T00:00:00Z', exams: [{ id: 1, y: 2025, n: 4 }, { id: 2, y: 2024, n: 3 }], items: [
  it('1/1', 2025, 1, '①', 'single_choice', '다각형', '다각형의 성질', '대각선의 개수'), it('1/2', 2025, 2, '③', 'single_choice', '통계', '도수분포표'), it('1/3', 2025, 3, '⑤', 'single_choice', '통계', '상대도수'),
  it('1/21', 2025, 21, '$552\\pi\\,\\mathrm{cm}^{3}\\,$', 'long_answer', '통계', '상대도수'),
  it('2/1', 2024, 1, '②', 'single_choice', '통계', '상대도수'), it('2/2', 2024, 2, '④', 'single_choice', '통계', '도수분포표'), it('2/3', 2024, 3, '②', 'single_choice', '원과 부채꼴', '부채꼴의 넓이')] };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (store, info) => {
    const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: SHOT ? 2 : 1 });
    const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
    await pg.route(/^https?:\/\//, (r) => r.abort());
    await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(800);
    await pg.evaluate(({ store, info }) => {
      window.__W = []; window.__ST = store; window.__Q = [];
      window.sb = { from() { const b = { ks: null, select() { return b; }, in(c, a) { if (c === 'key') { b.ks = a; a.forEach((k) => __Q.push(k)); } return b; }, eq(c, v) { if (c === 'key') { b.ks = [v]; __Q.push(v); } return b; }, or() { return b; }, gte() { return b; }, lte() { return b; }, lt() { return b; }, gt() { return b; }, neq() { return b; }, is() { return b; }, not() { return b; }, like() { return b; }, ilike() { return b; }, range() { return b; }, order() { return b; }, limit() { return b; },
          single() { b.one = 1; return b; }, maybeSingle() { b.one = 1; return b; }, upsert(r) { __W.push(r.key); __ST[r.key] = JSON.parse(JSON.stringify(r.value)); return Promise.resolve({ data: null, error: null }); }, insert() { return Promise.resolve({ error: null }); },
          then(r, j) { const rows = (b.ks || []).filter((k) => __ST[k] !== undefined).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(__ST[k])) })); return Promise.resolve({ data: b.one ? (rows[0] || null) : rows, error: null }).then(r, j); } }; return b; },
        storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) }, channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, rpc: () => Promise.resolve({}) };
      window.isTest = false; window.studentInfo = info; try { localStorage.setItem('lumen_news_seen', JSON.stringify({ x: 1 })); } catch (e) {}
      go('screen-home');
    }, { store, info });
    await pg.evaluate(() => exmLoad(true)); await pg.waitForTimeout(400);
    return { pg, errs, ctx };
  };
  /* 중1 «교과서» 묶음만 켠다(옥길중 · 범박중 둘 다) — 옥길중 학생에게는 옥길중 것 5개만 보여야 한다 */
  const sets = OX.sets.map((s) => Object.assign({}, s, { on: s.grade === '중1' && /^tb-/.test(s.id) }));
  const SET0 = OX.sets.filter((s) => s.id === 'tb-옥길중-중1-1')[0];
  const ME = { id: 'S1', lumen_rec_code: 'AAA111', name: '○○○', grade: '중학교 1학년', school: '옥길중학교', group: 'M4' };
  let o = await open({ 'sx_옥길중_중1': SX, ox_sets: { sets }, 'sx_범박중_중1': SX }, ME); let pg = o.pg;
  t('버전 v2-168', (await pg.evaluate(() => STU_VER)) === 'v2-168');
  const q = await pg.evaluate(() => __Q.slice());
  t('① 자기 학교·학년 자료만 읽음(sx_옥길중_중1 · 다른 학교 키 없음)', q.indexOf('sx_옥길중_중1') >= 0 && !q.some((k) => /^sx_(범박|소사)/.test(k)), JSON.stringify(q));
  const strip = await pg.evaluate(() => { const e = document.getElementById('exm-strip'), hw = document.getElementById('hw-home'); return { shown: e.style.display === 'block', txt: e.innerText.replace(/\s+/g, ' '), n: e.querySelectorAll('button').length, after: !!(hw.compareDocumentPosition(e) & 4) }; });
  t('② 홈 «📝 기말 대비» 띠: 숙제 체크 아래 · 단추 2개(우리 학교 기출 7문항 · 개념 O/X 5단원)', strip.shown && strip.after && strip.n === 2 && /기말 대비/.test(strip.txt) && /우리 학교 기출 7문항/.test(strip.txt) && /개념 O\/X 5단원/.test(strip.txt), JSON.stringify(strip));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'exm_home.png') });
  /* 🏫 우리 학교 기출 */
  await pg.evaluate(() => go('screen-sx')); await pg.waitForTimeout(300);
  let sx = await pg.evaluate(() => ({ act: document.getElementById('screen-sx').classList.contains('active'), top: document.querySelector('#sx-body .exm-top').innerText.replace(/\s+/g, ' '), chips: Array.from(document.querySelectorAll('#sx-body .exm-chips button')).map((b) => b.innerText.replace(/\s+/g, ' ') + (b.classList.contains('on') ? '*' : '')), freq: document.querySelector('#sx-body .exm-freq').innerText.replace(/\s+/g, ' '), types: Array.from(document.querySelectorAll('#sx-body .exm-type')).map((b) => b.innerText.replace(/\s+/g, ' ')), cards: document.querySelectorAll('#sx-body .exm-q').length }));
  t('③ 화면 머리: 옥길중 1학년 · 2학기 기말 기출 · 최근 2번 시험 · 7문항', sx.act && /옥길중 1학년 · 2학기 기말 기출/.test(sx.top) && /최근 2번 시험 \(2025년 · 2024년\) · 7문항/.test(sx.top), sx.top);
  t('③ 단원 칩: 많이 나온 «통계»가 먼저·켜짐 · 3단원', sx.chips.length === 3 && /^통계 5\*$/.test(sx.chips[0]), JSON.stringify(sx.chips));
  t('③ «최근 2번 시험 중 2번 나왔어요» · 유형 묶음(🔥 2번 시험에 출제가 위) · 카드 5장', /최근 2번 시험 중 2번 나왔어요/.test(sx.freq) && sx.types.length === 2 && /🔥 2번 시험에 출제/.test(sx.types[0]) && sx.cards === 5, JSON.stringify([sx.freq, sx.types, sx.cards]));
  /* 객관식: 맞힘 · 틀림 */
  const cardOf = (k) => pg.evaluate((k) => { const i = EXM.view.findIndex((x) => x.k === k), el = document.getElementById('exm-q-' + i); return { i, cls: el.className, txt: el.innerText.replace(/\s+/g, ' '), ans: Array.from(el.querySelectorAll('.ch button.ans')).map((b) => b.textContent).join(''), bad: Array.from(el.querySelectorAll('.ch button.bad')).map((b) => b.textContent).join('') }; }, k);
  let c = await cardOf('1/2'); await pg.evaluate((i) => exmSxPick(i, '③'), c.i); c = await cardOf('1/2');
  t('④ 정답(③)을 누르면 바로 «○ 맞음» · 초록 테두리', / ok/.test(c.cls) && /○ 맞음/.test(c.txt) && c.ans === '③' && c.bad === '', JSON.stringify(c));
  c = await cardOf('1/3'); await pg.evaluate((i) => exmSxPick(i, '①'), c.i); c = await cardOf('1/3');
  t('④ 오답(①)을 누르면 «✗ 틀림» · 정답 ⑤ 초록 · 고른 답 빨강', / no/.test(c.cls) && /✗ 틀림/.test(c.txt) && c.ans === '⑤' && c.bad === '①' && /정답 ⑤/.test(c.txt), JSON.stringify(c));
  /* 주관식 */
  c = await cardOf('1/21');
  t('⑤ 주관식: 처음엔 «풀고 나서 정답 보기»만(정답 숨김)', /풀고 나서 정답 보기/.test(c.txt) && !/552/.test(c.txt), c.txt);
  await pg.evaluate((i) => exmSxOpen(i), c.i); c = await cardOf('1/21');
  t('⑤ 정답 보기 → 수식 글자 정리(552π cm³) + 맞았어요/틀렸어요', /552π cm³/.test(c.txt) && /맞았어요/.test(c.txt) && /틀렸어요/.test(c.txt) && !/\$|\\/.test(c.txt), c.txt);
  await pg.evaluate((i) => exmSxSelf(i, 'X'), c.i);
  const top2 = await pg.evaluate(() => document.querySelector('#sx-body .exm-top .p').innerText.replace(/\s+/g, ' '));
  t('⑥ 위 숫자: 푼 3 · 맞은 1 · 틀린 2', /푼 문제 3/.test(top2) && /맞은 문제 1/.test(top2) && /틀린 문제 2/.test(top2), top2);
  await pg.waitForTimeout(1600);
  const sv = await pg.evaluate(() => ({ w: __W.slice(), v: __ST['sx_log_AAA111'] }));
  t('⑥ 기록 저장 sx_log_AAA111 (조금 모았다가 한 번)', sv.w.filter((k) => k === 'sx_log_AAA111').length === 1 && sv.v.by['1/2'].r === 'O' && sv.v.by['1/3'].r === 'X' && sv.v.by['1/3'].p === '①' && sv.v.by['1/21'].r === 'X', JSON.stringify(sv));
  await pg.evaluate(() => exmSxWrong()); await pg.waitForTimeout(100);
  t('⑦ «틀린 것만» → 2장', (await pg.evaluate(() => document.querySelectorAll('#sx-body .exm-q').length)) === 2);
  c = await cardOf('1/3'); await pg.evaluate((i) => exmSxRedo(i), c.i); c = await cardOf('1/3');
  t('⑦ «다시 풀기» → 채점 지워지고 단추 다시 눌림', !/ok|no/.test(c.cls.replace('exm-q', '')) && c.ans === '' && !/정답/.test(c.txt), JSON.stringify(c));
  await pg.evaluate(() => { exmSxWrong(); exmSxUnit(2); }); await pg.waitForTimeout(100);
  t('⑦ 다른 단원 칩 → 그 단원 문항만', (await pg.evaluate(() => document.querySelectorAll('#sx-body .exm-q').length)) === 1);
  if (SHOT) { await pg.evaluate(() => { exmSxUnit(0); window.scrollTo(0, 0); }); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOT, 'exm_sx.png'), fullPage: true }); }
  /* 🔎 개념 O/X */
  await pg.evaluate(() => go('screen-ox')); await pg.waitForTimeout(300);
  const ol = await pg.evaluate(() => Array.from(document.querySelectorAll('#ox-body .exm-set')).map((b) => b.innerText.replace(/\s+/g, ' ')));
  t('⑧ O/X 목록: 우리 학교(옥길중) 중1 교과서 묶음 5개만(다른 학교·다른 학년·꺼진 것 없음) · «아직 안 해 봤어요»', ol.length === 5 && /^다각형/.test(ol[0]) && /아직 안 해 봤어요/.test(ol[0]) && !ol.some((x) => /닮음|삼각비|명제|적분/.test(x)) && /우리 학교 교과서 문제 유형에서 뽑은/.test(await pg.evaluate(() => document.querySelector('#ox-body .exm-top').innerText)), JSON.stringify(ol));
  await pg.evaluate(() => exmOxStart(0)); await pg.waitForTimeout(100);
  const first = await pg.evaluate(() => ({ st: document.querySelector('#ox-body .exm-st').innerText, btn: document.querySelectorAll('#ox-body .exm-ox button').length, fb: !!document.querySelector('#ox-body .exm-fb') }));
  t('⑧ 첫 문장 + ○/× 단추 · 이유는 아직 안 보임', first.st === SET0.items[0].s && first.btn === 2 && !first.fb, JSON.stringify(first));
  /* 1번 맞힘 · 2번 틀림(내 말 쓰기) · 나머지 맞힘 */
  const A = SET0.items.map((x) => x.a);
  await pg.evaluate((a) => exmOxPick(a), A[0]);
  let fb = await pg.evaluate(() => ({ cls: document.querySelector('#ox-body .exm-fb').className, txt: document.querySelector('#ox-body .exm-fb').innerText.replace(/\s+/g, ' '), my: !!document.getElementById('exm-my') }));
  t('⑨ 맞히면 «⭕ 맞았어요» + 이유 + «📖 비상 교과서 n쪽 유형» · 쓰기 칸 없음', /ok/.test(fb.cls) && /맞았어요/.test(fb.txt) && fb.txt.indexOf('📖 비상 교과서 ' + SET0.items[0].page + '쪽 유형') >= 0 && fb.txt.indexOf(SET0.items[0].why.slice(0, 10)) >= 0 && !fb.my, JSON.stringify(fb));
  await pg.evaluate(() => exmOxNext()); await pg.evaluate((a) => exmOxPick(!a), A[1]);
  fb = await pg.evaluate(() => ({ cls: document.querySelector('#ox-body .exm-fb').className, txt: document.querySelector('#ox-body .exm-fb').innerText.replace(/\s+/g, ' '), my: !!document.getElementById('exm-my') }));
  t('⑨ 틀리면 «❌ 틀렸어요 — 이 문장은 거짓» + 이유 + «내 말로 써 보기» 칸', /no/.test(fb.cls) && /틀렸어요 — 이 문장은 거짓/.test(fb.txt) && fb.my, JSON.stringify(fb));
  await pg.evaluate(() => { document.getElementById('exm-my').value = '외각의 합은 항상 360도'; exmOxNext(); });
  for (let i = 2; i < 5; i++) { await pg.evaluate((a) => { exmOxPick(a); exmOxNext(); }, A[i]); }
  const end = await pg.evaluate(() => ({ big: document.querySelector('#ox-body .exm-top .big').innerText.replace(/\s+/g, ''), rv: Array.from(document.querySelectorAll('#ox-body .exm-rv')).map((x) => x.className + '|' + x.innerText.replace(/\s+/g, ' ')), log: EXM.oxLog.sets }));
  t('⑩ 결과 4/5 · 다섯 문장 다시 보기 · 틀린 문장에 내가 쓴 말', end.big === '4/5' && end.rv.length === 5 && /no/.test(end.rv[1]) && /내가 쓴 말: 외각의 합은 항상 360도/.test(end.rv[1]), JSON.stringify(end.rv[1]));
  await pg.waitForTimeout(1600);
  const ov = await pg.evaluate(() => __ST['ox_log_AAA111']);
  t('⑩ 기록 저장 ox_log_AAA111 (best 4 · 1번 해 봄 · 틀린 문장 1번에 내 말)', !!ov && ov.sets['tb-옥길중-중1-1'].best === 4 && ov.sets['tb-옥길중-중1-1'].n === 1 && ov.sets['tb-옥길중-중1-1'].wrong['1'].my === '외각의 합은 항상 360도', JSON.stringify(ov));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'exm_ox_end.png'), fullPage: true });
  await pg.evaluate(() => exmOxQuit());
  t('⑩ 목록으로 → «최고 4 / 5 · 1번 해 봄»', /최고 4 \/ 5 · 1번 해 봄/.test(await pg.evaluate(() => document.querySelector('#ox-body .exm-set').innerText.replace(/\s+/g, ' '))));
  if (SHOT) { await pg.evaluate(() => exmOxStart(1)); await pg.screenshot({ path: path.join(SHOT, 'exm_ox.png') }); }
  t('페이지 오류 없음', o.errs.length === 0, o.errs.join(' | ')); await o.ctx.close();
  /* 자료가 없는 학생(초등 · 학교 자료 없음 · O/X 꺼짐) */
  o = await open({ ox_sets: { sets: OX.sets.map((s) => Object.assign({}, s, { on: false })) } }, { id: 'S2', lumen_rec_code: 'BBB222', name: '○○○', grade: '초등학교 6학년', school: '산들초등학교', group: 'T3' });
  t('⑪ 자료가 없는 학생은 홈 띠가 안 보임', await o.pg.evaluate(() => document.getElementById('exm-strip').style.display === 'none'));
  await o.pg.evaluate(() => go('screen-sx')); await o.pg.waitForTimeout(200);
  t('⑪ 화면을 열어도 «아직 자료가 없어요»', /아직 우리 학교 기출 자료가 없어요/.test(await o.pg.evaluate(() => document.getElementById('sx-body').innerText)) && o.errs.length === 0, o.errs.join('|')); await o.ctx.close();
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
