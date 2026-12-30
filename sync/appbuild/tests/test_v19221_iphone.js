/* 학원앱 v19-221 검사 — 아이폰 흉내(저장 한도) + 옛 자료가 찬 기기 · 서버는 읽기만(쓰기는 가짜 응답)
 *  실행: SUPABASE_URL=… SUPABASE_SERVICE_KEY=… NODE_PATH=/opt/node-tools/node_modules node sync/appbuild/tests/test_v19221_iphone.js $PWD/lumen_v19-221.html 2600000 */
const { chromium, devices } = require('playwright');
const SB=process.env.SUPABASE_URL,KEY=process.env.SUPABASE_SERVICE_KEY;
const LIMIT=+process.argv[3]||2600000;
(async()=>{
 const b=await chromium.launch({executablePath:'/opt/pw-browsers/chromium'});
 const ctx=await b.newContext({...devices['iPhone 13']});
 const writes=[];
 await ctx.route('**/*',async r=>{const u=r.request().url();
  if(u.startsWith('file:'))return r.continue();
  if(u.includes('cdn.jsdelivr')||u.includes('unpkg')||u.includes('cdnjs')){return r.continue();}
  if(u.includes('supabase.co')){
   const m=r.request().method();
   if(m!=='GET'&&m!=='HEAD'){writes.push(m+' '+u.slice(0,120));return r.fulfill({status:201,body:'[]',headers:{'content-type':'application/json','access-control-allow-origin':'*'}});}
   if(!u.includes('/rest/v1/'))return r.fulfill({status:200,body:'[]',headers:{'content-type':'application/json','access-control-allow-origin':'*'}});
   const h={...r.request().headers(),apikey:KEY,authorization:'Bearer '+KEY};
   try{const res=await fetch(u,{headers:{apikey:KEY,Authorization:'Bearer '+KEY,Accept:h.accept||'application/json',Prefer:h.prefer||'',Range:h.range||''}});
    const body=Buffer.from(await res.arrayBuffer());const hh={'content-type':res.headers.get('content-type')||'application/json','access-control-allow-origin':'*','access-control-expose-headers':'*'};if(res.headers.get('content-range'))hh['content-range']=res.headers.get('content-range');
    return r.fulfill({status:res.status,body,headers:hh});}catch(e){return r.abort();}
  }
  return r.abort();});
 await ctx.addInitScript((LIMIT)=>{
  if(!sessionStorage.getItem('__pre')){sessionStorage.setItem('__pre','1');const big='가'.repeat(240000);['mf_wsq_AAAAA1','mf_wsq_AAAAA2','mf_wsq_AAAAA3','hw_scores_AAAAA1','hw_synced_AAAAA2','ms_exams_x','mf_swb_AAAAA1','stu_reports_AAAAA1','pub_reports_AAAAA1','submissions_AAAAA1'].forEach(k=>Storage.prototype.setItem.call(localStorage,k,JSON.stringify({v:big})));}
  const o=Storage.prototype.setItem,G=Storage.prototype.getItem,K=Storage.prototype.key;window.__nat=()=>{let t=0,a=[];for(let i=0;i<localStorage.length;i++){const kk=K.call(localStorage,i);const n=kk.length+(G.call(localStorage,kk)||'').length;t+=n;a.push([kk,n]);}a.sort((x,y)=>y[1]-x[1]);return {t,top:a.slice(0,12)};};
  Storage.prototype.setItem=function(k,v){let t=0;for(let i=0;i<this.length;i++){const kk=K.call(this,i);if(kk!==k)t+=kk.length+(G.call(this,kk)||'').length;}
   if(t+String(k).length+String(v).length>LIMIT){const e=new DOMException('The quota has been exceeded.','QuotaExceededError');window.__qx=(window.__qx||0)+1;(window.__qxk=window.__qxk||{})[k]=(window.__qxk[k]||0)+1;throw e;}
   return o.call(this,k,v);};
 },LIMIT);
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push('PE:'+e.message));
 p.on('console',m=>{const t=m.text();if(/sync|동기화|저장|quota|오류|error/i.test(t))errs.push('C:'+t.slice(0,200));});
 await p.goto('file://'+process.argv[2]);
 for(let i=0;i<3;i++){await p.waitForTimeout(10000);
  const s=await p.evaluate(()=>({st:(document.querySelector('#syncBadge,.sync-badge,[id*=sync]')||{}).innerText,qx:window.__qx,qxk:window.__qxk,err:window.__lastSyncError,ls:(()=>{let t=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);t+=k.length+localStorage.getItem(k).length}return t})(),warn:[...document.querySelectorAll('div')].some(d=>/저장 공간이 가득/.test(d.innerText||'')&&d.children.length<3)}));
  console.log(i,s.st,'qx',s.qx,'ls',s.ls,'warn',s.warn,'err',s.err);}
 const big=await p.evaluate(()=>{const a=[];for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);a.push([k,localStorage.getItem(k).length])}a.sort((x,y)=>y[1]-x[1]);return {n:a.length,top:a.slice(0,15),mem:Object.keys(window._memStore||{}).length,memBig:Object.entries(window._memStore||{}).map(([k,v])=>[k,(v||'').length]).sort((x,y)=>y[1]-x[1]).slice(0,10)}});
 console.log(JSON.stringify(big));
 console.log('NAT',JSON.stringify(await p.evaluate(()=>window.__nat())));console.log('MOB',JSON.stringify(await p.evaluate(()=>window.__mob221)));console.log('TRIM',await p.evaluate(()=>{const a=JSON.parse(_memStore.or_studentdb);return [JSON.stringify(a).length,JSON.stringify(trimStudentDbForLocal(a)).length,JSON.stringify(trimStudentDbForLocal(a,true)).length, localStorage.getItem('or_studentdb').length, (localStorage.getItem.toString()).slice(0,300)]}));
 const ui=await p.evaluate(()=>document.body.innerText.slice(0,600));console.log(ui);
 await p.reload();await p.waitForTimeout(25000);console.log('RELOAD',JSON.stringify(await p.evaluate(()=>({st:(document.querySelector('#syncBadge,.sync-badge,[id*=sync]')||{}).innerText,qx:window.__qx,mob:window.__mob221,nat:window.__nat().t,n:(JSON.parse(localStorage.getItem('or_studentdb')||'[]')).length,aha:(localStorage.getItem('aha_scores')||'').length}))));
 console.log('PERR',JSON.stringify(errs.filter(e=>!e.startsWith('C:'))));
 console.log('writes',writes.length,writes.slice(0,8));console.log('errs',errs.slice(0,20));
 await b.close();})();
