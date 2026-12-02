#!/usr/bin/env node
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 매쓰플랫 user-agent·로그인 줄이기 — 안 거치면 WAF_BLOCKED (2026-11-30) */
/* ═══════════════════════════════════════════════════════════════════
 * 매쓰플랫 학습지 «누구에게 배정됐나» 확인  (2026-11-30 — 해설집 배포 뒤 확인용)
 * ═══════════════════════════════════════════════════════════════════
 *
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
 *     node sync/mf_ws_assigned.js 86594659 [86306386 …]
 *
 *   → 86594659 「제목」 I2083550:INCOMPLETE, …   (학생 id : 상태)
 *
 * 반(lesson-class)마다 배정 목록을 한 번씩 읽는다 — 매쓰플랫 규칙대로 요청마다 3초 쉰다
 * (CLAUDE.md «매쓰플랫에는 한꺼번에 많이 요청하지 않는다»). 보안문자(CAPTCHA_REQUIRED)나 차단(WAF_BLOCKED)이 뜨면 바로 멈춘다.
 * 학습지를 만든 «바로 뒤»에 돌리지 말 것 — 2026-11-30 학습지 만들기 직후 로그인이 몰려 WAF_BLOCKED(403)가 떴다. 몇 분 뒤에.
 * 계정: MATHFLAT_ID / MATHFLAT_PASSWORD (환경변수만)
 */
const MF = 'https://api.mathflat.com', WEB = 'https://teacher.mathflat.com';
const GAP = 3000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let TOK = null;

async function login() {
  const r = await fetch(MF + '/v2/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: WEB, referer: WEB + '/' },
    body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await r.json().catch(() => ({}));
  if (/WAF_BLOCKED|CAPTCHA_REQUIRED/.test(String(j.code))) { console.error(`⛔ 매쓰플랫이 요청을 막았다(${j.code}) — 멈춤. 다시 시도하지 않는다(한동안 쉬거나 선생님 사이트에서 보안문자를 푼다)`); process.exit(2); }
  if (!r.ok || !j.accessToken) throw new Error(`매쓰플랫 로그인 실패 ${j.code || r.status}`); TOK = j.accessToken;
}
async function mf(p) {
  const r = await fetch(MF + p, { headers: { accept: 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', authorization: 'Bearer ' + TOK, 'x-auth-token': TOK, origin: WEB, referer: WEB + '/' } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (/CAPTCHA_REQUIRED|WAF_BLOCKED/.test(t)) { console.error('⛔ 매쓰플랫이 요청을 막았다(보안문자/차단) — 멈춤. 다시 시도하지 않는다'); process.exit(2); }
  if (!r.ok) throw new Error(`${(j && j.code) || r.status} @ ${p}`);
  return j && (j.data !== undefined ? j.data : j);
}

(async () => {
  const ids = process.argv.slice(2).map(String);
  if (!ids.length) { console.error('사용법: node sync/mf_ws_assigned.js <학습지 id> [...]'); process.exit(1); }
  await login();
  const cls = await mf('/lesson-classes'); const C = Array.isArray(cls) ? cls : (cls.content || []);
  const W = {};
  for (const c of C) {
    await sleep(GAP);
    const r = await mf(`/student-worksheet/lesson-class/${c.id || c.lessonClassId}?size=100&sort=assignDatetime,desc`);
    ((r && r.content) || []).forEach((x) => {
      const w = x.worksheet || {}; if (!ids.includes(String(w.id))) return;
      const e = W[w.id] || (W[w.id] = { title: w.title, st: {} });
      (x.assignedStudentList || []).forEach((s) => { e.st[s.studentId] = s.status; });
    });
  }
  ids.forEach((id) => {
    const e = W[id];
    console.log(id, e ? `「${e.title}」 ` + Object.entries(e.st).map(([k, v]) => `${k}:${v}`).join(', ') : '— 배정 기록 없음 (최근 100건 안에 없거나 배정 안 됨)');
  });
})().catch((e) => { console.error('오류:', e.message); process.exit(1); });
