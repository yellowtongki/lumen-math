/* v2-172: 🚑 리커버리 카드를 🔔 알림 서랍에서 꺼내 홈 맨 위(공지 바로 위)로 (원장 2026-12-04 「종소리를 눌러야 보인다 · 앱을 켜자마자 보이게」)
 *  카드 요소(#h3-rcv)를 그대로 옮긴다 — 채우는 함수(rcvHomeLoad)·보충일 이틀 뒤 숨김은 그대로. 종 배지 숫자에서는 뺀다(조립 도구가 바꿈). */
(function(){
  try {
    var el = document.getElementById('h3-rcv'), nc = document.getElementById('hm-notice');
    if (el && nc && nc.parentNode) { nc.parentNode.insertBefore(el, nc); el.classList.add('rcv172-home'); }
  } catch(e){}
})();
