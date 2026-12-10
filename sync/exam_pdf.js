// 시험지 html → A4 PDF (MathJax 는 sync/_debug/mathjax 로컬본) — node sync/exam_pdf.js in.html out.pdf [shot.png]
const { chromium } = require('playwright'); const fs=require('fs'), path=require('path');
const MJ='/home/user/lumen-math/sync/_debug/mathjax/package/es5/tex-svg.js';
(async()=>{ const [inp,out,shot]=process.argv.slice(2);
 const b=await chromium.launch({args:['--no-sandbox']}).catch(()=>chromium.launch({args:['--no-sandbox','--headless'],executablePath:'/opt/pw-browsers/chromium'}));
 const p=await (await b.newContext({viewport:{width:900,height:1200}})).newPage();
 await p.route(/cdnjs\.cloudflare\.com.*tex-svg\.js/, r=>r.fulfill({status:200,contentType:'application/javascript',body:fs.readFileSync(MJ)}));
 p.on('pageerror',e=>console.log('pageerr',e.message));
 await p.goto('file://'+path.resolve(inp)); await p.waitForFunction(()=>document.body.dataset.mj==='done',null,{timeout:60000});
 await p.evaluate(()=>document.fonts.ready); await p.waitForTimeout(500);
 const info=await p.evaluate(()=>{const r=[];document.querySelectorAll('.page').forEach((pg,i)=>{pg.querySelectorAll('.col').forEach((c,j)=>{if(c.scrollHeight>c.clientHeight+2)r.push(`p${i+1}c${j+1} over ${c.scrollHeight-c.clientHeight}`)})});
   return {pages:document.querySelectorAll('.page').length,over:r,merr:[...document.querySelectorAll('mjx-merror')].map(e=>e.textContent),font:getComputedStyle(document.body).fontFamily,loaded:[...document.fonts].filter(f=>f.status==='loaded').map(f=>f.family).slice(0,4)}});
 console.log(JSON.stringify(info));
 await p.pdf({path:out,format:'A4',printBackground:true,preferCSSPageSize:true});
 if(shot){ await p.setViewportSize({width:820,height:1200}); await p.screenshot({path:shot,fullPage:true}); }
 await b.close(); })();
