#!/usr/bin/env node
/**
 * 출결버스(admin.checkbus.co.kr) — 맥미니에서 로그인 유지 + 화면이 부르는 주소 관찰 (1단계)
 * ============================================================
 * 원장 결정 2026-12-30 「a」 = 맥미니가 정해진 시간에 받아 온다.
 *
 * 비밀번호를 어디에도 저장하지 않는다. 원장님이 이 창에서 직접 로그인하고 문자 인증까지 하면,
 * 그 로그인 상태가 맥미니의 전용 브라우저 폴더(~/.lumen/checkbus/profile)에 남는다.
 * 다음부터 수집기는 그 폴더를 그대로 써서 로그인 없이 읽는다.
 *
 *   node sync/checkbus_session.js --login    창을 띄운다 → 원장님이 로그인 → «출결 현황»·«출결 조회»를 한 번씩 눌러 본다 → 창을 닫는다
 *   node sync/checkbus_session.js --check    창 없이 열어 로그인이 살아 있는지만 본다(종료 코드 0 = 살아 있음)
 *
 * 관찰 기록: ~/.lumen/checkbus/observe.json — 주소와 «자료의 꼴»만 남긴다(값은 자료형으로 바꾼다 · 이름·전화·토큰은 남기지 않는다).
 * 읽기만 한다. 누르는 것은 원장님이 하고, 이 도구는 아무것도 누르지 않는다.
 */
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path'); const os = require('os');

const DIR = path.join(os.homedir(), '.lumen', 'checkbus');
const PROFILE = path.join(DIR, 'profile'); const OUT = path.join(DIR, 'observe.json');
const HOME = 'https://admin.checkbus.co.kr/';
const MODE = process.argv.includes('--check') ? 'check' : (process.argv.includes('--login') ? 'login' : '');
const SECRET = /token|password|passwd|pwd|secret|authorization|cookie|session|jwt|apikey|api_key|otp/i;

function shape(v, depth, key) {
  depth = depth || 0; if (depth > 6) return '…';
  if (Array.isArray(v)) return v.length ? ['[' + v.length + '개]', shape(v[0], depth + 1, key)] : '[]';
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).slice(0, 80).forEach((k) => { o[k] = shape(v[k], depth + 1, k); }); return o; }
  if (key && SECRET.test(key)) return '***';
  if (v == null) return null; if (typeof v === 'boolean') return v; if (typeof v === 'number') return 'num';
  const s = String(v);
  return /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s) ? 'datetime' : /^\d{4}-\d{2}-\d{2}$/.test(s) ? 'date' : /^\d{2}:\d{2}/.test(s) ? 'time' : /^\d+$/.test(s) ? 'numstr' + s.length : 'str' + s.length;
}
/* 주소의 값도 가린다: 숫자 덩어리는 {n}, 쿼리 값은 자료형으로 */
function maskUrl(u) {
  const x = new URL(u);
  const p = x.pathname.replace(/\/\d+(?=\/|$)/g, '/{n}');
  const q = [...x.searchParams.keys()].map((k) => k + '=' + shape(x.searchParams.get(k), 0, k)).join('&');
  return x.host + p + (q ? '?' + q : '');
}

(async () => {
  if (!MODE) { console.log('쓰는 법: node sync/checkbus_session.js --login | --check'); process.exit(2); }
  fs.mkdirSync(PROFILE, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, { headless: MODE === 'check', viewport: MODE === 'check' ? { width: 1400, height: 900 } : null });
  const seen = {}; let loginSeen = false;
  ctx.on('response', async (res) => {
    try {
      const u = res.url(); if (!/checkbus\.co\.kr/.test(u)) return;
      const ct = (res.headers()['content-type'] || ''); if (!/json/.test(ct)) return;
      const req = res.request(); const key = req.method() + ' ' + maskUrl(u);
      if (/\/login/i.test(u)) loginSeen = true;
      let body = null; try { body = await res.json(); } catch (e) { return; }
      let post = null; try { const d = req.postData(); if (d) post = shape(JSON.parse(d), 0, ''); } catch (e) {}
      seen[key] = { status: res.status(), n: ((seen[key] && seen[key].n) || 0) + 1, post: post, shape: shape(body, 0, '') };
      if (MODE === 'login') fs.writeFileSync(OUT, JSON.stringify({ at: new Date().toISOString(), calls: seen }, null, 1));
    } catch (e) {}
  });
  const pg = ctx.pages()[0] || await ctx.newPage();
  await pg.goto(HOME, { waitUntil: 'domcontentloaded', timeout: 60000 }).catch((e) => console.log('열기 실패:', e.message.split('\n')[0]));

  if (MODE === 'check') {
    await pg.waitForTimeout(6000);
    const pw = await pg.locator('input[type="password"]').count().catch(() => 0);
    const alive = !pw && !loginSeen;
    console.log(alive ? 'LOGIN_OK — 로그인이 살아 있습니다' : 'LOGIN_NEEDED — 다시 로그인해야 합니다(node sync/checkbus_session.js --login)');
    await ctx.close(); process.exit(alive ? 0 : 1);
  }
  console.log('창이 열렸습니다. ① 로그인(문자 인증) ② «출결 현황» ③ «출결 조회»를 한 번씩 눌러 본 뒤 ④ 창을 닫아 주세요.');
  console.log('기록 파일: ' + OUT + ' (주소와 자료의 꼴만 · 값은 남기지 않음)');
  await new Promise((r) => { ctx.on('close', r); });
  console.log('창이 닫혔습니다. 관찰한 주소 ' + Object.keys(seen).length + '개');
})().catch((e) => { console.error('오류:', e.message.split('\n')[0]); process.exit(1); });
