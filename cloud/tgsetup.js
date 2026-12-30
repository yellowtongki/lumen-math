/* 한 번만: 텔레그램에 일꾼 주소(webhook)와 명령 메뉴를 등록한다.  node cloud/tgsetup.js <서비스 주소> */
const { tg } = require('./tglib');
(async () => {
  const url = process.argv[2]; if (!url) { console.error('주소가 필요합니다'); process.exit(2); }
  const a = await tg('setWebhook', { url, secret_token: process.env.TELEGRAM_WEBHOOK_SECRET, allowed_updates: ['message'] });
  const b = await tg('setMyCommands', { commands: [{ command: 'status', description: '오늘 새벽 채점 결과' }, { command: 'grade', description: '새벽 채점 지금 한 번 더' }, { command: 'help', description: '도움말' }] });
  console.log('webhook', a.ok, a.description || '', '· 명령 메뉴', b.ok);
  process.exit(a.ok && b.ok ? 0 : 1);
})();
