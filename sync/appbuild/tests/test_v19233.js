#!/usr/bin/env node
/* 학원앱 v19-233 검사 — ✍️ 서술형 첨삭 검토 화면: 점수 칸이 소수 배점을 받는다(가짜 자료 · 외부망 차단)
 *   실행: NODE_PATH=<node_modules> node sync/appbuild/tests/test_v19233.js lumen_v19-233.html */
const { chromium } = require('playwright'); const path = require('path'); const fs = require('fs');
const FILE = path.resolve(process.argv[2] || 'lumen_v19-233.html');
let pass = 0, fail = 0;
const t = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? '✅' : '❌') + ' ' + name + (ok ? '' : '  ← ' + JSON.stringify(info))); };
(async () => {
  const exe = process.env.CHROME || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const br = await chromium.launch(exe ? { executablePath: exe } : {});
  const ctx = await br.newContext();
  await ctx.route(/^https?:\/\//, (r) => { if (r.request().url() === 'http://lumen.test/app.html') return r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync(FILE) }); return r.abort(); });
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', (e) => errs.push(String(e.message)));
  await pg.goto('http://lumen.test/app.html', { waitUntil: 'load' }); await pg.waitForTimeout(2500);
  const e0 = errs.length;
  const r = await pg.evaluate(() => {
    var out = {}; var keep = window.esRvRender; var drawn = 0; esRvRender = function(){ drawn++; };
    ESR = { qi: 0, dirty: false, data: { items: [
      { no: 1, maxScore: 4.4, score: 4.4, verdict: 'O' }, { no: 2, maxScore: 5.8, score: 0, verdict: 'X' }, { no: 3, maxScore: 6, score: 0, verdict: 'X' }, { no: 4, maxScore: 10, score: 10, verdict: 'O' } ] } };
    var it = ESR.data.items;
    esRvScoreSet('2.5'); out.a = [it[0].score, it[0].verdict];
    esRvScoreSet('4.4'); out.b = [it[0].score, it[0].verdict];
    esRvScoreSet('9'); out.c = [it[0].score, it[0].verdict];
    esRvScoreSet('-3'); out.d = [it[0].score, it[0].verdict];
    esRvScoreSet('3.456'); out.e = it[0].score;
    esRvScoreSet('abc'); out.f = it[0].score;
    esRvScoreSet(4.4); esRvScore(-1); out.g = it[0].score; esRvScore(1); out.h = it[0].score; esRvScore(1); out.h2 = it[0].score;
    ESR.qi = 1; esRvScoreSet('2.9'); ESR.qi = 2; esRvScoreSet('2.5');
    out.total = ESR.data.total; out.max = ESR.data.maxTotal; out.dirty = ESR.dirty; out.drawn = drawn;
    ESR.qi = 3; esRvScoreSet('7'); out.int = [it[3].score, it[3].verdict]; esRvScore(1); out.int2 = it[3].score;
    ESR.qi = 1; esRvVerdict('O'); out.vO = it[1].score; esRvVerdict('X'); out.vX = it[1].score;
    esRvRender = keep; ESR = null; return out;
  });
  t('2.5 를 치면 2.5 그대로(△)', r.a[0] === 2.5 && r.a[1] === '△', r.a);
  t('배점 4.4 를 치면 만점(O)', r.b[0] === 4.4 && r.b[1] === 'O', r.b);
  t('배점보다 크면 배점까지만', r.c[0] === 4.4 && r.c[1] === 'O', r.c);
  t('0 아래는 0점(X)', r.d[0] === 0 && r.d[1] === 'X', r.d);
  t('셋째 자리는 둘째 자리로 반올림', r.e === 3.46, r.e);
  t('글자를 치면 0점', r.f === 0, r.f);
  t('− 단추: 4.4 → 3.4', r.g === 3.4, r.g);
  t('+ 단추: 3.4 → 4.4, 더 눌러도 4.4', r.h === 4.4 && r.h2 === 4.4, [r.h, r.h2]);
  t('합계가 소수 둘째 자리로 정리됨(4.4+2.9+2.5+10 = 19.8 / 26.2)', r.total === 19.8 && r.max === 26.2, [r.total, r.max]);
  t('고치면 «저장 안 됨» 표시 · 화면 다시 그림', r.dirty === true && r.drawn > 5, [r.dirty, r.drawn]);
  t('정수 배점은 예전과 같음(7점 △ · + 1 → 8)', r.int[0] === 7 && r.int[1] === '△' && r.int2 === 8, [r.int, r.int2]);
  t('O / X 단추는 배점 그대로 · 0', r.vO === 5.8 && r.vX === 0, [r.vO, r.vX]);
  const html = fs.readFileSync(FILE, 'utf8');
  t('점수 칸에 step 0.01', html.indexOf('step="0.01" inputmode="decimal"') > 0);
  t('버전 메모 v19-233', html.indexOf("{ver:'v19-233'") > 0);
  t('화면 오류 없음', errs.length === e0, errs.slice(e0));
  await br.close(); console.log('\n' + pass + ' 통과 · ' + fail + ' 실패'); process.exit(fail ? 1 : 0);
})();
