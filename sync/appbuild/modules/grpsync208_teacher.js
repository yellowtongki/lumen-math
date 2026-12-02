/* ═══════════════════════════════════════════════════════════════════
 * v19-208: 🔁 매쓰플랫 반 → 학원앱 반 맞추기
 *   원장 2026-12-02 「매쓰플랫에서 반이름을 변경하였다. 변경된 반이름과 학생이름으로 학원앱 업데이트하자」
 *   서버 키 `mf_group_sync` = { at, byCode:{ 학생코드: 반 }, groups:[반…], days:{ 반:[요일] } }  ← `node sync/mf_group_sync.js` 가 매쓰플랫 반 구성을 읽어 쓴다
 *   학원앱은 켤 때 이 키를 보고, 아직 적용 안 한 묶음(at)이면 «이 기기의» 등록부·반 목록·수업 요일에 적용한다.
 *   서버 등록부만 고치면 안 되는 까닭: 등록부 합치기가 «이 기기 우선»이라 옛 반을 든 기기가 되돌려 놓는다 → 기기마다 스스로 적용해야 한다.
 *   적용: 코드가 맞는 재원생의 반 바꾸기 · 반 목록 = 매쓰플랫 반(+ 아직 그 반을 쓰는 재원생이 있는 옛 반) · 수업 요일은 이미 있으면 그대로, 없으면 보내 준 값.
 *   적용 표시는 이 기기에만(localStorage `lumen_grpsync_at` — 서버로 안 올린다).
 * ═══════════════════════════════════════════════════════════════════ */
var GSY = { busy: false, tries: 0, last: null };
function gsyLsGet(k){ try { return (typeof _origGetItem === 'function' ? _origGetItem(k) : localStorage.getItem(k)); } catch(e){ return null; } }
function gsyLsSet(k, v){ try { if (typeof _origSetItem === 'function') _origSetItem(k, v); else localStorage.setItem(k, v); } catch(e){} }
window.gsyApply = function(v){
  if (!v || !v.at || !v.byCode || typeof students === 'undefined' || !students.length) return null;
  var moved = [], act = students.filter(function(s){ return s && !s.withdrawn; });
  act.forEach(function(s){ var g = v.byCode[s.lumen_rec_code]; if (g && g !== s.group){ moved.push(s.name + ' ' + (s.group || '-') + '→' + g); s.group = g; } });
  var used = {}; act.forEach(function(s){ if (s.group) used[s.group] = 1; });
  var list = (Array.isArray(v.groups) ? v.groups.slice() : []);
  (groupList || []).forEach(function(g){ if (list.indexOf(g) < 0 && used[g]) list.push(g); });   /* 매쓰플랫에 없는 반도 재원생이 쓰고 있으면 남긴다 */
  var listChanged = JSON.stringify(list) !== JSON.stringify(groupList || []);
  var days = {}, dch = false;
  list.forEach(function(g){ var d = (groupDays || {})[g]; if (!d && v.days && v.days[g]){ d = v.days[g]; dch = true; } if (d) days[g] = d; });
  Object.keys(groupDays || {}).forEach(function(g){ if (list.indexOf(g) < 0) dch = true; });
  if (moved.length) saveStudents();
  if (listChanged){ groupList = list; localStorage.setItem('or_groups', JSON.stringify(groupList)); }
  if (dch){ groupDays = days; saveGroupDays(); }
  gsyLsSet('lumen_grpsync_at', v.at);
  GSY.last = { at: v.at, moved: moved, listChanged: listChanged, daysChanged: dch };
  if (moved.length || listChanged || dch){
    try { plToast('🔁 매쓰플랫 반에 맞췄어요 — 학생 ' + moved.length + '명' + (listChanged ? ' · 반 목록' : '')); } catch(e){}
    try { if (typeof render === 'function') render(); } catch(e){}
  }
  return GSY.last;
};
window.gsyCheck = function(){
  if (GSY.busy) return; var sb = null; try { sb = getSupaClient(); } catch(e){} if (!sb || typeof students === 'undefined' || !students.length) return;
  GSY.busy = true;
  sb.from('lumen_store').select('value').eq('key', 'mf_group_sync').maybeSingle().then(function(r){
    GSY.busy = false; var v = r && r.data && r.data.value; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = null; } }
    if (!v || !v.at) return; if (gsyLsGet('lumen_grpsync_at') === v.at) return;
    gsyApply(v);
  }, function(){ GSY.busy = false; });
};
/* 켠 뒤 서버 자료를 받은 다음에 — 8초 · 30초 · 90초에 한 번씩 본다(이미 적용했으면 아무 일도 없다) */
[8000, 30000, 90000].forEach(function(ms){ setTimeout(function(){ try { gsyCheck(); } catch(e){} }, ms); });
