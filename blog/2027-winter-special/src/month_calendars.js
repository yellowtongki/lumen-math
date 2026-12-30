const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:900,height:1400},deviceScaleFactor:2});
await p.goto('file://'+process.cwd()+'/all_tt.html');await p.waitForTimeout(800);
await p.click('.vtabs button[data-v=gv]');await p.waitForTimeout(300);
const L=[['al','고등_1_대수'],['st','고등_2_확률과통계'],['p1','고등_3_공통수학1-2'],['p2','고등_4_공통수학2'],['mj','고등_5_미적분1'],['m21','중등_1_중2-1'],['m31','중등_2_중3-1'],['m22','중등_3_중2-2'],['m32','중등_4_중3-2']];
for(const [id,fn] of L){await p.evaluate(id=>gdraw(id),id);await p.waitForTimeout(200);
 const n=await p.evaluate(id=>{const o=document.getElementById('out');const name=o.querySelector('h1').textContent;const leg=o.querySelector('.leg').outerHTML;const col=id.startsWith('m')?'#5a2fb0':'#215acd';
  document.querySelectorAll('.hold').forEach(x=>x.remove());const ms=[...o.querySelectorAll('.months>div')];
  ms.forEach((m,i)=>{const h=document.createElement('div');h.className='hold';h.id='mm'+i;h.style.cssText='background:#fff;padding:24px;width:760px;box-sizing:border-box;position:relative';
   const c=m.cloneNode(true);const t=c.querySelector('.mh');const mt=t.textContent;t.innerHTML=`<span style="color:${col}">${name}</span><br>${mt.includes('2026')?'2026년 12월':'2027년 '+mt}`;t.style.cssText='font-size:30px;font-weight:900;line-height:1.3;margin-bottom:12px';
   h.appendChild(c);h.insertAdjacentHTML('beforeend',leg+`<div style="text-align:right;font-weight:900;font-size:18px;color:${col};margin-top:8px">루멘수학</div>`);document.getElementById('out').parentNode.appendChild(h)});return ms.length},id);
 for(let i=0;i<n;i++){const t=await p.$eval('#mm'+i+' .mh',e=>e.textContent);const mo=t.match(/(\d+)월/)[1];await (await p.$('#mm'+i)).screenshot({path:`monthcal/${fn}_${mo}월.png`})}}
await b.close()})()
