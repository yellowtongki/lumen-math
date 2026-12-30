/* ═════════════════════════════════════════════════════════════════
 * v2-175: 🎬 강의실 — 개념 묶음 목록 · 영상 시청 화면(태블릿 «나란히 보기 / 영상만 크게») · 쪽 번호로 찾기
 *   (원장 2026-12-13 「학생들이 태블릿으로 볼 때 … 화면의 일부에서 동영상을 틀면서 다른 빈 공간에 개념 등 여러 가지 도움이 되는
 *    영상시청화면의 업그레이드가 우선」 「영상을 문제마다 하나씩 만들어둔 이유는 나중에 학생들이 필요한 영상만 듣게 하기 위해서」
 *    「영상 요청은 빼고 배정 안 한 영상은 그냥 둔다」 · 시안 https://claude.ai/artifact/7tkaqSUBa4WBhiG4a5zYcL)
 *
 *  ① 목록: 단원(= 학원앱 v19-216 의 개념 묶음)마다 카드 — 교재 쪽 범위 · 편수 · 시간 · 본 편수 막대 · 「○○부터 이어 보기」.
 *     묶음 안 순서 = 교재 쪽 순서(개념 → 필수 → 발전). 제목에 쪽 번호가 없는 옛 영상 묶음은 예전 순서 그대로.
 *  ② 찾기: 쪽 번호(51) 또는 낱말(인수정리) — «내가 받은 영상» 안에서만 찾는다(안 받은 영상은 보이지 않는다).
 *  ③ 시청 화면: 넓은 화면(가로 900px↑)에서는 왼쪽 영상 + 오른쪽 도움 칸. 「영상만 크게」로 바꿀 수 있고 고른 것을 기억한다.
 *     도움 칸 = 지금 영상(종류·교재 쪽) · 이 개념 몇 편 중 몇 번째 · 이전/다음 편 · 먼저 풀어 봤나요(안내만, 잠그지 않음)
 *              · 다 본 뒤 «이제 풀 수 있어요 / 아직 모르겠어요» · 질문 · 이 개념의 영상 목록(누르면 그 영상으로).
 *     «아직 모르겠어요»는 지금 있는 질문 칸(vod_watch_logs.questions)에 한 줄로 남는다 → 학원앱 모니터링에 그대로 보인다.
 *  ④ 영상을 바꿔 볼 때도 시청 기록은 편마다 따로 저장(예전 저장 길 vs3Save 그대로). 순차 오픈 잠금(seqOpen)도 그대로.
 *  ※ 서버 자료 모양은 안 바뀐다 · 새로 읽는 것 없음 · 문자열 연결로만.
 * ═════════════════════════════════════════════════════════════════ */
var VW175 = { q:'', open:{}, pre:{}, post:{}, modeKey:'vw175_mode' };

(function(){
  var css = ''
    + '.vw-find{display:flex;gap:8px;margin:0 0 12px}'
    + '.vw-find input{flex:1;min-width:0;border:1.5px solid #cbd5e1;border-radius:12px;padding:11px 13px;font-size:14px;font-family:inherit;background:#fff;color:#0d2240}'
    + '.vw-find button{flex:none;border:none;background:#0d2240;color:#fff;border-radius:12px;padding:0 16px;font-size:13px;font-weight:800;font-family:inherit;cursor:pointer}'
    + '.vw-b{background:#fff;border-radius:16px;box-shadow:0 2px 10px rgba(0,0,0,.05);margin-bottom:10px;overflow:hidden}'
    + '.vw-bh{width:100%;display:block;text-align:left;border:none;background:none;padding:13px 14px 10px;font-family:inherit;cursor:pointer}'
    + '.vw-bn{font-size:14.5px;font-weight:900;color:#0d2240;display:flex;align-items:center;gap:7px}'
    + '.vw-bn .nw{font-size:10px;font-weight:800;color:#fff;background:#e8192c;border-radius:20px;padding:2px 7px}'
    + '.vw-bm{font-size:11.5px;color:#64748b;margin-top:3px}'
    + '.vw-bar{height:6px;background:#eef2f7;border-radius:3px;overflow:hidden;margin-top:9px}'
    + '.vw-bar div{height:100%;background:#15803d;border-radius:3px}'
    + '.vw-go{display:block;width:calc(100% - 28px);margin:0 14px 12px;border:none;background:#1d6fe8;color:#fff;border-radius:12px;padding:12px;font-size:13.5px;font-weight:900;font-family:inherit;cursor:pointer}'
    + '.vw-go.done{background:#eef2f7;color:#334155}'
    + '.vw-rows{border-top:1px solid #f1f5f9;padding:4px 8px 8px}'
    + '.vw-row{width:100%;display:flex;align-items:center;gap:9px;border:none;background:none;text-align:left;font-family:inherit;cursor:pointer;padding:9px 6px;border-radius:10px;min-height:44px}'
    + '.vw-row.cur{background:#eff6ff}'
    + '.vw-row.lock{opacity:.5}'
    + '.vw-row .mk{flex:none;width:22px;height:22px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:900;background:#eef2f7;color:#475569}'
    + '.vw-row .mk.done{background:#dcfce7;color:#14532d}'
    + '.vw-row .mk.now{background:#1d6fe8;color:#fff}'
    + '.vw-kd{flex:none;min-width:50px;text-align:center;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:800}'
    + '.vw-row .tt{flex:1;min-width:0;font-size:13px;font-weight:700;color:#0d2240;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.vw-row .mt{flex:none;font-size:11px;color:#64748b}'
    + '.vw-sec{font-size:12px;font-weight:900;color:#64748b;margin:14px 2px 8px}'
    + '.vw-none{background:#fff;border-radius:14px;padding:18px 16px;font-size:13px;color:#475569;line-height:1.7}'
    + '.vw-mode{display:none;gap:6px;margin-bottom:12px}'
    + '.vw-mode button{flex:1;border:1.5px solid #cbd5e1;background:#fff;color:#334155;border-radius:10px;padding:9px 6px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer}'
    + '.vw-mode button.on{border-color:#1d6fe8;background:#eff6ff;color:#0d2240}'
    + '.vw-pos{display:flex;align-items:center;gap:8px;margin-top:12px}'
    + '.vw-pos .tx{flex:1;font-size:12px;color:#475569;font-weight:700}'
    + '.vw-nav{border:1.5px solid #0d2240;background:#fff;color:#0d2240;border-radius:10px;padding:9px 12px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer;min-height:40px}'
    + '.vw-nav.pri{background:#1d6fe8;border-color:#1d6fe8;color:#fff}'
    + '.vw-nav:disabled{opacity:.35;cursor:default}'
    + '.vw-card{margin-top:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:13px;padding:12px 13px;font-size:12.5px;color:#1e293b;line-height:1.65}'
    + '.vw-card b{color:#0d2240}'
    + '.vw-card .bt{display:flex;gap:7px;margin-top:9px}'
    + '.vw-card .bt button{flex:1;border:1.5px solid #cbd5e1;background:#fff;color:#0d2240;border-radius:10px;padding:10px 6px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer;min-height:42px}'
    + '.vw-card .bt button.on{border-color:#1d6fe8;background:#eff6ff}'
    + '.vw-card.post{background:#f0fdf4;border-color:#bbf7d0}'
    + '.vw-lh{font-size:12px;font-weight:900;color:#64748b;margin:16px 0 4px}'
    + '@media (min-width:900px){'
    +   '#screen-vod .rec-body{max-width:860px;width:100%;margin:0 auto}'
    +   '.vw-mode{display:flex}'
    +   '#vw-wrap.vw-side{flex-direction:row!important;overflow:hidden!important;background:#0b1220}'
    +   '#vw-wrap.vw-side .vs3-playwrap{flex:1 1 0;min-width:0;width:auto;align-self:center}'
    +   '#vw-wrap.vw-side .vs3-info{flex:0 0 380px;min-width:0;width:380px;max-width:42%;height:100%;overflow-y:auto;background:#fff;box-sizing:border-box}'
    +   '#vw-wrap.vw-big .vs3-playwrap{width:100%;max-width:calc((var(--scrh,100vh) - 150px) * 16 / 9);margin:0 auto}'
    +   '#vw-wrap.vw-big{background:#0b1220}'
    +   '#vw-wrap.vw-big .vs3-info{background:#fff;width:100%;max-width:860px;margin:0 auto;box-sizing:border-box;flex:1 0 auto}'
    + '}';
  try{ var st=document.createElement('style'); st.id='vw175-css'; st.textContent=css; document.head.appendChild(st); }catch(e){}
})();

/* ── 제목 읽기 (학원앱 vb216Parse 와 같은 규칙) ── */
function vw175Parse(title){
  var t=String(title||''), r={ kind:'', nums:[], page:0, date:0, marple:/마플/.test(t), label:'수업', topic:'' };
  var dm=t.match(/(?:^|[^0-9])(\d{6})\s*$/); if(dm) r.date=+dm[1];
  var pg=t.match(/(?:^|[^A-Za-z0-9])p\s?(\d{1,3})(?![0-9])/); if(pg) r.page=+pg[1];
  var m=t.match(/(필수|발전|보기|유제|예제)\s*(\d{1,2}(?:\s*[,·]\s*\d{1,2})*)/);
  if(/\(개념\)/.test(t)){ r.kind='개념'; r.label='개념'; }
  else if(m){ r.kind=m[1]; r.nums=m[2].split(/[,·]/).map(function(n){ return +String(n).trim(); }).filter(function(n){ return n>0; }); r.label=m[1]+r.nums.map(function(n){ return (n<10?'0':'')+n; }).join('·'); }
  var topic=t.replace(/(?:^|\s)\d{6}\s*$/, '').replace(/^\S+\s+/, '').replace(/마플\s*/, '').replace(/\(개념\)\s*/, '').replace(/(필수|발전|보기|유제|예제)\s*\d{1,2}(?:\s*[,·]\s*\d{1,2})*번?\s*/, '').replace(/(?:^|\s)p\s?\d{1,3}(?=\s|$)/, ' ').replace(/\s+/g, ' ').trim();
  r.topic=topic||t;
  return r;
}
function vw175Cmp(a, b){
  var pa=vw175Parse(a.v.title), pb=vw175Parse(b.v.title);
  var ga=pa.page||999, gb=pb.page||999; if(ga!==gb) return ga-gb;
  var ka=pa.kind==='개념'?0:(pa.kind===''?1:2), kb=pb.kind==='개념'?0:(pb.kind===''?1:2); if(ka!==kb) return ka-kb;
  var na=pa.nums[0]||0, nb=pb.nums[0]||0; if(na!==nb) return na-nb;
  if(pa.date!==pb.date) return pa.date-pb.date;
  return (a.v.order||0)-(b.v.order||0);
}
function vw175Kd(p){
  var c=p.kind==='개념'?['#dbeafe','#1e3a8a']:(p.kind==='발전'?['#fce7f3','#831843']:(p.kind===''?['#e2e8f0','#334155']:['#ffedd5','#7c2d12']));
  return '<span class="vw-kd" style="background:'+c[0]+';color:'+c[1]+'">'+h3Esc(p.label)+'</span>';
}
/* 내 영상 — 묶음 안을 교재 순서로 · 잠금(순차 오픈)까지 계산해 돌려준다
 *   [{f, units:[{uid,name,items:[{v,f,due,done,pct,locked,p}]}]}] */
function vw175Groups(){
  var gs=vs3MyVideos();
  gs.forEach(function(g){
    var prevDone=true;
    (g.units||[]).forEach(function(u){
      var paged=u.items.some(function(it){ return vw175Parse(it.v.title).page>0; });
      if(u.uid && paged) u.items=u.items.slice().sort(vw175Cmp);
      u.items.forEach(function(it){
        var ag=vs3AggMine(it.v.id);
        it.p=vw175Parse(it.v.title); it.pct=vs3Pct(it.v, g.f, ag); it.st=vs3Status(it.v, g.f, it.due, ag); it.done=(it.st==='done');
        it.locked=!!g.f.seqOpen && !prevDone;
        if(!it.done) prevDone=false;
      });
    });
  });
  return gs;
}
function vw175Meta(items){
  var lo=999, hi=0, sec=0, k={ c:0, p:0, d:0 };
  items.forEach(function(it){ var p=it.p; if(p.page){ if(p.page<lo) lo=p.page; if(p.page>hi) hi=p.page; } sec+=(it.v.durationSec||0); if(p.kind==='개념') k.c++; else if(p.kind==='필수') k.p++; else if(p.kind==='발전') k.d++; });
  var parts=[]; if(k.c) parts.push('개념 '+k.c); if(k.p) parts.push('필수 '+k.p); if(k.d) parts.push('발전 '+k.d);
  return (hi?('p'+lo+(hi>lo?('~'+hi):'')+' · '):'')+items.length+'편 · '+Math.max(1, Math.round(sec/60))+'분'+(parts.length?(' · '+parts.join(' · ')):'');
}
function vw175RowHtml(it, i, curId){
  var cur=(it.v.id===curId), mk=cur?'<span class="mk now">▶</span>':(it.done?'<span class="mk done">✓</span>':(it.locked?'<span class="mk">🔒</span>':'<span class="mk">'+(i+1)+'</span>'));
  var act=it.locked?'vs3LockedMsg()':(cur?'':('vw175Go(\''+it.v.id+'\')'));
  return '<button type="button" class="vw-row'+(cur?' cur':'')+(it.locked?' lock':'')+'" data-vid="'+h3Esc(it.v.id)+'" onclick="'+act+'">'+mk+vw175Kd(it.p)
    +'<span class="tt">'+h3Esc(it.p.topic)+'</span><span class="mt">'+(it.p.page?('p'+it.p.page+' · '):'')+(it.v.durationSec?vs3Fmt(it.v.durationSec):'')+(!cur&&!it.done&&it.st==='prog'?(' · '+it.pct+'%'):'')+(it.due&&!it.done?(' · 마감 '+h3Esc(String(it.due).slice(5))):'')+'</span></button>';
}

/* ── ① 목록 ── */
function vw175Find(){ var el=document.getElementById('vw-q'); VW175.q=el?String(el.value||'').trim():''; vs3Render(); }
function vw175Clear(){ VW175.q=''; vs3Render(); }
function vw175Tog(key){ VW175.open[key]=!VW175.isOpen[key]; vs3Render(); }
vs3Render=function(){
  var el=document.getElementById('vs3-list'); if(!el) return;
  var groups=vw175Groups();
  if(!groups.length){
    el.innerHTML='<div class="vs3-empty"><div class="e1">🎬</div><div class="e2">배정된 강의가 없어요</div><div class="e3">선생님이 강의를 배정하면<br>여기에 표시됩니다</div></div>';
    vs3HomeBadge(); return;
  }
  var h='<div class="vw-find"><input id="vw-q" type="search" inputmode="search" placeholder="막힌 문제의 쪽 번호, 또는 찾는 말" value="'+h3Esc(VW175.q)+'" onkeydown="if(event.key===\'Enter\'){vw175Find();}" aria-label="영상 찾기">'
    +(VW175.q?'<button type="button" onclick="vw175Clear()" style="background:#eef2f7;color:#334155">지우기</button>':'')+'<button type="button" onclick="vw175Find()">찾기</button></div>';
  if(VW175.q){ el.innerHTML=h+vw175FindHtml(groups, VW175.q); vs3HomeBadge(); return; }
  VW175.isOpen={};
  groups.forEach(function(g){
    h+='<div class="vs3-folder">📁 '+h3Esc(g.f.name)+'</div>';
    (g.units||[]).forEach(function(u){
      var key=g.f.id+'|'+(u.uid||''), done=u.items.filter(function(it){ return it.done; }).length, left=u.items.length-done;
      var next=u.items.filter(function(it){ return !it.done; })[0]||null;
      var open=(VW175.open[key]!==undefined)?VW175.open[key]:(!u.uid && (g.units||[]).length===1);
      VW175.isOpen[key]=open;
      h+='<div class="vw-b" data-unit="'+h3Esc(key)+'"><button type="button" class="vw-bh" aria-expanded="'+(open?'true':'false')+'" onclick="vw175Tog(\''+h3Esc(key)+'\')">'
        +'<div class="vw-bn"><span>'+(open?'▾':'▸')+'</span><span style="flex:1;min-width:0">'+h3Esc(u.name||(u.uid?'':'그 밖의 영상')||'그 밖의 영상')+'</span>'+(left>0?'<span class="nw">남은 '+left+'</span>':'')+'</div>'
        +'<div class="vw-bm">'+h3Esc(vw175Meta(u.items))+' · '+done+'편 봄</div>'
        +'<div class="vw-bar"><div style="width:'+Math.round(done/u.items.length*100)+'%"></div></div></button>';
      if(next){
        h+='<button type="button" class="vw-go" onclick="'+(next.locked?'vs3LockedMsg()':('vs3Open(\''+next.v.id+'\')'))+'">'+(next.locked?'🔒 ':'▶ ')+h3Esc((next.p.kind?next.p.label:next.p.topic))+(done?'부터 이어 보기':'부터 보기')+'</button>';
      } else h+='<button type="button" class="vw-go done" onclick="vw175Tog(\''+h3Esc(key)+'\')">✓ 다 봤어요 · 다시 볼 영상 고르기</button>';
      if(open){ h+='<div class="vw-rows">'; u.items.forEach(function(it, i){ h+=vw175RowHtml(it, i, '').replace('vw175Go(', 'vs3Open('); }); h+='</div>'; }
      h+='</div>';
    });
  });
  el.innerHTML=h;
  vs3HomeBadge();
};
/* ── ② 찾기 (받은 영상 안에서만) ── */
function vw175FindHtml(groups, q){
  var num=/^p?\s?\d{1,3}$/i.test(q)?+q.replace(/\D/g, ''):0, hits=[], near=[], low=q.toLowerCase();
  groups.forEach(function(g){ (g.units||[]).forEach(function(u){
    var mine=[];
    u.items.forEach(function(it){ var ok=num?(it.p.page===num):(String(it.v.title).toLowerCase().indexOf(low)!==-1 || String(u.name||'').toLowerCase().indexOf(low)!==-1); if(ok){ hits.push(it); mine.push(it); } });
    if(num && mine.length) u.items.forEach(function(it){ if(mine.indexOf(it)===-1) near.push(it); });
    if(num && !mine.length){   /* 그 쪽에 영상이 없으면: 그 쪽을 품은 묶음(쪽 범위 안) */
      var pg=u.items.map(function(it){ return it.p.page; }).filter(function(x){ return x>0; });
      if(pg.length && num>=Math.min.apply(null, pg) && num<=Math.max.apply(null, pg)) u.items.forEach(function(it){ near.push(it); });
    }
  }); });
  var h='';
  if(hits.length){ h+='<div class="vw-sec">'+(num?('교재 p'+num+' 영상'):('「'+h3Esc(q)+'」 영상'))+' · '+hits.length+'편</div><div class="vw-b"><div class="vw-rows" style="border-top:none">'; hits.slice(0, 40).forEach(function(it, i){ h+=vw175RowHtml(it, i, '').replace('vw175Go(', 'vs3Open('); }); h+='</div></div>'; }
  else h+='<div class="vw-none"><b style="color:#0d2240">'+(num?('p'+num+'에는 받은 영상이 없어요'):('「'+h3Esc(q)+'」가 들어간 영상이 없어요'))+'</b><br>선생님이 내준 영상 가운데 해당하는 것이 없어요. 쪽 번호만 숫자로 넣어 보세요. (예: 51)</div>';
  if(near.length){ h+='<div class="vw-sec">'+(hits.length?'함께 보면 좋은 영상 (같은 개념)':'이 쪽이 들어 있는 개념의 영상')+'</div><div class="vw-b"><div class="vw-rows" style="border-top:none">'; near.slice(0, 20).forEach(function(it, i){ h+=vw175RowHtml(it, i, '').replace('vw175Go(', 'vs3Open('); }); h+='</div></div>'; }
  return h;
}

/* ── ③ 시청 화면 ── */
function vw175Mode(){ var m=''; try{ m=localStorage.getItem(VW175.modeKey)||''; }catch(e){} return m==='big'?'big':'side'; }
function vw175SetMode(m){ try{ localStorage.setItem(VW175.modeKey, m); }catch(e){} vw175Layout(); vw175Paint(); }
function vw175Layout(){
  var host=document.getElementById('vs3-playhost'); if(!host||!host.parentNode) return;
  var w=host.parentNode; w.id='vw-wrap'; var m=vw175Mode();
  w.classList.toggle('vw-side', m==='side'); w.classList.toggle('vw-big', m==='big');
}
/* 지금 영상이 든 묶음과 그 안 자리 */
function vw175Where(vid){
  var out=null;
  vw175Groups().forEach(function(g){ (g.units||[]).forEach(function(u){ u.items.forEach(function(it, i){ if(it.v.id===vid) out={ g:g, u:u, i:i, it:it }; }); }); });
  return out;
}
function vw175Paint(){ var el=document.getElementById('vs3-play-info'); if(el && VS3.cur){ var qa=document.getElementById('vs3-quiz-area'), keep=qa?qa.innerHTML:''; el.innerHTML=vs3PlayInfoHtml(); if(keep){ var q2=document.getElementById('vs3-quiz-area'); if(q2) q2.innerHTML=keep; } } }
vs3PlayInfoHtml=function(){
  var v=VS3.cur.v, f=VS3.cur.f, th=(f&&f.completeThreshold)||90, p=vw175Parse(v.title), w=vw175Where(v.id), m=vw175Mode();
  var items=w?w.u.items:[], i=w?w.i:0, prev=items[i-1]||null, next=items[i+1]||null;
  var h='<div class="vw-mode" role="group" aria-label="화면 모양"><button type="button" class="'+(m==='side'?'on':'')+'" aria-pressed="'+(m==='side'?'true':'false')+'" onclick="vw175SetMode(\'side\')">◧ 나란히 보기</button><button type="button" class="'+(m==='big'?'on':'')+'" aria-pressed="'+(m==='big'?'true':'false')+'" onclick="vw175SetMode(\'big\')">▭ 영상만 크게</button></div>';
  h+='<div style="display:flex;align-items:center;gap:8px">'+vw175Kd(p)+'<div class="t" style="flex:1;min-width:0">'+h3Esc(p.topic)+'</div></div>';
  h+='<div class="s">'+(p.page?('교재 p'+p.page+' · '):'')+(v.durationSec?('길이 '+vs3Fmt(v.durationSec)+' · '):'')+(VS3.cur.due?('마감 '+h3Esc(VS3.cur.due)+' · '):'')+'완료 기준 '+th+'%'+((f&&f.maxRate)?' · 최대 배속 '+f.maxRate+'배':'')+'</div>';
  if(w && items.length>1){
    h+='<div class="vw-pos"><span class="tx">'+h3Esc(w.u.name||'이 묶음')+' · '+items.length+'편 가운데 '+(i+1)+'번째</span>'
      +'<button type="button" class="vw-nav" '+(prev&&!prev.locked?'':'disabled ')+'onclick="'+(prev?('vw175Go(\''+prev.v.id+'\')'):'')+'" aria-label="이전 편">◀ 이전</button>'
      +'<button type="button" class="vw-nav pri" '+(next?'':'disabled ')+'onclick="'+(next?('vw175Go(\''+next.v.id+'\')'):'')+'" aria-label="다음 편">다음 ▶</button></div>';
  }
  /* 먼저 풀어 봤나요 — 안내만 (영상은 잠그지 않는다) */
  var pre=VW175.pre[v.id]||'';
  if(p.kind==='개념'){ h+='<div class="vw-card"><b>개념 영상이에요.</b>'+(p.page?(' 교재 p'+p.page+'을 펴 놓고 봐요.'):'')+' 듣다가 멈추고 따라 써 보면 더 오래 남아요.</div>'; }
  else if(p.kind){
    h+='<div class="vw-card" id="vw-pre"><b>'+(p.page?('교재 p'+p.page+' '):'')+h3Esc(p.label)+'</b> · 먼저 풀어 봤나요?'
      +'<div class="bt"><button type="button" class="'+(pre==='y'?'on':'')+'" aria-pressed="'+(pre==='y'?'true':'false')+'" onclick="vw175Pre(\'y\')">풀어 봤어요</button><button type="button" class="'+(pre==='n'?'on':'')+'" aria-pressed="'+(pre==='n'?'true':'false')+'" onclick="vw175Pre(\'n\')">아직이에요</button></div>'
      +(pre==='y'?'<div style="margin-top:8px">좋아요! 내 풀이와 <b>어디가 다른지</b> 찾으면서 봐요.</div>':'')
      +(pre==='n'?'<div style="margin-top:8px"><b>3분만</b> 먼저 풀어 보고 재생해요. 영상은 기다려 줘요.</div>':'')+'</div>';
  }
  /* 다 본 뒤 */
  var post=VW175.post[v.id]||'', seen=!!(VS3.ses&&VS3.ses.completed);
  if(seen){
    h+='<div class="vw-card post" id="vw-post"><b>영상을 보고 나서</b> · 이제 혼자 풀 수 있나요?'
      +'<div class="bt"><button type="button" class="'+(post==='y'?'on':'')+'" aria-pressed="'+(post==='y'?'true':'false')+'" onclick="vw175Post(\'y\')">이제 풀 수 있어요</button><button type="button" class="'+(post==='n'?'on':'')+'" aria-pressed="'+(post==='n'?'true':'false')+'" onclick="vw175Post(\'n\')">아직 모르겠어요</button></div>'
      +(post==='y'?('<div style="margin-top:8px">좋아요! 영상을 끄고 <b>한 번 더 혼자</b> 풀어 보면 내 것이 돼요.'+(next?' 그다음 다음 편으로 가요.':'')+'</div>'):'')
      +(post==='n'?'<div style="margin-top:8px">선생님께 전했어요. 막힌 곳에서 「질문 남기기」를 누르거나, <b>아하노트</b>에 어디서 막혔는지 적어 두세요.</div>':'')
      +(next&&!next.locked?('<div class="bt"><button type="button" style="background:#1d6fe8;border-color:#1d6fe8;color:#fff" onclick="vw175Go(\''+next.v.id+'\')">다음 편 ▶ '+h3Esc(next.p.kind?next.p.label:next.p.topic)+'</button></div>'):'')+'</div>';
  }
  h+='<button class="vs3-qbtn" onclick="vs3Question()">❓ 지금 이 부분 질문 남기기</button>';
  h+='<div id="vs3-quiz-area"></div>';
  if(w && items.length>1){
    h+='<div class="vw-lh">'+h3Esc(w.u.name||'이 묶음')+'의 영상'+(w.u.uid&&items.some(function(it){ return it.p.page>0; })?' · 교재 쪽 순서':'')+'</div><div id="vw-list">';
    items.forEach(function(it, k){ h+=vw175RowHtml(it, k, v.id); });
    h+='</div>';
  }
  h+='<div class="vs3-note">📌 시청 기록(어디까지 봤는지)은 선생님께 자동으로 전달됩니다. 영상을 끝까지 보면 완료로 표시돼요.</div>';
  return h;
};
function vw175Pre(a){ if(!VS3.cur) return; VW175.pre[VS3.cur.v.id]=a; vw175Paint(); }
function vw175Post(a){
  if(!VS3.cur||!VS3.ses) return; var vid=VS3.cur.v.id, was=VW175.post[vid]||''; VW175.post[vid]=a;
  if(a==='n' && was!=='n'){ VS3.ses.questions.push({ at:vs3Now(), memo:'영상을 다 봤는데 아직 모르겠어요' }); vs3Save(false); }
  vw175Paint();
}
/* 다른 편으로 — 지금 편 기록을 마무리해 저장하고 연다 */
function vw175Go(vid){
  if(!VS3.cur){ vs3Open(vid); return; }
  if(VS3.cur.v.id===vid) return;
  var ses=VS3.ses, cur=VS3.cur;
  try{ vs3CloseSeg(); vs3Save(true); }catch(e){}
  if(VS3.tick){ clearInterval(VS3.tick); VS3.tick=null; }
  if(VS3.saveTimer){ clearInterval(VS3.saveTimer); VS3.saveTimer=null; }
  /* 방금 본 편이 목록에 바로 «봄»으로 보이게 */
  try{ if(ses && cur && (ses.watched>0||ses.completed)){ if(!VS3.logs) VS3.logs=[]; VS3.logs.push({ video_id:cur.v.id, watched_sec:ses.watched, max_position_sec:ses.maxPos, completed:ses.completed, _local:1 }); } }catch(e){}
  vs3Open(vid);
  try{ var sc=document.getElementById('vs3-play-info'); if(sc) sc.scrollTop=0; var w=document.getElementById('vw-wrap'); if(w) w.scrollTop=0; }catch(e){}
}
vs3Open=(function(o){ return function(vid){
  vw175Layout();
  var r=o.apply(this, arguments);
  try{ if(VS3.cur){ var p=vw175Parse(VS3.cur.v.title), t=document.getElementById('vs3-play-title'), w=vw175Where(VS3.cur.v.id); if(t) t.textContent=(w&&w.u.name)?(w.u.name+' · '+(p.kind?p.label:p.topic)):VS3.cur.v.title; } }catch(e){}
  return r;
}; })(vs3Open);
/* 다 봤을 때(끝까지 · 완료 기준 넘김) 불리는 곳 — 확인 질문 뒤에 «보고 나서» 카드 */
vs3MaybeQuiz=(function(o){ return function(){
  var r=o.apply(this, arguments);
  try{ if(!document.getElementById('vw-post')) vw175Paint(); }catch(e){}
  return r;
}; })(vs3MaybeQuiz);
