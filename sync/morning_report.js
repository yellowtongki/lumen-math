#!/usr/bin/env node
/* 📋 아침 일일보고서 → 텔레그램 (구글 작업 lumen-digest · 매일 07:30 KST) — 2026-12-05 원장 «잘 된 일은 아침에 한 번, 문제만 바로»
 *   «어제»(한국시간) 기준:
 *   💡 아하노트 도착(학생별) · 아직 안 본 것   📤 매쓰플랫 채점 반영 문항   📒 새벽 플래너 채점(오늘 새벽 결과)
 *   📚 숙제 4단계 미완(어제 수업 반 · 등록부 lumen_hw[어제] 가 없거나 100 아닌 것)   🎙 하브루타 녹음 제출
 *   📉 3일 넘게 매쓰플랫 채점 기록 없는 학생   🔥 플래너 연속 기록이 끊긴 학생(3일 이상이던 것)
 *   node sync/morning_report.js [--date YYYY-MM-DD(=어제)] [--print]
 * Supabase 만 읽는다(매쓰플랫 접속 없음). 학생 실명은 텔레그램(원장님 방)에만 — 저장소·로그에 남기지 않는다(--print 제외). */
const STK = require('./streak_core.js');
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
const PRINT = process.argv.includes('--print');
if (!SB || !KEY || (!TG && !PRINT)) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN 가 필요합니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const q = (path, extra) => fetch(`${SB}/rest/v1/${path}`, { headers: { ...H, ...(extra || {}) } });
const js = async (path) => { const r = await q(path); return r.ok ? r.json() : []; };
const kv = async (k) => { const j = await js(`lumen_store?key=eq.${encodeURIComponent(k)}&select=value`); return (j[0] && j[0].value) || null; };
const kvMany = async (keys) => { const o = {}; for (let i = 0; i < keys.length; i += 40) (await js(`lumen_store?select=key,value&key=in.(${keys.slice(i, i + 40).map(encodeURIComponent).join(',')})`)).forEach((x) => (o[x.key] = x.value)); return o; };
const put = (k, v) => fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) });
const names = (arr, max = 12) => arr.length <= max ? arr.join(', ') : arr.slice(0, max).join(', ') + ` 외 ${arr.length - max}명`;

(async () => {
  const ai = process.argv.indexOf('--date');
  const todayK = STK.todayK(), y8 = ai > 0 ? process.argv[ai + 1].replace(/-/g, '') : STK.addDay(todayK, -1);
  const day = `${y8.slice(0, 4)}-${y8.slice(4, 6)}-${y8.slice(6, 8)}`;
  const t0 = new Date(day + 'T00:00:00+09:00').toISOString(), t1 = new Date(Date.parse(t0) + 24 * 3600e3).toISOString();
  const db = (await kv('or_studentdb')) || [];
  const S = (Array.isArray(db) ? db : ((db && db.students) || Object.values(db || {}))).filter((s) => s && s.lumen_rec_code && !s.withdrawn && s.name);
  const nm = {}; S.forEach((s) => (nm[String(s.lumen_rec_code)] = s.name));
  const L = [`📋 ${day.slice(5).replace('-', '/')}(${'일월화수목금토'[STK.dow(y8)]}) 일일보고서`];

  // 💡 아하노트
  const aha = await js(`aha_notes?select=student_name,student_code&created_at=gte.${t0}&created_at=lt.${t1}&limit=2000`);
  const by = {}; aha.forEach((n) => { const k = n.student_name || nm[n.student_code] || n.student_code; by[k] = (by[k] || 0) + 1; });
  const r2 = await q('aha_notes?select=id&status=eq.pending&limit=1', { Prefer: 'count=exact' });
  const pending = Number(((r2.headers.get('content-range') || '').split('/')[1]) || 0);
  L.push('', `💡 아하노트 ${aha.length}개 (${Object.keys(by).length}명) · 아직 안 본 것 ${pending}개`);
  if (aha.length) L.push('   ' + Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));

  // 📤 매쓰플랫 채점 반영
  let mf = 0; const mfBy = [];
  for (const x of await js('lumen_store?key=like.hw_synced_*&select=key,value')) {
    const n = ((x.value && x.value.items) || []).filter((it) => it.syncedAt >= t0 && it.syncedAt < t1).length;
    if (n) { mf += n; mfBy.push(`${nm[x.key.slice(10)] || x.key.slice(10)} ${n}`); }
  }
  L.push(`📤 학생앱 → 매쓰플랫 채점 반영 ${mf}문항 (${mfBy.length}명)`);
  if (mfBy.length) L.push('   ' + mfBy.join(', '));

  // 📒 새벽 플래너 채점 (오늘 새벽 결과)
  const tn = new Date(`${todayK.slice(0, 4)}-${todayK.slice(4, 6)}-${todayK.slice(6, 8)}T03:00:00+09:00`).toISOString();
  const pr = (await kv('planner_ai_results')) || { results: {} };
  const pn = Object.values(pr.results || {}).filter((v) => v && v.at >= tn).length;
  const beat = await kv('job_beat_planner-night');
  const ok = beat && beat.at >= tn && beat.ok;
  L.push(`📒 오늘 새벽 플래너 채점 ${pn}세트 ${ok ? '✅' : '⚠️ (구글 작업 결과 확인 필요)'}`);

  // ✍️ 울트라 초안 — 어제 날짜로 써 둔 학생 수 (오늘 새벽 작성분)
  const ud = (await kv('ultra_drafts')) || {}; const uday = (ud.byDate || {})[day.replace(/-/g, '.')];   // 날짜 칸은 «2026.12.07» 모양
  const un = uday && uday.items ? Object.keys(uday.items).length : 0;
  const ub = await kv('job_beat_ultra-night'); const uok = ub && ub.at >= tn && ub.ok;
  L.push(`✍️ 울트라 초안 ${un}명 (어제 수업분) ${uok ? '✅' : '⚠️ (새벽 작성 결과 확인 필요)'}`);

  // 📚 숙제 4단계 미완 — 어제가 수업일인 반만
  const dw = STK.dow(y8), hwMiss = [], hwNone = [];
  S.filter((s) => STK.classDays(s.group).includes(dw)).forEach((s) => {
    const v = (s.lumen_hw || {})[day];
    if (!v) hwNone.push(s.name);
    else if (!(v.p >= 100 && v.c >= 100 && v.w >= 100)) hwMiss.push(`${s.name}(풀이${v.p}·채점${v.c}·오답${v.w})`);
  });
  if (hwMiss.length + hwNone.length) {
    L.push('', `📚 숙제 4단계 미완 ${hwMiss.length}명${hwNone.length ? ` · 확정 안 됨 ${hwNone.length}명` : ''}`);
    if (hwMiss.length) L.push('   ' + names(hwMiss, 10));
    if (hwNone.length) L.push('   확정 안 됨: ' + names(hwNone));
  } else if (S.some((s) => STK.classDays(s.group).includes(dw))) L.push('', '📚 숙제 4단계 — 어제 수업 학생 모두 완료');

  // 🎙 녹음
  const sub = await kvMany(S.map((s) => 'submissions_' + s.lumen_rec_code));
  const recY = [], recN = [];
  S.forEach((s) => { const d = STK.recDays(Array.isArray(sub['submissions_' + s.lumen_rec_code]) ? sub['submissions_' + s.lumen_rec_code] : []); (d[y8] ? recY : recN).push(s.name); });
  L.push(`🎙 하브루타 녹음 ${recY.length}/${S.length}명 제출`);

  // 📉 3일 넘게 매쓰플랫 채점 기록 없음 (mf_students 이름으로 짝)
  const since = new Date(Date.now() - 3 * 24 * 3600e3).toISOString(), seen = new Set();
  for (let off = 0; off < 50000; off += 1000) {
    const rows = await js(`mf_answer_records?select=mf_student_id&score_datetime=gte.${since}&order=score_datetime.asc&limit=1000&offset=${off}`);
    rows.forEach((r) => seen.add(String(r.mf_student_id))); if (rows.length < 1000) break;
  }
  const mfs = await js('mf_students?select=mf_student_id,name&limit=2000');
  const idByName = {}; mfs.forEach((m) => { if (m.name) idByName[m.name] = String(m.mf_student_id); });
  const quiet = S.filter((s) => idByName[s.name] && !seen.has(idByName[s.name])).map((s) => s.name);
  L.push('', `📉 3일 넘게 매쓰플랫 채점 기록 없음 ${quiet.length}명`);
  if (quiet.length) L.push('   ' + names(quiet));

  // 🔥 플래너 연속 끊김 — streak_board 를 어제 보고 때 것과 비교
  const board = await kv('streak_board'), st = (await kv('tg_report_state')) || {};
  const now = {}; ((board && board.list) || []).forEach((x) => (now[x.c] = x.pl));
  if (st.pl) {
    const broke = Object.keys(st.pl).filter((c) => st.pl[c] >= 3 && (now[c] || 0) === 0 && nm[c]).map((c) => `${nm[c]}(${st.pl[c]}일)`);
    L.push(`🔥 플래너 연속 끊김 ${broke.length}명${broke.length ? ' — ' + names(broke) : ''}`);
  } else L.push('🔥 플래너 연속 끊김 — 내일부터 비교(오늘 첫 기록)');

  const text = L.join('\n');
  if (PRINT) { console.log(text); return; }
  await put('tg_report_state', { at: new Date().toISOString(), pl: now });
  const c = await kv('telegram_chat'); if (!c || !c.id) { console.error('채팅 ID 없음'); process.exit(1); }
  const s = await (await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: c.id, text }) })).json();
  console.log(s.ok ? '보냄' : '보내기 실패 ' + JSON.stringify(s)); process.exit(s.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
