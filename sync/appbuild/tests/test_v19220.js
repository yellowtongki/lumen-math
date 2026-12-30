#!/usr/bin/env node
/* 학원앱 v19-220 검사 — 📈 성적 한눈에 + 학교성적 통합 · ② 학원 vs 학교 · ⑤ 안 넣은 학생 · 가짜 자료 · 외부망 차단
 *   실행: SP=<사진 폴더> NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19219.js lumen_v19-220.html */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-220.html'); const SP = process.env.SP || '/tmp';
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info || '')))); };
const R = (g, term, ex, sc, extra) => ({ id: 'sc_' + Math.random().toString(36).slice(2), examType: ex, semester: { grade: g, term }, subjects: [{ name: '수학', score: sc, grade: null, rank: '', achievement: '' }].concat(extra || []), createdAt: '2026-12-18T00:00:00Z' });
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 2 })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const o = await pg.evaluate(async (R0) => {
    const R = eval(R0); const out = {};
    const lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    window.fetch = () => Promise.reject(new Error('차단'));
    students = [
      { id: 'a', name: '가나다', grade: '중학교 1학년', group: 'T6', school: '옥길중학교', lumen_rec_code: 'A1' },
      { id: 'b', name: '라마바', grade: '중학교 1학년', group: 'M4', school: '옥길중학교', lumen_rec_code: 'B1' },
      { id: 'c', name: '사아자', grade: '중학교 1학년', group: 'T5', school: '범박중학교', lumen_rec_code: 'C1' },
      { id: 'd', name: '차카타', grade: '중학교 2학년', group: 'M2', school: '옥길중학교', lumen_rec_code: 'D1' }];
    schoolScores = {
      a: [R('중1', '2학기', '중간고사', 88), R('중1', '2학기', '기말고사', 96, [{ name: '영어', score: 90 }]), R('중1', '1학기', '기말고사', 80)],
      b: [R('중1', '2학기', '중간고사', 90), R('중1', '2학기', '기말고사', 85)],
      c: [R('중1', '2학기', '중간고사', 70)],
      d: [R('중2', '2학기', '기말고사', 90)] };
    SO.loaded = true; SO.sidByCode = { A1: ['901'] };
    SO.wk = { tests: [{ type: 'WEEKLY', title: '중1 주간', date: '2026-11-28', students: [{ sid: '901', score: 84, date: '2026-11-28' }] },
                      { type: 'WEEKLY', title: '중1 주간', date: '2026-10-20', students: [{ sid: '901', score: 50, date: '2026-10-20' }] }] };
    SO220.cal = [{ name: '옥길중학교', exams: [{ label: '2학기 기말', from: '2026-12-18', to: '2026-12-22', grades: [1, 2] }] }];
    out.tabs = JSON.stringify((GROUPS || []).map((g) => (g.subs || []).map((s) => s.v)));
    VIEW = 'scoreov'; SO.mode = 'stu'; SO.g = 'all'; SO.sel = 'a'; render(); await new Promise((r) => setTimeout(r, 200));
    const L = () => (document.getElementById('LIST_CONTENT') || document.body).innerText, C = () => document.getElementById('CONTENT').innerHTML;
    out.left = L(); out.mainStu = C();
    out.order = [C().indexOf('🎓 학교 시험'), C().indexOf('🌐 전국주간')];
    SO.g = '중1'; render(); out.leftG = L();
    so219Q('라마'); await new Promise((r) => setTimeout(r, 50)); out.leftQ = L(); out.focus = document.activeElement && document.activeElement.id;
    so219Q(''); so219Mode('table'); out.table = C();
    so219SetSch('옥길중학교'); out.tableSch = C();
    so219SetSch(''); SO.sort = 'school'; render();
    out.firstSorted = (document.getElementById('LIST_CONTENT').querySelector('.l3-lb') || {}).innerText;
    /* 옛 학교성적 메뉴 → 성적표 */
    SS_MAIN_TAB = 'students'; VIEW = 'schoolscore'; render(); out.redirect = VIEW + '/' + SO.mode;
    SO.sel = 'b'; so219Go('add'); out.addSel = SS_MAIN_QUICK_STUDENT + '/' + VIEW; out.back = /성적 한눈에로/.test(C());
    VIEW = 'scoreov'; SO.mode = 'table'; SO.g = '중1'; SO.sch = ''; SO.q = ''; render();
    out.date = so220ExamDate(students[0], so219Sch(students[0]).filter((x) => x.key === '중1 2학기 기말')[0]);
    out.t2 = C();
    out.missN = document.querySelectorAll('input[id^="SO220_"]').length;
    const cnt0 = (schoolScores.c || []).length;
    document.getElementById('SO220_c').value = '150'; so220Save('c'); out.bad = (schoolScores.c || []).length === cnt0;
    document.getElementById('SO220_c').value = '77'; so220Save('c');
    const nr = (schoolScores.c || []).filter((r) => r.examType === '기말고사' && r.semester.term === '2학기');
    out.saved = nr.length === 1 && nr[0].subjects[0].score === 77 && nr[0].semester.grade === '중1';
    out.ls = JSON.parse(localStorage.getItem('school_scores') || '{}').c.length === cnt0 + 1;
    out.t3 = C();
    so220Save('c'); out.dup = (schoolScores.c || []).length === cnt0 + 1;
    return out;
  }, R.toString());
  await pg.waitForTimeout(300); await pg.screenshot({ path: path.join(SP, 'v19220_table.png') });
  await pg.evaluate(() => { SO.mode = 'stu'; SO.sel = 'a'; render(); }); await pg.waitForTimeout(300);
  await pg.screenshot({ path: path.join(SP, 'v19220_stu.png') });
  t('위 탭에서 «학교성적» 빠짐 · 성적 한눈에 남음', !/"schoolscore"/.test(o.tabs) && /"scoreov"/.test(o.tabs), o.tabs);
  t('왼쪽: 검색칸·학년 칩·학생 목록·성적 넣기', /이름 검색|학년/.test(o.left) && /가나다/.test(o.left) && /빠른 추가/.test(o.left), o.left.slice(0, 300));
  t('학생별: 학교 시험이 전국주간 위', o.order[0] >= 0 && o.order[1] > o.order[0], JSON.stringify(o.order));
  t('시험 이름 «중1 2학기 기말» (학기학기 없음)', /중1 2학기 기말/.test(o.mainStu) && !/학기학기/.test(o.mainStu));
  t('직전 대비 ↑8', /↑8/.test(o.mainStu));
  t('학년 칩 중1: 중2 학생 빠짐', !/차카타/.test(o.leftG) && /가나다/.test(o.leftG));
  t('이름 검색: 라마바만 · 검색칸에 커서 유지', /라마바/.test(o.leftQ) && !/가나다/.test(o.leftQ) && o.focus === 'SO219_Q', o.focus);
  t('성적표: 시험 열 · 입력 n/명 · 평균', /중1 2학기 기말/.test(o.table) && /입력 2\/3명/.test(o.table) && /평균/.test(o.table), '');
  t('성적표 학교 고르기: 범박중 빠짐', !/사아자/.test(o.tableSch) && /가나다/.test(o.tableSch));
  t('학교 점수 정렬: 96점 학생이 맨 위', /가나다/.test(o.firstSorted || ''), o.firstSorted);
  t('옛 학교성적 «학생 목록» → 성적표', o.redirect === 'scoreov/table', o.redirect);
  t('➕ 빠른 추가: 고른 학생으로 열림 · 돌아가기 줄', o.addSel === 'b/schoolscore' && o.back, o.addSel);
  t('② 시험 날짜: 나이스 학사일정 첫날 12/18', o.date === '2026-12-18', o.date);
  t('② 학생별: 시험 전 4주 주간 84(1회) → +12 (4주 전보다 앞 회차 50점은 뺌)', /주간 84/.test(o.mainStu) && /\+12/.test(o.mainStu), '');
  t('② 성적표: «시험 전 4주 학원 → 학교» 칸 · 평균 차이', /시험 전 4주 학원/.test(o.t2) && /\+12/.test(o.t2), '');
  t('⑤ 아직 안 넣은 학생: 같은 학년 1명(사아자)만 칸', o.missN === 1 && /아직 안 넣은 학생/.test(o.t2), String(o.missN));
  t('⑤ 150점은 저장 안 함', o.bad);
  t('⑤ 77점 저장 → 2학기 기말 · 중1 · 기기 저장', o.saved && o.ls);
  t('⑤ 다 넣으면 «모두 넣었어요» · 같은 시험 두 번 안 들어감', /모두 넣었어요/.test(o.t3) && o.dup, '');
  t('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log(`\n${pass}/${pass + fail}` + (fail ? ' ❌' : ' ✅')); await br.close(); process.exit(fail ? 1 : 0);
})();
