/* ═══ v19-231 · 📘 루멘 리포트 — 고친 학교성적이 바로 보이게 (원장 2026-12-27) ═══
 * 원장 「조은율 학교성적을 수정했는데 루멘리포트에는 수정이 안되었다」
 *  까닭: 학교성적은 앱을 켤 때 한 번만 화면 변수(schoolScores)로 읽는다. 다른 탭·다른 기기에서 고치면 저장소(localStorage)와
 *        서버에는 새 점수가 들어오지만, 켜 둔 화면은 옛 점수를 계속 들고 있었다(📈 성적 한눈에는 v19-214 에서 고쳤고 리포트는 빠져 있었다).
 *  ① 리포트를 계산할 때마다 저장소의 학교성적을 다시 읽는다
 *  ② 같은 브라우저의 다른 탭에서 학교성적이 바뀌면(storage 신호) 바로 다시 읽고, 성적이 보이는 화면이면 다시 그린다
 *     — 옛 점수를 든 탭이 나중에 저장하면서 새 점수를 덮어쓰는 일도 막는다
 *  (홈 왼쪽 칸의 «📘 루멘 리포트» 배너는 build_app.py 에서 넣는다)
 *  문자열 연결로만 · 서버 쓰기 없음 */
function ss231Fresh(){
  try { var f = lumenLS('school_scores', null);
    if (f && typeof f === 'object' && JSON.stringify(f) !== JSON.stringify(schoolScores)) { schoolScores = f; return true; } } catch (e) {}
  return false;
}
if (typeof lrCompute === 'function') {
  lrCompute = (function(o){ return function(){ ss231Fresh(); return o.apply(this, arguments); }; })(lrCompute);
}
try { window.addEventListener('storage', function(e){
  if (!e || e.key !== 'school_scores') return;
  if (ss231Fresh()) { try { if (VIEW === 'lumrep' || VIEW === 'counsel' || VIEW === 'scoreov' || VIEW === 'schoolscore') render(); } catch (x) {} }
}); } catch (e) {}
