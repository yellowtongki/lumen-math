const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const [c,f] of [["월수금반","월수금반"],["화목토반","화목토반"],["화목반 (초등)","화목반_초등"],["월수금토반","월수금토반"]]) for(const part of ["1","2"]){
const p=await b.newPage({viewport:{width:1100,height:900},deviceScaleFactor:2});await p.goto('http://localhost:8765/page.html?part='+part+'&c='+encodeURIComponent(c));await p.waitForFunction(()=>document.title==='done');await p.waitForTimeout(700);
await (await p.$('#w')).screenshot({path:`2027상반기_${f}_${part==="1"?"12-3월":"4-6월"}.png`});await p.close()}await b.close()})();
