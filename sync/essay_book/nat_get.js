// 학습지 보고서(역량·등수)에서 전국 평균·등수 읽기 — 학생 기록 주소만 · 로그인 1번 · 요청마다 4초
// 쓰기: MF_ANSWERS_ONLY=1 node sync/essay_book/nat_get.js <swId> [...]  → {swId:{nat:{avg,rank,n},acad}}  (403·429 면 멈춘다 · 계정은 환경변수만)
try { require('../mf_login_guard.js'); } catch (e) { console.error('안전장치를 못 읽음', e.message); process.exit(1); }
const pdfParse = require('pdf-parse');
const MF = 'https://api.mathflat.com', WEB = 'https://teacher.mathflat.com'; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let TOK;
const HD = () => ({ accept: '*/*', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', authorization: 'Bearer ' + TOK, 'x-auth-token': TOK, origin: WEB, referer: WEB + '/' });
(async () => {
  const r = await fetch(MF + '/v2/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: WEB, referer: WEB + '/' }, body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await r.json().catch(() => ({})); if (!r.ok || !(j.accessToken || (j.data && j.data.accessToken))) { console.error('로그인 안 됨', r.status, j.code || ''); process.exit(2); }
  TOK = j.accessToken || j.data.accessToken; const out = {};
  for (const sw of process.argv.slice(2)) {
    await sleep(4000);
    const p = await fetch(MF + '/report/worksheet/download?studentWorksheetId=' + sw + '&reportRankOptions=NATION&reportRankOptions=ACADEMY', { headers: HD() });
    if (p.status === 403 || p.status === 429) { console.error('⛔ 막힘', p.status, '— 멈춤'); break; }
    if (!p.ok) { out[sw] = { err: p.status }; continue; }
    const t = ((await pdfParse(Buffer.from(await p.arrayBuffer()))).text || '').replace(/[\s\u0000-\u001f]+/g, '');
    const n = t.match(/전국전체평균([\d.]+)점등수(\d+)등\/(\d+)명/), a = t.match(/학원전체평균([\d.]+)점등수(\d+)등\/(\d+)명/);
    out[sw] = { nat: n ? { avg: +n[1], rank: +n[2], n: +n[3] } : null, acad: a ? { avg: +a[1], rank: +a[2], n: +a[3] } : null };
  }
  console.log(JSON.stringify(out));
})().catch((e) => { console.error('오류', e.message); process.exit(3); });
