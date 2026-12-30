/* 텔레그램 · lumen_store 공용 (runjob.js · tgbot.js) — 비밀값은 환경변수로만 받는다 */
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
async function get(k) { const r = await fetch(`${SB}/rest/v1/lumen_store?key=eq.${encodeURIComponent(k)}&select=value`, { headers: H }); const j = await r.json(); return (j[0] && j[0].value) || null; }
async function tg(m, body) { if (!TG) return { ok: false }; return (await fetch(`https://api.telegram.org/bot${TG}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })).json(); }
async function chatId() { const c = await get('telegram_chat').catch(() => null); return c && c.id; }
async function send(text) { const id = await chatId(); if (!id) return { ok: false }; return tg('sendMessage', { chat_id: id, text }); }
function today3() { const k = new Date(Date.now() + 9 * 3600e3); return Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate(), 3) - 9 * 3600e3; }
const hm = (iso) => iso ? new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ') : '-';
async function nightSummary() {
  // 오늘 03시(KST) 이후 채점된 세트 수 — GitHub·구글 어느 쪽이 했든 합친다
  const st = (await get('planner_ai_results').catch(() => null)) || { results: {} };
  const t = today3(); let n = 0;
  for (const v of Object.values(st.results || {})) if (v && v.at && new Date(v.at).getTime() >= t) n++;
  const b = await get('job_beat_planner-night').catch(() => null);
  const ran = b && b.at && new Date(b.at).getTime() >= t;
  const steps = ran ? (b.steps || []).map((s) => (s.ok ? '✅ ' : '❌ ') + s.step + ` (${s.sec}초)`).join('\n') : '구글 새벽 작업: 오늘 아직 안 돎';
  return { ok: !!(ran && b.ok), ran: !!ran, n, text: `오늘 채점 ${n}세트 (03시 이후)\n${steps}${b && b.at ? `\n마지막 실행 ${hm(b.at)}` : ''}` };
}
module.exports = { get, tg, send, chatId, nightSummary, hm, today3 };
