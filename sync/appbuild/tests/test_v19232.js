#!/usr/bin/env node
/* 학원앱 v19-232 검사 — ✍️ 서술형 첨삭 «📥 채팅 결과 넣기»: 넣기 → 확인 화면 → 저장 → 목록 카드 → 검토 화면(답안 사진 없음) → 다시 넣기(덮어쓰기)
 *   가짜 자료 · 외부망 전부 차단 · 서버(Supabase)는 화면 안의 가짜로 바꿔치기(실서버에 아무것도 쓰지 않는다)
 *   실행: NODE_PATH=<node_modules> node sync/appbuild/tests/test_v19232.js lumen_v19-232.html   (CHROME=크롬 경로 · SHOT=폴더 이면 화면 그림) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-232.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info === undefined ? '' : (typeof info === 'string' ? info : JSON.stringify(info)).slice(0, 600))))); };
const S = (a) => a.map((ok, i) => ({ label: '단계 ' + (i + 1), ok: ok, note: ok ? '' : '여기서 어긋남' }));
const CHAT = { format: 'lumen-essay-chat/1', title: '가상중 3학년 2학기 기말 서술형', examDate: '2026-12-10', school: '가상중', grade: '중3', subject: '수학', source: 'chat', maxTotal: 20,
  students: [
    { name: '가나다', reportedTotal: 16, items: [
        { no: 1, maxScore: 10, score: 10, steps: S([true, true]), comment: '식을 깔끔하게 세웠어요.', concept: '이차함수', answer: '12', work: 'y=x^2-4x+3 을 완전제곱식으로 고침\n꼭짓점 (2,-1)' },
        { no: 2, maxScore: 10, score: 6, errorType: '계산', steps: S([true, false]), comment: '마지막 계산에서 부호가 바뀌었어요.', fix: '−3 을 옮기면 +3' }],
      headline: '과정은 탄탄, 마무리 계산만', overall: ['첫 문단입니다.', '둘째 문단입니다.'], strengths: ['식 세우기'], next: ['검산하기'], parentDraft: '안녕하세요, 가상 학부모님.\n이번 서술형 결과를 전해 드립니다.' },
    { name: '나루경', reportedTotal: 18, items: [{ no: 1, maxScore: 10, score: 10 }, { no: 2, maxScore: 10, score: 6 }] },
    { name: '한두루', items: [{ no: 1, maxScore: 10, score: 3 }, { no: 2, maxScore: 10, score: 3 }] },
    { name: '마바시', code: 'CCCCCC', checks: ['2번 답의 부호가 흐립니다'], items: [
        { no: 1, maxScore: 10, score: 7, steps: S([true, true, true]), uncertain: '7 인지 1 인지 애매' },
        { no: 2, maxScore: 10, score: 12, steps: S([false, false]) }] } ] };
(async () => {
  const exe = process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const br = await chromium.launch(exe ? { executablePath: exe } : {});
  const ctx = await br.newContext({ viewport: { width: 1400, height: 1000 } });
  let outside = 0;
  await ctx.route(/^https?:\/\//, (r) => { if (r.request().url() === 'http://lumen.test/app.html') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) }); outside++; return r.abort(); });
  const rosterSeed = [
    { id: 's1', name: '가나다', grade: '중학교 3학년', group: 'M3', lumen_rec_code: 'AAAAAA' }, { id: 's2', name: '나루정', grade: '중학교 3학년', group: 'M3', lumen_rec_code: 'BBBBBB' },
    { id: 's3', name: '마바사', grade: '중학교 3학년', group: 'M3', lumen_rec_code: 'CCCCCC' }, { id: 's4', name: '나간이', grade: '중학교 3학년', group: 'M3', lumen_rec_code: 'DDDDDD', withdrawn: true } ];
  await ctx.addInitScript((v) => { try { localStorage.setItem('or_studentdb', JSON.stringify(v)); } catch (e) {} }, rosterSeed);
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  const dialogs = []; let answer = true; pg.on('dialog', (d) => { dialogs.push(d.type() + ':' + d.message().slice(0, 60)); answer ? d.accept() : d.dismiss(); });
  await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const errs0 = errs.length;
  await pg.evaluate((seed) => {
    document.getElementById('login-overlay').style.display = 'none';
    localStorage.setItem('or_studentdb', JSON.stringify(seed));
    window.__S = {}; window.__F = {}; window.__W = []; window.__O = [];
    var fake = { from: function(){ return {
          select: function(){ return { eq: function(c, k){ return { maybeSingle: async function(){ return { data: (window.__S[k] !== undefined) ? { value: JSON.parse(JSON.stringify(window.__S[k])) } : null }; } }; } }; },
          upsert: async function(row){ window.__S[row.key] = JSON.parse(JSON.stringify(row.value)); window.__W.push(row.key); return { error: null }; } }; },
      storage: { from: function(b){ return { upload: async function(p, blob){ window.__F[b + '/' + p] = await blob.text(); return { error: null }; }, getPublicUrl: function(p){ return { data: { publicUrl: 'http://fake.store/' + b + '/' + p } }; } }; } } };
    esStoreGet = (function(){ return async function(key){ var r = await fake.from('lumen_store').select('value').eq('key', key).maybeSingle(); return r.data ? r.data.value : null; }; })();
    window.__fake = fake;
    window.fetch = async function(u){ u = String(u).split('?')[0]; if (u.indexOf('http://fake.store/') === 0) { var k = u.slice(18); if (window.__F[k] === undefined) throw new Error('없는 파일 ' + k); return { ok: true, json: async function(){ return JSON.parse(window.__F[k]); }, text: async function(){ return window.__F[k]; } }; } throw new Error('차단'); };
    window.open = function(u){ window.__O.push(String(u)); return null; };
  }, rosterSeed);
  /* 앱의 저장 함수(esStoreSet·esUpload)는 그대로 두고, 그 함수가 부르는 getSupaClient 만 가짜로 — 서술형 화면 안에서만 */
  await pg.evaluate(() => { window.__realSupa = getSupaClient; getSupaClient = function(){ return window.__fake; }; ES_INDEX = null; ES_WS = {}; VIEW = 'essay'; render(); });
  await pg.waitForTimeout(600);
  let r = await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => /채팅 결과 넣기/.test(x.innerText)); const a = [...document.querySelectorAll('button')].filter((x) => /PDF 올려서 시작/.test(x.innerText)); return { n: b.length, near: !!(b[0] && a[0] && b[0].parentElement === a[0].parentElement), vis: !!b[0] && b[0].getBoundingClientRect().height > 20 }; });
  t('목록 화면에 «📥 채팅 결과 넣기» 버튼(«PDF 올려서 시작» 옆)', r.n === 1 && r.near && r.vis, r);
  await pg.click('text=채팅 결과 넣기'); await pg.waitForTimeout(200);
  t('누르면 넣기 창(파일 고르기 + 붙여 넣기)', await pg.evaluate(() => !!document.getElementById('es32-file') && !!document.getElementById('es32-text')));
  await pg.fill('#es32-text', '{"format":"다른것"}'); await pg.click('text=읽고 확인 화면으로'); await pg.waitForTimeout(150);
  t('엉뚱한 파일이면 사유를 보여 주고 그 자리에 머문다', await pg.evaluate(() => /lumen-essay-chat/.test((document.getElementById('es32-err') || {}).innerText || '') && !!document.getElementById('es32-text')));
  /* 파일 고르기 길 */
  await pg.setInputFiles('#es32-file', { name: 'result.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(CHAT), 'utf8') }); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => [...document.querySelectorAll('.es32-row')].map((x) => { const s = x.querySelector('select'); return { pick: s.options[s.selectedIndex].text, warn: !!x.querySelector('.es32-iss'), txt: x.innerText.replace(/\s+/g, ' ').slice(0, 500) }; }));
  t('확인 화면: 학생 4줄', r.length === 4, r);
  t('① 똑같은 이름 → 명단 일치 · 검산 통과', /^가나다/.test(r[0].pick) && /명단 일치/.test(r[0].txt) && !r[0].warn, r[0]);
  t('② 비슷한 이름(나루경) → 나루정을 미리 고름 · «확인» · 합 불일치 ⚠', /^나루정/.test(r[1].pick) && /조금 다릅니다/.test(r[1].txt) && r[1].warn && /16점/.test(r[1].txt) && /18점/.test(r[1].txt), r[1]);
  t('③ 명단에 없는 이름 → «명단에 없음 — 건너뜀»', /명단에 없음/.test(r[2].pick), r[2]);
  t('④ 학생 코드로 찾음(이름이 조금 달라도) · 단계 모순·배점 초과·불확실·확인할 것 ⚠', /^마바사/.test(r[3].pick) && /학생 코드로 찾았습니다/.test(r[3].txt) && r[3].warn && /모두 맞음인데/.test(r[3].txt) && /배점 10점보다/.test(r[3].txt) && /불확실/.test(r[3].txt) && /부호가 흐립니다/.test(r[3].txt), r[3]);
  r = await pg.evaluate(() => ({ opts: [...document.querySelector('.es32-row select').options].map((o) => o.text).join('|'), go: document.getElementById('es32-go').innerText }));
  t('명단에는 퇴원생이 없고 · 넣을 학생 3명', !/나간이/.test(r.opts) && /3명 넣기/.test(r.go), r);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/es232_confirm.png' });
  /* 같은 학생을 두 번 고르면 막는다 → 되돌린다 */
  const idxOf = (name) => pg.evaluate((n) => { const s = document.querySelector('.es32-row[data-i="2"] select'); return [...s.options].filter((o) => o.text.indexOf(n) === 0)[0].value; }, name);
  await pg.selectOption('.es32-row[data-i="2"] select', await idxOf('가나다')); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ txt: document.querySelector('.es32-row[data-i="2"]').innerText, go: document.getElementById('es32-go').innerText }));
  t('같은 학생을 두 줄에서 고르면 «두 번 골랐습니다» · 그 둘은 빠진다', /두 번 골랐/.test(r.txt) && /2명 넣기/.test(r.go), r);
  await pg.selectOption('.es32-row[data-i="2"] select', ''); await pg.waitForTimeout(100);
  await pg.click('#es32-go'); await pg.waitForTimeout(900);
  r = await pg.evaluate(() => ({ done: (document.getElementById('es32-done') || {}).innerText, idx: window.__S.essay_index, files: Object.keys(window.__F), writes: window.__W.slice() }));
  const sess = (r.idx || [])[0] || {};
  t('저장: 색인(essay_index)에 회차 1개 · source=chat · 학생 3명', (r.idx || []).length === 1 && sess.source === 'chat' && sess.students.length === 3 && sess.examDate === '2026-12-10' && sess.maxTotal === 20 && /검토 대기 3명/.test(r.done || ''), r);
  t('저장: 학생별 JSON 이 school_pdfs/essay/{학생코드}/ 에 · 그림 파일은 없음', r.files.length === 3 && r.files.every((f) => /^school_pdfs\/essay\/(AAAAAA|BBBBBB|CCCCCC)\/es_[a-z0-9]+_\1_[a-z0-9]+\.json$/.test(f)), r.files);
  t('색인에는 lumen_store 의 essay_index 만 썼다', r.writes.join() === 'essay_index', r.writes);
  const rec = (c) => sess.students.filter((x) => x.code === c)[0] || {};
  t('색인 학생 줄: 이름은 명단 이름 · 검산 요약', rec('BBBBBB').name === '나루정' && rec('AAAAAA').verify.ok === true && rec('BBBBBB').verify.ok === false && rec('CCCCCC').verify.n === 5 && rec('BBBBBB').reportedTotal === 18, sess.students);
  let j = await pg.evaluate((u) => JSON.parse(window.__F[u.slice(18)]), rec('CCCCCC').json);
  t('결과 JSON: 기존 꼴(schema·student·pages[]·items·total·status) + verify·checks·readName·source', j.schema === 'essay-1.0' && j.student.name === '마바사' && Array.isArray(j.pages) && j.pages.length === 0 && j.items.length === 2 && j.total === 17 && j.maxTotal === 20 && j.status === '검토대기' && j.verify.ok === false && j.verify.issues.length === 5 && j.checks.length === 1 && j.readName === '마바시' && j.source === 'chat' && j.items[1].scoreRaw === 12 && j.items[1].score === 10 && j.items[0].verdict === '△', j);
  j = await pg.evaluate((u) => JSON.parse(window.__F[u.slice(18)]), rec('AAAAAA').json);
  t('결과 JSON: 읽은 풀이 보관 · 학부모 글 초안은 저장하지 않음', j.parentDraft === undefined && /완전제곱식/.test(j.items[0].work) && j.verify.ok === true && j.overall.length === 2, j);
  await pg.click('text=검토 목록으로'); await pg.waitForTimeout(400);
  r = await pg.evaluate(() => ({ chat: document.querySelectorAll('.es32-chat').length, warn: [...document.querySelectorAll('.es32-warn')].map((x) => x.innerText), why: [...document.querySelectorAll('.es32-why')].map((x) => x.innerText).join(' / '), body: document.body.innerText.indexOf('가상중 3학년 2학기 기말 서술형') >= 0 }));
  t('목록 카드: «💬 채팅 판독» 딱지 · «⚠ 확인 필요» 배지와 사유', r.chat === 1 && r.body && r.warn.length === 3 && /2명/.test(r.warn[0]) && /18점/.test(r.why) && /그 밖에 2건/.test(r.why), r);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/es232_list.png' });
  /* 검토 화면 — 답안 사진 없음 */
  await pg.evaluate((a) => esReview(a.s, a.t), { s: sess.id, t: rec('CCCCCC').sid }); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => { const w = document.getElementById('es-rv'); return { open: !!w, nopage: !!document.getElementById('es32-nopage'), emptyImg: w ? w.querySelectorAll('img:not([src]), img[src=""], img[src="undefined"]').length : -1, top: w ? w.querySelector('.esr-top').innerText.replace(/\s+/g, ' ') : '', ver: (document.getElementById('es32-verify') || {}).innerText || '', checks: !!document.getElementById('es32-checks'), checksOpen: (document.getElementById('es32-checks') || {}).open, qmark: w ? w.querySelectorAll('.es32-q').length : 0, item: (document.getElementById('es32-item') || {}).innerText || '', side: w ? w.querySelector('.esr-side').innerText.slice(0, 80) : '' }; });
  t('검토 화면이 열린다(답안 사진 없는 결과)', r.open && r.nopage && r.emptyImg === 0, r);
  t('검토 화면 위: «채팅 판독» · «⚠ 확인 필요 5»', /채팅 판독/.test(r.top) && /확인 필요 5/.test(r.top) && /마바사/.test(r.top), r.top);
  t('가운데 칸: 검산 사유 · «확인할 것»은 접힌 칸', /모두 맞음인데/.test(r.ver) && /부호가 흐립니다/.test(r.ver) && r.checks && r.checksOpen === false, r);
  t('문항 목록에 ⚠ 2개 · 지금 문항 확인 칸', r.qmark === 2 && /7 인지 1 인지/.test(r.item), r);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/es232_review.png' });
  /* 고치면 검산이 바로 바뀐다 */
  await pg.evaluate(() => { esRvScoreSet(10); es32ItemOk(); }); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ ver: document.getElementById('es32-verify').innerText, top: document.querySelector('#es-rv .esr-top').innerText.replace(/\s+/g, ' ') }));
  t('1번을 만점으로 고치고 «확인했습니다» → 사유 5 → 3', /확인 필요 3/.test(r.top) && !/모두 맞음인데/.test(r.ver) && !/불확실/.test(r.ver), r);
  await pg.evaluate(() => { esRvPick(1); esRvStep(0); esRvPage(1); esRvPick(-1); esRvPick(1); }); await pg.waitForTimeout(100);
  r = await pg.evaluate(() => ({ ver: document.getElementById('es32-verify').innerText, nopage: !!document.getElementById('es32-nopage'), pi: ESR.pi }));
  t('문항 바꾸기·단계 누르기·면 넘기기·총평을 눌러도 깨지지 않는다', r.nopage && r.pi === 0 && !/모두 틀림인데/.test(r.ver), r);
  await pg.evaluate(() => esRvSave(false)); await pg.waitForTimeout(400);
  j = await pg.evaluate((u) => ({ f: JSON.parse(window.__F[u.slice(18)]), idx: window.__S.essay_index[0].students.filter((x) => x.code === 'CCCCCC')[0] }), rec('CCCCCC').json);
  t('저장하면 결과 JSON·색인의 검산도 새로', j.f.total === 20 && j.f.verify.issues.length === 2 && j.idx.verify.n === 2 && j.idx.total === 20 && j.f.status === '검토대기', j);
  await pg.evaluate(() => esRvSave(true)); await pg.waitForTimeout(500);
  r = await pg.evaluate(() => ({ html: Object.keys(window.__F).filter((k) => /\.html$/.test(k)), opened: window.__O.length, st: window.__S.essay_index[0].students.filter((x) => x.code === 'CCCCCC')[0], rep: window.__F[Object.keys(window.__F).filter((k) => /\.html$/.test(k))[0]] || '' }));
  t('«검토 완료 + 리포트 만들기»: 사진이 없어도 리포트가 만들어진다', r.html.length === 1 && r.st.status === '검토완료' && !!r.st.url && r.opened === 1 && /마바사/.test(r.rep) && /20<small> \/ 20점/.test(r.rep) && !/전체 답안 보기/.test(r.rep) && !/<img/.test(r.rep), { html: r.html, st: r.st });
  await pg.evaluate(() => esRvClose()); await pg.waitForTimeout(300);
  r = await pg.evaluate(() => [...document.querySelectorAll('.es32-warn')].map((x) => x.innerText));
  t('검토 완료한 학생은 카드의 ⚠ 가 사라진다(남은 1명만)', r.length === 2 && /1명/.test(r[0]), r);
  /* 학부모 글 초안(접힌 칸) */
  await pg.evaluate((a) => esReview(a.s, a.t), { s: sess.id, t: rec('AAAAAA').sid }); await pg.waitForTimeout(400);
  r = await pg.evaluate(() => ({ ok: /이상 없음/.test((document.getElementById('es32-verify') || {}).innerText || ''), p: !!document.getElementById('es32-parent'), open: (document.getElementById('es32-parent') || {}).open, work: (document.getElementById('es32-work') || {}).innerText || '', top: document.querySelector('#es-rv .esr-top').innerText }));
  t('검산 통과한 학생: «검산 이상 없음» · 학부모 글 초안 칸 없음(저장 안 함) · 채팅이 읽은 풀이', r.ok && !r.p && /완전제곱식/.test(r.work) && !/확인 필요/.test(r.top), r);
  await pg.evaluate(() => esRvClose()); await pg.waitForTimeout(200);
  /* 같은 파일 다시 넣기 */
  const again = async (acc) => { answer = acc; dialogs.length = 0; await pg.evaluate((txt) => { es32Open(); es32Read(txt); }, JSON.stringify(CHAT)); await pg.waitForTimeout(400);
    const old = await pg.evaluate(() => !!document.getElementById('es32-old')); await pg.click('#es32-go'); await pg.waitForTimeout(900);
    const s = await pg.evaluate(() => ({ n: window.__S.essay_index.length, stu: window.__S.essay_index[0].students.map((x) => x.code + ':' + x.status + ':' + x.total).join(), files: Object.keys(window.__F).filter((k) => /\.json$/.test(k)).length, done: (document.getElementById('es32-done') || {}).innerText || '' })); answer = true; return Object.assign(s, { old, dlg: dialogs.join(' | ') }); };
  r = await again(false);
  t('같은 파일 다시 넣기: 미리 알리고 · 묻고 · «취소»면 아무것도 안 바뀐다', r.old && /confirm/.test(r.dlg) && r.n === 1 && /CCCCCC:검토완료:20/.test(r.stu) && r.files === 3 && !r.done, r);
  await pg.evaluate(() => es32Close());
  r = await again(true);
  t('«확인»이면 그 회차를 덮어쓴다 — 회차 1개 그대로 · 같은 파일 자리 · 검토 대기로', r.n === 1 && /CCCCCC:검토대기:17/.test(r.stu) && r.stu.split(',').length === 3 && r.files === 3 && /덮어썼습니다/.test(r.done), r);
  await pg.evaluate(() => es32Close());
  /* 시험일이 다르면 새 회차 */
  await pg.evaluate((txt) => { es32Open(); es32Read(txt); }, JSON.stringify(Object.assign({}, CHAT, { examDate: '2026-12-11' }))); await pg.waitForTimeout(300); await pg.click('#es32-go'); await pg.waitForTimeout(900);
  t('시험일이 다르면 새 회차', await pg.evaluate(() => window.__S.essay_index.length) === 2);
  await pg.evaluate(() => es32Close());
  /* 앱이 직접 가채점한 결과(사진 있음)에도 검산 */
  const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
  r = await pg.evaluate(async (png) => { const s = { id: 'es_ai1', title: '가짜 AI 회차', wsId: '', wsTitle: '', rubricSource: '', maxTotal: 20, createdAt: new Date().toISOString(), students: [] };
    const d = { items: [{ no: 1, maxScore: 10, score: 6, verdict: '△', found: true, pageRef: 1, errorType: '계산', confidence: 0.9, steps: [{ label: 'ㄱ', ok: true, note: '' }, { label: 'ㄴ', ok: true, note: '' }], comment: '', fix: '' }, { no: 2, maxScore: 10, score: 10, verdict: 'O', found: true, pageRef: 1, errorType: '', confidence: 0.9, steps: [], comment: '', fix: '' }], total: 16, maxTotal: 20, headline: '', overall: [], strengths: [], next: [], note: '' };
    const rec = await esSaveStudent(s, { student: { name: '가나다', code: 'AAAAAA', grade: '중학교 3학년' }, pages: [{ dataUrl: png }] }, d); s.students.push(rec); ES_INDEX.push(s); await esSaveIndex();
    await esReview(s.id, rec.sid); const w = document.getElementById('es-rv');
    const out = { rec: rec, side: !!w.querySelector('.esr-side #es32-verify'), nopage: !!document.getElementById('es32-nopage'), img: (w.querySelector('.esr-img img') || {}).src || '', chat: /채팅 판독/.test(w.querySelector('.esr-top').innerText), ver: (document.getElementById('es32-verify') || {}).innerText || '', file: JSON.parse(window.__F[rec.json.slice(18)]) };
    esRvClose(); return out; }, png);
  t('앱 가채점 결과에도 같은 검산(단계 다 맞는데 감점) · 색인에 요약', r.rec.verify.ok === false && r.rec.verify.n === 1 && r.rec.pages === 1 && r.file.verify.issues[0].code === 'step_all_ok' && r.file.source === undefined, r.rec);
  t('사진 있는 결과의 검토 화면: 답안 그림 그대로 · 검산 칸은 오른쪽 위 · 채팅 딱지 없음', r.side && !r.nopage && /^http:\/\/fake\.store\//.test(r.img) && !r.chat && /모두 맞음인데/.test(r.ver), r);
  /* 옛 결과(검산 칸이 없던 때 저장된 것)도 그대로 열린다 */
  r = await pg.evaluate(async () => { const old = { schema: 'essay-1.0', sid: 'es_old1_x', sessId: 'es_old1', title: '옛 회차', student: { name: '가나다', code: 'AAAAAA', grade: '' }, pages: ['http://fake.store/none.jpg'], items: [{ no: 1, maxScore: 10, score: 10, verdict: 'O', found: true, pageRef: 1, steps: [], comment: '', fix: '' }], total: 10, maxTotal: 10, headline: '', overall: [], strengths: [], next: [], note: '', status: '검토대기' };
    window.__F['school_pdfs/essay/AAAAAA/es_old1_x.json'] = JSON.stringify(old);
    ES_INDEX.push({ id: 'es_old1', title: '옛 회차', createdAt: '2026-11-01T00:00:00Z', maxTotal: 10, students: [{ sid: 'es_old1_x', code: 'AAAAAA', name: '가나다', total: 10, maxTotal: 10, status: '검토대기', json: 'http://fake.store/school_pdfs/essay/AAAAAA/es_old1_x.json', url: null, pages: 1 }] });
    render(); await esReview('es_old1', 'es_old1_x'); const w = document.getElementById('es-rv'); const o = { open: !!w, ver: !!document.getElementById('es32-verify'), warn: w.querySelectorAll('.es32-warn').length, card: document.body.innerText.indexOf('옛 회차') >= 0 }; esRvClose(); return o; });
  t('옛 결과(검산 칸 없음)도 그대로 열리고 ⚠ 가 붙지 않는다', r.open && r.warn === 0 && r.card, r);
  t('화면 오류 없음(넣기·검토 동안)', errs.length === errs0, errs.slice(errs0).join(' | '));
  if (errs0) console.log('   (참고: 앱을 켤 때 이미 있던 오류 ' + errs0 + '건 — ' + errs.slice(0, errs0).join(' | ').slice(0, 300) + ')');
  console.log('   밖으로 나가려다 막힌 요청 ' + outside + '건(모두 차단)');
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error('검사 중단:', e); process.exit(2); });
