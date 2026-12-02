#!/usr/bin/env node
/* 학원앱 v19-205 검사 — 💳 결제선생 자료 가져오기(반자동) · 아래 v19-202/200/190 검사 그대로
 * 학원앱 v19-202 검사 — 🚨 이탈 방지(위험 신호 2판 · 📞 브리핑 · 🎉 성과 알림) · 아래 v19-200/190 검사 그대로
 * 학원앱 v19-200 검사 — 🚑 따로 추가한 학생만 만들기 단추 (아래 v19-190 검사 전부 그대로)
 * 학원앱 v19-190 검사 — 🚑 학생 서랍 안내문 · 예상 표 고른 줄 노랗게 (test_v19188 틀 그대로)
 * (v19-189) 카드 보기 → 도구함 «보기 방식» · 도구함 폭 2배
 * (v19-188) 리커버리 보드: 모든 줄 주간 점수 · 기준 통과 학생도 (test_v19181 틀 그대로 + 학생 S9(중2·M4·주간 95점·단원 문제없음) 추가)
 * (아래는 v19-174/181 원래 설명) 학원앱 v19-174 검사 — 🚑 리커버리 보드 2판 (docs/recovery_tab_contract.md §9 · 시안 docs/mockup_recovery_compact.html)
 *   가짜 서버(lumen_store: or_studentdb 8명 · rc_config · rc_state · naver_bookings · mf_weekly · mf_progress · mf_books / mf_students 표) · 외부망 전부 차단
 *   가짜 이름 ○○○1~8 · 월수금 반(M4·M7·H1) · 화목토 반(T630·T5·T730) · 요일 없는 반(X1 → 그 밖) · 초·중·고 섞어
 *   ① 줄 표 · 묶음 머리·소제목·인원 ② 2분할(1400px) / 한 기둥(1100px) ③ 날짜 표기(매쓰플랫 채점일) ④ 보기 칩 거르기 · 묶음 토글 → localStorage rc_board_view
 *   ⑤ 호출 토글 → rc_state(기존 길) ⑥ 완료 줄 회색 맨 아래 ⑦ 서랍(학생 칸 · 시간 칩 → rcSetSlot · ✅ 완료) ⑧ 띠 접힘 기본 · 📌 기억
 *   ⑨ 적중 분석·백지테스트 띠·서랍(회귀) ⑩ 1024~1279 FAB 그대로 ⑪ 카드 보기 되돌림 ⑫ 실서버 쓰기 없음 · 페이지 오류 없음
 *   실행: SP=<임시폴더> NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19181.js lumen_v19-181.html [그림.png] */
const { chromium } = require('playwright');
const PSV4 = require('../../payssam_v4.js');
const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-181.html');
const SHOT = process.argv[3] || '';
const WANT = (FILE.match(/v19-\d+/) || ['v19-181'])[0];
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await br.newContext({ viewport: { width: 1400, height: 950 } });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message))); pg.on('dialog', (d) => d.accept());
  const reqs = []; let faked = false; await pg.route(/^https?:\/\//, (r) => { reqs.push((faked ? 'after:' : 'boot:') + r.request().method() + ' ' + r.request().url()); r.abort(); });
  await pg.addInitScript(() => {
    window.__W = []; window.__STORE = {}; window.__TABLES = {};
    const mk = (tbl) => { const b = { f: [], op: 'select', select() { return b; }, eq(k, v) { if (k === 'key') b.f.push((x) => x === v); return b; }, in(k, a) { if (k === 'key') b.f.push((x) => a.indexOf(x) >= 0); return b; }, like() { return b; }, ilike() { return b; }, or() { return b; }, order() { return b; }, limit() { return b; }, range() { return b; }, gte() { return b; }, gt() { return b; }, lt() { return b; }, lte() { return b; }, neq() { return b; }, not() { return b; }, is() { return b; }, filter() { return b; }, match() { return b; }, single() { return b; }, maybeSingle() { return b; },
      update() { b.op = 'u'; return b; }, delete() { b.op = 'd'; return b; }, insert() { return Promise.resolve({ error: null }); },
      upsert(row) { (Array.isArray(row) ? row : [row]).forEach((r) => { window.__W.push({ tbl, key: r.key, value: JSON.parse(JSON.stringify(r.value === undefined ? null : r.value)) }); if (tbl === 'lumen_store' && r.key === 'ws_make_req') window.__STORE[r.key] = JSON.parse(JSON.stringify(r.value)); }); return Promise.resolve({ error: null }); },
      then(r, j) { let data = [];
        if (b.op === 'select') { if (tbl === 'lumen_store') data = Object.keys(window.__STORE).filter((k) => b.f.every((fn) => fn(k))).map((k) => ({ key: k, value: JSON.parse(JSON.stringify(window.__STORE[k])) })); else data = JSON.parse(JSON.stringify(window.__TABLES[tbl] || [])); }
        return Promise.resolve({ data, error: null }).then(r, j); } }; return b; };
    window.__FAKE = () => ({ from: mk, rpc: () => Promise.resolve({}), channel: () => ({ on() { return this; }, subscribe() { return this; } }), removeChannel() {}, storage: { from: () => ({ upload: () => Promise.resolve({}), getPublicUrl: () => ({ data: { publicUrl: '' } }) }) } });
  });
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  /* 부팅 때 시작된 진짜 서버 읽기(진도·주간테스트·명예의 전당·잠금)가 다 끝난 뒤에 가짜를 심는다 — 늦게 끝난 읽기가 빈 목록으로 덮지 않게 */
  await pg.waitForFunction(() => typeof BP !== 'undefined' && BP.loaded && typeof WK !== 'undefined' && WK.loaded, null, { timeout: 20000 }).catch(() => {});
  for (let i = 0; i < 12; i++) { const n = reqs.length; await pg.waitForTimeout(1500); if (reqs.length === n) break; }   /* 1.5초 동안 요청이 없을 때까지 */

  /* ── 가짜 자료 심기 ── */
  const FX = await pg.evaluate(() => {
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    const add = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
    const today = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10);
    const wk = rcWeekKey(), recDt = add(today, 1), tD = add(today, -4), tD2 = add(today, -6);
    const nm = (n) => '○○○' + n;
    const STU = [
      { id: 'S1', name: nm(1), grade: '중학교 2학년', group: 'M4', lumen_rec_code: 'AAA111' },
      { id: 'S2', name: nm(2), grade: '중학교 2학년', group: 'M4', lumen_rec_code: 'AAA222' },
      { id: 'S3', name: nm(3), grade: '중학교 1학년', group: 'M7', lumen_rec_code: 'AAA333' },
      { id: 'S4', name: nm(4), grade: '고등학교 1학년', group: 'H1', lumen_rec_code: 'AAA444' },
      { id: 'S5', name: nm(5), grade: '초등학교 6학년', group: 'T630', lumen_rec_code: 'BBB555' },
      { id: 'S6', name: nm(6), grade: '초등학교 6학년', group: 'T5', lumen_rec_code: 'BBB666' },
      { id: 'S7', name: nm(7), grade: '중학교 3학년', group: 'T730', lumen_rec_code: 'BBB777' },
      { id: 'S8', name: nm(8), grade: '중학교 2학년', group: 'X1', lumen_rec_code: 'CCC888' },
      { id: 'S9', name: nm(9), grade: '중학교 2학년', group: 'M4', lumen_rec_code: 'DDD999' }];
    students.length = 0; STU.forEach((s) => students.push(JSON.parse(JSON.stringify(s))));
    window.__TABLES.mf_students = STU.map((s, i) => ({ mf_student_id: 'M' + (i + 1), name: s.name, lumen_rec_code: s.lumen_rec_code }));
    groupDays = { M4: [1, 3, 5], M7: [1, 3, 5], H1: [1, 3, 5], T630: [2, 4, 6], T5: [2, 4, 6], T730: [2, 4, 6] };
    const sn = (n, grade, score) => ({ name: nm(n), group: '', grade, score, rx: [], holes: 0, rxN: 0, units: [] });
    const calls = {};
    calls[wk] = {
      S1: { on: true, snap: sn(1, '중학교 2학년', 52) },
      S2: { on: true, snap: sn(2, '중학교 2학년', 48) },
      S3: { on: true, slot: '11:00', slotSrc: 'manual', snap: sn(3, '중학교 1학년', 55) },
      S5: { on: true, done: today, slot: '10:00', snap: sn(5, '초등학교 6학년', 62) },
      S7: { on: true, slot: '13:00', slotSrc: 'naver', snap: sn(7, '중학교 3학년', 57) } };
    const dates = {}; dates[wk] = recDt;
    const W = (sid, score, date, wrong) => ({ sid, score, correct: Math.round(score / 5), total: 20, date, wrongConcepts: wrong || [] });
    const bk = (id, k, date, start, cancelled) => ({ id, item: { id: 'Irec', name: '리커버리 클래스', kind: 'recovery' }, status: cancelled ? { k: 'cancelled', label: '취소' } : { k: 'confirmed', label: '확정' }, date, start, end: '', match: { stKey: k, how: 'phone' } });
    Object.assign(window.__STORE, {
      or_studentdb: STU,
      rc_config: { minScore: 60, minUnit: 70, elem6Score: 75, weeks: 3, slots: ['10:00', '11:00', '13:00'], range: null },
      rc_state: { calls, dates, periods: {} },
      lumen_group_days: groupDays,
      mf_weekly: { tests: [
        { wid: 21, key: 'w21', type: 'WEEKLY', title: '중2 주간', date: tD, students: [W('M1', 52, tD, [{ id: 'c1', n: '일차함수', cnt: 3 }]), W('M2', 48, tD), W('M8', 58, tD), W('M9', 95, tD)] },
        { wid: 22, key: 'w22', type: 'WEEKLY', title: '중1 주간', date: tD2, students: [W('M3', 55, tD2)] },
        { wid: 23, key: 'w23', type: 'WEEKLY', title: '초6 주간', date: tD, students: [W('M5', 62, tD), W('M6', 88, tD)] },
        { wid: 24, key: 'w24', type: 'WEEKLY', title: '중3 주간', date: tD2, students: [W('M7', 57, tD2)] },
        { wid: 25, key: 'w25', type: 'CHAPTER', title: '단원 TEST 다항식', date: tD, students: [W('M4', 54, tD)] }] },
      mf_progress: { byStudent: {
        M1: { b1: { lastDate: today, chapters: [{ n: '일차함수', total: 10, correct: 6, minP: 22, maxP: 41 }] } },
        M6: { b2: { lastDate: today, chapters: [{ n: '분수의 나눗셈', total: 10, correct: 6, minP: 8, maxP: 19 }] } } } },
      mf_books: { books: { b1: { n: '개념+유형 중2-1' }, b2: { n: '초6 기본' } } },
      naver_bookings: { at: new Date().toISOString(), ok: true, items: [], bookings: [ bk('b1', 'S1', recDt, '10:00'), bk('b7', 'S7', recDt, '13:00', true) ] },
      naver_booking_links: {} });
    window.getSupaClient = window.__FAKE; try { _supaClient = window.__FAKE(); } catch (e) {}
    /* 안전망: 부팅 때 시작돼 아직 안 끝난 진짜 bpLoad 가 빈 목록으로 덮는 것을 막는다 (검사용) */
    (function(){ var v = BP.mfList; Object.defineProperty(BP, 'mfList', { get() { return v; }, set(x) { if (x && x.length) v = x; }, configurable: true }); })();
    /* 좁은 모니터 자동 축소(zoom .85)를 끄고 CSS px 그대로 잰다 — 2분할 기준은 가운데 칸 980px */
    document.body.style.zoom = '1'; document.body.style.setProperty('--lz', '1');
    try { localStorage.removeItem('rc_board_view'); localStorage.removeItem('l3_tools_pin'); } catch (e) {}
    RC.loaded = false; RC.view = 'board'; RC.cfg.slots = ['10:00', '11:00', '13:00']; BP.loaded = false; WK.loaded = false;
    NBK.loaded = false; NBK.at = 0; NBK.loading = false; NBK.data = null;
    RCWS.made = { S1: { wk, wsId: 8466, n: 30, parts: { twin: 10, tb: 8, book: 8, boost: 4 } } }; RCWS.loaded = true;
    window.__W.length = 0;
    VIEW = 'recovery'; render();
    return { today, wk, recDt, tD, tD2 };
  });
  faked = true;
  await pg.waitForTimeout(1800);
  await pg.evaluate(() => render()); await pg.waitForTimeout(400);
  const q = (fn, arg) => pg.evaluate(fn, arg);
  const W = () => q(() => window.__W.filter((x) => x && x.key === 'ws_make_req').map((x) => x.value));
  t('버전 ' + WANT, (await q(() => APP_VER)) === WANT);
  await q(() => { RB174.sel = 'S1'; RB174.kind = 'stu'; RB174.open = true; render(); }); await pg.waitForTimeout(300);
  const nb = await q(() => { const b = document.querySelector('[data-rv190-note="S1"]'); if (!b) return null; const ta = b.querySelector('textarea'); return { txt: ta ? ta.value : '', id: ta ? ta.id : '', copy: !!b.querySelector('[data-rv190-copy]'), before: !!(b.nextElementSibling && b.nextElementSibling.classList.contains('rb174-acts')), same: ta ? ta.value === r145Text(rcConfirmed().filter((c) => c.k === 'S1')[0]) : false }; });
  t('호출 확정 S1 서랍에 «📨 학부모 안내문» · 전체 창과 같은 글 · 복사 단추 · 동작 줄 바로 위', !!nb && nb.same && /○○1/.test(nb.txt) && nb.copy && nb.before && /^l3r-note-/.test(nb.id), JSON.stringify(nb && { id: nb.id, copy: nb.copy, before: nb.before, same: nb.same, head: nb.txt.slice(0, 40) }));
  await q(() => { RB174.sel = 'S6'; render(); }); await pg.waitForTimeout(200);
  t('호출 안 한 S6 서랍에는 안내문 없음', await q(() => !!document.querySelector('[data-rb174-stu]') && !document.querySelector('[data-rv190-note]')), '');
  const mk = await q(() => { const h = '<table><tr data-rw155-est="S1"><td>a</td></tr><tr data-rw155-est="S2"><td>b</td></tr></table>'; const o = rv190Mark(h, 'S2'); const box = document.createElement('div'); box.innerHTML = o; const r = box.querySelector('[data-rv190-sel]'); return { key: r ? r.getAttribute('data-rw155-est') : '', n: box.querySelectorAll('[data-rv190-sel]').length, none: rv190Mark(h, '') === h }; });
  t('예상 표: 고른 학생 줄만 노랗게(rv190Mark)', mk.key === 'S2' && mk.n === 1 && mk.none, JSON.stringify(mk));
  await q(() => { RB174.sel = 'S1'; render(); }); await pg.waitForTimeout(200);
  const live = await q(() => { const rows = document.querySelectorAll('[data-rw155-est]'); const s = document.querySelector('[data-rw155-est][data-rv190-sel]'); return { rows: rows.length, sel: s ? s.getAttribute('data-rw155-est') : '' }; });
  t('실제 화면: 예상 표가 그려졌으면 S1 줄 노랗게', live.rows === 0 || live.sel === 'S1', JSON.stringify(live));
  /* v19-200 */
  const b0 = await q(() => { RCWS.made = {}; const h = l3rMakeBox(); return /⚡ 확정 전원 학습지 생성/.test(h) && !/rn200-who/.test(h); });
  t('v19-200 아무도 안 만들었으면 단추 그대로 «⚡ 확정 전원»', b0, '');
  const b1 = await q(() => { const c = rcConfirmed().filter((x) => !(x.e && x.e.done)); const wk = rcWeekKey(); RCWS.made = {}; RCWS.made[c[0].k] = { wk, wsId: 1, n: 20 };
    const h = l3rMakeBox(); const d = document.createElement('div'); d.innerHTML = h; const b = d.querySelector('#l3r-all'); const w = d.querySelector('#rn200-who');
    return { n: c.length, btn: b && b.textContent, dis: b && b.disabled, who: w && w.textContent, first: c[0].name }; });
  t('v19-200 한 명 만들었으면 «➕ 새로 추가한 n-1명만 만들기» · 아래 «아직: 이름 | 만든 학생 1명»', !!b1.btn && new RegExp('새로 추가한 ' + (b1.n - 1) + '명만 만들기').test(b1.btn) && !b1.dis && /아직:/.test(b1.who) && /만든 학생 1명/.test(b1.who) && b1.who.indexOf(b1.first) < 0, JSON.stringify(b1));
  const b2 = await q(() => { const wk = rcWeekKey(); RCWS.made = {}; rcConfirmed().forEach((x) => { RCWS.made[x.k] = { wk, wsId: 1 }; }); const d = document.createElement('div'); d.innerHTML = l3rMakeBox(); const b = d.querySelector('#l3r-all'); return { btn: b && b.textContent, dis: b && b.disabled }; });
  t('v19-200 모두 만들었으면 «✅ 확정 n명 모두 만듦» 누를 수 없음', /모두 만듦/.test(b2.btn) && b2.dis, JSON.stringify(b2));
  const b3 = await q(() => { const wk = rcWeekKey(); RCWS.made = {}; rcConfirmed().forEach((x) => { RCWS.made[x.k] = { wk: '2000-01-01', wsId: 1 }; }); return /⚡ 확정 전원/.test(l3rMakeBox()); });
  t('v19-200 지난주 학습지는 이번 주 만든 것으로 안 셈', b3, '');
  await q(() => { RCWS.made = {}; render(); });
  /* ── v19-202 이탈 방지 ── */
  const c0 = await q(() => {
    const kst = (n) => new Date(Date.now() + 9 * 3600000 - n * 86400000).toISOString().slice(0, 10);
    const S = (id) => students.find((x) => x.id === id);
    S('S1').lumen_planner = { [kst(1)]: 9, [kst(2)]: 8 }; S('S2').lumen_planner = { [kst(10)]: 7, [kst(12)]: 8 }; S('S8').lumen_planner = { [kst(0)]: 6 }; S('S9').lumen_planner = { [kst(1)]: 9 };
    CG.race = { from: '2026-10-01', mid: [ { code: 'AAA111', gr: '중2', n: 2000, ok: 1200, rate: 60, days: 30 }, { code: 'AAA222', gr: '중2', n: 500, ok: 425, rate: 85 }, { code: 'CCC888', gr: '중2', n: 1500, ok: 1200, rate: 80 }, { code: 'DDD999', gr: '중2', n: 800, ok: 720, rate: 90 } ] };
    CG.prank = { ranking: [ { code: 'AAA111', weekly: 5 }, { code: 'DDD999', weekly: 8 } ] }; CG.busy = false;
    schoolScores = { S9: [ { examDate: '2026-07-01', examType: '기말고사', semester: { term: '1학기' }, subjects: [{ name: '수학', score: 78 }], createdAt: '2026-07-02T00:00:00Z' }, { examDate: kst(1), examType: '중간고사', semester: { term: '2학기' }, subjects: [{ name: '수학', score: 92 }], createdAt: new Date(Date.now() - 3 * 3600000).toISOString() } ] };
    const sig = (id) => (riskOf(S(id)) || []).map((x) => x.k + ':' + x.sev);
    return { s1: sig('S1'), s2: sig('S2'), s8: sig('S8'), s9: sig('S9'), wins: cgWins().map((w) => w.st.id + ':' + w.from + '>' + w.to), noSc: cgNoScore(S('S1')) }; });
  t('v19-202 S1 많이 푸는데 많이 틀림(2000문항 · 60%)', c0.s1.indexOf('many:1') >= 0 && c0.s1.indexOf('wzero:1') < 0, JSON.stringify(c0.s1));
  t('v19-202 S2 플래너 끊김 10일 → 🔴', c0.s2.indexOf('plan:2') >= 0, JSON.stringify(c0.s2));
  t('v19-202 S8 이번 달 주간 점수 없음 → 🟡 주간 점수 0 (달 10일 뒤에만) · 많이틀림 아님', (new Date(Date.now() + 9 * 3600000).getUTCDate() > 10 ? c0.s8.indexOf('wzero:1') >= 0 : c0.s8.indexOf('wzero:1') < 0) && c0.s8.indexOf('many:1') < 0, JSON.stringify(c0.s8));
  t('v19-202 S9 신호 없음(새 신호 기준) · 성과: 78→92', c0.s9.every((x) => !/^(many|wzero|plan)/.test(x)) && c0.wins.indexOf('S9:78>92') >= 0, JSON.stringify(c0));
  t('v19-202 2학기 학교 성적 없는 중학생 → 기록 없음', c0.noSc === true, '');
  const c1 = await q(() => { VIEW = 'risk'; CG.tab = 'risk'; CG.brief = ''; render(); const C = document.getElementById('CONTENT') || document.body;
    return { tabs: !!C.querySelector('.cg-tabs'), bb: C.querySelectorAll('.cg-bb').length, txt: C.textContent }; });
  t('v19-202 위험 신호 화면: 탭 · 📞 브리핑 단추 · 새 신호 글', c1.tabs && c1.bb >= 2 && /많이 푸는데 많이 틀림/.test(c1.txt) && /플래너 끊김/.test(c1.txt), JSON.stringify({ tabs: c1.tabs, bb: c1.bb }));
  const c2 = await q(() => { cgBrief('S1'); const b = document.getElementById('cg-brief'); return b ? { dont: !!b.querySelector('.cg-dont'), txt: b.textContent } : null; });
  t('v19-202 S1 브리핑: «공부량이 적다» 금지 · 2,000문항 · 학년 순위', !!c2 && c2.dont && /공부량이 적다/.test(c2.txt) && /2,000문항/.test(c2.txt) && /학년 4명 중 1위/.test(c2.txt), c2 && c2.txt.slice(0, 200));
  const c3 = await q(() => { cgBrief('S2'); const b = document.getElementById('cg-brief'); const r = b ? !b.querySelector('.cg-dont') : null; cgBrief(''); return r; });
  t('v19-202 S2(적게 푼 학생) 브리핑엔 금지 경고 없음', c3 === true, String(c3));
  const c4 = await q(() => { CG.tab = 'win'; render(); const ta = document.getElementById('cg-msg'); const ok = ta && !document.getElementById('cg-copy').disabled;
    ta.value = '서윤이 92점! 다만 서술형은 아직 부족해서 보충 수업을'; cgMsgInput(ta); const ban = document.getElementById('cg-ban').textContent, dis = document.getElementById('cg-copy').disabled; CG.tab = 'risk'; return { ok, ban, dis, rows: document.querySelectorAll('.cg-win').length }; });
  t('v19-202 성과 알림: 처음 글은 복사 가능 · «다만·부족·보충» 넣으면 빨갛게 + 복사 막힘', c4.ok && c4.dis && /다만/.test(c4.ban) && /부족/.test(c4.ban) && /보충/.test(c4.ban) && c4.rows >= 1, JSON.stringify(c4));
  const c5 = await q(() => { VIEW = 'home'; render(); const e = document.querySelector('.cg-home'); const r = e ? e.textContent : ''; VIEW = 'recovery'; render(); return r; });
  t('v19-202 홈 «챙길 학생 · 축하할 학생» 한 줄', /챙길 학생/.test(c5) && /축하할 학생 1/.test(c5), c5);
  t('v19-202 서버 쓰기 없음(ws_make_req 빼고)', (await q(() => window.__W.filter((x) => x.key !== 'ws_make_req' && x.tbl === 'lumen_store' && /^(race|planner|school|cg)/.test(x.key || '')).length)) === 0, '');
  /* ── v19-205 ── */
  const pl = PSV4.transform([{ paymentId: 1, approvedAt: '2026-11-03 10:00:00', paymentTotalAmount: 300000, hissamStudentName: '○○1', hissamStudentSeq: 7, paymentSearchStatus: 'PAYMENT' }], [{ seq: 1, customerName: '○○1', amount: 300000, registerDatetime: '2026-09-01 10:00:00', studentSeq: 7, studentUseFlag: true }, { seq: 2, customerName: '○○2', amount: 320000, registerDatetime: '2026-09-01 10:00:00', studentSeq: 8, studentUseFlag: true }], '2026-12-01T05:00:00.000Z', 4);
  const p1 = await q(() => { VIEW = 'tuition'; render(); return { btn: !!(document.getElementById('tu-ps5') || document.getElementById('pay-ps5')) }; });
  t('v19-205 수강료 화면에 «💳 결제선생 자료 가져오기» 단추', p1.btn, JSON.stringify(p1));
  const p2 = await q(() => { ps5Open(); const m = document.getElementById('ps5-ov'); return m ? m.innerText.replace(/\s+/g, ' ') : ''; });
  t('v19-205 창: 결제선생 열기 · 즐겨찾기 안내 · 붙여넣기', /결제선생 열기/.test(p2) && /루멘 수납 보내기/.test(p2) && /붙여넣기/.test(p2), p2.slice(0, 120));
  const p3 = await q(async (pl) => { window.__W.length = 0;
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://evil.example', data: { type: 'lumen-payssam-v4', payload: pl } })); await new Promise((r) => setTimeout(r, 200));
    const bad = window.__W.filter((x) => /^pay_/.test(x.key || '')).length;
    window.dispatchEvent(new MessageEvent('message', { origin: 'https://manager.payssam.kr', data: { type: 'lumen-payssam-v4', payload: pl } })); await new Promise((r) => setTimeout(r, 400));
    const keys = window.__W.filter((x) => /^pay_/.test(x.key || '')).map((x) => x.key).sort();
    return { bad, keys, msg: PS5.msg }; }, pl);
  t('v19-205 다른 곳에서 온 쪽지는 무시', p3.bad === 0, JSON.stringify(p3));
  t('v19-205 결제선생 쪽지 → pay_ 네 칸 저장 · ✅ 반영 글', p3.keys.join(',') === 'pay_bills,pay_monthly,pay_payments,pay_students' && /✅ 반영/.test(p3.msg), JSON.stringify(p3));
  const p4 = await q(async () => { PS5.open = true; render(); document.getElementById('ps5-paste').value = '{깨진'; ps5Paste(); await new Promise((r) => setTimeout(r, 100)); const m = PS5.msg; ps5Close(); return { m, gone: !document.getElementById('ps5-ov') }; });
  t('v19-205 붙여넣기 글이 깨졌으면 안내 · 닫기', /읽지 못했어요/.test(p4.m) && p4.gone, JSON.stringify(p4));
  await q(() => { VIEW = 'recovery'; render(); });
  t('페이지 오류 없음', errs.length === 0, errs.join(' | '));
  await br.close();
  console.log('\n' + pass + '/' + (pass + fail) + (fail ? ' ❌' : ' ✅'));
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
