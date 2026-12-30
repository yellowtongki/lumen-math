/* ═══ v19-234 · 📋 숙제체크 — 한 달 표가 화면에 다 들어오게 (원장 2026-12-30 「숙제체크화면이 짤린다」) ═══
 *  까닭: 날짜 칸이 한 달 치(31칸)라 표가 화면보다 넓다. 옆으로 미는 막대는 표 맨 아래에 있어 안 보이고, 오늘 칸(맨 오른쪽)이 잘렸다.
 *  고침: 그린 뒤 표 너비를 재서 칸에 맞게 줄인다(가장 작게 70%까지). 그래도 넘치면 오늘 칸이 보이게 오른쪽 끝으로 밀어 둔다.
 *  창 크기를 바꾸면 다시 맞춘다 · 자료는 건드리지 않는다 */
var HF4 = { MIN: 0.7, t: 0 };
function hf4Fit(){
  try {
    var w = document.getElementById('hwc-wrap'); if (!w) return;
    var tb = w.querySelector('table'); if (!tb) return;
    tb.style.zoom = '';
    var cs = getComputedStyle(w), room = w.clientWidth - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0);
    var need = tb.offsetWidth; if (!room || !need) return;
    if (need > room + 1) {
      var z = Math.max(HF4.MIN, Math.floor(room / need * 1000) / 1000);
      tb.style.zoom = String(z);
      if (need * z > room + 2) w.scrollLeft = w.scrollWidth;   /* 그래도 넘치면 오늘 쪽(오른쪽 끝)을 보이게 */
    }
  } catch (e) {}
}
function hf4Soon(){ clearTimeout(HF4.t); HF4.t = setTimeout(hf4Fit, 0); }
if (typeof rHwCheck === 'function') {
  rHwCheck = (function(o){ return function(){ var h = o.apply(this, arguments); hf4Soon(); return h; }; })(rHwCheck);
}
try { window.addEventListener('resize', function(){ if (typeof VIEW !== 'undefined' && VIEW === 'hwcheck') { clearTimeout(HF4.t); HF4.t = setTimeout(hf4Fit, 120); } }); } catch (e) {}
