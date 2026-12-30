const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1350}});
await p.goto('file://'+process.cwd()+'/cards.html');await p.waitForTimeout(1500);
const D=await p.evaluate(()=>D);
for(const k of ['hi','mid']){for(let i=0;i<D[k].length;i++){
 await p.evaluate(([k,i])=>{document.body.innerHTML='<div id=x style="position:relative;width:1080px;height:1350px">'+D[k][i]+'</div>';document.body.style.margin=0},[k,i]);
 await p.waitForTimeout(150);await (await p.$('#x')).screenshot({path:`out/${k=='hi'?'고등':'중등'}_카드${String(i+1).padStart(2,'0')}.png`});}}
await b.close()})()
