/* 텔레그램 명령 받는 일꾼 (구글 Cloud Run 서비스 lumen-tgbot)
 * 텔레그램이 원장님 메시지를 이 주소로 보낸다(webhook). 비밀 머리표가 맞고, 원장님 채팅방에서 온 것만 듣는다.
 * 명령: /status 상태 · /grade 채점 다시 · /help 도움말   (한글 «상태» «채점» «도움»도 된다) */
const http = require('http');
const { tg, chatId, nightSummary } = require('./tglib');
const SECRET = process.env.TELEGRAM_WEBHOOK_SECRET, P = 'lumen-math-516604', R = 'asia-northeast3';
const HELP = '루멘 알림 봇 명령\n/status — 오늘 새벽 채점 결과\n/grade — 새벽 채점을 지금 한 번 더 (아직 안 된 것만)\n/help — 이 안내';

async function runJob(job) {
  const t = await (await fetch('http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token', { headers: { 'Metadata-Flavor': 'Google' } })).json();
  const r = await fetch(`https://run.googleapis.com/v2/projects/${P}/locations/${R}/jobs/${job}:run`, { method: 'POST', headers: { Authorization: 'Bearer ' + t.access_token, 'Content-Type': 'application/json' }, body: '{}' });
  return r.ok;
}
async function handle(u) {
  const m = u.message; if (!m || !m.text) return;
  const me = await chatId(); if (!me || String(m.chat.id) !== String(me)) return;   // 원장님 방만
  const t = m.text.trim().replace(/@\w+$/, '').toLowerCase(), say = (text) => tg('sendMessage', { chat_id: me, text });
  if (t === '/status' || t === '상태') { const s = await nightSummary(); return say((s.ok ? '✅ ' : s.ran ? '⚠️ ' : '⏳ ') + s.text); }
  if (t === '/grade' || t === '채점') { const ok = await runJob('lumen-planner-night'); return say(ok ? '▶ 새벽 채점을 시작했어요. 끝나면 결과를 보내 드릴게요(1~5분).' : '❌ 시작하지 못했어요. Claude 에게 알려 주세요.'); }
  return say(HELP);
}
http.createServer((req, res) => {
  if (req.method !== 'POST' || req.headers['x-telegram-bot-api-secret-token'] !== SECRET) { res.writeHead(404); return res.end(); }
  let b = ''; req.on('data', (c) => (b += c));
  req.on('end', async () => { try { await handle(JSON.parse(b)); } catch (e) { console.error(e); } res.writeHead(200); res.end('ok'); });
}).listen(process.env.PORT || 8080, () => console.log('tgbot 준비'));
