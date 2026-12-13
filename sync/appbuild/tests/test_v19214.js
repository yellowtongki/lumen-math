#!/usr/bin/env node
/* 학원앱 v19-214 검사 — 🎓 학교성적 학생 목록에 중1 이상 재원생 자동 (ssall214_teacher.js). 서버 없음 · 가짜 학생.
 * 실행: node sync/appbuild/tests/test_v19214.js lumen_v19-214.html [그림] */
const { chromium } = require('playwright'); const path = require('path');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-214.html'), SHOT = process.argv[3] || '';
let pass = 0, fail = 0; const t = (n, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + n + (ok ? '' : '  ← ' + (info || ''))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const pg = await (await br.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.route(/^https?:\/\//, (r) => r.abort());
  await pg.goto('file://' + FILE, { waitUntil: 'load' }); await pg.waitForTimeout(1500);
  t('버전 v19-214', (await pg.evaluate(() => APP_VER)) === 'v19-214');
  const r = await pg.evaluate(() => {
    const mk = (id, name, grade, extra) => Object.assign({ id, name, grade, group: 'A반', school: '가짜중' }, extra || {});
    students = [mk('s1', '홍길동', '중학교 1학년'), mk('s2', '박하나', '고등학교 2학년'), mk('s3', '김초등', '초등학교 6학년'), mk('s4', '이퇴원', '중학교 3학년', { withdrawn: true }),
      mk('s5', '최성적', '중학교 2학년'), mk('s6', '초등성적', '초등학교 5학년'), mk('s7', "오'따옴", '고등학교 1학년', { school: '다른고' })];
    const rec = (id, d, sc) => ({ id, semester: { grade: '중2', term: '2학기' }, examType: '기말고사', examDate: d, subjects: [{ name: '수학', score: sc }] });
    schoolScores = { s5: [rec('a', '2026-12-10', 80)], s6: [rec('b', '2026-07-01', 90)] }; saveSchoolScores();
    var lo = document.getElementById('login-overlay'); if (lo) lo.style.display = 'none';
    SS_MAIN_TAB = 'students'; SS_MAIN_FILTER_SCHOOL = ''; SS_MAIN_FILTER_GROUP = ''; VIEW = 'schoolscore'; render();
    const cards = [...document.querySelectorAll('[data-ss214]')].map((c) => [c.getAttribute('data-ss214'), c.querySelector('[style*="font-size:14px"]').textContent]);
    // 다른 기기에서 내려온 것처럼 저장소만 바꾼다
    const ls = JSON.parse(localStorage.getItem('school_scores')); ls.s1 = [rec('c', '2026-12-12', 87)]; localStorage.setItem('school_scores', JSON.stringify(ls)); render();
    const cards2 = [...document.querySelectorAll('[data-ss214]')].map((c) => [c.getAttribute('data-ss214'), c.querySelector('[style*="font-size:14px"]').textContent]);
    SS_MAIN_FILTER_SCHOOL = '다른고'; render(); const f = document.querySelectorAll('[data-ss214]').length; SS_MAIN_FILTER_SCHOOL = ''; render();
    document.querySelectorAll('[data-ss214]')[document.querySelectorAll('[data-ss214]').length - 1].click();
    return { cards, cards2, f, mem: !!schoolScores.s1, tab: typeof STUDENT_TAB !== 'undefined' ? STUDENT_TAB : '', view: VIEW };
  });
  const names = r.cards.map((c) => c[1]);
  t('중·고 재원생은 성적이 없어도 나온다(홍길동 · 박하나 · 오\'따옴)', ['홍길동', '박하나', "오'따옴"].every((n) => names.indexOf(n) >= 0), JSON.stringify(r.cards));
  t('초등(성적 없음) · 퇴원생은 안 나온다', names.indexOf('김초등') < 0 && names.indexOf('이퇴원') < 0, JSON.stringify(names));
  t('성적이 있으면 초등도 예전처럼 나온다', names.indexOf('초등성적') >= 0);
  t('차례 = 성적 있는 학생(최근 순) → 없는 학생(학년 높은 순)', JSON.stringify(names) === JSON.stringify(['최성적', '초등성적', '박하나', "오'따옴", '홍길동']), JSON.stringify(names));
  t('없음 카드 3 · 있음 카드 2', r.cards.filter((c) => c[0] === 'none').length === 3 && r.cards.filter((c) => c[0] === 'has').length === 2);
  t('저장소에만 들어온 새 성적도 바로 보인다', r.mem && r.cards2[0][1] === '홍길동' && r.cards2[0][0] === 'has', JSON.stringify(r.cards2));
  t('학교 고르기 = 1명', r.f === 1, String(r.f));
  t('카드를 누르면 그 학생의 학교성적 탭', r.tab === '학교성적', JSON.stringify([r.tab, r.view]));
  if (SHOT) { await pg.evaluate(() => { SS_MAIN_TAB = 'students'; VIEW = 'schoolscore'; render(); }); await pg.screenshot({ path: SHOT }); }
  t('페이지 오류 없음', !errs.length, errs.join(' | '));
  console.log('\n통과 ' + pass + ' · 실패 ' + fail); await br.close(); process.exit(fail ? 1 : 0);
})();
