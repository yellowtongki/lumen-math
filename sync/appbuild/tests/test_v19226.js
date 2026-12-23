#!/usr/bin/env node
/* 학원앱 v19-226 검사 — 📘 루멘 리포트 독립 화면(진도·리포트) · 왼쪽 반별 학생 칸 · 체크 인쇄 · 학부모 상담 연동 · 가짜 자료 · 외부망 차단 · 서버 쓰기 없음(가짜 응답)
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19226.js lumen_v19-226.html   (SHOT=파일.png 이면 화면 그림) */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-226.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info === undefined ? '' : String(info).slice(0, 300))))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: process.env.NOHINT ? ['--font-render-hinting=none', '--disable-font-subpixel-positioning=false'] : [] });
  const pg = await (await br.newContext({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  const LIBS = process.env.LIBS || '';   /* html2canvas·jspdf 를 둔 폴더(없으면 PDF 검사는 건너뜀) */
  const fs = require('fs'); const lib = (n) => { try { return fs.readFileSync(LIBS + '/' + n, 'utf8'); } catch (e) { return null; } };
  const H2C = LIBS && lib('html2canvas-1.4.1/dist/html2canvas.min.js'), JPDF = LIBS && lib('jspdf-2.5.1/dist/jspdf.umd.min.js');
  await pg.route(/^https?:\/\//, (r) => { const u = r.request().url();
    if (u === 'http://lumen.test/app.html') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) });   /* 실제처럼 웹 주소로 연다(파일 주소에서는 내려받는 파일 이름이 안 붙는다) */
    if (H2C && /html2canvas\.min\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: H2C });
    if (JPDF && /jspdf\.umd\.min\.js/.test(u)) return r.fulfill({ status: 200, contentType: 'application/javascript', body: JPDF });
    return r.abort(); });
  if (process.env.NOFO) await pg.addInitScript(() => { window.__NOFO = 1; });
  pg.on('console', (m) => { if (/^how=/.test(m.text())) console.log(m.text()); });
  const downloads = []; pg.on('download', (d) => downloads.push(d));
  await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const o = await pg.evaluate(async () => {
    const out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.fetch = () => Promise.reject(new Error('차단'));
    const writes = {};
    const q = { select: () => q, eq: () => q, in: () => q, gte: () => q, lt: () => q, like: () => q, order: () => q, limit: () => q, range: () => Promise.resolve({ data: [] }), upsert: (v) => { const r = Array.isArray(v) ? v[0] : v; if (r && r.key) writes[r.key] = r.value; return Promise.resolve({ data: [], error: null }); }, then: (f) => Promise.resolve({ data: [] }).then(f) };
    window.getSupaClient = () => ({ from: () => q });
    window.supaSetItem = (k, v) => { writes[k] = JSON.parse(JSON.stringify(v)); return Promise.resolve(); };
    students = [
      { id: 'a', name: '가나다', grade: '중학교 3학년', group: 'T7', school: '옥길중학교', lumen_rec_code: 'A1',
        lumen_planner: { '2026.10.05': 6, '2026.10.06': 8, '2026.11.03': 9, '2026.11.04': 9 }, lumen_hw: { '2026-11-03': { p: 100, c: 30, w: 100 }, '2026-11-05': { p: 100, c: 40, w: 60 } },
        lumen_attendance: { '2026-10-24': { status: 'absent', reason: '병원' } } },
      { id: 'b', name: '라마바', grade: '중학교 1학년', group: 'M4', school: '범박중학교', lumen_rec_code: 'B1', lumen_planner: {} },
      { id: 'c', name: '사아자', grade: '고등학교 1학년', group: 'H1', school: '소사고등학교', lumen_rec_code: 'C1', lumen_planner: {} }];
    const row = (code, n, ok, rank, extra) => Object.assign({ code, n, ok, rate: n ? Math.round(ok * 100 / n) : 0, pts: n * 10, rank, label: '골드 I', tierName: '골드', days: 30, bonus: 100, hard: 12, from: '2026-10-02' }, extra || {});
    LR.common = { board: { seasonId: 'S1', name: '2학기 기말 진도 레이스', from: '2026-10-01', to: '2026-12-17', tiers: [{ k: 'b', n: '브론즈', at: 0 }, { k: 'g', n: '골드', at: 2000 }, { k: 'p', n: '플래티넘', at: 4000 }],
        mid: [row('B1', 500, 400, 1, { from: '2026-10-01' }), row('A1', 300, 210, 2), row('C1', 100, 50, 3, { from: '2026-10-14' })], compare: { mid: { avgN: 250 } },
        buff: { boost: { windows: [{ sch: '옥길중', grs: ['중3'], from: '2026-10-30', to: '2026-11-17' }, { sch: '옥길중', grs: ['중1', '중2'], from: '2026-12-04', to: '2026-12-22' }, { sch: '범박중', grs: ['중1', '중2'], from: '2026-11-25', to: '2026-12-10' }] } } },
      cal: [{ name: '소사고등학교', exams: [{ label: '2학기 기말', from: '2026-12-10', to: '2026-12-16', grades: null }] }, { name: '옥길중학교', exams: [{ label: '2학기 기말', from: '2026-11-13', to: '2026-11-17', grades: [3] }] }], log: { p: {} } };
    RC.loaded = true; RC.state = { calls: { '2026-10-17': { a: { on: true, snap: { score: 55 }, ws: { n: 10, wsId: 777 } } }, '2026-10-24': { a: { on: true, snap: { score: 50 }, ws: { n: 9, wsId: 778 } } } }, dates: {}, periods: {} };
    const recs = [];
    for (let i = 0; i < 40; i++) recs.push({ source: '교재', book_id: 11, result: i % 4 ? 'O' : 'X', level: (i % 4) + 1, score_datetime: '2026-10-' + String(10 + (i % 15)).padStart(2, '0') + 'T05:00:00Z' });
    for (let i = 0; i < 10; i++) recs.push({ source: '학습지', result: i < 8 ? 'O' : 'X', level: 2, score_datetime: '2026-10-17T06:00:00Z', worksheet_title: '리커버리 10/17 가나다', worksheet_id: 777, student_worksheet_id: 9001, school: 'MIDDLE' });
    for (let i = 0; i < 10; i++) recs.push({ source: '학습지', result: i < 8 ? 'O' : 'X', level: 2, score_datetime: '2026-10-19T06:00:00Z', worksheet_title: '[오답 1] 리커버리 10/17 가나다', worksheet_id: 779, student_worksheet_id: 9003, school: 'MIDDLE' });
    for (let i = 0; i < 5; i++) recs.push({ source: '학습지', result: 'O', level: 2, score_datetime: '2026-11-10T06:00:00Z', worksheet_title: '리커버리 보충', worksheet_id: 780, student_worksheet_id: 9004, school: 'MIDDLE' });
    for (let i = 0; i < 4; i++) recs.push({ source: '학습지', result: 'O', level: 2, score_datetime: '2026-11-06T06:00:00Z', worksheet_title: '[오답] 리커버리 11/7 가나다', worksheet_id: 781, student_worksheet_id: 9005, school: 'MIDDLE' });
    recs.push({ source: '학습지', result: '-', level: 2, score_datetime: '2026-10-18T06:00:00Z', worksheet_title: '미채점', student_worksheet_id: 9002 });
    const mkData = (st, P, extra) => Object.assign({ code: st.lumen_rec_code, P, recs: [], aha: [], subs: [], sungong: null, stuck: null, saved: [], tests: [], vod: [] }, extra || {});
    CNS.id = 'a'; LR.pk = 'race'; LR.view = 'one';
    const Pa = lrPeriod(students[0]);
    out.period = Pa.from + '~' + Pa.to + '/' + Pa.key;
    out.periodB = lrPeriod(students[1]).from; out.periodC = lrPeriod(students[2]).from;
    LR.data[lrKey(students[0], Pa)] = mkData(students[0], Pa, { recs,
      aha: [{ id: 'x1', created_at: '2026-10-20T03:00:00Z', status: 'resolved', kind: 'ask', error_types: ['문제잘못읽음', '연산오류'] }, { id: 'x2', created_at: '2026-11-02T03:00:00Z', status: 'pending', kind: 'ask', error_types: ['문제잘못읽음'] }],
      subs: [{ title: '이차함수', submittedAt: '2026-10-12T10:00:00Z' }, { title: '원의 성질', submittedAt: '2026-10-20T10:00:00Z' }, { title: '옛것', submittedAt: '2026-09-01T10:00:00Z' }],
      stuck: { '2026-10-20': [1, 2, 3, 4, 5, 6, 7] }, tests: [{ d: '2026-10-15', s: 55, avg: 85, nat: true, t: '중3 주간' }, { d: '2026-12-03', s: 40, avg: null, nat: false, t: '선행' }, { d: '2026-09-01', s: 99, avg: 80, nat: true, t: '기간 밖' }],
      saved: [{ at: '2026-10-01T00:00:00Z', pk: '2026-09', from: '2026-09-01', to: '2026-09-30', label: '2026년 9월', nums: { perWk: 20, rate: 60, recWk: 1, hwC: 20 } }] });
    /* ① 계산 */
    const X = lrX(students[0]);
    out.n = X.n + '/' + X.rate + '/' + X.actDays; out.bookN = X.bookN + '/' + X.wsN + '/' + X.sheetN;
    out.rcD = X.rc.map((c) => c.date + ':' + (c.shN || 0)).join(',') + '/' + X.rcSheetN;
    out.rc = X.rcCall + '/' + X.rcDone + '/' + X.rc.map((c) => c.st + (c.rate != null ? c.rate : '')).join(',');
    out.aha = X.aha.n + '/' + X.aha.res + '/' + (X.aha.err[0] || {}).t + (X.aha.err[0] || {}).n;
    out.rec = X.rec.n; out.pl = X.pl.days + '/' + X.pl.avg; out.hw = JSON.stringify(X.hw); out.att = X.att.absent; out.tests = X.tests.length; out.stuck = X.stuck;
    out.winA = JSON.stringify(X.win.map((w) => w.label + ' ' + w.from + '~' + w.to));
    out.winB = JSON.stringify(lrWindows(students[1], lrPeriod(students[1])).map((w) => w.label + ' ' + w.from + '~' + w.to));
    out.winC = JSON.stringify(lrWindows(students[2], lrPeriod(students[2])).map((w) => w.label + ' ' + w.from + '~' + w.to));
    out.memo = X.memo.join('|'); out.prev = !!X.prev;
    /* ② 화면 */
    VIEW = 'lumrep'; render(); await wait(300);
    const C = () => document.getElementById('CONTENT').innerHTML, T = () => document.getElementById('CONTENT').innerText;
    out.html = C(); out.text = T(); out.ctl = /crSetMonths/.test(C()); out.topBtn = /가나다 인쇄·PDF/.test(T()) && /이 학생 상담 화면/.test(T());
    /* 여섯 칸 색 (v19-226) */
    const chips = () => [...document.querySelectorAll('.lr-sum > div')].map((d) => (d.querySelector('span').innerText.slice(0, 6) + ':' + ((d.querySelector('i') || {}).innerText || '-'))).join('|');
    out.chips0 = chips(); out.cardsTxt = [...document.querySelectorAll('.lr-sum > div')].map((d) => d.innerText.replace(/\n/g, ' / ')).join(' || ');
    out.rcGreen = /background:\s*rgb\(230, 246, 241\)|#e6f6f1/.test(document.querySelectorAll('.lr-sum > div')[2].getAttribute('style'));
    out.noRes = !/건 해결/.test(T()); out.printChip = /양호|보통|부족/.test(lrReport(X, 'print')) && /#e6f6f1/.test(lrReport(X, 'print'));
    /* 🚑 리커버리 상자 · 결산 (v19-226) */
    const boxEl = () => document.querySelector('.lr5-box'); out.box = boxEl() ? boxEl().innerText.replace(/\n+/g, ' / ') : '';
    const pr5 = lrReport(lrX(students[0]), 'print'); out.boxPrint = /학원이 따로 챙긴 보충/.test(pr5) && !/🔒 주간테스트/.test(pr5) && !/결석\(병원\)/.test(pr5) && /결석/.test(pr5);
    const P0 = lrPeriod(null); LR.rcAll[P0.key] = lr5Build(P0, recs.map((r) => Object.assign({ lumen_rec_code: 'A1' }, r)));
    const T5 = LR.rcAll[P0.key].T; out.rcT = [T5.days, T5.callStu, T5.dayN, T5.part, T5.sheets, T5.retry, T5.q, T5.first, T5.scAvg, T5.maxRetry, T5.rd.join('')].join('/');
    render(); out.boxAcad = /루멘수학 전체로는 1명에게 3번, 맞춤 학습지 4장/.test(T());
    lrSetView('rc'); await wait(100); out.rcView = T(); out.rcRows = document.querySelectorAll('.lr5-tb tr.row').length; out.rcSvg = !!document.querySelector('#CONTENT svg rect');
    out.rcLeft = /리커버리 결산/.test(perViewLeftNav('lumrep'));
    document.querySelector('.lr5-tb tr.row').click(); await wait(100); out.rcPick = LR.view + '/' + CNS.id;
    CNS.id = 'b'; LR.data[lrKey(students[1], lrPeriod(students[1]))] = mkData(students[1], lrPeriod(students[1]), {}); render(); out.noCall = /이번 기간에는 따로 부를 일이 없었습니다/.test(T()); CNS.id = 'a'; render();
    /* 평균 고르기 */
    const card = () => [...document.querySelectorAll('.lr-sum > div')].slice(0, 2).map((d) => d.querySelector('small').innerText.replace(/\n/g, ' / ')).join(' || ');
    students.push({ id: 'd', name: '차카타', grade: '중학교 3학년', group: 'T7', school: '옥길중학교', lumen_rec_code: 'D1', lumen_planner: {} });
    LR.common.board.mid.push(row('D1', 700, 630, 4));
    LR.avgMode = 'both'; render(); out.avBoth = card(); out.avBar = /학원 4명 · 중3 2명 기준/.test(T());
    lr3AvgMode('acad'); out.avAcad = card(); lr3AvgMode('grade'); out.avGrade = card(); out.avGradePrint = /중3 평균 500/.test(lrReport(lrX(students[0]), 'print'));
    lr3AvgMode('off'); out.avOff = card(); lr3AvgMode('both');
    CNS.id = 'b'; LR.data[lrKey(students[1], lrPeriod(students[1]))] = mkData(students[1], lrPeriod(students[1]), {}); render(); out.avSolo = card() + ' ## ' + /한 명뿐/.test(T()); CNS.id = 'a';
    students.pop(); LR.common.board.mid.pop(); render();
    /* 메뉴 · 왼쪽 칸 */
    const sg = GROUPS.filter((g) => g.key === 'score')[0].subs.map((x) => x.v); out.menu = sg.indexOf('lumrep') - sg.indexOf('mfrep');
    const L = () => { const d = document.createElement('div'); d.innerHTML = perViewLeftNav('lumrep'); return d; };
    let l = L(); out.leftG = [...l.querySelectorAll('.lr3-g button')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()).join('|');
    out.leftS = [...l.querySelectorAll('.lr3-s button')].map((b) => b.childNodes[0].textContent).join(','); out.leftOn = (l.querySelector('.lr3-s.on button') || {}).innerText || '';
    out.leftPr0 = l.querySelector('.lr3-pr').disabled;
    lr3Fold(1); l = L(); out.leftS2 = [...l.querySelectorAll('.lr3-s button')].map((b) => b.childNodes[0].textContent).join(',');
    lr3SelG(0, true); lrSel('a', true); l = L(); out.leftPr2 = l.querySelector('.lr3-pr').innerText + '/' + l.querySelector('.lr3-pr').disabled; out.gChk = l.querySelectorAll('.lr3-g input:checked').length + '/' + l.querySelectorAll('.lr3-s input:checked').length;
    out.topSel = /고른 2명 인쇄·PDF/.test(T());
    let doc = ''; const wo = window.open; window.open = () => ({ document: { write: (x) => { doc += x; }, close: () => {}, open: () => {} }, focus: () => {}, print: () => {}, close: () => {} });
    lr3PrintSel(); await wait(1500); window.open = wo; out.prDoc = [/가나다 학생/.test(doc), /사아자 학생/.test(doc), /라마바 학생/.test(doc)].join(',');
    lr3SelAll(false); out.selClear = Object.keys(LR.sel).length;
    lr3Q('라마'); l = L(); out.search = [...l.querySelectorAll('.lr3-s button')].map((b) => b.childNodes[0].textContent).join(',') + '/' + l.querySelectorAll('.lr3-g').length; lr3Q('');
    lr3Pick('b'); out.pick = CNS.id + '/' + /라마바 학생/.test(T()); lr3Pick('a'); LR.fold = {};
    /* 📞 학부모 상담 쪽 */
    VIEW = 'counsel'; render(); await wait(200);
    out.tab = CNS.tab; out.tabFirst = (document.querySelector('.cn2-tab') || {}).innerText; out.tabN = document.querySelectorAll('.cn2-tab').length; out.cnsCtl = /crSetMonths/.test(C());
    out.brief = (document.getElementById('lr-brief') || {}).innerText || '';
    lr3Go('a'); await wait(100); out.go = VIEW + '/' + /가나다 학생/.test(T());
    out.print = lrReport(X, 'print');
    /* 전국 평균 선 끄기 */
    LR.showAvg = false; render(); out.avgOff = !/전국 평균<\/span>/.test(C()); LR.showAvg = true;
    /* ③ 한마디 고쳐 쓰기 → 인쇄에 반영 */
    LR.op[lrKey(students[0], Pa)] = '원장이 고쳐 쓴 문장'; out.printOp = /원장이 고쳐 쓴 문장/.test(lrReport(lrX(students[0]), 'print'));
    /* ④ 저장 */
    lrSave(); await wait(200); out.saved = JSON.stringify(writes['lumrep_A1'] || null); out.log = JSON.stringify(writes['lumrep_log'] || null);
    /* ⑤ 통화 대본 · 상담 기록 탭 */
    VIEW = 'counsel'; render(); cn2Tab('script'); await wait(200); out.script = T(); out.scriptErr = /오류/.test(T()) && !/연산 오류/.test(T());
    cn2Tab('log'); await wait(100); out.logTab = /통화 메모/.test(T());
    document.getElementById('cns-note').value = '어머님과 통화'; delete writes['lumrep_A1']; cn2Save(); await wait(300);
    out.counselSave = JSON.stringify((writes['lumrep_A1'] || {}).list ? writes['lumrep_A1'].list.slice(-1)[0] : null);
    cn2Tab('rep'); await wait(100); out.repTab = /crSetMonths/.test(C());
    /* ⑥ 월별 */
    VIEW = 'lumrep'; lrSetPk('2026-11'); const Pm = lrPeriod(students[0]); out.month = Pm.from + '~' + Pm.to + '/' + Pm.label;
    LR.data[lrKey(students[0], Pm)] = mkData(students[0], Pm, { recs: recs.map((r) => Object.assign({}, r, { score_datetime: r.score_datetime.replace('2026-10', '2026-11') })) });
    render(); await wait(100); out.monthText = T(); out.monthWin = JSON.stringify(lrX(students[0]).win.map((w) => w.label + ' ' + w.from + '~' + w.to));
    /* ⑦ 전체 표 */
    lrSetPk('race'); LR.all[lrPeriod(null).key] = { rows: { a: { n: 300, rate: 70, days: 30, rcCall: 2, rcSheet: 1, aha: 2, rec: 2, plDays: 4, plAvg: 8, tier: '골드 I' }, b: { n: 500, rate: 80, days: 40, rcCall: 3, rcSheet: 0, aha: 0, rec: 9, plDays: 10, plAvg: 7, tier: '골드 I' }, c: { n: 100, rate: 50, days: 9, rcCall: 0, rcSheet: 0, aha: 1, rec: 0, plDays: 0, plAvg: null, tier: '골드 I' } }, at: 'x' };
    lrSetView('all'); await wait(100); out.all = T(); out.allBad = document.querySelectorAll('.lr-all .bad').length; out.allRows = document.querySelectorAll('.lr-all tr.row').length;
    lrSel('b', true); out.selBtn = /고른 1명 인쇄/.test(T());
    LR.sort = 'rate'; render(); out.sortFirst = (document.querySelector('.lr-all tr.row b') || {}).innerText;
    lrOpen('b'); await wait(100); out.openB = CNS.id + '/' + LR.view;
    out.writeKeys = Object.keys(writes).sort().join(',');
    return out;
  });
  /* 📄 학생마다 PDF 하나씩 (v19-226) */
  const left6 = await pg.evaluate(() => { LR.sel = {}; CNS.id = 'a'; LR.view = 'one'; LR.pk = 'race'; VIEW = 'lumrep'; render(); const d = document.createElement('div'); d.innerHTML = perViewLeftNav('lumrep'); const b0 = d.querySelectorAll('.lr3-pr')[1];
    const r0 = b0.innerText + '/' + b0.disabled; lrSel('a', true); lrSel('c', true); d.innerHTML = perViewLeftNav('lumrep'); const b1 = d.querySelectorAll('.lr3-pr')[1]; return r0 + ' || ' + b1.innerText + '/' + b1.disabled + ' || ' + /PDF 파일로 저장/.test(document.getElementById('CONTENT').innerText); });
  t('📄 왼쪽 초록 단추: 체크 전 꺼짐 → «고른 2명 PDF 따로 저장» · 위 «PDF 파일로 저장»', /학생별 PDF 따로 저장\/true \|\| 📄 고른 2명 PDF 따로 저장\/false \|\| true/.test(left6), left6);
  if (H2C && JPDF){
    const pdf = await pg.evaluate(async () => { const P = lrPeriod(students[2]); LR.data[lrKey(students[2], P)] = LR.data[lrKey(students[2], P)] || { code: 'C1', P, recs: [], aha: [], subs: [], sungong: null, stuck: null, saved: [], tests: [], vod: [] };
      const before = document.getElementById('CONTENT').innerHTML.length; if (window.__NOFO) LR6.nofo = true; LR6.font = '"Inter","WenQuanYi Zen Hei",sans-serif';   /* 검사 컴퓨터에 깔린 글꼴 이름으로(맥·윈도우 글꼴이 없다) */ await lr6FilesSel(); console.log('how=' + LR6.how); return { last: LR6.last, busy: LR6.busy, host: !!document.getElementById('lr6-host'), same: Math.abs(document.getElementById('CONTENT').innerHTML.length - before) < 2000 }; });
    await pg.waitForTimeout(800);
    const names = downloads.map((d) => d.suggestedFilename()); let sizes = [], heads = [];
    for (const d of downloads){ const p = await d.path(); const b = fs.readFileSync(p); sizes.push(b.length); heads.push(b.slice(0, 5).toString()); if (process.env.PDFOUT) fs.copyFileSync(p, process.env.PDFOUT + '/r' + sizes.length + '.pdf'); }
    t('📄 학생 2명 → 파일 2개, 이름에 학생 이름', names.length === 2 && pdf.last[0].name === '루멘리포트_가나다_레이스결산.pdf' && pdf.last[1].name === '루멘리포트_사아자_레이스결산.pdf', names.join(',') + JSON.stringify(pdf.last));   /* 검사용 브라우저는 한글 파일 이름을 못 돌려줘서 앱이 붙인 이름을 본다 */
    t('📄 진짜 PDF 이고 내용이 있다 · 쪽수 1~3', heads.every((h) => h === '%PDF-') && sizes.every((n) => n > 30000) && pdf.last.every((r) => r.pages >= 1 && r.pages <= 3), sizes.join(',') + ' ' + JSON.stringify(pdf.last));
    t('📄 끝나면 화면 뒤 그림판을 치우고 단추가 돌아온다', !pdf.busy && !pdf.host, JSON.stringify(pdf));
    const lg = await pg.evaluate(() => JSON.stringify((LR.common.log.p['race_S1'] || {}))); t('📄 «인쇄함» 기록이 남는다', /"A1":\{[^}]*"print"/.test(lg) && /"C1":\{[^}]*"print"/.test(lg), lg);
  } else console.log('⏭ PDF 만들기 검사는 건너뜀 (LIBS 폴더 없음)');
  if (process.env.SHOT){ await pg.evaluate(() => { CNS.id = 'a'; LR.view = 'one'; LR.pk = 'race'; render(); }); await pg.waitForTimeout(300); await pg.screenshot({ path: process.env.SHOT, fullPage: true }); }
  t('레이스 기간 = 학생 자기 시작일(10/2)~12/17', o.period === '2026-10-02~2026-12-17/race_S1', o.period);
  t('학교마다 시작일이 다르다(10/1 · 10/14)', o.periodB === '2026-10-01' && o.periodC === '2026-10-14', o.periodB + ' ' + o.periodC);
  t('푼 문제·정답률·채점한 날은 레이스 순위표 숫자', o.n === '300/70/30', o.n);
  t('교재 40 · 학습지 29문제 · 4장(미채점은 안 셈)', o.bookN === '40/29/4', o.bookN);
  t('리커버리는 날짜로: 3일 불림 · 2일 참여 · 1일 결석', o.rc === '3/2/done80,absent,done100', o.rc);
  t('같은 날 학습지 2장은 하루로(10/17) · 날짜 없는 학습지는 앞 토요일(11/7) · 예정일 하루 전에 푼 것도 11/7 · 시도는 4번', o.rcD === '2026-10-17:2,2026-10-24:0,2026-11-07:2/4', o.rcD);
  t('아하노트 2건 · 1건 해결 · 가장 많은 이유', o.aha === '2/1/문제를 잘못 읽음2', o.aha);
  t('녹음은 기간 안 2회만', o.rec === 2, o.rec);
  t('플래너 4일 평균 8', o.pl === '4/8', o.pl);
  t('숙제 평균 풀이 100 · 채점 35 · 오답 80', o.hw === '{"n":2,"p":100,"c":35,"w":80}', o.hw);
  t('결석 1 · 테스트 2(기간 밖 제외) · 막힌 문제 7', o.att === 1 && o.tests === 2 && o.stuck === 7, [o.att, o.tests, o.stuck]);
  t('🗓 옥길중 중3 시험 대비 = 10/30~11/17 (중1·2 창은 안 들어감)', o.winA === '["옥길중 시험 대비 2026-10-30~2026-11-17"]', o.winA);
  t('🗓 범박중 중1 시험 대비 = 11/25~12/10', o.winB === '["범박중 시험 대비 2026-11-25~2026-12-10"]', o.winB);
  t('🗓 소사고 고1 = 학사일정 시험 3주 전~끝(11/19~12/16)', o.winC === '["소사고 2학기 기말 대비 2026-11-19~2026-12-16"]', o.winC);
  t('원장 메모에 순위 · 결석한 리커버리', /3명 중 <b>2위/.test(o.memo) && /리커버리 10\/24 결석\(병원\)/.test(o.memo), o.memo);
  t('메뉴: 📈 진도·리포트 ▸ 월간보고서 바로 뒤에 📘 루멘 리포트', o.menu === 1, o.menu);
  t('칸마다 딱지: 푼 문제·정답률 양호 · 리커버리 참여 보통 · 아하 보통 · 녹음 부족 · 플래너 부족', o.chips0 === '푼 문제:양호|정답률:양호|🚑 리커버:참여 보통|아하노트:보통|하브루타 녹:부족|플래너:부족', o.chips0);
  t('리커버리 칸은 녹색 · «2일 참여 / 불린 3일 · 학습지 시도 4번 · 29문제»', o.rcGreen && /2일 참여 \/ 불린 3일/.test(o.cardsTxt) && /학원이 따로 챙긴 보충/.test(o.cardsTxt) && /학습지 시도 4번 · 29문제/.test(o.cardsTxt), o.cardsTxt);
  t('플래너 «4일 / 77일 중 · 5% 제출 · 평균 8점»', /4일 \/ 77일 중/.test(o.cardsTxt) && /5% 제출 · 평균 8점/.test(o.cardsTxt), o.cardsTxt);
  t('아하노트 «해결» 건수는 안 나온다 · 색은 인쇄에도', o.noRes && o.printChip && /한 주에 0.2건꼴/.test(o.cardsTxt), o.cardsTxt);
  t('🚑 상자: 따로 부른 날 3일 · 참여 2일 · 맞춤 학습지 2장 15문제 · 다시 풀기 2번 14문제', /따로 부른 날 \/ 3일/.test(o.box) && /참여한 날 \/ 2일/.test(o.box) && /2장 · 15문제/.test(o.box) && /다시 풀기 \/ 2번 · 14문제/.test(o.box), o.box);
  t('🚑 날짜 칸: 10/17 맞춤 10문제 80% · 1번 더 · 10/24 결석(병원 — 화면만) · 11/7 1번 더', /10\/17.*맞춤 학습지 10문제 · 80%.*틀린 문제 1번 더 풀기/.test(o.box) && /10\/24.*결석\(병원\).*학습지는 만들어 두었습니다/.test(o.box) && /11\/7.*틀린 문제 1번 더 풀기/.test(o.box), o.box);
  t('🚑 화면에만 날짜별 점수 · 평균 한 줄은 «55점 → 처음 정답률 87%»', /🔒 주간테스트 55점/.test(o.box) && /부를 때 주간테스트 평균 53점 → 리커버리 학습지 처음 정답률 87%/.test(o.box), o.box);
  t('🚑 인쇄본엔 날짜별 점수·결석 사유가 없다', o.boxPrint, '');
  t('🚑 결산 셈: 3일 · 1명 · 3번 · 참여 2 · 4장 · 다시 2 · 29문제', o.rcT === '3/1/3/2/4/2/29/87/53/1/02000', o.rcT);
  t('🚑 학생 상자에 학원 전체 한 줄', o.boxAcad, '');
  t('🚑 리커버리 결산 화면: 문장 · 여덟 칸 · 그래프 · 학생 표 · 왼쪽 단추', /3일 동안 학생 1명을 모두 3번/.test(o.rcView) && /틀린 문제 다시 풀기/.test(o.rcView) && /단원 처방/.test(o.rcView) && o.rcRows === 1 && o.rcSvg && o.rcLeft, o.rcView.slice(0, 200));
  t('🚑 표의 줄을 누르면 그 학생 보고서 · 안 불린 학생은 한 줄', o.rcPick === 'one/a' && o.noCall, o.rcPick);
  t('평균: 학원 + 학년 둘 다(기본)', o.avBoth === '학원 평균 400 ▼ / 중3 평균 500 ▼ || 학원 평균 73% ▼ / 중3 평균 80% ▼' && o.avBar, o.avBoth);
  t('평균: 학원만 · 학년만(인쇄에도) · 안 보임', o.avAcad === '학원 평균 400 ▼ || 학원 평균 73% ▼' && o.avGrade === '중3 평균 500 ▼ || 중3 평균 80% ▼' && o.avGradePrint && o.avOff === '채점한 날 30일 || 맞음 210', [o.avAcad, o.avGrade, o.avOff]);
  t('같은 학년이 혼자면 학원 평균만', /^학원 평균 400 ▲ \|\| 학원 평균 73% ▲ ## true$/.test(o.avSolo), o.avSolo);
  t('독립 화면 위 단추: 이 학생 인쇄 · 상담 화면으로', o.topBtn, '');
  t('왼쪽 칸: 반 3개 · 고른 학생 반(T7)만 펴짐', /^👥 H1 ?1명 ▼\|👥 M4 ?1명 ▼\|👥 T7 ?1명 ▲$/.test(o.leftG) && o.leftS === '가나다' && /가나다/.test(o.leftOn), o.leftG + ' / ' + o.leftS);
  t('체크 전에는 인쇄 단추가 꺼져 있다', o.leftPr0 === true, o.leftPr0);
  t('반을 누르면 펴진다', o.leftS2 === '라마바,가나다', o.leftS2);
  t('반 네모 = 그 반 전체 · 학생 네모 = 한 명 → «고른 2명 인쇄»', /고른 2명 인쇄·PDF\/false/.test(o.leftPr2) && o.gChk === '2/1' && o.topSel, o.leftPr2 + ' ' + o.gChk);
  t('체크한 학생만 인쇄된다(가나다·사아자 O · 라마바 X)', o.prDoc === 'true,true,false', o.prDoc);
  t('모두 풀기 · 이름 검색 · 이름 누르면 그 학생', o.selClear === 0 && o.search === '라마바/1' && o.pick === 'b/true', [o.selClear, o.search, o.pick]);
  t('📞 학부모 상담 탭은 예전 3개(상담 리포트가 첫 탭)', o.tab === 'rep' && /상담 리포트/.test(o.tabFirst || '') && o.tabN === 3 && o.cnsCtl, o.tab + ' ' + o.tabFirst + ' ' + o.tabN);
  t('숫자 띠의 «📘 보고서 열기» → 독립 화면', /보고서 열기/.test(o.brief) && o.go === 'lumrep/true', o.go);
  t('보고서 여섯 칸 · 시험 대비 띠 · 리커버리 칸', /푼 문제/.test(o.text) && /하브루타 녹음/.test(o.text) && /옥길중 시험 대비 10\/30~11\/17/.test(o.html) && /주간테스트 55점/.test(o.text) && /결석\(병원\)/.test(o.text), '');
  t('지난 보고서 대비 줄', o.prev && /지난 보고서\(/.test(o.text), '');
  t('화면엔 원장 메모가 보이고 옛 기간·집중 교재 칸은 숨김', /원장만 보는 상담 준비 메모/.test(o.text) && !o.ctl, o.ctl);
  t('30초 브리핑 아래 숫자 여섯 개', /푼 문제 300/.test(o.brief) && /리커버리 2\/3/.test(o.brief) && /플래너 4일/.test(o.brief), o.brief);
  t('인쇄본엔 원장 메모·순위·입력 칸이 없다', !/원장만 보는/.test(o.print) && !/2위/.test(o.print) && !/<textarea/.test(o.print) && /가나다 학생/.test(o.print), '');
  t('전국 평균 선 끄기', o.avgOff, '');
  t('고쳐 쓴 한마디가 인쇄에 나간다', o.printOp, '');
  t('💾 저장 → lumrep_A1 에 숫자 · lumrep_log 에 기록', /"n":300/.test(o.saved) && /"pk":"race"/.test(o.saved) && /원장이 고쳐 쓴 문장/.test(o.saved) && /"race_S1":\{.*"A1":\{[^}]*"save"/.test(o.log), o.saved + ' ' + o.log);
  t('통화 대본에 «칭찬할 것 / 짚을 것 — 📘 루멘 리포트»', /칭찬할 것 — 📘 루멘 리포트/.test(o.script) && /짚을 것 — 📘 루멘 리포트/.test(o.script), o.script.slice(0, 200));
  t('상담 기록 탭 그대로 · 저장하면 보고서 숫자도 같이', o.logTab && /"counsel":true/.test(o.counselSave) && /어머님과 통화/.test(o.counselSave), o.counselSave);
  t('옛 📊 상담 리포트 탭은 그대로(기간 칸 있음)', o.repTab, '');
  t('월별 기간 11/1~11/30 · 레이스 칸 대신 «공부한 날»', o.month === '2026-11-01~2026-11-30/2026년 11월' && /공부한 날/.test(o.monthText) && !/진도 레이스 결과/.test(o.monthText), o.month);
  t('월별에서도 그 학생 시험 대비 기간', o.monthWin === '["옥길중 시험 대비 2026-10-30~2026-11-17"]', o.monthWin);
  t('📋 전체 표 3명 · 빨간 표시 3곳', o.allRows === 3 && o.allBad === 3 && /3번 · 0장/.test(o.all), o.allRows + ' ' + o.allBad);
  t('전체 표 상태 = 상담 기록을 남긴 학생은 «상담 완료»', /상담 완료/.test(o.all), '');
  t('골라서 인쇄 단추 · 정답률 낮은 순 정렬', o.selBtn && o.sortFirst === '사아자', o.sortFirst);
  t('줄을 누르면 그 학생 보고서', o.openB === 'b/one', o.openB);
  t('쓰는 칸은 lumrep_(보고서·평균 고른 것) 와 상담 기록뿐', /^(cns_log,|counsel_log,|lumen_counsel_log,)?lumrep_A1,lumrep_log$/.test(o.writeKeys) || /lumrep_A1,lumrep_avgmode,lumrep_log/.test(o.writeKeys), o.writeKeys);
  t('버전 v19-226', await pg.evaluate(() => APP_VER) === 'v19-226');
  t('화면 오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n' + pass + '/' + (pass + fail));
  await br.close(); process.exit(fail ? 1 : 0);
})();
