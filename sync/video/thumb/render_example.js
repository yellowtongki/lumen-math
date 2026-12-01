const {chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1320,height:900}});
await p.goto('file://'+__dirname+'/t.html');await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(500);
for(const id of ['A','B','C','D','E','F','SYS'])await p.locator('#'+id).screenshot({path:id+'.png'});
await b.close()})();
