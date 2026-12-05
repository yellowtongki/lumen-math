#!/usr/bin/env node
/* 하루 요약 → 텔레그램 (구글 작업 lumen-digest · 매일 23:10 KST)
 *   오늘(한국시간 0시~지금) 아하노트 도착 수(학생별) · 아직 안 본 아하노트 · 매쓰플랫 채점 반영 문항 수 · 플래너 채점 세트
 *   node sync/daily_digest.js [--date YYYY-MM-DD] [--print]   (--print 는 보내지 않고 화면에만)
 * Supabase 만 읽는다. 비밀값: SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN */
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
const PRINT = process.argv.includes('--print');
if (!SB || !KEY || (!TG && !PRINT)) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN 가 필요합니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const q = async (path, extra) => { const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { ...H, ...(extra || {}) } }); return r; };
const kv = async (k) => { const r = await q(`lumen_store?key=eq.${encodeURIComponent(k)}&select=value`); const j = r.ok ? await r.json() : []; return (j[0] && j[0].value) || null; };

(async () => {
  const ai = process.argv.indexOf('--date');
  const day = ai > 0 ? process.argv[ai + 1] : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
  const t0 = new Date(day + 'T00:00:00+09:00').toISOString(), t1 = new Date(Date.parse(t0) + 24 * 3600e3).toISOString();
  const L = [];

  // 아하노트 — 오늘 도착(학생별) · 아직 안 본 것(pending) 전체
  const r1 = await q(`aha_notes?select=student_name,student_code,status&created_at=gte.${t0}&created_at=lt.${t1}&limit=2000`);
  const today = r1.ok ? await r1.json() : [];
  const by = {}; today.forEach((n) => { const k = n.student_name || n.student_code; by[k] = (by[k] || 0) + 1; });
  const r2 = await q('aha_notes?select=id&status=eq.pending&limit=1', { Prefer: 'count=exact' });
  const pending = Number(((r2.headers.get('content-range') || '').split('/')[1]) || 0);
  L.push(`💡 아하노트 ${today.length}개 도착 (${Object.keys(by).length}명) · 아직 안 본 것 ${pending}개`);
  Object.entries(by).sort((a, b) => b[1] - a[1]).forEach(([k, n]) => L.push(`· ${k} ${n}`));

  // 매쓰플랫 채점 반영 — hw_synced_<코드> 이력의 syncedAt 이 오늘인 문항
  const r3 = await q('lumen_store?key=like.hw_synced_*&select=key,value');
  let mf = 0, mfN = 0;
  for (const x of (r3.ok ? await r3.json() : [])) {
    const n = ((x.value && x.value.items) || []).filter((it) => it.syncedAt >= t0 && it.syncedAt < t1).length;
    if (n) { mf += n; mfN++; }
  }
  L.push(`📤 매쓰플랫 채점 반영 ${mf}문항 (${mfN}명)`);

  // 플래너 AI 채점 — planner_ai_results 중 오늘 채점된 세트
  const pr = (await kv('planner_ai_results')) || { results: {} };
  const pn = Object.values(pr.results || {}).filter((v) => v && v.at >= t0 && v.at < t1).length;
  L.push(`📒 플래너 새벽 채점 ${pn}세트`);

  const text = `🌙 ${day.slice(5).replace('-', '/')} 하루 요약\n` + L.join('\n');
  if (PRINT) { console.log(text); return; }
  const c = await kv('telegram_chat'); if (!c || !c.id) { console.error('채팅 ID 없음'); process.exit(1); }
  const s = await (await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: c.id, text }) })).json();
  console.log(s.ok ? '보냄' : '보내기 실패 ' + JSON.stringify(s)); process.exit(s.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
