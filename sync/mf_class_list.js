#!/usr/bin/env node
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 매쓰플랫 user-agent·로그인 줄이기 */
/* 매쓰플랫 «반 이름 · 반별 학생» 읽기 (2026-12-02 원장 «매쓰플랫에서 반 이름을 변경하였다 · 학원앱 업데이트하자»)
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node sync/mf_class_list.js [저장할 json]
 *   읽기만 한다: 로그인 1 + /lesson-classes 1 + /students 1 (요청마다 3초). 보안문자·차단이 뜨면 바로 멈춘다(다시 시도 안 함).
 *   결과(학생 실명)는 저장소에 올리지 않는다. 계정: MATHFLAT_ID / MATHFLAT_PASSWORD (환경변수만) */
const fs = require('fs');
const MF = 'https://api.mathflat.com', WEB = 'https://teacher.mathflat.com', GAP = 3000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let TOK = null;
const stop = (c) => { console.error('⛔ 매쓰플랫이 요청을 막았다(' + c + ') — 멈춤. 다시 시도하지 않는다'); process.exit(2); };
async function login() {
  const r = await fetch(MF + '/v2/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: WEB, referer: WEB + '/' },
    body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await r.json().catch(() => ({})); if (/WAF_BLOCKED|CAPTCHA_REQUIRED/.test(String(j.code))) stop(j.code);
  if (!r.ok || !j.accessToken) throw new Error('매쓰플랫 로그인 실패 ' + (j.code || r.status)); TOK = j.accessToken;
}
async function mf(p) {
  const r = await fetch(MF + p, { headers: { accept: 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', authorization: 'Bearer ' + TOK, 'x-auth-token': TOK, origin: WEB, referer: WEB + '/' } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {}
  if (/CAPTCHA_REQUIRED|WAF_BLOCKED/.test(t)) stop('보안문자/차단');
  if (!r.ok) throw new Error(((j && j.code) || r.status) + ' @ ' + p); return j && (j.data !== undefined ? j.data : j);
}
(async () => {
  await login(); await sleep(GAP);
  const c = await mf('/lesson-classes'); const classes = Array.isArray(c) ? c : (c.content || []); await sleep(GAP);
  const s = await mf('/students?size=500'); const students = Array.isArray(s) ? s : (s.content || []);
  const out = { at: new Date().toISOString(), classes, students };
  if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(out));
  console.log('반', classes.length, '· 학생', students.length);
  console.log('반 칸', classes[0] ? Object.keys(classes[0]).join(',') : '-'); console.log('학생 칸', students[0] ? Object.keys(students[0]).join(',') : '-');
})().catch((e) => { console.error('실패', e.message); process.exit(1); });
