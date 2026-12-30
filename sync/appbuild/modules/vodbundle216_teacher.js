/* ═════════════════════════════════════════════════════════════════
 * v19-216: 🎬 강의실 — 🧩 개념 묶음 · 묶음째 내주기/거두기 · 🗄 보관함 · 👤 학생별 배정
 *   (원장 2026-12-13 「영상을 문제마다 하나씩 만들어둔 이유는 나중에 학생들이 필요한 영상만 듣게 하기 위해서」
 *    「개념단위로 묶어두어야 한다」 「학생마다 배정된 영상보기가 불편하고 지난영상 삭제 및 배포가 편해야 한다」
 *    → 시안 https://claude.ai/artifact/7tkaqSUBa4WBhiG4a5zYcL «추천대로 학원앱 먼저»)
 *
 *  ① 🧩 개념 묶음 = 지금 있는 «단원»을 그대로 쓴다(학생앱·시청 지도가 이미 단원으로 묶어 보여 준다 → 학생앱은 안 고쳐도 바뀐다).
 *     「제목으로 개념 묶음 나누기」: 영상 제목(공수1 필수06 p51 … 261124)의 종류·번호·쪽을 읽고
 *     서버의 교재 문항 목록 bank_examples_<책>(열: 단원차례·종류·번호·쪽·구간)의 «구간» 이름으로 단원을 만든다.
 *     필수·발전 = 번호+쪽이 같은 줄의 구간 · (개념)·표시 없는 영상 = 그 쪽 뒤에 처음 나오는 구간 · 「마플」·쪽 없는 영상 = 그대로 둔다.
 *     한 번 나눈 폴더는 새로 올린 미분류 영상을 스스로 제자리에 넣는다.
 *  ② 묶음째 «내주기 · 거두기 · 보관함으로» — 왼쪽 「묶음 배정」. 받는 사람 = 반 칩 · 학생 골라서 · 받은 학생 전부.
 *     묶음에 영상을 더 올리면, 그 묶음의 다른 영상을 «모두» 받은 학생에게 저절로 따라간다(폴더마다 끌 수 있다).
 *     이 판을 처음 연 때(since)보다 나중에 올린 영상만 — 예전부터 일부러 안 내준 영상은 건드리지 않는다.
 *  ③ 🗄 보관함 — 영상을 지우지 않고 모든 학생에게서 숨긴다(받았던 학생을 기억 → 되살리면 그대로). 완전 삭제는 보관함 안에서만.
 *     같은 문항을 다시 찍은 영상(같은 종류·번호·쪽, 날짜만 다름)이 있으면 「새 영상으로 바꾸고 옛것은 보관」.
 *  ④ 👤 학생별 배정 — 학생 한 명이 묶음별로 무엇을 받았고 몇 편 봤는지 + 그 자리에서 내주기/거두기.
 *  ⑤ 거두기·삭제가 다른 기기에서 되살아나지 않게: lumen_vod_x216 = {off,on,gone,arch,fb}
 *     (배정 합치기가 «합집합»이라 PC 에서 거둔 것을 아이패드의 옛 사본이 되돌렸다 → 거둔 시각·다시 준 시각을 따로 적어 나중 것을 따른다)
 *     학생앱이 읽는 lumen_vod_assign {영상:{codes,due}} · lumen_vod_catalog 모양은 그대로다.
 *  ※ 문자열 연결로만 · 서버 쓰기는 lumen_store 동기화(새 키 하나)뿐.
 * ═════════════════════════════════════════════════════════════════ */
var VB216_KEY = 'lumen_vod_x216';
var VB216 = { x:null, books:{}, loading:{}, sel:{}, vsel:{}, open:{}, grp:{}, pick:{}, pickOpen:false, have:false, msg:'', undo:null, view:'list', stu:'', stuGrp:'', sopen:{}, asel:{}, busy:false, tried:{} };
var VB216_BOOKS = [ { key:'mf3119992', name:'개념원리 공통수학1', re:/공통수학\s*1|공수\s*1/ }, { key:'mf3129991', name:'개념원리 공통수학2', re:/공통수학\s*2|공수\s*2/ }, { key:'mf3219995', name:'개념원리 대수', re:/대수/ } ];
try{ if(typeof SYNC_KEYS!=='undefined' && SYNC_KEYS.indexOf(VB216_KEY)===-1) SYNC_KEYS.push(VB216_KEY); }catch(e){}

/* ── 저장소: 거둔 시각 · 준 시각 · 지운 것 · 보관 · 폴더 설정 ── */
function vb216Now(){ return new Date().toISOString(); }
function vb216Blank(){ return { off:{}, on:{}, gone:{}, arch:{}, fb:{} }; }
function vb216Clean(o){
  var x=vb216Blank(); if(!o||typeof o!=='object'||Array.isArray(o)) return x;
  ['off','on','gone','arch','fb'].forEach(function(k){ if(o[k]&&typeof o[k]==='object'&&!Array.isArray(o[k])) x[k]=o[k]; });
  if(typeof o.since==='string'&&o.since) x.since=o.since;   /* 자동 따라가기를 쓰기 시작한 때 — 그 전에 올린 영상은 건드리지 않는다 */
  return x;
}
function vb216X(){
  if(VB216.x===null){ var o=null; try{ o=JSON.parse(localStorage.getItem(VB216_KEY)||'null'); }catch(e){ o=null; } VB216.x=vb216Clean(o); }
  return VB216.x;
}
function vb216SaveX(){ try{ localStorage.setItem(VB216_KEY, JSON.stringify(vb216X())); }catch(e){ console.warn('[강의실 묶음] 저장 실패', e); } }
/* 두 사본 합치기 — 시각이 늦은 쪽 */
function vb216MergeX(a, b){
  a=vb216Clean(a); b=vb216Clean(b); var out=vb216Blank(), extra=false;
  ['off','on'].forEach(function(k){
    var ids={}; Object.keys(a[k]).forEach(function(i){ ids[i]=1; }); Object.keys(b[k]).forEach(function(i){ ids[i]=1; });
    Object.keys(ids).forEach(function(vid){
      var m={}, pa=a[k][vid]||{}, pb=b[k][vid]||{};
      Object.keys(pb).forEach(function(c){ m[c]=pb[c]; });
      Object.keys(pa).forEach(function(c){ if(!m[c]||String(pa[c])>String(m[c])){ m[c]=pa[c]; extra=true; } });
      out[k][vid]=m;
    });
  });
  Object.keys(b.gone).forEach(function(i){ out.gone[i]=b.gone[i]; });
  Object.keys(a.gone).forEach(function(i){ if(!out.gone[i]){ out.gone[i]=a.gone[i]; extra=true; } });
  ['arch','fb'].forEach(function(k){
    Object.keys(b[k]).forEach(function(i){ out[k][i]=b[k][i]; });
    Object.keys(a[k]).forEach(function(i){ var p=a[k][i], q=out[k][i]; if(!q||String((p&&p.at)||'')>String((q&&q.at)||'')){ out[k][i]=p; extra=true; } });
  });
  if(a.since&&b.since) out.since=(a.since<b.since)?a.since:b.since; else if(a.since||b.since) out.since=a.since||b.since;
  if(a.since&&out.since!==b.since) extra=true;
  return { obj:out, extra:extra };
}
/* 배정에서 «거둔 뒤 다시 주지 않은» 학생을 뺀다 → 바뀌었으면 true */
function vb216FilterAssign(A){
  var x=vb216X(), ch=false; if(!A||typeof A!=='object') return false;
  Object.keys(x.off).forEach(function(vid){
    var a=A[vid]; if(!a||!Array.isArray(a.codes)) return;
    var off=x.off[vid]||{}, on=x.on[vid]||{};
    var keep=a.codes.filter(function(c){ return !(off[c] && String(off[c])>=String(on[c]||'')); });
    if(keep.length!==a.codes.length){ a.codes=keep; ch=true; }
  });
  Object.keys(x.gone).forEach(function(id){ if(A[id]){ delete A[id]; ch=true; } });
  return ch;
}
function vb216FilterCatalog(C){
  var x=vb216X(), ch=false; if(!C) return false;
  var n1=(C.videos||[]).length, n2=(C.units||[]).length;
  C.videos=(C.videos||[]).filter(function(v){ return !(v&&x.gone[v.id]); });
  C.units=(C.units||[]).filter(function(u){ return !(u&&x.gone[u.id]); });
  if(C.videos.length!==n1||C.units.length!==n2) ch=true;
  return ch;
}
function vb216ReadLS(k, d){ try{ var o=JSON.parse(localStorage.getItem(k)||'null'); return (o&&typeof o==='object')?o:d; }catch(e){ return d; } }

/* 저장할 때마다 «무엇이 빠지고 들어왔나»를 적는다 — 배정을 고치는 모든 길(체크·일괄·묶음·삭제)이 여기를 지난다 */
if(typeof vodSaveAssign==='function'){
  vodSaveAssign=(function(o){ return function(){
    try{
      vodEnsure();
      var prev=vb216ReadLS('lumen_vod_assign', {}), x=vb216X(), now=vb216Now(), ch=false, ids={};
      Object.keys(prev).forEach(function(i){ ids[i]=1; }); Object.keys(VOD_ASSIGN||{}).forEach(function(i){ ids[i]=1; });
      Object.keys(ids).forEach(function(vid){
        var p=(prev[vid]&&Array.isArray(prev[vid].codes))?prev[vid].codes:[], q=(VOD_ASSIGN[vid]&&Array.isArray(VOD_ASSIGN[vid].codes))?VOD_ASSIGN[vid].codes:[];
        p.forEach(function(c){ if(q.indexOf(c)===-1){ if(!x.off[vid]) x.off[vid]={}; x.off[vid][c]=now; ch=true; } });
        q.forEach(function(c){ if(p.indexOf(c)===-1){ if(!x.on[vid]) x.on[vid]={}; x.on[vid][c]=now; ch=true; } });
      });
      if(ch) vb216SaveX();
    }catch(e){ console.warn('[강의실 묶음] 배정 기록', e); }
    return o.apply(this, arguments);
  }; })(vodSaveAssign);
}
if(typeof vodSaveCatalog==='function'){
  vodSaveCatalog=(function(o){ return function(){
    try{
      vodEnsure();
      var prev=vb216ReadLS('lumen_vod_catalog', {}), x=vb216X(), now=vb216Now(), ch=false, have={};
      (VOD_CATALOG.videos||[]).forEach(function(v){ if(v&&v.id) have[v.id]=1; }); (VOD_CATALOG.units||[]).forEach(function(u){ if(u&&u.id) have[u.id]=1; });
      (prev.videos||[]).concat(prev.units||[]).forEach(function(it){ if(it&&it.id&&!have[it.id]&&!x.gone[it.id]){ x.gone[it.id]=now; ch=true; } });
      if(ch) vb216SaveX();
    }catch(e){ console.warn('[강의실 묶음] 삭제 기록', e); }
    return o.apply(this, arguments);
  }; })(vodSaveCatalog);
}
/* 불러올 때: 지운 것 · 거둔 것을 걸러 낸다 (서버와 합치면서 되살아난 것) */
if(typeof vodEnsure==='function'){
  vodEnsure=(function(o){ return function(){
    var c0=(VOD_CATALOG===null), a0=(VOD_ASSIGN===null);
    var r=o.apply(this, arguments);
    try{
      if(c0 && VOD_CATALOG && vb216FilterCatalog(VOD_CATALOG)) localStorage.setItem('lumen_vod_catalog', JSON.stringify(VOD_CATALOG));
      if(a0 && VOD_ASSIGN && vb216FilterAssign(VOD_ASSIGN)) localStorage.setItem('lumen_vod_assign', JSON.stringify(VOD_ASSIGN));
    }catch(e){}
    return r;
  }; })(vodEnsure);
}
/* 서버에서 내려받을 때: 내 키는 합치고, 배정·목록은 걸러서 넘긴다 */
if(typeof safePullSetItem==='function'){
  safePullSetItem=(function(o){ return function(key, value){
    try{
      if(key===VB216_KEY){
        var cloud=null; try{ cloud=(typeof value==='string')?JSON.parse(value):value; }catch(e){ cloud=null; }
        var m=vb216MergeX(vb216ReadLS(VB216_KEY, null), cloud);
        var r=o.call(this, key, JSON.stringify(m.obj));
        VB216.x=null;
        if(m.extra && typeof scheduleSync==='function'){ try{ scheduleSync(key); }catch(e){} }
        /* 새로 알게 된 «거둠·지움»을 이미 받아 둔 배정·목록에도 적용 */
        var A=vb216ReadLS('lumen_vod_assign', null);
        if(A && vb216FilterAssign(A)){ localStorage.setItem('lumen_vod_assign', JSON.stringify(A)); if(typeof VOD_ASSIGN!=='undefined') VOD_ASSIGN=null; }
        var C=vb216ReadLS('lumen_vod_catalog', null);
        if(C && vb216FilterCatalog(C)){ localStorage.setItem('lumen_vod_catalog', JSON.stringify(C)); if(typeof VOD_CATALOG!=='undefined') VOD_CATALOG=null; }
        return r;
      }
      if(key==='lumen_vod_assign' || key==='lumen_vod_catalog'){
        var v=null; try{ v=(typeof value==='string')?JSON.parse(value):value; }catch(e){ v=null; }
        if(v && typeof v==='object'){
          var chg=(key==='lumen_vod_assign')?vb216FilterAssign(v):vb216FilterCatalog(v);
          if(chg) return o.call(this, key, JSON.stringify(v));
        }
      }
    }catch(e){ console.warn('[강의실 묶음] 내려받기', e); }
    return o.apply(this, arguments);
  }; })(safePullSetItem);
}

/* ── 보관함: 보관한 영상은 어느 목록에도 안 나온다 ── */
function vb216IsArch(vid){ var a=vb216X().arch[vid]; return !!(a&&a.a); }
function vb216AllOf(fid){ vodEnsure(); return (VOD_CATALOG.videos||[]).filter(function(v){ return v&&v.folderId===fid; }); }
if(typeof vodVideosOf==='function'){
  vodVideosOf=(function(o){ return function(fid){ return o.apply(this, arguments).filter(function(v){ return !vb216IsArch(v.id); }); }; })(vodVideosOf);
}

/* ── 제목 읽기 ── */
function vb216Parse(title){
  var t=String(title||''), r={ kind:'', nums:[], page:0, date:0, marple:/마플/.test(t), label:'수업', topic:'' };
  r.date=(typeof vodTitleDate==='function')?(vodTitleDate(t)||0):0;
  var pg=t.match(/(?:^|[^A-Za-z0-9])p\s?(\d{1,3})(?![0-9])/); if(pg) r.page=+pg[1];
  var m=t.match(/(필수|발전|보기|유제|예제)\s*(\d{1,2}(?:\s*[,·]\s*\d{1,2})*)/);
  if(/\(개념\)/.test(t)){ r.kind='개념'; r.label='개념'; }
  else if(m){ r.kind=m[1]; r.nums=m[2].split(/[,·]/).map(function(n){ return +String(n).trim(); }).filter(function(n){ return n>0; }); r.label=m[1]+r.nums.map(function(n){ return (n<10?'0':'')+n; }).join('·'); }
  var topic=t.replace(/(?:^|\s)\d{6}\s*$/, '').replace(/^\S+\s+/, '').replace(/마플\s*/, '').replace(/\(개념\)\s*/, '').replace(/(필수|발전|보기|유제|예제)\s*\d{1,2}(?:\s*[,·]\s*\d{1,2})*번?\s*/, '').replace(/(?:^|\s)p\s?\d{1,3}(?=\s|$)/, ' ').replace(/\s+/g, ' ').trim();
  r.topic=topic||t;
  return r;
}
function vb216KindRank(p){ return p.kind==='개념'?0:(p.kind===''?1:2); }
function vb216Cmp(a, b){
  var pa=vb216Parse(a.title), pb=vb216Parse(b.title);
  var ga=pa.page||999, gb=pb.page||999; if(ga!==gb) return ga-gb;
  var ka=vb216KindRank(pa), kb=vb216KindRank(pb); if(ka!==kb) return ka-kb;
  var na=pa.nums[0]||0, nb=pb.nums[0]||0; if(na!==nb) return na-nb;
  if(pa.date!==pb.date) return pa.date-pb.date;
  return (a.order||0)-(b.order||0);
}
function vb216Fb(fid){ return vb216X().fb[fid]||{}; }
function vb216SetFb(fid, patch){ var x=vb216X(), cur=x.fb[fid]||{}, o={}; Object.keys(cur).forEach(function(k){ o[k]=cur[k]; }); Object.keys(patch).forEach(function(k){ o[k]=patch[k]; }); o.at=vb216Now(); x.fb[fid]=o; vb216SaveX(); }
function vb216FollowOn(fid){ return vb216Fb(fid).follow!==0; }
/* 나눈 폴더는 단원 안 순서 = 교재 쪽 순서 (강의 관리 · 시청 지도 · 왼쪽 목록 공통) */
if(typeof vodGroupedVideos==='function'){
  vodGroupedVideos=(function(o){ return function(fid){
    var g=o.apply(this, arguments);
    try{ if(vb216Fb(fid).auto){ g.forEach(function(x){ if(x.u) x.videos=x.videos.slice().sort(vb216Cmp); }); } }catch(e){}
    return g;
  }; })(vodGroupedVideos);
}

/* ── 교재 문항 목록 (서버 bank_examples_<책>) ── */
function vb216GuessBook(f){ var n=String((f&&f.name)||''); for(var i=0;i<VB216_BOOKS.length;i++){ if(VB216_BOOKS[i].re.test(n)) return VB216_BOOKS[i].key; } return ''; }
function vb216BookKey(fid){ var fb=vb216Fb(fid); if(typeof fb.book==='string') return fb.book; return vb216GuessBook(vodFolderById(fid)); }
function vb216BookName(k){ for(var i=0;i<VB216_BOOKS.length;i++){ if(VB216_BOOKS[i].key===k) return VB216_BOOKS[i].name; } return ''; }
function vb216Sections(rows){
  var secs=[], by={};
  (rows||[]).forEach(function(r){
    var name=String(r[4]||''), pg=+r[3]||0; if(!name) return;
    var k=r[0]+'|'+name, s=by[k];
    if(!s){ s=by[k]={ name:name, ch:+r[0]||0, lo:pg, hi:pg, rows:[] }; secs.push(s); }
    if(pg&&pg<s.lo) s.lo=pg; if(pg>s.hi) s.hi=pg; s.rows.push(r);
  });
  secs.sort(function(a,b){ return (a.lo-b.lo)||(a.ch-b.ch); });
  return secs;
}
function vb216Book(key){
  if(!key) return null;
  if(VB216.books[key]) return VB216.books[key];
  var c=vb216ReadLS('vb216_book_'+key, null);
  if(c&&Array.isArray(c.rows)&&c.rows.length){ VB216.books[key]={ rows:c.rows, secs:vb216Sections(c.rows) }; return VB216.books[key]; }
  return null;
}
function vb216LoadBook(key, cb){
  if(!key){ if(cb) cb(null); return; }
  if(vb216Book(key)){ if(cb) cb(vb216Book(key)); return; }
  if(VB216.loading[key]){ return; }
  var cl=null; try{ cl=(typeof getSupaClient==='function')?getSupaClient():null; }catch(e){ cl=null; }   /* v19-217: 서버 연결은 getSupaClient() — 전역 sb 는 없다 */
  if(!cl){ if(cb) cb(null); return; }
  VB216.loading[key]=true;
  try{
    cl.from('lumen_store').select('value').eq('key', 'bank_examples_'+key).then(function(r){
      VB216.loading[key]=false;
      var v=(r&&r.data&&r.data[0])?r.data[0].value:null; if(typeof v==='string'){ try{ v=JSON.parse(v); }catch(e){ v=null; } }
      var rows=(v&&Array.isArray(v['줄']))?v['줄']:[];
      if(rows.length){ VB216.books[key]={ rows:rows, secs:vb216Sections(rows) }; try{ localStorage.setItem('vb216_book_'+key, JSON.stringify({ rows:rows, at:vb216Now() })); }catch(e){} }
      if(cb) cb(vb216Book(key));
    }, function(){ VB216.loading[key]=false; if(cb) cb(null); });
  }catch(e){ VB216.loading[key]=false; if(cb) cb(null); }
}
/* 이 영상이 들어갈 구간 이름 ('' = 못 정함) */
function vb216SectionOf(title, book){
  if(!book) return '';
  var p=vb216Parse(title); if(p.marple) return '';
  var i, s, hit=[];
  if((p.kind==='필수'||p.kind==='발전') && p.nums.length){
    var no=(p.nums[0]<10?'0':'')+p.nums[0];
    book.secs.forEach(function(sec){ sec.rows.forEach(function(r){ if(String(r[2])===no && (!p.page||+r[3]===p.page)) hit.push(sec.name); }); });
    var uniq={}; hit.forEach(function(n){ uniq[n]=1; });
    if(Object.keys(uniq).length===1) return hit[0];
  }
  if(!p.page) return '';
  for(i=0;i<book.secs.length;i++){ s=book.secs[i]; if(s.hi>=p.page) return (p.page>=s.lo-12)?s.name:''; }
  return '';
}
/* 나누기 계획: [{name, vids[], lo, hi}] + rest[] */
function vb216Plan(fid){
  var book=vb216Book(vb216BookKey(fid)); if(!book) return null;
  var by={}, order=[], rest=[];
  vodVideosOf(fid).forEach(function(v){
    var n=vb216SectionOf(v.title, book);
    if(!n){ rest.push(v); return; }
    if(!by[n]){ by[n]={ name:n, vids:[] }; order.push(n); }
    by[n].vids.push(v);
  });
  var idx={}; book.secs.forEach(function(s, i){ if(idx[s.name]===undefined) idx[s.name]=i; });
  order.sort(function(a,b){ return idx[a]-idx[b]; });
  return { groups:order.map(function(n){ by[n].vids.sort(vb216Cmp); by[n].ord=idx[n]; return by[n]; }), rest:rest };
}
function vb216ApplyPlan(fid, onlyNew){
  var plan=vb216Plan(fid); if(!plan) return 0;
  vodEnsure();
  var units=vodUnitsOf(fid), now=vb216Now(), moved=0, seq=0, touched={};
  plan.groups.forEach(function(g){
    var u=units.filter(function(x){ return x.name===g.name; })[0];
    var need=g.vids.filter(function(v){ return onlyNew?(vodVideoUnitId(v)===''):true; });
    if(!u && need.length){ u={ id:vodId('vu'), folderId:fid, name:g.name, order:(g.ord+1)*10 }; VOD_CATALOG.units.push(u); units.push(u); }
    if(u && !onlyNew) u.order=(g.ord+1)*10;
    g.vids.forEach(function(v){
      seq++;
      if(onlyNew && vodVideoUnitId(v)!=='') return;
      if(v.unitId!==u.id){ if(v.unitId) touched[v.unitId]=1; v.unitId=u.id; v.movedAt=now; moved++; }
      if(!onlyNew) v.order=seq;
    });
  });
  if(!onlyNew){
    plan.rest.forEach(function(v){ seq++; v.order=seq; });
    /* 영상이 다 빠진 옛 단원은 지운다 */
    VOD_CATALOG.units=VOD_CATALOG.units.filter(function(u){
      if(u.folderId!==fid||!touched[u.id]) return true;
      return VOD_CATALOG.videos.some(function(v){ return v.folderId===fid && v.unitId===u.id; });
    });
  }
  if(moved||!onlyNew) vodSaveCatalog();
  return moved;
}
/* 화면을 그리기 전에: 나눈 폴더의 새 영상을 제자리에 · 묶음을 받은 학생에게 새 영상 따라가기 */
function vb216Tidy(){
  if(VB216.busy) return; VB216.busy=true;
  try{
    vodEnsure();
    var fid=vodDefaultFolder(); if(!fid){ VB216.busy=false; return; }
    var fb=vb216Fb(fid), placed=0;
    if(fb.auto){
      var loose=vodVideosOf(fid).filter(function(v){ return vodVideoUnitId(v)==='' && !VB216.tried[v.id+'|'+v.title]; });
      if(loose.length){
        if(vb216Book(vb216BookKey(fid))){ loose.forEach(function(v){ VB216.tried[v.id+'|'+v.title]=1; }); placed=vb216ApplyPlan(fid, true); }
        else vb216LoadBook(vb216BookKey(fid), function(b){ if(b && typeof render==='function') render(); });
      }
    }
    var given=0;
    var x0=vb216X(); if(!x0.since){ x0.since=vb216Now(); vb216SaveX(); }
    if(vb216FollowOn(fid)){
      var pairs=[], since=x0.since;
      vodGroupedVideos(fid).forEach(function(g){
        if(!g.u) return;
        var fresh=g.videos.filter(function(v){ return !VOD_ASSIGN[v.id] && String(v.created_at||'')>since; }), old=g.videos.filter(function(v){ return !!VOD_ASSIGN[v.id]; });
        if(!fresh.length||!old.length) return;
        var codes=(VOD_ASSIGN[old[0].id].codes||[]).filter(function(c){ return old.every(function(v){ return (VOD_ASSIGN[v.id].codes||[]).indexOf(c)!==-1; }); });
        fresh.forEach(function(v){
          VOD_ASSIGN[v.id]={ codes:codes.slice(), due:'' };
          if(codes.length){ given++; codes.forEach(function(c){ pairs.push([v.id, c]); }); }
        });
      });
      if(pairs.length){ try{ if(typeof vod5MarkPairs==='function') vod5MarkPairs(pairs); }catch(e){} vodSaveAssign(); }
    }
    if(placed||given){ try{ vodToast((placed?('새 영상 '+placed+'편을 개념 묶음에 넣었어요'):'')+(placed&&given?' · ':'')+(given?('새 영상 '+given+'편을 그 묶음을 받은 학생에게 내줬어요'):'')); }catch(e){} }
  }catch(e){ console.warn('[강의실 묶음] 정리', e); }
  VB216.busy=false;
}

/* ── 배정 바꾸기 (되돌리기 한 번) ── */
function vb216Snap(){ return { a:JSON.stringify(VOD_ASSIGN), arch:JSON.stringify(vb216X().arch) }; }
function vb216Undo(){
  var u=VB216.undo; if(!u) return;
  try{ VOD_ASSIGN=JSON.parse(u.a); vb216X().arch=JSON.parse(u.arch); Object.keys(vb216X().arch).forEach(function(k){ if(vb216X().arch[k]) vb216X().arch[k].at=vb216Now(); }); vb216SaveX(); vodSaveAssign(); }catch(e){}
  VB216.undo=null; VB216.msg='방금 한 일을 되돌렸어요.'; render();
}
function vb216Give(vids, codes){
  vodEnsure(); var n=0, pairs=[];
  vids.forEach(function(vid){
    var a=VOD_ASSIGN[vid]||{ codes:[], due:'' }; if(!Array.isArray(a.codes)) a.codes=[];
    codes.forEach(function(c){ if(a.codes.indexOf(c)===-1){ a.codes.push(c); pairs.push([vid, c]); n++; } });
    VOD_ASSIGN[vid]=a;
  });
  if(pairs.length){ try{ if(typeof vod5MarkPairs==='function') vod5MarkPairs(pairs); }catch(e){} }
  vodSaveAssign(); return n;
}
function vb216Take(vids, codes){
  vodEnsure(); var n=0;
  vids.forEach(function(vid){
    var a=VOD_ASSIGN[vid]; if(!a||!Array.isArray(a.codes)) return;
    var keep=a.codes.filter(function(c){ return codes.indexOf(c)===-1; }); n+=a.codes.length-keep.length; a.codes=keep;
  });
  vodSaveAssign(); return n;
}
function vb216Archive(vids){
  vodEnsure(); var x=vb216X(), now=vb216Now();
  vids.forEach(function(vid){
    var a=VOD_ASSIGN[vid]||{ codes:[], due:'' };
    x.arch[vid]={ a:1, at:now, kept:(a.codes||[]).slice() };
    a.codes=[]; VOD_ASSIGN[vid]=a;
  });
  vb216SaveX(); vodSaveAssign();
}
function vb216Restore(vids){
  vodEnsure(); var x=vb216X(), now=vb216Now(), pairs=[];
  vids.forEach(function(vid){
    var r=x.arch[vid]; if(!r||!r.a) return;
    var a=VOD_ASSIGN[vid]||{ codes:[], due:'' }; if(!Array.isArray(a.codes)) a.codes=[];
    (r.kept||[]).forEach(function(c){ if(a.codes.indexOf(c)===-1){ a.codes.push(c); pairs.push([vid, c]); } });
    VOD_ASSIGN[vid]=a; x.arch[vid]={ a:0, at:now, kept:[] };
  });
  try{ if(pairs.length && typeof vod5MarkPairs==='function') vod5MarkPairs(pairs); }catch(e){}
  vb216SaveX(); vodSaveAssign();
}
function vb216Purge(vids){
  vodEnsure(); var x=vb216X(), now=vb216Now();
  VOD_CATALOG.videos=VOD_CATALOG.videos.filter(function(v){ return vids.indexOf(v.id)===-1; });
  vids.forEach(function(vid){ delete VOD_ASSIGN[vid]; delete x.arch[vid]; x.gone[vid]=now; });
  vb216SaveX(); vodSaveCatalog(); vodSaveAssign();
}

/* ── 화면 공통 ── */
function vb216Students(){ return vodActiveStudents().filter(function(s){ return s&&s.lumen_rec_code; }); }
function vb216Groups(){ var seen={}, out=[]; vb216Students().forEach(function(s){ var g=s.group||'반 없음'; if(!seen[g]){ seen[g]=1; out.push(g); } }); return out; }
function vb216Dur(vs){ var t=0; vs.forEach(function(v){ t+=(v.durationSec||0); }); return Math.round(t/60); }
function vb216Meta(vs){
  var lo=999, hi=0, k={ c:0, p:0, d:0, e:0 };
  vs.forEach(function(v){ var p=vb216Parse(v.title); if(p.page){ if(p.page<lo) lo=p.page; if(p.page>hi) hi=p.page; } if(p.kind==='개념') k.c++; else if(p.kind==='필수') k.p++; else if(p.kind==='발전') k.d++; else k.e++; });
  var s=(hi?('p'+lo+(hi>lo?('~'+hi):'')+' · '):'')+vs.length+'편 · '+vb216Dur(vs)+'분';
  var parts=[]; if(k.c) parts.push('개념 '+k.c); if(k.p) parts.push('필수 '+k.p); if(k.d) parts.push('발전 '+k.d); if(k.e&&(k.c||k.p||k.d)) parts.push('그 밖 '+k.e);
  return s+(parts.length?(' · '+parts.join(' · ')):'');
}
/* 묶음을 받은 학생: 모든 영상을 받은 수 · 일부만 받은 수 */
function vb216Have(vs){
  var cnt={}, full=0, part=0;
  vs.forEach(function(v){ vodAssignOf(v.id).codes.forEach(function(c){ cnt[c]=(cnt[c]||0)+1; }); });
  Object.keys(cnt).forEach(function(c){ if(cnt[c]>=vs.length) full++; else part++; });
  return { full:full, part:part, codes:Object.keys(cnt) };
}
function vb216Btn(label, act, kind, extra){
  var st={ pri:'background:#1d6fe8;color:#fff;border:2px solid #1d6fe8', line:'background:#fff;color:#0d2240;border:2px solid #0d2240', soft:'background:#fff;color:#334155;border:1px solid #cbd5e1', warn:'background:#fff7ed;color:#9a3412;border:1px solid #fdba74' }[kind||'soft'];
  return '<button type="button" onclick="'+act+'" style="'+st+';border-radius:10px;padding:9px 14px;font-size:12.5px;font-weight:800;font-family:inherit;cursor:pointer;'+(extra||'')+'">'+label+'</button>';
}
function vb216Badge(p){
  var c=p.kind==='개념'?['#dbeafe','#1e3a8a']:(p.kind==='발전'?['#fce7f3','#831843']:(p.kind===''?['#e2e8f0','#334155']:['#ffedd5','#7c2d12']));
  return '<span style="flex:none;min-width:52px;text-align:center;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:800;background:'+c[0]+';color:'+c[1]+'">'+vodEsc(p.label)+'</span>';
}

/* ── 「묶음 배정」 화면 ── */
function vb216Targets(fid){
  var ids={}, out=[];
  vodGroupedVideos(fid).forEach(function(g){ g.videos.forEach(function(v){ if(VB216.sel[fid+'|'+g.uid]||VB216.vsel[v.id]){ if(!ids[v.id]){ ids[v.id]=1; out.push(v.id); } } }); });
  return out;
}
function vb216Codes(vids){
  var set={}, studs=vb216Students();
  if(VB216.have){ vids.forEach(function(vid){ vodAssignOf(vid).codes.forEach(function(c){ set[c]=1; }); }); return Object.keys(set); }
  studs.forEach(function(s){ if(VB216.grp[s.group||'반 없음']||VB216.pick[s.lumen_rec_code]) set[s.lumen_rec_code]=1; });
  return Object.keys(set);
}
function vb216WhoText(codes){
  if(VB216.have) return '받은 학생 '+codes.length+'명';
  var g=Object.keys(VB216.grp).filter(function(k){ return VB216.grp[k]; });
  return (g.length?(g.join(' · ')+' '):'')+codes.length+'명';
}
function vb216Tog(kind, key){
  var m=VB216[kind]; m[key]=!m[key]; if(kind==='grp'||kind==='pick') VB216.have=false; VB216.msg=''; render();
}
function vb216SetHave(){ VB216.have=!VB216.have; if(VB216.have){ VB216.grp={}; VB216.pick={}; } VB216.msg=''; render(); }
function vb216Do(what){
  var fid=vodDefaultFolder(), vids=vb216Targets(fid);
  if(!vids.length){ VB216.msg='먼저 왼쪽에서 묶음이나 영상을 골라 주세요.'; render(); return; }
  if(what==='arch'){
    if(!confirm('영상 '+vids.length+'편을 보관함으로 옮길까요?\n\n모든 학생 화면에서 사라집니다. 시청 기록은 남고, 보관함에서 되살릴 수 있어요.')) return;
    VB216.undo=vb216Snap(); vb216Archive(vids); VB216.sel={}; VB216.vsel={};
    VB216.msg='영상 '+vids.length+'편을 보관함으로 옮겼어요.'; render(); return;
  }
  var codes=vb216Codes(vids);
  if(!codes.length){ VB216.msg=(what==='take'&&VB216.have)?'고른 영상을 받은 학생이 없어요.':'누구에게 할지 골라 주세요 — 반을 누르거나 「학생 골라서」.'; render(); return; }
  var snap=vb216Snap(), n;
  if(what==='give'){ n=vb216Give(vids, codes); VB216.msg=n?('영상 '+vids.length+'편을 '+vb216WhoText(codes)+'에게 내줬어요. (새로 '+n+'건 · 이미 받은 것은 그대로)'):'고른 학생은 이 영상을 이미 모두 받았어요.'; }
  else { n=vb216Take(vids, codes); VB216.msg=n?('영상 '+vids.length+'편을 '+vb216WhoText(codes)+'에게서 거뒀어요. ('+n+'건 · 시청 기록은 남아 있어요)'):'고른 학생은 이 영상을 받지 않았어요.'; }
  VB216.undo=n?snap:null; render();
}
function vb216SetView(v){ VB216.view=v; VB216.asel={}; VB216.msg=''; VB216.undo=null; render(); }
function vb216ToggleFollow(){ var fid=vodDefaultFolder(); vb216SetFb(fid, { follow:vb216FollowOn(fid)?0:1 }); render(); }
/* 같은 문항을 다시 찍은 영상 [{neu, olds[]}] */
function vb216Dups(fid){
  var by={}, out=[];
  vodVideosOf(fid).forEach(function(v){ var p=vb216Parse(v.title); if(!p.nums.length||!p.date) return; var k=(p.marple?'M':'')+p.kind+p.nums.join(',')+'p'+p.page; (by[k]=by[k]||[]).push(v); });
  Object.keys(by).forEach(function(k){ var a=by[k]; if(a.length<2) return; a.sort(function(x,y){ return vb216Parse(y.title).date-vb216Parse(x.title).date; }); if(vb216Parse(a[0].title).date===vb216Parse(a[1].title).date) return; out.push({ neu:a[0], olds:a.slice(1) }); });
  return out;
}
function vb216Swap(newId){
  var fid=vodDefaultFolder(), d=vb216Dups(fid).filter(function(x){ return x.neu.id===newId; })[0]; if(!d) return;
  if(!confirm('「'+d.neu.title+'」로 바꿀까요?\n\n옛 영상 '+d.olds.length+'편을 받았던 학생에게 새 영상을 내주고, 옛 영상은 보관함으로 옮깁니다.')) return;
  var codes={}; d.olds.forEach(function(v){ vodAssignOf(v.id).codes.forEach(function(c){ codes[c]=1; }); });
  VB216.undo=vb216Snap(); vb216Give([d.neu.id], Object.keys(codes)); vb216Archive(d.olds.map(function(v){ return v.id; }));
  VB216.msg='새 영상으로 바꿨어요. 옛 영상 '+d.olds.length+'편은 보관함에 있어요.'; render();
}
function vb216SplitOpen(){
  var fid=vodDefaultFolder(), key=vb216BookKey(fid);
  if(key && !vb216Book(key)){ vodToast('교재 문항 목록을 받는 중…'); vb216LoadBook(key, function(b){ if(b) vb216SplitOpen(); else { vodCloseOv(); alert('교재 문항 목록을 받지 못했어요. 인터넷 연결을 확인한 뒤 다시 눌러 주세요.'); } }); return; }
  var f=vodFolderById(fid), h='<div style="background:#fff;border-radius:16px;max-width:560px;width:100%;max-height:86vh;display:flex;flex-direction:column;overflow:hidden">';
  h+='<div style="background:#0d2240;color:#fff;padding:13px 17px;font-size:14px;font-weight:800">🧩 제목으로 개념 묶음 나누기 — '+vodEsc(f?f.name:'')+'</div>';
  h+='<div style="padding:13px 17px;overflow:auto;flex:1;font-size:12.5px;color:#334155;line-height:1.7">';
  h+='<div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><b style="flex:none">교재</b><select onchange="vb216PickBook(this.value)" style="flex:1;border:1px solid #cbd5e1;border-radius:8px;padding:7px 9px;font-size:12.5px;font-family:inherit">';
  h+='<option value=""'+(key?'':' selected')+'>(없음 — 자동으로 못 나눔)</option>';
  VB216_BOOKS.forEach(function(b){ h+='<option value="'+b.key+'"'+(b.key===key?' selected':'')+'>'+vodEsc(b.name)+'</option>'; });
  h+='</select></div>';
  var plan=key?vb216Plan(fid):null;
  if(!plan){ h+='<div style="background:#fff7ed;border:1px solid #fdba74;border-radius:10px;padding:11px 13px;color:#7c2d12">이 폴더에 맞는 교재 문항 목록이 없어요. 지금 있는 단원이 그대로 개념 묶음으로 쓰입니다(강의 관리에서 단원을 만들고 영상을 옮기면 돼요).</div>'; }
  else {
    var n=0; plan.groups.forEach(function(g){ n+=g.vids.length; });
    h+='<div style="margin-bottom:8px"><b style="color:#0d2240">묶음 '+plan.groups.length+'개 · 영상 '+n+'편</b>'+(plan.rest.length?(' · 못 묶는 영상 '+plan.rest.length+'편(지금 자리 그대로)'):'')+'</div>';
    plan.groups.forEach(function(g){ h+='<div style="display:flex;gap:8px;padding:6px 0;border-bottom:1px solid #f1f5f9"><b style="flex:1;color:#0d2240">'+vodEsc(g.name)+'</b><span style="color:#64748b;flex:none">'+vodEsc(vb216Meta(g.vids))+'</span></div>'; });
    if(plan.rest.length){ h+='<div style="margin-top:10px;color:#64748b"><b>못 묶는 영상</b> (마플 · 쪽 번호 없음 등)</div>'; plan.rest.slice(0,8).forEach(function(v){ h+='<div style="color:#64748b">· '+vodEsc(v.title)+'</div>'; }); if(plan.rest.length>8) h+='<div style="color:#94a3b8">… 그 밖 '+(plan.rest.length-8)+'편</div>'; }
    h+='<div style="margin-top:12px;background:#eff6ff;border-radius:10px;padding:10px 13px;color:#1e3a8a">· 지금 단원 가운데 영상이 다 빠지는 것은 지워져요. 배정·시청 기록은 그대로예요.<br>· <b>학생앱 강의실 목록도 이 묶음으로 바로 바뀝니다.</b><br>· 이 폴더에 새로 올리는 영상은 스스로 제 묶음에 들어가요.</div>';
  }
  h+='</div><div style="padding:12px 17px;border-top:1px solid #f1f5f9;display:flex;justify-content:flex-end;gap:8px">'+vb216Btn('취소', 'vodCloseOv()', 'soft')+(plan&&plan.groups.length?vb216Btn('이대로 나누기', 'vb216SplitApply()', 'pri'):'')+'</div></div>';
  vodOverlay(h);
}
function vb216PickBook(key){ vb216SetFb(vodDefaultFolder(), { book:key }); vb216SplitOpen(); }
function vb216SplitApply(){
  var fid=vodDefaultFolder(); vb216SetFb(fid, { auto:1, book:vb216BookKey(fid) });
  var n=vb216ApplyPlan(fid, false); vodCloseOv(); VB216.sel={}; VB216.vsel={}; VB216.msg='개념 묶음으로 나눴어요. (자리를 옮긴 영상 '+n+'편)'; VB216.undo=null; render();
}
function vb216Bundle(){
  var fid=vodDefaultFolder(), f=vodFolderById(fid);
  var wrap='<div style="height:100%;display:flex;flex-direction:column;overflow:hidden">';
  if(!f){ return wrap+'<div style="flex:1;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:13px">왼쪽 「강의 관리」에서 폴더를 먼저 만들어 주세요.</div></div>'; }
  var x=vb216X(), archN=vb216AllOf(fid).filter(function(v){ return vb216IsArch(v.id); }).length;
  wrap+='<div style="flex-shrink:0;background:#fff;border-bottom:1px solid #e2e8f0;padding:11px 16px;display:flex;align-items:center;gap:8px;flex-wrap:wrap">';
  wrap+='<div style="min-width:0;flex:1 1 220px"><div style="font-size:15px;font-weight:800;color:#0d2240">🧩 '+vodEsc(f.name)+' — 묶음 배정</div><div style="font-size:11px;color:#64748b">영상 '+vodVideosOf(fid).length+'편 · 묶음째 내주고 거둡니다'+(vb216Fb(fid).auto?' · 제목으로 자동 묶음':'')+'</div></div>';
  if(VB216.view==='arch'){ wrap+=vb216Btn('← 묶음 목록', 'vb216SetView(\'list\')', 'soft'); }
  else {
    wrap+=vb216Btn('새 영상 자동 내주기: '+(vb216FollowOn(fid)?'켬':'끔'), 'vb216ToggleFollow()', 'soft');
    wrap+=vb216Btn('🧩 제목으로 개념 묶음 나누기', 'vb216SplitOpen()', 'soft');
    wrap+=vb216Btn('🗄 보관함'+(archN?(' '+archN):''), 'vb216SetView(\'arch\')', 'soft');
  }
  wrap+='</div>';
  if(VB216.view==='arch') return wrap+vb216ArchView(fid)+'</div>';
  var groups=vodGroupedVideos(fid), tv=vb216Targets(fid), codes=vb216Codes(tv);
  wrap+='<div style="flex:1;overflow:auto;padding:14px"><div style="display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:12px;align-items:start">';
  /* 왼쪽: 묶음 목록 */
  wrap+='<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:12px">';
  vb216Dups(fid).forEach(function(d){
    wrap+='<div style="background:#eff6ff;border-radius:10px;padding:10px 12px;margin-bottom:8px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12px;color:#1e3a8a"><span style="flex:1 1 240px;line-height:1.6"><b>다시 찍은 영상</b> · 「'+vodEsc(d.neu.title)+'」와 같은 문항의 옛 영상이 '+d.olds.length+'편 있어요.</span>'+vb216Btn('새 영상으로 바꾸고 옛것은 보관', 'vb216Swap(\''+d.neu.id+'\')', 'pri')+'</div>';
  });
  if(!groups.length) wrap+='<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px">이 폴더에 영상이 없어요.</div>';
  groups.forEach(function(g){
    if(!g.videos.length) return;
    var key=fid+'|'+g.uid, on=!!VB216.sel[key], open=!!VB216.open[key], hv=vb216Have(g.videos), loose=(g.uid==='');
    var st=hv.full?('<span style="background:#dcfce7;color:#14532d">'+hv.full+'명에게 내줌</span>'):'<span style="background:#f1f5f9;color:#475569">안 내줌</span>';
    if(hv.part) st+=' <span style="background:#fef3c7;color:#78350f">일부만 '+hv.part+'명</span>';
    st=st.replace(/<span style="/g, '<span style="border-radius:7px;padding:3px 8px;font-size:11px;font-weight:800;white-space:nowrap;');
    wrap+='<div style="border:2px solid '+(on?'#1d6fe8':'#e2e8f0')+';background:'+(on?'#eff6ff':'#fff')+';border-radius:12px;margin-bottom:7px">';
    wrap+='<div style="display:flex;align-items:center;gap:10px;padding:9px 10px">'
      +'<button type="button" class="vb216-ck" aria-label="'+vodEsc(g.name)+' 고르기" aria-pressed="'+(on?'true':'false')+'" onclick="vb216Tog(\'sel\',\''+key+'\')" style="flex:none;width:28px;height:28px;border-radius:8px;border:2px solid '+(on?'#1d6fe8':'#94a3b8')+';background:'+(on?'#1d6fe8':'#fff')+';color:#fff;font-size:15px;font-weight:900;cursor:pointer;font-family:inherit">'+(on?'✓':'')+'</button>'
      +'<button type="button" onclick="vb216Tog(\'open\',\''+key+'\')" style="flex:1;min-width:0;text-align:left;border:none;background:none;cursor:pointer;font-family:inherit;padding:0">'
      +'<div style="font-size:13.5px;font-weight:800;color:'+(loose?'#9a3412':'#0d2240')+'">'+(open?'▾ ':'▸ ')+(loose?'🗂 ':'')+vodEsc(g.name)+'</div>'
      +'<div style="font-size:11px;color:#64748b">'+vodEsc(vb216Meta(g.videos))+'</div></button>'
      +'<span style="flex:none;display:flex;gap:4px;flex-wrap:wrap;justify-content:flex-end">'+st+'</span></div>';
    if(open){
      wrap+='<div style="padding:0 10px 9px 48px">';
      g.videos.forEach(function(v){
        var p=vb216Parse(v.title), vs=!!VB216.vsel[v.id]||on, n=vodAssignOf(v.id).codes.length;
        wrap+='<div style="display:flex;align-items:center;gap:8px;padding:5px 0;border-top:1px solid #f1f5f9">'
          +'<button type="button" aria-label="이 영상만 고르기" aria-pressed="'+(vs?'true':'false')+'" onclick="vb216Tog(\'vsel\',\''+v.id+'\')" '+(on?'disabled ':'')+'style="flex:none;width:22px;height:22px;border-radius:6px;border:2px solid '+(vs?'#1d6fe8':'#94a3b8')+';background:'+(vs?'#1d6fe8':'#fff')+';color:#fff;font-size:12px;font-weight:900;cursor:pointer;font-family:inherit">'+(vs?'✓':'')+'</button>'
          +vb216Badge(p)+'<span style="flex:1;min-width:0;font-size:12px;font-weight:700;color:#0d2240;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="'+vodEsc(v.title)+'">'+vodEsc(p.topic)+'</span>'
          +'<span style="flex:none;font-size:11px;color:#64748b">'+(p.page?('p'+p.page+' · '):'')+vodFmt(v.durationSec)+' · '+n+'명</span></div>';
      });
      wrap+='</div>';
    }
    wrap+='</div>';
  });
  wrap+='</div>';
  /* 오른쪽: 누구에게 · 무엇을 */
  var selN=Object.keys(VB216.sel).filter(function(k){ return VB216.sel[k]&&k.indexOf(fid+'|')===0; }).length;
  wrap+='<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;position:sticky;top:0">';
  wrap+='<div style="font-size:14px;font-weight:800;color:#0d2240;margin-bottom:10px">고른 것 · 묶음 '+selN+'개 · 영상 '+tv.length+'편</div>';
  wrap+='<div style="font-size:12px;font-weight:800;color:#64748b;margin-bottom:6px">누구에게</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:8px">';
  vb216Groups().forEach(function(g){ var on=!!VB216.grp[g]; wrap+='<button type="button" aria-pressed="'+(on?'true':'false')+'" onclick="vb216Tog(\'grp\',\''+vodEsc(g).replace(/'/g, '\\\'')+'\')" style="border:2px solid '+(on?'#1d6fe8':'#cbd5e1')+';background:'+(on?'#eff6ff':'#fff')+';color:#0d2240;border-radius:20px;padding:7px 13px;font-size:12px;font-weight:800;font-family:inherit;cursor:pointer">'+vodEsc(g)+'</button>'; });
  wrap+='<button type="button" onclick="VB216.pickOpen=!VB216.pickOpen;render()" style="border:2px solid '+(VB216.pickOpen?'#1d6fe8':'#cbd5e1')+';background:#fff;color:#0d2240;border-radius:20px;padding:7px 13px;font-size:12px;font-weight:800;font-family:inherit;cursor:pointer">학생 골라서 '+(VB216.pickOpen?'▴':'▾')+'</button>';
  wrap+='<button type="button" aria-pressed="'+(VB216.have?'true':'false')+'" onclick="vb216SetHave()" style="border:2px solid '+(VB216.have?'#1d6fe8':'#cbd5e1')+';background:'+(VB216.have?'#eff6ff':'#fff')+';color:#0d2240;border-radius:20px;padding:7px 13px;font-size:12px;font-weight:800;font-family:inherit;cursor:pointer">받은 학생 전부</button></div>';
  if(VB216.pickOpen){
    wrap+='<div style="border:1px solid #e2e8f0;border-radius:9px;max-height:210px;overflow:auto;margin-bottom:8px">';
    vb216Students().forEach(function(s){ var c=s.lumen_rec_code, on=!!VB216.pick[c]||!!VB216.grp[s.group||'반 없음']; wrap+='<label style="display:flex;align-items:center;gap:9px;padding:7px 11px;border-bottom:1px solid #f1f5f9;cursor:pointer"><input type="checkbox" '+(on?'checked ':'')+(VB216.grp[s.group||'반 없음']?'disabled ':'')+'onchange="vb216Tog(\'pick\',\''+c+'\')" style="width:16px;height:16px;accent-color:#1d6fe8"><span style="font-size:12px;color:#0d2240">'+vodEsc(s.name)+' <span style="color:#64748b;font-size:10.5px">'+vodEsc(vodGradeShort(s.grade))+(s.group?(' · '+vodEsc(s.group)):'')+'</span></span></label>'; });
    wrap+='</div>';
  }
  wrap+='<div style="font-size:12px;color:#334155;margin-bottom:10px">→ <b>'+(codes.length?vodEsc(vb216WhoText(codes)):'아직 안 고름')+'</b></div>';
  wrap+='<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px">'+vb216Btn('내주기', 'vb216Do(\'give\')', 'pri', 'padding:12px 14px;font-size:14px')+vb216Btn('거두기', 'vb216Do(\'take\')', 'line', 'padding:12px 14px;font-size:14px')+'</div>';
  wrap+='<div style="margin-top:7px">'+vb216Btn('🗄 보관함으로 (모든 학생에게서 숨김)', 'vb216Do(\'arch\')', 'soft', 'width:100%')+'</div>';
  wrap+='<div id="vb216-msg" style="margin-top:10px;background:#f8fafc;border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.7;color:#1e293b;min-height:40px">'+(VB216.msg?vodEsc(VB216.msg):'묶음을 고르고 받는 사람을 고른 뒤 버튼을 누르세요.')+(VB216.undo?(' <button type="button" onclick="vb216Undo()" style="border:none;background:none;color:#1d4ed8;font-weight:800;text-decoration:underline;cursor:pointer;font-family:inherit;font-size:12px">되돌리기</button>'):'')+'</div>';
  wrap+='<div style="margin-top:10px;font-size:11.5px;line-height:1.7;color:#475569"><b>내주기</b> · 묶음에 영상을 더 올리면 그 묶음을 다 받은 학생에게 저절로 따라가요.<br><b>거두기</b> · 학생 화면에서만 빠지고 시청 기록은 남아요.<br><b>보관함</b> · 지우지 않고 숨겨요. 완전 삭제는 보관함 안에서만 돼요.</div>';
  wrap+='</div></div></div></div>';
  return wrap;
}
function vb216ArchView(fid){
  var x=vb216X(), vs=vb216AllOf(fid).filter(function(v){ return vb216IsArch(v.id); }).sort(vb216Cmp);
  var sel=vs.filter(function(v){ return VB216.asel[v.id]; }).map(function(v){ return v.id; });
  var h='<div style="flex:1;overflow:auto;padding:14px"><div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px;max-width:860px">';
  h+='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px"><div style="font-size:14px;font-weight:800;color:#0d2240;flex:1">🗄 보관함 · '+vs.length+'편</div>'+vb216Btn('고른 '+sel.length+'편 되살리기', 'vb216ArchDo(\'back\')', 'pri')+vb216Btn('고른 '+sel.length+'편 완전히 삭제', 'vb216ArchDo(\'del\')', 'warn')+'</div>';
  if(!vs.length) h+='<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px">보관한 영상이 없어요.</div>';
  vs.forEach(function(v){
    var r=x.arch[v.id]||{}, on=!!VB216.asel[v.id];
    h+='<div style="display:flex;align-items:center;gap:10px;padding:8px 2px;border-top:1px solid #f1f5f9">'
      +'<button type="button" aria-label="고르기" aria-pressed="'+(on?'true':'false')+'" onclick="vb216Tog(\'asel\',\''+v.id+'\')" style="flex:none;width:26px;height:26px;border-radius:7px;border:2px solid '+(on?'#1d6fe8':'#94a3b8')+';background:'+(on?'#1d6fe8':'#fff')+';color:#fff;font-size:14px;font-weight:900;cursor:pointer;font-family:inherit">'+(on?'✓':'')+'</button>'
      +'<div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:700;color:#0d2240;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+vodEsc(v.title)+'</div><div style="font-size:11px;color:#64748b">보관한 날 '+vodEsc(String(r.at||'').slice(0,10))+' · 받았던 학생 '+((r.kept||[]).length)+'명 · '+vodFmt(v.durationSec)+'</div></div></div>';
  });
  h+='<div style="margin-top:12px;font-size:11.5px;color:#475569;line-height:1.7">되살리면 받았던 학생에게 다시 보입니다. 완전히 삭제하면 영상과 배정이 사라지고 되돌릴 수 없어요.</div></div></div>';
  return h;
}
function vb216ArchDo(what){
  var fid=vodDefaultFolder(), ids=vb216AllOf(fid).filter(function(v){ return vb216IsArch(v.id)&&VB216.asel[v.id]; }).map(function(v){ return v.id; });
  if(!ids.length){ alert('먼저 영상을 골라 주세요.'); return; }
  if(what==='back'){ vb216Restore(ids); VB216.asel={}; vodToast('영상 '+ids.length+'편을 되살렸어요'); render(); return; }
  var ans=prompt('영상 '+ids.length+'편을 완전히 삭제합니다. 되돌릴 수 없어요.\n지우려면 「삭제」라고 입력하세요.', '');
  if(String(ans||'').trim()!=='삭제'){ if(ans!==null) alert('「삭제」라고 입력해야 지워집니다. 지우지 않았어요.'); return; }
  vb216Purge(ids); VB216.asel={}; vodToast('영상 '+ids.length+'편을 삭제했어요'); render();
}

/* ── 「학생별 배정」 화면 ── */
function vb216Done(vid, code){ var v=vodVideoById(vid), f=v?vodFolderById(v.folderId):null, th=(f&&f.completeThreshold)?f.completeThreshold:90; return vodComplete(vid, code)>=th; }
function vb216Has(vid, code){ return vodAssignOf(vid).codes.indexOf(code)!==-1; }
function vb216StuCount(code){ var n=0; vodFolders().forEach(function(f){ vodVideosOf(f.id).forEach(function(v){ if(vb216Has(v.id, code)) n++; }); }); return n; }
function vb216PickStu(code){ VB216.stu=code; VB216.msg=''; VB216.undo=null; render(); }
function vb216StuGrp(g){ VB216.stuGrp=g; VB216.stu=''; render(); }
function vb216StuAct(what, fid, uid){
  var code=VB216.stu; if(!code) return;
  var g=vodGroupedVideos(fid).filter(function(x){ return x.uid===uid; })[0]; if(!g) return;
  var vids=g.videos.map(function(v){ return v.id; }); VB216.undo=vb216Snap();
  if(what==='give'){ vb216Give(vids, [code]); VB216.msg='「'+g.name+'」 '+vids.length+'편을 내줬어요.'; } else { vb216Take(vids, [code]); VB216.msg='「'+g.name+'」 '+vids.length+'편을 거뒀어요. 시청 기록은 남아 있어요.'; }
  render();
}
function vb216StuOne(vid){ var code=VB216.stu; if(!code) return; VB216.undo=vb216Snap(); if(vb216Has(vid, code)) vb216Take([vid], [code]); else vb216Give([vid], [code]); VB216.msg=''; render(); }
/* 같은 반 다른 학생의 절반 이상이 받은 영상 가운데 이 학생이 못 받은 것 */
function vb216ClassGap(code){
  var st=vodStudentByCode(code), g=(st&&st.group)||'', mates=vb216Students().filter(function(s){ return (s.group||'')===g && s.lumen_rec_code!==code; }), out=[];
  if(!g||!mates.length) return out;
  vodFolders().forEach(function(f){ vodVideosOf(f.id).forEach(function(v){ if(vb216Has(v.id, code)) return; var n=mates.filter(function(m){ return vb216Has(v.id, m.lumen_rec_code); }).length; if(n*2>=mates.length && n>0) out.push(v.id); }); });
  return out;
}
function vb216StuSame(){
  var code=VB216.stu, gap=vb216ClassGap(code); if(!gap.length){ VB216.msg='같은 반 학생들이 받은 영상을 이미 다 받았어요.'; render(); return; }
  if(!confirm('같은 반 학생 절반 이상이 받은 영상 가운데 이 학생이 못 받은 '+gap.length+'편을 내줄까요?')) return;
  VB216.undo=vb216Snap(); vb216Give(gap, [code]); VB216.msg='영상 '+gap.length+'편을 내줬어요.'; render();
}
function vb216StuSweep(){
  var code=VB216.stu, vids=[], names=[];
  vodFolders().forEach(function(f){ vodGroupedVideos(f.id).forEach(function(g){ if(!g.u) return; var mine=g.videos.filter(function(v){ return vb216Has(v.id, code); }); if(mine.length && mine.every(function(v){ return vb216Done(v.id, code); })){ names.push(g.name); mine.forEach(function(v){ vids.push(v.id); }); } }); });
  if(!vids.length){ VB216.msg='다 본 묶음이 아직 없어요.'; render(); return; }
  if(!confirm('다 본 묶음 '+names.length+'개(영상 '+vids.length+'편)를 거둘까요?\n\n'+names.slice(0,8).join(' · ')+(names.length>8?' …':'')+'\n\n시청 기록은 남습니다.')) return;
  VB216.undo=vb216Snap(); vb216Take(vids, [code]); VB216.msg='다 본 묶음 '+names.length+'개를 거뒀어요.'; render();
}
function vb216Stu(){
  var studs=vb216Students(), groups=vb216Groups();
  if(!VB216.stuGrp||groups.indexOf(VB216.stuGrp)===-1){ var hasG=''; studs.some(function(s){ if(vb216StuCount(s.lumen_rec_code)){ hasG=s.group||'반 없음'; return true; } return false; }); VB216.stuGrp=hasG||groups[0]||''; }
  var list=studs.filter(function(s){ return (s.group||'반 없음')===VB216.stuGrp; });
  if(!VB216.stu||!list.some(function(s){ return s.lumen_rec_code===VB216.stu; })) VB216.stu=list.length?list[0].lumen_rec_code:'';
  var code=VB216.stu, st=code?vodStudentByCode(code):null;
  var wrap='<div style="height:100%;display:flex;flex-direction:column;overflow:hidden">';
  wrap+='<div style="flex-shrink:0;background:#fff;border-bottom:1px solid #e2e8f0;padding:11px 16px"><div style="font-size:15px;font-weight:800;color:#0d2240">👤 학생별 배정</div><div style="font-size:11px;color:#64748b">한 학생이 무엇을 받았는지 보고, 그 자리에서 내주고 거둡니다</div>';
  wrap+='<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:9px">';
  groups.forEach(function(g){ var on=(g===VB216.stuGrp); wrap+='<button type="button" aria-pressed="'+(on?'true':'false')+'" onclick="vb216StuGrp(\''+vodEsc(g).replace(/'/g, '\\\'')+'\')" style="border:2px solid '+(on?'#1d6fe8':'#cbd5e1')+';background:'+(on?'#eff6ff':'#fff')+';color:#0d2240;border-radius:20px;padding:6px 13px;font-size:12px;font-weight:800;font-family:inherit;cursor:pointer">'+vodEsc(g)+'</button>'; });
  wrap+='</div></div>';
  wrap+='<div style="flex:1;overflow:auto;padding:14px"><div style="display:grid;grid-template-columns:minmax(170px,0.42fr) minmax(0,1.58fr);gap:12px;align-items:start">';
  wrap+='<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:8px;position:sticky;top:0">';
  if(!list.length) wrap+='<div style="padding:12px;color:#94a3b8;font-size:12px">학생이 없어요.</div>';
  list.forEach(function(s){ var on=(s.lumen_rec_code===code), n=vb216StuCount(s.lumen_rec_code); wrap+='<button type="button" class="vb216-stu" onclick="vb216PickStu(\''+s.lumen_rec_code+'\')" style="display:block;width:100%;text-align:left;border:2px solid '+(on?'#1d6fe8':'transparent')+';background:'+(on?'#eff6ff':'#fff')+';border-radius:9px;padding:9px 10px;margin-bottom:3px;font-family:inherit;cursor:pointer"><span style="font-size:13px;font-weight:800;color:#0d2240">'+vodEsc(s.name)+'</span> <span style="font-size:11px;color:#64748b">· 받은 영상 '+n+'편</span></button>'; });
  wrap+='</div>';
  wrap+='<div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:14px">';
  if(!st){ wrap+='<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px">왼쪽에서 학생을 골라 주세요.</div>'; }
  else {
    var total=0, bundlesN=0, body='';
    vodFolders().forEach(function(f){
      var gs=vodGroupedVideos(f.id).filter(function(g){ return g.videos.length; }); if(!gs.length) return;
      var any=gs.some(function(g){ return g.videos.some(function(v){ return vb216Has(v.id, code); }); });
      var fopen=(VB216.sopen['F|'+f.id]!==undefined)?VB216.sopen['F|'+f.id]:any;
      body+='<button type="button" onclick="VB216.sopen[\'F|'+f.id+'\']='+(fopen?'false':'true')+';render()" style="display:block;width:100%;text-align:left;border:none;background:#f1f5f9;border-radius:8px;padding:8px 10px;margin-top:10px;font-size:12.5px;font-weight:800;color:#0d2240;font-family:inherit;cursor:pointer">'+(fopen?'▾ ':'▸ ')+vodEsc(f.name)+' <span style="font-weight:500;color:#64748b;font-size:11px">· 받은 영상 '+gs.reduce(function(a, g){ return a+g.videos.filter(function(v){ return vb216Has(v.id, code); }).length; }, 0)+'편</span></button>';
      gs.forEach(function(g){
        var mine=g.videos.filter(function(v){ return vb216Has(v.id, code); }), done=mine.filter(function(v){ return vb216Done(v.id, code); }).length, all=(mine.length===g.videos.length);
        total+=mine.length; if(mine.length) bundlesN++;
        if(!fopen) return;
        var key='U|'+f.id+'|'+g.uid, open=!!VB216.sopen[key];
        var prog=!mine.length?('안 내줌 · '+g.videos.length+'편'):((all?'':('일부만 '+mine.length+'/'+g.videos.length+'편 · '))+(done===mine.length?(mine.length+'편 다 봄'):(mine.length+'편 중 '+done+'편 봄')));
        body+='<div style="display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid #f1f5f9;flex-wrap:wrap">'
          +'<button type="button" onclick="VB216.sopen[\''+key+'\']='+(open?'false':'true')+';render()" style="flex:1 1 240px;min-width:0;text-align:left;border:none;background:none;font-family:inherit;cursor:pointer;padding:0"><div style="font-size:13px;font-weight:800;color:'+(mine.length?'#0d2240':'#475569')+'">'+(open?'▾ ':'▸ ')+vodEsc(g.name)+'</div>'
          +'<div style="display:flex;align-items:center;gap:8px;margin-top:3px"><span style="display:block;flex:1;max-width:200px;height:8px;border-radius:4px;background:#e2e8f0;overflow:hidden"><span style="display:block;height:8px;border-radius:4px;background:#15803d;width:'+(mine.length?Math.round(done/mine.length*100):0)+'%"></span></span><span style="font-size:11px;color:#475569">'+prog+'</span></div></button>'
          +'<span style="flex:none;display:flex;gap:5px">'+(all?'':vb216Btn(mine.length?'나머지 내주기':'내주기', 'vb216StuAct(\'give\',\''+f.id+'\',\''+g.uid+'\')', 'pri'))+(mine.length?vb216Btn('거두기', 'vb216StuAct(\'take\',\''+f.id+'\',\''+g.uid+'\')', 'line'):'')+'</span></div>';
        if(open){
          g.videos.forEach(function(v){ var p=vb216Parse(v.title), has=vb216Has(v.id, code), pct=has?vodComplete(v.id, code):0;
            body+='<div style="display:flex;align-items:center;gap:8px;padding:5px 2px 5px 18px;border-bottom:1px solid #f8fafc">'+vb216Badge(p)+'<span style="flex:1;min-width:0;font-size:12px;color:#0d2240;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="'+vodEsc(v.title)+'">'+vodEsc(p.topic)+'</span><span style="flex:none;font-size:11px;color:#64748b">'+(has?(pct+'%'):'안 내줌')+'</span>'
              +'<button type="button" onclick="vb216StuOne(\''+v.id+'\')" style="flex:none;width:66px;border-radius:8px;padding:5px 0;font-size:11.5px;font-weight:800;font-family:inherit;cursor:pointer;'+(has?'background:#fff;color:#0d2240;border:1px solid #0d2240':'background:#1d6fe8;color:#fff;border:1px solid #1d6fe8')+'">'+(has?'거두기':'내주기')+'</button></div>'; });
        }
      });
    });
    wrap+='<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap"><div style="flex:1 1 200px"><div style="font-size:15px;font-weight:800;color:#0d2240">'+vodEsc(st.name)+' <span style="font-size:11.5px;font-weight:500;color:#64748b">'+vodEsc(vodGradeShort(st.grade))+(st.group?(' · '+vodEsc(st.group)):'')+'</span></div><div style="font-size:11.5px;color:#475569">받은 묶음 '+bundlesN+'개 · 영상 '+total+'편</div></div>'
      +vb216Btn('반과 똑같이 맞추기', 'vb216StuSame()', 'soft')+vb216Btn('다 본 묶음 한 번에 거두기', 'vb216StuSweep()', 'soft')+'</div>';
    if(VB216.msg||VB216.undo) wrap+='<div style="margin-top:9px;background:#f8fafc;border-radius:10px;padding:9px 12px;font-size:12px;color:#1e293b">'+vodEsc(VB216.msg)+(VB216.undo?(' <button type="button" onclick="vb216Undo()" style="border:none;background:none;color:#1d4ed8;font-weight:800;text-decoration:underline;cursor:pointer;font-family:inherit;font-size:12px">되돌리기</button>'):'')+'</div>';
    wrap+=body;
    if(!body) wrap+='<div style="padding:18px;text-align:center;color:#94a3b8;font-size:12.5px">등록된 영상이 없어요.</div>';
  }
  wrap+='</div></div></div></div>';
  return wrap;
}

/* ── 왼쪽 메뉴 · 본문 연결 ── */
if(typeof vodLeftNav==='function'){
  vodLeftNav=(function(o){ return function(){
    var h=o.apply(this, arguments);
    var b=function(m, label){ var on=(VOD_MODE===m); return '<button onclick="vodSetMode(\''+m+'\')" style="flex:1;padding:8px;border-radius:8px;border:1px solid '+(on?'#38bdf8':'rgba(255,255,255,0.15)')+';background:'+(on?'rgba(56,189,248,0.3)':'rgba(255,255,255,0.05)')+';color:'+(on?'#fff':'rgba(255,255,255,0.55)')+';font-size:11px;font-weight:700;font-family:inherit;cursor:pointer">'+label+'</button>'; };
    return h.replace('모니터링</button></div>', '모니터링</button></div><div style="display:flex;gap:6px;padding:0 12px 6px">'+b('bundle', '묶음 배정')+b('bystu', '학생별 배정')+'</div>');
  }; })(vodLeftNav);
}
if(typeof vodSetMode==='function'){
  vodSetMode=(function(o){ return function(m){ VB216.msg=''; VB216.undo=null; if(m==='bystu'){ try{ vodLoadLogs(); }catch(e){} } return o.apply(this, arguments); }; })(vodSetMode);
}
if(typeof vodMain==='function'){
  vodMain=(function(o){ return function(){
    try{ vodEnsure(); vb216Tidy(); }catch(e){}
    if(VOD_MODE==='bundle') return vb216Bundle();
    if(VOD_MODE==='bystu'){ try{ vodLoadLogs(); }catch(e){} return vb216Stu(); }
    return o.apply(this, arguments);
  }; })(vodMain);
}
