/* ═══════════════════════════════════════════════════════════════════
 * v2-169: 📱 아이폰 «홈 화면에 추가»로 열었을 때 아래 탭 밑에 빈 띠가 남는 것 고침
 *   원장 2026-12-02 「학생앱 핸드폰에서 비율이 안 맞는다」(캡처: 아래 탭 줄 밑에 약 60px 빈 띠 · 위 상태 표시줄은 겹쳐 그려짐)
 *   [원인] 아이폰 홈 화면 앱(navigator.standalone) + viewport-fit=cover + 상태 표시줄 겹쳐 그리기일 때, 일부 iOS 는
 *          «화면 높이»를 위 안전 영역(약 47~59px)만큼 짧게 알려 준다 → 100dvh 로 잡은 화면과 bottom:0 탭 줄이 그만큼 위에서 끝난다.
 *   [고침] 그 경우에만(홈 화면 앱 · 실제 화면 높이 − 알려 준 높이 = 20~120px) 모자란 만큼 화면 높이를 늘리고 탭 줄을 내린다.
 *          사파리로 연 경우 · 안드로이드 · 높이가 맞는 아이폰은 아무것도 바꾸지 않는다. 글씨 크기(🔠 body zoom)도 계산에 넣는다.
 * ═══════════════════════════════════════════════════════════════════ */
window.iosGapFix = function(){
  try {
    var de = document.documentElement;
    var off = function(){ de.classList.remove('iosgap-on'); };
    if (navigator.standalone !== true){ off(); return 0; }
    var port = window.innerHeight >= window.innerWidth;
    var sh = port ? Math.max(screen.height, screen.width) : Math.min(screen.height, screen.width);
    var diff = Math.round(sh - window.innerHeight);
    if (!(diff >= 20 && diff <= 120)){ off(); return 0; }
    var z = 1; try { z = parseFloat(getComputedStyle(document.body).zoom) || 1; } catch(e){}
    de.style.setProperty('--iosgap', diff + 'px'); de.style.setProperty('--iosgapz', (diff / z) + 'px'); de.classList.add('iosgap-on');
    try { if (window.stuTabPad) stuTabPad(); } catch(e){}
    return diff;
  } catch(e){ return 0; }
};
(function(){
  var run = function(){ iosGapFix(); };
  try { window.addEventListener('resize', function(){ setTimeout(run, 80); }); window.addEventListener('orientationchange', function(){ setTimeout(run, 300); }); window.addEventListener('pageshow', run); } catch(e){}
  run(); setTimeout(run, 400); setTimeout(run, 1500);
  /* 글씨 크기를 바꾸면 zoom 이 달라진다 — fzApply 뒤에 다시 */
  try { if (typeof window.fzApply === 'function'){ var f0 = window.fzApply; window.fzApply = function(){ var r = f0.apply(this, arguments); setTimeout(run, 0); return r; }; } } catch(e){}
})();
