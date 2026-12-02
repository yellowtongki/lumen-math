#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════
 * 해설집 렌더 검사 + 그림 캡처  (2026-11-30 — 임시 폴더에 두던 것을 저장소로)
 * ═══════════════════════════════════════════════════════════════════
 *
 *   node sync/haesol_render_check.js <해설집.html 절대경로> [그림폴더]
 *
 *   · 컴퓨터 폭(980)과 휴대폰 폭(390)에서 연다
 *   · merr = MathJax 수식 오류, over = 가로로 넘친 칸, raw = 안 그려진 수식 글자 — 모두 [] 이어야 한다
 *   · sw = 휴대폰 화면 폭(390이어야 가로 스크롤이 없다)
 *   · 그림폴더를 주면 각 문항 그림(.fig-frame)을 qN.png 로 저장한다(눈으로 확인용)
 *
 * MathJax 는 cdnjs 에서 받지 못하므로(403) npm 의 mathjax@3.2.2 를 한 번 받아 둔다:
 *   (cd <폴더> && npm pack mathjax@3.2.2 && tar xzf mathjax-3.2.2.tgz) → MJ_DIR=<폴더>/package
 * 기본값은 sync/_debug/mathjax/package (git 에 올리지 않는 폴더)
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const [FILE, FIGDIR] = process.argv.slice(2);
if (!FILE) { console.error('사용법: node sync/haesol_render_check.js <해설집.html 절대경로> [그림폴더]'); process.exit(1); }
const MJ_DIR = process.env.MJ_DIR || path.join(__dirname, '_debug', 'mathjax', 'package');
const MJ = path.join(MJ_DIR, 'es5', 'tex-svg.js');
if (!fs.existsSync(MJ)) {
  const base = path.dirname(MJ_DIR);
  fs.mkdirSync(base, { recursive: true });
  execSync('npm pack mathjax@3.2.2 --silent && tar xzf mathjax-3.2.2.tgz', { cwd: base, stdio: 'ignore' });
}

(async () => {
  /* 저장소 node_modules 의 playwright 가 미리 깔린 브라우저와 판이 다르면 실행 파일 경로를 직접 준다 */
  const b = await chromium.launch({ args: ['--no-sandbox'] })
    .catch(() => chromium.launch({ args: ['--no-sandbox', '--headless'], executablePath: process.env.CHROME_PATH || '/opt/pw-browsers/chromium' }));
  for (const [tag, W] of [['d', 980], ['m', 390]]) {
    const ctx = await b.newContext({ viewport: { width: W, height: 900 } });
    const p = await ctx.newPage(); const errs = [];
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route(/fonts\.g/, (r) => r.abort());
    await p.route(/cdnjs\.cloudflare\.com.*tex-svg\.js/, (r) => r.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(MJ) }));
    await p.goto('file://' + path.resolve(FILE), { waitUntil: 'load', timeout: 60000 });
    const ok = await p.waitForFunction(() => window.MathJax && MathJax.startup && MathJax.startup.promise, null, { timeout: 30000 }).then(() => true).catch(() => false);
    if (ok) await p.evaluate(() => MathJax.startup.promise);
    await p.waitForTimeout(1200);
    const r = await p.evaluate(() => {
      const over = [];
      document.querySelectorAll('section.sol').forEach((s) => s.querySelectorAll('.mathrow,.pstate,.cond,.step p,.val,.fig-frame,.alt,.chk').forEach((el) => {
        if (el.scrollWidth > el.clientWidth + 2) over.push(s.id + ':' + el.className + ':' + el.scrollWidth + '/' + el.clientWidth);
      }));
      const raw = [];
      document.querySelectorAll('section.sol').forEach((s) => { if (/\\\(|\\frac|\\dfrac/.test(s.innerText)) raw.push(s.id); });
      return {
        sw: document.documentElement.scrollWidth, W: innerWidth,
        merr: [...document.querySelectorAll('mjx-merror,[data-mjx-error]')].map((e) => (e.closest('section') || {}).id + ':' + (e.getAttribute('data-mjx-error') || e.textContent).slice(0, 80)),
        over, raw, secs: document.querySelectorAll('section.sol').length, mjx: document.querySelectorAll('mjx-container').length,
      };
    });
    console.log(tag, JSON.stringify(r), 'pageerr:', JSON.stringify(errs.slice(0, 3)));
    if (FIGDIR && tag === 'm') {
      fs.mkdirSync(FIGDIR, { recursive: true });
      let n = 0;
      for (const e of await p.$$('.fig-frame')) { const id = await e.evaluate((x) => x.closest('section').id); await e.screenshot({ path: path.join(FIGDIR, `${id}.png`) }); n++; }
      console.log('그림', n, '장 →', FIGDIR);
    }
    await ctx.close();
  }
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
