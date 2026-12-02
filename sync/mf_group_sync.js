#!/usr/bin/env node
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 매쓰플랫 user-agent·로그인 줄이기 */
/* 🔁 매쓰플랫 반 구성 → 학원앱 (2026-12-02 원장 «매쓰플랫에서 반이름을 변경하였다 · 학원앱 업데이트하자»)
 *   NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node sync/mf_group_sync.js [--dry] [--skip 더블랙,…]
 *   ① 매쓰플랫 /lesson-classes → 반마다 /lesson-classes/{id}(studentIdList) — 요청마다 3초. 보안문자·차단이 뜨면 멈춘다(다시 시도 안 함)
 *   ② mf_students(매쓰플랫 학생 ↔ 학생 코드)로 «학생 코드 → 반» 표를 만든다. «더블랙»처럼 겹치는 묶음은 --skip(기본 더블랙)
 *   ③ 서버에 쓴다: mf_group_sync(학원앱 v19-208 이 켤 때 보고 이 기기에 적용) + or_studentdb 의 group + or_groups + lumen_group_days
 *      (학생앱·학부모앱은 서버 등록부를 바로 읽으므로 서버도 같이 고친다 · 옛 반을 든 학원앱 기기는 v19-208 을 받아야 되돌리지 않는다)
 *   수업 요일: 이미 있으면 그대로. 새 반은 이름 첫 글자 M → 월수금 · T → 화목토, 옛 이름에서 바뀐 반은 학생 다수의 옛 반 요일을 물려받는다. */
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY;
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' };
const DRY = process.argv.includes('--dry'); const si = process.argv.indexOf('--skip'); const SKIP = (si > 0 ? process.argv[si + 1] : '더블랙').split(',');
const MF = 'https://api.mathflat.com', WEB = 'https://teacher.mathflat.com', GAP = 3000; const sleep = (ms) => new Promise((r) => setTimeout(r, ms)); let TOK = null;
const stop = (c) => { console.error('⛔ 매쓰플랫이 요청을 막았다(' + c + ') — 멈춤. 다시 시도하지 않는다'); process.exit(2); };
async function login() { const r = await fetch(MF + '/v2/login', { method: 'POST', headers: { 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', origin: WEB, referer: WEB + '/' }, body: JSON.stringify({ id: process.env.MATHFLAT_ID.trim(), password: process.env.MATHFLAT_PASSWORD.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await r.json().catch(() => ({})); if (/WAF_BLOCKED|CAPTCHA_REQUIRED/.test(String(j.code))) stop(j.code); if (!r.ok || !j.accessToken) throw new Error('매쓰플랫 로그인 실패 ' + (j.code || r.status)); TOK = j.accessToken; }
async function mf(p) { const r = await fetch(MF + p, { headers: { accept: 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com', authorization: 'Bearer ' + TOK, 'x-auth-token': TOK, origin: WEB, referer: WEB + '/' } });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch (e) {} if (/CAPTCHA_REQUIRED|WAF_BLOCKED/.test(t)) stop('보안문자/차단'); if (!r.ok) throw new Error(((j && j.code) || r.status) + ' @ ' + p); return j && (j.data !== undefined ? j.data : j); }
const get = async (k) => { const r = await fetch(U + '/rest/v1/lumen_store?key=eq.' + k + '&select=value', { headers: H }); const j = await r.json(); return j[0] && j[0].value; };
const put = async (k, v) => { const r = await fetch(U + '/rest/v1/lumen_store?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H), body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) }); return r.status; };
(async () => {
  await login(); await sleep(GAP);
  const c = await mf('/lesson-classes'); const classes = (Array.isArray(c) ? c : (c.content || [])).filter((x) => SKIP.indexOf(x.name) < 0);
  const mem = {}; for (const x of classes) { await sleep(GAP); const d = await mf('/lesson-classes/' + x.id); mem[x.name] = d.studentIdList || []; }
  const mfs = await (await fetch(U + '/rest/v1/mf_students?select=mf_student_id,name,lumen_rec_code', { headers: H })).json(); const codeOf = {}; mfs.forEach((m) => { if (m.lumen_rec_code) codeOf[m.mf_student_id] = m.lumen_rec_code; });
  const byCode = {}; Object.keys(mem).forEach((g) => mem[g].forEach((id) => { if (codeOf[id]) byCode[codeOf[id]] = g; else console.log('  ⚠️ 학생 코드 없음(등록부에 없는 학생?)', id, g); }));
  const sdb = await get('or_studentdb'), oldDays = (await get('lumen_group_days')) || {}, groups = classes.map((x) => x.name).sort();
  const moved = [], from = {}; sdb.forEach((s) => { if (s.withdrawn) return; const g = byCode[s.lumen_rec_code]; if (!g) return; if (g !== s.group) { moved.push(s.name + ' ' + (s.group || '-') + '→' + g); (from[g] = from[g] || {})[s.group || ''] = ((from[g] || {})[s.group || ''] || 0) + 1; s.group = g; } });
  const days = {}; groups.forEach((g) => { let d = oldDays[g]; if (!d) { const f = Object.keys(from[g] || {}).sort((a, b) => from[g][b] - from[g][a])[0]; d = (f && oldDays[f]) || (/^T/.test(g) ? [2, 4, 6] : [1, 3, 5]); } days[g] = d; });
  const used = {}; sdb.forEach((s) => { if (!s.withdrawn && s.group) used[s.group] = 1; }); Object.keys(oldDays).forEach((g) => { if (used[g] && !days[g]) { days[g] = oldDays[g]; groups.push(g); } });
  console.log('반', groups.join(' · ')); console.log('바뀌는 학생', moved.length, moved.join(' · ')); console.log('수업 요일', JSON.stringify(days));
  if (DRY) { console.log('(--dry: 쓰지 않음)'); return; }
  const at = new Date().toISOString();
  console.log('mf_group_sync', await put('mf_group_sync', { at, byCode, groups, days }), '· 등록부', await put('or_studentdb', sdb), '· 반 목록', await put('or_groups', groups), '· 수업 요일', await put('lumen_group_days', days));
})().catch((e) => { console.error('실패', e.message); process.exit(1); });
