#!/usr/bin/env node
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 매쓰플랫 user-agent·로그인 줄이기 — 안 거치면 WAF_BLOCKED */
/* ═══════════════════════════════════════════════════════════════════
 * 매쓰플랫 «이미 있는 학습지»를 학생에게 배정  (2026-12-02 — 김래아 ⑤~⑨·범박중 ④)
 * ═══════════════════════════════════════════════════════════════════
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt \
 *     node sync/mf_assign.js 김래아 86866503 86866393 …
 *
 * 매쓰플랫 화면의 「학습지 출제」와 같은 주소: POST /student-worksheet {studentIdList, worksheetIdList}
 * (선생님 사이트 StudentWorksheet 코드에서 찾음). 한 번 부르면 여러 학습지를 한꺼번에 배정한다.
 * 학생 이름은 매쓰플랫에 등록된 이름과 똑같이. 같은 이름이 둘이면 멈춘다.
 * 확인은 몇 분 뒤 node sync/mf_ws_assigned.js <학습지…> (로그인을 몰아서 하지 말 것 — CLAUDE.md)
 * 계정: MATHFLAT_ID / MATHFLAT_PASSWORD (환경변수만)
 */
const API = 'https://api.mathflat.com', BASE = 'https://teacher.mathflat.com';
(async () => {
  const [name, ...ws] = process.argv.slice(2);
  if (!name || !ws.length) throw new Error('쓰는 법: node sync/mf_assign.js <학생 이름> <학습지 id> …');
  const r = await fetch(`${API}/v2/login`, { method: 'POST',
    headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: BASE, referer: BASE + '/' },
    body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await r.json();
  if (!j.accessToken) throw new Error(`매쓰플랫 로그인 실패 ${j.code || r.status} — WAF_BLOCKED·CAPTCHA 면 다시 시도하지 말 것`);
  const H = { 'content-type': 'application/json', accept: 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com',
    authorization: 'Bearer ' + j.accessToken, 'x-auth-token': j.accessToken, origin: BASE, referer: BASE + '/' };
  const st = await (await fetch(`${API}/students?size=500`, { headers: H })).json();
  const hit = (((st.data && (st.data.content || st.data)) || [])).filter((s) => s.status === 'ACTIVE' && s.name === name);
  if (hit.length !== 1) throw new Error(`매쓰플랫 학생 「${name}」 ${hit.length ? '이 여러 명' : '없음'}`);
  await new Promise((ok) => setTimeout(ok, 3000));
  const x = await fetch(`${API}/student-worksheet`, { method: 'POST', headers: H, body: JSON.stringify({ studentIdList: [hit[0].id], worksheetIdList: ws.map(Number) }) });
  const t = await x.text();
  if (!x.ok) throw new Error(`배정 실패 ${x.status} ${t.slice(0, 200)}`);
  const list = ((JSON.parse(t).data || {}).assignList) || [];
  console.log(`✅ ${name}(${hit[0].id}) 에게 학습지 ${ws.length}장 배정 · 배정 기록 ${list.length}건`);
})().catch((e) => { console.error('오류:', e.message); process.exit(1); });
