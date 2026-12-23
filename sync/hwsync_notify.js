#!/usr/bin/env node
/* 학생앱 채점 → 매쓰플랫 반영 결과를 텔레그램으로 (구글 작업 lumen-hwsync-notify · 15분마다)
 *  ① collect_request_worker.js 가 반영할 때마다 lumen_store 'hw_sync_report' 에 결과를 적는다
 *  ② 이 스크립트는 지난번 알린 뒤 새 결과가 있으면 «누구 몇 문항 성공 · 실패»를 보낸다
 *  ④ 매쓰플랫 차단(mf_login_guard.blockedAt 새로 생김) → 🚨 바로
 *  ⑤ 네이버 예약 로그인 쿠키 만료(naver_bookings_status) → 📅 바로 · 고칠 때까지 하루 한 번 · 다시 되면 ✅
 *  ③ 대기열(hw_sync_<코드>)에 3시간 넘게 못 넘어간 채점이 있으면 ⚠️ (같은 경고는 6시간에 한 번)
 * 매쓰플랫에는 접속하지 않는다(Supabase 만 읽는다). 비밀값: SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN */
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
if (!SB || !KEY || !TG) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN 가 필요합니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const rows = async (q) => { const r = await fetch(`${SB}/rest/v1/lumen_store?${q}`, { headers: H }); return r.ok ? r.json() : []; };
const get = async (k) => { const j = await rows(`key=eq.${encodeURIComponent(k)}&select=value`); return (j[0] && j[0].value) || null; };
const put = (k, v) => fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) });
const hm = (iso) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(11, 16);

async function send(text) {
  const c = await get('telegram_chat'); if (!c || !c.id) { console.log('채팅 ID 없음'); return false; }
  const r = await (await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: c.id, text }) })).json();
  return r.ok;
}

(async () => {
  const db = (await get('or_studentdb')) || [];
  const L = Array.isArray(db) ? db : ((db && db.students) || Object.values(db || {}));
  const name = {}; L.forEach((s) => { if (s && s.lumen_rec_code) name[String(s.lumen_rec_code)] = s.name || s.lumen_rec_code; });
  const nm = (c) => name[c] || c;
  const st = (await get('tg_hwsync_state')) || {};
  const msgs = [];

  // ② 새 반영 결과
  const rep = await get('hw_sync_report');
  if (rep && rep.at && rep.at !== st.lastReport) {
    const per = Object.entries(rep.per || {});
    if (rep.fail) {   // 2026-12-05 원장: 성공은 아침 보고서에서, 실패만 바로
      const lines = per.filter(([, v]) => v.ok || v.fail).map(([c, v]) => `· ${nm(c)} ${v.ok}문항${v.fail ? ` (실패 ${v.fail})` : ''}`);
      msgs.push(`${rep.fail ? '⚠️' : '📤'} 매쓰플랫 채점 반영 ${hm(rep.at)}\n성공 ${rep.ok}문항${rep.wsOk ? ` (학습지 ${rep.wsOk})` : ''}${rep.fail ? ` · 실패 ${rep.fail} — 다음 차례에 다시 보냄` : ''}\n${lines.join('\n')}`);
    }
    st.lastReport = rep.at;
  }

  // ③ 오래 못 넘어간 채점
  const q = (await rows('key=like.hw_sync_*&select=key,value')).filter((x) => /^hw_sync_[^_]+$/.test(x.key));
  const now = Date.now(), stuck = [];
  for (const x of q) {
    const items = (x.value && x.value.items) || []; if (!items.length) continue;
    const old = items.map((it) => Date.parse(it.at || '')).filter((t) => t > 0).sort((a, b) => a - b)[0];
    if (old && now - old > 3 * 3600e3) stuck.push(`· ${nm(x.key.slice(8))} ${items.length}문항 (가장 오래된 것 ${Math.round((now - old) / 3600e3)}시간 전)`);
  }
  if (stuck.length && (!st.lastStuck || now - Date.parse(st.lastStuck) > 6 * 3600e3)) {
    msgs.push(`⚠️ 매쓰플랫으로 3시간 넘게 못 넘어간 채점이 있어요\n${stuck.join('\n')}\nClaude 에게 «매쓰플랫 채점 반영 확인»이라고 말해 주세요.`);
    st.lastStuck = new Date().toISOString();
  }

  // ④ 매쓰플랫이 막았을 때(보안문자 · 403 · 429 · WAF) — 같은 차단은 한 번만 (lumen_store 'mf_login_guard')
  const g = await get('mf_login_guard');
  if (g && g.blockedAt && g.blockedAt !== st.lastBlock && g.blockedUntil && Date.parse(g.blockedUntil) > now) {
    const cap = /CAPTCHA/.test(g.reason || '');
    msgs.push(`🚨 매쓰플랫이 우리 프로그램을 막았어요 (${g.reason || '차단'} · ${hm(g.blockedAt)})\n수집·채점 반영이 ${hm(g.blockedUntil)}까지 멈춥니다(다시 두드리지 않음).${cap ? '\n→ 매쓰플랫 선생님 사이트에 접속해 보안문자를 풀어 주세요.' : ''}\nClaude 에게 «매쓰플랫 차단 확인»이라고 말해 주세요.`);
    st.lastBlock = g.blockedAt;
  }

  // ⑤ 네이버 예약 로그인 쿠키 만료 · 수집 끊김 (2026-12-23 원장) — 규칙은 sync/naver_cookie_alert.js
  try { const nm5 = require('./naver_cookie_alert.js').naverCheck(await get('naver_bookings_status'), st, now); if (nm5) msgs.push(nm5); }
  catch (e) { console.log('네이버 예약 확인 실패', (e && e.message) || e); }

  for (const m of msgs) console.log((await send(m)) ? '보냄' : '보내기 실패', '\n' + m.split('\n')[0]);
  if (!msgs.length) console.log('새 소식 없음');
  await put('tg_hwsync_state', st);
})().catch((e) => { console.error(e); process.exit(1); });
