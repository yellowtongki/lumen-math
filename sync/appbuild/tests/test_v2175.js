#!/usr/bin/env node
/* 학생앱 v2-175 검사 — 🎬 강의실 개념 묶음 목록 · 시청 화면(나란히 보기/영상만 크게) · 쪽 번호 찾기 (vodwatch175.js). 서버는 가짜.
 * 실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v2175.js student_v2-175.html [그림폴더] */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'student_v2-175.html'), SHOT = process.argv[3] || '';
let pass = 0, fail = 0;
const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
const V = (id, title, order, unitId, fid) => ({ id, folderId: fid || 'F1', unitId: unitId || '', order, title, youtubeId: 'aaaaaaaaaaa', durationSec: 300, quiz: [] });
const CAT = { folders: [{ id: 'F1', name: '공통수학1 판서', order: 1 }, { id: 'F2', name: '미적분1 판서', order: 2, seqOpen: true }],
  units: [{ id: 'U1', folderId: 'F1', name: '나머지정리와 인수정리', order: 10 }, { id: 'U2', folderId: 'F1', name: '복소수', order: 20 }, { id: 'U9', folderId: 'F2', name: '미분', order: 1 }],
  videos: [V('A3', '공수1 발전07 p52 삼차식으로 나누는 경우 261124', 1, 'U1'), V('A2', '공수1 필수06 p51 이차식으로 나누는 경우 261124', 2, 'U1'), V('A1', '공수1 (개념) p47 나머지정리 261124', 3, 'U1'), V('A9', '공수1 필수10 p54 인수정리 활용 261124', 4, 'U1'),
    V('B1', '공수1 (개념) p78 복소수 261201', 5, 'U2'), V('NO', '공수1 필수01 p81 안 받은 영상 261201', 6, 'U2'), V('M1', '공수1 마플 보기03 p127 판별식 261201', 7, ''),
    V('C1', '미적분1 미분계수 260718', 1, 'U9', 'F2'), V('C2', '미적분1 도함수 260719', 2, 'U9', 'F2')] };
const ASN = {}; ['A1', 'A2', 'A3', 'A9', 'B1', 'M1', 'C1', 'C2'].forEach((k) => { ASN[k] = { codes: ['C1'], due: '' }; }); ASN.NO = { codes: ['ZZ'], due: '' };
const boot = async (br, vp) => {
  const pg = await (await br.newContext({ viewport: vp, deviceScaleFactor: SHOT ? 2 : 1 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  await pg.evaluate(({ CAT, ASN }) => {
    window.__w = []; window.T = {}; window.alert = (m) => { T.al = m; };
    const q = () => { const o = { select: () => o, in: () => o, eq: () => o, update: (row) => { __w.push(['u', row]); return o; }, insert: (row) => { __w.push(['i', row]); return o; }, single: () => Promise.resolve({ data: { id: 7 }, error: null }), then: (a, b) => Promise.resolve({ data: [], error: null }).then(a, b) }; return o; };
    window.h3Sb = () => ({ from: q }); isTest = false; studentInfo = { lumen_rec_code: 'C1', name: '가짜' };
    /* 유튜브 없이: 틀만 만들고 가짜 플레이어 */
    window.__pos = 0; window.lypCreate = (host, opt) => { host.innerHTML = '<div class="lyp"><div class="lyp-stage"></div></div>'; const p = { getCurrentTime: () => __pos, getPlaybackRate: () => 1, getPlayerState: () => 1, getDuration: () => 300, destroy: () => {} }; opt.onPlayer(p); window.__opt = opt; return { wrap: host.firstChild }; }; window.lypDestroy = () => {};
    window.vs3Init = () => { vs3Render(); };
    VS3.cat = CAT; VS3.asn = ASN; VS3.logs = [{ video_id: 'A1', watched_sec: 300, max_position_sec: 300, completed: true }];
    const lo = document.getElementById('login-screen'); if (lo) lo.style.display = 'none';
    go('screen-vod');
  }, { CAT, ASN });
  await pg.waitForTimeout(300);
  return { pg, errs };
};
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  /* ── 태블릿 가로 ── */
  let { pg, errs } = await boot(br, { width: 1180, height: 820 });
  t('버전 v2-175', (await pg.evaluate(() => STU_VER)) === 'v2-175');
  const l1 = await pg.evaluate(() => ({ tx: document.getElementById('vs3-list').innerText.replace(/\s+/g, ' '), cards: Array.from(document.querySelectorAll('.vw-b')).map((b) => b.getAttribute('data-unit')), go: Array.from(document.querySelectorAll('.vw-go')).map((b) => b.innerText) }));
  t('① 목록: 개념 묶음 카드 4개(나머지정리 · 복소수 · 기타 · 미분) · 찾기 칸', l1.cards.join() === 'F1|U1,F1|U2,F1|,F2|U9' && !!(await pg.$('#vw-q')), JSON.stringify(l1.cards));
  t('① 묶음 설명: 쪽 범위 · 편수 · 시간 · 종류 · 본 편수', /p47~54 · 4편 · 20분 · 개념 1 · 필수 2 · 발전 1 · 1편 봄/.test(l1.tx) && /남은 3/.test(l1.tx), l1.tx.slice(0, 260));
  t('① 「필수06부터 이어 보기」(교재 순서로 다음 안 본 편) · 안 본 묶음은 「개념부터 보기」', /필수06부터 이어 보기/.test(l1.go[0]) && /개념부터 보기/.test(l1.go[1]), JSON.stringify(l1.go));
  t('① 안 받은 영상은 어디에도 없음', !/안 받은 영상/.test(l1.tx));
  await pg.evaluate(() => vw175Tog('F1|U1')); await pg.waitForTimeout(100);
  const rows = await pg.evaluate(() => Array.from(document.querySelectorAll('.vw-b[data-unit="F1|U1"] .vw-row')).map((r) => r.getAttribute('data-vid') + ':' + r.querySelector('.mk').innerText));
  t('① 펼치면 교재 쪽 순서(개념 p47 → 필수06 → 발전07 → 필수10) · 본 편 ✓', rows.join() === 'A1:✓,A2:2,A3:3,A9:4', rows.join());
  await pg.evaluate(() => vw175Tog('F2|U9')); await pg.waitForTimeout(100);
  const lock = await pg.evaluate(() => { const r = Array.from(document.querySelectorAll('.vw-b[data-unit="F2|U9"] .vw-row')); r[1].click(); return { ids: r.map((x) => x.getAttribute('data-vid') + (x.classList.contains('lock') ? '🔒' : '')), al: T.al, cur: !!VS3.cur }; });
  t('① 쪽 번호 없는 옛 묶음은 예전 순서 · 순차 오픈 잠금 그대로', lock.ids.join() === 'C1,C2🔒' && /먼저 완료/.test(lock.al || '') && !lock.cur, JSON.stringify(lock));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'v2175_list_tablet.png') });
  /* ② 찾기 */
  const f = async (q) => { await pg.evaluate((q) => { document.getElementById('vw-q').value = q; vw175Find(); }, q); await pg.waitForTimeout(100); return pg.evaluate(() => ({ tx: document.getElementById('vs3-list').innerText.replace(/\s+/g, ' '), ids: Array.from(document.querySelectorAll('.vw-row')).map((r) => r.getAttribute('data-vid')) })); };
  const f1 = await f('51');
  t('② 쪽 번호 51 → 그 쪽 영상 + 같은 개념의 다른 영상', /교재 p51 영상 · 1편/.test(f1.tx) && f1.ids[0] === 'A2' && /함께 보면 좋은 영상/.test(f1.tx) && f1.ids.length === 4, JSON.stringify(f1.ids));
  const f2 = await f('50');
  t('② 영상 없는 쪽(50) → 없다는 안내 + 그 쪽을 품은 개념의 영상', /p50에는 받은 영상이 없어요/.test(f2.tx) && /이 쪽이 들어 있는 개념의 영상/.test(f2.tx) && f2.ids.length === 4, f2.tx.slice(0, 200));
  const f3 = await f('81');
  t('② 안 받은 영상의 쪽(81)은 찾아도 안 나옴', /p81에는 받은 영상이 없어요/.test(f3.tx) && f3.ids.indexOf('NO') === -1, JSON.stringify(f3.ids));
  const f4 = await f('인수정리');
  t('② 낱말 찾기(제목·묶음 이름)', f4.ids.indexOf('A9') !== -1 && f4.ids.indexOf('B1') === -1, JSON.stringify(f4.ids));
  await pg.evaluate(() => vw175Clear());
  /* ③ 시청 화면 */
  await pg.evaluate(() => vs3Open('A2')); await pg.waitForTimeout(200);
  const w1 = await pg.evaluate(() => { const w = document.getElementById('vw-wrap'), a = document.getElementById('vs3-playhost').getBoundingClientRect(), b = document.getElementById('vs3-play-info').getBoundingClientRect(); return { cls: w.className, a: [Math.round(a.left), Math.round(a.width)], b: [Math.round(b.left), Math.round(b.width), Math.round(b.height)], ttl: document.getElementById('vs3-play-title').textContent, tx: document.getElementById('vs3-play-info').innerText.replace(/\s+/g, ' '), mode: getComputedStyle(document.querySelector('.vw-mode')).display }; });
  t('③ 태블릿: 나란히 보기 — 영상 왼쪽 · 도움 칸 오른쪽(380px × 글씨 크기 배율)', /vw-side/.test(w1.cls) && w1.a[0] === 0 && w1.b[0] === w1.a[1] && w1.a[1] + w1.b[1] === 1180 && w1.b[1] >= 380 && w1.b[1] <= 480 && w1.b[2] > 600 && w1.mode === 'flex', JSON.stringify(w1));
  t('③ 머리줄 «묶음 · 필수06» · 교재 쪽 · 4편 가운데 2번째 · 먼저 풀어 봤나요', w1.ttl === '나머지정리와 인수정리 · 필수06' && /교재 p51/.test(w1.tx) && /4편 가운데 2번째/.test(w1.tx) && /먼저 풀어 봤나요/.test(w1.tx) && /질문 남기기/.test(w1.tx), w1.tx.slice(0, 300));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'v2175_watch_side.png') });
  const pre = await pg.evaluate(() => { vw175Pre('n'); const a = document.getElementById('vw-pre').innerText; vw175Pre('y'); return [a, document.getElementById('vw-pre').innerText, __w.length]; });
  t('③ «아직이에요» → 3분 먼저 안내 · «풀어 봤어요» → 다른 곳 찾기 안내 · 서버에 안 씀', /3분만/.test(pre[0]) && /어디가 다른지/.test(pre[1]) && pre[2] === 0, JSON.stringify(pre));
  t('③ 다 보기 전에는 «보고 나서» 카드 없음', !(await pg.$('#vw-post')));
  await pg.evaluate(() => { __pos = 300; __opt.onStateChange({ data: 1 }); VS3.ses.watched = 290; VS3.ses.maxPos = 300; __opt.onStateChange({ data: 0 }); }); await pg.waitForTimeout(200);
  const po = await pg.evaluate(() => { const a = document.getElementById('vw-post') ? document.getElementById('vw-post').innerText : ''; vw175Post('n'); vw175Post('n'); return { a, b: document.getElementById('vw-post').innerText, q: VS3.ses.questions.slice() }; });
  t('③ 다 보면 «이제 풀 수 있어요 / 아직 모르겠어요» + 다음 편 버튼', /이제 풀 수 있어요/.test(po.a) && /다음 편 ▶ 발전07/.test(po.a), po.a);
  t('③ «아직 모르겠어요» → 질문 칸에 한 줄(두 번 눌러도 한 번) · 안내', po.q.length === 1 && /아직 모르겠어요/.test(po.q[0].memo) && /선생님께 전했어요/.test(po.b), JSON.stringify(po.q));
  await pg.waitForTimeout(200);
  const before = await pg.evaluate(() => __w.length);
  await pg.evaluate(() => document.querySelector('#vw-list .vw-row[data-vid="A3"]').click()); await pg.waitForTimeout(300);
  const g = await pg.evaluate(() => ({ cur: VS3.cur.v.id, ses: VS3.ses.watched, rows: Array.from(document.querySelectorAll('#vw-list .vw-row')).map((r) => r.getAttribute('data-vid') + ':' + r.querySelector('.mk').innerText), saved: __w.filter((x) => x[1].video_id === 'A2' && x[1].completed).length, ttl: document.getElementById('vs3-play-title').textContent, post: !!document.getElementById('vw-post') }));
  t('③ 목록에서 다른 편 누르면 그 편으로 · 앞 편 기록 저장 · 새 시청 기록 시작', g.cur === 'A3' && g.ses === 0 && g.saved >= 1 && /발전07/.test(g.ttl) && !g.post, JSON.stringify(g) + before);
  t('③ 방금 본 편이 목록에 바로 ✓ · 지금 편 ▶', g.rows.join() === 'A1:✓,A2:✓,A3:▶,A9:4', g.rows.join());
  await pg.evaluate(() => document.querySelector('.vw-nav.pri').click()); await pg.waitForTimeout(200);
  t('③ «다음 ▶» → 필수10 · 마지막 편이면 다음 버튼 꺼짐', await pg.evaluate(() => VS3.cur.v.id === 'A9' && document.querySelector('.vw-nav.pri').disabled));
  await pg.evaluate(() => vw175SetMode('big')); await pg.waitForTimeout(150);
  const w2 = await pg.evaluate(() => { const w = document.getElementById('vw-wrap'), a = document.getElementById('vs3-playhost').getBoundingClientRect(), b = document.getElementById('vs3-play-info').getBoundingClientRect(); return { cls: w.className, a: [Math.round(a.width), Math.round(a.height)], below: b.top >= a.bottom - 1, saved: localStorage.getItem('vw175_mode'), on: document.querySelector('.vw-mode .on').innerText }; });
  t('③ «영상만 크게» — 영상이 화면 높이에 맞게 가운데 · 도움 칸은 아래 · 고른 것 기억', /vw-big/.test(w2.cls) && w2.a[0] > 1000 && w2.a[1] <= 820 - 150 + 2 && w2.below && w2.saved === 'big' && /영상만 크게/.test(w2.on), JSON.stringify(w2));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'v2175_watch_big.png') });
  await pg.evaluate(() => vs3Close()); await pg.waitForTimeout(200);
  t('③ ← 로 나가면 목록으로 · 기록 정리', await pg.evaluate(() => document.getElementById('screen-vod').classList.contains('active') && !VS3.cur));
  t('태블릿: 페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  /* ── 폰 ── */
  ({ pg, errs } = await boot(br, { width: 390, height: 844 }));
  await pg.evaluate(() => vs3Open('M1')); await pg.waitForTimeout(200);
  const ph = await pg.evaluate(() => { const a = document.getElementById('vs3-playhost').getBoundingClientRect(), b = document.getElementById('vs3-play-info').getBoundingClientRect(); return { a: [Math.round(a.left), Math.round(a.width)], below: b.top >= a.bottom - 1, mode: getComputedStyle(document.querySelector('.vw-mode')).display, tx: document.getElementById('vs3-play-info').innerText.replace(/\s+/g, ' '), over: document.documentElement.scrollWidth > 390 }; });
  t('폰: 영상 위 · 도움 칸 아래 · 화면 모양 버튼 숨김 · 가로로 안 넘침', ph.a[1] === 390 && ph.below && ph.mode === 'none' && !ph.over, JSON.stringify(ph));
  t('폰: 묶음에 한 편뿐이면 이전/다음·목록 없음 · 보기03 「먼저 풀어 봤나요」', !/가운데/.test(ph.tx) && /보기03/.test(ph.tx) && /먼저 풀어 봤나요/.test(ph.tx), ph.tx.slice(0, 200));
  await pg.evaluate(() => { vs3Close(); }); await pg.waitForTimeout(150);
  if (SHOT) { await pg.screenshot({ path: path.join(SHOT, 'v2175_list_phone.png') }); await pg.evaluate(() => vs3Open('A2')); await pg.waitForTimeout(200); await pg.screenshot({ path: path.join(SHOT, 'v2175_watch_phone.png'), fullPage: false }); }
  t('폰: 페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
