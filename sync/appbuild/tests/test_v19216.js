#!/usr/bin/env node
/* 학원앱 v19-216 검사 — 🎬 강의실: 개념 묶음 나누기 · 묶음째 내주기/거두기 · 보관함 · 자동 따라가기 · 학생별 배정 · 거둔 것 되살아남 방지
 *   가짜 자료 · 외부망 차단.   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19216.js lumen_v19-216.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-216.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const V = (id, title, order, unitId) => ({ id, folderId: 'F1', unitId: unitId || '', order, title, youtubeId: 'aaaaaaaaaaa', durationSec: 300, quiz: [] });
const CAT = { folders: [{ id: 'F1', name: '공통수학1 판서', order: 1 }, { id: 'F9', name: '중3-2 판서', order: 2 }],
  units: [{ id: 'UOLD', folderId: 'F1', name: '12/1 수업', order: 1 }],
  videos: [V('A1', '공수1 (개념) p47 나머지정리 261124', 1, 'UOLD'), V('A2', '공수1 필수06 p51 나머지정리 261124', 2, 'UOLD'), V('A3', '공수1 발전07 p52 인수정리 261124', 3, 'UOLD'),
    V('B1', '공수1 (개념) p78 복소수 261201', 4), V('B2', '공수1 필수01 p79 복소수 261201', 5), V('M1', '공수1 마플 보기03 p127 판별식 261201', 6), V('Z1', '공수1 이것저것 261201', 7),
    { id: 'X1', folderId: 'F9', unitId: '', order: 1, title: '중3 원주각 260718', youtubeId: 'bbbbbbbbbbb', durationSec: 100, quiz: [] }] };
/* 가짜 교재 문항 목록: [단원차례, 종류, 번호, 쪽, 구간] */
const ROWS = [[2, '필수', '05', 50, '나머지정리와 인수정리'], [2, '필수', '06', 51, '나머지정리와 인수정리'], [2, '발전', '07', 52, '나머지정리와 인수정리'], [2, '필수', '10', 54, '나머지정리와 인수정리'],
  [3, '필수', '01', 66, '복잡한 식의 인수분해'], [4, '필수', '01', 79, '복소수'], [4, '필수', '02', 80, '복소수']];
const STU = [{ id: 's1', name: '가나다', lumen_rec_code: 'AAA111', grade: '고등학교 1학년', group: 'H1' }, { id: 's2', name: '라마바', lumen_rec_code: 'BBB222', grade: '고등학교 1학년', group: 'H1' }, { id: 's3', name: '사아자', lumen_rec_code: 'CCC333', grade: '고등학교 1학년', group: 'H1' }, { id: 's4', name: '차카타', lumen_rec_code: 'DDD444', grade: '중학교 3학년', group: 'M3' }];
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1400, height: 1000 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (x) => x.accept());
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(({ CAT, ROWS, STU }) => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.fetch = () => Promise.reject(new Error('외부망 차단')); window.T = { conf: '' }; window.confirm = (m) => { T.conf = m; return true; }; window.alert = (m) => { T.al = m; };
    students = STU;
    localStorage.setItem('lumen_vod_catalog', JSON.stringify(CAT)); localStorage.setItem('lumen_vod_assign', JSON.stringify({}));
    localStorage.setItem('vb216_book_mf3119992', JSON.stringify({ rows: ROWS }));
    VOD_CATALOG = null; VOD_ASSIGN = null; VOD_LOGS = []; vodEnsure(); VOD_SEL_FOLDER = 'F1'; VIEW = 'vod'; VOD_MODE = 'manage'; render();
    window.G = () => vodGroupedVideos('F1').map((g) => g.name + ':' + g.videos.map((v) => v.id).join(','));
    window.AS = () => JSON.parse(localStorage.getItem('lumen_vod_assign'));
  }, { CAT, ROWS, STU });
  await pg.waitForTimeout(400);
  t('부품이 붙음 · 왼쪽에 «묶음 배정» «학생별 배정» 버튼', await pg.evaluate(() => typeof vb216Bundle === 'function' && /묶음 배정/.test(document.body.innerText) && /학생별 배정/.test(document.body.innerText)));
  t('새 키가 동기화 목록에 있음', await pg.evaluate(() => SYNC_KEYS.indexOf('lumen_vod_x216') !== -1));
  const ps = await pg.evaluate(() => [vb216Parse('공수1 필수06 p51 나머지정리 261124'), vb216Parse('공수1 (개념) p47 나머지정리 261124'), vb216Parse('공수1 필수10,11 p54 인수정리 261124'), vb216Parse('공수1 마플 보기03 p127 판별식 261201')]);
  t('제목 읽기: 종류·번호·쪽·마플', ps[0].kind === '필수' && ps[0].nums[0] === 6 && ps[0].page === 51 && ps[0].topic === '나머지정리' && ps[1].kind === '개념' && ps[1].page === 47 && ps[2].nums.length === 2 && ps[2].label === '필수10·11' && ps[3].marple && ps[3].kind === '보기', JSON.stringify(ps));
  /* v19-217: 교재 문항 목록을 서버(getSupaClient)에서 받는다 — 기기에 받아 둔 것이 없을 때 */
  const ld = await pg.evaluate((ROWS) => new Promise((done) => { localStorage.removeItem('vb216_book_mf3119992'); VB216.books = {}; let asked = '';
    window.getSupaClient = () => ({ from: (tb) => ({ select: () => ({ eq: (c, k) => { asked = tb + ':' + k; return Promise.resolve({ data: [{ value: { '줄': ROWS } }], error: null }); } }) }) });
    vb216LoadBook('mf3119992', (b) => done({ asked, n: b ? b.secs.length : -1, cached: !!localStorage.getItem('vb216_book_mf3119992') })); }), ROWS);
  t('교재 문항 목록을 서버에서 받아 기기에 둠 (lumen_store · bank_examples_mf3119992)', ld.asked === 'lumen_store:bank_examples_mf3119992' && ld.n === 3 && ld.cached, JSON.stringify(ld));
  /* ① 나누기 */
  await pg.evaluate(() => { vodSetMode('bundle'); }); await pg.waitForTimeout(200);
  await pg.evaluate(() => vb216SplitOpen()); await pg.waitForTimeout(200);
  const pv = await pg.evaluate(() => document.body.innerText);
  t('① 나누기 미리보기: 묶음 2개 · 영상 5편 · 못 묶는 2편 · 학생앱 안내', /묶음 2개 · 영상 5편/.test(pv) && /못 묶는 영상 2편/.test(pv) && /학생앱 강의실 목록도/.test(pv), pv.slice(0, 300));
  await pg.evaluate(() => vb216SplitApply()); await pg.waitForTimeout(200);
  const g1 = await pg.evaluate(() => ({ g: G(), units: VOD_CATALOG.units.map((u) => u.name), moved: VOD_CATALOG.videos.filter((v) => v.movedAt).length, fb: vb216Fb('F1') }));
  t('① 적용: 교재 순서로 «나머지정리와 인수정리»(3) · «복소수»(2) · 나머지는 미분류 · 빈 옛 단원 삭제', g1.g[0] === '나머지정리와 인수정리:A1,A2,A3' && g1.g[1] === '복소수:B1,B2' && /M1,Z1/.test(g1.g[2]) && g1.units.indexOf('12/1 수업') === -1 && g1.moved === 5 && g1.fb.auto === 1, JSON.stringify(g1));
  /* ② 묶음째 내주기 / 거두기 */
  await pg.evaluate(() => { document.querySelectorAll('.vb216-ck')[0].click(); }); await pg.waitForTimeout(100);
  await pg.evaluate(() => { vb216Tog('grp', 'H1'); vb216Do('give'); }); await pg.waitForTimeout(100);
  const a1 = await pg.evaluate(() => ({ a: AS(), msg: document.getElementById('vb216-msg').innerText, txt: document.body.innerText }));
  t('② 묶음 체크 → 반 H1 → 내주기: 3편 × 3명 · 메시지 · «3명에게 내줌» 표시 · 되돌리기', ['A1', 'A2', 'A3'].every((k) => a1.a[k].codes.length === 3) && !a1.a.B1 && /내줬어요/.test(a1.msg) && /되돌리기/.test(a1.msg) && /3명에게 내줌/.test(a1.txt), JSON.stringify(a1.a) + a1.msg);
  await pg.evaluate(() => { VB216.grp = {}; VB216.pick = { CCC333: true }; vb216Do('take'); }); await pg.waitForTimeout(100);
  const a2 = await pg.evaluate(() => ({ a: AS(), x: JSON.parse(localStorage.getItem('lumen_vod_x216')) }));
  t('② 한 명 거두기: 3편에서 빠짐 · 거둔 시각 기록', ['A1', 'A2', 'A3'].every((k) => a2.a[k].codes.length === 2 && a2.a[k].codes.indexOf('CCC333') === -1) && !!a2.x.off.A1.CCC333 && !!a2.x.on.A1.AAA111, JSON.stringify(a2.x.off));
  await pg.evaluate(() => vb216Undo()); await pg.waitForTimeout(100);
  t('② 되돌리기: 다시 3명', await pg.evaluate(() => AS().A1.codes.length === 3));
  await pg.evaluate(() => { VB216.pick = { CCC333: true }; vb216Do('take'); }); await pg.waitForTimeout(100);
  /* ⑤ 다른 기기의 옛 사본이 거둔 학생을 되살리지 못함 */
  const m1 = await pg.evaluate(() => { const cloud = AS(); cloud.A1.codes.push('CCC333'); safePullSetItem('lumen_vod_assign', JSON.stringify(cloud)); return AS().A1.codes; });
  t('⑤ 서버에서 내려온 배정에 거둔 학생이 있어도 걸러 냄', m1.indexOf('CCC333') === -1 && m1.length === 2, JSON.stringify(m1));
  const m2 = await pg.evaluate(() => { const x = JSON.parse(localStorage.getItem('lumen_vod_x216')); const later = new Date(Date.now() + 60000).toISOString(); const cloud = { off: {}, on: { A1: { CCC333: later } }, gone: {}, arch: {}, fb: {} }; safePullSetItem('lumen_vod_x216', JSON.stringify(cloud)); const y = JSON.parse(localStorage.getItem('lumen_vod_x216')); const a = AS(); a.A1.codes.push('CCC333'); safePullSetItem('lumen_vod_assign', JSON.stringify(a)); return { on: y.on.A1.CCC333 === later, off: !!y.off.A1.CCC333, keptOther: !!y.off.A2.CCC333, codes: AS().A1.codes, fb: y.fb.F1 }; });
  t('⑤ 다른 기기가 «나중에 다시 내줌» → 그쪽을 따름 · 내 기록(다른 영상·폴더 설정)은 합쳐짐', m2.on && m2.off && m2.keptOther && m2.codes.indexOf('CCC333') !== -1 && m2.fb.auto === 1, JSON.stringify(m2));
  await pg.evaluate(() => { vb216Take(['A1'], ['CCC333']); VOD_ASSIGN = null; vodEnsure(); render(); });
  /* ④ 자동 따라가기 + 새 영상 자동 배치 */
  t('④ 예전부터 있던 «안 내준 영상»(B1·B2·M1)은 자동으로 내주지 않음', await pg.evaluate(() => { vb216Give(['B1'], ['AAA111']); render(); const a = AS(); const ok = !a.B2 && !a.M1; vb216Take(['B1'], ['AAA111']); return ok; }));
  await pg.evaluate(() => { VOD_CATALOG.videos.push({ id: 'A4', folderId: 'F1', unitId: '', order: 99, title: '공수1 필수10 p54 인수정리 261208', youtubeId: 'ccccccccccc', durationSec: 200, quiz: [], created_at: new Date(Date.now() + 5000).toISOString() }); vodSaveCatalog(); render(); }); await pg.waitForTimeout(200);
  const f1 = await pg.evaluate(() => ({ g: G()[0], a: AS().A4 }));
  t('④ 미분류로 올린 새 영상이 제 묶음에 들어가고, 그 묶음을 다 받은 2명에게 따라감', f1.g === '나머지정리와 인수정리:A1,A2,A3,A4' && !!f1.a && f1.a.codes.slice().sort().join() === 'AAA111,BBB222', JSON.stringify(f1));
  await pg.evaluate(() => { vb216Take(['A4'], ['BBB222']); render(); }); await pg.waitForTimeout(100);
  t('④ 따라간 영상을 한 명에게서 거두면 다시 따라붙지 않음', await pg.evaluate(() => AS().A4.codes.join() === 'AAA111'));
  await pg.evaluate(() => { vb216ToggleFollow(); VOD_CATALOG.videos.push({ id: 'B3', folderId: 'F1', unitId: '', order: 100, title: '공수1 필수02 p80 복소수 261208', youtubeId: 'ccccccccccc', durationSec: 200, quiz: [], created_at: new Date(Date.now() + 5000).toISOString() }); vb216Give(['B1', 'B2'], ['AAA111']); vodSaveCatalog(); render(); }); await pg.waitForTimeout(200);
  const f2 = await pg.evaluate(() => ({ g: G()[1], a: AS().B3, txt: document.body.innerText }));
  t('④ «자동 내주기: 끔»이면 묶음에는 들어가되 내주지 않음', f2.g === '복소수:B1,B2,B3' && !f2.a && /자동 내주기: 끔/.test(f2.txt), JSON.stringify(f2));
  await pg.evaluate(() => vb216ToggleFollow());
  /* ③ 보관함 */
  await pg.evaluate(() => { VB216.sel = {}; VB216.vsel = { A3: true }; vb216Do('arch'); }); await pg.waitForTimeout(150);
  const r1 = await pg.evaluate(() => ({ g: G()[0], codes: AS().A3.codes, arch: vb216X().arch.A3, still: VOD_CATALOG.videos.some((v) => v.id === 'A3'), txt: document.body.innerText, conf: T.conf }));
  t('③ 보관: 목록에서 빠지고 배정 비움(받았던 2명 기억) · 영상은 남음 · 보관함 1', r1.g === '나머지정리와 인수정리:A1,A2,A4' && r1.codes.length === 0 && r1.arch.a === 1 && r1.arch.kept.length === 2 && r1.still && /보관함 1/.test(r1.txt) && /보관함으로 옮길까요/.test(r1.conf), JSON.stringify(r1.arch));
  t('③ 보관한 영상에는 자동 따라가기가 다시 붙지 않음', await pg.evaluate(() => { render(); return AS().A3.codes.length === 0; }));
  await pg.evaluate(() => { vb216SetView('arch'); }); await pg.waitForTimeout(150);
  const r2 = await pg.evaluate(() => { const tx = document.body.innerText; VB216.asel = { A3: true }; window.prompt = () => '네'; vb216ArchDo('del'); return { tx, still: VOD_CATALOG.videos.some((v) => v.id === 'A3'), al: T.al }; });
  t('③ 보관함 화면 · «삭제»라고 안 쓰면 안 지워짐', /보관함 · 1편/.test(r2.tx) && /받았던 학생 2명/.test(r2.tx) && r2.still && /지우지 않았어요/.test(r2.al || ''), JSON.stringify(r2.al));
  await pg.evaluate(() => { VB216.asel = { A3: true }; vb216ArchDo('back'); }); await pg.waitForTimeout(150);
  t('③ 되살리기: 받았던 2명에게 다시 · 목록에 돌아옴', await pg.evaluate(() => AS().A3.codes.length === 2 && G()[0] === '나머지정리와 인수정리:A1,A2,A3,A4'));
  await pg.evaluate(() => { vb216Archive(['Z1']); VB216.asel = { Z1: true }; window.prompt = () => '삭제'; vb216ArchDo('del'); }); await pg.waitForTimeout(150);
  const r3 = await pg.evaluate(() => { const gone = !VOD_CATALOG.videos.some((v) => v.id === 'Z1'); const cloud = JSON.parse(localStorage.getItem('lumen_vod_catalog')); cloud.videos.push({ id: 'Z1', folderId: 'F1', unitId: '', order: 7, title: '공수1 이것저것 261201' }); safePullSetItem('lumen_vod_catalog', JSON.stringify(cloud)); return { gone, back: JSON.parse(localStorage.getItem('lumen_vod_catalog')).videos.some((v) => v.id === 'Z1'), x: !!vb216X().gone.Z1 }; });
  t('③ «삭제» 입력 → 완전 삭제 · 서버 옛 사본이 되살리지 못함', r3.gone && !r3.back && r3.x, JSON.stringify(r3));
  /* 다시 찍은 영상 */
  await pg.evaluate(() => { VOD_CATALOG.videos.push({ id: 'A2N', folderId: 'F1', unitId: '', order: 101, title: '공수1 필수06 p51 나머지정리 261212', youtubeId: 'ddddddddddd', durationSec: 250, quiz: [], created_at: new Date(Date.now() + 5000).toISOString() }); vodSaveCatalog(); vb216SetFb('F1', { follow: 0 }); vb216SetView('list'); }); await pg.waitForTimeout(200);
  const d1 = await pg.evaluate(() => { const tx = document.body.innerText; vb216Swap('A2N'); return { tx, a: AS(), arch: vb216IsArch('A2'), g: G()[0] }; });
  t('다시 찍은 영상 알림 → 바꾸기: 옛 영상 받은 2명에게 새 영상 · 옛것 보관', /다시 찍은 영상/.test(d1.tx) && d1.a.A2N.codes.length === 2 && d1.arch && d1.a.A2.codes.length === 0 && /A2N/.test(d1.g) && !/A2,/.test(d1.g), JSON.stringify(d1.g));
  /* ④ 학생별 배정 */
  await pg.evaluate(() => { VOD_LOGS = [{ video_id: 'B1', student_code: 'AAA111', completed: true, watched_sec: 300, max_position_sec: 300 }, { video_id: 'B2', student_code: 'AAA111', completed: true, watched_sec: 300, max_position_sec: 300 }, { video_id: 'B3', student_code: 'AAA111', completed: true, watched_sec: 200, max_position_sec: 200 }]; window.vodLoadLogs = function () {}; vodSetMode('bystu'); }); await pg.waitForTimeout(200);
  const s1 = await pg.evaluate(() => ({ tx: document.body.innerText, n: document.querySelectorAll('.vb216-stu').length, stu: VB216.stu }));
  t('학생별 배정: 반 H1 학생 3명 · 첫 학생의 묶음별 진도(복소수 3편 다 봄 — 따라간 새 영상 포함)', s1.n === 3 && s1.stu === 'AAA111' && /3편 다 봄/.test(s1.tx) && /받은 묶음 2개/.test(s1.tx), s1.tx.slice(0, 500));
  await pg.evaluate(() => vb216StuSweep()); await pg.waitForTimeout(100);
  const s2 = await pg.evaluate(() => ({ a: AS(), conf: T.conf }));
  t('«다 본 묶음 한 번에 거두기»: 복소수만 거둠 · 덜 본 묶음은 그대로', s2.a.B1.codes.indexOf('AAA111') === -1 && s2.a.A1.codes.indexOf('AAA111') !== -1 && /다 본 묶음 1개/.test(s2.conf), s2.conf);
  await pg.evaluate(() => { vb216PickStu('CCC333'); vb216StuSame(); }); await pg.waitForTimeout(100);
  const s3 = await pg.evaluate(() => AS());
  t('«반과 똑같이 맞추기»: 같은 반 절반 이상이 받은 영상만 내줌', s3.A1.codes.indexOf('CCC333') !== -1 && s3.A2N.codes.indexOf('CCC333') !== -1 && s3.B1.codes.indexOf('CCC333') === -1, JSON.stringify(s3));
  await pg.evaluate(() => { const g = vodGroupedVideos('F1')[1]; vb216StuAct('give', 'F1', g.uid); vb216StuOne('B1'); }); await pg.waitForTimeout(100);
  const s4 = await pg.evaluate(() => AS());
  t('학생 화면에서 묶음 내주기 · 한 편 거두기', s4.B2.codes.indexOf('CCC333') !== -1 && s4.B1.codes.indexOf('CCC333') === -1, JSON.stringify([s4.B1, s4.B2]));
  /* 옛 화면 그대로 · 저장 모양 그대로 */
  await pg.evaluate(() => { vodSetMode('manage'); }); await pg.waitForTimeout(200);
  const k = await pg.evaluate(() => { const a = AS(); return { keys: Object.keys(a.A1).sort().join(), man: /강의 관리/.test(document.body.innerText), mon: (vodSetMode('monitor'), true) }; });
  t('배정 저장 모양은 {codes,due} 그대로 · 강의 관리/모니터링 화면 그대로 열림', k.keys === 'codes,due' && k.man && k.mon, JSON.stringify(k));
  await pg.evaluate(() => { VOD_SEL_FOLDER = 'F9'; vodSetMode('bundle'); vb216SplitOpen(); }); await pg.waitForTimeout(200);
  t('교재를 모르는 폴더: 나누기 창이 «지금 단원 그대로» 안내', await pg.evaluate(() => /맞는 교재 문항 목록이 없어요/.test(document.body.innerText)));
  t('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '));
  console.log('\n결과: ' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
