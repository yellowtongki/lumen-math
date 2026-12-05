#!/usr/bin/env node
/**
 * sync/naver_peek.js — 네이버 글쓰기 화면이 어떻게 생겼는지 찍어본다
 *
 *   node sync/naver_peek.js
 *
 * 글을 쓰지 않는다. 임시저장도 하지 않는다. **보기만 한다.**
 * 결과를 sync/_peek.txt 에 적는다. 그 파일을 클로드에게 보여주면 고칠 수 있다.
 *
 * ⚠️ 맥미니에서만 돌린다 (naver_draft.js 와 같은 로그인 쿠키를 쓴다).
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PROFILE = path.join(__dirname, '_naver_profile');
const OUT = path.join(__dirname, '_peek.txt');
const blogId = process.env.NAVER_BLOG_ID || 'lumen-math';

const out = [];
const say = (s = '') => { console.log(s); out.push(s); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

// 이것들이 어느 프레임에 몇 개 있는지 센다
const PROBES = {
  '제목칸':      ['.se-documentTitle', '.se-documentTitle .se-text-paragraph', 'span.se-placeholder.__se_placeholder'],
  '본문':        ['.se-main-container', '.se-component.se-text .se-text-paragraph'],
  '사진단추':    ['button:has-text("사진")', '[data-name="image"]', '.se-toolbar-item-image button', 'button[data-log="pst.photo"]'],
  '굵게단추':    ['button[data-name="bold"]', '.se-toolbar-option-bold-button', '.se-toolbar-item-bold button'],
  '글씨크기':    ['button.se-toolbar-option-font-size-code-toolbar-button', '.se-toolbar-option-font-size-code button'],
  '도구줄':      ['.se-toolbar', '[class*="toolbar"]'],
  '저장단추':    ['button:has-text("저장")', '.save_btn__bzc5B', '[class*="save"]'],
  '숨은파일칸':  ['input[type="file"]'],
};

(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(PROFILE, { recursive: true });
  const ctx = await chromium.launchPersistentContext(PROFILE, {
    headless: false,
    viewport: { width: 1440, height: 980 },
    locale: 'ko-KR', timezoneId: 'Asia/Seoul',
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const page = ctx.pages()[0] || await ctx.newPage();
  page.on('filechooser', (fc) => fc.setFiles([]).catch(() => {}));

  say('글쓰기 화면을 엽니다…');
  await page.goto(`https://blog.naver.com/${blogId}?Redirect=Write&`, { waitUntil: 'domcontentloaded' });
  await sleep(6000);

  say('');
  say('== 지금 주소 ==');
  say(page.url());

  say('');
  say('== 프레임 목록 ==');
  const frames = page.frames();
  frames.forEach((fr, i) => {
    say(`[${i}] name="${fr.name()}"  url=${fr.url().slice(0, 120)}`);
  });

  for (let i = 0; i < frames.length; i++) {
    const fr = frames[i];
    say('');
    say(`== [${i}] name="${fr.name()}" 안에서 찾은 것 ==`);
    for (const [label, sels] of Object.entries(PROBES)) {
      const hits = [];
      for (const s of sels) {
        let n = 0;
        try { n = await fr.locator(s).count(); } catch { n = -1; }
        if (n > 0) hits.push(`${s} → ${n}개`);
      }
      say(`  ${label.padEnd(10)} ${hits.length ? hits.join(' / ') : '없음'}`);
    }
  }

  // 도구줄 단추 이름을 그대로 뽑아본다 (어느 프레임이든)
  for (let i = 0; i < frames.length; i++) {
    const fr = frames[i];
    let rows = [];
    try {
      rows = await fr.evaluate(() => {
        const r = [];
        document.querySelectorAll('button, [role="button"]').forEach(b => {
          const t = (b.innerText || '').trim().slice(0, 20);
          const cls = (b.className || '').toString().slice(0, 60);
          const dn = b.getAttribute('data-name') || '';
          const tl = b.getAttribute('title') || b.getAttribute('aria-label') || '';
          if (t || dn || tl) r.push(`"${t}" data-name=${dn} title=${tl} class=${cls}`);
        });
        return r.slice(0, 80);
      });
    } catch {}
    if (rows.length) {
      say('');
      say(`== [${i}] name="${fr.name()}" 의 단추들 (최대 80개) ==`);
      rows.forEach(r => say('  ' + r));
    }
  }

  fs.writeFileSync(OUT, out.join('\n'), 'utf8');
  say('');
  say(`✅ 적어두었습니다 → ${OUT}`);
  say('   창은 열어둡니다. 다 보셨으면 창을 닫으세요.');
})().catch(e => {
  say('❌ ' + e.message);
  try { fs.writeFileSync(OUT, out.join('\n'), 'utf8'); } catch {}
  process.exit(1);
});
