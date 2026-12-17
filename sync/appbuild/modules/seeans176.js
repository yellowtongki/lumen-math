/* ═════════════════════════════════════════════════════════════════
 * v2-176: 🙈 초등부는 «지금 정답 보기»를 없앤다 — 다시 도전을 해 봐야 정답이 열린다
 *   (원장 2026-12-17 「초등부 디딤돌의 경우 정답이 바로 보이나? 아이들이 답만 보고 고치는 것 같다」 → 해결안 1번)
 *   실제 기록(초등 12명): 1차에 틀린 2,499문항 가운데 1,285개(51%)에서 「지금 정답 보기」를 눌렀고
 *   그중 1,094개는 틀린 지 1분 안에 눌렀다. 다시 풀어 맞힌 것은 431개(17%).
 *
 *  막는 곳 (초등부 · 학원앱 «🎛 학생앱 기능 켜고 끄기 › 지금 정답 보기»로 학년마다 바꿀 수 있다)
 *   ① 1차에 틀린 문항의 「지금 정답 보기」 단추 → 없앤다. 「다시 도전에서 맞히거나 기회를 다 쓰면 열려요」 안내.
 *   ② 다시 도전 중 한 번 틀리면 나오던 「정답 보기 · 이 문항은 여기까지」 → 없앤다(주관식은 5번 기회를 다 써야 끝난다).
 *   ③ 2차를 마친 뒤 「지금 정답과 해설 보기」(아직 못 맞힌 문항 한꺼번에) → 3차 전까지는 없앤다. 3차까지 하면 늘 열린다.
 *  바뀌지 않는 것: 맞은 문항 정답 · 사진 자기채점(서술형) · 1차 점수 · 매쓰플랫으로 보내는 결과 · 중·고등부.
 *  설정: lumen_store stu_features.seeans = {on, off:['초4',…]} — 설정이 없으면 «초등부 끔 · 중고등 켬».
 * ═════════════════════════════════════════════════════════════════ */
function bk176SeeOk(){
  var g = ''; try { g = sfMyGrade(); } catch(e){ g = ''; }
  var c = (typeof SF !== 'undefined' && SF && SF.cfg) ? SF.cfg.seeans : null;
  if (!c) return g.charAt(0) !== '초';
  try { return sfOn('seeans'); } catch(e){ return true; }
}
/* ① 1차에 틀린 문항 — 정답 가림 상자에서 단추와 그 설명 줄을 뺀다 */
if (typeof bkAnsSlot === 'function'){
  bkAnsSlot = (function(o){ return function(p, m, wp, mode){
    var h = o.apply(this, arguments);
    if (bk176SeeOk() || h.indexOf('bk-seeans') < 0) return h;
    h = h.replace(/<button class="bk-seeans"[^>]*>[^<]*<\/button>/, '')
         .replace(/<div class="s2">[^<]*<\/div>/, '<div class="s2">💪 다시 도전에서 맞히거나 기회를 다 쓰면 정답이 열려요. 막히면 「아하노트에 질문」을 눌러요.</div>');
    return h;
  }; })(bkAnsSlot);
}
if (typeof window.bkSeeAns === 'function'){
  window.bkSeeAns = (function(o){ return function(){ if (!bk176SeeOk()) return; return o.apply(this, arguments); }; })(window.bkSeeAns);
}
/* ② 다시 도전 중 «정답 보기 · 이 문항은 여기까지» */
if (typeof bkRtAskBody === 'function'){
  bkRtAskBody = (function(o){ return function(){
    var h = o.apply(this, arguments);
    if (bk176SeeOk()) return h;
    return h.replace(/<button class="bk-rtgive"[^>]*>[^<]*<\/button>/, '');
  }; })(bkRtAskBody);
}
if (typeof window.bkRtGiveUp === 'function'){
  window.bkRtGiveUp = (function(o){ return function(){ if (!bk176SeeOk()) return; return o.apply(this, arguments); }; })(window.bkRtGiveUp);
}
/* ③ 2차를 마친 뒤 «지금 정답과 해설 보기» — 3차 전에는 없앤다 */
if (typeof bkRtDoneHtml === 'function'){
  bkRtDoneHtml = (function(o){ return function(){
    var h = o.apply(this, arguments);
    var round = 2; try { round = (BK.rt && BK.rt.round) || 2; } catch(e){}
    if (bk176SeeOk() || round >= 3) return h;
    return h.replace(/<button class="bk-ghost" onclick="bkRtShowAll\(\)">[^<]*<\/button>/, '<div class="s1" style="margin-top:8px">정답은 3차 도전을 마치면 열려요.</div>');
  }; })(bkRtDoneHtml);
}
if (typeof window.bkRtShowAll === 'function'){
  window.bkRtShowAll = (function(o){ return function(){
    var round = 2; try { round = (BK.rt && BK.rt.round) || 2; } catch(e){}
    if (!bk176SeeOk() && round < 3) return;
    return o.apply(this, arguments);
  }; })(window.bkRtShowAll);
}
