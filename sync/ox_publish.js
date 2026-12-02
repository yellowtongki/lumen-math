#!/usr/bin/env node
/* 🔎 개념 O/X 점검 문장 올리기 — sync/ox_sets.json → lumen_store `ox_sets`
 *   실행: node sync/ox_publish.js          (서버에 이미 켜 둔 on 값은 그대로 지킨다 · 새 묶음은 꺼진 채)
 *         node sync/ox_publish.js --on all | --on 중1,고2 | --off all     (원장 확인 뒤 켜기 — 학년 단위)
 *   학생앱은 on:true 인 자기 학년 묶음만 보여 준다. */
const fs = require('fs'), path = require('path');
const U = process.env.SUPABASE_URL, K = process.env.SUPABASE_SERVICE_KEY;
if (!U || !K) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY 필요'); process.exit(1); }
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' };
const arg = (n) => { const i = process.argv.indexOf('--' + n); return i > 0 ? process.argv[i + 1] : null; };
(async () => {
  const src = JSON.parse(fs.readFileSync(path.join(__dirname, 'ox_sets.json'), 'utf8'));
  const r = await fetch(U + '/rest/v1/lumen_store?key=eq.ox_sets&select=value', { headers: H }); const cur = ((await r.json())[0] || {}).value || { sets: [] };
  const was = {}; (cur.sets || []).forEach((s) => { was[s.id] = !!s.on; });
  const on = arg('on'), off = arg('off'); const hit = (g, a) => a === 'all' || String(a).split(',').indexOf(g) >= 0;
  const sets = src.sets.map((s) => Object.assign({}, s, { on: off && hit(s.grade, off) ? false : (on && hit(s.grade, on) ? true : !!was[s.id]) }));
  sets.forEach((s) => { if (s.items.length !== 5) throw new Error(s.id + ' 문장 5개가 아님'); s.items.forEach((x) => { if (typeof x.a !== 'boolean' || !x.s || !x.why) throw new Error(s.id + ' 모양 오류'); }); });
  const now = new Date().toISOString();
  const w = await fetch(U + '/rest/v1/lumen_store?on_conflict=key', { method: 'POST', headers: Object.assign({ Prefer: 'resolution=merge-duplicates,return=minimal' }, H), body: JSON.stringify({ key: 'ox_sets', value: { upd: now, sets }, updated_at: now }) });
  const g = {}; sets.forEach((s) => { g[s.grade] = g[s.grade] || [0, 0]; g[s.grade][0]++; if (s.on) g[s.grade][1]++; });
  console.log('ox_sets', w.status, Object.keys(g).map((k) => k + ' ' + g[k][1] + '/' + g[k][0] + ' 켜짐').join(' · '));
})().catch((e) => { console.error(e.message); process.exit(1); });
