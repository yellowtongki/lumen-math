/* ═══════════════════════════════════════════════════════════════════
 * v19-211: 🌙 새벽 플래너 채점 — 켜 둔 학원앱에도 들어오게 (원장 2026-12-08 「플래너 채점도 왜 안 되었나?」)
 *  [까닭] 서버(구글 04:40)는 12/7 세트 21개를 다 채점했는데, 학원앱은 새벽 결과를 «페이지를 연 뒤 한 번만»
 *         가져갔다(_plannerNightAdopted). 어제부터 켜 둔 탭에는 오늘 새벽 결과가 안 들어와 «미검토»로 남았다.
 *  [고침] ① 플래너 화면을 열 때 마지막으로 가져온 지 10분이 지났으면 다시 가져온다
 *         ② 탭을 다시 볼 때(다른 창에 있다 돌아올 때) 플래너 화면이면 바로 다시 가져온다
 *  ※ 이미 분석·승인한 세트는 그대로 둔다(바탕 함수 규칙). 바탕 함수는 감싸기만 한다.
 * ═══════════════════════════════════════════════════════════════════ */
var PN211 = { at: 0 };
if (typeof adoptOvernightPlannerResults === 'function') adoptOvernightPlannerResults = (function(orig){ return function(){
  if (Date.now() - PN211.at > 10 * 60000) { try { _plannerNightAdopted = false; } catch(e){} }
  if (!_plannerNightAdopted) PN211.at = Date.now();
  return orig.apply(this, arguments);
}; })(adoptOvernightPlannerResults);
try {
  document.addEventListener('visibilitychange', function(){
    if (document.hidden) return;
    var onPl = false; try { onPl = /planner/.test(String(location.hash || '')) || (typeof VIEW !== 'undefined' && /planner/i.test(String(VIEW))); } catch(e){}
    if (!onPl || Date.now() - PN211.at < 60000) return;
    PN211.at = 0;
    Promise.resolve(adoptOvernightPlannerResults()).then(function(n){
      if (n > 0) { try { plToast('🌙 새벽 자동 분석 ' + n + '세트를 가져왔어요 — 검토 후 승인해 주세요'); } catch(e){} try { render(); } catch(e){} }
    });
  });
} catch(e){}
