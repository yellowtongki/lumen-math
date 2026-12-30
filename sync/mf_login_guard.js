/* ═══════════════════════════════════════════════════════════════════
 * 🛡 매쓰플랫 로그인 줄이기 (원장 2026-11-27 「로그인 줄이기 만들어」)
 * ═══════════════════════════════════════════════════════════════════
 * 왜: 11/27 오전 11시쯤부터 매쓰플랫이 우리 계정의 «프로그램 로그인»을 WAF_BLOCKED 로 막았다.
 *     작업마다 따로 로그인하고(수집·지금 가져오기·쌍둥이·오답 쌍둥이·리커버리…), 깃허브가 예약을 늦게 돌려
 *     작업이 한꺼번에 몰리면 짧은 시간에 로그인이 여러 번 일어난다. 막힌 뒤에도 6개 작업이 계속 두드렸다.
 *
 * 어떻게: 모든 매쓰플랫 스크립트의 «로그인 요청(POST …/v2/login)» 한 곳만 가로챈다 — 스크립트 25개를 고치지 않는다.
 *   node 를 `--require ./sync/mf_login_guard.js` 로 띄우면(깃허브 작업은 NODE_OPTIONS 로 자동) fetch 를 감싼다.
 *   ① 멈춤: 서버 lumen_store «mf_login_guard».blockedUntil 이 지나지 않았으면 로그인하지 않고 바로 실패(code MF_PAUSED)
 *   ② 같이 쓰기: 최근 REUSE_MS(2분) 안에 받은 열쇠(토큰)가 있으면 새로 로그인하지 않고 그 답을 돌려준다
 *   ③ 간격: 마지막 로그인 뒤 GAP_MS(60초)가 안 지났으면 기다렸다가 한다(최대 90초)
 *   ⓪ 브라우저 표시: mathflat.com 으로 가는 요청에 user-agent 가 없으면 채운다(없으면 WAF 가 전부 403 으로 막는다)
 *   ④ 차단 기록: 로그인 답이 WAF_BLOCKED · CAPTCHA_REQUIRED 면 blockedUntil = 지금 + PAUSE_MS(3시간) 을 남긴다
 *      → 다른 작업들도 그 시간 동안 로그인하지 않는다. 사람이 풀었으면 `node sync/mf_login_guard.js --clear`
 *   서버(SUPABASE_URL·SUPABASE_SERVICE_KEY)가 없으면 아무것도 안 하고 그대로 통과한다.
 *   ⑤ 정오답만(2026-12-05): 12/5 매쓰플랫이 «자동화된 대량 조회»로 요청을 제한 → 원장 문의 → 프리윌린 답
 *      「정오답 수집은 괜찮다 · 콘텐츠 조회는 하지 말라 · API 는 준비 중」. 그래서 lumen_store «mf_login_guard».mode 가
 *      'answers-only' 이면 ⓐ MF_ANSWERS_ONLY=1 로 띄운 작업(하루 1번 정오답 수집)만 로그인하고 나머지는 MF_PAUSED
 *      ⓑ 그 작업도 학생 기록 주소(ANSWER_PATHS)만 부를 수 있다 — 문제·쌍둥이·유형·교재 같은 콘텐츠 주소는 MF_CONTENT_BLOCKED.
 *      켜고 끄기: node sync/mf_login_guard.js --answers-only on|off  (끄는 것은 원장 지시가 있을 때만)
 *   열쇠(토큰)는 lumen_store 에 저장한다 — 공개 저장소에는 절대 적지 않는다(로그에도 안 찍는다).
 *
 * 쓰는 법
 *   NODE_OPTIONS="--require $PWD/sync/mf_login_guard.js" node sync/rcws_make.js …     (채팅 세션)
 *   node sync/mf_login_guard.js --status | --clear | --pause 3h
 *   하루 여러 번 도는 정오답 수집은 MFG_REUSE_MS 를 길게(12시간) 준다 — 열쇠가 살아 있는 동안은 로그인하지 않고,
 *   만료(401)되면 그때 한 번만 새로 로그인한다(2026-12-05 원장 「로그인 횟수가 많은 것만 고치면 된다」).
 *   환경변수로 바꾸기: MFG_REUSE_MS · MFG_GAP_MS · MFG_PAUSE_MS · MFG_OFF=1(끄기)
 * ═══════════════════════════════════════════════════════════════════ */
'use strict';
const KEY = 'mf_login_guard';
const REUSE_MS = Number(process.env.MFG_REUSE_MS || 2 * 60000);
const GAP_MS = Number(process.env.MFG_GAP_MS || 60000);
const PAUSE_MS = Number(process.env.MFG_PAUSE_MS || 3 * 3600000);
const MAX_WAIT = 90000;
const BLOCK_CODES = ['WAF_BLOCKED', 'CAPTCHA_REQUIRED'];
/* 정오답만 모드에서 부를 수 있는 주소 — 우리 학원 학생의 명단·학습 내역·채점 결과뿐이다 */
const ANSWER_PATHS = [
  /^\/v2\/login$/, /^\/students$/,
  /^\/student-history\/work\/student\/[\w-]+$/,                       // 학습 내역
  /^\/student-worksheet\/assign\/[\w-]+(\/problem|\/scoring)?$/,       // 학습지 채점 결과 · 학생앱 채점 반영
  /^\/student-worksheet\/lesson-class\/[\w-]+$/, /^\/lesson-classes$/,  // 반별 배정 학습지 목록(학생앱 채점 목록 · 배정 확인)
  /^\/student-workbook\/student\/[\w-]+(\/[\w-]+\/[\w-]+(\/[\w-]+)?)?$/,  // 학생별 교재·회차·쪽 · 교재 채점 결과
  /^\/student-workbook\/scoring$/,                                      // 학생앱 교재 채점 반영
  /^\/report\/worksheet\/download$/, /^\/report\/[\w-]+$/,             // 학습지 보고서(역량·등수) · 월간보고서 점수
  /^\/created-handwritten-note\/[\w-]+\/\d+\/\d+\/\d+\/handwrittenNote\.json$/,   // ✍️ 학생 태블릿 필기(획 자료 · 우리 학생이 쓴 것) — 2026-12-24 원장 전달 「프리윌린에서 허락」
  /^\/exam\/schedule$/, /^\/exam\/by-year-month$/,                      // KMM 경시 성적
  /* 월간보고서 — 우리 학생 보고서 만들기 · 읽기 · 선생님 의견 고치기 · 학부모앱 공개/취소.
   * 2026-12-05 프리윌린 답 「월간보고서는 상관없다」. */
  { re: /^\/v2\/report\/custom$/, m: ['GET', 'POST'] },
  { re: /^\/v2\/report\/custom\/scoring$/, m: ['POST'] },
  { re: /^\/ai\/report-comment$/, m: ['POST'] },
  { re: /^\/v2\/report\/custom\/\d+\/scoring$/, m: ['GET'] },
  { re: /^\/v2\/report\/custom\/\d+$/, m: ['PUT'] },
  { re: /^\/v2\/report\/custom\/(share|unshare)\/parent-app$/, m: ['POST'] },
];
/* 쌍둥이 학습지 만들기 (2026-12-05 프리윌린 「쌍둥이 학습지도 된다」) — MF_ALLOW_TWIN_WS=1 로 띄운 작업만.
 *   오답 쌍둥이 숙제(wrongtwin_make) · 리커버리 학습지(rcws_make · rcws_hw_make)가 «학습지를 만드는 그 순간»에 부르는 주소다.
 *   미리 받아 쌓아 두기(mf_derivation_warm)·교재 정답사전 같은 «상설 내려받기»에는 쓰지 않는다.
 *   이 주소들은 요청 사이를 TWIN_GAP_MS(3초) 이상 띄우고, 403·429 가 오면 그 작업은 거기서 끝난다(24시간 로그인 멈춤). */
const TWIN_PATHS = [
  { re: /^\/derivation\/problem\/\d+$/, m: ['POST'] },
  { re: /^\/worksheet\/filter\/concept$/, m: ['POST'] },
  { re: /^\/worksheet\/problem$/, m: ['POST'] },
  { re: /^\/worksheet$/, m: ['POST'] },
  { re: /^\/worksheet\/\d+$/, m: ['GET'] },
  { re: /^\/concept\/chips$/, m: ['GET'] },
];
const TWIN_GAP_MS = Number(process.env.MFG_TWIN_GAP_MS || 3000);
const IMG_RE = /^https?:\/\/[a-z0-9.-]*\bmathflat\.com\/[^?#]*\.(png|jpe?g|webp|gif|svg)(\?|#|$)/i;   /* 매쓰플랫의 그림 파일(문제 그림 서버 · 올린 시험지를 자른 문항 그림) — 12/8 밤: 문항 그림이 다른 서버에 있어 22문항 모두 그림 없이 끝남 → 서버 이름을 가리지 않고 그림 파일이면 통과 */
const IMG_GAP_MS = Math.max(500, Number(process.env.MFG_IMG_GAP_MS || 1000));
/* 📗 배정 교재 채점 준비 (2026-12-06 원장 「9번·12번 켜」) — MF_ALLOW_BOOK=1 (정기 수집의 새벽 회차만).
 *   학생에게 배정한 교재의 «곧 풀 쪽» 정답(학생앱 채점용)과 교재 이름·단원 차례. 한 번에 BOOKANS_PAGE_CAP 쪽까지만. */
const BOOK_PATHS = [
  { re: /^\/workbook\/\d+\/page\/\d+$/, m: ['GET'] },
  { re: /^\/workbook\/\d+$/, m: ['GET'] },
  { re: /^\/concept\/chips$/, m: ['GET'] },
];
/* 🎯 적중 분석 (2026-12-06 원장 「21번 켜」) — MF_ALLOW_EXAM=1.
 *   우리 시험지·학습지 PDF 를 매쓰플랫 AI(sai.mathflat.com)에 올려 문항을 나누고, 학생들이 푼 학습지·교재 쪽과 견준다. */
const EXAM_PATHS = [
  { re: /^\/jobs$/, m: ['POST'] },
  { re: /^\/async-jobs(\/[\w-]+)?$/, m: ['GET', 'POST'] },
  { re: /^\/matchers\/presigned\/paper-pdf$/, m: ['POST'] },
  { re: /^\/worksheet\/\d+\/problem$/, m: ['GET'] },
  { re: /^\/workbook\/\d+\/page\/\d+$/, m: ['GET'] },
];
const PACED_GROUPS = { MF_ALLOW_TWIN_WS: TWIN_PATHS, MF_ALLOW_BOOK: BOOK_PATHS, MF_ALLOW_EXAM: EXAM_PATHS };
function pacedPathOk(allow, p, method) { const M = String(method || 'GET').toUpperCase(); return allow.some((k) => (PACED_GROUPS[k] || []).some((x) => x.re.test(p) && x.m.indexOf(M) >= 0)); }
function twinPathOk(p, method) { return pacedPathOk(['MF_ALLOW_TWIN_WS'], p, method); }
function answerPathOk(p, method) { const M = String(method || 'GET').toUpperCase(); return ANSWER_PATHS.some((x) => (x.re ? (x.re.test(p) && x.m.indexOf(M) >= 0) : x.test(p))); }
function mfPath(url) { const u = String((url && url.url) || url || ''); const m = u.match(/^https?:\/\/[^\/]*\bmathflat\.com(\/[^?#]*)?/); return m ? (m[1] || '/') : null; }
const UA = process.env.MFG_UA || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function make(realFetch, opts) {
  opts = opts || {};
  const SB = String(('sbUrl' in opts ? opts.sbUrl : process.env.SUPABASE_URL) || '').replace(/\/$/, '');
  const SK = ('sbKey' in opts ? opts.sbKey : process.env.SUPABASE_SERVICE_KEY) || '';
  const now = opts.now || (() => Date.now());
  const sleep = opts.sleep || ((ms) => new Promise((r) => setTimeout(r, ms)));
  const log = opts.log || ((...a) => console.log('[로그인 줄이기]', ...a));
  const answersProc = 'answersProc' in opts ? !!opts.answersProc : process.env.MF_ANSWERS_ONLY === '1';
  const allow = opts.allow ? opts.allow.slice() : Object.keys(PACED_GROUPS).filter((k) => process.env[k] === '1');
  if (opts.twinProc && allow.indexOf('MF_ALLOW_TWIN_WS') < 0) allow.push('MF_ALLOW_TWIN_WS');
  const twinProc = allow.length > 0;   /* 허락된 묶음(쌍둥이 학습지 · 배정 교재 · 적중 분석)이 하나라도 있는 작업 */
  let modeCache, lastTwinAt = 0, lastImgAt = 0, stopped = '', pacedOff = '', pacedScope = '';   /* 작업 하나 안에서는 처음 읽은 mode 를 그대로 쓴다(요청마다 서버를 읽지 않게) */
  const H = { apikey: SK, authorization: 'Bearer ' + SK, 'content-type': 'application/json' };
  async function read() {
    try {
      const r = await realFetch(SB + '/rest/v1/lumen_store?key=eq.' + KEY + '&select=value', { headers: H });
      if (!r.ok) return {};
      const j = await r.json(); let v = j && j[0] && j[0].value;
      if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
      return (v && typeof v === 'object') ? v : {};
    } catch (e) { return {}; }
  }
  async function write(v) {
    try {
      await realFetch(SB + '/rest/v1/lumen_store?on_conflict=key', { method: 'POST', headers: Object.assign({}, H, { Prefer: 'resolution=merge-duplicates' }),
        body: JSON.stringify([{ key: KEY, value: v, updated_at: new Date(now()).toISOString() }]) });
    } catch (e) {}
  }
  /* 🔔 거절 기록 (2026-12-10 원장 「거절 알림 넣고」) — 이 안전장치가 매쓰플랫에 보내지 않고 돌려보낸 요청을 서버(mf_guard_rejects)에 남긴다.
   *   매쓰플랫이 막은 것이 아니라 «우리 쪽에서 안 보낸 것»이라 멈춤 알림이 안 나가고, 다른 세션은 429 로만 보여 헷갈렸다(12/9 밤).
   *   작업 하나에서 같은 까닭·같은 주소 갈래는 한 번만 적는다. 최근 100건. 알림은 sync/mf_book_slow_report.js 가 묶어 보낸다. */
  const REJ_KEY = 'mf_guard_rejects', rejSeen = {};
  async function rej(mp, status, body) {
    if (opts.rejectLog && SB && SK) {
      try {
        const pathKey = String(mp || '').split('/').slice(0, 3).join('/'), k = (body && body.code) + '|' + pathKey;
        if (!rejSeen[k]) {
          rejSeen[k] = 1;
          const path = require('path'), src = path.basename((process.argv && process.argv[1]) || '?');
          const where = process.env.GITHUB_WORKFLOW ? 'gh:' + process.env.GITHUB_WORKFLOW : (process.env.K_SERVICE || process.env.CLOUD_RUN_JOB ? 'gcp:' + (process.env.CLOUD_RUN_JOB || process.env.K_SERVICE) : 'host:' + require('os').hostname());
          const r = await realFetch(SB + '/rest/v1/lumen_store?key=eq.' + REJ_KEY + '&select=value', { headers: H });
          const j = r.ok ? await r.json() : []; let v = j && j[0] && j[0].value; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
          const items = [{ at: new Date(now()).toISOString(), src, where, status, code: (body && body.code) || '', why: String((body && body.message) || '').slice(0, 80), path: pathKey }].concat((v && v.items) || []).slice(0, 100);
          await realFetch(SB + '/rest/v1/lumen_store?on_conflict=key', { method: 'POST', headers: Object.assign({}, H, { Prefer: 'resolution=merge-duplicates' }),
            body: JSON.stringify([{ key: REJ_KEY, value: { items }, updated_at: new Date(now()).toISOString() }]) });
        }
      } catch (e) {}
    }
    return fake(status, body);
  }
  function fake(status, body) {
    const txt = JSON.stringify(body);
    return { ok: status >= 200 && status < 300, status, headers: { get: () => 'application/json' }, json: async () => JSON.parse(txt), text: async () => txt, clone() { return fake(status, body); } };
  }
  function isLogin(url, init) {
    const u = String((url && url.url) || url || '');
    const m = String((init && init.method) || (url && url.method) || 'GET').toUpperCase();
    return m === 'POST' && /mathflat\.com\/v2\/login(\?|$)/.test(u);
  }
  /* 브라우저 표시(user-agent) 붙이기 — 2026-11-27 실측:
   * 매쓰플랫 WAF 는 user-agent 가 없는 요청을 주소 가리지 않고 403 WAF_BLOCKED 로 막는다.
   *   헤더 없이 /curriculums/core  → 403 WAF_BLOCKED
   *   user-agent 만 붙이면        → 401 invalid_token (= WAF 를 지나 서버가 정상 응답)
   * 맨 처음 만든 sync/mathflat_login_http.js 는 원래 이 표시를 보내고 있었고,
   * 뒤에 만든 스크립트 22개가 빠뜨렸다. 여기서 한 번에 채워 준다(이미 있으면 건드리지 않는다). */
  function withUA(url, init) {
    const u = String((url && url.url) || url || '');
    if (!/\bmathflat\.com\b/.test(u)) return init;
    const has = (h) => {
      if (!h) return false;
      if (typeof h.get === 'function') return !!h.get('user-agent');
      if (Array.isArray(h)) return h.some((kv) => String(kv[0]).toLowerCase() === 'user-agent');
      return Object.keys(h).some((k) => k.toLowerCase() === 'user-agent');
    };
    const h = init && init.headers;
    if (has(h)) return init;
    if (h && typeof h.set === 'function') { h.set('user-agent', UA); return init; }
    if (Array.isArray(h)) return Object.assign({}, init, { headers: h.concat([['user-agent', UA]]) });
    return Object.assign({}, init || {}, { headers: Object.assign({}, h || {}, { 'user-agent': UA }) });
  }
  async function guarded(url, init) {
    init = withUA(url, init);
    const mp = mfPath(url);
    if (SB && SK && mp !== null) {
      if (modeCache === undefined) { const s0 = await read(); modeCache = s0.mode || ''; if (s0.pacedBlocked && s0.pacedBlocked.code) { pacedOff = s0.pacedBlocked.code; pacedScope = s0.pacedBlocked.scope || ''; } }
      if (modeCache === 'answers-only') {
        const meth = (init && init.method) || (url && url.method);
        if (stopped) return await rej(mp, 429, { code: 'MF_PAUSED', message: '매쓰플랫이 막아 이 작업을 멈춤 (' + stopped + ')' });
        /* 🖼 문제 그림 (2026-12-08 원장 「이전 학원앱 방식으로 되돌려라 · 시험지 분석사용에 대한 허가는 받았다」)
         *   적중 분석(MF_ALLOW_EXAM) 작업만, 그림 서버(…contents….mathflat.com)의 그림 파일 GET 만 통과시킨다 — 후보 그림을 못 받으면 대조가 0건이 된다(12/8 실측).
         *   그림 사이 IMG_GAP_MS(1초). 그림 서버의 403·404 는 «그 그림이 없음»이라 잠그지 않는다. 429 만 이 작업을 멈춘다. */
        if (IMG_RE.test(String((url && url.url) || url || ''))) {
          /* ✍️ 2026-12-24 원장 전달 「프리윌린에서 허락 · 문제 그림과 해설 그림도 허락받았다」 — 학생 태블릿 필기(서술형)가 달린 문항의 문제·해설 그림. MF_ALLOW_ESSAY=1 로 띄운 작업만. */
          if ((allow.indexOf('MF_ALLOW_EXAM') < 0 && process.env.MF_ALLOW_ESSAY !== '1') || String(meth || 'GET').toUpperCase() !== 'GET') { log('⛔ 그림 주소 막음(적중 분석·서술형 필기 작업이 아님)'); return await rej(mp, 403, { code: 'MF_CONTENT_BLOCKED', message: '정오답만 모드에서 부를 수 없는 그림 주소' }); }
          const wi = IMG_GAP_MS - (now() - lastImgAt); if (lastImgAt && wi > 0) await sleep(wi);
          lastImgAt = now();
          const ri = await realFetch(url, init);
          if (ri && ri.status === 429) { stopped = 'IMG_429'; log('⛔ 그림 서버 429 — 이 작업을 멈춘다'); }
          return ri;
        }
        if (!answersProc && !twinProc) { log('정오답만 모드 — 이 작업은 매쓰플랫을 부르지 않음 (' + mp + ')'); return await rej(mp, 429, { code: 'MF_PAUSED', message: '매쓰플랫은 정오답 수집만 허용 중(2026-12-05)' }); }
        /* 2026-12-06 — 콘텐츠 쪽이 잠겨 있으면 «학습지 만들기만 하는 작업»(rcws_make 등)은 로그인도 하지 않는다(5분마다 헛로그인하던 것) */
        /* 2026-12-06 원장 「나눠」 — 잠금 범위가 'derivation' 이면 «쌍둥이 조회(/derivation)»만 잠그고, 쌍둥이 학습지 묶음의 나머지
         * (학습지 만들기 · 같은 유형 문제 고르기)는 통과시킨다. 교재·적중 분석 묶음은 그대로 잠근다. */
        const splitOk = pacedScope === 'derivation' && allow.indexOf('MF_ALLOW_TWIN_WS') >= 0;
        /* 2026-12-13 원장 「그렇게 풀어줘」 — 잠금 범위가 'derivation' 이면 «교재 쪽»(BOOK_PATHS · MF_ALLOW_BOOK 작업)도 통과시킨다.
         * 12/11 쌍둥이 조회가 막혔을 때 교재 천천히 받기까지 38시간 선 것. 쌍둥이 조회는 그대로 잠근다. */
        const bookOk = pacedScope === 'derivation' && allow.indexOf('MF_ALLOW_BOOK') >= 0;
        /* 2026-12-13 원장 「풀고 반영해라」 — 잠금 범위가 'derivation' 이면 «적중 분석»(EXAM_PATHS · MF_ALLOW_EXAM 작업)도 통과시킨다.
         * 적중 분석 일꾼은 쌍둥이 조회(/derivation)를 부르지 않는다. 쌍둥이 조회는 그대로 잠근다(EXAM_PATHS 에 /derivation 이 없다). */
        const examOk = pacedScope === 'derivation' && allow.indexOf('MF_ALLOW_EXAM') >= 0;
        const lockedHere = (q) => pacedOff && !(splitOk && twinPathOk(q, meth) && !/^\/derivation\//.test(q)) && !(bookOk && pacedPathOk(['MF_ALLOW_BOOK'], q, meth)) && !(examOk && pacedPathOk(['MF_ALLOW_EXAM'], q, meth));
        if (pacedOff && !splitOk && !bookOk && !examOk && twinProc && !answersProc) return await rej(mp, 429, { code: 'MF_PAUSED', message: '매쓰플랫이 막은 기능(' + pacedOff + ') — 로그인하지 않음' });
        if (twinProc && pacedPathOk(allow, mp, meth)) {
          /* 매쓰플랫이 콘텐츠 쪽(쌍둥이 추천 등)을 막은 적이 있으면, 원장님이 풀기(--paced-clear) 전에는 다시 부르지 않는다 */
          if (lockedHere(mp)) return await rej(mp, 429, { code: 'MF_PAUSED', message: '매쓰플랫이 막은 기능(' + pacedOff + ') — 원장 확인 전에는 부르지 않음' });
          const w = TWIN_GAP_MS - (now() - lastTwinAt); if (lastTwinAt && w > 0) await sleep(w);
          lastTwinAt = now();
          const r1 = await realFetch(url, init);
          if (r1 && (r1.status === 403 || r1.status === 429)) {
            let c = ''; try { c = ((await r1.clone().json()) || {}).code || ''; } catch (e) {}
            stopped = c || ('HTTP_' + r1.status); pacedOff = stopped;
            /* 2026-12-19 — 쌍둥이 조회(/derivation)에서 막히면 잠금 범위를 'derivation' 으로 남긴다(12/6 원장 「나눠」 · 12/13 「풀고 반영해라」).
             *   12/18 오답 쌍둥이 숙제가 또 막혔을 때 범위 없이 다시 써서 적중 분석·교재 묶음까지 잠겼던 것. 다른 주소에서 막히면 예전처럼 전부 잠근다. */
            pacedScope = /^\/derivation\//.test(mp) ? 'derivation' : '';
            /* 12/6 실측: 쌍둥이 미리 받기 100개쯤에서 PROBLEM_RECOMMENDATION_BLOCKED. 콘텐츠 쪽 차단은 «그 기능만» 무기한 잠근다
             * (pacedBlocked — 원장님이 프리윌린에 확인한 뒤 --paced-clear). 정오답 수집·채점 반영까지 24시간 세우지는 않는다. */
            const s1 = await read(); s1.pacedBlocked = Object.assign({ code: stopped, at: new Date(now()).toISOString(), path: mp }, pacedScope ? { scope: pacedScope } : {}); await write(s1);
            log('⛔ ' + stopped + ' @ ' + mp + ' — 이 작업을 멈춘다. 쌍둥이·교재·적중 분석 주소는 원장 확인 전까지 부르지 않는다');
          }
          return r1;
        }
        if (!answerPathOk(mp, meth)) { log('⛔ 콘텐츠 주소 막음 ' + mp); return await rej(mp, 403, { code: 'MF_CONTENT_BLOCKED', message: '정오답만 모드에서 부를 수 없는 주소 ' + mp }); }
      }
    }
    if (!SB || !SK || process.env.MFG_OFF === '1') return realFetch(url, init);
    if (!isLogin(url, init)) {
      const r0 = await realFetch(url, init);
      /* 같이 쓰던 열쇠가 만료(401)되면 지운다 → 바로 다음 로그인은 진짜로 한다(오래 같이 쓰기 MFG_REUSE_MS 를 길게 잡아도 안전) */
      if (mp !== null && r0 && r0.status === 401) { const s0 = await read(); if (s0.body || s0.at) { s0.body = null; s0.at = null; await write(s0); log('열쇠 만료 — 다음 로그인은 새로 함'); } }
      return r0;
    }
    let st = await read(); const t = now();
    if (st.blockedUntil && Date.parse(st.blockedUntil) > t) {
      log('멈춤 중 — ' + st.reason + ' · ' + st.blockedUntil + ' 까지 로그인하지 않음');
      return await rej(mp, 429, { code: 'MF_PAUSED', message: '매쓰플랫 로그인 멈춤(' + (st.reason || '') + ') ~' + st.blockedUntil });
    }
    if (st.body && st.body.accessToken && st.at && t - Date.parse(st.at) < REUSE_MS) {
      log('최근 열쇠 같이 씀 (' + Math.round((t - Date.parse(st.at)) / 1000) + '초 전 로그인)');
      return fake(200, st.body);
    }
    const last = st.lastLoginAt ? Date.parse(st.lastLoginAt) : 0;
    if (last && t - last < GAP_MS) { const w = Math.min(MAX_WAIT, GAP_MS - (t - last)); log('로그인 간격 ' + Math.round(w / 1000) + '초 기다림'); await sleep(w); }
    st = await read(); st.lastLoginAt = new Date(now()).toISOString(); st.logins = (st.logins || 0) + 1;
    /* 누가 로그인했는지 최근 300번을 남긴다 (2026-12-06 — 하루 124번 가운데 80번쯤의 출처를 못 찾았다) */
    try { const path = require('path'); const src = path.basename((process.argv && process.argv[1]) || '?');
      const where = process.env.GITHUB_WORKFLOW ? 'gh:' + process.env.GITHUB_WORKFLOW + '#' + (process.env.GITHUB_RUN_ID || '') : (process.env.K_SERVICE || process.env.CLOUD_RUN_JOB ? 'gcp:' + (process.env.CLOUD_RUN_JOB || process.env.K_SERVICE) : 'host:' + require('os').hostname());
      st.who = [{ at: st.lastLoginAt, src, where }].concat(st.who || []).slice(0, 300); } catch (e) {}
    await write(st);
    const res = await realFetch(url, init);
    let body = null; try { body = await res.clone().json(); } catch (e) { body = null; }
    if (body && BLOCK_CODES.indexOf(body.code) >= 0) {
      const until = new Date(now() + PAUSE_MS).toISOString();
      st = await read(); Object.assign(st, { blockedUntil: until, reason: body.code, blockedAt: new Date(now()).toISOString(), body: null, at: null }); await write(st);
      log('⛔ ' + body.code + ' — ' + until + ' 까지 모든 작업 로그인 멈춤');
    } else if (res.ok && body && body.accessToken) {
      st = await read(); Object.assign(st, { body, at: new Date(now()).toISOString(), blockedUntil: null, reason: '' }); await write(st);
    }
    return res;
  }
  return { guarded, read, write };
}
module.exports = { make, KEY, ANSWER_PATHS, TWIN_PATHS, BOOK_PATHS, EXAM_PATHS, mfPath, answerPathOk, twinPathOk, pacedPathOk };

/* --require 로 불렸을 때: 전역 fetch 감싸기 */
if (require.main !== module && typeof globalThis.fetch === 'function' && !globalThis.__mfLoginGuard) {
  const g = make(globalThis.fetch.bind(globalThis), { rejectLog: true });
  globalThis.__mfLoginGuard = true;
  globalThis.fetch = (u, i) => g.guarded(u, i);
}

/* 직접 실행: 상태 보기 · 풀기 · 멈추기 */
if (require.main === module) {
  (async () => {
    const g = make(globalThis.fetch.bind(globalThis), { rejectLog: true });
    const a = process.argv.slice(2), st = await g.read();
    const show = (s) => console.log(JSON.stringify({ blockedUntil: s.blockedUntil || null, reason: s.reason || '', blockedAt: s.blockedAt || null, lastLoginAt: s.lastLoginAt || null, logins: s.logins || 0, mode: s.mode || '', pacedBlocked: s.pacedBlocked || null, tokenAt: s.at || null }, null, 1));
    if (a[0] === '--clear') { Object.assign(st, { blockedUntil: null, reason: '', body: null, at: null }); await g.write(st); console.log('풀었음'); }
    else if (a[0] === '--answers-only') { const on = a[1] !== 'off'; Object.assign(st, { mode: on ? 'answers-only' : '' }); if (on) Object.assign(st, { blockedUntil: null, reason: '', body: null, at: null }); await g.write(st); console.log('정오답만 모드 ' + (on ? '켬' : '끔')); }
    else if (a[0] === '--paced-block') { st.pacedBlocked = { code: a[1] || 'MANUAL', at: new Date().toISOString() }; await g.write(st); console.log('콘텐츠 쪽 주소 잠금'); }
    else if (a[0] === '--paced-scope') { if (!st.pacedBlocked) { console.log('잠금 없음'); return; } st.pacedBlocked.scope = a[1] === 'derivation' ? 'derivation' : ''; await g.write(st); console.log('잠금 범위: ' + (st.pacedBlocked.scope || '전체')); }
    else if (a[0] === '--paced-clear') { st.pacedBlocked = null; await g.write(st); console.log('콘텐츠 쪽 주소 잠금 풂'); }
    else if (a[0] === '--pause') { const h = parseFloat(a[1] || '3'); Object.assign(st, { blockedUntil: new Date(Date.now() + h * 3600000).toISOString(), reason: 'MANUAL', body: null, at: null }); await g.write(st); console.log(h + '시간 멈춤'); }
    if (a[0] === '--who') { const w = (await g.read()).who || []; const by = {}; w.forEach((x) => { const k = String(x.at).slice(0, 10) + ' ' + x.src + ' @ ' + String(x.where).replace(/#\d+$/, ''); by[k] = (by[k] || 0) + 1; }); Object.keys(by).sort().forEach((k) => console.log(String(by[k]).padStart(4) + '  ' + k)); return; }
    show(st.blockedUntil !== undefined || a.length ? await g.read() : st);
  })();
}
