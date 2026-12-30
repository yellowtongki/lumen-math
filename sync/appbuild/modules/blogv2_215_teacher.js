/* ═══ v19-215 🎯 적중 분석 「⬇ 블로그 폴더로 내려받기」 — 옛 카드 모양이어도 멈추지 않는다 (blogv2_215_teacher.js) ═══
 * 원장 2026-12-13 「적중분석에서 블로그 카드뉴스를 골랐는데 계속 안된다」 — 화면에는 「블로그 폴더는 새 스타일 카드로 만듭니다 —
 *   ✨ 새 스타일을 먼저 골라 주세요」만 떴다.
 * [원인] 원장님 기기의 카드 모양이 «지금 스타일»(옛 카드, cn_style=v1)로 저장돼 있었다. 그런데 새 배치(오른쪽 단추 줄)의
 *   「⬇ 블로그 폴더로 내려받기」는 카드뉴스 창 밖에 있어서, 모양을 고르는 칸(카드뉴스 창 안)이 보이지 않는다 → 고를 곳을 못 찾는다.
 * [고침] 블로그 폴더는 어차피 새 스타일 카드로만 만든다 → 옛 모양이면 앱이 스스로 «✨ 새 스타일»로 바꾸고(저장) 그대로 만든다.
 *   ※ 문자열 연결로만. */
(function(){
  if (typeof window.cn4BlogExport !== 'function') return;
  var o = window.cn4BlogExport;
  window.cn4BlogExport = function(){
    try {
      if (typeof CN !== 'undefined' && CN.style === 'v1'){
        CN.style = 'v2'; try { localStorage.setItem('cn_style', 'v2'); } catch(e){}
        if (typeof htToast === 'function') htToast('카드 모양을 «✨ 새 스타일»로 바꿔서 블로그 폴더를 만듭니다');
      }
    } catch(e){}
    return o.apply(this, arguments);
  };
})();
