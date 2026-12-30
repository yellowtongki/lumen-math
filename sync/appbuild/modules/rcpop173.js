/* v2-173: 🚑 리커버리 — 앱을 켜면 팝업으로 (원장 2026-12-04 「홈 화면에 추가가 아니고 처음 앱을 켰을 때 팝업으로 알림이 뜨는 것」)
 *  카드(#h3-rcv)는 원래대로 🔔 알림 서랍 안. rcvHomeLoad 가 카드를 띄우면(이번 리커버리 대상) 앱을 켠 뒤 «처음 한 번»
 *  같은 카드를 팝업으로 보여 준다. «확인했어요» · 바깥 누름 · Esc 로 닫는다. 앱을 다시 켜면 다시 뜬다(보충일 이틀 뒤엔 카드도 팝업도 없음). */
(function(){
  try {
    var css = document.createElement('style');
    css.textContent = '.rcp173-ov{position:fixed;inset:0;z-index:2147483000;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:20px;animation:rcp173f .2s ease}'
      + '.rcp173-box{width:100%;max-width:400px;background:#fff;border-radius:22px;padding:18px 16px 16px;box-shadow:0 18px 50px rgba(0,0,0,.3)}'
      + '.rcp173-hd{font-size:16px;font-weight:900;color:#0d2240;margin:0 2px 12px;display:flex;align-items:center;gap:6px}'
      + '.rcp173-box .h3-rcv{margin:0;cursor:default}'
      + '.rcp173-ok{display:block;width:100%;margin-top:14px;border:none;border-radius:14px;padding:14px;background:#0d2240;color:#fff;font-family:inherit;font-size:15px;font-weight:900;line-height:1;cursor:pointer}'
      + '.rcp173-ok:focus-visible{outline:3px solid #f59e0b;outline-offset:2px}'
      + '@keyframes rcp173f{from{opacity:0}to{opacity:1}}';
    (document.head || document.documentElement).appendChild(css);
  } catch(e){}
})();
var RCP173 = { done: false };
window.rcp173Close = function(){ var o = document.getElementById('rcp173'); if (o) o.parentNode.removeChild(o); };
function rcp173Show(){
  if (RCP173.done) return;
  var el = document.getElementById('h3-rcv'); if (!el || el.style.display === 'none') return;
  RCP173.done = true;
  var c = el.cloneNode(true); c.removeAttribute('id'); c.style.display = 'flex';
  c.querySelectorAll('[id]').forEach(function(x){ x.removeAttribute('id'); });
  var ov = document.createElement('div'); ov.className = 'rcp173-ov'; ov.id = 'rcp173';
  ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', '리커버리 안내');
  var box = document.createElement('div'); box.className = 'rcp173-box';
  box.innerHTML = '<div class="rcp173-hd">🚑 리커버리 안내</div>';
  box.appendChild(c);
  var ok = document.createElement('button'); ok.type = 'button'; ok.className = 'rcp173-ok'; ok.textContent = '확인했어요'; ok.onclick = rcp173Close;
  box.appendChild(ok); ov.appendChild(box);
  ov.addEventListener('click', function(ev){ if (ev.target === ov) rcp173Close(); });
  document.body.appendChild(ov);
  try { ok.focus(); } catch(e){}
}
try { document.addEventListener('keydown', function(ev){ if (ev.key === 'Escape') rcp173Close(); }); } catch(e){}
rcvHomeLoad = (function(orig){ return async function(){
  var r = await orig.apply(this, arguments);
  try { rcp173Show(); } catch(e){}
  return r;
}; })(rcvHomeLoad);
