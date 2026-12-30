#!/usr/bin/env node
/* 학원앱 v19-234 검사 — 📤 발행 센터: 왼쪽 칸 학생 이름 · 학생별 보기 · 지난 날짜 더 보기 · 가짜 자료 · 외부망 차단
 *   실행: NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19234.js lumen_v19-234.html   (SHOT=폴더 이면 화면 그림) */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-234.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : ('  ← ' + (info === undefined ? '' : String(info).slice(0, 400))))); };
(async () => {
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const ctx = await br.newContext({ viewport: { width: 1500, height: 1000 } });
  await ctx.route(/^https?:\/\//, (r) => r.request().url() === 'http://lumen.test/app.html' ? r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) }) : r.abort());
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  await pg.evaluate(() => {
    document.getElementById('login-overlay').style.display = 'none'; window.fetch = () => Promise.reject(new Error('차단'));
    students = [{ id: 's1', name: '가나다', grade: '중학교 1학년', group: 'M3', lumen_rec_code: 'AAAAAA' }, { id: 's2', name: '라마바', grade: '중학교 2학년', group: 'M4', lumen_rec_code: 'BBBBBB' }, { id: 's3', name: '사아자', grade: '중학교 2학년', group: 'M4', lumen_rec_code: '' }];
    const day = (i) => { const d = new Date(2026, 11, 29 - i * 2); return d.getFullYear() + '.' + String(d.getMonth() + 1).padStart(2, '0') + '.' + String(d.getDate()).padStart(2, '0'); };
    window.__day = day; list.length = 0;
    for (let i = 0; i < 12; i++) {   /* 수업 12번(이틀 간격 → 22일 전까지) */
      list.push({ id: 'a' + i, name: '가나다', date: day(i), comment: '안녕하세요 가나다 ' + i + '번째 글', ultraApproved: true, ultraDaily: true, pubAt: new Date(2026, 11, 29 - i * 2, 21).toISOString() });
      if (i % 2 === 0) list.push({ id: 'b' + i, name: '라마바', date: day(i), comment: '안녕하세요 라마바 ' + i, ultraApproved: i > 0, ultraDaily: true });
    }
    list.push({ id: 'c0', name: '사아자', date: day(1), comment: '코드 없는 학생', ultraApproved: true, ultraDaily: true });
    PC.loaded = true; PC.loading = false;
    PC.meta = { AAAAAA: { at: new Date(2026, 11, 29, 21).toISOString(), url: 'http://lumen.test/r.html', recent: list.filter((r) => r.name === '가나다').slice(0, 8).map((r) => ({ date: r.date, comment: r.comment, pubAt: r.pubAt })) } };
    PC.reads = { AAAAAA: new Date(2026, 11, 28, 9).toISOString() }; PC.opens = { AAAAAA: { at: new Date(2026, 11, 28, 9).toISOString() } };
    PC.readDates = { AAAAAA: {} }; [1, 2, 3, 9].forEach((i) => { PC.readDates.AAAAAA[day(i)] = new Date(2026, 11, 30 - i * 2, 8).toISOString(); });
    go('home'); VIEW = 'pubc'; renderFuncTab();
  });
  await pg.waitForTimeout(500);
  let o = await pg.evaluate(() => ({ chips: [...document.querySelectorAll('[onclick^="pcSetDate"]')].length, more: (document.getElementById('ps4-more') || {}).innerText || '',
    left: [...document.querySelectorAll('.left-panel [data-ps4]')].map((b) => b.innerText.replace(/\s+/g, ' ').trim()), secs: [...document.querySelectorAll('.left-panel .l3-sec')].map((e) => e.innerText.trim()),
    common: /공용 메뉴/.test(document.querySelector('.left-panel').innerText), dateOn: !!document.querySelector('.left-panel .ps4-left button.on') }));
  t('날짜 칩은 처음에 7개', o.chips === 7, o.chips);
  t('«지난 날짜 더 보기 (+5)» 단추', /더 보기 \(\+5\)/.test(o.more), o.more);
  t('왼쪽 칸에 학생 이름 3명(반별)', o.left.length === 3 && o.secs.indexOf('M3') >= 0 && o.secs.indexOf('M4') >= 0, JSON.stringify(o));
  t('공용 메뉴는 그대로 · «날짜별 보기»가 켜져 있다', o.common && o.dateOn, JSON.stringify(o));
  t('안 읽은 글이 있는 학생은 이름 옆에 🟡 숫자', /가나다 🟡 \d+/.test(o.left.join('|')), o.left.join('|'));
  await pg.click('#ps4-more'); await pg.waitForTimeout(300);
  o = await pg.evaluate(() => ({ chips: [...document.querySelectorAll('[onclick^="pcSetDate"]')].length, more: document.getElementById('ps4-more').innerText }));
  t('누르면 12개 날짜가 모두 보인다', o.chips === 12 && /최근 7개만/.test(o.more), JSON.stringify(o));
  await pg.evaluate(() => pcSetDate(__day(10))); await pg.waitForTimeout(300);
  o = await pg.evaluate(() => { const row = [...document.querySelectorAll('div')].filter((d) => !d.closest('.left-panel') && d.children.length > 1 && d.children[0].tagName === 'SPAN' && d.children[0].innerText.trim() === '가나다')[0]; return { txt: document.body.innerText.indexOf(pcDateLabel(__day(10)) + ' 피드백 발행 목록') >= 0, row: row ? row.innerText.replace(/\s+/g, ' ') : '', bulk: /미발행 \d+명 한/.test(document.body.innerText) }; });
  t('20일 전 날짜의 발행 목록이 열린다', o.txt, JSON.stringify(o));
  t('발행 기록(최근 8건) 밖의 옛 글도 «발행 확인» — 미발행으로 잘못 보이지 않는다', /발행 확인/.test(o.row) && !/⬜ 미발행/.test(o.row), o.row);
  await pg.evaluate(() => { document.querySelector('.left-panel [data-ps4="가나다"]').click(); }); await pg.waitForTimeout(400);
  o = await pg.evaluate(() => ({ title: /발행 센터 · 가나다/.test(document.body.innerText), rows: [...document.querySelectorAll('.ps4-row')].map((r) => r.innerText.replace(/\s+/g, ' ')), on: (document.querySelector('.left-panel [data-ps4].on') || {}).innerText || '', txt: document.body.innerText }));
  t('학생을 누르면 그 학생 화면', o.title && /가나다/.test(o.on), o.on);
  t('그 학생의 12개 날짜가 새것부터', o.rows.length === 12 && /12\/29/.test(o.rows[0]), o.rows.length + ' ' + o.rows[0]);
  t('읽은 날짜는 🟢 읽음 · 안 읽은 날짜는 🟡 안 읽음', /🟢/.test(o.rows[1]) && /🟡 안 읽음/.test(o.rows[0]), o.rows[0] + ' || ' + o.rows[1]);
  t('18일 전에 읽은 글도 🟢 로 보인다', /🟢/.test(o.rows[9]) && /발행 확인/.test(o.rows[9]), o.rows[9]);
  t('요약 — 발행됨 12건 · 읽음 4건 · 안 읽음 8건', /✅ 12건/.test(o.txt) && /🟢 4건/.test(o.txt) && /🟡 8건/.test(o.txt), (o.txt.match(/[✅🟢🟡] \d+건/g) || []).join());
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT + '/pubc_student.png' });
  await pg.evaluate(() => { document.querySelector('.left-panel [data-ps4="라마바"]').click(); }); await pg.waitForTimeout(300);
  o = await pg.evaluate(() => [...document.querySelectorAll('.ps4-row')].map((r) => r.innerText.replace(/\s+/g, ' ')));
  t('미검토 초안은 «✍️ 미검토» · 미발행은 «⬜ 미발행»(열람 표시 없음)', o.length === 6 && /미검토/.test(o[0]) && /⬜ 미발행/.test(o[1]) && !/🟢|🟡/.test(o.join('')), o.slice(0, 2).join(' || '));
  await pg.evaluate(() => { [...document.querySelectorAll('.ps4-row button')].filter((b) => /이 날짜 열기/.test(b.innerText))[2].click(); }); await pg.waitForTimeout(300);
  o = await pg.evaluate(() => ({ stu: PS4.stu, date: PC.date, want: __day(4), list: /피드백 발행 목록/.test(document.body.innerText) }));
  t('«이 날짜 열기» → 그 날짜의 발행 목록으로', o.stu === null && o.date === o.want && o.list, JSON.stringify(o));
  /* 📋 숙제체크 — 한 달 표가 화면에 들어오는지 */
  const hw = async (w) => { await pg.setViewportSize({ width: w, height: 950 }); await pg.evaluate(() => { VIEW = 'hwcheck'; renderFuncTab(); }); await pg.waitForTimeout(500);
    return pg.evaluate(() => { const w = document.getElementById('hwc-wrap'); if (!w) return null; const tb = w.querySelector('table'); const ths = [...tb.querySelectorAll('tr')[0].children]; const today = ths.filter((x) => /#0d2240|rgb\(13, 34, 64\)/.test(x.innerHTML + x.getAttribute('style')))[0];
      const wr = w.getBoundingClientRect(); return { z: +tb.style.zoom || 1, last: Math.round(ths[ths.length - 1].getBoundingClientRect().right), right: Math.round(wr.right), sl: w.scrollLeft, over: w.scrollWidth - w.clientWidth }; }); };
  let q = await hw(1900);
  t('숙제체크: 넓은 화면 — 표의 마지막 칸까지 칸 안에 들어온다', q && q.last <= q.right + 1 && q.over <= 2, JSON.stringify(q));
  q = await hw(1700);
  t('숙제체크: 보통 화면 — 줄여서 다 들어온다(70% 이상)', q && q.z >= 0.7 && q.z < 1 && q.last <= q.right + 1, JSON.stringify(q));
  q = await hw(1250);
  t('숙제체크: 좁은 화면 — 70% 아래로는 안 줄이고 오늘 쪽(오른쪽 끝)을 먼저 보여 준다', q && q.z === 0.7 && q.over > 2 && q.sl >= q.over - 2, JSON.stringify(q));
  await pg.evaluate(() => { VIEW = 'pubc'; renderFuncTab(); });
  await pg.setViewportSize({ width: 420, height: 900 }); await pg.evaluate(() => { PS4.stu = null; render(); }); await pg.waitForTimeout(300);
  o = await pg.evaluate(() => ({ ok: /발행 센터/.test(document.body.innerText), more: !!document.getElementById('ps4-more') }));
  t('좁은 화면에서도 발행 센터와 «더 보기»가 뜬다', o.ok && o.more, JSON.stringify(o));
  t('오류 없음', errs.length === 0, errs.join(' | '));
  console.log('\n' + pass + ' 통과 / ' + fail + ' 실패'); await br.close(); process.exit(fail ? 1 : 0);
})();
