const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:1400},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/all_tt.html');await p.waitForTimeout(800);await p.click('.vtabs button[data-v=gv]');await p.waitForTimeout(300);
const L=[['al','고등_1_대수'],['st','고등_2_확률과통계'],['p1','고등_3_공통수학1-2'],['p2','고등_4_공통수학2'],['mj','고등_5_미적분1'],['m21','중등_1_중2-1'],['m31','중등_2_중3-1'],['m22','중등_3_중2-2'],['m32','중등_4_중3-2']];
for(const [id,fn] of L){await p.evaluate(id=>gdraw(id),id);await p.waitForTimeout(200);
 await p.evaluate(()=>{document.querySelectorAll('.hold').forEach(x=>x.remove());const o=document.getElementById('out');const h=document.createElement('div');h.className='hold';h.id='ii';h.style.cssText='background:#fff;padding:28px;width:760px;box-sizing:border-box';
  ['.ttl','.facts','.pay','.time','.notes'].forEach(s=>{const e=o.querySelector(s);if(e){const c=e.cloneNode(true);c.style.marginBottom='16px';if(s=='.facts')c.style.gridTemplateColumns='1fr 1fr';h.appendChild(c)}});h.innerHTML=h.innerHTML.replace(' · 단체반','').replace('중2 1학기 과정을 한 반이 함께 듣습니다.','중2-2와 함께 들으면 두 과목 동시 수강입니다.');o.parentNode.appendChild(h)});
 await (await p.$('#ii')).screenshot({path:`monthcal/${fn}_0소개.png`})}
await b.close()})()
