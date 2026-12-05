#!/usr/bin/env node
/* 학부모앱 v1-45 검사 — 📑 보고서 도착 팝업 · 매쓰플랫 공개 안내 (바탕은 v1-39 검사)
 * 원래: — 📑 월간 학습 보고서 (시안 docs/mockup_monthly_report.html)
 *   가짜 서버(lumen_store) · 외부망 차단 · 가짜 이름(홍길동 AAA111) · 폰 화면 · 지금 = 2026-11-10 20:00 한국
 *   mfrep_pub_AAA111: 10월(11/10 공개 · 숙제·아하·플래너 다 있음) · 9월(루멘 기록 없음)
 *   ① 로그인 질의에 mfrep_pub_AAA111 · 쓰기 없음
 *   ② 홈 「📑 10월 학습 보고서가 도착했어요」 → 누르면 보고서 화면 · 이 폰에 «봄» 기록 → 홈 카드 사라짐
 *   ③ 리포트 탭 달별 줄(10월 위) · 예전 PDF 칸 대신
 *   ④ 보고서 화면 — 한눈에(정답률·문항·등급·전국·지난달 변화) · 3달 · 단원(많이 푼 순·70 미만 주황·8개까지) · 난이도(문항 0 뺌) · 역량 · 교재 5 + 학습지 · 의견 · 루멘 기록
 *   ⑤ 9월로 바꾸면 9월 숫자 · 루멘 기록 칸 없음 ⑥ 14일 지난 공개는 도착 카드 없음 · 다른 아이 코드 자료는 안 보임
 *   ⑦ 버전 · parent.html 안 바뀜 · 페이지 오류 없음
 *   실행: NODE_PATH=/opt/node22/lib/node_modules node sync/appbuild/tests/test_p139.js parent_v1-45.html   (P145_SHOT=/폴더 → 그림) */
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const { execSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const FILE = path.resolve(process.argv[2] || path.join(ROOT, 'parent_v1-45.html'));
const SHOT = process.env.P145_SHOT || '';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const MONTH = (o) => Object.assign({ v: 1, at: '2026-11-10T05:00:00.000Z', reportId: 1, title: 't', rate: 79, count: 1092, rank: 3, level: 2, rateCmp: 74, prevRate: 78, prevM: '2026-09',
  months: [{ m: '2026-08', rate: 73, cmp: 73, n: 800 }, { m: '2026-09', rate: 78, cmp: 74, n: 950 }, { m: '2026-10', rate: 79, cmp: 74, n: 1092 }],
  weeks: [], levels: [{ l: 1, rate: 84, cmp: 88, n: 300 }, { l: 4, rate: 52, cmp: 66, n: 40 }, { l: 5, rate: 0, cmp: 55, n: 0 }],
  chapters: [{ name: '정수와 유리수', n: 20, rate: 90 }, { name: '일차함수', n: 120, rate: 64 }, { name: 'A3', n: 5, rate: 100 }, { name: 'A4', n: 6, rate: 100 }, { name: 'A5', n: 7, rate: 100 }, { name: 'A6', n: 8, rate: 100 }, { name: 'A7', n: 9, rate: 100 }, { name: 'A8', n: 10, rate: 100 }, { name: 'A9', n: 1, rate: 100 }],
  evals: [{ k: 'REASONING_ABILITY', name: '추론', rate: 77, cmp: 75, rank: 3 }],
  books: [{ title: '문제집B', kind: '시중 교재', from: 10, to: 40, n: 300, rate: 81 }, { title: '교과서A', kind: '교과서', from: 146, to: 147, n: 2, rate: 100 }],
  sheets: { n: 14, count: 273 }, comment: '이번 달 의견 글입니다.\n둘째 줄.',
  lumen: { hw: 90, hwN: 2, aha: 3, plan: 8.5, planN: 12 } }, o || {});
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const run = async (oct, opt) => {
  const ctx = await br.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'Asia/Seoul', locale: 'ko-KR' });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.clock.setFixedTime(new Date('2026-11-10T20:00:00+09:00'));
  await pg.addInitScript((M) => {
    window.__KEYS = []; window.__W = [];
    window.__STORE = {
      or_studentdb: [{ id: 's1', name: '홍길동', lumen_rec_code: 'AAA111', grade: '중학교 2학년', group: 'T5' }],
      lumen_group_days: { T5: [1, 3, 5] },
      mfrep_pub_AAA111: { code: 'AAA111', upd: '2026-11-10T05:00:00Z', months: { '2026-10': M.oct, '2026-09': M.sep } } };
    const mk = (tbl) => { const b = { f: [], op: 'select', one: false,
      select() { return b; }, eq(k, v) { if (k === 'key') { __KEYS.push(v); b.f.push((x) => x === v); } return b; },
      in(k, a) { if (k === 'key') { a.forEach((x) => __KEYS.push(x)); b.f.push((x) => a.indexOf(x) >= 0); } return b; },
      like() { return b; }, ilike() { return b; }, or() { return b; }, order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, lte() { return b; }, gt() { return b; }, lt() { return b; }, neq() { return b; }, not() { return b; }, is() { return b; },
      single() { b.one = true; return b; }, maybeSingle() { b.one = true; return b; },
      update() { b.op = 'u'; __W.push(tbl + ':update'); return b; }, delete() { b.op = 'd'; __W.push(tbl + ':delete'); return b; }, insert() { __W.push(tbl + ':insert'); return Promise.resolve({ error: null }); },
      upsert(row) { (Array.isArray(row) ? row : [row]).forEach((r) => __W.push(tbl + ':' + r.key)); return Promise.resolve({ error: null }); },
      then(r, j) { let data = [];
        if (tbl === 'lumen_store' && b.op === 'select') data = Object.keys(__STORE).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(__STORE[k])) }));
        if (b.one) data = data[0] || null;
        return Promise.resolve({ data, error: null }).then(r, j); } }; return b; };
    const fake = { from: mk, rpc: () => Promise.resolve({ data: null }), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {},
      storage: { from: () => ({ list: () => Promise.resolve({ data: [], error: null }), upload: () => Promise.resolve({}), getPublicUrl: () => ({ data: { publicUrl: '' } }), createSignedUrl: () => Promise.resolve({ data: null }) }) } };
    const sbo = { createClient: () => fake };
    Object.defineProperty(window, 'supabase', { configurable: false, get: () => sbo, set: () => {} });
  }, { oct: oct, sep: MONTH({ at: '2026-10-05T05:00:00Z', rate: 78, count: 950, prevRate: 73, prevM: '2026-08', lumen: { hw: null, aha: null, plan: null }, comment: '9월 의견' }) });
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(600);
  if (opt && opt.seen) await pg.evaluate(() => localStorage.setItem('p39_seen_AAA111', '2026-10'));
  await pg.fill('#pcode', 'AAA111'); await pg.click('.login button'); await pg.waitForTimeout(4500);
  const P = (fn, a) => pg.evaluate(fn, a);
  return { pg, P, ctx, errs };
};

  /* ① 매쓰플랫에도 공개된 달 — 켜자마자 팝업 */
  let r = await run(MONTH({ mf: true, at: '2026-11-10T11:00:00Z' }));
  let pop = await r.P(() => { const w = document.getElementById('mrp145'); return w ? w.innerText.replace(/\s+/g, ' ') : ''; });
  t('① 로그인 뒤 팝업 «10월 학습 보고서가 도착했어요 · 홍길동 · 79% · 1092»', /10월 학습 보고서가 도착했어요/.test(pop) && /홍길동 학생의/.test(pop) && /79%/.test(pop) && /1092/.test(pop), pop);
  t('① 매쓰플랫 학부모앱 안내가 보인다', /매쓰플랫 학부모앱에도 올렸어요/.test(pop), pop);
  if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await r.pg.screenshot({ path: path.join(SHOT, 'popup.png') }); }
  await r.pg.click('.mrp145-ft .on'); await r.pg.waitForTimeout(300);
  t('② «보고서 보기» → 보고서 화면 · 읽음 표시 · 팝업 닫힘', await r.P(() => P.tab === 'mrep' && localStorage.getItem('p39_seen_AAA111') === '2026-10' && !document.getElementById('mrp145')), '');
  let tx = await r.P(() => document.getElementById('app').innerText.replace(/\s+/g, ' '));
  t('② 보고서 화면 맨 위에도 매쓰플랫 안내', /매쓰플랫 학부모앱에도 올렸어요/.test(tx), tx.slice(0, 200));
  if (SHOT) await r.pg.screenshot({ path: path.join(SHOT, 'report.png') });
  t('② 서버 쓰기 없음(열어 본 기록 빼고) · 페이지 오류 없음', (await r.P(() => __W.filter((w) => !/parent_open_|news_read_/.test(w)).length)) === 0 && !r.errs.length, JSON.stringify(r.errs));
  await r.ctx.close();

  /* ③ 매쓰플랫엔 안 올린 달 · «나중에» */
  r = await run(MONTH({ at: '2026-11-10T11:00:00Z' }));
  pop = await r.P(() => { const w = document.getElementById('mrp145'); return w ? w.innerText : ''; });
  t('③ 팝업은 뜨고 매쓰플랫 안내는 없음', /도착했어요/.test(pop) && !/매쓰플랫/.test(pop), pop);
  await r.pg.click('.mrp145-ft button:not(.on)'); await r.pg.waitForTimeout(200);
  tx = await r.P(() => document.getElementById('app').innerText.replace(/\s+/g, ' '));
  t('③ «나중에» → 닫힘 · 읽음 아님 · 홈 도착 카드는 그대로', await r.P(() => !document.getElementById('mrp145') && !localStorage.getItem('p39_seen_AAA111')) && /10월 학습 보고서가 도착했어요/.test(tx), tx.slice(0, 150));
  await r.ctx.close();

  /* ④ 이미 본 달 · ⑤ 14일 지난 달 → 팝업 없음 */
  r = await run(MONTH({ mf: true, at: '2026-11-10T11:00:00Z' }), { seen: true });
  t('④ 이 폰에서 이미 연 달은 팝업 없음', await r.P(() => !document.getElementById('mrp145')), '');
  await r.ctx.close();
  r = await run(MONTH({ mf: true, at: '2026-10-20T11:00:00Z' }));
  t('⑤ 공개 14일 지나면 팝업 없음', await r.P(() => !document.getElementById('mrp145')), '');
  t('⑥ 버전 v1-45', await r.P(() => PAR_VER === 'v1-45'), '');
  await r.ctx.close();
  await br.close();
  t('⑦ parent.html 은 그대로(git 변경 없음)', execSync('git -C ' + JSON.stringify(ROOT) + ' status --porcelain parent.html').toString().trim() === '', '');
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
