#!/usr/bin/env node
/* 구글 Cloud Run 작업의 출입구 —  node cloud/runjob.js <작업이름>
 *  1) 같은 작업이 아직 도는 중이면 이번 차례는 조용히 건너뛴다 (lumen_store 'job_lock_<이름>')
 *  2) 저장소 main 의 최신 sync/ 를 받아 본다(20초 안에 안 되면 상자에 든 것으로 돈다)
 *  3) 단계를 차례로 돌린다 — 한 단계가 실패해도 다음 단계는 돈다(GitHub 의 if: always() 와 같게)
 *  4) 결과를 lumen_store 'job_beat_<이름>' 에 적는다 → 감시·알림이 이 값을 본다
 * 비밀값은 전부 환경변수(구글 Secret Manager)로 받는다. 이 파일에 값을 적지 않는다. */
const { spawnSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const JOBS = {
  // 한국시간 04:25 — 플래너 새벽 채점 + 연속 기록 랭킹판  (.github/workflows/planner-night.yml 과 같다)
  'planner-night': { lockMin: 50, steps: [
    ['플래너 채점', ['sync/planner_night_grader.js', '--days', '7', '--max', '60']],
    ['연속 기록 랭킹판', ['sync/streak_board.js']],
  ] },
  // 한국시간 04:50 — 울트라 초안 · 녹음 주제  (.github/workflows/ultra-night.yml 에서 옮김 · 2026-12-08 원장 «울트라 초안 구글로»)
  //   GitHub 예약이 5~6시간씩 늦거나 안 돌아 초안이 빈 날이 생겼다(12/5~8). 수학비서 → 매쓰플랫 학습지 단계는 뺐다
  //   (매쓰플랫 «정오답만» 안전장치가 어차피 막는 길 — 다시 쓰려면 원장 확인 뒤 따로).
  'ultra-night': { lockMin: 90, steps: [['울트라 초안 · 녹음 주제', ['sync/ultra_night_writer.js', '--days', '7', '--max', '60']]] },
  // 한국시간 05:10 — 하브루타 녹음 받아쓰기 · 주제 판정 (Gemini · Claude 안 씀)  (.github/workflows/rec-night.yml 에서 옮김 · 2026-12-12 원장)
  'rec-night': { lockMin: 60, steps: [['녹음 받아쓰기 · 판정', ['sync/rec_night_reader.js', '--days', '3', '--max', '80']]] },
  // 한국시간 06:30 — 새벽 채점이 돌았는지 보고 안 됐으면 텔레그램 (watch-test = 시험 메시지)
  'watch': { lockMin: 5, steps: [['새벽 작업 감시', ['sync/job_watch.js']]] },
  // 15분마다 — 학생앱 채점 → 매쓰플랫 반영 결과 알림 (매쓰플랫에는 접속 안 함)
  'hwsync-notify': { lockMin: 10, steps: [['채점 반영 알림', ['sync/hwsync_notify.js']]] },
  // 07:30 — 아침 일일보고서(어제: 아하노트 · 매쓰플랫 반영 · 숙제 · 녹음 · 채점 끊김 · 연속 끊김 / 오늘 새벽 채점)
  'digest': { lockMin: 5, steps: [['아침 보고서', ['sync/morning_report.js']]] },
  'watch-test': { lockMin: 5, steps: [['텔레그램 시험', ['sync/job_watch.js', '--test']]] },
  // 일요일 03:10 — 학교알리미 고교 공시(교과별 학업성취 A~E · 학교 기본 현황)  (school-alrimi.yml 에서 옮김 · 2026-12-04 원장 «깃허브 말고 구글 클라우드»)
  'alrimi': { lockMin: 40, steps: [['학교알리미 본수집', ['sync/school_alrimi.js', '--collect']]] },
  // 손으로만 — 학교알리미가 어떤 항목을 주는지 훑기(첫 키 확인 · 항목 번호 정하기)
  'alrimi-probe': { lockMin: 40, steps: [['학교알리미 살펴보기', ['sync/school_alrimi.js', '--probe', '--types', '0-80']]] },
  // 5분마다 — 지금 가져오기 · 학생앱 채점 매쓰플랫에 넘기기 · 적중 분석 · 리커버리 학습지  (mathflat-ondemand.yml)
  //   2026-12-05 GitHub 5분 작업에서 옮김(원장 「구글 클라우드로 옮겨서 켜」) — 단계·환경값을 mathflat-ondemand.yml 과 똑같이.
  //   적중 분석(exam_hit_worker)은 12/5 에 뺐다가 2026-12-08 원장 「이전 학원앱 방식으로 되돌려라 · 시험지 분석사용 허가는 받았다」로 되살렸다.
  //   MF_ALLOW_EXAM=1 — AI 문항 인식·학습지 문항·교재 쪽 주소만(안전장치 EXAM_PATHS). 이 상자를 배포하기 전에는 sync/rcws_make.js 의 «다리»가 대신 돌린다.
  'ondemand': { lockMin: 65, steps: [
    ['요청 확인 후 수집', ['sync/collect_request_worker.js'], {
      MF_ANSWERS_ONLY: '1', MF_ALLOW_TWIN_WS: '1', MFG_REUSE_MS: '300000',
      WSQ_MIN_GAP_MIN: '60', WSQ_DAY_ONLY: '1', HW_SYNC_GAP_MIN: '30' }],
    ['적중 분석 요청', ['sync/exam_hit_worker.js'], { MF_ALLOW_EXAM: '1', MFG_REUSE_MS: '300000' }],
    ['리커버리 학습지 예약', ['sync/rcws_make.js', '--req', '--gap', '3000'], { MF_ALLOW_TWIN_WS: '1', MFG_REUSE_MS: '300000', LUMEN_EXAM_STEP: '1' }],
  ] },
};

const name = process.argv[2];
const job = JOBS[name];
if (!job) { console.error('모르는 작업: ' + name + ' (가능: ' + Object.keys(JOBS).join(', ') + ')'); process.exit(2); }

const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY;
if (!SB || !KEY) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY 가 없습니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
async function get(key) {
  const r = await fetch(`${SB}/rest/v1/lumen_store?key=eq.${encodeURIComponent(key)}&select=value`, { headers: H });
  const j = await r.json(); return (j[0] && j[0].value) || null;
}
async function put(key, value) {
  await fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST',
    headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }) });
}

function freshCode() {
  // 저장소 main 의 최신 스크립트. 실패해도 상자에 든 것으로 돈다(GitHub 가 안 열려도 작업은 돈다).
  if (process.env.LUMEN_NO_PULL === '1') return '/app';
  const dir = '/tmp/src';
  const repo = process.env.LUMEN_REPO || 'https://github.com/yellowtongki/lumen-math.git';
  const sh = (args) => spawnSync('git', args, { timeout: 20000, stdio: 'ignore' }).status === 0;
  try {
    if (sh(['clone', '--depth', '1', '--filter=blob:none', '--sparse', '--branch', 'main', repo, dir]) &&
        sh(['-C', dir, 'sparse-checkout', 'set', 'sync']) &&
        fs.existsSync(path.join(dir, 'sync', 'collect_request_worker.js'))) return dir;
  } catch (e) {}
  console.log('⚠ 최신 코드를 받지 못해 상자에 든 것으로 돕니다');
  return '/app';
}

(async () => {
  const t0 = Date.now(), lockKey = 'job_lock_' + name, beatKey = 'job_beat_' + name;
  const lock = await get(lockKey).catch(() => null);
  if (lock && lock.at && Date.now() - new Date(lock.at).getTime() < job.lockMin * 60000) {
    console.log('앞 차례가 아직 도는 중 — 이번 차례는 건너뜁니다 (' + lock.at + ')'); return;
  }
  await put(lockKey, { at: new Date().toISOString() });
  const root = freshCode(), res = [];
  try {
    for (const [label, args, env] of job.steps) {
      const s0 = Date.now();
      console.log('\n━━ ' + label + ' ━━');
      const r = spawnSync('node', [path.join(root, args[0]), ...args.slice(1)], { stdio: 'inherit', cwd: root, env: { ...process.env, ...(env || {}) } });
      res.push({ step: label, ok: r.status === 0, sec: Math.round((Date.now() - s0) / 1000) });
    }
  } finally {
    await put(lockKey, { at: null }).catch(() => {});
  }
  const ok = res.every((x) => x.ok);
  const prev = (await get(beatKey).catch(() => null)) || {};
  await put(beatKey, { at: new Date().toISOString(), ok, sec: Math.round((Date.now() - t0) / 1000), steps: res,
    where: 'gcloud', code: root === '/app' ? 'box' : 'main', lastOk: ok ? new Date().toISOString() : (prev.lastOk || null) }).catch(() => {});
  if (name === 'rec-night' && !ok && process.env.TELEGRAM_BOT_TOKEN) {   // 녹음 읽기 실패만 바로
    try { const { send } = require('./tglib'); await send('⚠️ 하브루타 녹음 새벽 읽기에 실패했어요.\nClaude 에게 «녹음 읽기 확인»이라고 말해 주세요.'); } catch (e) {}
  }
  if (name === 'ultra-night' && !ok && process.env.TELEGRAM_BOT_TOKEN) {   // 울트라 초안 실패만 바로
    try { const { send } = require('./tglib'); await send('⚠️ 울트라 초안 · 녹음 주제 새벽 작성에 실패했어요.\nClaude 에게 «울트라 초안 확인»이라고 말해 주세요.'); } catch (e) {}
  }
  if (name === 'planner-night' && !ok && process.env.TELEGRAM_BOT_TOKEN) {   // 새벽 채점 실패만 바로 (성공은 07:30 아침 보고서에)
    try { const { send, nightSummary } = require('./tglib'); const s = await nightSummary(); await send((ok ? '✅ 새벽 채점 끝\n' : '⚠️ 새벽 채점 — 실패한 단계 있음\n') + s.text); } catch (e) { console.log('텔레그램 보내기 실패', e.message); }
  }
  console.log('\n' + (ok ? '✅ 끝' : '❌ 실패한 단계 있음') + ' · ' + JSON.stringify(res));
  process.exit(ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
