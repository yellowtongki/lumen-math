#!/usr/bin/env node
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 매쓰플랫 로그인 줄이기 (2026-11-27) */
/* 「🔄 지금 가져오기」 요청 처리기 (v18-59)
 *
 * 학원앱 울트라일일의 빨간 「🔄 지금 가져오기」 버튼은 매쓰플랫 수집을 직접
 * 실행할 수 없다(수집기는 GitHub 서버에서 돈다). 대신 버튼은 Supabase
 * lumen_store 'mf_collect_req'에 요청만 남긴다:
 *
 *   { status:'requested', date:'2026-08-16', reqAt:'...', by:'app' }
 *
 * 이 스크립트를 GitHub Actions가 5분마다 실행해서:
 *   ① 대기 중인 요청이 없으면 → 아무것도 안 하고 조용히 끝낸다(대부분의 실행)
 *   ② 요청이 있으면 → status를 'running'으로 바꾸고 수집기를 돌린 뒤 'done'으로 마무리
 *
 * 앱은 30초마다 이 상태를 확인해서, 'done'이 되면 그 날짜를 다시 불러오고
 * 초안이 없는 학생만 AI 초안을 만든다(이미 있는 초안은 건드리지 않음).
 *
 * ── v19-129: 「📗 교재 목록 새로고침」 요청 (mf_swb_req) ──
 * 학원앱이 lumen_store 'mf_swb_req' 에 이런 쪽지를 남기면, 이 워커가 «전체 수집(약 25분)» 대신
 * 학생 교재 목록(mf_swb_<학생코드>)만 빠르게(1~2분) 다시 받는다 (수집기 --swb-only).
 *
 *   { status:'requested', codes:['A1B2C3', …]  (빈 배열 = 전체 학생), reqAt:'…', by:'teacher' }
 *   → running { startedAt, note }  →  done { finishedAt, ok, note:'교재 목록 갱신 완료 (N명 · 약 M분)' }
 *
 * 전체 수집 요청(mf_collect_req)보다 먼저 처리한다. 자세한 설명: docs/swb_refresh.md
 *
 * 필요한 환경변수: SUPABASE_URL, SUPABASE_SERVICE_KEY (+ 수집기용 매쓰플랫 계정)
 */
const { spawn } = require('child_process');
const path = require('path');

const SB_URL = process.env.SUPABASE_URL;
const SB_KEY = process.env.SUPABASE_SERVICE_KEY;
const KEY = 'mf_collect_req';
// 오래 매달린 요청을 영원히 붙잡지 않도록 하는 안전장치(분)
const STALE_MIN = 90;

if (!SB_URL || !SB_KEY) {
  console.error('SUPABASE_URL / SUPABASE_SERVICE_KEY 환경변수가 필요합니다');
  process.exit(1);
}

const sbH = () => ({
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  'Content-Type': 'application/json',
});
const log = (m) => console.log(`[요청처리] ${m}`);

/* lumen_store 값 하나 읽기 (없으면 null) */
async function getKv(key) {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=eq.${key}&select=value`, { headers: sbH() });
    if (!r.ok) return null;
    const j = await r.json();
    let v = (j[0] && j[0].value) || null;
    if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
    return v;
  } catch (e) { return null; }
}

/* ★ 2026-09-19: lumen_store 한 칸 쓰기 (「지금 반영」 요청 표시용) */
async function setKv(key, value) {
  try {
    const r = await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, {
      method: 'POST', headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify([{ key, value }]),
    });
    return r.ok;
  } catch (e) { return false; }
}

async function getReq() {
  const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=eq.${KEY}&select=value`, { headers: sbH() });
  if (!r.ok) throw new Error(`요청 읽기 실패 ${r.status}`);
  const rows = await r.json();
  let v = rows[0] && rows[0].value;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
  return v || null;
}

async function setReq(obj) {
  const r = await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, {
    method: 'POST',
    headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify([{ key: KEY, value: obj }]),
  });
  if (!r.ok) log(`상태 저장 실패 ${r.status}`);
}

/* ★ 2026-09-19 (원장 제보 「매쓰플랫에서 출제한 학습지가 학생앱으로 확인이 안된다」)
 *   학습지 목록(mf_wsq_*)은 정기 수집(하루 3번: 04·16·22시)에서만 갱신됐다.
 *   낮에 출제하시면 학생앱에 보이기까지 «최대 6시간»이 걸렸다.
 *   이제 이 워커가 돌 때마다 «학습지 목록만» 가볍게 새로 받는다(--wsq-only).
 *   이미 받아 둔 학습지는 다시 받지 않으므로(캐시) 새로 나온 것만 몇 초면 끝난다.
 *   너무 자주 매쓰플랫에 붙지 않도록 마지막 갱신이 WSQ_MIN_GAP_MIN 분보다
 *   최근이면 건너뛴다 (동시 로그인 주의 — 원장님 접속이 끊길 수 있다). */
const WSQ_MIN_GAP_MIN = Number(process.env.WSQ_MIN_GAP_MIN || 20);
function runCollectorWsqOnly() {
  return new Promise((resolve) => {
    const p = spawn('node', [path.join(__dirname, 'mathflat_collector.js'), '--wsq-only'], {
      stdio: 'inherit', env: process.env,
    });
    p.on('close', (code) => resolve(code));
    p.on('error', (e) => { console.error('학습지 목록 갱신 실패:', e.message); resolve(1); });
  });
}
async function runWsqRefresh() {
  /* 마지막 갱신 시각은 mf_wsq_* 의 updated_at 중 가장 최근 것으로 본다 */
  let ageMin = 9999;
  try {
    const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=like.mf_wsq_*&select=updated_at&order=updated_at.desc&limit=1`, { headers: sbH() });
    if (r.ok) {
      const rows = await r.json();
      const t = rows[0] && rows[0].updated_at;
      if (t) ageMin = (Date.now() - Date.parse(t)) / 60000;
    }
  } catch (e) {}
  if (ageMin < WSQ_MIN_GAP_MIN) { log(`학습지 목록: ${Math.round(ageMin)}분 전에 받음 — 건너뜀`); return; }
  /* 2026-12-05 로그인 줄이기: 이 갱신이 20분마다 하루 종일 로그인하던 것이 가장 큰 몫이었다(하루 최대 72번).
   *   WSQ_DAY_ONLY=1 이면 한국 13~24시에만 한다(밤·오전은 하루 6번 정기 수집이 채운다). */
  if (process.env.WSQ_DAY_ONLY === '1') { const h = (new Date().getUTCHours() + 9) % 24; if (h < 13) { log('학습지 목록: 오전·밤에는 정기 수집에 맡김 — 건너뜀'); return; } }
  log('학습지 목록 새로 받기 (새로 출제된 학습지를 학생앱에 바로 보이게)');
  await runCollectorWsqOnly();
}

/* 수집기를 자식 프로세스로 실행하고, 출력은 그대로 흘려보낸다. */
function runCollector(days) {
  return new Promise((resolve) => {
    const p = spawn('node', [path.join(__dirname, 'mathflat_collector.js'), '--days', String(days)], {
      stdio: 'inherit',
      env: process.env,
    });
    p.on('close', (code) => resolve(code));
    p.on('error', (e) => { console.error('수집기 실행 실패:', e.message); resolve(1); });
  });
}

/* ═══ v19-129: 교재 목록 새로고침 요청(mf_swb_req) 처리 ═══════════════════
 * 원장님이 새 교재를 매쓰플랫에서 배정했는데 학생앱 숙제 화면에 안 보일 때 쓴다.
 * 전체 수집은 25분쯤 걸리므로, 로그인 + 학생별 교재 목록만 받는 가벼운 길(--swb-only)을 따로 둔다.
 * (학생앱은 mf_swb_<학생코드> 의 books[] 를 그대로 읽는다.)
 * 로그에는 학생코드 개수만 적는다 — Actions 로그는 공개라 이름·전화번호는 절대 안 적는다. */
const SWB_KEY = 'mf_swb_req';
const SWB_STALE_MIN = 20;       // 'running' 인 채로 이만큼 지나면 죽은 것으로 보고 정리
const SWB_KILL_MIN = 18;        // 수집기가 이만큼 걸리면 강제 종료(정리 기준보다 짧게)
function runCollectorSwb(codes) {
  return new Promise((resolve) => {
    const script = process.env.SWB_COLLECTOR_SCRIPT || path.join(__dirname, 'mathflat_collector.js');   // 환경변수는 시험용
    const a = [script, '--swb-only'];
    if (codes.length) a.push('--codes', codes.join(','));
    const p = spawn('node', a, { stdio: 'inherit', env: process.env });
    const timer = setTimeout(() => { try { p.kill('SIGTERM'); } catch (e) {} }, SWB_KILL_MIN * 60000);
    p.on('close', (code) => { clearTimeout(timer); resolve(code); });
    p.on('error', (e) => { clearTimeout(timer); console.error('교재 목록 수집기 실행 실패:', e.message); resolve(1); });
  });
}
async function runSwbRequest() {
  const req = await getKv(SWB_KEY);
  if (!req || !req.status) return false;
  if (req.status === 'running') {
    const started = Date.parse(req.startedAt || req.reqAt || '') || 0;
    const mins = (Date.now() - started) / 60000;
    if (mins > SWB_STALE_MIN) {
      log(`교재 목록 새로고침: 오래된 running 정리 (${Math.round(mins)}분 경과)`);
      await setKv(SWB_KEY, { ...req, status: 'done', finishedAt: new Date().toISOString(), ok: false, note: '이전 실행이 중단되어 정리됨 — 다시 눌러 주세요' });
    } else {
      log(`교재 목록 새로고침: 이미 진행 중 (${Math.round(mins)}분 경과) — 건너뜀`);
    }
    return false;
  }
  if (req.status !== 'requested') return false;

  /* 학생코드는 영문·숫자만 받는다 (수집기 인자로 넘기므로) */
  const asked = Array.isArray(req.codes) ? req.codes.map((c) => String(c).trim()).filter(Boolean) : [];
  const codes = Array.from(new Set(asked.filter((c) => /^[A-Za-z0-9]{3,16}$/.test(c))));
  const startedAt = new Date().toISOString();
  if (asked.length && !codes.length) {
    await setKv(SWB_KEY, { ...req, status: 'done', startedAt, finishedAt: startedAt, ok: false, note: '학생 코드가 올바르지 않아 건너뜀' });
    log('교재 목록 새로고침: 올바른 학생 코드가 없어 건너뜀');
    return true;
  }
  log(`교재 목록 새로고침 요청 — ${codes.length ? `학생 ${codes.length}명` : '전체 학생'}`);
  await setKv(SWB_KEY, { ...req, status: 'running', startedAt, note: '매쓰플랫 접속 중…' });

  const code = await runCollectorSwb(codes);
  const finishedAt = new Date().toISOString();
  const mins = Math.max(1, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60000));
  /* 실제로 새로 쓴 학생 수 = 이번 실행 뒤에 갱신된 mf_swb_* 줄 수 (못 세면 요청한 수로 대신한다) */
  let n = codes.length;
  if (code === 0) {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=like.mf_swb_*&updated_at=gte.${encodeURIComponent(startedAt)}&select=key`, { headers: sbH() });
      if (r.ok) { const rows = await r.json(); if (Array.isArray(rows)) n = rows.filter((x) => /^mf_swb_[^_]+$/.test(x.key)).length; }
    } catch (e) {}
  }
  const who = n ? `${n}명` : (codes.length ? `${codes.length}명` : '전체');
  await setKv(SWB_KEY, {
    ...req, status: 'done', startedAt, finishedAt, ok: code === 0,
    note: code === 0 ? `교재 목록 갱신 완료 (${who} · 약 ${mins}분)` : `교재 목록 갱신 실패 (코드 ${code}) — 잠시 뒤 다시 눌러 주세요`,
  });
  log(code === 0 ? `교재 목록 갱신 완료 (${who} · 약 ${mins}분)` : `교재 목록 갱신 실패 (코드 ${code})`);
  return true;
}

/* ═══ v18-65: 학습지 생성 요청(ws_make_req) 처리 ═══════════════════════
 * 리커버리 카드의 「🧩 학습지 만들기」가 남긴 요청을 처리한다.
 *   { status:'requested', reqAt, jobs:[{ key, name, title, conceptIds:[...],
 *     count, mfStudentId, schoolType, grade, assign }] }
 * 검증된 3단계(docs/mathflat_worksheet_api.md 확정 스펙):
 *   필터 생성 → 문제 목록 → 학습지 생성(주간 리커버리 템플릿 41988 · 이론 제외)
 */
const WS_KEY = 'ws_make_req';
const MF_API = 'https://api.mathflat.com';
const MF_WEB = 'https://teacher.mathflat.com';
// 원장님의 「주간 리커버리」 디자인 템플릿(41988) 실측값 — 녹색 · 이론(개념 박스) 제외
const WS_DESIGN = {
  layoutType: 11, layoutColor: 'GREEN', partitionType: 4,
  wrongAnswerNoteFlag: false, conceptNameFlag: false, problemTrendFlag: false,
  answerRateFlag: false, qrFlag: true, relationWorkbookFlag: true,
  includeProblemFlag: false, pdfDateType: 'TODAY', pdfDate: null,
  designTemplateId: 41988, problemPadding: 60, conceptSortType: 'CHAPTER',
};
let MF_TOKEN = null;
const mfH = () => ({
  'content-type': 'application/json', accept: 'application/json, text/plain, */*',
  'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com',
  authorization: `Bearer ${MF_TOKEN}`, 'x-auth-token': MF_TOKEN,
  origin: MF_WEB, referer: MF_WEB + '/',
});
async function mfLogin() {
  const r = await fetch(`${MF_API}/v2/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: MF_WEB, referer: MF_WEB + '/' },
    body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }),
  });
  const j = await r.json();
  if (!r.ok || !j.accessToken) throw new Error(`매쓰플랫 로그인 실패: ${j.code || r.status}`);
  MF_TOKEN = j.accessToken;
}
async function mfCall(method, p, body) {
  const r = await fetch(`${MF_API}${p}`, { method, headers: mfH(), body: body ? JSON.stringify(body) : undefined });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (_) {}
  const d = j && (j.data !== undefined ? j.data : j);
  if (!r.ok) throw new Error(`${r.status} ${(j && j.code) || ''} @ ${p}`);
  return d;
}
async function getWsReq() {
  const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=eq.${WS_KEY}&select=value`, { headers: sbH() });
  if (!r.ok) return null;
  const rows = await r.json();
  let v = rows[0] && rows[0].value;
  if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } }
  return v || null;
}
async function setWsReq(obj) {
  await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, {
    method: 'POST', headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify([{ key: WS_KEY, value: obj }]),
  });
}
/* 학생 1명 분량 학습지 생성 — 성공 시 {ok:true, worksheetId, problemN} */
async function makeOneWorksheet(job) {
  const conceptIds = (job.conceptIds || []).map(Number).filter(Boolean);
  if (!conceptIds.length) return { ok: false, why: '약점 유형 없음' };
  const count = Math.min(30, Math.max(4, Number(job.count) || 12));
  // ① 필터
  const filter = await mfCall('POST', '/worksheet/filter/concept', {
    type: 'CONCEPT', conceptIdList: conceptIds,
    excludedTopicIds: [], excludedSubTopicIds: [], problemList: null,
    problemCount: count, level: 2, levelWeight: [0, 50, 50, 0, 0],
    problemFilterType: 'ALL', practiceTest: 'INCLUDE', onlyAutoScorable: true,   // 2026-11-13 원장 「리커버리 학습지는 매쓰플랫 자동채점으로」 — 이 값이 학습지의 «자동채점» 표시(autoScorableFlag)가 된다
    excludePrevious: false, previousExclusionScope: null, studentIds: null,
    excludeOOC: true, equalityLevel: null, minRate: 0, maxRate: 100,
    selectedConceptIdList: [], selectedLittleChapterIdList: [],
  });
  const filterId = filter.filterId || filter;
  // ② 문제 목록
  const probs = await mfCall('POST', '/worksheet/problem', { filterId });
  const list = Array.isArray(probs) ? probs : (probs.problemList || []);
  if (!list.length) return { ok: false, why: '조건에 맞는 문제 없음' };
  // ③ 생성 (+선택 배정)
  const made = await mfCall('POST', '/worksheet', {
    filterId,
    problemList: list.slice(0, count).map((p) => ({ id: p.id, tagTop: p.tagTop || null })),
    // ★ 이론(개념 박스) 제거의 핵심: 생성 body의 conceptIdList를 비운다.
    //   문제 선택은 위 필터가 이미 conceptIds로 끝냈으므로 구성에는 영향이 없고,
    //   이 값을 채워 보내면 문제 위에 「유형명 + 개념 설명 박스」가 함께 인쇄된다.
    //   (실측: 채우면 이론 있음 / 비우면 문제만 — 원장 요청은 문제만)
    conceptIdList: [], littleChapterConceptIdList: [],
    assignStudentIdList: (job.assign && job.mfStudentId) ? [job.mfStudentId] : [],
    shareScope: 'ACADEMY',
    title: job.title || `리커버리 ${job.name || ''}`.trim(),
    writer: '김정수 선생님', prefix: '취약유형', tag: 'WEAK_CONCEPT_CHIP',
    schoolType: job.schoolType || 'MIDDLE', grade: String(job.grade || '1'),
    revision: 'CURRICULUM_22',
    ...WS_DESIGN,
  });
  const worksheetId = (made && (made.id || made.worksheetId)) || made;
  return { ok: true, worksheetId, problemN: Math.min(count, list.length) };
}
async function runWsRequests() {
  const req = await getWsReq();
  if (!req || req.status !== 'requested' || !Array.isArray(req.jobs) || !req.jobs.length) return false;
  log(`학습지 생성 요청 발견 — ${req.jobs.length}건`);
  await setWsReq({ ...req, status: 'running', startedAt: new Date().toISOString(), note: '학습지 만드는 중…' });
  try { await mfLogin(); } catch (e) {
    await setWsReq({ ...req, status: 'done', ok: false, finishedAt: new Date().toISOString(), note: '매쓰플랫 로그인 실패 — 잠시 후 다시 시도해 주세요' });
    log('로그인 실패:', e.message); return true;
  }
  const results = [];
  for (const job of req.jobs) {
    try {
      const r = await makeOneWorksheet(job);
      results.push({ key: job.key, name: job.name, ...r });
      log(`  ${job.name}: ${r.ok ? `✅ id=${r.worksheetId} (${r.problemN}문항)` : `실패 — ${r.why}`}`);
    } catch (e) {
      results.push({ key: job.key, name: job.name, ok: false, why: e.message.slice(0, 80) });
      log(`  ${job.name}: 오류 — ${e.message.slice(0, 80)}`);
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  const okN = results.filter((r) => r.ok).length;
  await setWsReq({ ...req, status: 'done', ok: okN > 0, results, finishedAt: new Date().toISOString(), note: `학습지 ${okN}/${results.length}개 생성` });
  log(`학습지 생성 완료 — ${okN}/${results.length}`);
  return true;
}

/* ═══ v18-74: 교재 채점 되돌려쓰기 (hw_sync_<학생코드>) ═══════════════════
 * 학생앱이 채점한 O/X/?를 매쓰플랫에 기록한다 (계약: docs/hw_autoscore_plan.md 11-2).
 * 학생앱은 비밀번호가 없으므로 lumen_store 'hw_sync_<code>'에 대기열만 쌓는다:
 *   { items:[{ id, pid(progressId), wpId(workbookProblemId), result:'CORRECT|INCORRECT|UNKNOWN',
 *              userAnswer, at }], updated }
 * 워커가 progressId별로 묶어 PATCH /student-workbook/scoring (본문=배열 그대로) 후
 * 성공한 항목을 대기열에서 제거하고 'hw_synced_<code>'에 이력으로 남긴다.
 * 실패 항목은 남겨서 다음 실행(5분 뒤·새벽)에 재시도된다.
 *
 * ── 학습지 항목 (2026-09-15 추가, 계약: docs/worksheet_score_contract.md §1)
 * 같은 대기열에 kind:'ws' 항목이 섞여 온다:
 *   { id, kind:'ws', swId(studentWorksheetId), wpId(worksheetProblemId), result:'O|X|?', userAnswer, at }
 * 학습지는 배정(swId)별로 묶어
 *   PATCH /student-worksheet/assign/{swId}/scoring
 *   본문 [{ studentWorksheetId, worksheetProblemId, userAnswer, result }]  (교재와 같은 배열 꼴)
 * ★ 학습지의 오답 값은 교재와 달리 'WRONG' 이다 ('INCORRECT'는 400 MESSAGE_NOT_READABLE).
 *   2026-09-15 실측: NONE 문항 1개로 WRONG·UNKNOWN·CORRECT 쓰기→확인→NONE 원복 모두 성공. */
async function runHwSync() {
  const r = await fetch(`${SB_URL}/rest/v1/lumen_store?key=like.hw_sync_*&select=key,value`, { headers: sbH() });
  if (!r.ok) return false;
  const rows = await r.json();
  // 주의: SQL LIKE에서 _ 는 한 글자 와일드카드 → hw_sync_* 가 hw_synced_*(반영 이력)까지 잡는다.
  // 이력을 큐로 착각해 지우지 않도록 정확한 키만 남긴다.
  const queues = rows.filter((x) => /^hw_sync_[^_]+$/.test(x.key))
    .map((x) => ({ key: x.key, v: (typeof x.value === 'string' ? JSON.parse(x.value) : x.value) || {} }))
    .filter((q) => Array.isArray(q.v.items) && q.v.items.length);
  if (!queues.length) return false;

  let token = null;
  try { token = await mfLogin(); } catch (e) { log(`교재채점 반영: 매쓰플랫 로그인 실패 — ${e.message}`); return true; }
  /* ★ 2026-09-19 (원장 제보 「학생앱 채점이 매쓰플랫으로 안 넘어온다」)
   *   매쓰플랫이 «교재» 채점 반영도 오답 값을 WRONG 으로 바꿨다.
   *   그날 새벽부터 보내는 족족 400 MESSAGE_NOT_READABLE 로 거부당해 259건이 밀렸다.
   *   실측: INCORRECT → 400 · WRONG/UNKNOWN/CORRECT → 200.
   *   (학습지는 2026-09-15 에 이미 같은 일을 겪어 WRONG 으로 바꿔 두었었다) */
  const RES_MAP = { O: 'CORRECT', X: 'WRONG', '?': 'UNKNOWN' };          // 교재 (WRONG 으로 바뀜)
  const RES_MAP_WS = { O: 'CORRECT', X: 'WRONG', '?': 'UNKNOWN' };       // 학습지
  let totOk = 0, totFail = 0, totWsOk = 0; const per = {};

  for (const q of queues) {
    const items = q.v.items;
    const okIds = new Set(); const failNote = {}; const goneIds = new Map();

    // ── 학습지 항목(kind:'ws') — 배정(swId)별로 묶어 PATCH ──
    const wsItems = items.filter((it) => it && it.kind === 'ws' && it.swId && it.wpId);
    const bySw = {};
    wsItems.forEach((it) => { (bySw[it.swId] = bySw[it.swId] || []).push(it); });
    for (const swId of Object.keys(bySw)) {
      const group = bySw[swId];
      const mkBody = (arr) => arr.map((it) => ({
        studentWorksheetId: Number(swId),
        worksheetProblemId: Number(it.wpId),
        userAnswer: it.userAnswer != null ? String(it.userAnswer) : '',
        result: RES_MAP_WS[it.result] || it.result || 'NONE',
      }));
      try {
        await mfCall('PATCH', `/student-worksheet/assign/${swId}/scoring`, mkBody(group));
        group.forEach((it) => okIds.add(it.id));
      } catch (e) {
        // 한 문항이 거부되면 나머지까지 막히지 않도록 개별 재시도
        let recovered = 0;
        for (const it of group) {
          try { await mfCall('PATCH', `/student-worksheet/assign/${swId}/scoring`, mkBody([it])); okIds.add(it.id); recovered++; }
          catch (e2) {
            /* ★ 2026-12-19: 학습지가 매쓰플랫에서 지워졌거나 다시 만들어지면(예: 리커버리 12/19 최우진 100760019 → 100760039)
             *   영원히 실패하며 30분마다 텔레그램 «실패»가 뜬다 → 대기열에서 빼고 이력에 사유를 남긴다 */
            if (/STUDENT_WORKSHEET_NOT_FOUND/.test(e2.message || '')) goneIds.set(it.id, e2.message); else failNote[it.id] = e2.message;
          }
          await new Promise((z) => setTimeout(z, 120));
        }
        if (!recovered) log(`학습지채점 반영: 학습지 ${swId} 실패 — ${e.message}`);
      }
      await new Promise((z) => setTimeout(z, 150));
    }
    totWsOk += wsItems.filter((it) => okIds.has(it.id)).length;

    // ── 교재 항목 — progressId별로 묶어 한 번에 PATCH (기존 그대로) ──
    const bkItems = items.filter((it) => !(it && it.kind === 'ws'));
    const byPid = {};
    bkItems.forEach((it) => { (byPid[it.pid] = byPid[it.pid] || []).push(it); });
    for (const pid of Object.keys(byPid)) {
      const group = byPid[pid];
      const body = group.map((it) => ({
        studentWorkbookProgressId: Number(pid),
        workbookProblemId: Number(it.wpId),
        userAnswer: it.userAnswer != null ? String(it.userAnswer) : null,
        result: RES_MAP[it.result] || it.result || 'NONE',
      }));
      try {
        /* ★ 2026-09-19: 예전에는 돌려받은 «본문»이 있어야 성공으로 봤다(res && res.__ok!==false).
         *   그런데 매쓰플랫은 성공(200)일 때 본문을 «비워서» 보낸다 → mfCall 이 null 을 돌려주고
         *   멀쩡히 반영된 것을 전부 실패로 세었다. (2026-09-19 로그: 400 은 하나도 없는데 259건 실패)
         *   mfCall 은 2xx 가 아니면 예외를 던지므로, «예외 없이 돌아오면 성공»이다.
         *   학습지 쪽은 원래 이렇게 되어 있어 문제가 없었다. */
        await mfCall('PATCH', '/student-workbook/scoring?version=v2', body);
        group.forEach((it) => okIds.add(it.id));
      } catch (e) {
        // UNKNOWN(모름)을 서버가 거부하면 각 항목별로 한 번 더 — 안전하게 개별 처리
        let recovered = 0;
        for (const it of group) {
          try {
            await mfCall('PATCH', '/student-workbook/scoring?version=v2', [{
              studentWorkbookProgressId: Number(pid), workbookProblemId: Number(it.wpId),
              userAnswer: it.userAnswer != null ? String(it.userAnswer) : null,
              result: RES_MAP[it.result] || it.result || 'NONE',
            }]);
            okIds.add(it.id); recovered++;
          } catch (e2) { failNote[it.id] = e2.message; }
          await new Promise((z) => setTimeout(z, 120));
        }
        if (!recovered) log(`교재채점 반영: progress ${pid} 실패 — ${e.message}`);
      }
      await new Promise((z) => setTimeout(z, 150));
    }
    // 대기열 갱신: 성공 항목 제거(이력으로 이동), 실패 항목 유지
    const remain = items.filter((it) => !okIds.has(it.id) && !goneIds.has(it.id));
    const done = items.filter((it) => okIds.has(it.id)).map((it) => ({ ...it, syncedAt: new Date().toISOString() }))
      .concat(items.filter((it) => goneIds.has(it.id)).map((it) => ({ ...it, droppedAt: new Date().toISOString(), dropReason: goneIds.get(it.id) })));
    if (goneIds.size) log(`학습지채점 반영: 지워진 학습지 문항 ${goneIds.size}개는 대기열에서 뺌(STUDENT_WORKSHEET_NOT_FOUND)`);
    const nOk = done.filter((it) => !it.droppedAt).length; totOk += nOk; totFail += remain.length;
    const code = q.key.replace(/^hw_sync_/, '');
    if (done.length || remain.length) per[code] = { ok: nOk, fail: remain.length, oldest: remain.length ? remain.map((it) => it.at || it.ts || '').filter(Boolean).sort()[0] || null : null };
    // 이력 (최근 500개만 유지)
    if (done.length) {
      try {
        const rh = await fetch(`${SB_URL}/rest/v1/lumen_store?key=eq.hw_synced_${code}&select=value`, { headers: sbH() });
        let hist = { items: [] };
        if (rh.ok) { const jh = await rh.json(); if (jh[0] && jh[0].value) hist = (typeof jh[0].value === 'string' ? JSON.parse(jh[0].value) : jh[0].value) || { items: [] }; }
        hist.items = (hist.items || []).concat(done).slice(-500);
        hist.updated = new Date().toISOString();
        await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify([{ key: `hw_synced_${code}`, value: hist }]) });
      } catch (e) {}
    }
    await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, {
      method: 'POST', headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify([{ key: q.key, value: { items: remain, updated: new Date().toISOString(), lastRun: new Date().toISOString(), lastFail: Object.keys(failNote).length ? failNote : undefined } }]),
    });
  }
  log(`채점 반영: 성공 ${totOk}(그중 학습지 ${totWsOk}) · 실패(재시도 예정) ${totFail}`);
  // ★ 2026-12-05: 텔레그램 알림용 기록 — 구글 작업(lumen-hwsync-notify)이 읽어 원장님께 보낸다
  try {
    await fetch(`${SB_URL}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...sbH(), Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify([{ key: 'hw_sync_report', value: { at: new Date().toISOString(), ok: totOk, wsOk: totWsOk, fail: totFail, per } }]) });
  } catch (e) {}
  return true;
}

(async () => {
  // 2026-08-28: 「서버 시험 발송」 — 알림 설정의 📡 버튼 요청이 있으면 시험 알림을 쏘고
  // 푸시 서비스의 답을 push_test_result에 적는다. 자동 알림이 멈춰 있어도 이건 항상 돈다
  // (안 뜨는 원인을 가리는 진단 도구이므로).
  try {
    const { runPushTest } = require('./push.js');
    await runPushTest();
  } catch (e) { log('시험 발송 오류: ' + e.message); }
  // v18-79: 제출 알림. 2026-08-26 「컴퓨터에 알림이 안 뜬다」로 중지했다가
  // 2026-08-28 재개 — 시험 발송으로 확인해 보니 구글 푸시 서비스가 두 컴퓨터 모두
  // 201(정상 접수)로 답했다. 즉 보내는 쪽은 정상이고, 문제는 컴퓨터가 화면에
  // 안 띄우는 것(윈도우 알림 설정 등). 발송 결과는 이제 기기별로 로그에 남는다.
  const PUSH_PAUSED = false;
  if (!PUSH_PAUSED) {
    try {
      const { runPushWatch } = require('./push_watch.js');
      await runPushWatch();
    } catch (e) { log('제출 알림 오류:', e.message); }
    /* 🔥 추가 버프 밤 9시 알림 (2026-09-22, docs/race_boost_contract.md §6)
     * 9시가 아니거나 오늘 이미 보냈으면 작은 조회 한 번으로 끝난다.
     * 버프가 꺼지거나 시즌이 끝나면 저절로 멈춘다. */
    try {
      const { runBoostPush } = require('./push_boost.js');
      await runBoostPush();
    } catch (e) { log('버프 알림 오류:', e.message); }
    /* 💡 선생님 힌트 알림 (2026-09-27, docs/aha_hint_contract.md)
     * 학원앱이 힌트를 발송하면 push_hint_queue 에 요청이 남고, 여기서 5분 안에 학생 폰으로 보낸다.
     * 밤 9시엔 「아직 안 본 힌트 n개」 한 줄(버프 알림 뒤에 돌아야 겹치지 않는다). */
    try {
      const { runPushHint } = require('./push_hint.js');
      await runPushHint();
    } catch (e) { log('힌트 알림 오류:', e.message); }
  }
  /* 🟢 2026-12-05 «정오답만»: 매쓰플랫 콘텐츠 조회(쌍둥이·문제 목록·학습지 만들기·보고서 만들기)는 하지 않는다 — CLAUDE.md */
  const ANS_ONLY = process.env.MF_ANSWERS_ONLY === '1';
  // 교재 채점 되돌려쓰기 — 매쓰플랫 열쇠가 6분이면 만료돼 5분마다 하면 저녁 내내 5분마다 로그인하게 된다(로그인이 많았던 주범).
  //   그래서 HW_SYNC_GAP_MIN(30분)에 한 번만 모아서 반영한다. 원장님 「⏩ 지금 반영」(hw_flush_req)은 바로 한다.
  try {
    const gapMin = Number(process.env.HW_SYNC_GAP_MIN || 30);
    const last = await getKv('hw_sync_last'); const fq0 = await getKv('hw_flush_req');
    const age = last && last.at ? (Date.now() - Date.parse(last.at)) / 60000 : 9999;
    if (age >= gapMin || (fq0 && fq0.status === 'requested')) {
      const did = await runHwSync();
      if (did) await setKv('hw_sync_last', { at: new Date().toISOString() });
    } else log(`교재채점 반영: ${Math.round(age)}분 전에 했음 — ${gapMin}분에 한 번만 (로그인 줄이기)`);
  } catch (e) { log('교재채점 반영 오류:', e.message); }
  /* ★ 2026-09-19: 원장님이 학원앱에서 「⏩ 지금 반영」을 누르면 hw_flush_req 에 쪽지가 남는다.
   *   되돌려쓰기는 어차피 매번 돌리므로, 여기서는 «처리했다»고 표시만 해 준다
   *   (앱이 그 표시를 보고 「요청해 두었습니다」를 지운다). */
  try {
    const fq = await getKv('hw_flush_req');
    if (fq && fq.status === 'requested') {
      await setKv('hw_flush_req', { ...fq, status: 'done', doneAt: new Date().toISOString() });
      log(`「지금 반영」 요청 처리 완료 (요청 당시 ${fq.pend || 0}건)`);
    }
  } catch (e) { log('지금 반영 요청 처리 오류:', e.message); }
  // ★ v19-129: 「📗 교재 목록 새로고침」 — 전체 수집(mf_collect_req)보다 먼저, 교재 목록만 빠르게
  try { await runSwbRequest(); } catch (e) { log('교재 목록 새로고침 오류: ' + e.message); }
  // ★ 2026-09-19: 새로 출제된 학습지를 학생앱에 바로 보이게 (목록만 가볍게)
  try { await runWsqRefresh(); } catch (e) { log('학습지 목록 갱신 오류:', e.message); }
  // 기출 쌍둥이 요청 (v18-84) — 요청이 없으면 조회 한 번으로 끝난다
  if (!ANS_ONLY) try {
    const { runTwinRequests } = require('./twin_request_worker.js');
    await runTwinRequests();
  } catch (e) { log('기출 쌍둥이 오류:', e.message); }
  // 학습지 생성 요청은 수집보다 가볍고 빠르므로 먼저 처리한다
  const TWIN_OK = !ANS_ONLY || process.env.MF_ALLOW_TWIN_WS === '1';   // 2026-12-05 프리윌린 「쌍둥이 학습지도 된다」
  if (TWIN_OK) try { await runWsRequests(); } catch (e) { log('학습지 요청 처리 오류:', e.message); }
  // ★ v19-169: 📄 오답 쌍둥이 — 학원앱 「👁 다시 계산」·「📤 지금 출제」는 wt_req {status:'requested', batch, dry, only:[코드], at} 를 남긴다
  //   (정기 출제는 wrongtwin.yml 금·토 새벽 5시). 요청이 없으면 조회 한 번으로 끝난다.
  try {
    const wq = await getKv('wt_req');
    if (!TWIN_OK && wq && wq.status === 'requested') {
      await setKv('wt_req', { ...wq, status: 'error', doneAt: new Date().toISOString(), error: '매쓰플랫 쌍둥이 조회 중지(2026-12-05) — 매쓰플랫 화면에서 직접 만들어 주세요' });
    } else if (wq && wq.status === 'requested') {
      await setKv('wt_req', { ...wq, status: 'running', startedAt: new Date().toISOString() });
      const a = [path.join(__dirname, 'wrongtwin_make.js'), '--batch', ['fri', 'sat', 'all'].includes(wq.batch) ? wq.batch : 'all'];
      if (wq.dry) a.push('--dry');
      if (Array.isArray(wq.only) && wq.only.length) a.push('--only', wq.only.map(String).join(','));
      log(`📄 오답 쌍둥이 요청 — ${wq.dry ? '다시 계산(설계만)' : '지금 출제'} · ${wq.batch || 'all'}${wq.only && wq.only.length ? ' · ' + wq.only.length + '명' : ''}`);
      const { spawnSync } = require('child_process');
      const r = spawnSync('node', a, { stdio: 'inherit', env: process.env, timeout: 50 * 60000 });
      await setKv('wt_req', { ...wq, status: r.status === 0 ? 'done' : 'error', doneAt: new Date().toISOString(), error: r.status === 0 ? '' : ('종료 코드 ' + r.status) });
    }
  } catch (e) { log('오답 쌍둥이 요청 오류:', e.message); }
  // ★ v19-170: 📑 매쓰플랫 월간보고서 — 학원앱 «새로고침 · 의견 저장 · 학부모앱 공개 · 보고서 만들기» 는 mfrep_req 를 남긴다.
  //   요청이 없으면 조회 한 번으로 끝난다. 공개는 이 요청(원장님이 누른 것)으로만 한다.
  try {
    const mq = await getKv('mfrep_req');
    if (mq && mq.status === 'requested') {   // 2026-12-05 프리윌린 「월간보고서는 상관없다」 — 만들기 포함 전부 처리
      log(`📑 월간보고서 요청 — ${mq.action} ${mq.month || ''}`);
      const { spawnSync } = require('child_process');
      spawnSync('node', [path.join(__dirname, 'mf_report_worker.js'), '--req'], { stdio: 'inherit', env: process.env, timeout: 40 * 60000 });
    }
  } catch (e) { log('월간보고서 요청 오류:', e.message); }

  // 🏁 진도 레이스 순위 집계 (v18-86)
  // 5분마다 다시 세면 낭비라서 30분에 한 번만. 단, 앱에서 「지금 다시 세기」를
  // 누르면 race_board를 지우므로 그때는 바로 계산된다.
  // ★ v19-122: 학원앱 「🆕 다음 시즌 → 🔄 다시 세기 요청」은 race_recount_req {at, by:'teacher'} 를 남긴다.
  //   요청이 마지막 계산(race_board_draft.at — 없으면 race_board.at)보다 새로우면 30분을 기다리지 않고 바로 센다.
  //   처리하면 doneAt 을 적어 같은 요청을 두 번 세지 않는다(다음 시즌이 꺼져 있어 draft 가 안 바뀌어도 반복하지 않게).
  try {
    const board = await getKv('race_board');
    const ageMin = board && board.at ? (Date.now() - Date.parse(board.at)) / 60000 : 9999;
    const rq = await getKv('race_recount_req');
    let asked = false;
    if (rq && rq.at && !(rq.doneAt && Date.parse(rq.doneAt) >= Date.parse(rq.at))) {
      const dft = await getKv('race_board_draft');
      const ref = (dft && dft.at) || (board && board.at) || '';
      asked = !ref || Date.parse(rq.at) > Date.parse(ref);
    }
    if (ageMin >= 30 || asked) {
      if (asked) log(`🏁 진도 레이스 다시 세기 요청 (${rq.at}, ${rq.by || ''}) — 바로 셉니다`);
      const { runRace } = require('./race_engine.js');
      await runRace();
      if (asked) await setKv('race_recount_req', { ...rq, doneAt: new Date().toISOString(), status: 'done' });
    }
  } catch (e) { log('진도 레이스 오류: ' + e.message); }

  // 📗 교재 상황판 집계 (v19-23, docs/book_dashboard_contract.md)
  // 교재 기록 5만 건을 다시 세는 일이라 자주 할 필요가 없다 — 3시간에 한 번.
  // 앱에서 「지금 다시 세기」를 누르면 book_dash 를 지우므로 그때는 바로 계산된다.
  try {
    const bd = await getKv('book_dash');
    const ageMin = bd && bd.at ? (Date.now() - Date.parse(bd.at)) / 60000 : 9999;
    if (ageMin >= 180) {
      const { runBookDash } = require('./book_dash_engine.js');
      await runBookDash();
    }
  } catch (e) { log('교재 상황판 오류: ' + e.message); }

  const req = await getReq();

  if (!req || !req.status) { log('대기 중인 요청 없음'); return; }

  // 이전 실행이 중간에 죽어 'running'으로 남은 경우 정리
  if (req.status === 'running') {
    const started = Date.parse(req.startedAt || req.reqAt || '') || 0;
    const mins = (Date.now() - started) / 60000;
    if (mins > STALE_MIN) {
      log(`오래된 running 요청 정리 (${Math.round(mins)}분 경과)`);
      await setReq({ ...req, status: 'done', finishedAt: new Date().toISOString(), note: '이전 실행이 중단되어 정리됨', ok: false });
    } else {
      log(`이미 수집 중 (${Math.round(mins)}분 경과) — 이번 차례는 건너뜀`);
    }
    return;
  }

  if (req.status !== 'requested') { log(`처리할 요청 없음 (status=${req.status})`); return; }

  // ── 요청 처리 시작 ──
  const startedAt = new Date().toISOString();
  log(`요청 발견 (대상일 ${req.date || '오늘'}) — 수집 시작`);
  await setReq({ ...req, status: 'running', startedAt, note: '매쓰플랫 접속 중…' });

  // 하루치만 보면 놓치는 채점이 있을 수 있어 최근 2일을 본다(중복은 수집기가 알아서 정리).
  const code = await runCollector(2);
  const finishedAt = new Date().toISOString();
  const mins = Math.max(1, Math.round((Date.parse(finishedAt) - Date.parse(startedAt)) / 60000));

  await setReq({
    ...req,
    status: 'done',
    startedAt,
    finishedAt,
    ok: code === 0,
    note: code === 0 ? `수집 완료 (약 ${mins}분)` : `수집 실패 (코드 ${code}) — 새벽 자동 수집 때 다시 시도됩니다`,
  });

  log(code === 0 ? `완료 (약 ${mins}분)` : `실패 (코드 ${code})`);

  // 기출모의 자동 성적표 — 새 채점이 들어왔을 수 있으니 점수 재계산 (실패해도 무해)
  if (code === 0) {
    try {
      const { spawnSync } = require('child_process');
      spawnSync('node', [path.join(__dirname, 'mockexam_engine.js')], { stdio: 'inherit', env: process.env });
    } catch (e) { log('기출모의 엔진 오류: ' + e.message); }
  }
  // 실패해도 워크플로 자체는 성공으로 끝낸다 — 앱이 상태(ok:false)로 알려주고,
  // 새벽 자동 수집이 어차피 다시 돌기 때문에 빨간 실패 알림을 띄우지 않는다.
})().catch((e) => {
  console.error('요청 처리 중 오류:', e.message);
  process.exit(1);
});
