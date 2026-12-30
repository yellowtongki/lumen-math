#!/usr/bin/env node
/* 정시 작업 감시 → 텔레그램 알림 (구글 Cloud Run 작업 lumen-watch · 매일 06:30 KST)
 *   node sync/job_watch.js           오늘 새벽 작업이 돌았는지 보고, 안 됐으면 알림
 *   node sync/job_watch.js --test    시험 메시지 한 번
 * 보는 것: lumen_store 'job_beat_planner-night' (cloud/runjob.js 가 적는다) — 오늘 03시 이후 · ok
 * 비밀값: SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN (구글 Secret Manager)
 * 채팅 ID: TELEGRAM_CHAT_ID 가 없으면 봇의 최근 대화(getUpdates)에서 찾아 lumen_store 'telegram_chat' 에 적어 둔다. */
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
if (!SB || !KEY || !TG) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN 가 필요합니다'); process.exit(2); }
const H = { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' };
const get = async (k) => { const r = await fetch(`${SB}/rest/v1/lumen_store?key=eq.${encodeURIComponent(k)}&select=value`, { headers: H }); const j = await r.json(); return (j[0] && j[0].value) || null; };
const put = (k, v) => fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...H, Prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) });
const tg = async (m, body) => (await fetch(`https://api.telegram.org/bot${TG}/${m}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })).json();

async function chatId() {
  if (process.env.TELEGRAM_CHAT_ID) return process.env.TELEGRAM_CHAT_ID;
  const saved = await get('telegram_chat').catch(() => null);
  if (saved && saved.id) return saved.id;
  const u = await tg('getUpdates', {});
  const c = (u.result || []).map((x) => (x.message || x.my_chat_member || {}).chat).filter((c) => c && c.type === 'private').pop();
  if (!c) { console.log('봇이 받은 대화 ' + (u.result || []).length + '건 · ok=' + u.ok + (u.description ? ' · ' + u.description : '')); return null; }
  await put('telegram_chat', { id: c.id, at: new Date().toISOString() });
  return c.id;
}

/* 🎓 학교성적 백업 — 감시와 함께 매일 한 번 (2026-12-13). 실패해도 감시는 그대로 돈다 */
if (!process.argv.includes('--test')) { try { require('child_process').spawnSync('node', [require('path').join(__dirname, 'school_scores_backup.js')], { stdio: 'inherit', timeout: 60000 }); } catch (e) { console.log('학교성적 백업 못 돌림: ' + e.message); } }

(async () => {
  const id = await chatId();
  if (!id) { console.error('채팅 ID 를 못 찾았습니다 — 텔레그램에서 봇 대화방을 열고 «시작»을 눌러 주세요'); process.exit(1); }
  let text;
  if (process.argv.includes('--test')) text = '✅ 루멘 알림 시험 — 새벽 작업이 안 돌면 이 봇이 알려 드립니다.';
  else {
    const kst = new Date(Date.now() + 9 * 3600e3), today3 = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate(), 3) - 9 * 3600e3;
    const b = await get('job_beat_planner-night').catch(() => null);
    const ran = b && b.at && new Date(b.at).getTime() >= today3;
    if (ran && b.ok) { console.log('새벽 채점 정상 — 알림 없음'); return; }
    text = ran ? `⚠️ 새벽 플래너 채점에 실패한 단계가 있습니다.\n${(b.steps || []).map((s) => (s.ok ? '✅ ' : '❌ ') + s.step).join('\n')}\nClaude 에게 «구글 클라우드 새벽 채점 확인»이라고 말해 주세요.`
               : `⚠️ 오늘 새벽 플래너 채점이 구글 클라우드에서 돌지 않았습니다.${b && b.at ? `\n마지막 실행: ${b.at}` : ''}\nClaude 에게 «구글 클라우드 새벽 채점 확인»이라고 말해 주세요.`;
  }
  const r = await tg('sendMessage', { chat_id: id, text });
  console.log(r.ok ? '보냄' : '보내기 실패: ' + JSON.stringify(r));
  process.exit(r.ok ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
