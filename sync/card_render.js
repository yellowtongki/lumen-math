#!/usr/bin/env node
/**
 * sync/card_render.js — 카드 생성기 (3단계)
 *
 * 글 폴더의 cards.json 을 읽어 카드 PNG(1080×1350)를 만든다. HTML로 그려 Playwright로 찍는다.
 * (AI 그림이 아니라서 한글이 안 깨진다. 블로그 카드와 인스타 캐러셀을 같은 파일로 쓴다)
 *
 *   node sync/card_render.js blog/2026-09-20-banten          # → blog/2026-09-20-banten/cards/01_cover.png …
 *   node sync/card_render.js blog/2026-09-20-banten --only 3 # 3번 카드만 다시
 *
 * cards.json 형식:
 *   { "cards": [ { "type": "cover", "kicker": "...", "title": "...", "sub": "..." }, … ] }
 *   type: cover | qa | stat | compare | list | closing   (템플릿은 sync/card_templates/<type>.html)
 *   type: "external"  — 학원앱 등 밖에서 만든 PNG. 그리지 않고 넘긴다
 *                        { "type": "external", "file": "01_cover.png", "note": "표지" }
 *                        파일은 <글 폴더>/cards/ 안(또는 글 폴더 안)에 미리 넣어둔다
 *
 * 글자가 칸을 넘치면 .fit 요소의 글자 크기를 조금씩 줄여서 맞춘다 (로그에 "글자 줄임" 표시).
 * 폰트(Pretendard)는 sync/_fonts/ 에 없으면 GitHub에서 자동으로 받는다.
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TPL_DIR = path.join(__dirname, 'card_templates');
const FONT_DIR = path.join(__dirname, '_fonts');
const FONT_WEIGHTS = { Regular: 400, Medium: 500, SemiBold: 600, Bold: 700, ExtraBold: 800 };
const FONT_URL = (w) => `https://raw.githubusercontent.com/orioncactus/pretendard/v1.3.9/packages/pretendard/dist/web/static/woff2/Pretendard-${w}.woff2`;
const VENDOR_DIR = path.join(__dirname, '_vendor');
const MATHJAX = path.join(VENDOR_DIR, 'tex-svg.js');
const MATHJAX_URL = 'https://raw.githubusercontent.com/mathjax/MathJax/3.2.2/es5/tex-svg.js';
const W = 1080, H = 1350;

const args = process.argv.slice(2);
const folder = args.find(a => !a.startsWith('--'));
const onlyIdx = args.includes('--only') ? parseInt(args[args.indexOf('--only') + 1], 10) : null;
if (!folder) { console.error('사용법: node sync/card_render.js <글 폴더> [--only N]'); process.exit(1); }

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 큰 제목의 색 강조:  **주황**  __하늘__  ~~금~~
const hl = (s) => esc(s)
  .replace(/==(.+?)==/g, '<span class="m">$1</span>')   /* 형광펜 박스 (티엠에듀식, 2026-12-19) */
  .replace(/\*\*(.+?)\*\*/g, '<span class="o">$1</span>')
  .replace(/__(.+?)__/g, '<span class="b">$1</span>')
  .replace(/~~(.+?)~~/g, '<span class="g">$1</span>')
  .replace(/\n/g, '<br>');
const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'];

async function ensureFonts() {
  fs.mkdirSync(FONT_DIR, { recursive: true });
  for (const w of Object.keys(FONT_WEIGHTS)) {
    const f = path.join(FONT_DIR, `Pretendard-${w}.woff2`);
    if (fs.existsSync(f) && fs.statSync(f).size > 100000) continue;
    process.stderr.write(`⬇️  폰트 내려받는 중: Pretendard-${w}… `);
    const r = await fetch(FONT_URL(w));
    if (!r.ok) throw new Error(`폰트 다운로드 실패 ${r.status} — sync/_fonts/ 에 Pretendard-${w}.woff2 를 직접 넣어주세요`);
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
    process.stderr.write('완료\n');
  }
}
async function ensureMathJax() {
  if (fs.existsSync(MATHJAX) && fs.statSync(MATHJAX).size > 500000) return;
  fs.mkdirSync(VENDOR_DIR, { recursive: true });
  process.stderr.write('⬇️  수식 도구(MathJax) 내려받는 중… ');
  const r = await fetch(MATHJAX_URL);
  if (!r.ok) throw new Error(`MathJax 다운로드 실패 ${r.status}`);
  fs.writeFileSync(MATHJAX, Buffer.from(await r.arrayBuffer()));
  process.stderr.write('완료\n');
}
function fontCss() {
  return Object.entries(FONT_WEIGHTS).map(([w, n]) =>
    `@font-face{font-family:'Pretendard';font-weight:${n};font-display:block;src:url('file://${path.join(FONT_DIR, `Pretendard-${w}.woff2`)}') format('woff2')}`).join('\n');
}

// 배열 필드를 HTML 조각으로 (템플릿의 {{{…Html}}} 자리)
function derive(card, dir) {
  const d = { ...card };
  if (card.headline) d.headlineHtml = hl(card.headline);
  if (card.bg) {
    const f = path.isAbsolute(card.bg) ? card.bg : path.join(dir, card.bg);
    if (!fs.existsSync(f)) throw new Error(`배경 사진이 없습니다: ${card.bg}`);
    d.bgUrl = 'file://' + f;
  } else d.bgUrl = '';
  if (card.type === 'solve') {
    d.panelsHtml = (card.panels || []).map((p, i) => {
      const lines = (Array.isArray(p.lines) ? p.lines : [p.body || '']).map(t => `<div class="l">${esc(t)}</div>`).join('');
      return `<div class="pn ${p.highlight ? 'hi' : ''}">
        <div class="no">${String(i + 1).padStart(2, '0')}</div>
        <div class="nm">${esc(p.name || '')}</div>
        <div class="bd fit">${lines}</div></div>`;
    }).join('');
  }
  const li = (arr, color) => (arr || []).map(t => `<li style="display:flex;gap:14px;margin-bottom:14px"><span style="color:${color};font-weight:800">—</span><span>${esc(t)}</span></li>`).join('');
  // 왼쪽은 밝은 바탕이라 붉은색, 오른쪽은 붉은 바탕이라 노랑 (노랑은 밝은 바탕에서 안 읽힌다)
  if (card.type === 'compare') { d.leftItemsHtml = li(card.leftItems, 'var(--red)'); d.rightItemsHtml = li(card.rightItems, 'var(--yellow)'); }
  if (card.type === 'list') {
    d.itemsHtml = (card.items || []).map((it, i) => {
      const h = typeof it === 'string' ? it : it.h, desc = typeof it === 'string' ? '' : (it.d || '');
      return `<div style="display:flex;gap:26px;align-items:flex-start">
        <div style="font-size:52px;font-weight:800;color:var(--red);line-height:1.2;flex:none">${CIRCLED[i] || (i + 1)}</div>
        <div><div style="font-size:44px;font-weight:800;line-height:1.3">${esc(h)}</div>${desc ? `<div style="font-size:33px;color:var(--muted);margin-top:10px;line-height:1.45">${esc(desc)}</div>` : ''}</div></div>`;
    }).join('');
  }
  return d;
}
function fill(tpl, data) {
  return tpl
    .replace(/\{\{\{(\w+)\}\}\}/g, (_, k) => String(data[k] ?? ''))
    .replace(/\{\{(\w+)\}\}/g, (_, k) => esc(data[k] ?? '').replace(/\n/g, '<br>'));
}

(async () => {
  const dir = path.resolve(ROOT, folder);
  const spec = JSON.parse(fs.readFileSync(path.join(dir, 'cards.json'), 'utf8'));
  const cards = spec.cards || [];
  if (!cards.length) throw new Error('cards.json 에 cards 배열이 없습니다');
  await ensureFonts();
  if (/\$[^$\n]+\$/.test(JSON.stringify(cards))) await ensureMathJax();
  const outDir = path.join(dir, 'cards'), htmlDir = path.join(outDir, 'html');
  fs.mkdirSync(htmlDir, { recursive: true });
  const base = fs.readFileSync(path.join(TPL_DIR, '_base.css'), 'utf8');

  // 크롬 위치: 환경변수 CHROMIUM_PATH > 클라우드 기본 경로(/opt/pw-browsers/chromium) > Playwright 기본
  const exe = process.env.CHROMIUM_PATH || (fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
  const browser = await chromium.launch(exe ? { executablePath: exe } : {});
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const made = [], kept = [], missing = [];
  for (let i = 0; i < cards.length; i++) {
    const n = i + 1;
    if (onlyIdx && onlyIdx !== n) continue;
    const card = cards[i];
    // 밖에서 받은 카드(학원앱 적중 분석 등)는 PNG를 그대로 쓴다 — 그리지 않고 넘긴다
    if (card.type === 'external') {
      const cand = [path.join(outDir, card.file || ''), path.join(dir, card.file || '')];
      const found = card.file ? cand.find(f => fs.existsSync(f)) : null;
      if (found) {
        kept.push(found);
        console.log(`⏭️  ${n}번 — 밖에서 받은 카드 ${card.file} (그대로 씀)`);
      } else {
        missing.push(`${n}번 카드 "${card.file || '(file 칸이 비었음)'}"`);
        console.log(`❌ ${n}번 — ${card.file || '(file 칸이 비었음)'} 를 cards/ 에서 못 찾았습니다`);
      }
      continue;
    }
    const tplPath = path.join(TPL_DIR, `${card.type}.html`);
    if (!fs.existsSync(tplPath)) throw new Error(`${n}번 카드: 모르는 type "${card.type}" (템플릿 없음)`);
    const body = fill(fs.readFileSync(tplPath, 'utf8'), derive({ ...card, page: `${n} / ${cards.length}` }, dir))
      .replace(/\{\{#bgUrl\}\}([\s\S]*?)\{\{\/bgUrl\}\}/g, card.bg ? '$1' : '')
      .replace(/\{\{#noBg\}\}([\s\S]*?)\{\{\/noBg\}\}/g, card.bg ? '' : '$1');
    const needMath = /\$[^$\n]+\$/.test(body);
    const mathHead = needMath
      ? `<script>window.MathJax={tex:{inlineMath:[['$','$']]},svg:{fontCache:'global'},startup:{typeset:true}}<\/script>
         <script src="file://${MATHJAX}"><\/script>` : '';
    const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${fontCss()}\n${base}</style>${mathHead}</head><body>${body}</body></html>`;
    const htmlFile = path.join(htmlDir, `${String(n).padStart(2, '0')}_${card.type}.html`);
    fs.writeFileSync(htmlFile, html, 'utf8');
    await page.goto('file://' + htmlFile);
    await page.evaluate(() => document.fonts.ready);
    if (needMath) await page.waitForFunction(() => !!window.MathJax?.startup?.document?.math || !!document.querySelector('mjx-container'), { timeout: 20000 }).catch(() => {});
    // 넘치는 글자 줄이기: .fit 요소마다 scrollHeight가 칸(max-height/높이) 안에 들어올 때까지 2px씩
    const shrunk = await page.evaluate(() => {
      const out = [];
      const over = (el, limit) => el.scrollHeight > limit + 1 || el.scrollWidth > el.clientWidth + 1;
      for (const el of document.querySelectorAll('.fit')) {
        const limit = parseFloat(getComputedStyle(el).maxHeight) || el.clientHeight;
        let size = parseFloat(getComputedStyle(el).fontSize), steps = 0;
        // 높이뿐 아니라 가로도 본다 — 수식(MathJax)은 한 줄이 통째로 넘쳐 잘리기 때문
        while (over(el, limit) && size > 14 && steps < 80) { size -= 1.5; el.style.fontSize = size + 'px'; steps++; }
        if (steps) out.push(`${el.tagName.toLowerCase()} → ${Math.round(size)}px`);
      }
      return out;
    });
    const png = path.join(outDir, `${String(n).padStart(2, '0')}_${card.type}.png`);
    await page.screenshot({ path: png, clip: { x: 0, y: 0, width: W, height: H } });
    made.push(png);
    console.log(`✅ ${path.relative(ROOT, png)}${shrunk.length ? `   (글자 줄임: ${shrunk.join(', ')})` : ''}`);
  }
  await browser.close();
  const parts = [`${made.length}장 그림`];
  if (kept.length) parts.push(`${kept.length}장 그대로 씀`);
  console.log(`\n${parts.join(' · ')} → ${path.relative(ROOT, outDir)}/`);
  if (missing.length) {
    console.error(`\n❌ 밖에서 받은 카드 ${missing.length}장을 못 찾았습니다:\n   ${missing.join('\n   ')}`);
    console.error(`   → PNG 를 ${path.relative(ROOT, outDir)}/ 안에 넣고 다시 돌려주세요`);
    process.exit(1);
  }
})().catch(e => { console.error('❌', e.message); process.exit(1); });
