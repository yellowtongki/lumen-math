/* 매쓰플랫 로그인 줄이기 검사 — 가짜 매쓰플랫 · 가짜 서버(lumen_store) · 가짜 시계. 실제 매쓰플랫에 접속하지 않는다.
 * 실행: node sync/test_mf_login_guard.js */
const { make } = require('./mf_login_guard.js');
let p = 0, f = 0; const t = (n, ok, i) => { ok ? p++ : f++; console.log((ok ? '✅ ' : '❌ ') + n + (ok ? '' : ' ← ' + i)); };
function world(loginAnswer) {
  const W = { clock: 1_800_000_000_000, store: null, mfLogins: 0, slept: 0, answer: loginAnswer || { accessToken: 'T', academyId: 1, userId: 2 } };
  const res = (st, b) => ({ ok: st < 300, status: st, json: async () => b, clone() { return res(st, b); } });
  W.fetch = async (url, init) => {
    const u = String(url);
    if (u.includes('/rest/v1/lumen_store')) {
      if ((init && init.method) === 'POST') { W.store = JSON.parse(init.body)[0].value; return res(201, {}); }
      return res(200, W.store ? [{ value: JSON.parse(JSON.stringify(W.store)) }] : []);
    }
    if (u.includes('mathflat.com/v2/login')) { W.mfLogins++; const a = typeof W.answer === 'function' ? W.answer() : W.answer; return res(a.accessToken ? 200 : 403, a); }
    if (u.includes('mathflat.com/')) return res(200, { content: [] });
    throw new Error('모르는 주소 ' + u);
  };
  W.g = make(W.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => W.clock, sleep: async (ms) => { W.slept += ms; W.clock += ms; }, log: () => {} });
  W.login = () => W.g.guarded('https://api.mathflat.com/v2/login', { method: 'POST', body: '{}' });
  return W;
}
(async () => {
  /* ① 작업 6개가 몰려도 매쓰플랫 로그인은 한 번 */
  let W = world();
  for (let i = 0; i < 6; i++) { const r = await W.login(); const j = await r.json(); if (!j.accessToken) throw new Error('토큰 없음'); W.clock += 10000; }
  t('작업 6개가 1분 안에 몰려도 매쓰플랫 로그인 1번 (나머지는 같은 열쇠)', W.mfLogins === 1, W.mfLogins);
  /* ② 2분 지나면 새로 로그인 · 60초 간격은 지켜짐 */
  W.clock += 3 * 60000; await W.login();
  t('2분 넘으면 새로 로그인(2번째)', W.mfLogins === 2, W.mfLogins);
  /* ③ 로그인 직후 열쇠가 없는 상황(예: 저장 실패)에서도 60초 간격 */
  W.store.at = null; W.slept = 0; await W.login();
  t('60초 안에 또 로그인하려면 기다림', W.slept > 0 && W.slept <= 60000 && W.mfLogins === 3, W.slept + ' / ' + W.mfLogins);
  /* ④ WAF_BLOCKED → 3시간 멈춤 · 다른 작업은 로그인하지 않음 */
  W = world({ code: 'WAF_BLOCKED' });
  let r = await W.login(); let j = await r.json();
  t('WAF_BLOCKED 답은 그대로 전달', j.code === 'WAF_BLOCKED' && W.mfLogins === 1, JSON.stringify(j));
  t('서버에 멈춤 기록 (3시간)', W.store && W.store.reason === 'WAF_BLOCKED' && Date.parse(W.store.blockedUntil) - W.clock === 3 * 3600000, JSON.stringify(W.store));
  W.clock += 3600000; for (let i = 0; i < 5; i++) { r = await W.login(); j = await r.json(); }
  t('멈춤 동안 다른 작업 5번 → 매쓰플랫엔 안 감 (MF_PAUSED)', W.mfLogins === 1 && j.code === 'MF_PAUSED' && r.status === 429, W.mfLogins + ' ' + j.code);
  /* ⑤ 3시간 지나면 다시 시도 · 성공하면 멈춤 풀림 */
  W.answer = { accessToken: 'T2' }; W.clock += 2 * 3600000 + 1000; r = await W.login(); j = await r.json();
  t('3시간 뒤 다시 시도 · 성공하면 멈춤 풀림', W.mfLogins === 2 && j.accessToken === 'T2' && !W.store.blockedUntil, JSON.stringify(W.store && { b: W.store.blockedUntil }));
  /* ⑥ CAPTCHA_REQUIRED 도 멈춤 */
  W = world({ code: 'CAPTCHA_REQUIRED' }); await W.login();
  t('CAPTCHA_REQUIRED 도 멈춤', W.store.reason === 'CAPTCHA_REQUIRED', JSON.stringify(W.store));
  /* ⑦ 로그인이 아닌 요청은 손대지 않음 · 서버 설정 없으면 통과 */
  W = world(); await W.g.guarded('https://api.mathflat.com/students?size=1', {});
  t('로그인 아닌 요청은 그대로(서버 안 읽음)', W.store === null && W.mfLogins === 0, '');
  const g2 = make(W.fetch, { sbUrl: '', sbKey: '' }); await g2.guarded('https://api.mathflat.com/v2/login', { method: 'POST' }); await g2.guarded('https://api.mathflat.com/v2/login', { method: 'POST' });
  t('서버 설정이 없으면 그대로 통과(로그인 2번)', W.mfLogins === 2, W.mfLogins);
  /* ⑪ 정오답만 모드 (2026-12-05) */
  {
    const mk = (answersProc) => { const X = world(); X.store = { mode: 'answers-only' }; X.g = make(X.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => X.clock, sleep: async () => {}, log: () => {}, answersProc }); return X; };
    let X = mk(false);
    let r = await X.g.guarded('https://api.mathflat.com/v2/login', { method: 'POST', body: '{}' });
    t('정오답만: 다른 작업은 로그인 못 함(MF_PAUSED) · 매쓰플랫에 닿지 않음', r.status === 429 && X.mfLogins === 0, r.status + '/' + X.mfLogins);
    r = await X.g.guarded('https://api.mathflat.com/derivation/problem/123', { method: 'POST' });
    t('정오답만: 다른 작업의 쌍둥이 조회도 막힘', r.status === 429, r.status);
    X = mk(true);
    r = await X.g.guarded('https://api.mathflat.com/v2/login', { method: 'POST', body: '{}' });
    t('정오답만: 수집 작업은 로그인 됨', r.status === 200 && X.mfLogins === 1, r.status + '/' + X.mfLogins);
    const ok = ['/students', '/student-history/work/student/12?startDate=2026-12-01&endDate=2026-12-06', '/student-worksheet/assign/99', '/student-worksheet/assign/99/problem', '/student-workbook/student/12/3/4/5?page=0&size=1000000', '/student-workbook/student/12?workbookType=A', '/student-workbook/student/12/3/4?size=500', '/student-workbook/scoring?version=v2', '/student-worksheet/assign/99/scoring', '/lesson-classes', '/student-worksheet/lesson-class/7?size=100', '/report/worksheet/download?studentWorksheetId=1', '/report/12?type=MONTHLY', '/exam/schedule?type=KMM', '/exam/by-year-month?yearMonth=2026-11'];
    const no = ['/derivation/problem/1', '/worksheet/55/problem', '/worksheet/problem?x=1', '/worksheet/filter/a', '/concept/chips?ids=1', '/workbook/7/page/3', '/workbook', '/workbook/7', '/curriculums/core', '/curriculums/by-key', '/concepts/3/sub-topics', '/worksheet/weekly', '/worksheet', '/worksheet/55'];
    let okN = 0, noN = 0;
    for (const u of ok) { const q = await X.g.guarded('https://api.mathflat.com' + u, {}); if (q.status === 200) okN++; }
    for (const u of no) { const q = await X.g.guarded('https://api.mathflat.com' + u, {}); const j = await q.json(); if (q.status === 403 && j.code === 'MF_CONTENT_BLOCKED') noN++; }
    t('정오답만: 학생 기록 주소 ' + ok.length + '개는 통과', okN === ok.length, okN);
    t('정오답만: 콘텐츠 주소 ' + no.length + '개는 전부 막힘', noN === no.length, noN);
    { const Z = world(); Z.g = make(Z.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => Z.clock, sleep: async () => {}, log: () => {} });
      const lg = () => Z.g.guarded('https://api.mathflat.com/v2/login', { method: 'POST', body: '{}' });
      await lg(); Z.clock += 30000; await lg();
      const f0 = Z.fetch; Z.expired = true;
      const g2 = make(async (u, i) => (String(u).includes('mathflat.com/students') ? { ok: false, status: 401, json: async () => ({}), clone() { return this; } } : f0(u, i)), { sbUrl: 'http://sb', sbKey: 'k', now: () => Z.clock, sleep: async (ms) => { Z.clock += ms; }, log: () => {} });
      await g2.guarded('https://api.mathflat.com/students', {});
      await g2.guarded('https://api.mathflat.com/v2/login', { method: 'POST', body: '{}' });
      t('열쇠가 만료(401)되면 같이 쓰기를 버리고 새로 로그인(2번째)', Z.mfLogins === 2, Z.mfLogins); }
    { const rr = async (m, u) => (await X.g.guarded('https://api.mathflat.com' + u, { method: m })).status;
      t('정오답만: 월간보고서 읽기·의견 저장·공개는 통과', (await rr('GET', '/v2/report/custom?page=0')) === 200 && (await rr('GET', '/v2/report/custom/123/scoring')) === 200 && (await rr('PUT', '/v2/report/custom/123')) === 200 && (await rr('POST', '/v2/report/custom/share/parent-app')) === 200, '');
      t('정오답만: 월간보고서 만들기도 통과(12/5 프리윌린 확인)', (await rr('POST', '/v2/report/custom')) === 200 && (await rr('POST', '/v2/report/custom/scoring')) === 200 && (await rr('POST', '/ai/report-comment')) === 200, '');
      t('정오답만: 보고서 주소라도 콘텐츠 쪽은 막힘', (await rr('POST', '/derivation/problem/1')) === 403 && (await rr('POST', '/worksheet')) === 403, ''); }
    { const T = world(); T.store = { mode: 'answers-only' }; let slept = 0, code = 200;
      const f0 = T.fetch; const ff = async (u, i) => (String(u).includes('/derivation/') && code !== 200 ? { ok: false, status: code, json: async () => ({ code: 'CAPTCHA_REQUIRED' }), clone() { return this; } } : f0(u, i));
      const g = make(ff, { sbUrl: 'http://sb', sbKey: 'k', now: () => T.clock, sleep: async (ms) => { slept += ms; T.clock += ms; }, log: () => {}, twinProc: true, answersProc: false });
      const rq = async (m, u) => (await g.guarded('https://api.mathflat.com' + u, { method: m })).status;
      const a1 = await rq('POST', '/derivation/problem/11'), a2 = await rq('POST', '/derivation/problem/12'), a3 = await rq('POST', '/worksheet');
      t('쌍둥이 학습지: 만들기 주소는 통과하고 요청 사이 3초씩 쉼', a1 === 200 && a2 === 200 && a3 === 200 && slept >= 6000, a1 + '/' + a2 + '/' + a3 + '/' + slept);
      t('쌍둥이 학습지: 교재 정답사전·단원 사전 같은 상설 내려받기 주소는 여전히 막힘', (await rq('GET', '/workbook/7/page/3')) === 403 && (await rq('GET', '/curriculums/core')) === 403, '');
      code = 403; const b1 = await rq('POST', '/derivation/problem/13'); code = 200; const b2 = await rq('POST', '/derivation/problem/14');
      t('쌍둥이 학습지: 보안문자·차단이 오면 그 작업은 거기서 끝(다시 두드리지 않음) · 24시간 멈춤 기록', b1 === 403 && b2 === 429 && !!(T.store && T.store.pacedBlocked) && !T.store.blockedUntil, b1 + '/' + b2);
      t('쌍둥이 조회에서 막히면 잠금 범위 «derivation» 으로 남김 (12/19 — 적중 분석·교재 묶음은 안 잠김)', T.store.pacedBlocked.scope === 'derivation' && T.store.pacedBlocked.path === '/derivation/problem/13', JSON.stringify(T.store.pacedBlocked));
      const g3 = make(f0, { sbUrl: 'http://sb', sbKey: 'k', now: () => T.clock, sleep: async () => {}, log: () => {}, twinProc: true, answersProc: true });
      const c1 = (await g3.guarded('https://api.mathflat.com/derivation/problem/15', { method: 'POST' })).status, c2 = (await g3.guarded('https://api.mathflat.com/students', {})).status;
      t('쌍둥이 차단 뒤: 다음 작업도 쌍둥이는 안 부르고(풀기 전까지) 정오답 주소는 그대로 통과', c1 === 429 && c2 === 200, c1 + '/' + c2); }
    { const mkS = (allow, ans) => { const B = world(); B.store = { mode: 'answers-only', pacedBlocked: { code: 'PROBLEM_RECOMMENDATION_BLOCKED', scope: 'derivation' } }; const g = make(B.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => B.clock, sleep: async (ms) => { B.clock += ms; }, log: () => {}, answersProc: ans, allow }); return async (m, u) => (await g.guarded('https://api.mathflat.com' + u, { method: m })).status; };
      let rs = mkS(['MF_ALLOW_TWIN_WS'], false);
      t('잠금 나누기: 쌍둥이 조회만 잠기고 학습지 만들기·같은 유형 고르기는 통과', (await rs('POST', '/derivation/problem/1')) === 429 && (await rs('POST', '/worksheet')) === 200 && (await rs('POST', '/worksheet/filter/concept')) === 200, '');
      rs = mkS(['MF_ALLOW_BOOK'], true);
      t('잠금 나누기(12/13): 교재 쪽은 통과 · 그 작업이 쌍둥이 조회를 부르면 막힘', (await rs('GET', '/workbook/7/page/3')) === 200 && (await rs('GET', '/concept/chips')) === 200 && (await rs('POST', '/derivation/problem/1')) !== 200 && (await rs('GET', '/students')) === 200, '');
      rs = mkS(['MF_ALLOW_BOOK'], false);
      t('잠금 나누기(12/13): 교재만 받는 작업(정오답 작업 아님)도 교재 쪽은 통과', (await rs('GET', '/workbook/7/page/3')) === 200 && (await rs('GET', '/workbook/7')) === 200 && (await rs('POST', '/derivation/problem/1')) !== 200, '');
      rs = mkS(['MF_ALLOW_EXAM'], false);
      t('잠금 나누기(12/13): 적중 분석 묶음은 통과 · 그 작업이 쌍둥이 조회·교재 정보를 부르면 막힘', (await rs('POST', '/jobs')) === 200 && (await rs('GET', '/worksheet/5/problem')) === 200 && (await rs('GET', '/workbook/7/page/3')) === 200 && (await rs('POST', '/derivation/problem/1')) !== 200 && (await rs('GET', '/concept/chips')) !== 200, '');
      { const B = world(); B.store = { mode: 'answers-only', pacedBlocked: { code: 'PROBLEM_RECOMMENDATION_BLOCKED' } }; const g = make(B.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => B.clock, sleep: async (ms) => { B.clock += ms; }, log: () => {}, allow: ['MF_ALLOW_EXAM'] });
        t('잠금 범위가 전체면 적중 분석도 그대로 잠김', (await g.guarded('https://api.mathflat.com/worksheet/5/problem', {})).status === 429, ''); }
      { const B = world(); B.store = { mode: 'answers-only', pacedBlocked: { code: 'PROBLEM_RECOMMENDATION_BLOCKED' } }; const g = make(B.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => B.clock, sleep: async (ms) => { B.clock += ms; }, log: () => {}, allow: ['MF_ALLOW_BOOK'] });
        t('잠금 범위가 전체면 교재 쪽도 그대로 잠김', (await g.guarded('https://api.mathflat.com/workbook/7/page/3', {})).status === 429, ''); } }
    { const mkA = (allow) => { const B = world(); B.store = { mode: 'answers-only' }; const g = make(B.fetch, { sbUrl: 'http://sb', sbKey: 'k', now: () => B.clock, sleep: async (ms) => { B.clock += ms; }, log: () => {}, answersProc: true, allow }); return async (m, u) => (await g.guarded('https://' + u, { method: m })).status; };
      let rq = mkA(['MF_ALLOW_BOOK']);
      t('배정 교재: 교재 쪽·교재 정보는 통과, 쌍둥이·AI 인식은 막힘', (await rq('GET', 'api.mathflat.com/workbook/7/page/3')) === 200 && (await rq('GET', 'api.mathflat.com/workbook/7')) === 200 && (await rq('POST', 'api.mathflat.com/derivation/problem/1')) === 403 && (await rq('POST', 'sai.mathflat.com/jobs')) === 403, '');
      rq = mkA(['MF_ALLOW_EXAM']);
      t('적중 분석: 문제 그림(그림 서버의 그림 파일)은 통과, 그림 서버의 다른 주소는 막힘 (12/8)', (await rq('GET', 'freewheelin-contents.mathflat.com/problem/1/ab/problem.png')) === 200 && (await rq('GET', 'freewheelin-contents.mathflat.com/problem/1/ab/data.json')) === 403 && (await rq('POST', 'freewheelin-contents.mathflat.com/problem/1/ab/problem.png')) === 403, '');
      { const rq2 = mkA(['MF_ALLOW_TWIN_WS']), rq3 = mkA(['MF_ALLOW_BOOK']);
        t('문제 그림: 쌍둥이·교재 작업은 못 받음 (12/8)', (await rq2('GET', 'freewheelin-contents.mathflat.com/problem/1/ab/problem.png')) === 403 && (await rq3('GET', 'freewheelin-contents.mathflat.com/problem/1/ab/problem.png')) === 403, ''); }
      t('적중 분석: AI 인식·학습지 문항·교재 쪽은 통과, 쌍둥이·단원 사전은 막힘', (await rq('POST', 'sai.mathflat.com/jobs')) === 200 && (await rq('GET', 'sai.mathflat.com/async-jobs/ab-1')) === 200 && (await rq('POST', 'sai.mathflat.com/matchers/presigned/paper-pdf?jobId=1')) === 200 && (await rq('GET', 'api.mathflat.com/worksheet/5/problem?size=300')) === 200 && (await rq('POST', 'api.mathflat.com/derivation/problem/1')) === 403 && (await rq('GET', 'api.mathflat.com/curriculums/core')) === 403, '');
      rq = mkA([]);
      t('허락 묶음이 없는 수집은 교재 쪽을 못 부름', (await rq('GET', 'api.mathflat.com/workbook/7/page/3')) === 403, ''); }
    const Y = world(); Y.store = {}; const q = await Y.g.guarded('https://api.mathflat.com/concept/chips', {});
    t('모드가 꺼져 있으면 예전처럼 통과', q.status === 200, q.status);
  }
  console.log('\n' + p + '/' + (p + f) + (f ? ' ❌' : ' ✅')); process.exit(f ? 1 : 0);
})();
