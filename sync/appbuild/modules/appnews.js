/* ═══════════════════════════════════════════════════════════════════
 * 🆕 «새로 생겼어요» 소식 창 — 학생앱(v2-167) · 학부모앱(v1-44) 이 같은 부품을 쓴다
 *   원장 2026-12-01 「순서대로 진행하자」(시안 docs/mockup_ideas_other_app.html ①)
 *   자료: lumen_store `app_news` = { student:[묶음…], parent:[묶음…] }
 *     묶음 = { id:'2026-12-01', date:'12월 1일', until:'2026-12-15', items:[{ ic:'📚', t:'제목', d:'설명', go:'화면', goLabel:'단추 글' }] }
 *     · until(없어도 됨) 이 지나면 안 띄운다 — 새로 들어온 학생에게 옛 소식이 쏟아지지 않게
 *   읽음: 이 기기 localStorage `lumen_news_seen` + 서버 `news_read_<코드>` = { seen:{ 묶음id: 시각 }, app }
 *   단추: 「오늘 하루 안 보기」(오늘만 숨김) · 「확인」(다시 안 뜸) · ✕(이번만 닫음) · 「바로 가기」(확인 + 그 화면으로)
 *   앱마다 APPNEWS_CFG = { app:'student'|'parent', code:함수, db:함수, go:함수, ready:함수 } 를 먼저 정해 둔다. ES5 · 문자열 연결만.
 * ═══════════════════════════════════════════════════════════════════ */
var APN = { loaded: false, busy: false, list: [], shown: false, tries: 0 };
function apnEsc(t){ return String(t == null ? '' : t).replace(/[&<>"]/g, function(c){ return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function apnToday(){ return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); }
function apnLs(k, v){ try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch(e){} return null; }
function apnSeen(){ var o = {}; try { o = JSON.parse(apnLs('lumen_news_seen') || '{}') || {}; } catch(e){} return (o && typeof o === 'object') ? o : {}; }
function apnPick(all, seen){
  var t = apnToday();
  return (Array.isArray(all) ? all : []).filter(function(b){ return b && b.id && Array.isArray(b.items) && b.items.length && !seen[b.id] && (!b.until || b.until >= t); })
    .sort(function(a, b){ return a.id < b.id ? 1 : -1; }).slice(0, 3);
}
function apnHtml(list){
  var h = '<div class="apn-box" role="dialog" aria-label="새로 생겼어요"><div class="apn-hd">🆕 루멘에 새로 생겼어요<button type="button" class="apn-x" onclick="apnClose()" aria-label="닫기">✕</button></div><div class="apn-bd">';
  list.forEach(function(b){
    h += '<div class="apn-d">' + apnEsc(b.date || b.id) + '</div>';
    b.items.forEach(function(it, i){
      h += '<div class="apn-it"><div class="ic">' + apnEsc(it.ic || '✨') + '</div><div class="tx"><b>' + apnEsc(it.t) + '</b>' + (it.d ? '<span>' + apnEsc(it.d) + '</span>' : '')
        + (it.go ? '<button type="button" class="apn-go" onclick="apnGo(\'' + apnEsc(b.id) + '\',' + i + ')">' + apnEsc(it.goLabel || '바로 가기') + ' ›</button>' : '') + '</div></div>';
    });
  });
  return h + '</div><div class="apn-ft"><button type="button" onclick="apnSnooze()">오늘 하루 안 보기</button><button type="button" class="on" onclick="apnOk()">확인</button></div></div>';
}
function apnShow(){
  if (APN.shown || !APN.list.length) return;
  if (apnLs('lumen_news_snooze') === apnToday()) return;
  var w = document.getElementById('apn-wrap'); if (!w){ w = document.createElement('div'); w.id = 'apn-wrap'; w.className = 'apn-wrap'; document.body.appendChild(w); }
  w.innerHTML = apnHtml(APN.list); w.style.display = 'flex'; APN.shown = true;
}
window.apnClose = function(){ var w = document.getElementById('apn-wrap'); if (w){ w.style.display = 'none'; w.innerHTML = ''; } };
window.apnSnooze = function(){ apnLs('lumen_news_snooze', apnToday()); apnClose(); };
function apnMark(){
  var seen = apnSeen(), now = new Date().toISOString(); APN.list.forEach(function(b){ seen[b.id] = now; });
  apnLs('lumen_news_seen', JSON.stringify(seen));
  try {
    var c = APPNEWS_CFG.db(), code = APPNEWS_CFG.code(); if (!c || !code) return;
    var key = 'news_read_' + code;
    c.from('lumen_store').select('value').eq('key', key).maybeSingle().then(function(r){
      var v = (r && r.data && r.data.value && typeof r.data.value === 'object') ? r.data.value : {};
      var s = (v.seen && typeof v.seen === 'object') ? v.seen : {}; Object.keys(seen).forEach(function(k){ if (!s[k]) s[k] = seen[k]; });
      v.seen = s; v[APPNEWS_CFG.app] = now;
      return c.from('lumen_store').upsert({ key: key, value: v, updated_at: now }, { onConflict: 'key' });
    }).then(function(){}, function(){});
  } catch(e){}
}
window.apnOk = function(){ apnMark(); APN.list = []; apnClose(); };
window.apnGo = function(id, i){
  var b = APN.list.filter(function(x){ return x.id === id; })[0], it = b && b.items[i];
  apnMark(); APN.list = []; apnClose();
  try { if (it && it.go) APPNEWS_CFG.go(it.go); } catch(e){}
};
window.apnLoad = function(){
  if (APN.loaded || APN.busy) return; var c = null; try { c = APPNEWS_CFG.db(); } catch(e){} if (!c) return;
  APN.busy = true;
  c.from('lumen_store').select('value').eq('key', 'app_news').maybeSingle().then(function(r){
    var v = (r && r.data && r.data.value) || {}; if (typeof v === 'string'){ try { v = JSON.parse(v); } catch(e){ v = {}; } }
    APN.list = apnPick(v[APPNEWS_CFG.app], apnSeen()); APN.loaded = true; APN.busy = false; apnShow();
  }, function(){ APN.busy = false; });
};
/* 로그인이 끝나면(ready) 한 번 — 최대 2분 기다린다 */
(function tick(){
  if (APN.loaded || APN.tries++ > 120) return;
  var ok = false; try { ok = !!APPNEWS_CFG.ready(); } catch(e){}
  if (ok) apnLoad();
  setTimeout(tick, 1000);
})();
