#!/usr/bin/env node
/* 학원앱 v19-207 검사 — 🎬 강의실: 선택한 영상을 다른 폴더로 옮기기 (+ 서버와 합칠 때 나중에 옮긴 쪽을 지킴)
 *   가짜 자료 · 외부망 차단.   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19207vod.js lumen_v19-207.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-207.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const CAT = { folders: [{ id: 'F2', name: '공통수학2 판서', order: 1 }, { id: 'F1', name: '공통수학1 판서', order: 2 }],
  units: [{ id: 'U1', folderId: 'F2', name: '함수', order: 1 }],
  videos: [{ id: 'V1', folderId: 'F2', unitId: 'U1', order: 1, title: '함수 1', youtubeId: 'aaaaaaaaaaa', durationSec: 100, quiz: [] }, { id: 'V2', folderId: 'F2', unitId: '', order: 2, title: '공수2 [심화]절대값 그래프', youtubeId: 'bbbbbbbbbbb', durationSec: 629, quiz: [] }, { id: 'V3', folderId: 'F1', unitId: '', order: 4, title: '공수1 다항식', youtubeId: 'ccccccccccc', durationSec: 50, quiz: [] }] };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate((CAT) => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.fetch = () => Promise.reject(new Error('외부망 차단')); window.T = { conf: '' }; window.confirm = (m) => { T.conf = m; return true; };
    localStorage.setItem('lumen_vod_catalog', JSON.stringify(CAT)); localStorage.setItem('lumen_vod_assign', JSON.stringify({ V2: { codes: ['AAA111'], due: '' } }));
    VOD_CATALOG = null; VOD_ASSIGN = null; vodEnsure(); VOD_SEL_FOLDER = 'F2'; VIEW = 'vod'; render();
  }, CAT);
  await pg.waitForTimeout(400);
  t('부품이 붙음', await pg.evaluate(() => typeof vodBulkSetFolder === 'function' && typeof vodFolderMoveSel === 'function'));
  t('① 아무것도 안 고르면 «다른 폴더로 이동» 없음', !(await pg.evaluate(() => /다른 폴더로 이동/.test(document.body.innerText))));
  await pg.evaluate(() => { VOD_VSEL = { V2: true }; render(); }); await pg.waitForTimeout(200);
  const sel = await pg.evaluate(() => { const s = document.querySelector('select[aria-label="다른 폴더로 이동"]'); return s ? Array.from(s.options).map((o) => o.textContent) : null; });
  t('② 영상을 고르면 남색 띠에 «📁 다른 폴더로 이동…» — 지금 폴더(공수2)는 목록에 없고 공수1 만', !!sel && sel.length === 2 && /다른 폴더로 이동/.test(sel[0]) && /공통수학1 판서/.test(sel[1]) && !sel.some((x) => /공통수학2/.test(x)), JSON.stringify(sel));
  t('② «단원으로 이동»도 그대로 있음', await pg.evaluate(() => /단원으로 이동/.test(document.body.innerHTML)));
  await pg.evaluate(() => vodBulkSetFolder('F1')); await pg.waitForTimeout(200);
  const r = await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('lumen_vod_catalog')); const v = (id) => c.videos.filter((x) => x.id === id)[0]; return { v2: v('V2'), v1: v('V1'), v3: v('V3'), conf: T.conf, sel: Object.keys(VOD_VSEL).length, asg: JSON.parse(localStorage.getItem('lumen_vod_assign')) }; });
  t('③ 물어본 뒤 옮김: 공수1 폴더 · 맨 뒤(순서 5) · 단원 미분류 · 옮긴 시각', /1개 영상을 «공통수학1 판서» 폴더로/.test(r.conf) && r.v2.folderId === 'F1' && r.v2.unitId === '' && r.v2.order === 5 && !!r.v2.movedAt, JSON.stringify(r.v2));
  t('③ 다른 영상은 그대로 · 선택 풀림 · 배정은 그대로 따라감', r.v1.folderId === 'F2' && r.v1.unitId === 'U1' && r.v3.order === 4 && r.sel === 0 && r.asg.V2.codes[0] === 'AAA111', JSON.stringify([r.v1, r.asg]));
  t('③ 링크·길이 등 다른 칸은 안 바뀜', r.v2.youtubeId === 'bbbbbbbbbbb' && r.v2.durationSec === 629 && r.v2.title === '공수2 [심화]절대값 그래프');
  /* ✏️ 목록 줄에서 제목 고치기 */
  await pg.evaluate(() => { VOD_SEL_FOLDER = 'F1'; render(); }); await pg.waitForTimeout(200);
  t('⑤ 목록 줄마다 ✏️ 제목 고치기 단추', (await pg.evaluate(() => document.querySelectorAll('.vod-rn').length)) === 2);
  const rn = await pg.evaluate(() => { window.prompt = (m, d) => { T.pd = d; return '  공수1 [심화]절대값 그래프  '; }; document.querySelector('#vodrow-V2 .vod-rn').click(); const c = JSON.parse(localStorage.getItem('lumen_vod_catalog')); const v = c.videos.filter((x) => x.id === 'V2')[0]; return { pd: T.pd, title: v.title, yid: v.youtubeId, folder: v.folderId, shown: document.getElementById('vodrow-V2').innerText }; });
  t('⑤ 누르면 지금 제목이 채워진 창 → 고친 제목 저장(앞뒤 빈칸 정리) · 링크·폴더는 그대로 · 화면에 바로', rn.pd === '공수2 [심화]절대값 그래프' && rn.title === '공수1 [심화]절대값 그래프' && rn.yid === 'bbbbbbbbbbb' && rn.folder === 'F1' && /공수1 \[심화\]절대값 그래프/.test(rn.shown), JSON.stringify(rn));
  const rn2 = await pg.evaluate(() => { window.prompt = () => null; vodRenameVideo('V2'); window.prompt = () => '   '; window.alert = (m) => { T.al = m; }; vodRenameVideo('V2'); return { title: JSON.parse(localStorage.getItem('lumen_vod_catalog')).videos.filter((x) => x.id === 'V2')[0].title, al: T.al }; });
  t('⑤ 취소하거나 빈 제목이면 안 바뀜', rn2.title === '공수1 [심화]절대값 그래프' && /비울 수는 없어요/.test(rn2.al || ''), JSON.stringify(rn2));
  /* 합치기 규칙: 조립된 파일 안에 들어 있는지 + 같은 식으로 계산 */
  const src = await pg.evaluate(() => document.documentElement.innerHTML);
  t('④ 서버와 합칠 때 «나중에 옮긴 쪽» 지키는 줄이 들어감', src.indexOf("if(String(prev.movedAt||'')&gt;String(v.movedAt||''))") >= 0 || src.indexOf("if(String(prev.movedAt||'')>String(v.movedAt||''))") >= 0);
  const merge = (prev, v) => { const m = Object.assign({}, prev, v); if (String(prev.movedAt || '') > String(v.movedAt || '')) { m.folderId = prev.folderId; m.unitId = prev.unitId || ''; m.order = prev.order; m.movedAt = prev.movedAt; } return m; };
  const a = merge({ id: 'V2', folderId: 'F1', unitId: '', order: 5, movedAt: '2026-12-02T00:00:00Z', title: '옛 제목' }, { id: 'V2', folderId: 'F2', unitId: 'U1', order: 2, title: '새 제목' });
  const b = merge({ id: 'V2', folderId: 'F2', unitId: 'U1', order: 2 }, { id: 'V2', folderId: 'F1', unitId: '', order: 5, movedAt: '2026-12-02T00:00:00Z' });
  t('④ 서버가 나중에 옮김 → 서버 폴더 유지(제목 등은 이 기기 것) · 이 기기가 옮김 → 이 기기 폴더', a.folderId === 'F1' && a.title === '새 제목' && b.folderId === 'F1', JSON.stringify([a, b]));
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
