#!/usr/bin/env node
/* 📗 교재 천천히 받기(mf_book_slow) 진행 상황 → 텔레그램 (2026-12-08 원장 「결과를 텔레그램 알림으로 12시간 간격으로」)
 *   맥미니 launchd kr.lumen.mf-book-slow-report 가 하루 두 번(09:00 · 21:00) 부른다. 서버(mf_bookslow_state)만 읽는다 — 매쓰플랫 접속 없음.
 *   열쇠: sync/.env.local 의 SUPABASE_URL · SUPABASE_SERVICE_KEY · TELEGRAM_BOT_TOKEN. 받는 방은 서버의 telegram_chat(아침 보고서와 같은 방).
 *   node sync/mf_book_slow_report.js [--print]   (--print 는 보내지 않고 글만 찍는다)
 *   node sync/mf_book_slow_report.js --note "덧붙일 글"
 *   node sync/mf_book_slow_report.js --stop      (받기가 멈췄을 때 mf_book_slow.js 가 부른다 — 바로 알림) */
const fs = require('fs'), path = require('path');
try { fs.readFileSync(path.join(__dirname, '.env.local'), 'utf8').split(/\r?\n/).forEach((l) => { const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/); if (m && m[2] && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2'); }); } catch (e) {}
const SB = (process.env.SUPABASE_URL || '').replace(/\/$/, ''), KEY = process.env.SUPABASE_SERVICE_KEY, TG = process.env.TELEGRAM_BOT_TOKEN;
const PRINT = process.argv.includes('--print'), STOP = process.argv.includes('--stop');
const TOTAL_PAGES = 7156;   /* 40권의 쪽 수(2026-12-08 정답사전 기준) */
const BOOKS = JSON.parse(fs.readFileSync(path.join(__dirname, 'mf_book_slow_list.json'), 'utf8'));
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}] [보고]`, ...a);
const H = { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json' };
const kv = async (k) => { const r = await fetch(`${SB}/rest/v1/lumen_store?key=eq.${encodeURIComponent(k)}&select=value`, { headers: H }); const j = r.ok ? await r.json() : []; let v = j[0] ? j[0].value : null; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) {} } return v; };
const put = (k, v) => fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...H, prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) });
const kst = (iso) => iso ? new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(5, 16).replace('T', ' ').replace('-', '/') : '-';

(async () => {
  if (!SB || !KEY) { log('SUPABASE_URL · SUPABASE_SERVICE_KEY 가 없다 — 끝'); return; }
  const st = (await kv('mf_bookslow_state')) || {}, prev = (await kv('mf_bookslow_report')) || {};
  const fetched = st.fetched || 0, done = (st.doneBooks || []).length, since = fetched - (prev.fetched || 0);
  const idle = st.lastFetchAt ? Math.round((Date.now() - Date.parse(st.lastFetchAt)) / 60000) : null;
  const L = [STOP ? '⛔ 교재 천천히 받기가 멈췄습니다' : '📗 교재 천천히 받기'];
  if (st.stop) L.push(`⛔ 매쓰플랫이 막아 멈춤: ${st.stop.code} (${kst(st.stop.at)})`, '다시 두드리지 않습니다. 확인 뒤 --resume 으로 풉니다.');
  L.push(`받은 쪽 ${fetched.toLocaleString()} / ${TOTAL_PAGES.toLocaleString()} (${Math.round(fetched / TOTAL_PAGES * 100)}%)`);
  L.push(`끝난 교재 ${done} / ${BOOKS.length}권` + (st.cur && st.cur.title ? ` · 지금: ${st.cur.title}` : ''));
  if (!STOP) L.push(`지난 알림 뒤 ${since.toLocaleString()}쪽 · 묶음 ${(st.runs || 0) - (prev.runs || 0)}번`);
  L.push(`마지막 받은 때 ${kst(st.lastFetchAt)}` + (st.nextAt && !st.stop ? ` · 다음 ${kst(st.nextAt)} 뒤` : ''));
  if (!st.stop && done < BOOKS.length) {
    if (idle === null) L.push('⚠️ 아직 한 번도 받지 못했습니다(열쇠 파일·맥 예약 확인).');
    else if (idle > 150) L.push(`⚠️ ${Math.round(idle / 60)}시간째 새로 받은 것이 없습니다(맥이 잠들었거나 로그인이 안 됨).`);
    else {
      /* 남은 날: 지난 알림 뒤 실제 속도(6시간 넘게 쟀을 때) — 아니면 계획 속도(하루 1,700쪽 — 12/9 올림) */
      const hrs = prev.at ? (Date.now() - Date.parse(prev.at)) / 3600e3 : 0;
      const perDay = (since > 0 && hrs >= 6) ? since / hrs * 24 : 1700;
      const firstLeftH = st.startedAt ? Math.max(0, 24 - (Date.now() - Date.parse(st.startedAt)) / 3600e3) : 24;
      const days = (TOTAL_PAGES - fetched) / perDay;
      const end = new Date(Date.now() + days * 86400e3 + 9 * 3600e3);
      L.push(`남은 쪽 ${(TOTAL_PAGES - fetched).toLocaleString()} · 예상 종료 ${end.getUTCMonth() + 1}/${end.getUTCDate()}쯤 (${hrs >= 6 ? '실제 속도' : '계획 속도'} 하루 ${Math.round(perDay)}쪽)`);
    }
  }
  if (done >= BOOKS.length) L.push('✅ 40권을 모두 받았습니다. 맥 예약을 꺼도 됩니다.');
  /* 🔔 거절 알림 (2026-12-10 원장 「거절 알림 넣고」) — 안전장치(mf_login_guard)가 매쓰플랫에 보내지 않고 돌려보낸 요청을 지난 알림 뒤 것만 묶어 적는다 */
  if (!STOP) {
    const rj = (((await kv('mf_guard_rejects')) || {}).items || []).filter((x) => !prev.at || Date.parse(x.at) > Date.parse(prev.at));
    if (rj.length) {
      const by = {}; rj.forEach((x) => { const k = x.src + ' · ' + (x.code === 'MF_CONTENT_BLOCKED' ? '허락 안 된 주소' : (x.why || x.code)); (by[k] = by[k] || { n: 0, last: x.at }).n++; });
      L.push('', `🔕 안전장치가 돌려보낸 요청 ${rj.length}건 (매쓰플랫이 막은 것이 아니라 우리 쪽에서 안 보낸 것)`);
      Object.keys(by).slice(0, 6).forEach((k) => L.push(`· ${k} ×${by[k].n} (마지막 ${kst(by[k].last)})`));
    }
  }
  const ni = process.argv.indexOf('--note'); if (ni > 0 && process.argv[ni + 1]) L.push('', process.argv[ni + 1]);
  const text = L.join('\n');
  if (PRINT) { console.log(text); return; }
  if (!TG) { log('TELEGRAM_BOT_TOKEN 이 없어 보내지 않음(sync/.env.local)'); return; }
  const chat = process.env.TELEGRAM_CHAT_ID || ((await kv('telegram_chat')) || {}).id;
  if (!chat) { log('채팅 ID 없음(telegram_chat)'); return; }
  const r = await (await fetch(`https://api.telegram.org/bot${TG}/sendMessage`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat_id: chat, text }) })).json().catch(() => ({}));
  log(r.ok ? '보냄' : '보내기 실패: ' + (r.description || ''));
  if (r.ok && !STOP) await put('mf_bookslow_report', { at: new Date().toISOString(), fetched, runs: st.runs || 0 });
})().catch((e) => { console.error('보고 오류:', e.message); process.exit(1); });
