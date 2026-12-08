#!/usr/bin/env node
process.env.MF_ALLOW_BOOK = '1';   /* 안전장치의 «교재 쪽» 주소(BOOK_PATHS)만 부른다 — 쌍둥이·적중 분석 주소는 못 부른다 */
try { require('./mf_login_guard.js'); } catch (e) {}   /* 🛡 로그인 줄이기 + 403·429 가 오면 콘텐츠 쪽 잠금 */
/* 📗 교재 문항 목록을 «천천히» 받기 (2026-12-08 원장 「추천대로 돌려줘」 · 프리윌린 답 「천천히면 가능」 — 원장 전달)
 *
 * [왜] 학생이 실제로 푼 교재 가운데 40권은 서버에 정답사전(mf_bookans_<bid>: 쪽 id·번호·정답)만 있고
 *      유형·난이도·문항 그림 주소가 없다. 자체 문항 DB(자체DB/lumen_db.sqlite)의 빈칸을 채우려고 받는다.
 * [속도] 한 번 돌 때 로그인 1번 · 쪽 PER_RUN(18)개 · 쪽 사이 GAP_S(20초) → 6분 안에 끝난다(열쇠 만료 전 · 다시 로그인하지 않음).
 *        앞 묶음에서 MIN_GAP_MIN(20분) 이 안 지났으면 아무것도 안 하고 끝낸다. 첫 24시간은 그 두 배(40분) — 절반 속도.
 *        ≈ 하루 1,000쪽 · 로그인 60번 아래 · 7,156쪽 = 일주일.
 * [멈춤] 403·429·막는 코드가 한 번이라도 오면 stop 을 적고 다시는 부르지 않는다(원장님이 확인한 뒤 --resume).
 *        401(열쇠 만료)이면 그 묶음만 끝낸다. 그 밖의 오류가 두 번이면 그 묶음을 끝낸다.
 * [받는 것] GET /workbook/{bid}/page/{pid}?size=300 하나뿐. 쪽 id 는 서버의 mf_bookans_<bid> 에서 읽는다(매쓰플랫에 묻지 않음).
 *           그림 파일은 받지 않는다(주소만).
 * [저장] lumen_store.mf_bookslow_<bid> = { bid, title, updated, done, pages: { <pid>: { title, problems:[…] } } }
 *        lumen_store.mf_bookslow_state  = { startedAt, lastFetchAt, runs, fetched, cur, doneBooks, stop }
 *        학원앱이 쓰는 mf_textbook_* · mf_bookbank_index 는 건드리지 않는다.
 * 쓰는 법: node sync/mf_book_slow.js            (예약이 부른다)
 *          node sync/mf_book_slow.js --status   (진행 상황만 · 매쓰플랫 안 부름)
 *          node sync/mf_book_slow.js --dry      (무엇을 받을지만 · 매쓰플랫 안 부름 · 저장 안 함)
 *          node sync/mf_book_slow.js --resume   (stop 지우기 — 원장님이 확인한 뒤에만)
 */
const fs = require('fs'), path = require('path');
const API = 'https://api.mathflat.com';
const SB = (process.env.SUPABASE_URL || '').replace(/\/$/, '');
const SKEY = process.env.SUPABASE_SERVICE_KEY;
const ID = process.env.MATHFLAT_ID, PW = process.env.MATHFLAT_PASSWORD;
const A = process.argv.slice(2), DRY = A.includes('--dry'), STATUS = A.includes('--status'), RESUME = A.includes('--resume');
const PER_RUN = Number(process.env.BOOKSLOW_PER_RUN || 18);
const GAP_S = Math.max(15, Number(process.env.BOOKSLOW_GAP_S || 20));          /* 15초 아래로는 못 내린다 */
const MIN_GAP_MIN = Math.max(15, Number(process.env.BOOKSLOW_MIN_GAP_MIN || 20));
const RUN_BUDGET_MS = 5.5 * 60000;                                             /* 열쇠 만료(6분) 전에 끝낸다 */
const BOOKS = JSON.parse(fs.readFileSync(path.join(__dirname, 'mf_book_slow_list.json'), 'utf8'));
const sbH = { apikey: SKEY, authorization: `Bearer ${SKEY}`, 'content-type': 'application/json' };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const log = (...a) => console.log(`[${new Date().toISOString().slice(11, 19)}]`, ...a);

async function sbGet(key) {
  const r = await fetch(`${SB}/rest/v1/lumen_store?key=eq.${encodeURIComponent(key)}&select=value`, { headers: sbH });
  if (!r.ok) throw new Error('서버 읽기 실패 ' + r.status + ' ' + key);
  const j = await r.json(); let v = j && j[0] ? j[0].value : null; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (_) {} } return v;
}
async function sbSet(key, value) {
  if (DRY) return true;
  const r = await fetch(`${SB}/rest/v1/lumen_store?on_conflict=key`, { method: 'POST', headers: { ...sbH, prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ key, value, updated_at: new Date().toISOString() }) });
  if (!r.ok) throw new Error('서버 쓰기 실패 ' + r.status + ' ' + key);
  return true;
}

let TOKEN = '';
const mfH = () => ({ 'content-type': 'application/json', 'x-platform': 'TEACHER_WEB', 'x-freewheelin-host': 'mathflat.com',
  origin: 'https://teacher.mathflat.com', referer: 'https://teacher.mathflat.com/', ...(TOKEN ? { authorization: `Bearer ${TOKEN}` } : {}) });
class Stop extends Error { constructor(code) { super(code); this.stop = code; } }
async function login() {   /* 한 번만 — 안 되면 이 묶음을 그냥 끝낸다(다시 두드리지 않음) */
  const res = await fetch(`${API}/v2/login`, { method: 'POST', headers: mfH(), body: JSON.stringify({ id: ID.trim(), password: PW.trim(), userType: 'TEACHER', serviceType: 'MATHFLAT' }) });
  const j = await res.json().catch(() => null);
  if (res.ok && j && j.accessToken) { TOKEN = j.accessToken; return true; }
  const code = (j && j.code) || '';
  if (code === 'MF_PAUSED' || code === 'MF_CONTENT_BLOCKED') { log('안전장치가 막음(' + code + ') — 이번 묶음은 쉰다: ' + ((j && j.message) || '')); return false; }
  if (res.status === 403 || res.status === 429) throw new Stop(code || 'LOGIN_' + res.status);
  log('로그인 실패 ' + res.status + ' ' + code + ' — 이번 묶음은 쉰다'); return false;
}
async function page(bid, pid) {
  const res = await fetch(`${API}/workbook/${bid}/page/${pid}?size=300`, { headers: mfH() });
  const text = await res.text(); let j = null; try { j = JSON.parse(text); } catch (_) {}
  const code = (j && j.code) || '';
  if (res.status === 403 || res.status === 429) throw new Stop(code || 'HTTP_' + res.status);
  if (/BLOCK|CAPTCHA|LIMIT/i.test(code)) throw new Stop(code);
  if (res.status === 401) { const e = new Error('401'); e.expired = true; throw e; }
  if (!res.ok) throw new Error(res.status + ' ' + code);
  const d = j ? (j.data !== undefined ? j.data : j) : null;
  return Array.isArray(d) ? d : ((d && d.content) || []);
}
const img = (o) => (o && (o.url || o.imageUrl)) || null;
const slim = (q) => ({ id: q.id, wpId: q.workbookProblemId || q.wpId || null, no: String(q.number || ''), title: q.title || '', cid: q.conceptId || null, topic: q.topicId || null,
  level: q.level || null, type: q.type || null, auto: q.autoScoredType || null, pimg: img(q.problem) || img(q.exampleProblem) || null, aimg: q.answerImageUrl || null,
  page: q.page != null ? q.page : (q.pageNumber != null ? q.pageNumber : null), answer: (q.answer && q.answer !== '.') ? String(q.answer).slice(0, 80) : null });

(async () => {
  if (!SB || !SKEY) { console.error('SUPABASE_URL · SUPABASE_SERVICE_KEY 가 필요합니다'); process.exit(1); }
  const st = (await sbGet('mf_bookslow_state')) || {};
  st.doneBooks = st.doneBooks || []; st.runs = st.runs || 0; st.fetched = st.fetched || 0;
  if (RESUME) { st.stop = null; await sbSet('mf_bookslow_state', st); log('stop 지움 — 다음 예약부터 다시 받는다'); return; }
  const left = BOOKS.filter((b) => !st.doneBooks.includes(b));
  if (STATUS) { console.log(JSON.stringify({ startedAt: st.startedAt || null, lastFetchAt: st.lastFetchAt || null, runs: st.runs, fetchedPages: st.fetched, doneBooks: st.doneBooks.length, leftBooks: left.length, cur: st.cur || null, stop: st.stop || null }, null, 1)); return; }
  if (st.stop) { log('멈춤 상태(' + st.stop.code + ' · ' + st.stop.at + ') — 원장님 확인 전에는 받지 않는다'); return; }
  if (!left.length) { log('받을 교재가 없다 — 끝'); return; }
  const guard = (await sbGet('mf_login_guard')) || {};
  if (guard.pacedBlocked && guard.pacedBlocked.code) { log('안전장치의 콘텐츠 잠금(' + guard.pacedBlocked.code + ')이 걸려 있어 쉰다'); return; }
  if (guard.blockedUntil && Date.parse(guard.blockedUntil) > Date.now()) { log('로그인 멈춤 중(~' + guard.blockedUntil + ') — 쉰다'); return; }
  const now = Date.now();
  const firstDay = !st.startedAt || now - Date.parse(st.startedAt) < 24 * 3600000;
  const needGap = (firstDay ? 2 : 1) * MIN_GAP_MIN * 60000;
  if (st.lastFetchAt && now - Date.parse(st.lastFetchAt) < needGap - 60000) { log(`앞 묶음에서 ${Math.round((now - Date.parse(st.lastFetchAt)) / 60000)}분 — ${needGap / 60000}분이 지나야 받는다${firstDay ? ' (첫날 절반 속도)' : ''}`); return; }

  const bid = left[0];
  const ans = await sbGet('mf_bookans_' + bid);
  if (!ans || !ans.pages) { log(`[${bid}] 서버에 정답사전이 없어 건너뜀`); st.doneBooks.push(bid); await sbSet('mf_bookslow_state', st); return; }
  const pids = Object.keys(ans.pages).filter((k) => /^\d+$/.test(k)).sort((a, b) => Number(a) - Number(b));
  const store = (await sbGet('mf_bookslow_' + bid)) || { bid, title: ans.book || '', pages: {} };
  const todo = pids.filter((p) => !store.pages[p]).slice(0, PER_RUN);
  log(`[${bid}] ${ans.book || ''} — 쪽 ${pids.length} 가운데 받은 것 ${Object.keys(store.pages).length} · 이번에 ${todo.length}쪽 (${GAP_S}초 간격)`);
  if (DRY) { log('--dry: 받을 쪽 id ' + todo.join(' ')); return; }
  if (!ID || !PW) { console.error('MATHFLAT_ID · MATHFLAT_PASSWORD 가 필요합니다'); process.exit(1); }

  const t0 = Date.now(); let got = 0, fails = 0, stop = null;
  if (!st.startedAt) st.startedAt = new Date().toISOString();
  st.lastFetchAt = new Date().toISOString(); st.runs++; st.cur = { bid, title: ans.book || '' };
  await sbSet('mf_bookslow_state', st);   /* 받기 전에 먼저 적는다 — 도중에 죽어도 다음 예약이 바로 다시 두드리지 않게 */
  try {
    if (todo.length && await login()) {
      for (let i = 0; i < todo.length; i++) {
        if (i) await sleep(GAP_S * 1000);
        if (Date.now() - t0 > RUN_BUDGET_MS) { log('  6분이 다 돼 이번 묶음을 끝냄'); break; }
        try {
          const arr = await page(bid, todo[i]);
          store.pages[todo[i]] = { title: (ans.pages[todo[i]] || {}).title || '', problems: arr.map(slim) };
          if (!st.sampleKeys && arr[0]) st.sampleKeys = Object.keys(arr[0]);   /* 응답에 어떤 칸이 오는지 한 번 적어 둔다(쪽 번호가 있는지 확인용) */
          got++;
        } catch (e) {
          if (e.stop) throw e;
          if (e.expired) { log('  열쇠 만료(401) — 이번 묶음을 끝냄(다시 로그인하지 않음)'); break; }
          log('  쪽 ' + todo[i] + ' 실패: ' + e.message); if (++fails >= 2) { log('  두 번 실패 — 이번 묶음을 끝냄'); break; }
        }
      }
    }
  } catch (e) {
    if (!e.stop) throw e;
    stop = { code: e.stop, at: new Date().toISOString(), bid };
    log('⛔ 매쓰플랫이 막음: ' + e.stop + ' — 여기서 멈추고 다시 부르지 않는다. 원장님께 알릴 것.');
  }
  if (got) { store.updated = new Date().toISOString(); store.done = pids.every((p) => store.pages[p]); await sbSet('mf_bookslow_' + bid, store); }
  st.fetched += got; if (stop) st.stop = stop;
  if (got && store.done) { st.doneBooks.push(bid); st.cur = null; log(`[${bid}] 다 받음 — 남은 교재 ${left.length - 1}권`); }
  await sbSet('mf_bookslow_state', st);
  log(`이번 묶음 ${got}쪽 · 지금까지 ${st.fetched}쪽 · 끝난 교재 ${st.doneBooks.length}/${BOOKS.length}`);
  if (stop) process.exit(2);   /* 예약 실행이 빨갛게 보이게 */
})().catch((e) => { console.error('오류:', e.message); process.exit(1); });
